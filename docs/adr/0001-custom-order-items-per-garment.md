# ADR 0001 — Custom Order มี Items แยกต่างหากต่อชิ้นงาน

**Status:** Accepted  
**Date:** 2026-06-01

## Context

Custom Order หนึ่งใบอาจมีหลายชิ้นงานพร้อมกัน เช่น ชุดไทยใหญ่ = เสื้อ + ผ้าถุง แต่ละชิ้นมี Garment Type ต่างกัน ซึ่ง measurement field ก็ต่างกันด้วย:

- `เสื้อ` — 8 fields (อก, เอว, สะโพก, ความยาวเสื้อ, ไหล่, ความยาวแขน, รอบวงแขน, ปลายแขน)
- `ผ้าถุง` — 3 fields (เอว, สะโพก, ความยาว)
- `กางเกง` — ไม่วัดตัว ใช้ไซส์ S/M/L/XL

ทางเลือกที่พิจารณา:
1. เก็บ measurement แบบ flat columns ทั้งหมดใน `custom_orders` — ง่ายแต่ใช้ได้แค่ชิ้นเดียวต่อออเดอร์ และมี null เยอะ
2. แยก `custom_order_items` table คล้ายกับ `order_items` ที่มีอยู่แล้ว โดยเก็บ measurements เป็น JSONB

## Decision

ใช้ `custom_order_items` table แยกต่างหาก โดย measurements เก็บเป็น JSONB column

```text
custom_orders        custom_order_items
─────────────        ──────────────────
id                   id
customer_id          custom_order_id
tailor_id            garment_type        -- 'shirt' | 'phathung' | 'pants'
deposit              price
deposit_method       size                -- กรณี pants เท่านั้น
due_date             measurements        -- JSONB, fields ต่างกันตาม garment_type
is_urgent            
status               
```

## Rationale

- Pattern นี้ตรงกับ `orders` / `order_items` ที่มีอยู่แล้วในระบบ — consistent
- JSONB สำหรับ measurements หลีกเลี่ยง null columns จำนวนมากเมื่อ garment type ต่างกัน
- รองรับการเพิ่ม Garment Type ใหม่ในอนาคตโดยไม่ต้อง migrate schema

## Consequences

- Query measurements ต้องผ่าน JSONB operators ของ Postgres
- Validation ของ measurement fields ต้องทำที่ application layer ไม่ใช่ DB constraints
