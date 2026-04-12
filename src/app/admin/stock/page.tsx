"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { Category } from "@/types";
import PageHeader from "@/components/admin/PageHeader";

interface StockRow {
  id: string;
  sku: string;
  price: number;
  stock: number;
  size: string | null;
  color: string | null;
  product: {
    id: string;
    name: string;
    image: string | null;
    category_id: string;
    category: { name: string } | null;
  };
}

type StockFilter = "all" | "low" | "out";

export default function StockPage() {
  const [variants, setVariants] = useState<StockRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState(0);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const [varRes, catRes] = await Promise.all([
      supabase
        .from("product_variants")
        .select("*, product:products(id, name, image, category_id, category:categories(name))")
        .order("stock", { ascending: true }),
      supabase.from("categories").select("*").order("name"),
    ]);

    if (varRes.data) setVariants(varRes.data as unknown as StockRow[]);
    if (catRes.data) setCategories(catRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    let result = variants;

    if (stockFilter === "low") {
      result = result.filter((v) => v.stock > 0 && v.stock <= 5);
    } else if (stockFilter === "out") {
      result = result.filter((v) => v.stock <= 0);
    }

    if (categoryFilter) {
      result = result.filter((v) => v.product?.category_id === categoryFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (v) =>
          v.product?.name.toLowerCase().includes(q) ||
          v.sku.toLowerCase().includes(q)
      );
    }

    return result;
  }, [variants, stockFilter, categoryFilter, search]);

  const handleUpdateStock = async (id: string) => {
    setSaving(true);
    const { error } = await supabase
      .from("product_variants")
      .update({ stock: editStock })
      .eq("id", id);

    if (!error) {
      setEditingId(null);
      fetchData();
    }
    setSaving(false);
  };

  const stats = useMemo(() => ({
    total: variants.length,
    outOfStock: variants.filter((v) => v.stock <= 0).length,
    lowStock: variants.filter((v) => v.stock > 0 && v.stock <= 5).length,
    totalUnits: variants.reduce((sum, v) => sum + v.stock, 0),
  }), [variants]);

  const stockFilterLabels: Record<StockFilter, string> = {
    all: `ทั้งหมด (${stats.total})`,
    low: `ใกล้หมด (${stats.lowStock})`,
    out: `หมดแล้ว (${stats.outOfStock})`,
  };

  return (
    <div>
      <PageHeader title="จัดการสต็อก" />

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">สินค้าทั้งหมด</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">จำนวนรวม</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{stats.totalUnits.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs text-amber-700">ใกล้หมด (5 ชิ้น)</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{stats.lowStock}</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-xs text-red-700">หมดแล้ว</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{stats.outOfStock}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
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
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div className="flex gap-1 rounded-lg bg-gray-200 p-1">
          {(Object.keys(stockFilterLabels) as StockFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setStockFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                stockFilter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
              }`}
            >
              {stockFilterLabels[f]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">สินค้า</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">SKU</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">ตัวเลือก</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">หมวดหมู่</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">ราคา</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">สต็อก</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 w-24">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">
                  กำลังโหลด...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">
                  ไม่พบรายการ
                </td>
              </tr>
            ) : (
              filtered.map((v) => {
                const variantLabel = [v.size, v.color].filter(Boolean).join(" / ") || "-";
                return (
                  <tr key={v.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded bg-gray-100">
                          {v.product?.image ? (
                            <img src={v.product.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full" />
                          )}
                        </div>
                        <span className="text-sm text-gray-900">{v.product?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{v.sku}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{variantLabel}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {v.product?.category?.name || "-"}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-900">
                      ฿{v.price.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {editingId === v.id ? (
                        <input
                          type="number"
                          value={editStock}
                          onChange={(e) => setEditStock(parseInt(e.target.value) || 0)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdateStock(v.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          min="0"
                          className="w-20 rounded border border-indigo-300 px-2 py-1 text-center text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          autoFocus
                        />
                      ) : (
                        <span
                          className={`inline-block min-w-[2rem] rounded-full px-2 py-0.5 text-xs font-semibold ${
                            v.stock <= 0
                              ? "bg-red-100 text-red-700"
                              : v.stock <= 5
                              ? "bg-amber-100 text-amber-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {v.stock}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {editingId === v.id ? (
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => handleUpdateStock(v.id)}
                            disabled={saving}
                            className="text-xs text-indigo-600 hover:text-indigo-800"
                          >
                            บันทึก
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-xs text-gray-500"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingId(v.id);
                            setEditStock(v.stock);
                          }}
                          className="text-xs text-indigo-600 hover:text-indigo-800"
                        >
                          แก้ไข
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
