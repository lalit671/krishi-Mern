const db = require('../../config/database');
const socketService = require('../../services/socket.service');
const allocationService = require('../../services/allocation.service');
const cacheService = require('../../services/cache.service');
const eventBus = require('../../utils/eventBus');
const logisticsService = require('../../services/logistics.service');
const settlementService = require('../../services/settlement.service');

class MarketplaceService {
  /**
   * Get all listings with optional filtering
   */
  async getListings(filters = {}) {
    const { category, provider, lat, lon } = filters;
    
    // Check Cache first
    const cacheKey = `listings:cat:${category || 'all'}:prov:${provider || 'any'}`;
    const cachedData = cacheService.get(cacheKey);
    if (cachedData) return cachedData;

    let sql = 'SELECT id, farmer_id, title, crop_type as category, price_per_kg as price, quantity_kg as stock, location, image, quality_grade, status, target_buyer, merchant_id, upi_id, bank_account, ifsc_code, created_at, updated_at FROM listings WHERE quantity_kg > 0';
    const params = [];
    
    if (category && category !== 'All') {
      sql += ' AND crop_type ILIKE $' + (params.length + 1);
      params.push(category);
    }
    if (provider) {
      sql += ' AND farmer_id = $' + (params.length + 1);
      params.push(provider);
    }
    
    const merchantDb = db.getDb('merchant');
    const result = await merchantDb.query(sql, params);
    
    const listings = result.rows.map(row => ({
      ...row,
      unit: row.unit || 'kg'
    }));

    // Apply Intelligent Allocation (Smart Ranking)
    const rankedListings = allocationService.rankListings(listings, { lat: parseFloat(lat), lon: parseFloat(lon) });
    
    // Store in cache for 60 seconds
    cacheService.set(cacheKey, rankedListings, 60);

    return rankedListings;
  }

  /**
   * Get buyer orders
   */
  async getBuyerOrders(buyerId) {
    const merchantDb = db.getDb('merchant');
    const result = await merchantDb.query(
      'SELECT * FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC',
      [buyerId]
    );
    return result.rows;
  }

  /**
   * Create new listing with payment details
   */
  async createListing(data) {
    const { 
      farmer_id, title, location, 
      images, quality_grade, target_buyer, merchant_id, 
      upi_id, bank_account, ifsc_code 
    } = data;
    
    // Handle both frontend and backend field names
    const crop_type = data.crop_type || data.category;
    const price_per_kg = data.price_per_kg || data.price;
    const quantity_kg = data.quantity_kg || data.stock;
    
    // Validation
    if (!title || title.length < 3) {
      throw new Error('Title must be at least 3 characters');
    }
    if (!crop_type || !price_per_kg || !quantity_kg || !location || !farmer_id) {
      throw new Error('Missing required fields: crop_type, price, stock, location, and farmer_id are required');
    }
    if (price_per_kg <= 0 || quantity_kg <= 0) {
      throw new Error('Price and quantity must be positive');
    }
    if (!upi_id && !bank_account) {
      throw new Error('Either UPI ID or Bank Account details required');
    }

    const merchantDb = db.getDb('merchant');
    const result = await merchantDb.query(
      `INSERT INTO listings (
        farmer_id, title, crop_type, price_per_kg, quantity_kg, location, 
        image, quality_grade, status, target_buyer, merchant_id, 
        upi_id, bank_account, ifsc_code
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
      [
        farmer_id, title, crop_type, price_per_kg, quantity_kg, location, 
        images?.[0] || null, quality_grade || 'B', 'ACTIVE', 
        target_buyer || 'marketplace', merchant_id || null,
        upi_id || null, bank_account || null, ifsc_code || null
      ]
    );

    return result.rows[0];
  }

  /**
   * Process checkout/order with delivery and payment details
   */
  async processCheckout(orderData) {
    const { 
      buyer_id, 
      items, 
      recipient_name, 
      delivery_address, 
      pincode, 
      phone, 
      payment_method,
      upi_transaction_id 
    } = orderData;
    
    // Validation
    if (!buyer_id || !items || items.length === 0) {
      throw new Error('Invalid order data: buyer_id and items are required');
    }
    if (!recipient_name || !delivery_address || !pincode || !phone) {
      throw new Error('Delivery information is required: recipient_name, delivery_address, pincode, phone');
    }
    if (!payment_method || !['COD', 'UPI', 'CARD'].includes(payment_method)) {
      throw new Error('Valid payment method is required: COD, UPI, or CARD');
    }
    if (payment_method === 'UPI' && !upi_transaction_id) {
      throw new Error('UPI transaction ID is required for UPI payments');
    }

    const merchantDb = db.getDb('merchant');
    const client = await merchantDb.connect();
    
    try {
      await client.query('BEGIN');

      let totalCost = 0;
      const processedItems = [];
      
      // Process each item
      for (const item of items) {
        const { listing_id, quantity_kg } = item;
        
        if (!listing_id || !quantity_kg || quantity_kg <= 0) {
          throw new Error('Invalid item data: listing_id and positive quantity_kg required');
        }

        // Lock the listing row
        const { rows } = await client.query(
          'SELECT * FROM listings WHERE id = $1 FOR UPDATE', 
          [listing_id]
        );
        const listing = rows[0];
        
        if (!listing) {
          throw new Error(`Listing ${listing_id} not found`);
        }
        if (listing.quantity_kg < quantity_kg) {
          throw new Error(`Insufficient stock for ${listing.title}. Available: ${listing.quantity_kg}, Requested: ${quantity_kg}`);
        }

        const newQuantity = listing.quantity_kg - quantity_kg;
        const itemCost = listing.price_per_kg * quantity_kg;
        totalCost += itemCost;

        // Update listing quantity
        await client.query(
          'UPDATE listings SET quantity_kg = $1 WHERE id = $2', 
          [newQuantity, listing.id]
        );

        processedItems.push({
          listing_id,
          title: listing.title,
          quantity_kg,
          price_per_kg: listing.price_per_kg,
          total: itemCost
        });
      }

      // Calculate delivery fee (free for orders above 1000, else 50)
      const deliveryFee = totalCost >= 1000 ? 0 : 50;
      const grandTotal = totalCost + deliveryFee;

      // Generate unique delivery verification code
      const deliveryCode = Math.random().toString(36).substring(2, 8).toUpperCase();

      // Determine payment status based on payment method
      let paymentStatus = 'PENDING';
      let orderStatus = 'ordered'; // Use consistent status naming
      
      if (payment_method === 'COD') {
        paymentStatus = 'PENDING'; // Will be completed on delivery
        orderStatus = 'ordered';
      } else if (payment_method === 'UPI' && upi_transaction_id) {
        paymentStatus = 'COMPLETED'; // Assuming UPI payment is already done
        orderStatus = 'ordered';
      } else if (payment_method === 'CARD') {
        paymentStatus = 'COMPLETED'; // Assuming card payment is processed
        orderStatus = 'ordered';
      }

      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (
          buyer_id, items, total_cost, delivery_fee,
          recipient_name, delivery_address, pincode, phone,
          payment_method, payment_status, upi_transaction_id,
          status, delivery_code
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [
          buyer_id, 
          JSON.stringify(processedItems), 
          grandTotal, 
          deliveryFee,
          recipient_name,
          delivery_address,
          pincode,
          phone,
          payment_method,
          paymentStatus,
          upi_transaction_id || null,
          orderStatus,
          deliveryCode
        ]
      );

      const order = orderResult.rows[0];
      await client.query('COMMIT');
      
      // Publish asynchronous events
      eventBus.publish('ORDER_PLACED', order);
      
      // Flush listings cache as stock has changed
      cacheService.flush();

      return {
        success: true,
        order: order,
        message: payment_method === 'COD' 
          ? 'Order placed successfully! Pay on delivery.' 
          : 'Order placed and payment confirmed!',
        payment_status: paymentStatus,
        order_status: orderStatus,
        delivery_code: deliveryCode
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get seller dashboard data
   */
  async getSellerDashboard(farmerId) {
    const merchantDb = db.getDb('merchant');
    
    // Fetch listings
    const listingsRes = await merchantDb.query(
      'SELECT * FROM listings WHERE farmer_id = $1', 
      [farmerId]
    );
    const myListings = listingsRes.rows;

    // Fetch orders containing this farmer's listings
    const listingIds = myListings.map(l => l.id);
    
    let mySales = [];
    if (listingIds.length > 0) {
      const salesRes = await merchantDb.query(`
        SELECT * FROM orders 
        WHERE EXISTS (
          SELECT 1 FROM json_array_elements(items::json) as item 
          WHERE (item->>'listing_id') = ANY($1::text[])
        )
      `, [listingIds]);
      mySales = salesRes.rows;
    }
    
    const totalRevenue = mySales.reduce((acc, o) => acc + (parseFloat(o.total_cost) || 0), 0);

    return {
      listings: myListings,
      sales: mySales,
      total_revenue: totalRevenue
    };
  }

  /**
   * Get all orders (admin)
   */
  async getAllOrders() {
    const merchantDb = db.getDb('merchant');
    const result = await merchantDb.query('SELECT * FROM orders ORDER BY created_at DESC');
    return result.rows;
  }

  /**
   * Get merchant products
   */
  async getMerchantProducts(merchantId) {
    const merchantDb = db.getDb('merchant');
    const result = await merchantDb.query(
      'SELECT * FROM products WHERE merchant_id = $1 ORDER BY created_at DESC',
      [merchantId]
    );
    return result.rows;
  }

  /**
   * Create merchant product with payment details and add to marketplace
   */
  async createMerchantProduct(data) {
    const { merchant_id, name, category, price, stock, unit, description, image, upi_id, bank_account, ifsc_code } = data;
    
    if (!merchant_id || !name || !category || !price || !stock) {
      throw new Error('Missing required fields');
    }
    if (!upi_id && !bank_account) {
      throw new Error('Either UPI ID or Bank Account details required');
    }

    const merchantDb = db.getDb('merchant');
    
    // Insert into products table
    const productResult = await merchantDb.query(
      'INSERT INTO products (merchant_id, name, category, price, stock, unit, description, image, upi_id, bank_account, ifsc_code) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *',
      [merchant_id, name, category, price, stock, unit || 'kg', description || '', image || null, upi_id || null, bank_account || null, ifsc_code || null]
    );

    const product = productResult.rows[0];

    // Also add to listings table so it appears in marketplace
    await merchantDb.query(
      `INSERT INTO listings (
        farmer_id, title, crop_type, price_per_kg, quantity_kg, location, 
        image, quality_grade, status, target_buyer, merchant_id, 
        upi_id, bank_account, ifsc_code
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        merchant_id, name, category, price, stock, 'Merchant Store',
        image || null, 'A', 'ACTIVE', 'marketplace', merchant_id,
        upi_id || null, bank_account || null, ifsc_code || null
      ]
    );

    return product;
  }

  /**
   * Get merchant dashboard data
   */
  async getMerchantDashboard(merchantId) {
    const merchantDb = db.getDb('merchant');
    
    try {
      // Get merchant products (handle case where table doesn't exist)
      let productsRes;
      try {
        productsRes = await merchantDb.query(
          'SELECT * FROM products WHERE merchant_id = $1',
          [merchantId]
        );
      } catch (err) {
        // Products table doesn't exist, create empty result
        productsRes = { rows: [] };
      }
      
      // Get merchant orders (orders containing merchant's listings) - fix JSON comparison
      const ordersRes = await merchantDb.query(`
        SELECT DISTINCT o.* 
        FROM orders o,
        json_array_elements(o.items::json) as item_json
        JOIN listings l ON l.id::text = (item_json->>'listing_id')
        WHERE l.merchant_id = $1
        ORDER BY o.created_at DESC
      `, [merchantId]);
      
      const orders = ordersRes.rows.map(order => ({
        orderId: order.id,
        createdAt: order.created_at,
        totalAmount: parseFloat(order.total_cost || 0),
        status: order.status || 'ordered',
        paymentMethod: order.payment_method || 'cod',
        paymentId: order.upi_transaction_id,
        deliveryCode: order.delivery_code
      }));
      
      // Calculate stats
      const totalOrders = orders.length;
      const pendingOrders = orders.filter(o => ['ordered', 'processing'].includes(o.status)).length;
      const processingOrders = orders.filter(o => o.status === 'processing').length;
      const shippedOrders = orders.filter(o => ['shipped', 'out_for_delivery'].includes(o.status)).length;
      const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
      const totalRevenue = orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + o.totalAmount, 0);
      const totalProducts = productsRes.rows.length;
      const lowStockItems = productsRes.rows.filter(p => p.stock <= 10);
      const lowStockCount = lowStockItems.length;
      const recentOrders = orders.slice(0, 5);
      
      // Calculate analytics
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
      
      const last7DaysRevenue = orders
        .filter(o => o.status === 'delivered' && new Date(o.createdAt) >= sevenDaysAgo)
        .reduce((sum, o) => sum + o.totalAmount, 0);

      // Average Fulfillment Time (from ordered to shipped)
      const deliveredOrdersWithHistory = ordersRes.rows.filter(o => o.status === 'delivered' && o.tracking_history);
      let totalFulfillmentHours = 0;
      deliveredOrdersWithHistory.forEach(order => {
        const history = order.tracking_history;
        const ordered = history.find(h => h.label === 'Ordered');
        const shipped = history.find(h => h.label === 'Shipped');
        if (ordered && shipped) {
          const diff = new Date(shipped.timestamp) - new Date(ordered.timestamp);
          totalFulfillmentHours += diff / (1000 * 60 * 60);
        }
      });
      const avgFulfillmentHours = deliveredOrdersWithHistory.length > 0 
        ? (totalFulfillmentHours / deliveredOrdersWithHistory.length).toFixed(1) 
        : 0;

      return {
        totalOrders,
        pendingOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        totalRevenue,
        totalProducts,
        lowStockCount,
        lowStockItems,
        recentOrders,
        analytics: {
            last7DaysRevenue,
            avgFulfillmentHours,
            performanceScore: avgFulfillmentHours > 0 ? Math.max(0, 100 - (avgFulfillmentHours * 2)) : 100
        }
      };
    } catch (error) {
      console.error('Dashboard error:', error);
      // Return default values if there's an error
      return {
        totalOrders: 0,
        pendingOrders: 0,
        processingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        totalRevenue: 0,
        totalProducts: 0,
        lowStockCount: 0,
        lowStockItems: [],
        recentOrders: [],
        analytics: { last7DaysRevenue: 0, avgFulfillmentHours: 0, performanceScore: 100 }
      };
    }
  }

  /**
   * Get merchant orders with optional status filter
   */
  async getMerchantOrders(merchantId, statusFilter = 'all') {
    const merchantDb = db.getDb('merchant');
    
    try {
      let statusCondition = '';
      const params = [merchantId];
      
      if (statusFilter && statusFilter !== 'all') {
        statusCondition = 'AND o.status = $2';
        params.push(statusFilter);
      }
      
      // Fix JSON comparison issue by using string comparison
      const result = await merchantDb.query(`
        SELECT DISTINCT o.*, 
          json_agg(
            json_build_object(
              'id', l.id,
              'title', l.title,
              'image', l.image,
              'quantity', COALESCE((item_json->>'quantity_kg')::decimal, (item_json->>'quantity')::decimal, 0),
              'unit', 'kg',
              'subtotal', COALESCE((item_json->>'total')::decimal, (item_json->>'subtotal')::decimal, 0)
            )
          ) as items
        FROM orders o,
        json_array_elements(o.items::json) as item_json
        JOIN listings l ON l.id::text = (item_json->>'listing_id')
        WHERE l.merchant_id = $1 ${statusCondition}
        GROUP BY o.id
        ORDER BY o.created_at DESC
      `, params);
      
      if (result.rows.length === 0) {
        return [];
      }
      
      return result.rows.map(order => ({
        orderId: order.id,
        createdAt: order.created_at,
        totalAmount: parseFloat(order.total_cost || 0),
        status: order.status || 'ordered',
        paymentMethod: order.payment_method || 'cod',
        paymentId: order.upi_transaction_id,
        deliveryCode: order.delivery_code,
        items: order.items || [],
        trackingHistory: [
          {
            status: 'ordered',
            label: 'Order Placed',
            timestamp: order.created_at
          }
        ]
      }));
    } catch (error) {
      console.error('Get merchant orders error:', error);
      return [];
    }
  }

  /**
   * Advance order status to next stage
   */
  async advanceOrderStatus(orderId, merchantId) {
    const merchantDb = db.getDb('merchant');
    
    try {
      // Verify merchant owns this order through listings - fix JSON comparison
      const orderCheck = await merchantDb.query(`
        SELECT DISTINCT o.* 
        FROM orders o,
        json_array_elements(o.items::json) as item_json
        JOIN listings l ON l.id::text = (item_json->>'listing_id')
        WHERE o.id = $1 AND l.merchant_id = $2
        LIMIT 1
      `, [orderId, merchantId]);
      
      if (orderCheck.rows.length === 0) {
        throw new Error('Order not found or access denied');
      }
      
      const order = orderCheck.rows[0];
      const currentStatus = order.status || 'ordered';
      
      // Define status progression (cannot advance to delivered without verification)
      const statusFlow = {
        'ordered': 'processing',
        'processing': 'shipped',
        'shipped': 'out_for_delivery'
        // 'out_for_delivery' to 'delivered' requires delivery code verification
      };
      
      const nextStatus = statusFlow[currentStatus];
      if (!nextStatus) {
        if (currentStatus === 'out_for_delivery') {
          throw new Error('Order is out for delivery. Use delivery verification to complete.');
        } else {
          throw new Error('Order cannot be advanced further');
        }
      }
      
      // Update status and tracking history
      const newEvent = {
        label: nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1).replace('_', ' '),
        timestamp: new Date().toISOString()
      };

      const result = await merchantDb.query(
        `UPDATE orders 
         SET status = $1, 
             tracking_history = tracking_history || $2::jsonb,
             updated_at = NOW() 
         WHERE id = $3 RETURNING *`,
        [nextStatus, JSON.stringify(newEvent), orderId]
      );

      const updatedOrder = result.rows[0];

      // Notify the buyer in real-time
      socketService.notifyUser(updatedOrder.buyer_id, 'ORDER_UPDATED', {
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        label: newEvent.label,
        timestamp: newEvent.timestamp
      });

      return {
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        message: `Order status updated to ${nextStatus.replace('_', ' ')}`,
        requiresDeliveryCode: nextStatus === 'out_for_delivery',
        deliveryCode: updatedOrder.delivery_code
      };
    } catch (error) {
      console.error('Advance order status error:', error);
      throw error;
    }
  }

  /**
   * Update merchant product
   */
  async updateMerchantProduct(productId, merchantId, data) {
    const { name, category, price, stock, unit, description, image } = data;
    
    const merchantDb = db.getDb('merchant');
    
    // Verify merchant owns this product
    const productCheck = await merchantDb.query(
      'SELECT * FROM products WHERE id = $1 AND merchant_id = $2',
      [productId, merchantId]
    );
    
    if (productCheck.rows.length === 0) {
      throw new Error('Product not found or access denied');
    }
    
    // Update product
    const result = await merchantDb.query(
      'UPDATE products SET name = $1, category = $2, price = $3, stock = $4, unit = $5, description = $6, image = $7, updated_at = NOW() WHERE id = $8 AND merchant_id = $9 RETURNING *',
      [name, category, price, stock, unit, description, image, productId, merchantId]
    );
    
    // Also update corresponding listing
    await merchantDb.query(
      'UPDATE listings SET title = $1, crop_type = $2, price_per_kg = $3, quantity_kg = $4, image = $5 WHERE merchant_id = $6 AND title = $7',
      [name, category, price, stock, image, merchantId, productCheck.rows[0].name]
    );
    
    return result.rows[0];
  }

  /**
   * Delete merchant product
   */
  async deleteMerchantProduct(productId, merchantId) {
    const merchantDb = db.getDb('merchant');
    
    // Verify merchant owns this product
    const productCheck = await merchantDb.query(
      'SELECT * FROM products WHERE id = $1 AND merchant_id = $2',
      [productId, merchantId]
    );
    
    if (productCheck.rows.length === 0) {
      throw new Error('Product not found or access denied');
    }
    
    const product = productCheck.rows[0];
    
    // Delete from products table
    await merchantDb.query(
      'DELETE FROM products WHERE id = $1 AND merchant_id = $2',
      [productId, merchantId]
    );
    
    // Also delete corresponding listing
    await merchantDb.query(
      'DELETE FROM listings WHERE merchant_id = $1 AND title = $2',
      [merchantId, product.name]
    );
    
    return { success: true };
  }

  /**
   * Verify delivery with code from farmer
   */
  async verifyDelivery(orderId, merchantId, deliveryCode) {
    const merchantDb = db.getDb('merchant');
    
    try {
      // Verify merchant owns this order and get order details - fix JSON comparison
      const orderCheck = await merchantDb.query(`
        SELECT DISTINCT o.* 
        FROM orders o,
        json_array_elements(o.items::json) as item_json
        JOIN listings l ON l.id::text = (item_json->>'listing_id')
        WHERE o.id = $1 AND l.merchant_id = $2 AND o.status = 'out_for_delivery'
        LIMIT 1
      `, [orderId, merchantId]);
      
      if (orderCheck.rows.length === 0) {
        throw new Error('Order not found, access denied, or not ready for delivery verification');
      }
      
      const order = orderCheck.rows[0];
      
      // Verify delivery code
      if (order.delivery_code !== deliveryCode.toUpperCase()) {
        throw new Error('Invalid delivery code. Please check with the customer.');
      }
      
      // Mark order as delivered
      const result = await merchantDb.query(
        'UPDATE orders SET status = $1, delivered_at = NOW(), updated_at = NOW() WHERE id = $2 RETURNING *',
        ['delivered', orderId]
      );
      
      // If COD, mark payment as completed
      if (order.payment_method === 'COD') {
        await merchantDb.query(
          'UPDATE orders SET payment_status = $1 WHERE id = $2',
          ['COMPLETED', orderId]
        );
      }

      // Release funds to merchant (Escrow Settlement)
      await settlementService.releaseFunds(orderId, merchantId);

      const deliveredOrder = result.rows[0];

      // Publish completion event
      eventBus.publish('ORDER_COMPLETED', deliveredOrder);

      // Notify the buyer in real-time
      socketService.notifyUser(deliveredOrder.buyer_id, 'ORDER_UPDATED', {
        orderId: deliveredOrder.id,
        status: 'delivered',
        label: 'Delivered',
        timestamp: deliveredOrder.delivered_at
      });
      
      return {
        success: true,
        orderId: deliveredOrder.id,
        status: 'delivered',
        message: 'Delivery verified successfully! Order completed.',
        deliveredAt: deliveredOrder.delivered_at
      };
    } catch (error) {
      console.error('Verify delivery error:', error);
      throw error;
    }
  }
}

module.exports = new MarketplaceService();
