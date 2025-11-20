# SwapStore System Architecture

## Overview
SwapStore is a real implementation of operating system swap space management, demonstrating actual file paging between primary memory (RAM) and secondary storage (disk).

## Key Transformation: Simulation → Real Implementation

### What Changed

#### Before (Simulation)
- Simulated memory with JavaScript arrays
- No actual file I/O
- Fake page data
- All data in browser memory
- No real swapping to disk

#### After (Real Implementation)
- Node.js backend with Express server
- Real file uploads stored on disk
- Actual 4KB pages read from files
- Binary swap file on disk (swapstore.swap)
- True page swapping between RAM buffers and disk

## Architecture Components

### 1. Backend Server (server.js)

**Purpose**: Manages actual file storage and page swapping

**Key Features**:
- File upload handling (Multer)
- Page division (4KB chunks)
- Binary swap file operations
- Memory management with Maps
- REST API for frontend

**Core Classes**:

```javascript
class SwapMemoryManager {
    - primaryMemory: Map<frameIndex, pageData>
    - pageTable: Map<"pid-page", location>
    - swapSpace: Binary file operations
    - Page replacement algorithms (FIFO, LRU, Optimal)
}
```

**Key Operations**:
1. `loadFile()` - Read file, divide into pages, create page table entries
2. `accessPage()` - Check memory, handle hit/fault, evict if needed
3. `readPageFromDisk()` - Read 4KB from original file
4. `writePageToSwap()` - Append page to swap file
5. `readPageFromSwap()` - Read page from swap file by offset
6. `evictPage()` - Choose victim, write to swap, free frame

### 2. Frontend Client (script.js)

**Purpose**: UI interaction and visualization

**Key Features**:
- API communication with backend
- Real-time visualization updates
- Manual and automatic page access modes
- Statistics tracking and display

**Main Functions**:
- `initializeSystem()` - Initialize backend memory manager
- `handleFileUpload()` - Upload files to backend
- `accessPage()` - Request page access via API
- `updateMemoryVisualization()` - Fetch and display memory state

### 3. User Interface (index.html + styles.css)

**Sections**:
1. Configuration panel (RAM size, algorithm)
2. File upload and information
3. Control panel (auto/manual/step modes)
4. Memory visualization (RAM frames)
5. Swap space visualization
6. Statistics display
7. Activity log

## Data Flow

### File Upload Flow
```
1. User selects files
2. Frontend sends files via FormData
3. Backend saves to uploaded_files/
4. Backend divides into pages
5. Backend creates page table entries
6. Returns file info to frontend
```

### Page Access Flow
```
1. User/System requests page (processId, pageNumber)
2. Frontend calls /api/access-page
3. Backend checks page table
   - If in memory → PAGE HIT (update access time)
   - If not in memory → PAGE FAULT
4. On page fault:
   a. Check if frame available
   b. If no frame, run eviction algorithm
   c. Write victim page to swap file
   d. Read requested page from disk or swap
   e. Load into freed frame
   f. Update page table and statistics
5. Return result to frontend
6. Frontend updates visualization
```

## File System Structure

```
SwapStore/
├── server.js                 # Backend server
├── script.js                 # Frontend logic
├── index.html                # UI
├── styles.css                # Styling
├── package.json              # Dependencies
├── swapstore.swap           # BINARY SWAP FILE (runtime)
├── uploaded_files/          # Uploaded files (runtime)
│   └── <timestamp>-<filename>
└── README.md                # Documentation
```

## Memory Structures

### Page Table
Maps virtual pages to physical location:
```javascript
pageTable: Map {
  "0-0": { inMemory: true,  frameIndex: 5,  swapOffset: -1 },
  "0-1": { inMemory: false, frameIndex: -1, swapOffset: 4096 },
  "1-0": { inMemory: true,  frameIndex: 2,  swapOffset: -1 }
}
```

### Primary Memory (RAM)
Stores actual page data in frames:
```javascript
primaryMemory: Map {
  0: null,  // empty frame
  1: { processId: 0, pageNumber: 3, data: Buffer(4096), lastAccess: 1234 },
  2: { processId: 1, pageNumber: 0, data: Buffer(4096), lastAccess: 1235 }
}
```

### Swap File Layout
Binary file with sequential pages:
```
Offset 0:    [Page 0-1 Data (4096 bytes)]
Offset 4096: [Page 0-2 Data (4096 bytes)]
Offset 8192: [Page 1-5 Data (4096 bytes)]
...
```

## Page Replacement Algorithms

### FIFO (First In First Out)
```javascript
- Queue tracks insertion order
- Evict oldest page (front of queue)
- Simple but suffers from Belady's anomaly
```

### LRU (Least Recently Used)
```javascript
- Track last access time for each page
- Evict page with smallest timestamp
- Better performance, realistic OS behavior
```

### Optimal
```javascript
- Look at future page references
- Evict page not needed for longest time
- Theoretical best, requires future knowledge
```

## API Endpoints

### POST /api/initialize
Initialize memory management system
```json
Request: { "ramSize": 16384, "algorithm": "lru" }
Response: { "success": true, "numFrames": 4096 }
```

### POST /api/upload
Upload files for paging
```
Request: FormData with files
Response: { "success": true, "files": [...fileInfo] }
```

### POST /api/access-page
Access a specific page
```json
Request: { "processId": 0, "pageNumber": 5 }
Response: {
  "success": true,
  "type": "HIT" | "MISS",
  "frameIndex": 3,
  "data": Buffer,
  "victim": { "processId": 1, "pageNumber": 2 },
  "statistics": {...}
}
```

### GET /api/memory-state
Get current memory and swap state
```json
Response: {
  "memory": [frameInfo...],
  "swap": [swapPageInfo...],
  "statistics": {...}
}
```

### POST /api/reset
Reset entire system
```json
Response: { "success": true }
```

### POST /api/set-algorithm
Change page replacement algorithm
```json
Request: { "algorithm": "fifo" | "lru" | "optimal" }
Response: { "success": true, "algorithm": "fifo" }
```

## Real vs Simulation Comparison

| Aspect | Simulation | Real Implementation |
|--------|-----------|-------------------|
| File Storage | In-memory only | Disk files |
| Page Data | Fake/generated | Actual file content |
| Swap Space | JavaScript array | Binary disk file |
| I/O Operations | Instant | Real fs operations |
| Memory | All in RAM | Primary (RAM) + Secondary (disk) |
| Backend | None | Node.js server |
| Scalability | Limited by browser | Limited by disk space |
| Realism | Educational | Production-like |

## Technical Implementation Details

### Binary File Operations
```javascript
// Writing page to swap
const fd = fs.openSync('swapstore.swap', 'a');
fs.writeSync(fd, pageData, 0, pageData.length, swapOffset);
fs.closeSync(fd);

// Reading page from swap
const buffer = Buffer.alloc(PAGE_SIZE);
const fd = fs.openSync('swapstore.swap', 'r');
fs.readSync(fd, buffer, 0, PAGE_SIZE, swapOffset);
fs.closeSync(fd);
```

### Page Division
```javascript
const numPages = Math.ceil(fileSize / PAGE_SIZE);
for (let pageNum = 0; pageNum < numPages; pageNum++) {
    const offset = pageNum * PAGE_SIZE;
    const pageData = readFileChunk(filePath, offset, PAGE_SIZE);
    // Store in memory or swap
}
```

### Memory Management
```javascript
// Check if page in memory
const pageKey = `${processId}-${pageNumber}`;
const pageEntry = pageTable.get(pageKey);

if (pageEntry.inMemory) {
    // Page hit - fast access
    return primaryMemory.get(pageEntry.frameIndex);
} else {
    // Page fault - need to load
    if (allFramesOccupied) {
        evictPage();  // Write victim to swap
    }
    loadPage();  // Read from disk/swap
}
```

## Performance Characteristics

### Page Hit (Best Case)
- Time: O(1) - hash map lookup
- I/O: 0 disk operations
- Updates: Access time only

### Page Fault (Worst Case)
- Time: O(n) for LRU search
- I/O: 2 disk operations (write victim, read new)
- Updates: Page table, memory, swap file

### Algorithm Complexity
- FIFO: O(1) eviction
- LRU: O(n) eviction (linear search)
- Optimal: O(n*m) (need future scan)

## Statistics Tracked

1. **Page Faults**: Number of page misses
2. **Page Hits**: Number of page hits
3. **Swap Outs**: Pages written to swap
4. **Swap Ins**: Pages read from disk
5. **Total Accesses**: All page requests
6. **Hit Rate**: (Hits / Total) * 100

## Usage Scenarios

### Educational Use
- Demonstrate OS concepts
- Compare algorithms
- Visualize paging behavior
- Understand swapping overhead

### Testing Different Workloads
1. **Sequential Access**: High hit rate
2. **Random Access**: More page faults
3. **Locality of Reference**: LRU performs well
4. **Belady's Anomaly**: Can see with FIFO

## Future Enhancements Possible

1. **Advanced Algorithms**: Clock, Second Chance
2. **Page Compression**: Compress before writing to swap
3. **Multi-level Page Tables**: Hierarchical translation
4. **TLB Simulation**: Translation cache
5. **Working Set Tracking**: Adaptive memory allocation
6. **Page Fault Frequency**: Dynamic frame allocation
7. **Prefetching**: Anticipatory page loading
8. **Copy-on-Write**: Shared page optimization

## Conclusion

This implementation bridges the gap between theoretical OS concepts and practical implementation, providing:

✅ Real file I/O operations
✅ Actual binary swap file
✅ True page replacement
✅ Realistic performance characteristics
✅ Educational visualization
✅ Extensible architecture

The system successfully transforms from a simple simulation to a working demonstration of how operating systems manage virtual memory through paging and swapping.
