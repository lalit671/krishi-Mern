
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const pool = new Pool({
  connectionString: (process.env.DATABASE_URL || "").split('?')[0],
  ssl: (process.env.DATABASE_URL || "").includes("sslmode=require") ? { rejectUnauthorized: false } : false
});

async function seed() {
  try {
    console.log('🌱 Seeding Marketplace data...');
    console.log('🔗 DB URL:', process.env.DATABASE_URL ? 'PRESENT' : 'MISSING');
    
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not defined in environment');
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS listings (
        id SERIAL PRIMARY KEY,
        farmer_id TEXT NOT NULL,
        title TEXT NOT NULL,
        crop_type TEXT NOT NULL,
        price_per_kg DECIMAL NOT NULL,
        quantity_kg INTEGER NOT NULL,
        location TEXT,
        image TEXT,
        status TEXT DEFAULT 'ACTIVE',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Clear existing (optional for fresh start)
    await pool.query('DELETE FROM listings');

    // 3. Insert Demo Data
    const demoListings = [
      ['farm-123', 'Premium Basmati Rice', 'Grains', 85, 500, 'Punjab', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400'],
      ['farm-123', 'Organic Alphonso Mangoes', 'Fruits', 120, 200, 'Maharashtra', 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=80&w=400'],
      ['farm-456', 'Fresh Organic Tomatoes', 'Vegetables', 40, 1000, 'Karnataka', 'https://images.unsplash.com/photo-1561131245-c9e2c247097e?auto=format&fit=crop&q=80&w=400'],
      ['farm-789', 'Desi Ghee (Pure)', 'Dairy', 650, 50, 'Haryana', 'https://images.unsplash.com/photo-1589927986089-35812388d1f4?auto=format&fit=crop&q=80&w=400'],
      ['farm-123', 'Natural Turmeric Powder', 'Spices', 180, 100, 'Kerala', 'https://images.unsplash.com/photo-1615485290382-441e4d0c9cb5?auto=format&fit=crop&q=80&w=400']
    ];

    for (const listing of demoListings) {
      await pool.query(
        'INSERT INTO listings (farmer_id, title, crop_type, price_per_kg, quantity_kg, location, image) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        listing
      );
    }

    console.log('✅ Marketplace seeded with 5 items.');
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
