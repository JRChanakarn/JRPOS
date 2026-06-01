"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Customer } from "@/types";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchCustomers = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("customers")
        .select("*")
        .order("name");
      if (data) setCustomers(data as Customer[]);
      setLoading(false);
    };
    fetchCustomers();
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.phone ?? "").toLowerCase().includes(q)
    );
  });

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">ลูกค้า</h1>
        <span className="text-sm text-gray-500">
          {loading ? "" : `${filtered.length} รายการ`}
        </span>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาชื่อหรือเบอร์โทร..."
          className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                ชื่อลูกค้า
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 w-40">
                เบอร์โทร
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 w-40">
                Line
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 w-36">
                วันที่เพิ่ม
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-sm text-gray-400"
                >
                  กำลังโหลด...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-sm text-gray-400"
                >
                  {search ? "ไม่พบลูกค้าที่ค้นหา" : "ยังไม่มีข้อมูลลูกค้า"}
                </td>
              </tr>
            ) : (
              filtered.map((customer) => (
                <tr
                  key={customer.id}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {customer.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {customer.phone ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {customer.line_contact ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {formatDate(customer.created_at)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
