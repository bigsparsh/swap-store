# SwapStore Quick Start Guide

## 🚀 Starting the Application

### Option 1: Using the start script
```bash
./start.sh
```

### Option 2: Manual start
```bash
npm install
node server.js
```

Then open your browser to: **http://localhost:3000**

---

## 📋 Step-by-Step Usage

### 1️⃣ Initialize System
1. Set RAM size (e.g., 16384 KB = 16 MB)
2. Choose algorithm (FIFO, LRU, or Optimal)
3. Click **"Initialize System"**
4. Wait for confirmation message

### 2️⃣ Upload Files
1. Click **"Choose Files"**
2. Select one or more files (any type)
3. Files are automatically uploaded and divided into 4KB pages
4. Check the "Loaded Files" section to see:
   - Process ID
   - File size
   - Number of pages

### 3️⃣ Access Pages

#### Auto Mode (Recommended for first try)
1. Click **"Auto Access Pages"**
2. Watch the visualization as pages are accessed
3. Adjust speed with slider (slower = easier to follow)
4. Click **"Pause"** to stop

#### Manual Mode
1. Enter Process ID (from loaded files)
2. Enter Page Number (0 to numPages-1)
3. Click **"Access Page"**
4. See immediate result

#### Step Mode
1. Click **"Access Next Page"** to go one page at a time
2. Perfect for understanding algorithm behavior

---

## 🎯 What to Watch For

### In Primary Memory (RAM)
- **Green frames** = Occupied with page data
- **Gray frames** = Empty
- **Glowing green** = Page HIT (found in memory) ✅
- **Glowing orange** = Page FAULT (loaded from disk) ⚠️

### In Swap Space
- Shows pages written to `swapstore.swap` file
- Each entry shows file name and page number
- This is actual data on your disk!

### In Statistics
- **Hit Rate**: Higher is better (less disk I/O)
- **Page Faults**: Lower is better
- **Swap Outs/Ins**: Shows disk activity

### In Activity Log
- Real-time updates of all operations
- Color-coded by type:
  - 🔵 Info (general messages)
  - 🟢 Success (hits)
  - 🟡 Warning (faults, swapping)
  - 🔴 Error (problems)

---

## 💡 Tips for Best Results

### For Demonstration
- **Small RAM** (8 MB) = More swapping = Better visualization
- **Large files** = More pages = More interesting patterns
- **Multiple files** = See interleaved page access

### For Learning
1. **Try FIFO first** - Simplest to understand
2. **Switch to LRU** - See improved performance
3. **Try Optimal** - See theoretical best case
4. **Compare statistics** between algorithms

### For Testing Algorithms
- Sequential access → High hit rate
- Random access → More page faults
- Repeated access → LRU wins
- FIFO with medium RAM → May see Belady's anomaly

---

## 🔍 Understanding the Output

### Example Page Access
```
[12:03:45] ⚠️ PAGE FAULT: example.pdf - Page 5 loaded to Frame 3
           ↳ Evicted: document.txt Page 2 → swapstore.swap
```

**What this means:**
1. Requested page 5 from example.pdf
2. Page wasn't in memory (FAULT)
3. System needed to evict something
4. Chose to evict page 2 of document.txt
5. Wrote evicted page to swap file
6. Loaded requested page into frame 3

### Example Page Hit
```
[12:03:46] ✅ PAGE HIT: example.pdf - Page 5 found in Frame 3
```

**What this means:**
1. Requested same page again
2. Found it in memory (HIT)
3. No disk I/O needed
4. Fast access!

---

## 🧪 Experiment Ideas

### 1. Algorithm Comparison
1. Reset system
2. Upload same files
3. Run with FIFO
4. Note statistics
5. Reset and try LRU
6. Compare hit rates

### 2. RAM Size Impact
1. Try with 4 MB RAM
2. Note page faults
3. Reset with 32 MB RAM
4. See reduced faults

### 3. File Size Impact
1. Upload small files (few pages)
2. Note swapping frequency
3. Upload large files (many pages)
4. See increased swapping

### 4. Access Pattern Impact
- Sequential (auto mode) → Predictable
- Random (manual mode) → Unpredictable
- Repeated (same pages) → High hit rate

---

## 🐛 Troubleshooting

### Server won't start
```bash
# Check if port 3000 is in use
lsof -i :3000
# Kill process if needed
kill -9 <PID>
# Restart
node server.js
```

### Can't upload files
- Ensure you clicked "Initialize System" first
- Check server console for errors
- Try smaller files first

### Page access fails
- Verify Process ID exists (from loaded files)
- Verify Page Number is valid (0 to numPages-1)
- Check browser console (F12) for errors

### Visualization not updating
- Refresh the page
- Restart the server
- Clear browser cache

### Swap file grows too large
- It's normal! Pages are written as evicted
- Reset system to clear it
- File is binary (use hex editor to view)

---

## 📊 Interpreting Results

### Good Performance
- Hit rate > 70%
- Low swap outs/ins ratio
- Minimal page faults

### Poor Performance
- Hit rate < 30%
- High swap activity
- Many page faults
- Usually means: too little RAM or poor algorithm choice

### Algorithm Performance (Typical)
1. **Optimal**: Best (theoretical)
2. **LRU**: Good (realistic)
3. **FIFO**: Okay (simple)

---

## 🗂️ Files Created

### During Runtime
```
swapstore.swap          # Binary swap file (deleted on reset)
uploaded_files/         # Directory with uploaded files
  ├── 1234567890-file1.txt
  └── 1234567891-file2.pdf
```

### Permanent Files
```
server.js              # Backend
script.js              # Frontend
index.html             # UI
styles.css             # Styling
package.json           # Config
README.md              # Documentation
ARCHITECTURE.md        # Technical details
```

---

## 🎓 Key Concepts Demonstrated

1. **Virtual Memory**: Pages appear in memory even when on disk
2. **Page Tables**: Track where each page is located
3. **Page Faults**: Occur when accessing non-resident page
4. **Swapping**: Moving pages between RAM and disk
5. **Page Replacement**: Choosing victim when memory full
6. **Locality of Reference**: Recently used pages likely needed again
7. **Working Set**: Set of pages currently in use

---

## 🔗 Additional Resources

- **README.md** - Full project documentation
- **ARCHITECTURE.md** - Technical implementation details
- **Server console** - Backend logs and errors
- **Browser console** - Frontend logs (F12)

---

## ⚡ Quick Commands

```bash
# Start server
npm start

# Install dependencies
npm install

# Stop server
Ctrl + C

# Reset system
Click "Reset System" button

# Clear swap file
Click "Reset System" or delete swapstore.swap

# Clear uploaded files
rm -rf uploaded_files/
```

---

## 🎯 Success Checklist

- [ ] Server running on port 3000
- [ ] Browser shows SwapStore interface
- [ ] System initialized successfully
- [ ] Files uploaded and showing
- [ ] Can access pages manually
- [ ] Auto mode works
- [ ] Statistics updating
- [ ] Memory visualization shows frames
- [ ] Swap space shows evicted pages
- [ ] Activity log showing events

---

**Happy Swapping! 🎉**

For issues or questions, check the server console and browser console (F12) for detailed error messages.
