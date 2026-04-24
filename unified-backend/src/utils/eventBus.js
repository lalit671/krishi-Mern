const EventEmitter = require('events');

/**
 * KRISHI 2.0 Internal Event Bus
 * Used for asynchronous processing and system decoupling
 */
class KrishiEventBus extends EventEmitter {
  constructor() {
    super();
    // Increase limit for scale
    this.setMaxListeners(50);
  }

  /**
   * Emit an event and log it
   * @param {string} eventName 
   * @param {object} data 
   */
  publish(eventName, data) {
    console.log(`[EventBus] Publishing event: ${eventName}`, { timestamp: new Date().toISOString() });
    this.emit(eventName, data);
  }
}

// Global singleton instance
const eventBus = new KrishiEventBus();

// --- Default System Listeners ---

// Async Notification Listener
eventBus.on('ORDER_PLACED', (order) => {
    console.log(`[Worker] Asynchronously processing notifications for Order: ${order.id}`);
    // Here we would call SMS/Email services
});

// Analytics Listener
eventBus.on('ORDER_COMPLETED', (order) => {
    console.log(`[Worker] Aggregating analytics for completed order: ${order.id}`);
});

module.exports = eventBus;
