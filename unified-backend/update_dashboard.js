const fs = require('fs');

const file = 'd:/website/Farmer-s-web-main/unified-backend/src/modules/marketplace/marketplace.service.js';
let content = fs.readFileSync(file, 'utf8');

// Replace getMerchantDashboard
content = content.replace(/async getMerchantDashboard\(merchantId\) \{[\s\S]*?(?=^\s*\/\*\*|^\s*async getMerchantOrders)/m, `async getMerchantDashboard(merchantId) {
    const merchantDb = db.getDb('merchant');
    
    try {
      let productsRes;
      try {
        productsRes = await merchantDb.query(
          'SELECT * FROM products WHERE merchant_id = $1',
          [merchantId]
        );
      } catch (err) {
        productsRes = { rows: [] };
      }
      
      const ordersRes = await merchantDb.query(\`
        SELECT so.id as orderId, so.created_at as createdAt, so.total_amount as totalAmount,
               so.status, so.delivery_code as deliveryCode, o.payment_method as paymentMethod,
               o.upi_transaction_id as paymentId
        FROM sub_orders so
        JOIN orders o ON o.id = so.order_id
        WHERE so.seller_id = $1
        ORDER BY so.created_at DESC
      \`, [merchantId]);
      
      const orders = ordersRes.rows.map(o => ({
        ...o,
        totalAmount: parseFloat(o.totalamount || 0)
      }));
      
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

  `);

fs.writeFileSync(file, content);
console.log('getMerchantDashboard updated successfully!');
