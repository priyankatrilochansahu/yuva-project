#!/bin/bash
# YuvaCred ML Backend Startup Script

echo "🚀 Starting YuvaCred ML Backend..."
echo "📍 Backend URL: http://localhost:8000"
echo "📊 API Docs: http://localhost:8000/docs"
echo "💡 Press CTRL+C to stop"
echo ""

cd "$(dirname "$0")/ml_backend"
../venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
