#!/bin/bash

echo "🚀 Starting YuvaCred ML Backend..."
echo "📍 Working directory: $(pwd)"

# Activate virtual environment
source ../.venv/bin/activate

# Start uvicorn server
python -m uvicorn app.main:app --reload --port 8000 --host 0.0.0.0
