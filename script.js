// SwapStore - Real Memory Management with Actual File Swapping
// Connects to backend server for actual page swapping between primary memory and secondary storage

const API_BASE = 'http://localhost:3000/api';
const PAGE_SIZE = 4096;

// Global State
let state = {
    ramSize: 16384,
    numFrames: 0,
    algorithm: 'fifo',
    files: [],
    isRunning: false,
    isPaused: false,
    animationSpeed: 1000,
    currentStep: 0,
    accessSequence: [],
    statistics: {
        pageFaults: 0,
        pageHits: 0,
        swapOuts: 0,
        swapIns: 0,
        totalAccesses: 0
    }
};

// DOM Elements
const elements = {
    ramSize: document.getElementById('ramSize'),
    pageSize: document.getElementById('pageSize'),
    algorithm: document.getElementById('algorithm'),
    fileInput: document.getElementById('fileInput'),
    initButton: document.getElementById('initButton'),
    startButton: document.getElementById('startButton'),
    stepButton: document.getElementById('stepButton'),
    pauseButton: document.getElementById('pauseButton'),
    resetButton: document.getElementById('resetButton'),
    speedSlider: document.getElementById('speedSlider'),
    speedValue: document.getElementById('speedValue'),
    manualProcessId: document.getElementById('manualProcessId'),
    manualPageNumber: document.getElementById('manualPageNumber'),
    accessPageButton: document.getElementById('accessPageButton'),
    
    frameCount: document.getElementById('frameCount'),
    fileList: document.getElementById('fileList'),
    ramVisualization: document.getElementById('ramVisualization'),
    swapVisualization: document.getElementById('swapVisualization'),
    
    ramUsed: document.getElementById('ramUsed'),
    ramFree: document.getElementById('ramFree'),
    swapUsed: document.getElementById('swapUsed'),
    swapTotal: document.getElementById('swapTotal'),
    
    pageFaults: document.getElementById('pageFaults'),
    pageHits: document.getElementById('pageHits'),
    swapOuts: document.getElementById('swapOuts'),
    swapIns: document.getElementById('swapIns'),
    hitRate: document.getElementById('hitRate'),
    totalAccesses: document.getElementById('totalAccesses'),
    
    activityLog: document.getElementById('activityLog')
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    updateFrameCount();
    
    // Disable file upload and controls until initialized
    elements.fileInput.disabled = true;
    elements.startButton.disabled = true;
    elements.stepButton.disabled = true;
    elements.pauseButton.disabled = true;
    elements.accessPageButton.disabled = true;
    
    addLog('🚀 SwapStore Ready!', 'success');
    addLog('⚠️ STEP 1: Click "Initialize System" button first!', 'warning');
    addLog('Then: Upload files after initialization', 'info');
    addLog('Finally: Access pages to see real swapping!', 'info');
    console.log('SwapStore frontend loaded');
    console.log('API Base:', API_BASE);
});

// Event Listeners
function initializeEventListeners() {
    elements.ramSize.addEventListener('change', updateFrameCount);
    elements.algorithm.addEventListener('change', handleAlgorithmChange);
    elements.fileInput.addEventListener('change', handleFileUpload);
    elements.initButton.addEventListener('click', initializeSystem);
    elements.startButton.addEventListener('click', startAutoAccess);
    elements.stepButton.addEventListener('click', accessNextPage);
    elements.pauseButton.addEventListener('click', pauseAutoAccess);
    elements.resetButton.addEventListener('click', resetSystem);
    elements.accessPageButton.addEventListener('click', manualPageAccess);
    
    elements.speedSlider.addEventListener('input', (e) => {
        state.animationSpeed = parseInt(e.target.value);
        elements.speedValue.textContent = `${state.animationSpeed}ms`;
    });
}

// Update frame count display
function updateFrameCount() {
    state.ramSize = parseInt(elements.ramSize.value);
    state.numFrames = Math.floor((state.ramSize * 1024) / PAGE_SIZE);
    elements.frameCount.textContent = state.numFrames;
}

// Handle algorithm change
async function handleAlgorithmChange(e) {
    state.algorithm = e.target.value;
    try {
        const response = await fetch(`${API_BASE}/set-algorithm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ algorithm: state.algorithm })
        });
        const data = await response.json();
        addLog(`Algorithm changed to: ${state.algorithm.toUpperCase()}`, 'info');
    } catch (error) {
        console.error('Error setting algorithm:', error);
    }
}

// Initialize the system
async function initializeSystem() {
    try {
        addLog('Initializing memory management system...', 'info');
        console.log('Sending initialization request...');
        
        const response = await fetch(`${API_BASE}/initialize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ramSize: state.ramSize,
                algorithm: state.algorithm
            })
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`Server responded with status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Initialization response:', data);
        
        if (data.success) {
            state.numFrames = data.numFrames;
            elements.frameCount.textContent = state.numFrames;
            addLog(`✅ System initialized: ${state.numFrames} frames, ${state.algorithm.toUpperCase()} algorithm`, 'success');
            addLog('Swap file created at: swapstore.swap', 'info');
            addLog('📁 You can now upload files!', 'success');
            
            // Enable file upload
            elements.fileInput.disabled = false;
            
            // Update hint text
            const hint = document.getElementById('fileInputHint');
            if (hint) {
                hint.textContent = '✅ System ready - you can now upload files';
                hint.style.color = '#10b981';
            }
            
            // Initialize memory visualization
            renderEmptyMemory();
        } else {
            addLog(`❌ Initialization failed: ${data.error || 'Unknown error'}`, 'error');
        }
    } catch (error) {
        addLog(`❌ Error initializing system: ${error.message}`, 'error');
        addLog('⚠️ Make sure the server is running on port 3000', 'warning');
        console.error('Initialization error:', error);
    }
}

// Handle file upload
async function handleFileUpload(event) {
    const files = Array.from(event.target.files);
    
    if (files.length === 0) return;
    
    try {
        addLog(`Uploading ${files.length} file(s)...`, 'info');
        console.log('Files to upload:', files.map(f => f.name));
        
        const formData = new FormData();
        files.forEach(file => {
            formData.append('files', file);
            console.log(`Adding file: ${file.name}, size: ${file.size}`);
        });
        
        console.log('Sending upload request...');
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });
        
        console.log('Upload response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`Server responded with status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Upload response data:', data);
        
        if (data.success) {
            state.files = data.files;
            displayFiles();
            generateAccessSequence();
            
            // Enable controls
            elements.startButton.disabled = false;
            elements.stepButton.disabled = false;
            elements.accessPageButton.disabled = false;
            
            addLog(`✅ Loaded ${data.files.length} file(s) successfully`, 'success');
            data.files.forEach(file => {
                addLog(`  📄 ${file.fileName}: ${formatBytes(file.fileSize)}, ${file.numPages} pages`, 'info');
            });
            addLog('🎮 You can now access pages!', 'info');
        } else {
            addLog(`❌ Upload failed: ${data.error || 'Unknown error'}`, 'error');
        }
    } catch (error) {
        addLog(`❌ Error uploading files: ${error.message}`, 'error');
        addLog('⚠️ Make sure you initialized the system first', 'warning');
        console.error('Upload error:', error);
    }
}

// Display loaded files
function displayFiles() {
    if (state.files.length === 0) {
        elements.fileList.innerHTML = '<p class="empty-state">No files loaded.</p>';
        return;
    }
    
    elements.fileList.innerHTML = '';
    state.files.forEach(file => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <h4>📄 ${file.fileName}</h4>
            <p><strong>Process ID:</strong> ${file.processId}</p>
            <p><strong>Size:</strong> ${formatBytes(file.fileSize)}</p>
            <p><strong>Pages:</strong> ${file.numPages}</p>
            <p><strong>Page Size:</strong> 4KB each</p>
        `;
        elements.fileList.appendChild(fileItem);
    });
}

// Generate access sequence for auto mode
function generateAccessSequence() {
    state.accessSequence = [];
    
    // Generate page access pattern
    state.files.forEach(file => {
        // Sequential access through all pages
        for (let page = 0; page < file.numPages; page++) {
            state.accessSequence.push({
                processId: file.processId,
                pageNumber: page
            });
        }
        
        // Add some random accesses
        const randomAccesses = Math.min(20, file.numPages * 2);
        for (let i = 0; i < randomAccesses; i++) {
            state.accessSequence.push({
                processId: file.processId,
                pageNumber: Math.floor(Math.random() * file.numPages)
            });
        }
    });
    
    // Shuffle for realistic pattern
    for (let i = state.accessSequence.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [state.accessSequence[i], state.accessSequence[j]] = [state.accessSequence[j], state.accessSequence[i]];
    }
    
    addLog(`Generated access sequence: ${state.accessSequence.length} page requests`, 'info');
}

// Manual page access
async function manualPageAccess() {
    const processId = parseInt(elements.manualProcessId.value);
    const pageNumber = parseInt(elements.manualPageNumber.value);
    
    if (isNaN(processId) || isNaN(pageNumber)) {
        addLog('❌ Please enter valid Process ID and Page Number', 'error');
        return;
    }
    
    await accessPage(processId, pageNumber);
}

// Access a specific page
async function accessPage(processId, pageNumber) {
    try {
        const response = await fetch(`${API_BASE}/access-page`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ processId, pageNumber })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Update statistics
            state.statistics = data.statistics;
            updateStatistics();
            
            // Log the access
            const file = state.files.find(f => f.processId === processId);
            const fileName = file ? file.fileName : `Process ${processId}`;
            
            if (data.type === 'HIT') {
                addLog(`✅ PAGE HIT: ${fileName} - Page ${pageNumber} found in Frame ${data.frameIndex}`, 'success');
            } else {
                if (data.victim) {
                    const victimFile = state.files.find(f => f.processId === data.victim.processId);
                    const victimName = victimFile ? victimFile.fileName : `Process ${data.victim.processId}`;
                    addLog(`⚠️ PAGE FAULT: ${fileName} - Page ${pageNumber} loaded to Frame ${data.frameIndex}`, 'warning');
                    addLog(`   ↳ Evicted: ${victimName} Page ${data.victim.pageNumber} → swapstore.swap`, 'warning');
                } else {
                    addLog(`⚠️ PAGE FAULT: ${fileName} - Page ${pageNumber} loaded to Frame ${data.frameIndex}`, 'warning');
                }
            }
            
            // Update visualizations
            await updateMemoryVisualization();
            highlightFrame(data.frameIndex, data.type === 'HIT' ? 'hit' : 'miss');
        }
    } catch (error) {
        addLog(`❌ Error accessing page: ${error.message}`, 'error');
        console.error('Page access error:', error);
    }
}

// Start auto access mode
async function startAutoAccess() {
    if (state.isRunning) return;
    
    state.isRunning = true;
    state.isPaused = false;
    elements.startButton.disabled = true;
    elements.pauseButton.disabled = false;
    elements.stepButton.disabled = true;
    
    addLog('🚀 Starting automatic page access...', 'info');
    
    while (state.currentStep < state.accessSequence.length && state.isRunning && !state.isPaused) {
        await accessNextPage();
        await sleep(state.animationSpeed);
    }
    
    if (state.currentStep >= state.accessSequence.length) {
        addLog('✅ All pages accessed!', 'success');
        state.isRunning = false;
        elements.pauseButton.disabled = true;
        elements.startButton.disabled = true;
    }
}

// Access next page in sequence
async function accessNextPage() {
    if (state.currentStep >= state.accessSequence.length) {
        addLog('All pages have been accessed', 'info');
        return;
    }
    
    const request = state.accessSequence[state.currentStep];
    await accessPage(request.processId, request.pageNumber);
    state.currentStep++;
}

// Pause auto access
function pauseAutoAccess() {
    state.isPaused = true;
    state.isRunning = false;
    elements.startButton.disabled = false;
    elements.pauseButton.disabled = true;
    elements.stepButton.disabled = false;
    addLog('⏸ Auto access paused', 'info');
}

// Render empty memory frames
function renderEmptyMemory() {
    elements.ramVisualization.innerHTML = '';
    
    for (let i = 0; i < state.numFrames; i++) {
        const frameDiv = document.createElement('div');
        frameDiv.className = 'memory-frame empty';
        frameDiv.dataset.frameIndex = i;
        frameDiv.innerHTML = `
            <div class="frame-number">Frame ${i}</div>
            <div class="frame-content">Empty</div>
        `;
        elements.ramVisualization.appendChild(frameDiv);
    }
    
    // Update RAM stats
    elements.ramUsed.textContent = `0 KB`;
    elements.ramFree.textContent = `${state.ramSize} KB`;
    
    // Clear swap space
    elements.swapVisualization.innerHTML = '';
    elements.swapUsed.textContent = `0`;
    elements.swapTotal.textContent = `${state.ramSize * 2} KB`;
}

// Update memory visualization
async function updateMemoryVisualization() {
    try {
        const response = await fetch(`${API_BASE}/memory-state`);
        const data = await response.json();
        
        // Render RAM
        elements.ramVisualization.innerHTML = '';
        let usedFrames = 0;
        
        data.memory.forEach((frame, index) => {
            const frameDiv = document.createElement('div');
            frameDiv.className = 'memory-frame';
            frameDiv.dataset.frameIndex = index;
            
            if (frame) {
                usedFrames++;
                const file = state.files.find(f => f.processId === frame.processId);
                const fileName = file ? file.fileName : `P${frame.processId}`;
                
                frameDiv.classList.add('occupied');
                frameDiv.innerHTML = `
                    <div class="frame-number">Frame ${index}</div>
                    <div class="frame-content">
                        <strong>${fileName}</strong><br>
                        Page ${frame.pageNumber}<br>
                        <small>${frame.size} bytes</small><br>
                        <code class="data-preview">${frame.dataPreview}</code>
                    </div>
                `;
            } else {
                frameDiv.classList.add('empty');
                frameDiv.innerHTML = `
                    <div class="frame-number">Frame ${index}</div>
                    <div class="frame-content">Empty</div>
                `;
            }
            
            elements.ramVisualization.appendChild(frameDiv);
        });
        
        // Update RAM stats
        const usedKB = (usedFrames * PAGE_SIZE) / 1024;
        const freeKB = state.ramSize - usedKB;
        elements.ramUsed.textContent = `${usedKB.toFixed(2)} KB`;
        elements.ramFree.textContent = `${freeKB.toFixed(2)} KB`;
        
        // Render Swap Space
        elements.swapVisualization.innerHTML = '';
        data.swap.forEach((swapPage, index) => {
            const swapDiv = document.createElement('div');
            swapDiv.className = 'memory-frame occupied swap-page';
            
            const file = state.files.find(f => f.processId === swapPage.processId);
            const fileName = file ? file.fileName : `P${swapPage.processId}`;
            
            swapDiv.innerHTML = `
                <div class="frame-number">Swap ${index}</div>
                <div class="frame-content">
                    <strong>${fileName}</strong><br>
                    Page ${swapPage.pageNumber}<br>
                    <small>Offset: ${swapPage.swapOffset}</small>
                </div>
            `;
            
            elements.swapVisualization.appendChild(swapDiv);
        });
        
        // Update swap stats
        elements.swapUsed.textContent = `${data.swap.length}`;
        elements.swapTotal.textContent = `${state.ramSize * 2} KB`;
        
    } catch (error) {
        console.error('Error updating visualization:', error);
    }
}

// Highlight a frame temporarily
function highlightFrame(frameIndex, type) {
    const frame = document.querySelector(`[data-frame-index="${frameIndex}"]`);
    if (frame) {
        frame.classList.add(type === 'hit' ? 'frame-hit' : 'frame-miss');
        setTimeout(() => {
            frame.classList.remove('frame-hit', 'frame-miss');
        }, 1500);
    }
}

// Update statistics display
function updateStatistics() {
    elements.pageFaults.textContent = state.statistics.pageFaults;
    elements.pageHits.textContent = state.statistics.pageHits;
    elements.swapOuts.textContent = state.statistics.swapOuts;
    elements.swapIns.textContent = state.statistics.swapIns;
    elements.totalAccesses.textContent = state.statistics.totalAccesses;
    
    const hitRate = state.statistics.totalAccesses > 0 
        ? ((state.statistics.pageHits / state.statistics.totalAccesses) * 100).toFixed(2)
        : 0;
    elements.hitRate.textContent = `${hitRate}%`;
}

// Reset the system
async function resetSystem() {
    try {
        const response = await fetch(`${API_BASE}/reset`, { method: 'POST' });
        const data = await response.json();
        
        if (data.success) {
            state.files = [];
            state.currentStep = 0;
            state.accessSequence = [];
            state.isRunning = false;
            state.isPaused = false;
            state.statistics = {
                pageFaults: 0,
                pageHits: 0,
                swapOuts: 0,
                swapIns: 0,
                totalAccesses: 0
            };
            
            elements.fileList.innerHTML = '<p class="empty-state">No files loaded.</p>';
            elements.ramVisualization.innerHTML = '';
            elements.swapVisualization.innerHTML = '';
            elements.fileInput.value = '';
            
            elements.startButton.disabled = true;
            elements.stepButton.disabled = true;
            elements.pauseButton.disabled = true;
            elements.accessPageButton.disabled = true;
            
            updateStatistics();
            
            elements.activityLog.innerHTML = '';
            addLog('🔄 System reset complete', 'success');
            addLog('Please initialize and upload files to begin', 'info');
        }
    } catch (error) {
        addLog(`❌ Error resetting system: ${error.message}`, 'error');
        console.error('Reset error:', error);
    }
}

// Add log entry
function addLog(message, type = 'info') {
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry log-${type}`;
    
    const timestamp = new Date().toLocaleTimeString();
    logEntry.innerHTML = `<span class="log-time">[${timestamp}]</span> ${message}`;
    
    elements.activityLog.insertBefore(logEntry, elements.activityLog.firstChild);
    
    // Keep only last 50 entries
    while (elements.activityLog.children.length > 50) {
        elements.activityLog.removeChild(elements.activityLog.lastChild);
    }
}

// Utility functions
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
