const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.MERCHANT_DATABASE_URL || process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running sub_orders migration...');
    
    const fs = require('fs');
    const path = require('path');
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migrations', 'create_sub_orders_tables.sql'),
      'utf8'
    );
    
    await client.query(migrationSQL);
    
    console.log('✅ Migration completed successfully!');
    console.log('   - Created sub_orders table');
    console.log('   - Created order_items table');
    console.log('   - Added indexes for performance');
    console.log('   - Updated orders table with total_amount column');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
