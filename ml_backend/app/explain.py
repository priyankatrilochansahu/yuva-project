import shap
import numpy as np

FEATURE_NAMES = ["cgpa", "college_tier", "family_income", "part_time_job", "previous_defaults", "age"]

def explain_with_shap(model, X, topk=4):
    # for tree models shap TreeExplainer is efficient
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X)
    # shap_values for binary classification: [0] and [1] arrays — use index 1
    try:
        vals = shap_values[1][0]
    except Exception:
        vals = shap_values[0][0] if isinstance(shap_values, list) else shap_values[0]
    # pair features with absolute impact
    impacts = [{"feature": FEATURE_NAMES[i], "impact": float(vals[i])} for i in range(len(FEATURE_NAMES))]
    # sort by absolute impact
    impacts_sorted = sorted(impacts, key=lambda x: abs(x["impact"]), reverse=True)
    return impacts_sorted[:topk]