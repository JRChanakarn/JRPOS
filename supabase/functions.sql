-- ฟังก์ชันตัดสต็อก (อนุญาตให้ stock ติดลบได้)
CREATE OR REPLACE FUNCTION decrement_stock(vid UUID, qty INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE product_variants
  SET stock = stock - qty
  WHERE id = vid;
END;
$$ LANGUAGE plpgsql;
