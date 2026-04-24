/**
 * KRISHI 2.0 Logistics Abstraction Layer
 * Supports multiple providers (Self, Delhivery, etc.)
 */
class LogisticsService {
  constructor() {
    this.providers = {
      'SELF': {
        name: 'In-House Delivery',
        estimate: (dist) => Math.max(1, Math.ceil(dist / 50)), // 50km per day
        track: (id) => `Order is with local merchant courier. ID: ${id}`
      },
      'EXPRESS': {
        name: 'Express Logistics',
        estimate: (dist) => Math.max(1, Math.ceil(dist / 200)), // 200km per day
        track: (id) => `Express tracking active for ID: ${id}`
      }
    };
  }

  /**
   * Get delivery estimate
   * @param {string} provider 
   * @param {number} distanceKm 
   */
  getETA(provider, distanceKm) {
    const p = this.providers[provider] || this.providers['SELF'];
    const days = p.estimate(distanceKm);
    const date = new Date();
    date.setDate(date.getDate() + days);
    return {
      provider: p.name,
      estimatedDays: days,
      estimatedDate: date.toISOString()
    };
  }

  /**
   * Generate a shipping label/tracking ID
   */
  generateTrackingId(orderId) {
    return `KRI-${orderId.substring(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
}

module.exports = new LogisticsService();
