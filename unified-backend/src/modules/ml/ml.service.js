const mlClient = require('../../utils/httpClient');

class MLService {
  async predict(lat, lon) {
    try {
      const response = await mlClient.get(`/predict?lat=${lat}&lon=${lon}`);
      const data = response.data;
      
      return {
        suitability: data.suitability,
        confidence: data.confidence,
        nitrogen: data.features?.rainfall_proxy_mm || 0,
        features: {
          terrain: data.features?.terrain || 'Unknown',
          rainfall_proxy_mm: data.features?.rainfall_proxy_mm || 0,
          dist_water_km: data.features?.dist_water_km || 0,
          elevation_m: data.features?.elevation_m || 0
        },
        mlServiceStatus: 'online'
      };
    } catch (error) {
      console.error('[ML Service] Prediction failed:', error.message);
      throw new Error('ML service unavailable. Please try again later.');
    }
  }
}

module.exports = new MLService();
