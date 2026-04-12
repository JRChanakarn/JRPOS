"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Category, Product, ProductVariant } from "@/types";
import { deleteProductImage } from "@/lib/storage";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmModal from "@/components/admin/ConfirmModal";

interface ProductRow extends Product {
  category?: Category;
  variants: ProductVariant[];
}

export default function ProductListPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const [prodRes, catRes] = await Promise.all([
      supabase
        .from("products")
        .select("*, category:categories(id, name), variants:product_variants(*)")
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
    ]);

    if (prodRes.data) setProducts(prodRes.data as unknown as ProductRow[]);
    if (catRes.data) setCategories(catRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    let result = products;

    if (categoryFilter) {
      result = result.filter((p) => p.category_id === categoryFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.variants?.some((v) => v.sku.toLowerCase().includes(q))
      );
    }

    return result;
  }, [products, categoryFilter, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    // Delete image from storage if exists
    if (deleteTarget.image && deleteTarget.image.includes("supabase")) {
      await deleteProductImage(deleteTarget.image);
    }

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", deleteTarget.id);

    setDeleting(false);
    if (!error) {
      setDeleteTarget(null);
      fetchData();
    }
  };

  const getTotalStock = (variants: ProductVariant[]) =>
    variants?.reduce((sum, v) => sum + v.stock, 0) || 0;

  const getPriceRange = (variants: ProductVariant[]) => {
    if (!variants?.length) return "-";
    const prices = variants.map((v) => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max
      ? `฿${min.toLocaleString()}`
      : `฿${min.toLocaleString()} - ฿${max.toLocaleString()}`;
  };

  return (
    <div>
      <PageHeader
        title="จัดการสินค้า"
        action={{ label: "+ เพิ่มสินค้า", href: "/admin/products/new" }}
      />

      {/* Filters */}
      <div className="mb-4 flex gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาชื่อหรือ SKU..."
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">สินค้า</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">หมวดหมู่</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">ตัวเลือก</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">ราคา</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">สต็อกรวม</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">
                  กำลังโหลด...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">
                  ไม่พบสินค้า
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        {p.image ? (
                          <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-gray-300">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {p.category?.name || "-"}
                  </td>
                  <td className="px-4 py-3 text-center text-sm text-gray-500">
                    {p.variants?.length || 0}
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">
                    {getPriceRange(p.variants)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`text-sm font-medium ${
                        getTotalStock(p.variants) <= 0
                          ? "text-red-600"
                          : getTotalStock(p.variants) <= 5
                          ? "text-amber-600"
                          : "text-gray-900"
                      }`}
                    >
                      {getTotalStock(p.variants)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="mr-3 text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      แก้ไข
                    </Link>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      ลบ
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {deleteTarget && (
        <ConfirmModal
          title="ลบสินค้า"
          message={`ต้องการลบ "${deleteTarget.name}" และตัวเลือกทั้งหมดใช่ไหม? การกระทำนี้ไม่สามารถย้อนกลับได้`}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          loading={deleting}
        />
      )}
    </div>
  );
}
