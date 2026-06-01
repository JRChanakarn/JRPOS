# JRPOS — Feature Overview

> อัปเดต: 2026-06-01

---

## Phase 1 — POS ใช้งานได้จริง

| # | Feature | สถานะ | หมายเหตุ |
|---|---------|-------|---------|
| 1 | กรอกสินค้า ~100 รายการ (มี variant) เข้าระบบ | ✅ | |
| 2 | เงินทอน — ช่องรับเงินสดและแสดงเงินทอน | ✅ | |
| 3 | สรุปปิดยอดประจำวัน — พิมพ์ได้ | ✅ | |
| 4 | บล็อก `/admin` เฉพาะ Manager | ✅ | |

---

## Phase 2 — Custom Order System

| # | Feature | สถานะ | หมายเหตุ |
|---|---------|-------|---------|
| 5 | สร้าง Custom Order + Deposit + Balance | ❌ | workflow แยกจาก Order ปกติ |
| 6 | บันทึก Measurement ลูกค้า | ❌ | |
| 7 | นัดหมาย Due Date + calendar view | ❌ | ดูนัดลูกค้าและช่างได้ |
| 8 | จัดการ Tailor — ดู queue งานต่อช่าง | ❌ | |
| 9 | รับชำระ Balance ตอนลูกค้ามารับของ | ❌ | |
| 10 | จัดการข้อมูล Customer | ❌ | |

---

## Phase 3 — Line Integration

> ใช้ **Line Messaging API** (Official Account) — ฟรี 200 msg/เดือน  
> Line Notify ปิดบริการไปแล้วตั้งแต่ปี 2025

| # | Feature | สถานะ | หมายเหตุ |
|---|---------|-------|---------|
| 11 | แจ้งทุกครั้งที่มีการขายผ่าน POS | ❌ | push notification |
| 12 | สรุปยอดรายวัน (ส่งอัตโนมัติปิดร้าน) | ❌ | scheduled message |
| 13 | สรุปยอดรายสัปดาห์ | ❌ | scheduled message |
| 14 | แจ้งสต็อกต่ำ / หมด | ❌ | trigger เมื่อสต็อก ≤ threshold |
| 15 | Quick Sale ผ่าน Line — พิมพ์ขายตอนออกบูธ | ❌ | parse ด้วย Claude API, บันทึกลง DB |
| 16 | แจ้ง Custom Order ใกล้ครบ Due Date | ❌ | ทำหลัง Phase 2 พร้อม |

---

## Features ที่มีแล้ว ✅

### หน้าขาย (POS)
- แสดงสินค้า + กรองหมวดหมู่ + ค้นหา
- สแกนบาร์โค้ด / QR ด้วยกล้อง
- เลือก variant (ไซส์/สี)
- Manual Item — เพิ่มสินค้านอก catalog
- ตะกร้า — เพิ่ม/ลด/ลบ
- ชำระ: เงินสด / โอน
- พิมพ์ใบเสร็จ 80mm
- หักสต็อกอัตโนมัติ

### Admin
- CRUD สินค้า + variant + รูปภาพ
- CRUD หมวดหมู่
- จัดการสต็อก inline + filter ต่ำ/หมด
- ประวัติออเดอร์ + แก้ไข + ลบ + คืนสต็อก
- Dashboard: ยอดขาย, กราฟ, top products, filter 4 ช่วง

### ระบบ
- Login email/password + Google OAuth
- Role: admin / cashier (มีใน DB)

---

## Phase 4 — E-Commerce (อนาคต ยังไม่ได้วางแผน)

- Slip verification อัตโนมัติ (EasySlip / Slipok)
- Payment gateway (Omise, 2C2P)
- Online storefront

---

## Nice-to-have (ไม่เร่ง)

- Export CSV ออเดอร์
- Filter ออเดอร์ตามวันที่
- ประวัติปรับสต็อก (audit log)
- ส่วนลด / โปรโมชั่น
- หน้าจัดการ User UI
- Import สินค้าจาก CSV
