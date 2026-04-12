-- ============================================
-- JRPOS Database Schema
-- ระบบ POS สำหรับร้านขายเสื้อผ้าพื้นเมืองและแฟชั่น
-- ============================================

-- หมวดหมู่สินค้า
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- สินค้า
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category_id UUID REFERENCES categories(id),
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ตัวเลือกสินค้า (ไซส์, สี, SKU, ราคา, สต็อก)
CREATE TABLE product_variants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  stock INTEGER DEFAULT 0,
  size TEXT,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ออเดอร์
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  total NUMERIC(10,2) NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'transfer')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- รายการสินค้าในออเดอร์
CREATE TABLE order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id),
  product_name TEXT NOT NULL,
  variant_label TEXT,
  price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  is_manual BOOLEAN DEFAULT false
);

-- Index สำหรับ performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_variants_sku ON product_variants(sku);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
