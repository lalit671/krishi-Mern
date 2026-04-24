require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function initDatabase() {
  try {
    console.log('🔧 Initializing KRISHI 2.0 Databases...');
    console.log('');
    
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    
    // Initialize Farmer DB
    console.log('📋 Setting up Farmer Database...');
    const farmerPool = new Pool({
      connectionString: (process.env.FARMER_DATABASE_URL || process.env.DATABASE_URL || "").split('?')[0],
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    });
    
    console.log('   Creating tables in Farmer DB...');
    await farmerPool.query(schema);
    console.log('   ✅ Farmer DB initialized');
    await farmerPool.end();
    
    console.log('');
    
    // Initialize Merchant DB
    console.log('📋 Setting up Merchant Database...');
    const merchantPool = new Pool({
      connectionString: (process.env.MERCHANT_DATABASE_URL || "").split('?')[0],
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    });
    
    console.log('   Creating tables in Merchant DB...');
    await merchantPool.query(schema);
    console.log('   ✅ Merchant DB initialized');
    await merchantPool.end();
    
    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log('✅ All databases initialized successfully!');
    console.log('════════════════════════════════════════════════════════════');
    console.log('');
    console.log('Tables created:');
    console.log('  - users (authentication)');
    console.log('  - farmers');
    console.log('  - farms');
    console.log('  - tasks');
    console.log('  - merchants');
    console.log('  - products');
    console.log('  - listings');
    console.log('  - orders');
    console.log('');
    console.log('Next steps:');
    console.log('  1. Start unified backend: npm start');
    console.log('  2. Start ML engine: cd ../backend/ml-engine && python app.py');
    console.log('  3. Start frontend: cd ../farmapp && npm run dev');
    console.log('');
    
    process.exit(0);
  } catch (err) {
    console.error('');
    console.error('════════════════════════════════════════════════════════════');
    console.error('❌ Database initialization failed!');
    console.error('════════════════════════════════════════════════════════════');
    console.error('');
    console.error('Error:', err.message);
    console.error('');
    console.error('Please check:');
    console.error('  1. Database URLs in .env file');
    console.error('  2. Database is accessible');
    console.error('  3. Database credentials are correct');
    console.error('');
    process.exit(1);
  }
}

initDatabase();
