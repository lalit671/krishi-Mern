require('dotenv').config();
const db = require('./src/config/database');

async function processOrderForDemo() {
  const merchantDb = db.getDb('merchant');
  try {
    const orderId = 'bcd8e005-1ede-430d-aed0-88c1bde7fadd';
    console.log(`Processing order ${orderId} to 'shipped' status...`);
    
    const res = await merchantDb.query(
      "UPDATE orders SET status = 'shipped', updated_at = NOW() WHERE id = $1 RETURNING *",
      [orderId]
    );
    
    if (res.rows.length > 0) {
      console.log('Order status updated successfully!');
      console.log('New Status:', res.rows[0].status);
    } else {
      console.log('Order not found!');
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

processOrderForDemo();
