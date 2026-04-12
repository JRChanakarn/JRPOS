-- ============================================
-- Supabase Storage - bucket สำหรับรูปสินค้า
-- ============================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- อนุญาตให้ทุกคนอ่านรูปได้
CREATE POLICY "Allow public read access" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

-- อนุญาตให้อัพโหลดรูป (ยังไม่มี auth จึงเปิดให้ทุกคน)
CREATE POLICY "Allow public insert access" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images');

-- อนุญาตให้อัพเดตรูป
CREATE POLICY "Allow public update access" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images');

-- อนุญาตให้ลบรูป
CREATE POLICY "Allow public delete access" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images');
