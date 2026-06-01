-- ============================================
-- JRPOS Phase 2 — Custom Order System
-- ============================================

-- ลูกค้า (สำหรับงานสั่งตัด)
CREATE TABLE IF NOT EXISTS customers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  line_contact TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ช่างตัดเสื้อ
CREATE TABLE IF NOT EXISTS tailors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- งานสั่งตัด
CREATE TABLE IF NOT EXISTS custom_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id),
  tailor_id UUID REFERENCES tailors(id),
  total_price NUMERIC(10,2) NOT NULL,
  deposit NUMERIC(10,2) NOT NULL DEFAULT 0,
  deposit_method TEXT NOT NULL CHECK (deposit_method IN ('cash', 'transfer')),
  balance_payment_method TEXT CHECK (balance_payment_method IN ('cash', 'transfer')),
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'ready', 'completed', 'cancelled')),
  is_urgent BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ชิ้นงานในออเดอร์ (เสื้อ, ผ้าถุง, กางเกง)
CREATE TABLE IF NOT EXISTS custom_order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  custom_order_id UUID NOT NULL REFERENCES custom_orders(id) ON DELETE CASCADE,
  garment_type TEXT NOT NULL CHECK (garment_type IN ('shirt', 'phathung', 'pants')),
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  size TEXT CHECK (size IN ('S', 'M', 'L', 'XL')),
  measurements JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_custom_orders_customer ON custom_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_custom_orders_tailor ON custom_orders(tailor_id);
CREATE INDEX IF NOT EXISTS idx_custom_orders_status ON custom_orders(status);
CREATE INDEX IF NOT EXISTS idx_custom_orders_due_date ON custom_orders(due_date);
CREATE INDEX IF NOT EXISTS idx_custom_order_items_order ON custom_order_items(custom_order_id);
