class FieldService {
  /**
   * Get telemetry data for a farm
   */
  getTelemetry(farmId) {
    // Mock real-time telemetry data
    return {
      farmId,
      soilMoisture: Math.floor(Math.random() * 30) + 50, // 50-80%
      phLevel: (Math.random() * 2 + 6).toFixed(1), // 6.0-8.0
      temperature: Math.floor(Math.random() * 10) + 20, // 20-30°C
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get satellite data for a farm
   */
  getSatellite(farmId) {
    // Mock satellite data
    const ndvi = (Math.random() * 0.3 + 0.6).toFixed(2); // 0.6-0.9
    let cropHealthStatus = 'Healthy';
    
    if (ndvi < 0.7) cropHealthStatus = 'Needs Attention';
    else if (ndvi > 0.8) cropHealthStatus = 'Excellent';

    return {
      farmId,
      ndviScore: ndvi,
      cropHealthStatus,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Get advisory for a farm
   */
  getAdvisory(farmId) {
    const advisories = [
      {
        title: 'Irrigation Recommended',
        suggestion: 'Soil moisture levels are dropping. Schedule irrigation within 24 hours.',
        priority: 'High',
        actionRequired: true
      },
      {
        title: 'Optimal Conditions',
        suggestion: 'All parameters are within optimal range. Continue current practices.',
        priority: 'Low',
        actionRequired: false
      },
      {
        title: 'Fertilizer Application Due',
        suggestion: 'Based on crop stage, apply nitrogen-rich fertilizer this week.',
        priority: 'Medium',
        actionRequired: true
      }
    ];

    // Return random advisory
    return advisories[Math.floor(Math.random() * advisories.length)];
  }
}

module.exports = new FieldService();
