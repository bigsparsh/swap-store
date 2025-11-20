# SwapStore - Real Swap Space Management System

A real implementation of swap space management that loads actual files, divides them into pages, and swaps between primary memory (RAM) and secondary storage (disk file) using page replacement algorithms.

## 🎯 What This Does

Unlike typical simulations, this application performs **actual file paging**:

- **Real File Loading**: Upload any files which are stored on disk
- **Page Division**: Files are divided into 4KB pages
- **Primary Memory**: Active pages stored in RAM with actual data
- **Secondary Storage**: Inactive pages written to `swapstore.swap` file on disk
- **True Swapping**: Pages are physically moved between RAM and swap file

## 🚀 How to Run

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Start the backend server:**
```bash
npm start
```

The server will start on `http://localhost:3000`

3. **Open the application:**
Open `index.html` in your web browser or navigate to:
```
http://localhost:3000/index.html
```

## 📖 How to Use

### Step 1: Initialize the System
1. Set your desired RAM size (default: 16384 KB = 16 MB)
2. Choose a page replacement algorithm:
   - **FIFO** (First In First Out)
   - **LRU** (Least Recently Used)
   - **Optimal** (Theoretical best case)
3. Click "Initialize System"

### Step 2: Upload Files
1. Click "Choose Files" to select one or more files
2. Files will be uploaded and divided into 4KB pages
3. You'll see each file's details including:
   - Process ID
   - File size
   - Number of pages created

### Step 3: Access Pages

**Automatic Mode:**
- Click "Auto Access Pages" to automatically access pages
- Adjust speed with the slider (100ms - 2000ms)
- Watch as pages are loaded into RAM and swapped to disk

**Manual Mode:**
- Enter a Process ID and Page Number
- Click "Access Page" to manually request that specific page
- See immediate feedback on hits/misses and swapping

**Step Mode:**
- Click "Access Next Page" to step through one page at a time
- Useful for understanding the algorithm behavior

## 🔍 Understanding the Visualization

### Primary Memory (RAM)
- **Green frames**: Occupied with page data
- **Gray frames**: Empty slots
- **Glowing green**: Page hit (found in memory)
- **Glowing orange**: Page fault (loaded from disk)
- Shows actual data preview from the file

### Swap Space (Secondary Storage)
- Shows pages written to `swapstore.swap` file
- Includes swap file offset for each page
- Represents actual disk storage

### Statistics
- **Page Faults**: Pages not found in RAM (had to load)
- **Page Hits**: Pages found in RAM (no load needed)
- **Swap Outs**: Pages written to swap file
- **Swap Ins**: Pages read from disk
- **Hit Rate**: Percentage of accesses that were hits

## 🧩 How It Actually Works

### File Storage
```
uploaded_files/          # Original uploaded files
swapstore.swap          # Binary swap file for evicted pages
```

### Page Access Flow

1. **Page Request**: User/System requests a page
2. **Check Memory**: Is page in RAM?
   - **YES**: Page Hit ✅ (fast access)
   - **NO**: Page Fault ⚠️ (need to load)
3. **Load Page**: 
   - Read 4KB from original file or swap file
   - Find empty frame or evict victim page
   - If evicting, write victim to swap file
   - Load requested page into frame
4. **Update Structures**:
   - Page table tracks location
   - Algorithm data structures updated

### Page Replacement Algorithms

**FIFO (First In First Out)**
- Evicts the oldest page in memory
- Simple queue-based implementation
- Fair but not always optimal

**LRU (Least Recently Used)**
- Evicts page unused for longest time
- Tracks last access time for each page
- Better performance than FIFO

**Optimal**
- Evicts page not needed for longest time in future
- Requires knowledge of future accesses
- Theoretical best performance

## 📁 Project Structure

```
SwapStore/
├── index.html                  # Frontend UI
├── script.js                   # Frontend logic (API client)
├── styles.css                  # Styling
├── server.js                   # Backend server (Node.js)
├── package.json                # Dependencies
├── swapstore.swap              # Binary swap file (created at runtime)
├── uploaded_files/             # Uploaded files directory (created at runtime)
└── README.md                   # This file
```

## 🔧 Technical Details

### Backend (server.js)
- **Express.js** server handling file uploads and page management
- **Multer** for file upload handling
- **fs module** for binary file I/O
- Real swap file operations using Buffer API

### Page Management
- **Page Size**: 4096 bytes (4KB)
- **Page Table**: Maps process-page to memory location
- **Primary Memory**: Map of frame index to page data
- **Swap File**: Binary file with sequential page storage

### Data Structures
```javascript
pageTable: Map {
  "processId-pageNumber" => {
    inMemory: boolean,
    frameIndex: number,
    swapOffset: number
  }
}

primaryMemory: Map {
  frameIndex => {
    processId: number,
    pageNumber: number,
    data: Buffer,
    lastAccess: timestamp
  }
}
```

## 🎓 Educational Value

This project demonstrates:
- **Operating System Concepts**: Virtual memory, paging, swapping
- **File I/O**: Binary file operations, buffering
- **Data Structures**: Hash maps, queues, LRU tracking
- **Algorithms**: FIFO, LRU, Optimal page replacement
- **Client-Server Architecture**: REST API, async operations
- **Real-time Visualization**: Dynamic DOM updates

## 🐛 Troubleshooting

**Server won't start:**
- Check if port 3000 is available
- Run `npm install` to ensure dependencies are installed

**Files not uploading:**
- Check server console for errors
- Ensure you've initialized the system first

**Can't see swap file:**
- File is binary, use hex editor to view
- It's created when first page is evicted

**Page access fails:**
- Verify Process ID and Page Number are valid
- Check browser console for errors

## 📊 Performance Tips

- Smaller RAM size = more swapping (better for demonstration)
- Larger files = more pages (more interesting patterns)
- LRU typically performs best for real workloads
- FIFO is simplest but may cause Belady's anomaly

## 🔮 Future Enhancements

- [ ] Support for more algorithms (Clock, Second Chance)
- [ ] Page compression in swap file
- [ ] Multi-level page tables
- [ ] Demand paging with lazy loading
- [ ] TLB (Translation Lookaside Buffer) simulation
- [ ] Working set tracking
- [ ] Page fault frequency algorithm

## 👥 Credits

**Team:** SwapStore OS-V-T150

## 📝 License

MIT License - Feel free to use for educational purposes

---

**Note**: This is an educational tool demonstrating real operating system concepts. In production OS, swapping is far more complex with hardware MMU support, page table hierarchies, and sophisticated algorithms.
