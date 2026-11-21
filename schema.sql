-- ============================================================================
-- TAHU WALIK (@tahuwaliku) - Pre-Order Database Schema for Supabase
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- Aktifkan extension UUID (umumnya sudah aktif di Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL PRODUCTS (Menu Tahu Walik)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '/produk-tahu-walik.jpg',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_sort_order
  ON public.products (sort_order ASC, created_at ASC);

-- ----------------------------------------------------------------------------
-- 2. TABEL ORDERS (Pesanan Pre-Order)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_wa TEXT NOT NULL,
  pickup_day TEXT NOT NULL DEFAULT 'Kamis',
  notes TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_price INTEGER NOT NULL CHECK (total_price >= 0),
  payment_method TEXT NOT NULL DEFAULT 'QRIS',
  status_bayar TEXT NOT NULL DEFAULT 'UNPAID'
    CHECK (status_bayar IN ('UNPAID', 'PAID')),
  status_pesanan TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status_pesanan IN ('PENDING', 'CONFIRMED', 'SELESAI', 'DIBATALKAN')),
  expired_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON public.orders (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_order_code
  ON public.orders (order_code);

-- ----------------------------------------------------------------------------
-- 3. TRIGGER AUTO UPDATE TIMESTAMP (updated_at)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
--    Mengizinkan aplikasi pembeli & admin membaca/menulis via Anon Key.
-- ----------------------------------------------------------------------------
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Policies untuk tabel products
DROP POLICY IF EXISTS "Public can read products" ON public.products;
CREATE POLICY "Public can read products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can insert products" ON public.products;
CREATE POLICY "Public can insert products"
  ON public.products FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update products" ON public.products;
CREATE POLICY "Public can update products"
  ON public.products FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete products" ON public.products;
CREATE POLICY "Public can delete products"
  ON public.products FOR DELETE
  TO anon, authenticated
  USING (true);

-- Policies untuk tabel orders
DROP POLICY IF EXISTS "Public can read orders" ON public.orders;
CREATE POLICY "Public can read orders"
  ON public.orders FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can insert orders" ON public.orders;
CREATE POLICY "Public can insert orders"
  ON public.orders FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update orders" ON public.orders;
CREATE POLICY "Public can update orders"
  ON public.orders FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete orders" ON public.orders;
CREATE POLICY "Public can delete orders"
  ON public.orders FOR DELETE
  TO anon, authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 5. STORAGE BUCKET UNTUK UPLOAD FOTO PRODUK (Opsional / Otomatis Aktif)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public upload product images" ON storage.objects;
CREATE POLICY "Public upload product images"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public update product images" ON storage.objects;
CREATE POLICY "Public update product images"
  ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'product-images')
  WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public delete product images" ON storage.objects;
CREATE POLICY "Public delete product images"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'product-images');

-- ----------------------------------------------------------------------------
-- 6. SEED 3 PRODUK AWAL TAHU WALIK (Idempotent - tidak duplikat jika di-run ulang)
-- ----------------------------------------------------------------------------
INSERT INTO public.products (name, price, description, image_url, is_available, sort_order)
SELECT
  'Tahu Walik Original',
  15000,
  'Sensasi gurih renyah Tahu Walik isi bakso padat, disajikan lengkap bersama Basreng dan Otak-otak.',
  '/produk-tahu-walik.jpg',
  true,
  1
WHERE NOT EXISTS (
  SELECT 1 FROM public.products WHERE name = 'Tahu Walik Original'
);

INSERT INTO public.products (name, price, description, image_url, is_available, sort_order)
SELECT
  'Paket Tahu Walik + Air Mineral',
  17000,
  'Paket hemat Tahu Walik isi bakso padat bersama Basreng dan Otak-otak, lengkap dengan Air Mineral segar.',
  '/produk-tahu-walik.jpg',
  true,
  2
WHERE NOT EXISTS (
  SELECT 1 FROM public.products WHERE name = 'Paket Tahu Walik + Air Mineral'
);

INSERT INTO public.products (name, price, description, image_url, is_available, sort_order)
SELECT
  'Paket Tahu Walik + Teh Pucuk',
  19000,
  'Paket spesial Tahu Walik isi bakso padat bersama Basreng dan Otak-otak, makin mantap ditemani Teh Pucuk Harum dingin.',
  '/produk-tahu-walik.jpg',
  true,
  3
WHERE NOT EXISTS (
  SELECT 1 FROM public.products WHERE name = 'Paket Tahu Walik + Teh Pucuk'
);
