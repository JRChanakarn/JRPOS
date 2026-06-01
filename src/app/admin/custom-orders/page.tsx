"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmModal from "@/components/admin/ConfirmModal";
import TailorQueueView from "@/components/admin/TailorQueueView";
import type { CustomOrderStatus, Tailor } from "@/types";

interface CustomOrderRow {
  id: string;
  customer_id: string;
  tailor_id: string | null;
  status: CustomOrderStatus;
  total_price: number;
  deposit: number;
  due_date: string;
  notes: string | null;
  is_urgent: boolean;
  created_at: string;
  customer: { name: string; phone: string | null } | null;
  tailor: { name: string } | null;
}

type TailorOption = Pick<Tailor, "id" | "name">;

const STATUS_TABS: { value: "" | CustomOrderStatus; label: string }[] = [
  { value: "", label: "ทั้งหมด" },
  { value: "pending", label: "รอดำเนินการ" },
  { value: "in_progress", label: "กำลังทำ" },
  { value: "ready", label: "พร้อมรับ" },
  { value: "completed", label: "เสร็จสิ้น" },
  { value: "cancelled", label: "ยกเลิก" },
];

const STATUS_LABELS: Record<CustomOrderStatus, string> = {
  pending: "รอดำเนินการ",
  in_progress: "กำลังทำ",
  ready: "พร้อมรับ",
  completed: "เสร็จสิ้น",
  cancelled: "ยกเลิก",
};

const STATUS_COLORS: Record<CustomOrderStatus, string> = {
  pending: "bg-gray-100 text-gray-700",
  in_progress: "bg-blue-100 text-blue-700",
  ready: "bg-amber-100 text-amber-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

// Allowed manual transitions (excluding completed — set only via balance payment)
const ALLOWED_TRANSITIONS: Partial<Record<CustomOrderStatus, CustomOrderStatus[]>> = {
  pending: ["in_progress", "cancelled"],
  in_progress: ["ready", "cancelled"],
  ready: ["cancelled"],
};

interface EditForm {
  tailor_id: string;
  due_date: string;
  notes: string;
  is_urgent: boolean;
}

export default function CustomOrdersPage() {
  const [orders, setOrders] = useState<CustomOrderRow[]>([]);
  const [tailors, setTailors] = useState<TailorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"" | CustomOrderStatus>("");
  const [viewMode, setViewMode] = useState<"list" | "queue">("list");

  // Cancel confirm
  const [cancelTarget, setCancelTarget] = useState<CustomOrderRow | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<CustomOrderRow | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ tailor_id: "", due_date: "", notes: "", is_urgent: false });
  const [saving, setSaving] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("custom_orders")
      .select("*, customer:customers(name,phone), tailor:tailors(name)")
      .order("created_at", { ascending: false });

    if (data) setOrders(data as unknown as CustomOrderRow[]);
    setLoading(false);
  };

  const fetchTailors = async () => {
    const { data } = await supabase.from("tailors").select("id, name").order("name");
    if (data) setTailors(data as TailorOption[]);
  };

  useEffect(() => {
    fetchOrders();
    fetchTailors();
  }, []);

  const [mutateError, setMutateError] = useState("");

  // Status change
  const handleStatusChange = async (order: CustomOrderRow, newStatus: CustomOrderStatus) => {
    if (newStatus === "cancelled") {
      setCancelTarget(order);
      return;
    }
    const { error } = await supabase.from("custom_orders").update({ status: newStatus }).eq("id", order.id);
    if (error) { setMutateError("เปลี่ยนสถานะไม่สำเร็จ กรุณาลองใหม่"); return; }
    fetchOrders();
  };

  // Confirm cancel
  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    const { error } = await supabase.from("custom_orders").update({ status: "cancelled" }).eq("id", cancelTarget.id);
    setCancelling(false);
    if (error) { setMutateError("ยกเลิกออเดอร์ไม่สำเร็จ กรุณาลองใหม่"); setCancelTarget(null); return; }
    setCancelTarget(null);
    fetchOrders();
  };

  // Toggle urgent — accepts either (CustomOrderRow) from the list view
  // or (orderId: string, current: boolean) from TailorQueueView
  const handleToggleUrgent = async (orderOrId: CustomOrderRow | string, current?: boolean) => {
    const id = typeof orderOrId === "string" ? orderOrId : orderOrId.id;
    const newValue = typeof orderOrId === "string" ? !current : !orderOrId.is_urgent;
    const { error } = await supabase.from("custom_orders").update({ is_urgent: newValue }).eq("id", id);
    if (error) { setMutateError("อัปเดตสถานะด่วนไม่สำเร็จ"); return; }
    fetchOrders();
  };

  // Open edit modal
  const openEdit = (order: CustomOrderRow) => {
    setEditTarget(order);
    setEditForm({
      tailor_id: order.tailor_id ?? "",
      due_date: order.due_date ? order.due_date.slice(0, 10) : "",
      notes: order.notes ?? "",
      is_urgent: order.is_urgent,
    });
  };

  // Save edit
  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    const { error } = await supabase
      .from("custom_orders")
      .update({
        tailor_id: editForm.tailor_id || null,
        due_date: editForm.due_date || null,
        notes: editForm.notes || null,
        is_urgent: editForm.is_urgent,
      })
      .eq("id", editTarget.id);
    setSaving(false);
    if (error) { setMutateError("บันทึกไม่สำเร็จ กรุณาลองใหม่"); return; }
    setEditTarget(null);
    fetchOrders();
  };

  const filtered = orders.filter((o) => !statusFilter || o.status === statusFilter);

  const formatDate = (d: string | null) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div>
      <PageHeader title="งานตัด (Custom Orders)" />

      {mutateError && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {mutateError}
          <button onClick={() => setMutateError("")} className="ml-2 font-medium underline">ปิด</button>
        </div>
      )}

      {/* View mode toggle + Status Filter Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {/* View toggle */}
        <button
          onClick={() => setViewMode("list")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            viewMode === "list"
              ? "bg-indigo-600 text-white"
              : "border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          รายการ
        </button>
        <button
          onClick={() => setViewMode("queue")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            viewMode === "queue"
              ? "bg-indigo-600 text-white"
              : "border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          คิวช่าง
        </button>

        {/* Status filter tabs (list mode only) */}
        {viewMode === "list" && (
          <>
            <span className="mx-1 h-5 w-px bg-gray-300" />
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  statusFilter === tab.value
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab.label}
                {tab.value === "" && (
                  <span className="ml-1.5 text-xs opacity-70">({orders.length})</span>
                )}
                {tab.value !== "" && (
                  <span className="ml-1.5 text-xs opacity-70">
                    ({orders.filter((o) => o.status === tab.value).length})
                  </span>
                )}
              </button>
            ))}
          </>
        )}
      </div>

      {/* Queue view */}
      {viewMode === "queue" && !loading && (
        <TailorQueueView
          tailors={tailors}
          orders={orders.filter((o) => o.status === "pending" || o.status === "in_progress")}
          onToggleUrgent={(orderId, current) => handleToggleUrgent(orderId, current)}
        />
      )}

      {/* Table (list mode only) */}
      {viewMode === "list" && (loading ? (
        <div className="py-12 text-center text-sm text-gray-400">กำลังโหลด...</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">ไม่พบรายการ</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">ลูกค้า</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">ช่างตัด</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">กำหนดส่ง</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">ราคารวม</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">มัดจำ</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">คงเหลือ</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">สถานะ</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((order) => {
                const balance = order.total_price - order.deposit;
                const transitions = ALLOWED_TRANSITIONS[order.status] ?? [];

                return (
                  <tr key={order.id} className="hover:bg-gray-50">
                    {/* Customer */}
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">
                        {order.customer?.name ?? "-"}
                      </p>
                      <p className="text-xs text-gray-500">{order.customer?.phone ?? ""}</p>
                    </td>

                    {/* Tailor */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {order.tailor?.name ?? <span className="text-gray-400">ยังไม่ระบุ</span>}
                    </td>

                    {/* Due date */}
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatDate(order.due_date)}
                    </td>

                    {/* Total price */}
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">
                      ฿{order.total_price.toLocaleString()}
                    </td>

                    {/* Deposit */}
                    <td className="px-4 py-3 text-right text-sm text-gray-600">
                      ฿{order.deposit.toLocaleString()}
                    </td>

                    {/* Balance */}
                    <td className="px-4 py-3 text-right">
                      <span className={`text-sm font-semibold ${balance > 0 ? "text-red-600" : "text-green-600"}`}>
                        ฿{balance.toLocaleString()}
                      </span>
                    </td>

                    {/* Status + urgent badges */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status]}`}>
                          {STATUS_LABELS[order.status]}
                        </span>
                        {order.is_urgent && (
                          <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            ด่วน
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-center gap-1.5">
                        {/* Status transition buttons */}
                        {transitions.filter((t) => t !== "cancelled").map((t) => (
                          <button
                            key={t}
                            onClick={() => handleStatusChange(order, t)}
                            className="w-full rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                          >
                            → {STATUS_LABELS[t]}
                          </button>
                        ))}

                        {/* Edit button */}
                        <button
                          onClick={() => openEdit(order)}
                          className="w-full rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 whitespace-nowrap"
                        >
                          แก้ไข
                        </button>

                        {/* Toggle urgent */}
                        <button
                          onClick={() => handleToggleUrgent(order)}
                          className={`w-full rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                            order.is_urgent
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {order.is_urgent ? "ยกเลิกด่วน" : "ตั้งด่วน"}
                        </button>

                        {/* Cancel button (only if not already cancelled/completed) */}
                        {order.status !== "cancelled" && order.status !== "completed" && (
                          <button
                            onClick={() => setCancelTarget(order)}
                            className="w-full rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 whitespace-nowrap"
                          >
                            ยกเลิก
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      {/* Cancel Confirm Modal */}
      {cancelTarget && (
        <ConfirmModal
          title="ยกเลิกงานตัด"
          message={`ต้องการยกเลิกงานของ ${cancelTarget.customer?.name ?? "ลูกค้า"} ใช่ไหม? มัดจำไม่คืน (เก็บไว้ที่ร้าน)`}
          onConfirm={handleConfirmCancel}
          onClose={() => setCancelTarget(null)}
          loading={cancelling}
        />
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-5 text-lg font-semibold text-gray-900">แก้ไขงานตัด</h3>
            <p className="mb-4 text-sm text-gray-500">
              ลูกค้า: <span className="font-medium text-gray-800">{editTarget.customer?.name ?? "-"}</span>
            </p>

            <div className="space-y-4">
              {/* Tailor */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">ช่างตัด</label>
                <select
                  value={editForm.tailor_id}
                  onChange={(e) => setEditForm({ ...editForm, tailor_id: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">ยังไม่ระบุ</option>
                  {tailors.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Due date */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">กำหนดส่ง</label>
                <input
                  type="date"
                  value={editForm.due_date}
                  onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">หมายเหตุ</label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={3}
                  placeholder="รายละเอียดเพิ่มเติม..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Urgent toggle */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="edit-urgent"
                  checked={editForm.is_urgent}
                  onChange={(e) => setEditForm({ ...editForm, is_urgent: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 accent-red-600"
                />
                <label htmlFor="edit-urgent" className="text-sm font-medium text-gray-700">
                  งานด่วน
                </label>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => setEditTarget(null)}
                disabled={saving}
                className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={saving}
                className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
