import logging
from flask import Flask
from flask_cors import CORS
from src.config import Config
from src.services.model_manager import models
from src.routes.predict_routes import predict_bp
import sentry_sdk
from sentry_sdk.integrations.flask import FlaskIntegration

if Config.SENTRY_DSN:
    sentry_sdk.init(
        dsn=Config.SENTRY_DSN,
        integrations=[FlaskIntegration()],
        traces_sample_rate=1.0,
        profiles_sample_rate=1.0,
    )

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("Krishi-ML")

app = Flask(__name__)
app.secret_key = Config.SECRET_KEY
CORS(app)

# Keep startup light by loading heavy artifacts only when a route needs them.
if Config.PRELOAD_MODELS:
    logger.info("ML_PRELOAD_MODELS enabled; preloading all ML artifacts on boot.")
    models.load_all_models()
else:
    logger.info("ML models will load lazily on first use.")

# Register routes
app.register_blueprint(predict_bp)

if __name__ == "__main__":
    logger.info(f"🚀 Starting Krishi AI Engine on port {Config.PORT}")
    # Enable threaded mode to prevent single requests from blocking the orchestrator
    app.run(host='0.0.0.0', port=Config.PORT, debug=Config.DEBUG_MODE, threaded=True)
