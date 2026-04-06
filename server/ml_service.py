import pickle
import joblib
import json
import os
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import sys

app = FastAPI(title="Fraud Detection ML Service")

# CORS configuration - allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Also update the Express server CORS to include 8081
# Check if there's a separate config needed

# Model paths
XGB_MODEL_PATH = os.path.join(os.path.dirname(__file__), "xgb_model.json")
IF_MODEL_PATH = os.path.join(os.path.dirname(__file__), "isolation_forest_model.pkl")

# Feature names (must match both models)
FEATURE_NAMES = [
    "IP_Address_Flag",
    "Previous_Fraudulent_Activity",
    "Daily_Transaction_Count",
    "Failed_Transaction_Count_7d",
    "Account_Age",
    "Transaction_Distance",
    "Is_Weekend",
    "IsNight",
    "Time_Since_Last_Transaction",
    "Distance_Avg_Transaction_7d",
    "Transaction_To_Balance_Ratio"
]

# Load models
xgb_model = None
if_model = None
import xgboost as xgb

def load_models():
    global xgb_model, if_model
    try:
        # Load XGBoost model using xgboost package
        xgb_model = xgb.XGBModel()
        xgb_model.load_model(XGB_MODEL_PATH)
        print(f"[ML] XGBoost model loaded successfully")
    except Exception as e:
        print(f"[ML] Failed to load XGBoost: {e}")
        xgb_model = None
    
    try:
        # Load Isolation Forest with joblib
        if_model = joblib.load(IF_MODEL_PATH)
        print(f"[ML] Isolation Forest loaded: {if_model.n_estimators} estimators")
    except Exception as e:
        print(f"[ML] Failed to load Isolation Forest: {e}")
        if_model = None

def predict_xgboost(features: List[float]) -> dict:
    if not xgb_model:
        return {"probability": 0, "is_fraud": False}
    
    try:
        arr = np.array([features])
        probability = xgb_model.predict(arr)[0]
        is_fraud = probability > 0.5
        
        return {"probability": float(probability), "is_fraud": bool(is_fraud)}
    except Exception as e:
        print(f"[XGBoost] Prediction error: {e}")
        return {"probability": 0, "is_fraud": False}

def predict_isolation_forest(features: List[float]) -> dict:
    if not if_model:
        return {"is_anomaly": False, "anomaly_score": 0}
    
    try:
        arr = np.array([features])
        prediction = if_model.predict(arr)[0]
        score = if_model.score_samples(arr)[0]
        
        # prediction: -1 = anomaly, 1 = normal
        # score: negative = anomalous, positive = normal
        is_anomaly = prediction == -1
        anomaly_score = float(score)
        
        return {
            "is_anomaly": bool(is_anomaly),
            "anomaly_score": anomaly_score
        }
    except Exception as e:
        print(f"[Isolation Forest] Prediction error: {e}")
        return {"is_anomaly": False, "anomaly_score": 0}

def calculate_shap_explanation(features: List[float], xgb_result: dict) -> dict:
    """Simple SHAP-like explanation based on feature values and thresholds"""
    try:
        explanations = []
        
        # Feature thresholds based on typical fraud patterns
        thresholds = {
            "IP_Address_Flag": (0, "First time using this IP address"),
            "Previous_Fraudulent_Activity": (0, "Has previous fraud history"),
            "Daily_Transaction_Count": (10, "High transaction frequency today"),
            "Failed_Transaction_Count_7d": (3, "Multiple failed transactions recently"),
            "Account_Age": (30, "New account (risk factor)"),
            "Transaction_Distance": (100, "Unusual transaction distance"),
            "Is_Weekend": (0, "Weekend transaction"),
            "IsNight": (0, "Night-time transaction (unusual hours)"),
            "Time_Since_Last_Transaction": (5, "Very rapid consecutive transactions"),
            "Distance_Avg_Transaction_7d": (50, "Distance deviation from normal"),
            "Transaction_To_Balance_Ratio": (0.5, "High amount relative to balance")
        }
        
        for i, (name, (threshold, description)) in enumerate(thresholds.items()):
            if i >= len(features):
                continue
            
            value = features[i]
            is_anomaly = value > threshold
            
            explanations.append({
                "feature": name,
                "value": float(value),
                "threshold": threshold,
                "is_anomaly": is_anomaly,
                "description": description
            })
        
        # Sort by most anomalous
        explanations.sort(key=lambda x: x["is_anomaly"], reverse=True)
        
        most_affected = explanations[0]["feature"] if explanations else "Unknown"
        
        return {
            "most_affected_feature": most_affected,
            "feature_explanations": explanations[:5]  # Top 5
        }
    except Exception as e:
        print(f"[SHAP] Explanation error: {e}")
        return {"most_affected_feature": "Unknown", "feature_explanations": []}

class TransactionFeatures(BaseModel):
    IP_Address_Flag: float
    Previous_Fraudulent_Activity: float
    Daily_Transaction_Count: float
    Failed_Transaction_Count_7d: float
    Account_Age: float
    Transaction_Distance: float
    Is_Weekend: float
    IsNight: float
    Time_Since_Last_Transaction: float
    Distance_Avg_Transaction_7d: float
    Transaction_To_Balance_Ratio: float

class PredictionRequest(BaseModel):
    features: TransactionFeatures

@app.on_event("startup")
async def startup():
    print("[ML Service] Starting up...")
    load_models()
    print("[ML Service] Ready to serve predictions")

@app.get("/")
async def root():
    return {
        "service": "Fraud Detection ML Service",
        "models": {
            "xgboost": xgb_model is not None,
            "isolation_forest": if_model is not None
        }
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy" if (xgb_model and if_model) else "degraded",
        "models_loaded": {
            "xgboost": xgb_model is not None,
            "isolation_forest": if_model is not None
        }
    }

@app.post("/predict")
async def predict(request: PredictionRequest):
    feature_list = [
        request.features.IP_Address_Flag,
        request.features.Previous_Fraudulent_Activity,
        request.features.Daily_Transaction_Count,
        request.features.Failed_Transaction_Count_7d,
        request.features.Account_Age,
        request.features.Transaction_Distance,
        request.features.Is_Weekend,
        request.features.IsNight,
        request.features.Time_Since_Last_Transaction,
        request.features.Distance_Avg_Transaction_7d,
        request.features.Transaction_To_Balance_Ratio
    ]
    
    xgb_result = predict_xgboost(feature_list)
    if_result = predict_isolation_forest(feature_list)
    shap_result = calculate_shap_explanation(feature_list, xgb_result)
    
    # Combined decision
    is_fraud = xgb_result["is_fraud"] or if_result["is_anomaly"]
    
    return {
        "model_version": "1.0.0",
        "model_trained_at": "2024-01-15",
        "xgboost_estimators": 100,
        "isolation_forest_estimators": 100,
        "is_fraud": is_fraud,
        "xgboost": {
            "probability": xgb_result["probability"],
            "is_fraud": xgb_result["is_fraud"]
        },
        "isolation_forest": {
            "is_anomaly": if_result["is_anomaly"],
            "anomaly_score": if_result["anomaly_score"]
        },
        "shap": shap_result,
        "combined": {
            "fraud_probability": xgb_result["probability"],
            "anomaly_score": if_result["anomaly_score"],
            "is_fraud": is_fraud,
            "fraud_reason": (
                "ML Model" if xgb_result["is_fraud"] and not if_result["is_anomaly"]
                else "Anomaly Detection" if if_result["is_anomaly"] and not xgb_result["is_fraud"]
                else "Combined" if (xgb_result["is_fraud"] and if_result["is_anomaly"])
                else "Normal"
            )
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
