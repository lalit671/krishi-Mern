-- Add delivery_code column to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_code VARCHAR(10);

-- Add delivered_at column for tracking delivery completion
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;

-- Update order status enum to include proper statuses
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check 
CHECK (status IN ('PENDING', 'CONFIRMED', 'ordered', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'CANCELLED'));