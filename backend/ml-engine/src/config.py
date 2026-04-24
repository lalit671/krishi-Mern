import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "fallback_secret")
    PORT = int(os.getenv("FLASK_PORT", 5000))
    DEBUG_MODE = os.getenv("FLASK_ENV", "production") == "development"
    PRELOAD_MODELS = os.getenv("ML_PRELOAD_MODELS", "").lower() in {"1", "true", "yes"}
    FARM_MODEL_PATH = os.getenv("MODEL_PATH", "farm_model.pkl")
    CROP_MODEL_PATH = os.getenv("CROP_MODEL_PATH", "crop_model.pkl")
    DISEASE_MODEL_PATH = os.getenv("DISEASE_MODEL_PATH", "plant_model.onnx")
    DISEASE_CLASSES_PATH = os.getenv("DISEASE_CLASSES_PATH", "disease_classes.json")
    TERRAIN_DATA_PATH = os.getenv("TERRAIN_DATA_PATH", "data/uttarakhand_dataset.csv")
    SENTRY_DSN = os.getenv("SENTRY_DSN")
