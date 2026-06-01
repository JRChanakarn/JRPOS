"use client";

import { useState } from "react";
import type { CustomOrderStatus } from "@/types";

interface CalendarOrder {
  id: string;
  due_date: string;
  customer: { name: string } | null;
  status: CustomOrderStatus;
  is_urgent: boolean;
}

interface Props {
  orders: CalendarOrder[];
}

const DAY_HEADERS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const STATUS_BADGE: Record<CustomOrderStatus, string> = {
  pending: "bg-gray-100 text-gray-600",
  in_progress: "bg-blue-100 text-blue-700",
  ready: "bg-amber-100 text-amber-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-600",
};

const STATUS_LABEL: Record<CustomOrderStatus, string> = {
  pending: "รอ",
  in_progress: "ทำ",
  ready: "พร้อม",
  completed: "เสร็จ",
  cancelled: "ยกเลิก",
};

/** Parse YYYY-MM-DD or ISO string to a local date (avoids timezone shift) */
function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Format a Date as YYYY-MM-DD */
function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function CalendarView({ orders }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  // Build a map: "YYYY-MM-DD" → orders
  const ordersByDate: Record<string, CalendarOrder[]> = {};
  for (const order of orders) {
    if (!order.due_date) continue;
    const key = order.due_date.slice(0, 10);
    if (!ordersByDate[key]) ordersByDate[key] = [];
    ordersByDate[key].push(order);
  }

  // Navigate months
  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
    setExpandedDay(null);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
    setExpandedDay(null);
  };

  // Build calendar grid
  // First day of this month (0 = Sunday)
  const firstOfMonth = new Date(year, month, 1);
  const startDow = firstOfMonth.getDay(); // 0–6
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // We always show 6 rows × 7 cols = 42 cells
  const cells: Array<{ date: Date; inMonth: boolean }> = [];

  // Leading days from previous month
  for (let i = 0; i < startDow; i++) {
    const d = new Date(year, month, 1 - (startDow - i));
    cells.push({ date: d, inMonth: false });
  }
  // Days in current month
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  // Trailing days
  while (cells.length < 42) {
    const last = cells[cells.length - 1].date;
    const next = new Date(last);
    next.setDate(next.getDate() + 1);
    cells.push({ date: next, inMonth: false });
  }

  const todayKey = toDateKey(today);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      {/* Month navigation header */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
          aria-label="เดือนก่อนหน้า"
        >
          ←
        </button>
        <h2 className="text-base font-semibold text-gray-800">
          {THAI_MONTHS[month]} {year + 543}
        </h2>
        <button
          onClick={nextMonth}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
          aria-label="เดือนถัดไป"
        >
          →
        </button>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_HEADERS.map((h, i) => (
          <div
            key={h}
            className={`py-1.5 text-center text-xs font-semibold ${
              i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-500"
            }`}
          >
            {h}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-100 rounded-lg overflow-hidden border border-gray-100">
        {cells.map(({ date, inMonth }, idx) => {
          const key = toDateKey(date);
          const dayOrders = ordersByDate[key] ?? [];
          const hasOrders = dayOrders.length > 0;
          const isToday = key === todayKey;
          const isExpanded = expandedDay === key;
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;

          return (
            <div
              key={idx}
              className={`relative bg-white min-h-[80px] p-1 ${
                !inMonth ? "bg-gray-50" : ""
              } ${hasOrders ? "cursor-pointer" : ""}`}
              onClick={() => {
                if (!hasOrders) return;
                setExpandedDay(isExpanded ? null : key);
              }}
            >
              {/* Date number */}
              <div className="flex items-start justify-between mb-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                    isToday
                      ? "bg-indigo-600 text-white font-bold"
                      : !inMonth
                      ? "text-gray-300"
                      : isWeekend
                      ? date.getDay() === 0
                        ? "text-red-400"
                        : "text-blue-400"
                      : "text-gray-700"
                  }`}
                >
                  {date.getDate()}
                </span>
                {/* Urgent indicator dot */}
                {dayOrders.some((o) => o.is_urgent) && (
                  <span className="mt-0.5 h-2 w-2 rounded-full bg-red-500 flex-shrink-0" title="มีงานด่วน" />
                )}
              </div>

              {/* Order badges (collapsed view — show up to 2, then +N more) */}
              {!isExpanded && hasOrders && (
                <div className="space-y-0.5">
                  {dayOrders.slice(0, 2).map((o) => (
                    <div
                      key={o.id}
                      className={`flex items-center gap-1 rounded px-1 py-0.5 text-[10px] leading-tight ${STATUS_BADGE[o.status]}`}
                    >
                      {o.is_urgent && (
                        <span className="text-red-500 font-bold flex-shrink-0">!</span>
                      )}
                      <span className="truncate max-w-full">
                        {o.customer?.name ?? "ลูกค้า"}
                      </span>
                    </div>
                  ))}
                  {dayOrders.length > 2 && (
                    <div className="rounded px-1 py-0.5 text-[10px] text-gray-400 leading-tight">
                      +{dayOrders.length - 2} รายการ
                    </div>
                  )}
                </div>
              )}

              {/* Expanded popover — inline expansion */}
              {isExpanded && (
                <div
                  className="absolute left-0 top-0 z-10 min-w-[180px] max-w-[240px] rounded-xl border border-gray-200 bg-white shadow-lg p-2"
                  style={{ marginTop: "28px" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">
                      {date.getDate()} {THAI_MONTHS[date.getMonth()]}
                    </span>
                    <button
                      onClick={() => setExpandedDay(null)}
                      className="text-gray-400 hover:text-gray-600 text-xs leading-none"
                      aria-label="ปิด"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {dayOrders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-1.5"
                      >
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {o.is_urgent && (
                            <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white leading-none flex-shrink-0">
                              ด่วน
                            </span>
                          )}
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium leading-none flex-shrink-0 ${STATUS_BADGE[o.status]}`}
                          >
                            {STATUS_LABEL[o.status]}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-gray-800 truncate">
                          {o.customer?.name ?? "ลูกค้า"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-3">
        {(Object.entries(STATUS_BADGE) as [CustomOrderStatus, string][]).map(([status, cls]) => (
          <div key={status} className="flex items-center gap-1">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cls}`}>
              {STATUS_LABEL[status]}
            </span>
          </div>
        ))}
        <div className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-red-500" />
          <span className="text-[10px] text-gray-500">ด่วน</span>
        </div>
      </div>
    </div>
  );
}
