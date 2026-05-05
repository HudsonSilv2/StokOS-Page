-- Migration: Add Services (Labor) Table
-- Date: 2026-05-05

-- 0. Ensure UUID extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create services table
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    base_price NUMERIC NOT NULL DEFAULT 0,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable RLS for services
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- 3. Add RLS Policies (using DO blocks to avoid "already exists" errors)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can see services of their store') THEN
        CREATE POLICY "Users can see services of their store" ON services
            FOR SELECT USING (auth.uid() IN (SELECT id FROM profiles WHERE store_id = services.store_id));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage services of their store') THEN
        CREATE POLICY "Users can manage services of their store" ON services
            FOR ALL USING (auth.uid() IN (SELECT id FROM profiles WHERE store_id = services.store_id));
    END IF;
END
$$;

-- 4. Update comanda_items to support services
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE table_name = 'comanda_items' AND column_name = 'service_id') THEN
        ALTER TABLE comanda_items ADD COLUMN service_id UUID REFERENCES services(id) ON DELETE SET NULL;
    END IF;
END
$$;

-- 5. Make part_id nullable in comanda_items
ALTER TABLE comanda_items ALTER COLUMN part_id DROP NOT NULL;
