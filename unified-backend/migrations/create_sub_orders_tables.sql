-- Migration: Create sub_orders and order_items tables for multi-seller order support
-- This enables proper order tracking per merchant/seller

-- Create sub_orders table
CREATE TABLE IF NOT EXISTS sub_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    seller_id VARCHAR(255) NOT NULL,
    delivery_code VARCHAR(10),
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'ordered' CHECK (status IN ('ordered', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled')),
    tracking_history JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sub_order_id UUID REFERENCES sub_orders(id) ON DELETE CASCADE,
    listing_id UUID NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sub_orders_order_id ON sub_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_sub_orders_seller_id ON sub_orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_order_items_sub_order_id ON order_items(sub_order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_listing_id ON order_items(listing_id);

-- Update orders table to add total_amount column if it doesn't exist (handles both total_cost and total_amount)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2);

-- Migrate existing orders data - check which column exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'total_cost') THEN
        UPDATE orders SET total_amount = total_cost WHERE total_amount IS NULL;
    END IF;
END $$;
