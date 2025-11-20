# 🔧 Troubleshooting Guide

## Issue: "Nothing happens when I click Initialize System"

### Solution:
1. **Refresh the browser page** (F5 or Ctrl+R)
2. **Check browser console** (F12 → Console tab)
   - Look for errors
   - Should see "SwapStore frontend loaded"
3. **Check server is running**
   - Terminal should show "SwapStore server running on http://localhost:3000"
4. **Check the Activity Log** on the page for error messages

---

## Issue: "Nothing happens when I upload files"

### Solution:
**You MUST initialize the system FIRST!**

✅ **Correct Order:**
1. Click "Initialize System" button
2. Wait for success message
3. THEN upload files

❌ **Wrong Order:**
- Uploading files before initialization will fail

### How to tell if initialized:
- File input field becomes enabled
- Memory frames appear in the visualization
- Activity log shows "✅ System initialized"

---

## Issue: "File upload still not working"

### Checklist:
1. ✅ Did you click "Initialize System" first?
2. ✅ Did you see the success message?
3. ✅ Is the file input field enabled (not grayed out)?
4. ✅ Is the server still running?

### Debug Steps:
```bash
# Check server terminal for logs
# Should see:
📥 Received initialization request
✅ Sending response: { success: true, numFrames: ... }
```

---

## Issue: "Server won't start"

### Solution:
```bash
# Kill any process on port 3000
lsof -i :3000
kill -9 <PID>

# Restart server
cd /home/big/Documents/SwapStore
node server.js
```

---

## Issue: "Page access fails"

### Solution:
1. Make sure Process ID is valid (check "Loaded Files" section)
2. Make sure Page Number is valid (0 to numPages-1)
3. Check that files were actually uploaded successfully

---

## Testing Steps (Start Fresh)

1. **Stop server** (Ctrl+C in terminal)
2. **Delete old files:**
   ```bash
   rm swapstore.swap
   rm -rf uploaded_files/
   ```
3. **Restart server:**
   ```bash
   node server.js
   ```
4. **Refresh browser** (F5)
5. **Follow correct order:**
   - a. Click "Initialize System"
   - b. Upload files
   - c. Access pages

---

## Quick Test Procedure

### Step 1: Initialize
1. Set RAM size (e.g., 16384 KB)
2. Choose algorithm (FIFO)
3. Click **"Initialize System"**
4. ✅ Wait for green success message

### Step 2: Upload
1. Click "Choose Files"
2. Select `test-file.txt` or any PDF
3. ✅ See file appear in "Loaded Files" section
4. ✅ See number of pages

### Step 3: Access
1. Click **"Auto Access Pages"**
2. ✅ Watch frames filling up
3. ✅ See statistics updating
4. ✅ See activity log showing hits/faults

---

## What Success Looks Like

### After Initialize:
```
✅ System initialized: 4096 frames, FIFO algorithm
Swap file created at: swapstore.swap
📁 You can now upload files!
```

### After Upload:
```
✅ Loaded 1 file(s) successfully
  📄 test-file.txt: 1.82 KB, 1 pages
🎮 You can now access pages!
```

### After Access:
```
⚠️ PAGE FAULT: test-file.txt - Page 0 loaded to Frame 0
✅ PAGE HIT: test-file.txt - Page 0 found in Frame 0
```

---

## Browser Console Check

Open console (F12) and you should see:
```
SwapStore frontend loaded
API Base: http://localhost:3000/api
Sending initialization request...
Response status: 200
Initialization response: {success: true, numFrames: 4096, ...}
```

If you see network errors or CORS errors, the server might not be running.

---

## Server Console Check

Your terminal should show:
```
SwapStore server running on http://localhost:3000
📥 Received initialization request
✅ Sending response: { success: true, numFrames: 4096 }
📥 Received file upload request
Files received: 1
✅ Sending response: { success: true, files: [...] }
```

---

## Common Mistakes

1. ❌ Uploading files before initializing
2. ❌ Not waiting for initialization to complete
3. ❌ Server not running
4. ❌ Wrong port (should be 3000)
5. ❌ Old browser cache (refresh with Ctrl+F5)

---

## Still Not Working?

### Complete Reset:
```bash
# Terminal 1 - Stop server
Ctrl+C

# Clean up
rm swapstore.swap
rm -rf uploaded_files/
rm -rf node_modules/

# Reinstall
npm install

# Start fresh
node server.js

# Terminal 2 - Or use the browser
# Open: http://localhost:3000
```

### Check Files:
```bash
ls -la
# Should see:
# - index.html
# - script.js
# - server.js
# - package.json
# - styles.css
```

---

## Need More Help?

1. Check server terminal for error messages
2. Check browser console (F12) for JavaScript errors
3. Make sure you're on http://localhost:3000 (not file://)
4. Try a different browser
5. Make sure Node.js is installed: `node --version`
