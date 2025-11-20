#!/bin/bash

echo "🚀 Starting SwapStore - Real Swap Space Management System"
echo "=================================================="
echo ""
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🔧 Starting backend server..."
echo "Server will run on http://localhost:3000"
echo ""
echo "📖 Instructions:"
echo "  1. Open your browser to http://localhost:3000"
echo "  2. Initialize the system with desired RAM size"
echo "  3. Upload files to be divided into pages"
echo "  4. Watch real-time swapping between RAM and disk!"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

node server.js
