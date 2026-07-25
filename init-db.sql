-- PostgreSQL Initialization Script
-- This file runs automatically when PostgreSQL container starts

CREATE TABLE IF NOT EXISTS resi (
    id SERIAL PRIMARY KEY,
    no_resi TEXT NOT NULL UNIQUE,
    penerima TEXT,
    pengirim TEXT,
    telepon TEXT,
    nama_barang TEXT,
    status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'WAITING_CONFIRMATION', 'DIKIRIM', 'PERTIMBANGAN')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_resi_status ON resi(status);
CREATE INDEX IF NOT EXISTS idx_resi_created ON resi(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resi_no_resi ON resi(no_resi);
CREATE INDEX IF NOT EXISTS idx_resi_telepon ON resi(telepon);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_resi_updated_at BEFORE UPDATE ON resi
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed data (optional)
-- INSERT INTO resi (no_resi, penerima, pengirim, telepon, nama_barang, status)
-- VALUES ('JNT123456789', 'Budi', 'Toko A', '08123456789', 'Barang Elektronik', 'PENDING')
-- ON CONFLICT (no_resi) DO NOTHING;
