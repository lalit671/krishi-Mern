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

    let sql = 'SELECT id, farmer_id, title, crop_type as category, price_per_kg as price, quantity_kg as stock, location, image, quality_grade, status, target_buyer, merchant_id, upi_id, bank_account, ifsc_code, created_at FROM listings WHERE quantity_kg > 0';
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
    
    try {
      // Check if sub_orders table exists
      const tableCheck = await merchantDb.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'sub_orders'
        )
      `);
      
      const subOrdersExists = tableCheck.rows[0].exists;
      
      if (!subOrdersExists) {
        // Fallback to old orders table if sub_orders doesn't exist
        console.warn('[Marketplace] sub_orders table does not exist, using legacy orders table');
        const result = await merchantDb.query(
          'SELECT * FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC',
          [buyerId]
        );
        return result.rows;
      }
      
      // Query sub_orders with enriched data
      const result = await merchantDb.query(`
        SELECT 
          so.id,
          so.order_id,
          so.seller_id,
          so.delivery_code,
          so.total_amount as total_cost,
          so.status,
          so.tracking_history,
          so.created_at,
          o.payment_method,
          o.payment_status,
          o.upi_transaction_id,
          o.recipient_name,
          o.delivery_address,
          o.pincode,
          o.phone,
          (
            SELECT json_agg(
              json_build_object(
                'listing_id', oi.listing_id,
                'title', l.title,
                'price_per_kg', oi.price,
                'quantity_kg', oi.quantity,
                'total', oi.total,
                'image', l.image,
                'unit', 'kg'
              )
            )
            FROM order_items oi
            LEFT JOIN listings l ON l.id = oi.listing_id
            WHERE oi.sub_order_id = so.id
          ) as items
        FROM sub_orders so
        JOIN orders o ON o.id = so.order_id
        WHERE o.buyer_id = $1
        ORDER BY so.created_at DESC
      `, [buyerId]);
      
      // Transform data to match frontend expectations
      return result.rows.map(order => ({
        id: order.id,
        order_id: order.order_id,
        buyer_id: buyerId,
        items: order.items || [],
        total_cost: parseFloat(order.total_cost || 0),
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        status: order.status,
        delivery_code: order.delivery_code,
        tracking_history: order.tracking_history || [],
        created_at: order.created_at,
        recipient_name: order.recipient_name,
        delivery_address: order.delivery_address,
        pincode: order.pincode,
        phone: order.phone
      }));
    } catch (error) {
      console.error('[Marketplace] Get buyer orders error:', error);
      // Fallback to empty array on error
      return [];
    }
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
      upi_transaction_id,
      idempotency_key
    } = orderData;
    
    // Validation
    if (!buyer_id || !items || items.length === 0) {
      throw new Error('Invalid order data: buyer_id and items are required');
    }
    if (!recipient_name || !delivery_address || !pincode || !phone) {
      throw new Error('Delivery information is required: recipient_name, delivery_address, pincode, phone');
    }

    const merchantDb = db.getDb('merchant');
    const client = await merchantDb.connect();
    
    try {
      await client.query('BEGIN');

      // 1. Group cart items by seller
      const itemsBySeller = {};
      let totalOrderCost = 0;

      for (const item of items) {
        const { listing_id, quantity_kg } = item;
        
        // Lock the listing row
        const { rows } = await client.query(
          'SELECT * FROM listings WHERE id = $1 FOR UPDATE', 
          [listing_id]
        );
        const listing = rows[0];
        
        if (!listing) throw new Error(`Listing ${listing_id} not found`);
        if (listing.quantity_kg < quantity_kg) throw new Error(`Insufficient stock for ${listing.title}`);

        const itemCost = listing.price_per_kg * quantity_kg;
        totalOrderCost += itemCost;

        // Update listing quantity
        await client.query(
          'UPDATE listings SET quantity_kg = quantity_kg - $1 WHERE id = $2', 
          [quantity_kg, listing.id]
        );

        const sellerId = listing.merchant_id || listing.farmer_id;
        if (!itemsBySeller[sellerId]) itemsBySeller[sellerId] = [];
        
        itemsBySeller[sellerId].push({
          listing_id,
          title: listing.title,
          quantity: quantity_kg,
          price: listing.price_per_kg,
          total: itemCost
        });
      }

      // Create parent order
      const paymentStatus = payment_method === 'COD' ? 'PENDING' : 'COMPLETED';
      
      const orderResult = await client.query(
        `INSERT INTO orders (
          buyer_id, total_amount, payment_method, payment_status,
          recipient_name, delivery_address, pincode, phone, upi_transaction_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [
          buyer_id, totalOrderCost, payment_method, paymentStatus,
          recipient_name, delivery_address, pincode, phone, upi_transaction_id || null
        ]
      );
      const parentOrder = orderResult.rows[0];

      // Create sub-orders + items
      const subOrders = [];
      for (const sellerId in itemsBySeller) {
        const sellerItems = itemsBySeller[sellerId];
        const subTotal = sellerItems.reduce((sum, i) => sum + i.total, 0);
        const deliveryCode = Math.random().toString(36).substring(2, 8).toUpperCase();

        const subOrderResult = await client.query(
          `INSERT INTO sub_orders (
            order_id, seller_id, delivery_code, total_amount, tracking_history
          ) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [
            parentOrder.id, 
            sellerId, 
            deliveryCode, 
            subTotal,
            JSON.stringify([{
              status: 'ordered',
              label: 'Order Placed',
              timestamp: new Date().toISOString()
            }])
          ]
        );
        const subOrder = subOrderResult.rows[0];
        subOrders.push(subOrder);

        for (const item of sellerItems) {
          await client.query(
            `INSERT INTO order_items (
              sub_order_id, listing_id, quantity, price, total
            ) VALUES ($1, $2, $3, $4, $5)`,
            [subOrder.id, item.listing_id, item.quantity, item.price, item.total]
          );
        }
      }

      await client.query('COMMIT');
      
      // Publish asynchronous events after commit
      eventBus.publish('ORDER_PLACED', parentOrder);
      
      // Socket timing: only notify seller after successful commit
      for (const sub of subOrders) {
        socketService.notifyUser(sub.seller_id, 'NEW_ORDER_RECEIVED', { 
          orderId: sub.id, 
          amount: sub.total_amount 
        });
      }

      cacheService.flush();

      return {
        success: true,
        order: parentOrder,
        message: 'Order placed successfully!'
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

    // Fetch sub-orders
    const salesRes = await merchantDb.query(`
      SELECT so.* 
      FROM sub_orders so
      WHERE so.seller_id = $1
      ORDER BY so.created_at DESC
    `, [farmerId]);
    
    const mySales = salesRes.rows;
    const totalRevenue = mySales.reduce((acc, so) => acc + (parseFloat(so.total_amount) || 0), 0);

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
      // Check if sub_orders table exists
      const tableCheck = await merchantDb.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'sub_orders'
        )
      `);
      
      const subOrdersExists = tableCheck.rows[0].exists;
      
      let productsRes;
      try {
        productsRes = await merchantDb.query(
          'SELECT * FROM products WHERE merchant_id = $1',
          [merchantId]
        );
      } catch (err) {
        productsRes = { rows: [] };
      }
      
      let orders = [];
      if (subOrdersExists) {
        const ordersRes = await merchantDb.query(`
          SELECT so.id as orderId, so.created_at as createdAt, so.total_amount as totalAmount,
                 so.status, so.delivery_code as deliveryCode, o.payment_method as paymentMethod,
                 o.upi_transaction_id as paymentId
          FROM sub_orders so
          JOIN orders o ON o.id = so.order_id
          WHERE so.seller_id = $1
          ORDER BY so.created_at DESC
        `, [merchantId]);
        
        orders = ordersRes.rows.map(o => ({
          ...o,
          totalAmount: parseFloat(o.totalamount || 0)
        }));
      }
      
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
      
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
      const last7DaysRevenue = orders
        .filter(o => o.status === 'delivered' && new Date(o.createdAt) >= sevenDaysAgo)
        .reduce((sum, o) => sum + o.totalAmount, 0);

      return {
        totalOrders, pendingOrders, processingOrders, shippedOrders,
        deliveredOrders, totalRevenue, totalProducts, lowStockCount,
        lowStockItems, recentOrders,
        analytics: { last7DaysRevenue, avgFulfillmentHours: 0, performanceScore: 100 }
      };
    } catch (error) {
      console.error('Dashboard error:', error);
      return {
        totalOrders: 0, pendingOrders: 0, processingOrders: 0, shippedOrders: 0,
        deliveredOrders: 0, totalRevenue: 0, totalProducts: 0, lowStockCount: 0,
        lowStockItems: [], recentOrders: [],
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
      // Check if sub_orders table exists
      const tableCheck = await merchantDb.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'sub_orders'
        )
      `);
      
      const subOrdersExists = tableCheck.rows[0].exists;
      
      if (!subOrdersExists) {
        console.warn('[Marketplace] sub_orders table does not exist. Run migration: node run-sub-orders-migration.js');
        return [];
      }
      
      let statusCondition = '';
      const params = [merchantId];
      
      if (statusFilter && statusFilter !== 'all') {
        statusCondition = 'AND so.status = $2';
        params.push(statusFilter);
      }
      
      const result = await merchantDb.query(`
        SELECT so.id as orderId, so.created_at as createdAt, so.total_amount as totalAmount,
               so.status, so.delivery_code as deliveryCode, o.payment_method as paymentMethod,
               o.upi_transaction_id as paymentId,
          (
            SELECT json_agg(
              json_build_object(
                'id', l.id,
                'title', l.title,
                'image', l.image,
                'quantity', oi.quantity,
                'unit', 'kg',
                'subtotal', oi.total
              )
            )
            FROM order_items oi
            JOIN listings l ON l.id = oi.listing_id
            WHERE oi.sub_order_id = so.id
          ) as items
        FROM sub_orders so
        JOIN orders o ON o.id = so.order_id
        WHERE so.seller_id = $1 ${statusCondition}
        ORDER BY so.created_at DESC
      `, params);
      
      if (result.rows.length === 0) return [];
      
      return result.rows.map(order => ({
        ...order,
        totalAmount: parseFloat(order.totalamount || 0),
        items: order.items || [],
        trackingHistory: [
          { status: 'ordered', label: 'Order Placed', timestamp: order.createdat }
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
      // Check if sub_orders table exists
      const tableCheck = await merchantDb.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'sub_orders'
        )
      `);
      
      if (!tableCheck.rows[0].exists) {
        throw new Error('Order system not initialized. Please contact administrator.');
      }
      
      const orderCheck = await merchantDb.query(`
        SELECT * FROM sub_orders WHERE id = $1 AND seller_id = $2 LIMIT 1
      `, [orderId, merchantId]);
      
      if (orderCheck.rows.length === 0) throw new Error('Order not found or access denied');
      
      const order = orderCheck.rows[0];
      const currentStatus = order.status || 'ordered';
      
      const statusFlow = {
        'ordered': 'processing',
        'processing': 'shipped',
        'shipped': 'out_for_delivery'
      };
      
      const nextStatus = statusFlow[currentStatus];
      if (!nextStatus) throw new Error('Order cannot be advanced further');
      
      const newEvent = {
        label: nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1).replace('_', ' '),
        timestamp: new Date().toISOString()
      };

      const result = await merchantDb.query(
        `UPDATE sub_orders 
         SET status = $1, 
             tracking_history = tracking_history || $2::jsonb
         WHERE id = $3 RETURNING *`,
        [nextStatus, JSON.stringify(newEvent), orderId]
      );

      const updatedOrder = result.rows[0];
      
      // Get buyer ID from parent order
      const parentOrder = await merchantDb.query('SELECT buyer_id FROM orders WHERE id = $1', [updatedOrder.order_id]);

      socketService.notifyUser(parentOrder.rows[0].buyer_id, 'ORDER_UPDATED', {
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
