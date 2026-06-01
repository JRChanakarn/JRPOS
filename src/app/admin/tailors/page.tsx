"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Tailor } from "@/types";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmModal from "@/components/admin/ConfirmModal";

interface TailorFormState {
  name: string;
  phone: string;
}

const emptyForm: TailorFormState = { name: "", phone: "" };

export default function TailorsPage() {
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTailor, setEditingTailor] = useState<Tailor | null>(null);
  const [form, setForm] = useState<TailorFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Tailor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchTailors = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("tailors")
      .select("*")
      .order("name");
    if (data) setTailors(data as Tailor[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchTailors();
  }, []);

  const openAddModal = () => {
    setEditingTailor(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (tailor: Tailor) => {
    setEditingTailor(tailor);
    setForm({ name: tailor.name, phone: tailor.phone ?? "" });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTailor(null);
    setForm(emptyForm);
    setFormError("");
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setFormError("กรุณากรอกชื่อช่าง");
      return;
    }
    setSaving(true);
    setFormError("");

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim() || null,
    };

    if (editingTailor) {
      const { error } = await supabase
        .from("tailors")
        .update(payload)
        .eq("id", editingTailor.id);
      if (error) {
        setFormError("เกิดข้อผิดพลาด กรุณาลองใหม่");
        setSaving(false);
        return;
      }
    } else {
      const { error } = await supabase.from("tailors").insert(payload);
      if (error) {
        setFormError("เกิดข้อผิดพลาด กรุณาลองใหม่");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    closeModal();
    fetchTailors();
  };

  const handleDeleteClick = async (tailor: Tailor) => {
    setDeleteError("");
    // Check if tailor has active custom_orders before showing confirm
    const { count, error } = await supabase
      .from("custom_orders")
      .select("id", { count: "exact", head: true })
      .eq("tailor_id", tailor.id);

    if (error) {
      setDeleteError("ไม่สามารถตรวจสอบข้อมูลได้ กรุณาลองใหม่");
      return;
    }

    if ((count ?? 0) > 0) {
      setDeleteError(
        `ไม่สามารถลบช่าง "${tailor.name}" ได้ เนื่องจากมีงานตัดที่เกี่ยวข้อง`
      );
      return;
    }

    setDeleteTarget(tailor);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase
      .from("tailors")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);

    if (error) {
      setDeleteError("เกิดข้อผิดพลาด ไม่สามารถลบได้");
      setDeleteTarget(null);
    } else {
      setDeleteTarget(null);
      fetchTailors();
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">จัดการช่าง</h1>
        <button
          onClick={openAddModal}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          + เพิ่มช่าง
        </button>
      </div>

      {deleteError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {deleteError}
          <button
            onClick={() => setDeleteError("")}
            className="ml-2 font-medium underline"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                ชื่อช่าง
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 w-48">
                เบอร์โทร
              </th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 w-32">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-gray-400"
                >
                  กำลังโหลด...
                </td>
              </tr>
            ) : tailors.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-gray-400"
                >
                  ยังไม่มีข้อมูลช่าง
                </td>
              </tr>
            ) : (
              tailors.map((tailor) => (
                <tr
                  key={tailor.id}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {tailor.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {tailor.phone ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openEditModal(tailor)}
                      className="mr-3 text-sm text-indigo-600 hover:text-indigo-800"
                    >
                      แก้ไข
                    </button>
                    <button
                      onClick={() => handleDeleteClick(tailor)}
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 text-lg font-semibold text-gray-900">
              {editingTailor ? "แก้ไขข้อมูลช่าง" : "เพิ่มช่างใหม่"}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  ชื่อช่าง <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === "Enter" && handleSave()}
                  placeholder="ชื่อช่าง..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  เบอร์โทร
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === "Enter" && handleSave()}
                  placeholder="0812345678"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-2 text-sm text-red-600">{formError}</p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                onClick={closeModal}
                disabled={saving}
                className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <ConfirmModal
          title="ลบช่าง"
          message={`ต้องการลบช่าง "${deleteTarget.name}" ใช่ไหม?`}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          loading={deleting}
        />
      )}
    </div>
  );
}
