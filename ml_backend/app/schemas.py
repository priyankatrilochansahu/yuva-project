from pydantic import BaseModel
from typing import Dict, Any, List

class StudentData(BaseModel):
    student_id: int | None = None
    cgpa: float
    college_tier: int
    course: str | None = None
    family_income: float
    part_time_job: bool = False
    previous_defaults: int = 0
    age: int | None = None
    enrollment_status: str | None = "active"
    requested_amount: float | None = 0.0

class ScoreResponse(BaseModel):
    eligible: bool
    rule_message: str
    model_scores: Dict[str, float]          # e.g. {"lgbm":0.84, "xgb":0.81}
    trustscore: float                       # 0-100
    top_features: List[Dict[str, Any]]     # [{"feature":"cgpa","impact":0.3}, ...]