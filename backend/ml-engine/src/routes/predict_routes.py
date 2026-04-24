from flask import Blueprint
from src.controllers.predict_controller import health_check, predict_farm, suggest_crop, diagnose_disease, predict_terrain

predict_bp = Blueprint('predict', __name__)

predict_bp.route("/health", methods=["GET"])(health_check)
predict_bp.route("/predict", methods=["GET"])(predict_farm)
predict_bp.route("/predict/crop", methods=["POST"])(suggest_crop)
predict_bp.route("/predict/disease", methods=["POST"])(diagnose_disease)
predict_bp.route("/predict/terrain", methods=["POST"])(predict_terrain)
