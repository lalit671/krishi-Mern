-- Migration: Add delivery and payment fields to orders table
-- Run this to update existing orders table

-- Add delivery information columns
ALTER TABLE orders ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pincode VARCHAR(10);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- Add payment information columns
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) CHECK (payment_method IN ('COD', 'UPI', 'CARD'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS upi_transaction_id VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee DECIMAL(10,2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Update status column to have more options
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'));

-- Update existing orders with default values
UPDATE orders SET 
    recipient_name = 'Not Provided',
    delivery_address = 'Not Provided',
    pincode = '000000',
    phone = '0000000000',
    payment_method = 'COD',
    payment_status = 'COMPLETED',
    delivery_fee = 0,
    updated_at = NOW()
WHERE recipient_name IS NULL;
