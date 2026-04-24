require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.MERCHANT_DATABASE_URL
});

async function runMigration() {
  const client = await pool.connect();
  try {
    console.log('Running migration: add_products_columns.sql');
    
    const sql = fs.readFileSync(
      path.join(__dirname, 'migrations', 'add_products_columns.sql'),
      'utf8'
    );
    
    await client.query(sql);
    console.log('✅ Migration completed successfully');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
