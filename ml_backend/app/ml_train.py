import pandas as pd, numpy as np, joblib, os
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
import lightgbm as lgb
import xgboost as xgb
from sklearn.metrics import roc_auc_score

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

def generate_synthetic(n=5000, seed=42):
    np.random.seed(seed)
    cgpa = np.random.uniform(5, 10, n)
    tier = np.random.choice([1,2,3], n, p=[0.3,0.4,0.3])
    family_income = np.random.normal(400000, 150000, n).clip(20000, 2000000)
    part_time = np.random.choice([0,1], n, p=[0.6,0.4])
    defaults = np.random.choice([0,1,2], n, p=[0.85,0.12,0.03])
    age = np.random.randint(18, 28, n)
    # label generation: probabilistic function (higher cgpa, tier1, part_time reduces risk)
    score = 0.4*(cgpa/10) + 0.25*(1 - (defaults/2)) + 0.2*(1 - (tier-1)/2) + 0.15*(part_time)
    prob = 1 - score  # lower score => less risk => invert appropriately
    label = (prob > np.random.rand(n)).astype(int)  # 1 = default/risky
    df = pd.DataFrame({
        'cgpa': cgpa, 'college_tier': tier, 'family_income': family_income,
        'part_time_job': part_time, 'previous_defaults': defaults, 'age': age, 'label': label
    })
    return df

def train_and_save():
    df = generate_synthetic(7000)
    X = df.drop('label', axis=1)
    y = df['label']
    X_train, X_test, y_train, y_test = train_test_split(X,y,test_size=0.2,random_state=42)

    # LightGBM
    lgbm = lgb.LGBMClassifier(n_estimators=200)
    lgbm.fit(X_train, y_train)
    joblib.dump(lgbm, os.path.join(MODEL_DIR, "lgbm.pkl"))
    print("lgbm auc:", roc_auc_score(y_test, lgbm.predict_proba(X_test)[:,1]))

    # XGBoost
    xg = xgb.XGBClassifier(use_label_encoder=False, eval_metric='logloss', n_estimators=150)
    xg.fit(X_train, y_train)
    joblib.dump(xg, os.path.join(MODEL_DIR, "xgb.pkl"))
    print("xgb auc:", roc_auc_score(y_test, xg.predict_proba(X_test)[:,1]))

    # RandomForest
    rf = RandomForestClassifier(n_estimators=150)
    rf.fit(X_train, y_train)
    joblib.dump(rf, os.path.join(MODEL_DIR, "rf.pkl"))
    print("rf auc:", roc_auc_score(y_test, rf.predict_proba(X_test)[:,1]))

    # Logistic Regression
    lr = LogisticRegression(max_iter=500)
    lr.fit(X_train, y_train)
    joblib.dump(lr, os.path.join(MODEL_DIR, "logreg.pkl"))
    print("logreg auc:", roc_auc_score(y_test, lr.predict_proba(X_test)[:,1]))

if __name__ == "__main__":
    train_and_save()