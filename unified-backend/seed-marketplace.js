require('dotenv').config();
const { Pool } = require('pg');

const merchantPool = new Pool({
  connectionString: process.env.MERCHANT_DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const sampleListings = [
  {
    farmer_id: '00000000-0000-0000-0000-000000000001',
    title: 'Premium Basmati Rice',
    crop_type: 'Rice',
    price_per_kg: 85,
    quantity_kg: 500,
    location: 'Punjab',
    quality_grade: 'A',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'
  },
  {
    farmer_id: '00000000-0000-0000-0000-000000000002',
    title: 'Organic Wheat',
    crop_type: 'Wheat',
    price_per_kg: 45,
    quantity_kg: 1000,
    location: 'Haryana',
    quality_grade: 'A',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400'
  },
  {
    farmer_id: '00000000-0000-0000-0000-000000000003',
    title: 'Fresh Tomatoes',
    crop_type: 'Vegetables',
    price_per_kg: 30,
    quantity_kg: 200,
    location: 'Maharashtra',
    quality_grade: 'B',
    image: 'https://images.unsplash.com/photo-1546470427-227e9e3e0e4e?w=400'
  },
  {
    farmer_id: '00000000-0000-0000-0000-000000000004',
    title: 'Yellow Corn',
    crop_type: 'Maize',
    price_per_kg: 25,
    quantity_kg: 800,
    location: 'Karnataka',
    quality_grade: 'B',
    image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400'
  },
  {
    farmer_id: '00000000-0000-0000-0000-000000000005',
    title: 'Mustard Seeds',
    crop_type: 'Oilseeds',
    price_per_kg: 95,
    quantity_kg: 300,
    location: 'Rajasthan',
    quality_grade: 'A',
    image: 'https://images.unsplash.com/photo-1599909533730-f9d7e2c1c9b5?w=400'
  },
  {
    farmer_id: '00000000-0000-0000-0000-000000000006',
    title: 'Green Peas',
    crop_type: 'Vegetables',
    price_per_kg: 60,
    quantity_kg: 150,
    location: 'Uttar Pradesh',
    quality_grade: 'A',
    image: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=400'
  }
];

async function seedMarketplace() {
  try {
    console.log('🌱 Seeding marketplace with sample listings...');
    
    // Drop foreign key constraint if exists
    await merchantPool.query(`
      ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_farmer_id_fkey;
    `);
    
    // Add the new columns if they don't exist
    await merchantPool.query(`
      ALTER TABLE listings 
      ADD COLUMN IF NOT EXISTS target_buyer VARCHAR(20) DEFAULT 'marketplace',
      ADD COLUMN IF NOT EXISTS merchant_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS upi_id VARCHAR(100),
      ADD COLUMN IF NOT EXISTS bank_account VARCHAR(100),
      ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(20);
    `);
    
    for (const listing of sampleListings) {
      await merchantPool.query(
        `INSERT INTO listings (farmer_id, title, crop_type, price_per_kg, quantity_kg, location, image, quality_grade, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT DO NOTHING`,
        [
          listing.farmer_id,
          listing.title,
          listing.crop_type,
          listing.price_per_kg,
          listing.quantity_kg,
          listing.location,
          listing.image,
          listing.quality_grade,
          'ACTIVE'
        ]
      );
      console.log(`✓ Added: ${listing.title}`);
    }
    
    console.log('✅ Marketplace seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding marketplace:', error.message);
    process.exit(1);
  }
}

seedMarketplace();
