from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.schemas import StudentData, ScoreResponse

# Try to import full risk service, fallback to simple version
try:
    from app.risk_service import calculate_trustscore
    print("✓ Using full ML risk service with all models")
except Exception as e:
    print(f"⚠ Full ML service unavailable ({e}), using simplified version")
    from app.risk_service_simple import calculate_trustscore

app = FastAPI(title="YuvaCred ML Service")

# Add CORS middleware to allow requests from React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok", "message": "YuvaCred ML Service is running"}

@app.post("/risk/score", response_model=ScoreResponse)
def risk_score(payload: StudentData):
    """
    Input: StudentData JSON
    Output: per-model scores, final trustscore (0-100), explanation (top features)
    """
    result = calculate_trustscore(payload.dict())
    return result