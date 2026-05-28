"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface Order {
  id: string;
  total: number;
  payment_method: "cash" | "transfer";
  created_at: string;
}

interface Props {
  onClose: () => void;
}

export default function DailySummaryModal({ onClose }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    supabase
      .from("orders")
      .select("id, total, payment_method, created_at")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at")
      .then(({ data, error }) => {
        if (error) {
          setFetchError("โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่");
        } else if (data) {
          setOrders(data as Order[]);
        }
        setLoading(false);
      });
  }, []);

  const cash = orders.filter((o) => o.payment_method === "cash").reduce((s, o) => s + o.total, 0);
  const transfer = orders.filter((o) => o.payment_method === "transfer").reduce((s, o) => s + o.total, 0);
  const total = cash + transfer;

  const today = new Date().toLocaleDateString("th-TH", { dateStyle: "full" });

  const handlePrint = () => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: monospace; font-size: 12px; width: 80mm; padding: 8px; }
          .center { text-align: center; }
          .bold { font-weight: bold; }
          .lg { font-size: 16px; }
          .divider { border-top: 1px dashed #000; margin: 6px 0; }
          .row { display: flex; justify-content: space-between; margin: 2px 0; }
          .highlight { font-size: 14px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="center bold lg">JRPOS</div>
        <div class="center">สรุปปิดยอดประจำวัน</div>
        <div class="center">${today}</div>
        <div class="divider"></div>
        <div class="row"><span>จำนวนออเดอร์</span><span class="bold">${orders.length} รายการ</span></div>
        <div class="row"><span>เงินสด</span><span>฿${cash.toLocaleString()}</span></div>
        <div class="row"><span>โอนเงิน</span><span>฿${transfer.toLocaleString()}</span></div>
        <div class="divider"></div>
        <div class="row highlight"><span>รวมทั้งวัน</span><span>฿${total.toLocaleString()}</span></div>
        <div class="divider"></div>
        ${orders.map((o) => `
          <div class="row">
            <span>${new Date(o.created_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} ${o.payment_method === "cash" ? "[สด]" : "[โอน]"}</span>
            <span>฿${o.total.toLocaleString()}</span>
          </div>
        `).join("")}
        <div class="divider"></div>
        <div class="center">ขอบคุณค่ะ</div>
      </body>
      </html>
    `;
    const win = window.open("", "_blank", "width=400,height=600");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.onload = () => { win.print(); win.close(); };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">สรุปปิดยอด</h3>
            <p className="text-xs text-gray-500 mt-0.5">{today}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {loading ? (
            <p className="text-center text-sm text-gray-400 py-8">กำลังโหลด...</p>
          ) : fetchError ? (
            <p className="text-center text-sm text-red-500 py-8">{fetchError}</p>
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border bg-gray-50 p-3 text-center">
                  <p className="text-2xl font-bold text-indigo-600">{orders.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">ออเดอร์</p>
                </div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center">
                  <p className="text-lg font-bold text-green-600">฿{cash.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-0.5">💵 สด</p>
                </div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center">
                  <p className="text-lg font-bold text-blue-600">฿{transfer.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-0.5">📱 โอน</p>
                </div>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between rounded-xl border-2 border-indigo-200 bg-indigo-50 px-4 py-3">
                <span className="font-semibold text-indigo-800">ยอดรวมทั้งวัน</span>
                <span className="text-2xl font-bold text-indigo-700">฿{total.toLocaleString()}</span>
              </div>

              {/* Order list */}
              {orders.length === 0 ? (
                <p className="text-center text-sm text-gray-400 py-4">ยังไม่มีออเดอร์วันนี้</p>
              ) : (
                <div className="rounded-xl border overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 border-b">
                    รายการทั้งหมด {orders.length} ออเดอร์
                  </div>
                  {orders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between px-4 py-2.5 border-b last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">
                          {new Date(order.created_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          order.payment_method === "cash"
                            ? "bg-green-100 text-green-700"
                            : "bg-blue-100 text-blue-700"
                        }`}>
                          {order.payment_method === "cash" ? "สด" : "โอน"}
                        </span>
                      </div>
                      <span className="text-sm font-semibold">฿{order.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 shrink-0">
          <button
            onClick={handlePrint}
            disabled={loading || orders.length === 0}
            className="w-full rounded-xl bg-gray-800 py-3 font-semibold text-white hover:bg-gray-900 disabled:opacity-40 transition"
          >
            🖨️ พิมพ์สรุปปิดยอด
          </button>
        </div>
      </div>
    </div>
  );
}
