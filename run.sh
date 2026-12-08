#!/bin/bash

# ProfAI Run Script - Starts backend & frontend services

set -e

# Load environment if present
if [ -f .env ]; then
    export $(cat .env | grep -v '#' | xargs)
fi

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🎓 ProfAI Platform - Starting Services${NC}"
echo "======================================"

# ── Start Backend ─────────────────────────────────────────────────────────

echo -e "${BLUE}Starting Backend Server...${NC}"
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
fi

export PYTHONUNBUFFERED=1

# Run backend
python main.py &
BACKEND_PID=$!
echo -e "${GREEN}✅ Backend started (PID: $BACKEND_PID)${NC}"

cd ..

# Wait for backend
sleep 2

# ── Start Frontend ────────────────────────────────────────────────────────

echo -e "${BLUE}Starting Frontend Server...${NC}"
cd frontend

npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✅ Frontend started (PID: $FRONTEND_PID)${NC}"

cd ..

echo ""
echo "======================================"
echo -e "${GREEN}✅ Services running!${NC}"
echo ""
echo "Frontend:    http://localhost:5995 (or assigned Vite port)"
echo "Backend:     http://localhost:8000"
echo "API Docs:    http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Services stopped'" EXIT INT TERM

wait

