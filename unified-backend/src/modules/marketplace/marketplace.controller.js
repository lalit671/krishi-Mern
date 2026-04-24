const marketplaceService = require('./marketplace.service');
const cartService = require('./cart.service');
const mandiService = require('./mandi.service');

class MarketplaceController {
  async getListings(req, res) {
    try {
      const listings = await marketplaceService.getListings(req.query);
      res.json(listings);
    } catch (err) {
      console.error('[Marketplace] Get listings error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getBuyerOrders(req, res) {
    try {
      const { buyer_id } = req.query;
      if (!buyer_id) {
        return res.status(400).json({ error: 'buyer_id is required' });
      }
      const orders = await marketplaceService.getBuyerOrders(buyer_id);
      res.json(orders);
    } catch (err) {
      console.error('[Marketplace] Get buyer orders error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async createListing(req, res) {
    try {
      const listingData = {
        ...req.body,
        merchant_id: req.user?.role === 'merchant' ? req.user.userId : req.body.merchant_id
      };
      const listing = await marketplaceService.createListing(listingData);
      res.status(201).json(listing);
    } catch (err) {
      console.error('[Marketplace] Create listing error:', err.message);
      const statusCode = err.message.includes('required') || err.message.includes('must be') ? 400 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async checkout(req, res) {
    try {
      const result = await marketplaceService.processCheckout(req.body);
      res.status(200).json(result);
    } catch (err) {
      console.error('[Marketplace] Checkout error:', err.message);
      res.status(400).json({ error: 'Order failed', details: err.message });
    }
  }

  async getSellerDashboard(req, res) {
    try {
      const dashboard = await marketplaceService.getSellerDashboard(req.params.farmer_id);
      res.json(dashboard);
    } catch (err) {
      console.error('[Marketplace] Dashboard error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getAllOrders(req, res) {
    try {
      const orders = await marketplaceService.getAllOrders();
      res.json(orders);
    } catch (err) {
      console.error('[Marketplace] Get orders error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getMerchantProducts(req, res) {
    try {
      const merchantId = req.user?.userId;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      const products = await marketplaceService.getMerchantProducts(merchantId);
      res.json(products);
    } catch (err) {
      console.error('[Marketplace] Get merchant products error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async createMerchantProduct(req, res) {
    try {
      const productData = {
        ...req.body,
        merchant_id: req.user?.userId || req.body.merchant_id
      };
      const product = await marketplaceService.createMerchantProduct(productData);
      res.status(201).json(product);
    } catch (err) {
      console.error('[Marketplace] Create product error:', err.message);
      const statusCode = err.message.includes('required') ? 400 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async getMerchantDashboard(req, res) {
    try {
      const merchantId = req.user?.userId;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      const dashboard = await marketplaceService.getMerchantDashboard(merchantId);
      res.json(dashboard);
    } catch (err) {
      console.error('[Marketplace] Merchant dashboard error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getMerchantOrders(req, res) {
    try {
      const merchantId = req.user?.userId;
      const { status } = req.query;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      const orders = await marketplaceService.getMerchantOrders(merchantId, status);
      res.json(orders);
    } catch (err) {
      console.error('[Marketplace] Merchant orders error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async advanceOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const merchantId = req.user?.userId;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      const order = await marketplaceService.advanceOrderStatus(orderId, merchantId);
      res.json(order);
    } catch (err) {
      console.error('[Marketplace] Advance order error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async updateMerchantProduct(req, res) {
    try {
      const { productId } = req.params;
      const merchantId = req.user?.userId;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      const product = await marketplaceService.updateMerchantProduct(productId, merchantId, req.body);
      res.json(product);
    } catch (err) {
      console.error('[Marketplace] Update product error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async deleteMerchantProduct(req, res) {
    try {
      const { productId } = req.params;
      const merchantId = req.user?.userId;
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      await marketplaceService.deleteMerchantProduct(productId, merchantId);
      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (err) {
      console.error('[Marketplace] Delete product error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async verifyDelivery(req, res) {
    try {
      const { orderId } = req.params;
      const { deliveryCode } = req.body;
      const merchantId = req.user?.userId;
      
      if (!merchantId) {
        return res.status(401).json({ error: 'Merchant ID required' });
      }
      if (!deliveryCode) {
        return res.status(400).json({ error: 'Delivery code is required' });
      }
      
      const result = await marketplaceService.verifyDelivery(orderId, merchantId, deliveryCode);
      res.json(result);
    } catch (err) {
      console.error('[Marketplace] Verify delivery error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async health(req, res) {
    res.json({ 
      status: 'Marketplace Service is Active', 
      time: new Date().toISOString() 
    });
  }

  // Cart endpoints
  async getCart(req, res) {
    try {
      const cart = cartService.getCartSummary(req.user.userId);
      res.json(cart);
    } catch (err) {
      console.error('[Marketplace] Get cart error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async addToCart(req, res) {
    try {
      const { listingId, quantity = 1 } = req.body;
      if (!listingId) {
        return res.status(400).json({ error: 'listingId is required' });
      }
      const cart = await cartService.addToCart(req.user.userId, listingId, quantity);
      res.json(cart);
    } catch (err) {
      console.error('[Marketplace] Add to cart error:', err.message);
      const statusCode = err.message.includes('not found') ? 404 : 
                        err.message.includes('available') ? 422 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async updateCartItem(req, res) {
    try {
      const { quantity } = req.body;
      const cart = cartService.updateCartItem(req.user.userId, req.params.listingId, quantity);
      res.json(cart);
    } catch (err) {
      console.error('[Marketplace] Update cart error:', err.message);
      const statusCode = err.message.includes('not in cart') ? 404 : 
                        err.message.includes('must be') ? 400 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async removeFromCart(req, res) {
    try {
      const cart = cartService.removeFromCart(req.user.userId, req.params.listingId);
      res.json(cart);
    } catch (err) {
      console.error('[Marketplace] Remove from cart error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async clearCart(req, res) {
    try {
      const cart = cartService.clearCart(req.user.userId);
      res.json(cart);
    } catch (err) {
      console.error('[Marketplace] Clear cart error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getMandiPrice(req, res) {
    try {
      const { cropType } = req.params;
      const price = await mandiService.getMandiPrice(cropType);
      res.json(price);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async validatePrice(req, res) {
    try {
      const { cropType, price, targetBuyer } = req.body;
      const validation = mandiService.validatePrice(cropType, price, targetBuyer);
      res.json(validation);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new MarketplaceController();
