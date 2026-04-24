// In-memory cart storage (can be moved to Redis/Database later)
const carts = {};

class CartService {
  getCart(userId) {
    if (!carts[userId]) carts[userId] = [];
    return carts[userId];
  }

  async addToCart(userId, listingId, quantity = 1) {
    // Validate listing exists and has stock
    const db = require('../../config/database');
    const merchantDb = db.getDb('merchant');
    
    const { rows } = await merchantDb.query('SELECT * FROM listings WHERE id = $1', [listingId]);
    const listing = rows[0];
    
    if (!listing) {
      throw new Error('Listing not found');
    }
    if (listing.quantity_kg < quantity) {
      throw new Error(`Only ${listing.quantity_kg} units available`);
    }

    const cart = this.getCart(userId);
    const existing = cart.find(i => i.listingId === listingId);

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > listing.quantity_kg) {
        throw new Error(`Cannot add more than ${listing.quantity_kg} units`);
      }
      existing.quantity = newQty;
    } else {
      cart.push({
        listingId,
        title: listing.title,
        price: listing.price_per_kg,
        unit: 'kg',
        image: listing.image,
        category: listing.crop_type,
        quantity,
      });
    }

    const total = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    return { items: cart, total, count: cart.length };
  }

  updateCartItem(userId, listingId, quantity) {
    if (!quantity || quantity < 1) {
      throw new Error('quantity must be >= 1');
    }

    const cart = this.getCart(userId);
    const item = cart.find(i => i.listingId === listingId);
    
    if (!item) {
      throw new Error('Item not in cart');
    }

    item.quantity = quantity;
    const total = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    return { items: cart, total, count: cart.length };
  }

  removeFromCart(userId, listingId) {
    carts[userId] = this.getCart(userId).filter(i => i.listingId !== listingId);
    const cart = carts[userId];
    const total = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    return { items: cart, total, count: cart.length };
  }

  clearCart(userId) {
    carts[userId] = [];
    return { items: [], total: 0, count: 0 };
  }

  getCartSummary(userId) {
    const cart = this.getCart(userId);
    const total = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    return { items: cart, total, count: cart.length };
  }
}

module.exports = new CartService();
