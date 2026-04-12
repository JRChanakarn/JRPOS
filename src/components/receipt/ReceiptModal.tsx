"use client";

import { useRef } from "react";
import { CartItem } from "@/types";

interface Props {
  orderId: string;
  items: CartItem[];
  total: number;
  paymentMethod: "cash" | "transfer";
  date: string;
  onClose: () => void;
}

export default function ReceiptModal({ orderId, items, total, paymentMethod, date, onClose }: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = receiptRef.current;
    if (!content) return;

    const printWindow = window.open("", "_blank", "width=400,height=600");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>ใบเสร็จ</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Courier New', monospace; font-size: 12px; padding: 10px; width: 80mm; }
            .center { text-align: center; }
            .right { text-align: right; }
            .bold { font-weight: bold; }
            .line { border-top: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; padding: 2px 0; }
            .item-name { flex: 1; }
            .item-qty { width: 30px; text-align: center; }
            .item-price { width: 70px; text-align: right; }
            h1 { font-size: 18px; margin-bottom: 4px; }
            .small { font-size: 10px; color: #666; }
            @media print { body { width: 80mm; } }
          </style>
        </head>
        <body>
          ${content.innerHTML}
          <script>window.onload = function() { window.print(); window.close(); }<\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        {/* Receipt Preview */}
        <div ref={receiptRef} className="p-6 font-mono text-xs">
          <div className="mb-3 text-center">
            <h1 className="text-lg font-bold">JRPOS</h1>
            <p className="text-[10px] text-gray-500">ร้านขายเสื้อผ้าพื้นเมืองและแฟชั่น</p>
          </div>

          <div className="my-3 border-t border-dashed border-gray-400" />

          <div className="mb-1 flex justify-between text-[10px] text-gray-500">
            <span>#{orderId.slice(0, 8).toUpperCase()}</span>
            <span>{formatDate(date)}</span>
          </div>

          <div className="my-2 border-t border-dashed border-gray-400" />

          {/* Header */}
          <div className="mb-1 flex text-[10px] font-bold text-gray-600">
            <span className="flex-1">รายการ</span>
            <span className="w-8 text-center">จำนวน</span>
            <span className="w-16 text-right">ราคา</span>
          </div>

          {/* Items */}
          {items.map((item) => (
            <div key={item.id} className="flex py-0.5">
              <div className="flex-1">
                <span>{item.product_name}</span>
                {item.variant_label && (
                  <span className="text-[10px] text-gray-500"> ({item.variant_label})</span>
                )}
              </div>
              <span className="w-8 text-center">{item.quantity}</span>
              <span className="w-16 text-right">
                {(item.price * item.quantity).toLocaleString()}
              </span>
            </div>
          ))}

          <div className="my-2 border-t border-dashed border-gray-400" />

          {/* Total */}
          <div className="flex justify-between text-sm font-bold">
            <span>รวมทั้งหมด</span>
            <span>฿{total.toLocaleString()}</span>
          </div>

          <div className="mt-1 flex justify-between text-[10px] text-gray-500">
            <span>ชำระโดย</span>
            <span>{paymentMethod === "cash" ? "เงินสด" : "โอนเงิน"}</span>
          </div>

          <div className="my-3 border-t border-dashed border-gray-400" />

          <p className="text-center text-[10px] text-gray-500">ขอบคุณที่อุดหนุนครับ/ค่ะ</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 border-t border-gray-200 p-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            ปิด
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            พิมพ์ใบเสร็จ
          </button>
        </div>
      </div>
    </div>
  );
}
