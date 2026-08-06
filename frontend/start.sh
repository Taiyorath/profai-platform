#!/bin/bash

# ProfAI Frontend Startup Script
# Run this when you want to start just the frontend

set -e

echo "🎨 ProfAI Frontend"
echo "==================="

# Check if deps installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "✅ Frontend ready"
echo "🌐 Starting dev server..."
echo ""
echo "Frontend: http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Start
npm run dev
