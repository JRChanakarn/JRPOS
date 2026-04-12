"use client";

import { Product } from "@/types";

interface Props {
  product: Product;
  onClick: (product: Product) => void;
}

export default function ProductCard({ product, onClick }: Props) {
  const minPrice = product.variants?.length
    ? Math.min(...product.variants.map((v) => v.price))
    : 0;
  const maxPrice = product.variants?.length
    ? Math.max(...product.variants.map((v) => v.price))
    : 0;

  const priceLabel =
    minPrice === maxPrice
      ? `฿${minPrice.toLocaleString()}`
      : `฿${minPrice.toLocaleString()} - ฿${maxPrice.toLocaleString()}`;

  return (
    <button
      onClick={() => onClick(product)}
      className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-md active:scale-[0.98]"
    >
      <div className="aspect-square w-full bg-gray-200">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-3xl text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-10 w-10">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
            </svg>
          </div>
        )}
      </div>
      <div className="p-3 text-left">
        <p className="text-sm font-medium text-gray-900 line-clamp-2">{product.name}</p>
        <p className="mt-1 text-sm font-semibold text-indigo-600">{priceLabel}</p>
      </div>
    </button>
  );
}
