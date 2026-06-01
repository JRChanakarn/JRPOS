"use client";

import type { CustomOrderStatus } from "@/types";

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

interface Props {
  tailors: { id: string; name: string }[];
  orders: CustomOrderRow[];
  onToggleUrgent: (orderId: string, current: boolean) => void;
}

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

const formatDate = (d: string | null) => {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function TailorQueueView({ tailors, orders, onToggleUrgent }: Props) {
  if (tailors.length === 0) {
    return (
      <div className="py-16 text-center text-sm text-gray-400">
        ยังไม่มีข้อมูลช่างตัด
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tailors.map((tailor) => {
        const tailorOrders = orders
          .filter((o) => o.tailor_id === tailor.id)
          .sort((a, b) => {
            // is_urgent DESC
            if (b.is_urgent !== a.is_urgent) return b.is_urgent ? 1 : -1;
            // due_date ASC (nulls last)
            if (!a.due_date && !b.due_date) return 0;
            if (!a.due_date) return 1;
            if (!b.due_date) return -1;
            return a.due_date.localeCompare(b.due_date);
          });

        return (
          <div
            key={tailor.id}
            className="rounded-xl border border-gray-200 bg-white overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3">
              <span className="font-semibold text-gray-800">{tailor.name}</span>
              {tailorOrders.length > 0 ? (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  {tailorOrders.length} งาน
                </span>
              ) : (
                <span className="text-xs text-gray-400">ว่าง</span>
              )}
            </div>

            {/* Job list */}
            {tailorOrders.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-gray-400">ว่าง</div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {tailorOrders.map((order) => (
                  <li key={order.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      {/* Left: customer + due date */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {order.customer?.name ?? "-"}
                        </p>
                        <p className="text-xs text-gray-500">
                          ส่ง {formatDate(order.due_date)}
                        </p>
                      </div>

                      {/* Right: badges */}
                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status]}`}
                        >
                          {STATUS_LABELS[order.status]}
                        </span>
                        {order.is_urgent && (
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                            ด่วน
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Toggle urgent button */}
                    <button
                      onClick={() => onToggleUrgent(order.id, order.is_urgent)}
                      className={`mt-2 w-full rounded-md px-2.5 py-1 text-xs font-medium transition whitespace-nowrap ${
                        order.is_urgent
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {order.is_urgent ? "ยกเลิกด่วน" : "ตั้งด่วน"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
