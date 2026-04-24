class MandiService {
  /**
   * Get current mandi price for a crop
   */
  async getMandiPrice(cropType) {
    // Mock mandi prices - in production, this would fetch from government API
    const mandiPrices = {
      'Rice': { min: 2800, max: 3000, avg: 2900 },
      'Wheat': { min: 2400, max: 2600, avg: 2500 },
      'Maize': { min: 1800, max: 2000, avg: 1900 },
      'Cotton': { min: 5500, max: 6000, avg: 5750 },
      'Sugarcane': { min: 300, max: 350, avg: 325 },
      'Vegetables': { min: 20, max: 40, avg: 30 },
      'Oilseeds': { min: 5000, max: 6000, avg: 5500 }
    };

    const price = mandiPrices[cropType] || { min: 1000, max: 2000, avg: 1500 };
    
    return {
      crop: cropType,
      ...price,
      unit: 'per quintal',
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Validate price against mandi rates
   */
  validatePrice(cropType, proposedPrice, targetBuyer) {
    // For marketplace, price cannot exceed mandi max
    // For merchant, any price is allowed
    if (targetBuyer === 'marketplace') {
      const mandiPrice = this.getMandiPrice(cropType);
      if (proposedPrice > mandiPrice.max) {
        return {
          valid: false,
          message: `Price cannot exceed mandi maximum of ₹${mandiPrice.max}`,
          maxAllowed: mandiPrice.max
        };
      }
    }
    
    return { valid: true };
  }
}

module.exports = new MandiService();
