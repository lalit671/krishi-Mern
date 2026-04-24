require('dotenv').config();
const db = require('./src/config/database');

async function debugOrders() {
  const merchantDb = db.getDb('merchant');
  try {
    console.log('Checking listings...');
    const listings = await merchantDb.query('SELECT id, title, merchant_id, farmer_id FROM listings');
    console.log(`Found ${listings.rows.length} listings`);
    console.log(listings.rows);

    console.log('\nChecking orders...');
    const orders = await merchantDb.query('SELECT id, items FROM orders');
    console.log(`Found ${orders.rows.length} orders`);
    for (const order of orders.rows) {
      console.log(`Order ${order.id}:`, order.items);
    }

    if (listings.rows.length > 0) {
      const mid = listings.rows[0].merchant_id;
      console.log(`\nTesting dashboard query for merchant_id: ${mid}`);
      const dashboardOrders = await merchantDb.query(`
        SELECT DISTINCT o.id
        FROM orders o,
        json_array_elements(o.items::json) as item_json
        JOIN listings l ON l.id::text = (item_json->>'listing_id')
        WHERE l.merchant_id = $1
      `, [mid]);
      console.log(`Found ${dashboardOrders.rows.length} matches for this merchant`);
    }

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await db.closeAll();
  }
}

debugOrders();
