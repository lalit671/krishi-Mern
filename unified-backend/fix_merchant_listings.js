require('dotenv').config();
const db = require('./src/config/database');

async function fixMerchantListings() {
  const merchantDb = db.getDb('merchant');
  try {
    console.log('Starting migration to fix merchant_id in listings...');
    
    // Update listings by matching farmer_id with users who have merchant role
    const result = await merchantDb.query(`
      UPDATE listings 
      SET merchant_id = farmer_id 
      WHERE merchant_id IS NULL 
      AND farmer_id IN (
        SELECT id FROM users WHERE role = 'merchant'
      )
      RETURNING id, title, merchant_id;
    `);
    
    console.log(`Successfully updated ${result.rows.length} listings.`);
    result.rows.forEach(row => {
      console.log(`- Linked Listing: "${row.title}" (ID: ${row.id}) to Merchant: ${row.merchant_id}`);
    });

    if (result.rows.length === 0) {
      console.log('No listings were found that needed updating, or no merchants found with those IDs.');
      
      // Fallback: If for some reason the users table is not in the same DB or role mismatch,
      // let's check if there are any listings with 'Merchant Store' as location (common for merchant listings)
      const fallbackResult = await merchantDb.query(`
        UPDATE listings 
        SET merchant_id = farmer_id 
        WHERE merchant_id IS NULL 
        AND location = 'Merchant Store'
        RETURNING id, title;
      `);
      
      if (fallbackResult.rows.length > 0) {
        console.log(`Fallback: Updated ${fallbackResult.rows.length} listings based on location.`);
      }
    }

  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await db.closeAll();
  }
}

fixMerchantListings();
