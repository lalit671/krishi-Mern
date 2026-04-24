-- Auth Database Schema
-- Run this on BOTH databases (farmer and merchant)

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile VARCHAR(20) UNIQUE NOT NULL,
    pin VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('farmer', 'merchant', 'admin')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index on mobile for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Farmers table (linked to users)
CREATE TABLE IF NOT EXISTS farmers (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    village VARCHAR(255),
    primary_crop VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Farms table
CREATE TABLE IF NOT EXISTS farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES farmers(id) ON DELETE CASCADE,
    land_size DECIMAL(10,2),
    land_unit VARCHAR(20),
    soil_type VARCHAR(50),
    irrigation_source VARCHAR(50),
    location JSONB,
    primary_crop VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    farmer_id UUID REFERENCES farmers(id) ON DELETE CASCADE,
    crop VARCHAR(100),
    task VARCHAR(255) NOT NULL,
    category VARCHAR(50),
    priority VARCHAR(20),
    status VARCHAR(20) DEFAULT 'Pending',
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Merchants table (linked to users)
CREATE TABLE IF NOT EXISTS merchants (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    business_name VARCHAR(255),
    location VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Products table (for merchants)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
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
    created_at TIMESTAMP DEFAULT NOW()
);

-- Listings table (marketplace)
CREATE TABLE IF NOT EXISTS listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    crop_type VARCHAR(100),
    price_per_kg DECIMAL(10,2) NOT NULL,
    quantity_kg DECIMAL(10,2) NOT NULL,
    location VARCHAR(255),
    image TEXT,
    quality_grade VARCHAR(10),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    target_buyer VARCHAR(20) DEFAULT 'marketplace',
    merchant_id VARCHAR(255),
    upi_id VARCHAR(100),
    bank_account VARCHAR(100),
    ifsc_code VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Orders table (marketplace)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id VARCHAR(255) NOT NULL,
    items JSONB NOT NULL,
    total_cost DECIMAL(10,2) NOT NULL,
    delivery_fee DECIMAL(10,2) DEFAULT 0,
    
    -- Delivery Information
    recipient_name VARCHAR(255) NOT NULL,
    delivery_address TEXT NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    
    -- Payment Information
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('COD', 'UPI', 'CARD')),
    payment_status VARCHAR(20) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    upi_transaction_id VARCHAR(100),
    
    -- Order Status
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_farmers_mobile ON farmers(mobile);
CREATE INDEX IF NOT EXISTS idx_farms_farmer_id ON farms(farmer_id);
CREATE INDEX IF NOT EXISTS idx_tasks_farmer_id ON tasks(farmer_id);
CREATE INDEX IF NOT EXISTS idx_tasks_farm_id ON tasks(farm_id);
CREATE INDEX IF NOT EXISTS idx_merchants_mobile ON merchants(mobile);
CREATE INDEX IF NOT EXISTS idx_products_merchant_id ON products(merchant_id);
CREATE INDEX IF NOT EXISTS idx_listings_farmer_id ON listings(farmer_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
