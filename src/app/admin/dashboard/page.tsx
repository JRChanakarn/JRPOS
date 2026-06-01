"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";

interface OrderRow {
  id: string;
  total: number;
  payment_method: string;
  created_at: string;
}

interface OrderItemRow {
  product_name: string;
  quantity: number;
  price: number;
}

interface CustomOrderRow {
  id: string;
  total_price: number;
  deposit: number;
  status: string;
  created_at: string;
}

type DateRange = "today" | "week" | "month" | "all";

export default function DashboardPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItemRow[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrderRow[]>([]);
  const [outstandingCustomOrders, setOutstandingCustomOrders] = useState<CustomOrderRow[]>([]);
  const [range, setRange] = useState<DateRange>("today");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      const now = new Date();
      let startIso: string | null = null;
      if (range === "today") {
        startIso = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      } else if (range === "week") {
        startIso = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      } else if (range === "month") {
        startIso = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      }

      // Regular orders
      let query = supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (startIso) {
        query = query.gte("created_at", startIso);
      }

      const { data: ordersData } = await query;
      setOrders(ordersData || []);

      // Fetch all order items for top products
      const orderIds = (ordersData || []).map((o: OrderRow) => o.id);
      if (orderIds.length > 0) {
        const { data: itemsData } = await supabase
          .from("order_items")
          .select("product_name, quantity, price")
          .in("order_id", orderIds);
        setOrderItems(itemsData || []);
      } else {
        setOrderItems([]);
      }

      // Custom orders within date range (non-cancelled) — for deposit received + completed balance
      let customQuery = supabase
        .from("custom_orders")
        .select("id, total_price, deposit, status, created_at")
        .neq("status", "cancelled");

      if (startIso) {
        customQuery = customQuery.gte("created_at", startIso);
      }

      const { data: customData } = await customQuery;
      setCustomOrders(customData || []);

      // Outstanding balance: pending/in_progress/ready — no date filter
      const { data: outstandingData } = await supabase
        .from("custom_orders")
        .select("id, total_price, deposit, status, created_at")
        .in("status", ["pending", "in_progress", "ready"]);
      setOutstandingCustomOrders(outstandingData || []);

      setLoading(false);
    }
    fetchData();
  }, [range]);

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = orders.length;
    const avgOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const cashOrders = orders.filter((o) => o.payment_method === "cash").length;
    const transferOrders = orders.filter((o) => o.payment_method === "transfer").length;

    return { totalRevenue, totalOrders, avgOrder, cashOrders, transferOrders };
  }, [orders]);

  const customStats = useMemo(() => {
    // Deposit received: sum of deposit from non-cancelled orders within date range
    const depositReceived = customOrders.reduce((sum, o) => sum + o.deposit, 0);

    // Balance received: sum of (total_price - deposit) for completed orders within date range
    const balanceReceived = customOrders
      .filter((o) => o.status === "completed")
      .reduce((sum, o) => sum + (o.total_price - o.deposit), 0);

    // Outstanding balance: sum of (total_price - deposit) for pending/in_progress/ready — no date filter
    const outstandingBalance = outstandingCustomOrders.reduce(
      (sum, o) => sum + (o.total_price - o.deposit),
      0,
    );

    // Total custom order count (non-cancelled, within date range)
    const totalCount = customOrders.length;

    return { depositReceived, balanceReceived, outstandingBalance, totalCount };
  }, [customOrders, outstandingCustomOrders]);

  const topProducts = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    orderItems.forEach((item) => {
      if (!map[item.product_name]) {
        map[item.product_name] = { name: item.product_name, qty: 0, revenue: 0 };
      }
      map[item.product_name].qty += item.quantity;
      map[item.product_name].revenue += item.price * item.quantity;
    });
    return Object.values(map)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);
  }, [orderItems]);

  // Simple bar chart data - revenue by hour (today) or by day
  const chartData = useMemo(() => {
    if (range === "today") {
      const hours: Record<number, number> = {};
      for (let i = 0; i < 24; i++) hours[i] = 0;
      orders.forEach((o) => {
        const h = new Date(o.created_at).getHours();
        hours[h] += o.total;
      });
      return Object.entries(hours)
        .filter(([h]) => Number(h) >= 6 && Number(h) <= 22)
        .map(([h, v]) => ({ label: `${h}:00`, value: v }));
    } else {
      const days: Record<string, number> = {};
      orders.forEach((o) => {
        const d = new Date(o.created_at).toLocaleDateString("th-TH", { day: "numeric", month: "short" });
        days[d] = (days[d] || 0) + o.total;
      });
      return Object.entries(days)
        .reverse()
        .slice(0, 14)
        .reverse()
        .map(([label, value]) => ({ label, value }));
    }
  }, [orders, range]);

  const maxChart = Math.max(...chartData.map((d) => d.value), 1);

  const rangeLabels: Record<DateRange, string> = {
    today: "วันนี้",
    week: "7 วัน",
    month: "เดือนนี้",
    all: "ทั้งหมด",
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard ยอดขาย</h1>
        <div className="flex gap-1 rounded-lg bg-gray-200 p-1">
          {(Object.keys(rangeLabels) as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                range === r ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {rangeLabels[r]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400">กำลังโหลด...</div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="ยอดขายรวม"
              value={`฿${stats.totalRevenue.toLocaleString()}`}
              color="indigo"
            />
            <StatCard
              label="จำนวนออเดอร์"
              value={stats.totalOrders.toString()}
              color="green"
            />
            <StatCard
              label="ยอดเฉลี่ย/ออเดอร์"
              value={`฿${Math.round(stats.avgOrder).toLocaleString()}`}
              color="amber"
            />
            <StatCard
              label="เงินสด / โอน"
              value={`${stats.cashOrders} / ${stats.transferOrders}`}
              color="blue"
            />
          </div>

          {/* Chart */}
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">
              ยอดขาย{range === "today" ? "ตามชั่วโมง" : "ตามวัน"}
            </h2>
            <div className="flex h-48 items-end gap-1">
              {chartData.map((d, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-indigo-500 transition-all"
                    style={{ height: `${(d.value / maxChart) * 100}%`, minHeight: d.value > 0 ? "4px" : "0" }}
                    title={`฿${d.value.toLocaleString()}`}
                  />
                  <span className="text-[9px] text-gray-400">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Orders Revenue Section */}
          <div className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-gray-700">
              งานตัด (Custom Orders)
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard
                label="มัดจำรับแล้ว"
                value={`฿${customStats.depositReceived.toLocaleString()}`}
                color="indigo"
              />
              <StatCard
                label="ยอดค้างรอรับ"
                value={`฿${customStats.outstandingBalance.toLocaleString()}`}
                color="amber"
              />
              <StatCard
                label="Balance รับแล้ว"
                value={`฿${customStats.balanceReceived.toLocaleString()}`}
                color="green"
              />
              <StatCard
                label="จำนวนงานตัด"
                value={customStats.totalCount.toString()}
                color="blue"
              />
            </div>
          </div>

          {/* Top Products + Recent Orders */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Products */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">สินค้าขายดี</h2>
              {topProducts.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-400">ยังไม่มีข้อมูล</p>
              ) : (
                <div className="space-y-2">
                  {topProducts.map((p, i) => (
                    <div key={p.name} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-sm text-gray-900">{p.name}</span>
                      <span className="text-xs text-gray-500">{p.qty} ชิ้น</span>
                      <span className="text-sm font-medium text-gray-900">
                        ฿{p.revenue.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Orders */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="mb-4 text-sm font-semibold text-gray-700">ออเดอร์ล่าสุด</h2>
              {orders.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-400">ยังไม่มีออเดอร์</p>
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 10).map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                      <div>
                        <span className="text-xs font-mono text-gray-500">
                          #{o.id.slice(0, 8).toUpperCase()}
                        </span>
                        <p className="text-xs text-gray-400">
                          {new Date(o.created_at).toLocaleString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          ฿{o.total.toLocaleString()}
                        </p>
                        <span
                          className={`text-[10px] font-medium ${
                            o.payment_method === "cash" ? "text-green-600" : "text-blue-600"
                          }`}
                        >
                          {o.payment_method === "cash" ? "เงินสด" : "โอน"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-700",
    green: "bg-green-50 text-green-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${colors[color]?.split(" ")[1] || "text-gray-900"}`}>
        {value}
      </p>
    </div>
  );
}
