"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmModal from "@/components/admin/ConfirmModal";

interface OrderItemRow {
  id: string;
  product_name: string;
  variant_label: string | null;
  price: number;
  quantity: number;
  is_manual: boolean;
  variant_id: string | null;
}

interface OrderRow {
  id: string;
  total: number;
  payment_method: "cash" | "transfer";
  created_at: string;
  items: OrderItemRow[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrderRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingItem, setEditingItem] = useState<{ orderId: string; item: OrderItemRow } | null>(null);
  const [editQty, setEditQty] = useState(1);
  const [editPrice, setEditPrice] = useState(0);
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState("");

  const fetchOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .order("created_at", { ascending: false });

    if (data) setOrders(data as unknown as OrderRow[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Delete order + restore stock
  const handleDeleteOrder = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    // Restore stock for each item
    for (const item of deleteTarget.items) {
      if (item.variant_id) {
        await supabase.rpc("decrement_stock", {
          vid: item.variant_id,
          qty: -item.quantity, // negative = add back
        });
      }
    }

    await supabase.from("orders").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    setExpandedId(null);
    fetchOrders();
  };

  // Delete single item from order
  const handleDeleteItem = async (order: OrderRow, item: OrderItemRow) => {
    // Restore stock
    if (item.variant_id) {
      await supabase.rpc("decrement_stock", {
        vid: item.variant_id,
        qty: -item.quantity,
      });
    }

    // Delete item
    await supabase.from("order_items").delete().eq("id", item.id);

    // Update order total
    const newTotal = order.total - item.price * item.quantity;
    if (order.items.length <= 1) {
      // Last item, delete entire order
      await supabase.from("orders").delete().eq("id", order.id);
    } else {
      await supabase.from("orders").update({ total: newTotal }).eq("id", order.id);
    }

    fetchOrders();
  };

  // Update item qty/price
  const handleUpdateItem = async () => {
    if (!editingItem) return;
    const { orderId, item } = editingItem;
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const oldSubtotal = item.price * item.quantity;
    const newSubtotal = editPrice * editQty;

    // Adjust stock difference
    if (item.variant_id) {
      const qtyDiff = editQty - item.quantity;
      if (qtyDiff !== 0) {
        await supabase.rpc("decrement_stock", {
          vid: item.variant_id,
          qty: qtyDiff,
        });
      }
    }

    // Update item
    await supabase
      .from("order_items")
      .update({ quantity: editQty, price: editPrice })
      .eq("id", item.id);

    // Update order total
    const newTotal = order.total - oldSubtotal + newSubtotal;
    await supabase.from("orders").update({ total: newTotal }).eq("id", orderId);

    setEditingItem(null);
    fetchOrders();
  };

  const filtered = orders.filter((o) => {
    if (filterMethod && o.payment_method !== filterMethod) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchId = o.id.toLowerCase().includes(q);
      const matchItem = o.items.some((i) => i.product_name.toLowerCase().includes(q));
      if (!matchId && !matchItem) return false;
    }
    return true;
  });

  const formatDate = (d: string) =>
    new Date(d).toLocaleString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div>
      <PageHeader title="ประวัติการซื้อขาย" />

      {/* Filters */}
      <div className="mb-4 flex gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาเลขออเดอร์หรือชื่อสินค้า..."
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">ทุกช่องทาง</option>
          <option value="cash">เงินสด</option>
          <option value="transfer">โอนเงิน</option>
        </select>
      </div>

      {/* Stats */}
      <div className="mb-4 flex gap-4">
        <div className="rounded-lg bg-white border border-gray-200 px-4 py-2">
          <span className="text-xs text-gray-500">ทั้งหมด </span>
          <span className="text-sm font-bold text-gray-900">{filtered.length} รายการ</span>
        </div>
        <div className="rounded-lg bg-white border border-gray-200 px-4 py-2">
          <span className="text-xs text-gray-500">ยอดรวม </span>
          <span className="text-sm font-bold text-indigo-600">
            ฿{filtered.reduce((s, o) => s + o.total, 0).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Order List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-8 text-center text-sm text-gray-400">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-400">ไม่พบรายการ</div>
        ) : (
          filtered.map((order) => (
            <div key={order.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              {/* Order Header */}
              <button
                onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-gray-50"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <span className="font-mono text-sm font-medium text-gray-900">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <p className="text-xs text-gray-500">{formatDate(order.created_at)}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      order.payment_method === "cash"
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {order.payment_method === "cash" ? "เงินสด" : "โอน"}
                  </span>
                  <span className="text-xs text-gray-400">{order.items.length} รายการ</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-gray-900">
                    ฿{order.total.toLocaleString()}
                  </span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className={`h-5 w-5 text-gray-400 transition ${expandedId === order.id ? "rotate-180" : ""}`}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </div>
              </button>

              {/* Order Items (Expanded) */}
              {expandedId === order.id && (
                <div className="border-t border-gray-200 bg-gray-50">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-5 py-2 text-left text-xs font-medium text-gray-500">สินค้า</th>
                        <th className="px-5 py-2 text-right text-xs font-medium text-gray-500">ราคา</th>
                        <th className="px-5 py-2 text-center text-xs font-medium text-gray-500">จำนวน</th>
                        <th className="px-5 py-2 text-right text-xs font-medium text-gray-500">รวม</th>
                        <th className="px-5 py-2 text-right text-xs font-medium text-gray-500 w-24">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id} className="border-b border-gray-100 last:border-0">
                          <td className="px-5 py-2.5">
                            <span className="text-sm text-gray-900">{item.product_name}</span>
                            {item.variant_label && (
                              <span className="ml-1 text-xs text-gray-500">({item.variant_label})</span>
                            )}
                            {item.is_manual && (
                              <span className="ml-1 text-xs text-amber-600">(เพิ่มเอง)</span>
                            )}
                          </td>
                          <td className="px-5 py-2.5 text-right text-sm text-gray-600">
                            ฿{item.price.toLocaleString()}
                          </td>
                          <td className="px-5 py-2.5 text-center text-sm text-gray-600">
                            {item.quantity}
                          </td>
                          <td className="px-5 py-2.5 text-right text-sm font-medium text-gray-900">
                            ฿{(item.price * item.quantity).toLocaleString()}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <button
                              onClick={() => {
                                setEditingItem({ orderId: order.id, item });
                                setEditQty(item.quantity);
                                setEditPrice(item.price);
                              }}
                              className="mr-2 text-xs text-indigo-600 hover:text-indigo-800"
                            >
                              แก้ไข
                            </button>
                            <button
                              onClick={() => handleDeleteItem(order, item)}
                              className="text-xs text-red-600 hover:text-red-800"
                            >
                              ลบ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex justify-end gap-2 border-t border-gray-200 px-5 py-3">
                    <button
                      onClick={() => setDeleteTarget(order)}
                      className="rounded-lg border border-red-300 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      ลบออเดอร์ทั้งหมด
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Delete Order Modal */}
      {deleteTarget && (
        <ConfirmModal
          title="ลบออเดอร์"
          message={`ต้องการลบออเดอร์ #${deleteTarget.id.slice(0, 8).toUpperCase()} (฿${deleteTarget.total.toLocaleString()}) ใช่ไหม? สต็อกจะถูกคืนกลับอัตโนมัติ`}
          onConfirm={handleDeleteOrder}
          onClose={() => setDeleteTarget(null)}
          loading={deleting}
        />
      )}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setEditingItem(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-gray-900">แก้ไขรายการ</h3>
            <p className="mb-4 text-sm text-gray-600">
              {editingItem.item.product_name}
              {editingItem.item.variant_label && ` (${editingItem.item.variant_label})`}
            </p>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">จำนวน</label>
                <input
                  type="number"
                  value={editQty}
                  onChange={(e) => setEditQty(parseInt(e.target.value) || 1)}
                  min="1"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">ราคาต่อชิ้น (บาท)</label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                  min="0"
                  step="0.01"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="rounded-lg bg-gray-50 px-3 py-2 text-right">
                <span className="text-xs text-gray-500">รวม: </span>
                <span className="text-sm font-bold text-gray-900">
                  ฿{(editPrice * editQty).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => setEditingItem(null)}
                className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleUpdateItem}
                className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                บันทึก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
