"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { CustomOrder, CustomOrderItem, PaymentMethod } from "@/types";

const GARMENT_LABELS: Record<string, string> = {
  shirt: "เสื้อ",
  phathung: "ผ้าถุง",
  pants: "กางเกง",
};

interface Props {
  order: CustomOrder & { customer: { name: string; phone: string | null } };
  onConfirm: (orderId: string) => void;
  onClose: () => void;
}

export default function BalancePaymentModal({ order, onConfirm, onClose }: Props) {
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [items, setItems] = useState<CustomOrderItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const balance = order.total_price - order.deposit;

  useEffect(() => {
    async function fetchItems() {
      setLoadingItems(true);
      const { data, error: fetchErr } = await supabase
        .from("custom_order_items")
        .select("*")
        .eq("custom_order_id", order.id)
        .order("created_at");

      if (!fetchErr && data) {
        setItems(data as CustomOrderItem[]);
      }
      setLoadingItems(false);
    }
    fetchItems();
  }, [order.id]);

  const handleConfirm = async () => {
    if (!method) return;
    setSaving(true);
    setError(null);

    const { error: updateErr } = await supabase
      .from("custom_orders")
      .update({ status: "completed", balance_payment_method: method })
      .eq("id", order.id);

    if (updateErr) {
      setError("เกิดข้อผิดพลาด: " + updateErr.message);
      setSaving(false);
      return;
    }

    onConfirm(order.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">รับชำระค่างาน</h3>
          <p className="mt-0.5 text-sm text-gray-600">
            {order.customer.name}
            {order.customer.phone ? ` · ${order.customer.phone}` : ""}
          </p>
        </div>

        <div className="px-6 py-4 space-y-4">
          {/* Balance amount */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-600 font-medium">ยอดค้างชำระ</p>
              <p className="text-2xl font-bold text-amber-700">฿{balance.toLocaleString()}</p>
            </div>
            <div className="text-right text-xs text-gray-500">
              <p>รวม ฿{order.total_price.toLocaleString()}</p>
              <p>มัดจำ ฿{order.deposit.toLocaleString()}</p>
            </div>
          </div>

          {/* Order items */}
          <div>
            <p className="mb-2 text-xs font-medium text-gray-500 uppercase tracking-wide">รายการ</p>
            {loadingItems ? (
              <p className="text-sm text-gray-400">กำลังโหลด...</p>
            ) : items.length === 0 ? (
              <p className="text-sm text-gray-400">ไม่มีรายการ</p>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 overflow-hidden">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between px-3 py-2 bg-white">
                    <span className="text-sm text-gray-700">
                      {GARMENT_LABELS[item.garment_type] ?? item.garment_type}
                      {item.size ? ` (${item.size})` : ""}
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      ฿{item.price.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Payment method */}
          <div>
            <p className="mb-2 text-xs font-medium text-gray-500 uppercase tracking-wide">วิธีชำระ</p>
            <div className="flex gap-2">
              <button
                onClick={() => setMethod("cash")}
                className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                  method === "cash"
                    ? "border-green-500 bg-green-50 text-green-700"
                    : "border-gray-200 bg-white text-gray-600 hover:border-green-300 hover:bg-green-50"
                }`}
              >
                เงินสด
              </button>
              <button
                onClick={() => setMethod("transfer")}
                className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                  method === "transfer"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-blue-50"
                }`}
              >
                โอน
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          {/* Confirm */}
          <button
            onClick={handleConfirm}
            disabled={!method || saving}
            className="w-full rounded-xl bg-amber-500 py-3.5 font-semibold text-white transition hover:bg-amber-600 disabled:opacity-40"
          >
            {saving ? "กำลังบันทึก..." : `รับชำระ ฿${balance.toLocaleString()}`}
          </button>
        </div>

        <div className="border-t px-6 pb-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
}
