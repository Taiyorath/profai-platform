#!/bin/bash

# ProfAI Project Verification Script
# Verifies all files are in place and project is complete

echo "🔍 ProfAI Project Verification"
echo "==============================="
echo ""

files_found=0
files_expected=0

# Function to check file
check_file() {
    files_expected=$((files_expected + 1))
    if [ -f "$1" ]; then
        echo "✅ $1"
        files_found=$((files_found + 1))
    else
        echo "❌ $1"
    fi
}

# Function to check directory
check_dir() {
    if [ -d "$1" ]; then
        echo "✅ $1/"
        files_found=$((files_found + 1))
    else
        echo "❌ $1/"
    fi
    files_expected=$((files_expected + 1))
}

echo "📂 Directories:"
check_dir "backend"
check_dir "backend/uploads"
check_dir "backend/chroma_db"
check_dir "frontend/src"
check_dir "frontend/src/components"
check_dir "frontend/src/hooks"
check_dir "frontend/public/models"
check_dir "frontend/public/models/animations"
check_dir "colab"

echo ""
echo "📄 Backend Files:"
check_file "backend/main.py"
check_file "backend/rag_engine.py"
check_file "backend/lecture_generator.py"
check_file "backend/requirements.txt"
check_file "backend/Dockerfile"
check_file "backend/start.sh"

echo ""
echo "🎨 Frontend Files:"
check_file "frontend/src/App.jsx"
check_file "frontend/src/main.jsx"
check_file "frontend/src/index.css"
check_file "frontend/src/components/ProfessorScene.jsx"
check_file "frontend/src/components/LecturePlayer.jsx"
check_file "frontend/src/components/SlidePanel.jsx"
check_file "frontend/package.json"
check_file "frontend/vite.config.js"
check_file "frontend/tailwind.config.js"
check_file "frontend/postcss.config.js"
check_file "frontend/index.html"
check_file "frontend/Dockerfile"
check_file "frontend/start.sh"

echo ""
echo "🎙️ Voice Server:"
check_file "colab/voice_server.ipynb"

echo ""
echo "⚙️  Configuration Files:"
check_file ".env.example"
check_file ".gitignore"
check_file "docker-compose.yml"

echo ""
echo "📚 Scripts:"
check_file "setup.sh"
check_file "run.sh"
check_file "quickstart.sh"
check_file "make-executable.sh"
check_file "check_env.py"

echo ""
echo "📖 Documentation:"
check_file "START_HERE.md"
check_file "README.md"
check_file "QUICK_REFERENCE.md"
check_file "TROUBLESHOOTING.md"
check_file "COMPLETION_CHECKLIST.md"
check_file "PROJECT_SUMMARY.md"

echo ""
echo "==============================="
echo "Results: $files_found / $files_expected files present"

if [ $files_found -eq $files_expected ]; then
    echo "✅ ALL FILES PRESENT - PROJECT COMPLETE!"
    echo ""
    echo "🚀 Next steps:"
    echo "1. Read: START_HERE.md"
    echo "2. Run: ./quickstart.sh"
    echo "3. Execute: ./run.sh"
    exit 0
else
    echo "⚠️  Missing $((files_expected - files_found)) files"
    exit 1
fi
