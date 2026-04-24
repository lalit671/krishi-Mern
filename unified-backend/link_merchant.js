require('dotenv').config();
const db = require('./src/config/database');

async function linkListingToMerchant() {
  const merchantDb = db.getDb('merchant');
  try {
    const merchantId = 'bb2d0bbe-58c9-4ec8-81ef-2933b0a153a4'; // Ramu's Merchant ID
    const listingId = '8d3517c2-5b54-438c-af85-9893a96ff393'; // Premium Rice ID
    
    console.log(`Linking listing ${listingId} to merchant ${merchantId}...`);
    
    // Update the listing to have a merchant_id
    const res = await merchantDb.query(
      'UPDATE listings SET merchant_id = $1, target_buyer = $2 WHERE id = $3 RETURNING *',
      [merchantId, 'marketplace', listingId]
    );
    
    if (res.rows.length > 0) {
      console.log('Listing updated successfully!');
      
      // Also ensure it exists in the products table so it shows up in inventory
      console.log('Ensuring product exists in merchant inventory...');
      const prodCheck = await merchantDb.query('SELECT * FROM products WHERE name = $1 AND merchant_id = $2', [res.rows[0].title, merchantId]);
      
      if (prodCheck.rows.length === 0) {
        await merchantDb.query(
          'INSERT INTO products (merchant_id, name, category, price, stock, unit, description, image) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [merchantId, res.rows[0].title, res.rows[0].crop_type, res.rows[0].price_per_kg, Math.floor(parseFloat(res.rows[0].quantity_kg)), 'kg', 'Premium quality rice', res.rows[0].image]
        );
        console.log('Product added to merchant inventory.');
      }
    } else {
      console.log('Listing not found!');
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

linkListingToMerchant();
