"use client";

import { CartItem } from "@/types";

interface Props {
  items: CartItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
}

export default function Cart({ items, onUpdateQty, onRemove, onCheckout }: Props) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 px-4 py-3">
        <h2 className="text-lg font-semibold text-gray-900">
          ตะกร้า
          {items.length > 0 && (
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)
            </span>
          )}
        </h2>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            ยังไม่มีสินค้าในตะกร้า
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {item.product_name}
                      {item.is_manual && (
                        <span className="ml-1 text-xs text-amber-600">(เพิ่มเอง)</span>
                      )}
                    </p>
                    {item.variant_label && (
                      <p className="text-xs text-gray-500">{item.variant_label}</p>
                    )}
                  </div>
                  <button
                    onClick={() => onRemove(item.id)}
                    className="ml-2 text-gray-400 hover:text-red-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                    >
                      -
                    </button>
                    <span className="min-w-[1.5rem] text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-gray-900">
                    ฿{(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer - Total & Checkout */}
      <div className="border-t border-gray-200 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-base font-medium text-gray-700">รวมทั้งหมด</span>
          <span className="text-xl font-bold text-gray-900">฿{total.toLocaleString()}</span>
        </div>
        <button
          onClick={onCheckout}
          disabled={items.length === 0}
          className="w-full rounded-xl bg-green-600 py-3 text-base font-semibold text-white transition hover:bg-green-700 active:scale-[0.98] disabled:opacity-50"
        >
          ชำระเงิน
        </button>
      </div>
    </div>
  );
}
