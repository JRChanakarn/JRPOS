"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Category } from "@/types";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmModal from "@/components/admin/ConfirmModal";

interface CategoryWithCount extends Category {
  product_count: number;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CategoryWithCount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    const { data: cats } = await supabase
      .from("categories")
      .select("*")
      .order("name");

    const { data: products } = await supabase
      .from("products")
      .select("category_id");

    if (cats) {
      const countMap: Record<string, number> = {};
      products?.forEach((p) => {
        if (p.category_id) {
          countMap[p.category_id] = (countMap[p.category_id] || 0) + 1;
        }
      });

      setCategories(
        cats.map((c) => ({ ...c, product_count: countMap[c.id] || 0 }))
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    const { error } = await supabase
      .from("categories")
      .insert({ name: newName.trim() });
    if (!error) {
      setNewName("");
      fetchCategories();
    }
  };

  const handleUpdate = async (id: string) => {
    if (!editName.trim()) return;
    const { error } = await supabase
      .from("categories")
      .update({ name: editName.trim() })
      .eq("id", id);
    if (!error) {
      setEditingId(null);
      fetchCategories();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);

    if (error) {
      alert("ไม่สามารถลบหมวดหมู่นี้ได้ อาจมีสินค้าอยู่ในหมวดหมู่นี้");
    } else {
      setDeleteTarget(null);
      fetchCategories();
    }
  };

  return (
    <div>
      <PageHeader title="จัดการหมวดหมู่" />

      {/* Add Category */}
      <div className="mb-6 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="ชื่อหมวดหมู่ใหม่..."
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <button
          onClick={handleAdd}
          disabled={!newName.trim()}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          เพิ่ม
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                ชื่อหมวดหมู่
              </th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-700 w-32">
                จำนวนสินค้า
              </th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 w-32">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                  กำลังโหลด...
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                  ยังไม่มีหมวดหมู่
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3">
                    {editingId === cat.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdate(cat.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:border-indigo-500 focus:outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => handleUpdate(cat.id)}
                          className="text-sm text-indigo-600 hover:text-indigo-800"
                        >
                          บันทึก
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-900">{cat.name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-sm text-gray-500">
                    {cat.product_count} รายการ
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditName(cat.name);
                      }}
                      className="mr-3 text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      แก้ไข
                    </button>
                    <button
                      onClick={() => setDeleteTarget(cat)}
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
          title="ลบหมวดหมู่"
          message={
            deleteTarget.product_count > 0
              ? `หมวดหมู่ "${deleteTarget.name}" มี ${deleteTarget.product_count} สินค้า ไม่สามารถลบได้`
              : `ต้องการลบหมวดหมู่ "${deleteTarget.name}" ใช่ไหม?`
          }
          onConfirm={deleteTarget.product_count > 0 ? () => setDeleteTarget(null) : handleDelete}
          onClose={() => setDeleteTarget(null)}
          loading={deleting}
        />
      )}
    </div>
  );
}
