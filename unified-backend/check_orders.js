require('dotenv').config();
const db = require('./src/config/database');

async function checkSpecificOrders() {
  const merchantDb = db.getDb('merchant');
  try {
    const orderIds = ['bcd8e005-1ede-430d-aed0-88c1bde7fadd', 'b31156c8-e027-49d4-8b53-bc725127226c'];
    
    for (const id of orderIds) {
      console.log(`\n--- Checking Order: ${id} ---`);
      const res = await merchantDb.query('SELECT * FROM orders WHERE id = $1', [id]);
      if (res.rows.length === 0) {
        console.log('Order not found!');
        continue;
      }
      
      const order = res.rows[0];
      const items = Array.isArray(order.items) ? order.items : JSON.parse(order.items);
      
      for (const item of items) {
        console.log(`Checking Listing ID: ${item.listing_id} for product ${item.title}`);
        const listRes = await merchantDb.query('SELECT id, title, farmer_id, merchant_id FROM listings WHERE id = $1', [item.listing_id]);
        if (listRes.rows.length > 0) {
          console.log(`Listing Owner - Farmer: ${listRes.rows[0].farmer_id}, Merchant: ${listRes.rows[0].merchant_id}`);
        } else {
          console.log('Listing details not found in listings table!');
        }
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

checkSpecificOrders();
