#!/bin/bash

# ProfAI Unified Start Script
# Sets up environment/dependencies if needed and starts both backend & frontend (port 5995).

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping ProfAI services...${NC}"
    if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi
    if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
        kill "$BACKEND_PID" 2>/dev/null || true
    fi
    wait 2>/dev/null || true
    echo -e "${GREEN}Services stopped.${NC}"
}

trap cleanup EXIT INT TERM

echo -e "${BLUE}ProfAI Platform - Full Startup${NC}"
echo "======================================"

# 1. Environment file
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
    echo -e "${YELLOW}Creating .env from .env.example...${NC}"
    cp .env.example .env
fi

if [ -f ".env" ]; then
    set -a
    # shellcheck disable=SC1091
    source .env
    set +a
fi

BACKEND_PORT="${PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-5995}"
export PORT="$BACKEND_PORT"
export VITE_BACKEND_URL="${VITE_BACKEND_URL:-http://localhost:$BACKEND_PORT}"

# Check for port conflicts before launching
for check_port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
    if command -v lsof >/dev/null 2>&1 && lsof -ti :"$check_port" >/dev/null 2>&1; then
        echo -e "${RED}Error: Port $check_port is already in use.${NC}"
        echo "Free it with: lsof -ti :$check_port | xargs kill -9"
        exit 1
    fi
done

# 2. Pick compatible Python interpreter (prefer 3.11 / 3.12 / 3.10)
PYTHON_BIN=""
for candidate in python3.11 /opt/homebrew/bin/python3.11 python3.12 /opt/homebrew/bin/python3.12 python3.10 /opt/homebrew/bin/python3.10 python3; do
    if command -v "$candidate" >/dev/null 2>&1; then
        PYTHON_BIN="$(command -v "$candidate")"
        break
    fi
done

if [ -z "$PYTHON_BIN" ]; then
    echo -e "${RED}Error: Python 3 not found. Please install Python 3.10+.${NC}"
    exit 1
fi

# 3. Backend setup & start
echo -e "${BLUE}Preparing Backend (${PYTHON_BIN})...${NC}"
cd "$SCRIPT_DIR/backend"

if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    "$PYTHON_BIN" -m venv venv
fi

# shellcheck disable=SC1091
source venv/bin/activate

if ! python -c "import fastapi, uvicorn" >/dev/null 2>&1; then
    echo "Installing Python dependencies (this may take a few minutes on first run)..."
    pip install --upgrade pip
    pip install -r requirements.txt
fi

mkdir -p uploads chroma_db

export PYTHONUNBUFFERED=1
echo -e "${BLUE}Starting Backend on port ${BACKEND_PORT}...${NC}"
python main.py &
BACKEND_PID=$!

# Wait for backend to start listening
echo "Waiting for backend to become ready..."
for _ in $(seq 1 30); do
    if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
        echo -e "${RED}Backend exited unexpectedly during startup.${NC}"
        exit 1
    fi
    if python -c "import socket; s = socket.create_connection(('127.0.0.1', int('${BACKEND_PORT}')), 1); s.close()" >/dev/null 2>&1; then
        break
    fi
    sleep 1
done

echo -e "${GREEN}Backend started (PID: ${BACKEND_PID})${NC}"

# 4. Frontend setup & start
cd "$SCRIPT_DIR/frontend"

if ! command -v npm >/dev/null 2>&1; then
    echo -e "${RED}Error: npm not found. Please install Node.js 18+ and npm.${NC}"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "Installing Frontend dependencies..."
    npm install --legacy-peer-deps
fi

echo -e "${BLUE}Starting Frontend Portal on port ${FRONTEND_PORT}...${NC}"
npm run dev -- --port "$FRONTEND_PORT" --host --strictPort &
FRONTEND_PID=$!

echo "Waiting for frontend to become ready..."
for _ in $(seq 1 30); do
    if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
        echo -e "${RED}Frontend exited unexpectedly during startup.${NC}"
        exit 1
    fi
    if python -c "import socket; s = socket.create_connection(('127.0.0.1', int('${FRONTEND_PORT}')), 1); s.close()" >/dev/null 2>&1; then
        break
    fi
    sleep 1
done

echo ""
echo "======================================"
echo -e "${GREEN}ProfAI Platform is running!${NC}"
echo ""
echo "  Portal (Frontend): http://localhost:${FRONTEND_PORT}"
echo "  Backend API:       http://localhost:${BACKEND_PORT}"
echo "  API Docs:          http://localhost:${BACKEND_PORT}/docs"
echo ""
echo "Press Ctrl+C to stop all services."
echo "======================================"

wait "$BACKEND_PID" "$FRONTEND_PID"
