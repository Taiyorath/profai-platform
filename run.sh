#!/bin/bash

# ProfAI Run Script - Starts all services

set -e

# Load environment
if [ -f .env ]; then
    export $(cat .env | grep -v '#' | xargs)
fi

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🎓 ProfAI - Starting All Services${NC}"
echo "===================================="
echo ""

# Check required environment variables
if [ -z "$OPENAI_API_KEY" ] && [ -z "$GOOGLE_API_KEY" ]; then
    echo "❌ Error: No LLM API key configured!"
    echo "   Please set OPENAI_API_KEY or GOOGLE_API_KEY in .env"
    exit 1
fi

# ── Start Backend ─────────────────────────────────────────────────────────

echo -e "${BLUE}Starting Backend Server...${NC}"
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
export PYTHONUNBUFFERED=1

# Run in background
python main.py &
BACKEND_PID=$!
echo -e "${GREEN}✅ Backend started (PID: $BACKEND_PID)${NC}"

cd ..

# Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
sleep 3

# ── Start Frontend ────────────────────────────────────────────────────────

echo -e "${BLUE}Starting Frontend Server...${NC}"
cd frontend

npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✅ Frontend started (PID: $FRONTEND_PID)${NC}"

cd ..

echo ""
echo "===================================="
echo -e "${GREEN}✅ All services started!${NC}"
echo ""
echo "Frontend:    http://localhost:5173"
echo "Backend:     http://localhost:8000"
echo "API Docs:    http://localhost:8000/docs"
echo ""
echo "⚠️  Make sure the Colab voice server is running and VOICE_SERVER_URL is set in .env"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Services stopped'" EXIT

# Keep script running
wait
