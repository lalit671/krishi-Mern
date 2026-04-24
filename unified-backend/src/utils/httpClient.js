const axios = require('axios');
const http = require('http');
const https = require('https');
const config = require('../config/env');

/**
 * Axios instance configured for ML Engine communication
 * Uses keep-alive connections to prevent socket exhaustion
 */
const mlClient = axios.create({
  baseURL: config.ML_ENGINE_URL,
  timeout: 30000, // 30 seconds for ML processing
  httpAgent: new http.Agent({ 
    keepAlive: true, 
    maxSockets: 100 
  }),
  httpsAgent: new https.Agent({ 
    keepAlive: true, 
    maxSockets: 100 
  }),
  headers: { 
    'Connection': 'keep-alive',
    'Content-Type': 'application/json'
  }
});

// Request interceptor for logging
mlClient.interceptors.request.use(
  (config) => {
    console.log(`[ML Client] ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[ML Client] Request error:', error.message);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
mlClient.interceptors.response.use(
  (response) => {
    console.log(`[ML Client] Response received: ${response.status}`);
    return response;
  },
  (error) => {
    if (error.code === 'ECONNREFUSED') {
      console.error('[ML Client] ML Engine is not reachable');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('[ML Client] ML Engine request timed out');
    } else {
      console.error('[ML Client] Error:', error.message);
    }
    return Promise.reject(error);
  }
);

module.exports = mlClient;
