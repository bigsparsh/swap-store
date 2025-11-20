// SwapStore Backend Server
// Handles actual file loading, page division, and swapping between primary memory and secondary storage

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Configuration
const PAGE_SIZE = 4096; // 4KB pages
const SWAP_FILE_PATH = path.join(__dirname, 'swapstore.swap');
const UPLOADED_FILES_DIR = path.join(__dirname, 'uploaded_files');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        await fs.mkdir(UPLOADED_FILES_DIR, { recursive: true });
        cb(null, UPLOADED_FILES_DIR);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ storage });

// Memory Management System
class SwapMemoryManager {
    constructor(ramSizeKB) {
        this.ramSizeKB = ramSizeKB;
        this.numFrames = Math.floor((ramSizeKB * 1024) / PAGE_SIZE);
        this.primaryMemory = new Map(); // frameIndex -> {processId, pageNumber, data, lastAccess}
        this.pageTable = new Map(); // "processId-pageNumber" -> {inMemory, frameIndex, swapOffset}
        this.swapSpace = new Map(); // swapOffset -> pageData
        this.processes = new Map(); // processId -> {fileName, fileSize, numPages, filePath}
        this.nextSwapOffset = 0;
        this.statistics = {
            pageFaults: 0,
            pageHits: 0,
            swapOuts: 0,
            swapIns: 0,
            totalAccesses: 0
        };
        this.fifoQueue = [];
        this.lruTimeCounter = 0;
        this.algorithm = 'fifo';
        
        this.initializeSwapFile();
    }

    async initializeSwapFile() {
        try {
            // Create or clear swap file
            await fs.writeFile(SWAP_FILE_PATH, '');
            console.log('Swap file initialized:', SWAP_FILE_PATH);
        } catch (error) {
            console.error('Error initializing swap file:', error);
        }
    }

    async loadFile(filePath, fileName) {
        const stats = await fs.stat(filePath);
        const fileSize = stats.size;
        const numPages = Math.ceil(fileSize / PAGE_SIZE);
        
        const processId = this.processes.size;
        this.processes.set(processId, {
            fileName,
            fileSize,
            numPages,
            filePath
        });

        // Initialize page table entries
        for (let pageNum = 0; pageNum < numPages; pageNum++) {
            const key = `${processId}-${pageNum}`;
            this.pageTable.set(key, {
                inMemory: false,
                frameIndex: -1,
                swapOffset: -1
            });
        }

        console.log(`Loaded file: ${fileName}, Size: ${fileSize}, Pages: ${numPages}, ProcessID: ${processId}`);
        
        return {
            processId,
            fileName,
            fileSize,
            numPages
        };
    }

    async readPageFromDisk(processId, pageNumber) {
        const process = this.processes.get(processId);
        if (!process) throw new Error('Process not found');

        const offset = pageNumber * PAGE_SIZE;
        const buffer = Buffer.alloc(PAGE_SIZE);
        
        try {
            const fileHandle = await fs.open(process.filePath, 'r');
            const { bytesRead } = await fileHandle.read(buffer, 0, PAGE_SIZE, offset);
            await fileHandle.close();
            
            // Return actual data read
            return buffer.slice(0, bytesRead);
        } catch (error) {
            console.error('Error reading page from disk:', error);
            return Buffer.alloc(0);
        }
    }

    async writePageToSwap(pageData, processId, pageNumber) {
        const swapOffset = this.nextSwapOffset;
        this.nextSwapOffset += PAGE_SIZE;
        
        try {
            // Write to swap file
            const fd = fsSync.openSync(SWAP_FILE_PATH, 'a');
            fsSync.writeSync(fd, pageData, 0, pageData.length, swapOffset);
            fsSync.closeSync(fd);
            
            const key = `${processId}-${pageNumber}`;
            const pageEntry = this.pageTable.get(key);
            if (pageEntry) {
                pageEntry.swapOffset = swapOffset;
            }
            
            this.statistics.swapOuts++;
            console.log(`Page ${processId}-${pageNumber} written to swap at offset ${swapOffset}`);
            
            return swapOffset;
        } catch (error) {
            console.error('Error writing to swap file:', error);
            throw error;
        }
    }

    async readPageFromSwap(swapOffset, length = PAGE_SIZE) {
        try {
            const buffer = Buffer.alloc(length);
            const fd = fsSync.openSync(SWAP_FILE_PATH, 'r');
            const bytesRead = fsSync.readSync(fd, buffer, 0, length, swapOffset);
            fsSync.closeSync(fd);
            
            this.statistics.swapIns++;
            return buffer.slice(0, bytesRead);
        } catch (error) {
            console.error('Error reading from swap file:', error);
            return Buffer.alloc(0);
        }
    }

    async accessPage(processId, pageNumber) {
        this.statistics.totalAccesses++;
        const key = `${processId}-${pageNumber}`;
        const pageEntry = this.pageTable.get(key);
        
        if (!pageEntry) {
            throw new Error(`Page ${key} not found in page table`);
        }

        // Check if page is in memory
        if (pageEntry.inMemory) {
            this.statistics.pageHits++;
            const frame = this.primaryMemory.get(pageEntry.frameIndex);
            frame.lastAccess = ++this.lruTimeCounter;
            
            return {
                type: 'HIT',
                frameIndex: pageEntry.frameIndex,
                data: frame.data,
                victim: null,
                statistics: { ...this.statistics }
            };
        }

        // Page fault - need to load page
        this.statistics.pageFaults++;
        
        // Get page data
        let pageData;
        if (pageEntry.swapOffset !== -1) {
            // Read from swap
            pageData = await this.readPageFromSwap(pageEntry.swapOffset);
        } else {
            // Read from original file
            pageData = await this.readPageFromDisk(processId, pageNumber);
        }

        // Find empty frame or victim
        let frameIndex = -1;
        let victim = null;

        // Look for empty frame
        for (let i = 0; i < this.numFrames; i++) {
            if (!this.primaryMemory.has(i)) {
                frameIndex = i;
                break;
            }
        }

        // No empty frame, need to evict
        if (frameIndex === -1) {
            const eviction = await this.evictPage();
            frameIndex = eviction.frameIndex;
            victim = eviction.victim;
        }

        // Load page into memory
        this.primaryMemory.set(frameIndex, {
            processId,
            pageNumber,
            data: pageData,
            lastAccess: ++this.lruTimeCounter
        });

        // Update page table
        pageEntry.inMemory = true;
        pageEntry.frameIndex = frameIndex;

        // Update algorithm-specific data structures
        if (this.algorithm === 'fifo') {
            this.fifoQueue.push({ processId, pageNumber, frameIndex });
        }

        return {
            type: 'MISS',
            frameIndex,
            data: pageData,
            victim,
            statistics: { ...this.statistics }
        };
    }

    async evictPage() {
        let victimFrame;
        let victimData;

        switch (this.algorithm) {
            case 'fifo':
                const fifoVictim = this.fifoQueue.shift();
                victimFrame = fifoVictim.frameIndex;
                victimData = this.primaryMemory.get(victimFrame);
                break;

            case 'lru':
                let minTime = Infinity;
                for (const [frameIdx, frame] of this.primaryMemory) {
                    if (frame.lastAccess < minTime) {
                        minTime = frame.lastAccess;
                        victimFrame = frameIdx;
                    }
                }
                victimData = this.primaryMemory.get(victimFrame);
                break;

            default:
                victimFrame = 0;
                victimData = this.primaryMemory.get(0);
        }

        // Write victim page to swap
        await this.writePageToSwap(victimData.data, victimData.processId, victimData.pageNumber);

        // Update page table
        const victimKey = `${victimData.processId}-${victimData.pageNumber}`;
        const victimPageEntry = this.pageTable.get(victimKey);
        if (victimPageEntry) {
            victimPageEntry.inMemory = false;
            victimPageEntry.frameIndex = -1;
        }

        // Remove from memory
        this.primaryMemory.delete(victimFrame);

        return {
            frameIndex: victimFrame,
            victim: {
                processId: victimData.processId,
                pageNumber: victimData.pageNumber
            }
        };
    }

    getMemoryState() {
        const memoryFrames = [];
        for (let i = 0; i < this.numFrames; i++) {
            if (this.primaryMemory.has(i)) {
                const frame = this.primaryMemory.get(i);
                memoryFrames.push({
                    frameIndex: i,
                    processId: frame.processId,
                    pageNumber: frame.pageNumber,
                    dataPreview: frame.data.slice(0, 64).toString('utf8', 0, 64).replace(/[^\x20-\x7E]/g, '.'),
                    size: frame.data.length
                });
            } else {
                memoryFrames.push(null);
            }
        }
        return memoryFrames;
    }

    getSwapState() {
        const swapPages = [];
        for (const [key, pageEntry] of this.pageTable) {
            if (pageEntry.swapOffset !== -1 && !pageEntry.inMemory) {
                const [processId, pageNumber] = key.split('-').map(Number);
                swapPages.push({
                    processId,
                    pageNumber,
                    swapOffset: pageEntry.swapOffset
                });
            }
        }
        return swapPages;
    }

    setAlgorithm(algorithm) {
        this.algorithm = algorithm;
        console.log(`Algorithm set to: ${algorithm}`);
    }

    reset() {
        this.primaryMemory.clear();
        this.pageTable.clear();
        this.processes.clear();
        this.fifoQueue = [];
        this.lruTimeCounter = 0;
        this.nextSwapOffset = 0;
        this.statistics = {
            pageFaults: 0,
            pageHits: 0,
            swapOuts: 0,
            swapIns: 0,
            totalAccesses: 0
        };
        this.initializeSwapFile();
    }
}

let memoryManager = null;

// API Endpoints

// Initialize memory manager
app.post('/api/initialize', (req, res) => {
    console.log('📥 Received initialization request');
    console.log('Request body:', req.body);
    
    const { ramSize, algorithm } = req.body;
    memoryManager = new SwapMemoryManager(ramSize || 16384);
    memoryManager.setAlgorithm(algorithm || 'fifo');
    
    const response = {
        success: true,
        numFrames: memoryManager.numFrames,
        message: 'Memory manager initialized'
    };
    
    console.log('✅ Sending response:', response);
    res.json(response);
});

// Upload and load files
app.post('/api/upload', upload.array('files'), async (req, res) => {
    console.log('📥 Received file upload request');
    console.log('Files received:', req.files ? req.files.length : 0);
    
    try {
        if (!memoryManager) {
            console.log('❌ Memory manager not initialized');
            return res.status(400).json({ success: false, error: 'Memory manager not initialized' });
        }

        const loadedFiles = [];
        for (const file of req.files) {
            console.log(`Processing file: ${file.originalname}, size: ${file.size}`);
            const fileInfo = await memoryManager.loadFile(file.path, file.originalname);
            loadedFiles.push(fileInfo);
        }

        const response = {
            success: true,
            files: loadedFiles
        };
        
        console.log('✅ Sending response:', response);
        res.json(response);
    } catch (error) {
        console.error('❌ Error loading files:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Access a page
app.post('/api/access-page', async (req, res) => {
    try {
        if (!memoryManager) {
            return res.status(400).json({ error: 'Memory manager not initialized' });
        }

        const { processId, pageNumber } = req.body;
        const result = await memoryManager.accessPage(processId, pageNumber);

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Error accessing page:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get current memory state
app.get('/api/memory-state', (req, res) => {
    if (!memoryManager) {
        return res.status(400).json({ error: 'Memory manager not initialized' });
    }

    res.json({
        memory: memoryManager.getMemoryState(),
        swap: memoryManager.getSwapState(),
        statistics: memoryManager.statistics
    });
});

// Get processes
app.get('/api/processes', (req, res) => {
    if (!memoryManager) {
        return res.status(400).json({ error: 'Memory manager not initialized' });
    }

    const processes = [];
    for (const [id, proc] of memoryManager.processes) {
        processes.push({ processId: id, ...proc });
    }

    res.json({ processes });
});

// Reset simulation
app.post('/api/reset', (req, res) => {
    if (memoryManager) {
        memoryManager.reset();
    }
    res.json({ success: true, message: 'System reset' });
});

// Set algorithm
app.post('/api/set-algorithm', (req, res) => {
    if (!memoryManager) {
        return res.status(400).json({ error: 'Memory manager not initialized' });
    }

    const { algorithm } = req.body;
    memoryManager.setAlgorithm(algorithm);
    
    res.json({ success: true, algorithm });
});

app.listen(PORT, () => {
    console.log(`SwapStore server running on http://localhost:${PORT}`);
    console.log(`Swap file will be created at: ${SWAP_FILE_PATH}`);
});
