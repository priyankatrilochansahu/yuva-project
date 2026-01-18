import joblib, numpy as np, os
from app.rule_engine import rule_check
from app.explain import explain_with_shap

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

# model filenames (save these with train script)
MODEL_FILES = {
    "lgbm": "lgbm.pkl",
    "xgb":  "xgb.pkl",
    "rf":   "rf.pkl",
    "logreg": "logreg.pkl",
    # neural net we can save sklearn-wrapped or produce probability from keras separately
}

def _load_model(name):
    path = os.path.join(MODEL_DIR, MODEL_FILES[name])
    return joblib.load(path)

# load all models at import time (simple)
MODELS = {name: _load_model(name) for name in MODEL_FILES}

WEIGHTS = {"lgbm": 0.35, "xgb": 0.30, "rf": 0.20, "logreg": 0.15}

def _make_feature_vector(payload: dict):
    # consistent order used in training
    # numeric encoding for categorical fields
    cgpa = float(payload.get("cgpa", 0))
    tier = int(payload.get("college_tier", 3))
    family_income = float(payload.get("family_income", 0))
    part_time = 1 if payload.get("part_time_job") else 0
    defaults = int(payload.get("previous_defaults", 0))
    age = float(payload.get("age") or 20)
    # feature array
    return np.array([[cgpa, tier, family_income, part_time, defaults, age]])

def calculate_trustscore(payload: dict):
    eligible, msg = rule_check(payload)
    if not eligible:
        return {
            "eligible": False,
            "rule_message": msg,
            "model_scores": {},
            "trustscore": 0.0,
            "top_features": []
        }
    X = _make_feature_vector(payload)
    scores = {}
    for name, model in MODELS.items():
        if hasattr(model, "predict_proba"):
            prob = model.predict_proba(X)[0][1]
        else:
            prob = float(model.predict(X)[0])
        scores[name] = float(prob)

    # ensemble weighted average
    final_prob = sum(scores[m] * WEIGHTS.get(m, 0) for m in scores)
    trustscore = round(final_prob * 100, 2)

    # explain top features using SHAP (returns list of top k features)
    try:
        top_feats = explain_with_shap(MODELS["lgbm"], X)  # pass one model or ensemble explainer
    except Exception as e:
        top_feats = []

    return {
        "eligible": True,
        "rule_message": msg,
        "model_scores": scores,
        "trustscore": trustscore,
        "top_features": top_feats
    }