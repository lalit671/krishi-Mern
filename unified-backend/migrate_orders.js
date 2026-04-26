const { Client } = require('pg');

const dbUrl = 'postgresql://postgres:Rohit%408534820465@db.cutsvymggacgbhrdpili.supabase.co:5432/postgres';

async function migrate() {
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('Connected to DB successfully.');

    await client.query('BEGIN');

    // 1. Rename old orders table to avoid breaking currently while migrating
    console.log('Renaming old orders table to orders_legacy...');
    await client.query('ALTER TABLE IF EXISTS orders RENAME TO orders_legacy');

    // 2. Create new orders table
    console.log('Creating new orders table...');
    await client.query(`
      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        buyer_id UUID NOT NULL,
        total_amount NUMERIC,
        payment_method TEXT,
        payment_status TEXT DEFAULT 'PENDING',
        delivery_address TEXT,
        pincode TEXT,
        phone TEXT,
        recipient_name TEXT,
        upi_transaction_id TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 3. Create sub_orders table
    console.log('Creating sub_orders table...');
    await client.query(`
      CREATE TABLE sub_orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID REFERENCES orders(id),
        seller_id UUID NOT NULL,
        status TEXT DEFAULT 'ordered',
        delivery_code TEXT,
        total_amount NUMERIC,
        delivered_at TIMESTAMP,
        tracking_history JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 4. Create order_items table
    console.log('Creating order_items table...');
    await client.query(`
      CREATE TABLE order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sub_order_id UUID REFERENCES sub_orders(id) ON DELETE CASCADE,
        listing_id UUID,
        quantity INT,
        price NUMERIC,
        total NUMERIC
      );
    `);

    // 5. Create Indices
    console.log('Creating indices...');
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sub_orders_seller ON sub_orders(seller_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_order_items_suborder ON order_items(sub_order_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sub_orders_order ON sub_orders(order_id);`);

    await client.query('COMMIT');
    console.log('Migration completed successfully!');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
  } finally {
    await client.end();
  }
}

migrate();
