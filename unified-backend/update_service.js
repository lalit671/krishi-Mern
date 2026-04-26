const fs = require('fs');

const file = 'd:/website/Farmer-s-web-main/unified-backend/src/modules/marketplace/marketplace.service.js';
let content = fs.readFileSync(file, 'utf8');

// Replace processCheckout
content = content.replace(/async processCheckout\(orderData\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async getSellerDashboard)/m, `async processCheckout(orderData) {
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
        
        if (!listing) throw new Error(\`Listing \${listing_id} not found\`);
        if (listing.quantity_kg < quantity_kg) throw new Error(\`Insufficient stock for \${listing.title}\`);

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
        \`INSERT INTO orders (
          buyer_id, total_amount, payment_method, payment_status,
          recipient_name, delivery_address, pincode, phone, upi_transaction_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *\`,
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
          \`INSERT INTO sub_orders (
            order_id, seller_id, delivery_code, total_amount
          ) VALUES ($1, $2, $3, $4) RETURNING *\`,
          [parentOrder.id, sellerId, deliveryCode, subTotal]
        );
        const subOrder = subOrderResult.rows[0];
        subOrders.push(subOrder);

        for (const item of sellerItems) {
          await client.query(
            \`INSERT INTO order_items (
              sub_order_id, listing_id, quantity, price, total
            ) VALUES ($1, $2, $3, $4, $5)\`,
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

  `);

// Replace getSellerDashboard
content = content.replace(/async getSellerDashboard\(farmerId\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async getAllOrders)/m, `async getSellerDashboard(farmerId) {
    const merchantDb = db.getDb('merchant');
    
    // Fetch listings
    const listingsRes = await merchantDb.query(
      'SELECT * FROM listings WHERE farmer_id = $1', 
      [farmerId]
    );
    const myListings = listingsRes.rows;

    // Fetch sub-orders
    const salesRes = await merchantDb.query(\`
      SELECT so.* 
      FROM sub_orders so
      WHERE so.seller_id = $1
      ORDER BY so.created_at DESC
    \`, [farmerId]);
    
    const mySales = salesRes.rows;
    const totalRevenue = mySales.reduce((acc, so) => acc + (parseFloat(so.total_amount) || 0), 0);

    return {
      listings: myListings,
      sales: mySales,
      total_revenue: totalRevenue
    };
  }

  `);

// Replace getMerchantOrders
content = content.replace(/async getMerchantOrders\(merchantId, statusFilter = 'all'\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async advanceOrderStatus)/m, `async getMerchantOrders(merchantId, statusFilter = 'all') {
    const merchantDb = db.getDb('merchant');
    
    try {
      let statusCondition = '';
      const params = [merchantId];
      
      if (statusFilter && statusFilter !== 'all') {
        statusCondition = 'AND so.status = $2';
        params.push(statusFilter);
      }
      
      const result = await merchantDb.query(\`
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
        WHERE so.seller_id = $1 \${statusCondition}
        ORDER BY so.created_at DESC
      \`, params);
      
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

  `);

// Replace advanceOrderStatus
content = content.replace(/async advanceOrderStatus\(orderId, merchantId\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async updateMerchantProduct)/m, `async advanceOrderStatus(orderId, merchantId) {
    const merchantDb = db.getDb('merchant');
    
    try {
      const orderCheck = await merchantDb.query(\`
        SELECT * FROM sub_orders WHERE id = $1 AND seller_id = $2 LIMIT 1
      \`, [orderId, merchantId]);
      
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
        \`UPDATE sub_orders 
         SET status = $1, 
             tracking_history = tracking_history || $2::jsonb
         WHERE id = $3 RETURNING *\`,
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
        message: \`Order status updated to \${nextStatus.replace('_', ' ')}\`,
        requiresDeliveryCode: nextStatus === 'out_for_delivery',
        deliveryCode: updatedOrder.delivery_code
      };
    } catch (error) {
      console.error('Advance order status error:', error);
      throw error;
    }
  }

  `);

// Replace verifyDelivery
content = content.replace(/async verifyDelivery\(orderId, merchantId, deliveryCode\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async health)/m, `async verifyDelivery(orderId, merchantId, deliveryCode) {
    const merchantDb = db.getDb('merchant');
    
    try {
      const orderCheck = await merchantDb.query(\`
        SELECT so.*, o.buyer_id, o.payment_method 
        FROM sub_orders so
        JOIN orders o ON o.id = so.order_id
        WHERE so.id = $1 AND so.seller_id = $2 AND so.status = 'out_for_delivery'
        LIMIT 1
      \`, [orderId, merchantId]);
      
      if (orderCheck.rows.length === 0) throw new Error('Order not found or not ready for delivery');
      
      const order = orderCheck.rows[0];
      
      if (order.delivery_code !== deliveryCode.toUpperCase()) {
        throw new Error('Invalid delivery code');
      }
      
      const result = await merchantDb.query(
        'UPDATE sub_orders SET status = $1, delivered_at = NOW() WHERE id = $2 RETURNING *',
        ['delivered', orderId]
      );
      
      const deliveredOrder = result.rows[0];

      // Publish completion event
      eventBus.publish('ORDER_COMPLETED', deliveredOrder);

      socketService.notifyUser(order.buyer_id, 'ORDER_UPDATED', {
        orderId: deliveredOrder.id,
        status: 'delivered',
        label: 'Delivered',
        timestamp: deliveredOrder.delivered_at
      });
      
      return {
        success: true,
        orderId: deliveredOrder.id,
        status: 'delivered',
        message: 'Delivery verified successfully!'
      };
    } catch (error) {
      console.error('Verify delivery error:', error);
      throw error;
    }
  }

  `);

fs.writeFileSync(file, content);
console.log('marketplace.service.js updated successfully!');
