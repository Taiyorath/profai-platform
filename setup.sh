#!/bin/bash

# ProfAI Complete Setup Script
# Installs all dependencies and sets up both frontend and backend

set -e

echo "🎓 ProfAI Complete Setup"
echo "========================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  Creating .env file from template..."
    cp .env.example .env
    echo "📝 Please edit .env with your API keys before running the project"
    echo ""
fi

# ── Backend Setup ─────────────────────────────────────────────────────────

echo ""
echo "🔧 Setting up Backend..."
echo "========================"

cd backend

# Create virtual environment
if [ ! -d "venv" ]; then
    echo "📦 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "📚 Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create necessary directories
mkdir -p uploads
mkdir -p chroma_db

echo "✅ Backend setup complete!"

cd ..

# ── Frontend Setup ────────────────────────────────────────────────────────

echo ""
echo "🎨 Setting up Frontend..."
echo "========================"

cd frontend

# Install dependencies
echo "📦 Installing Node dependencies..."
if command -v npm &> /dev/null; then
    npm install
else
    echo "⚠️  npm not found. Please install Node.js and npm first"
    exit 1
fi

echo "✅ Frontend setup complete!"

cd ..

# ── Summary ───────────────────────────────────────────────────────────────

echo ""
echo "🎉 Setup Complete!"
echo "=================="
echo ""
echo "Next steps:"
echo "1. Edit .env with your API keys (OPENAI_API_KEY or GOOGLE_API_KEY)"
echo "2. Start the Colab notebook for voice generation"
echo "3. Run: ./run.sh (or start services individually)"
echo ""
echo "Quick start commands:"
echo "  Backend:  cd backend && source venv/bin/activate && python main.py"
echo "  Frontend: cd frontend && npm run dev"
echo ""
