"use client";

import { Product, ProductVariant } from "@/types";

interface Props {
  product: Product;
  onSelect: (variant: ProductVariant) => void;
  onClose: () => void;
}

export default function VariantModal({ product, onSelect, onClose }: Props) {
  const variants = product.variants || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-500">เลือกตัวเลือกสินค้า</p>

        <div className="max-h-80 space-y-2 overflow-y-auto">
          {variants.map((v) => {
            const label = [v.size, v.color].filter(Boolean).join(" / ") || v.sku;
            return (
              <button
                key={v.id}
                onClick={() => onSelect(v)}
                disabled={v.stock <= 0}
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${
                  v.stock <= 0
                    ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                    : "border-gray-200 hover:border-indigo-300 hover:bg-indigo-50"
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{label}</p>
                  <p className="text-xs text-gray-500">SKU: {v.sku}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-indigo-600">
                    ฿{v.price.toLocaleString()}
                  </p>
                  <p className={`text-xs ${v.stock <= 0 ? "text-red-500" : "text-gray-500"}`}>
                    {v.stock <= 0 ? "หมด" : `เหลือ ${v.stock}`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
