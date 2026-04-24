import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import os

def create_farm_model():
    print("Creating dummy Farm Yield model...")
    # 3 classes: Low, Medium, High
    X = np.random.rand(100, 6)
    y = np.random.randint(0, 3, 100)
    model = RandomForestClassifier(n_estimators=10)
    model.fit(X, y)
    
    features = ["elevation_m", "slope_proxy", "soil_texture_idx", "rainfall_proxy", "dist_water_km", "temp_proxy"]
    
    os.makedirs('data', exist_ok=True)
    joblib.dump({"model": model, "features": features}, 'data/farm_model.pkl')
    print("DONE: data/farm_model.pkl created.")

def create_crop_model():
    print("Creating dummy Crop Recommendation model...")
    # 22 common crops
    crops = ['rice', 'maize', 'chickpea', 'kidneybeans', 'pigeonpeas', 'mothbeans', 'mungbean', 'blackgram', 'lentil', 'pomegranate', 'banana', 'mango', 'grapes', 'watermelon', 'muskmelon', 'apple', 'orange', 'papaya', 'coconut', 'cotton', 'jute', 'coffee']
    X = np.random.rand(100, 7)
    y = np.random.choice(crops, 100)
    model = RandomForestClassifier(n_estimators=10)
    model.fit(X, y)
    
    joblib.dump(model, 'crop_model.pkl')
    print("DONE: crop_model.pkl created.")

if __name__ == "__main__":
    create_farm_model()
    create_crop_model()
