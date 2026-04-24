const db = require('../config/database');

/**
 * KRISHI 2.0 Settlement & Escrow Engine
 * Manages financial payouts from Farmer to Merchant
 */
class SettlementService {
  /**
   * Mark funds as "In Escrow" when order is placed
   */
  async holdFunds(orderId, amount) {
    console.log(`[Settlement] Holding ₹${amount} in Escrow for Order: ${orderId}`);
    // In a real DB, this would update a 'settlements' table with status 'ESCROW'
    return true;
  }

  /**
   * Release funds to merchant after successful delivery
   */
  async releaseFunds(orderId, merchantId) {
    const merchantDb = db.getDb('merchant');
    
    try {
      console.log(`[Settlement] Releasing funds to Merchant: ${merchantId} for Order: ${orderId}`);
      
      // Update the order record to reflect settlement
      await merchantDb.query(
        'UPDATE orders SET payment_status = $1, updated_at = NOW() WHERE id = $2',
        ['SETTLED', orderId]
      );
      
      return { success: true, message: 'Merchant settlement complete' };
    } catch (err) {
      console.error('[Settlement] Release failed:', err.message);
      throw err;
    }
  }

  /**
   * Process a refund for cancelled orders
   */
  async processRefund(orderId, amount) {
    console.log(`[Settlement] Processing refund of ₹${amount} for Order: ${orderId}`);
    return { success: true, message: 'Refund initiated' };
  }
}

module.exports = new SettlementService();
