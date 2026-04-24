-- Create products table for merchants
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    stock INTEGER DEFAULT 0,
    unit VARCHAR(20) DEFAULT 'kg',
    description TEXT,
    image TEXT,
    upi_id VARCHAR(100),
    bank_account VARCHAR(100),
    ifsc_code VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_products_merchant_id ON products(merchant_id);

-- Add delivery_code column to orders table if not exists
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_code VARCHAR(10);

-- Add delivered_at column for tracking delivery completion
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;

-- Update order status enum to include proper statuses
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check 
CHECK (status IN ('PENDING', 'CONFIRMED', 'ordered', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'CANCELLED'));