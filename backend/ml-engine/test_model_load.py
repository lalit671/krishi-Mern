import joblib
import os

model_path = 'd:/website/Farmer-s-web-main/backend/ml-engine/data/farm_model.pkl'
try:
    print(f"Attempting to load model from {model_path}...")
    model_data = joblib.load(model_path)
    print("✅ Model loaded successfully!")
    print("Features:", model_data.get("features"))
    print("Model type:", type(model_data.get("model")))
except Exception as e:
    print(f"❌ Failed to load model: {e}")
