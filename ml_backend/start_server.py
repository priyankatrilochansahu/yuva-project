#!/usr/bin/env python
"""
Start the ML Backend server
Run from ml_backend directory: python start_server.py
"""
import os
import sys

# Add ml_backend to Python path
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting YuvaCred ML Backend on http://localhost:8000")
    print(f"📍 Working directory: {current_dir}")
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
