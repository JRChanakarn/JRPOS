# JRPOS — Domain Glossary

ร้านขายเสื้อผ้าและรับตัดเสื้อผ้า (แฟชั่น + งาน custom)

---

## Actors

**Cashier** — พนักงานขายหน้าร้าน เข้าได้แค่หน้า POS ไม่มีสิทธิ์ admin สร้าง Custom Order ได้จากหน้า POS และรับชำระ Balance ได้จากหน้า POS แต่ไม่สามารถแก้ไขหรือจัดการ Custom Order ได้ (admin เท่านั้น)

**Manager** — เจ้าของหรือผู้จัดการร้าน เข้า admin dashboard ได้ทุกหน้า

**Tailor** (ช่าง) — ผู้รับงานตัด มี queue งาน Custom Order ของตัวเอง ไม่ใช่ user ในระบบ auth

**Customer** (ลูกค้า) — ผู้สั่งงาน Custom Order เป็น entity ถาวรในระบบ เก็บ contact info (ชื่อ, เบอร์โทร, Line) ค้นหาได้ตอนสร้าง Custom Order ใหม่ Measurement ไม่ผูกกับ Customer โดยตรง — วัดใหม่ทุกครั้งและเก็บไว้ใน Custom Order แต่ละงาน

---

## Core Concepts

**Order** — การขายปกติหน้าร้าน ชำระเงินครั้งเดียวจบ (เงินสดหรือโอน) มี Order Items

**Order Item** — รายการสินค้าใน Order หนึ่งรายการ อาจเป็น Product Variant หรือ Manual Item

**Manual Item** — สินค้านอก catalog ที่ Cashier พิมพ์ชื่อ+ราคาเองตอนขาย ไม่มี SKU ไม่หักสต็อก

**Product** — สินค้าในระบบ มีหมวดหมู่และอย่างน้อยหนึ่ง Variant

**Product Variant** — รูปแบบย่อยของ Product เช่น ไซส์ S/M/L หรือสีต่างๆ มี SKU ราคา และสต็อกของตัวเอง

**Custom Order** (งานสั่งตัด) — งาน made-to-order สำหรับลูกค้าเฉพาะราย แตกต่างจาก Order ปกติตรงที่
- มีมัดจำ (Deposit) และยอดค้างชำระ (Balance)
- มีวันนัดรับของ (Due Date)
- ผูกกับ Customer และ Tailor
- มี Custom Order Items หลายชิ้น แต่ละชิ้นมี Garment Type และ Measurement ของตัวเอง
- มี Status: `pending` → `in_progress` → `ready` → `completed` (หรือ `cancelled`) เปลี่ยนโดย Manager แบบ manual ยกเว้น `ready` → `completed` trigger อัตโนมัติเมื่อ Cashier รับ Balance สำเร็จ
- `cancelled` — Deposit ร้านเก็บไว้ ไม่คืนลูกค้า
- มี `is_urgent` flag สำหรับงานด่วน — Tailor queue เรียง urgent ก่อน ตามด้วย due date

**Custom Order Item** (ชิ้นงาน) — เสื้อผ้าหนึ่งชิ้นใน Custom Order เช่น เสื้อหรือผ้าถุง หนึ่ง Custom Order มีได้หลายชิ้น แต่ละชิ้นมีประเภท ราคา และ Measurement ของตัวเอง

**Garment Type** (ประเภทงาน) — ประเภทของ Custom Order Item มี 3 แบบ: `เสื้อ` (อก/เอว/สะโพก/ความยาวเสื้อ/ไหล่/ความยาวแขน/รอบวงแขน/ปลายแขน), `ผ้าถุง` (เอว/สะโพก/ความยาว), `กางเกง` (ไม่วัดตัว — ใช้ไซส์ S/M/L/XL)

**Measurement** (การวัดตัว) — ข้อมูลขนาดร่างกายของ Customer ผูกกับ Custom Order Item แต่ละชิ้น field ต่างกันตาม Garment Type วัดใหม่ทุกครั้งไม่เก็บไว้กับ Customer

**Deposit** (มัดจำ) — เงินที่ Customer จ่ายบังคับ ณ จุดที่สร้าง Custom Order บันทึกวิธีชำระ (เงินสด/โอน) พร้อมกับการสร้างออเดอร์เลย

**Balance** (ยอดค้าง) — ส่วนที่เหลือของ Custom Order ที่ Customer จ่ายตอนมารับของ Deposit และ Balance นับรวมใน revenue แต่แสดงแยก section จาก Order ปกติใน Dashboard

---

## Line Integration Concepts

**Line Bot** — Line Official Account ที่เชื่อมกับระบบผ่าน Messaging API รับ-ส่งข้อความได้สองทาง

**Quick Sale** — การบันทึกขายผ่านพิมพ์ข้อความใน Line เช่น "ขาย เสื้อ 2 ตัว 500 บาท" ใช้เป็น secondary channel ตอนออกบูธหรืออยากทำเร็ว POS ยังเป็น primary เสมอ

**Scheduled Summary** — ข้อความสรุปยอดที่ระบบส่งอัตโนมัติตามเวลา (รายวัน/รายสัปดาห์)

---

## What is NOT in scope (yet)

- ระบบ loyalty / สะสมแต้มลูกค้า
- หลายสาขา
- การเชื่อมต่อกับ payment gateway ภายนอก
- ระบบบัญชี / ภาษี
