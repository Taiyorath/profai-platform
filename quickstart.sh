#!/bin/bash

# ProfAI Quick Start - Single Command Setup
# This script does everything needed to run ProfAI locally

echo "🎓 ProfAI Quick Start Setup"
echo "============================"
echo ""

# Check if .env exists, if not create from template
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env (please add your API keys)"
fi

# Backend setup
echo "📦 Setting up Backend..."
cd backend
python3 -m venv venv 2>/dev/null || python -m venv venv
source venv/bin/activate 2>/dev/null || . venv/Scripts/activate
pip install -q -r requirements.txt
mkdir -p uploads chroma_db
cd ..

# Frontend setup
echo "📦 Setting up Frontend..."
cd frontend
npm install -q
cd ..

# Make scripts executable
chmod +x setup.sh run.sh 2>/dev/null

echo ""
echo "✅ Setup Complete!"
echo ""
echo "Next: Get API Keys"
echo "  1. OpenAI: https://platform.openai.com/api-keys"
echo "  2. Google Gemini: https://ai.google.dev/"
echo ""
echo "Then: Update .env with your keys"
echo "  nano .env"
echo ""
echo "Finally: Run"
echo "  ./run.sh"
echo ""
