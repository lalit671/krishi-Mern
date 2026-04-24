require('dotenv').config();

const config = {
  // Server
  PORT: process.env.PORT || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Security
  JWT_SECRET: process.env.JWT_SECRET,
  
  // Databases
  FARMER_DATABASE_URL: process.env.FARMER_DATABASE_URL,
  MERCHANT_DATABASE_URL: process.env.MERCHANT_DATABASE_URL,
  
  // External Services
  ML_ENGINE_URL: process.env.ML_INFERENCE_URL || 'http://localhost:5000',
  
  // API Keys
  VISUAL_CROSSING_API_KEY: process.env.VISUAL_CROSSING_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  
  // Monitoring
  SENTRY_DSN: process.env.SENTRY_DSN,
  
  // CORS
  ALLOWED_ORIGINS: process.env.FRONTEND_URLS 
    ? process.env.FRONTEND_URLS.split(',')
    : [
        'http://localhost:3001',
        'http://localhost:3002',
        'http://127.0.0.1:3001',
        'http://127.0.0.1:3002',
        'http://192.168.137.1:3001',
        'http://192.168.137.1:3002'
      ]
};

// Validate critical environment variables
if (!config.JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET is not set. Refusing to start.');
  process.exit(1);
}

if (!config.FARMER_DATABASE_URL) {
  console.error('[FATAL] FARMER_DATABASE_URL is not set. Refusing to start.');
  process.exit(1);
}

module.exports = config;
