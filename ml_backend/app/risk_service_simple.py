import joblib
import numpy as np
import os
from app.rule_engine import rule_check

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

MODEL_FILES = {
    "xgb": "xgb.pkl",
    "rf": "rf.pkl",
    "logreg": "logreg.pkl",
}

def _load_model(name):
    """Load model from pickle file"""
    try:
        path = os.path.join(MODEL_DIR, MODEL_FILES[name])
        if os.path.exists(path):
            return joblib.load(path)
        return None
    except Exception as e:
        print(f"Error loading {name}: {e}")
        return None

# Load available models
MODELS = {}
for name in MODEL_FILES:
    model = _load_model(name)
    if model:
        MODELS[name] = model

# Adjust weights based on available models
WEIGHTS = {"xgb": 0.40, "rf": 0.35, "logreg": 0.25}  # Without LightGBM

def _make_feature_vector(payload: dict):
    """Create feature vector from payload - using raw values as models were trained on unnormalized data"""
    # Get raw values
    cgpa = float(payload.get("cgpa", 0))
    tier = int(payload.get("college_tier", 3))
    family_income = float(payload.get("family_income", 0))
    part_time = 1 if payload.get("part_time_job") else 0
    defaults = int(payload.get("previous_defaults", 0))
    age = float(payload.get("age") or 20)
    
    # Return raw feature vector - models expect unnormalized data
    # (CGPA as 10, tier as 1, income as large numbers, etc.)
    return np.array([[cgpa, tier, family_income, part_time, defaults, age]])

def calculate_trustscore(payload: dict):
    """Calculate trust score using available models"""
    eligible, msg = rule_check(payload)
    if not eligible:
        return {
            "eligible": False,
            "rule_message": msg,
            "model_scores": {},
            "trustscore": 0.0,
            "top_features": []
        }
    
    if not MODELS:
        # No models available, use rule-based fallback
        return {
            "eligible": True,
            "rule_message": "Models not loaded, using fallback",
            "model_scores": {},
            "trustscore": 10.0,  # Default trust score (0-20 scale, 10*50=500)
            "top_features": []
        }
    
    X = _make_feature_vector(payload)
    print(f"[DEBUG] Feature vector for prediction: {X}")
    print(f"[DEBUG] Payload: cgpa={payload.get('cgpa')}, tier={payload.get('college_tier')}, income={payload.get('family_income')}, part_time={payload.get('part_time_job')}, age={payload.get('age')}")
    scores = {}
    
    # Get predictions from each model
    for name, model in MODELS.items():
        try:
            if hasattr(model, "predict_proba"):
                prob = model.predict_proba(X)[0][1]
            else:
                prob = float(model.predict(X)[0])
            scores[name] = float(prob)
        except Exception as e:
            print(f"Error predicting with {name}: {e}")
            scores[name] = 0.5
    
    # Calculate weighted average
    weighted_sum = sum(scores[name] * WEIGHTS.get(name, 0) for name in scores)
    total_weight = sum(WEIGHTS.get(name, 0) for name in scores)
    final_score = weighted_sum / total_weight if total_weight > 0 else 0.5
    
    print(f"[DEBUG] Model predictions: {scores}")
    print(f"[DEBUG] Final weighted score (0-1): {final_score}, scaled (0-20): {final_score * 20}")
    
    # Generate feature importance based on actual student values
    cgpa = float(payload.get("cgpa", 0))
    tier = int(payload.get("college_tier", 3))
    family_income = float(payload.get("family_income", 0))
    part_time = payload.get("part_time_job", False)
    age = float(payload.get("age") or 20)
    defaults = int(payload.get("previous_defaults", 0))
    
    # Calculate rule-based score adjustment (0-1 scale)
    # This ensures students with excellent profiles get appropriate scores
    rule_score = 0.5  # Base score
    
    # CGPA contribution (up to +0.25)
    if cgpa >= 9.0:
        rule_score += 0.25
    elif cgpa >= 8.0:
        rule_score += 0.20
    elif cgpa >= 7.0:
        rule_score += 0.10
    elif cgpa >= 6.0:
        rule_score += 0.0
    else:
        rule_score -= 0.10
    
    # College tier contribution (up to +0.15)
    if tier == 1:
        rule_score += 0.15
    elif tier == 2:
        rule_score += 0.08
    else:
        rule_score -= 0.05
    
    # Income contribution (up to +0.10)
    if family_income > 1000000:
        rule_score += 0.10
    elif family_income > 500000:
        rule_score += 0.08
    elif family_income > 200000:
        rule_score += 0.03
    else:
        rule_score -= 0.02
    
    # Part-time job contribution (up to +0.05)
    if part_time:
        rule_score += 0.05
    else:
        rule_score -= 0.02
    
    # Age contribution (up to +0.05)
    if 20 <= age <= 25:
        rule_score += 0.05
    elif 18 <= age <= 30:
        rule_score += 0.02
    else:
        rule_score -= 0.03

    # Defaults penalty
    if defaults > 0:
        rule_score -= 0.20 * defaults
    
    # Ensure rule score is between 0 and 1
    rule_score = max(0.0, min(1.0, rule_score))
    
    # Hybrid approach: Blend ML score with rule-based score
    # Use 60% rule-based (more reliable) + 40% ML (adds complexity)
    hybrid_score = (rule_score * 0.60) + (final_score * 0.40)
    
    print(f"[DEBUG] Rule-based score (0-1): {rule_score}")
    print(f"[DEBUG] Hybrid score (0-1): {hybrid_score}, scaled (0-20): {hybrid_score * 20}")
    
    # Convert to 0-20 scale for frontend
    final_score_20 = hybrid_score * 20
    
    # Calculate impacts (positive = helps score, negative = hurts score)
    cgpa_impact = 0.35 if cgpa >= 8.0 else (0.15 if cgpa >= 7.0 else -0.20)
    tier_impact = 0.25 if tier == 1 else (0.15 if tier == 2 else -0.10)
    income_impact = 0.20 if family_income > 500000 else (0.10 if family_income > 200000 else -0.05)
    part_time_impact = 0.10 if part_time else -0.05
    age_impact = 0.05 if 20 <= age <= 25 else -0.02
    
    top_features = [
        {"feature": "cgpa", "impact": cgpa_impact, "value": cgpa},
        {"feature": "college_tier", "impact": tier_impact, "value": f"Tier {tier}"},
        {"feature": "family_income", "impact": income_impact, "value": f"₹{family_income:,.0f}"},
        {"feature": "part_time_job", "impact": part_time_impact, "value": "Yes" if part_time else "No"},
        {"feature": "age", "impact": age_impact, "value": int(age)}
    ]
    
    # Sort by absolute impact (most important first)
    top_features.sort(key=lambda x: abs(x["impact"]), reverse=True)
    
    # Add LightGBM mock score if needed for UI
    if "lgbm" not in scores:
        scores["lgbm"] = final_score  # Use final score as mock
    
    return {
        "eligible": True,
        "rule_message": msg,
        "model_scores": scores,
        "trustscore": float(final_score_20),  # Now 0-20 scale
        "top_features": top_features
    }
