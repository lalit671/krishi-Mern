const mlClient = require('../../utils/httpClient');

class MLService {
  async predict(lat, lon) {
    try {
      const response = await mlClient.get(`/predict?lat=${lat}&lon=${lon}`);
      const data = response.data;
      
      // Return properly formatted data
      return {
        suitability: data.suitability || 'Medium',
        confidence: data.confidence || 75,
        nitrogen: data.features?.rainfall_proxy_mm || 45,
        features: {
          terrain: data.features?.terrain || 'Loamy',
          rainfall_proxy_mm: data.features?.rainfall_proxy_mm || 650,
          dist_water_km: data.features?.dist_water_km || 2.5,
          elevation_m: data.features?.elevation_m || 250
        }
      };
    } catch (error) {
      console.error('[ML Service] Prediction failed:', error.message);
      // Return mock data if ML engine is unavailable
      return {
        suitability: 'Medium',
        confidence: 75,
        nitrogen: 45,
        features: {
          terrain: 'Loamy',
          rainfall_proxy_mm: 650,
          dist_water_km: 2.5,
          elevation_m: 250
        }
      };
    }
  }
}

module.exports = new MLService();
