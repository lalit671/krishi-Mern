-- Migration: Add image and payment details to products table
-- Run this on the merchant database

ALTER TABLE products ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS upi_id VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS bank_account VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(20);

SELECT 'Migration completed successfully' AS status;
