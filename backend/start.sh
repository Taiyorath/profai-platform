#!/bin/bash

# ProfAI Backend Startup Script
# Run this when you want to start just the backend

set -e

echo "🎓 ProfAI Backend Server"
echo "========================"

# Load environment
if [ -f ../.env ]; then
    export $(cat ../.env | grep -v '#' | xargs)
fi

# Check API key
if [ -z "$OPENAI_API_KEY" ] && [ -z "$GOOGLE_API_KEY" ]; then
    echo "❌ No LLM API key found"
    echo "Set OPENAI_API_KEY or GOOGLE_API_KEY in .env"
    exit 1
fi

# Create virtual environment if needed
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate
source venv/bin/activate

# Install if needed
if [ ! -f "venv/bin/python" ]; then
    pip install -q -r requirements.txt
fi

# Create dirs
mkdir -p uploads chroma_db

echo "✅ Backend ready"
echo "📡 Starting server..."
echo ""
echo "API:  http://localhost:8000"
echo "Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Start
python main.py
