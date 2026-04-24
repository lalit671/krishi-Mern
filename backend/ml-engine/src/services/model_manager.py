import json
import logging
import joblib
import threading
from src.config import Config

logger = logging.getLogger("Krishi-ML")

class ModelManager:
    def __init__(self):
        self.farm_model = None
        self.farm_features = []
        self.crop_model = None
        self.disease_model = None
        self.disease_classes = {}
        self.terrain_df = None
        self._lock = threading.RLock()

    def load_all_models(self):
        self.ensure_farm_model()
        self.ensure_crop_model()
        self.ensure_disease_model()
        self.ensure_terrain_data()

    def ensure_farm_model(self):
        if self.farm_model is None:
            with self._lock:
                if self.farm_model is None:
                    self._load_farm_model()
        return self.farm_model is not None

    def ensure_crop_model(self):
        if self.crop_model is None:
            with self._lock:
                if self.crop_model is None:
                    self._load_crop_model()
        return self.crop_model is not None

    def ensure_disease_model(self):
        if self.disease_model is None:
            with self._lock:
                if self.disease_model is None:
                    self._load_disease_model()
        return self.disease_model is not None

    def ensure_terrain_data(self):
        if self.terrain_df is None:
            with self._lock:
                if self.terrain_df is None:
                    self._load_terrain_data()
        return self.terrain_df is not None

    def _load_farm_model(self):
        try:
            model_data = joblib.load(Config.FARM_MODEL_PATH)
            self.farm_model = model_data["model"]
            self.farm_features = model_data["features"]
            logger.info("✅ Farm Yield Rating Model Loaded")
        except Exception as e:
            logger.error(f"❌ Farm model load failed: {e}")

    def _load_crop_model(self):
        try:
            self.crop_model = joblib.load(Config.CROP_MODEL_PATH)
            logger.info("✅ Crop Recommendation Model Loaded")
        except Exception as e:
            logger.error(f"❌ Crop model load failed: {e}")

    def _load_disease_model(self):
        try:
            import onnxruntime as ort
            self.disease_model = ort.InferenceSession(Config.DISEASE_MODEL_PATH)
            
            # Load disease classes if available
            try:
                with open(Config.DISEASE_CLASSES_PATH, 'r') as f:
                    self.disease_classes = json.load(f)
            except FileNotFoundError:
                # Default classes if file doesn't exist
                self.disease_classes = {"0": "healthy", "1": "diseased"}
                logger.warning("Disease classes file not found, using defaults")
            
            logger.info("✅ ONNX Plant Disease Model Loaded")
        except ImportError:
            logger.error("❌ ONNX Runtime not installed. Install with: pip install onnxruntime")
            self.disease_model = None
        except Exception as e:
            logger.error(f"❌ ONNX disease model load failed: {e}")
            self.disease_model = None

    def _load_terrain_data(self):
        try:
            import pandas as pd
            self.terrain_df = pd.read_csv(Config.TERRAIN_DATA_PATH)
            logger.info("✅ Spatial Terrain Dataset Loaded")
        except Exception as e:
            logger.error(f"❌ Spatial terrain load failed: {e}")

models = ModelManager()