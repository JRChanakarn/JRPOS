"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  Customer,
  Tailor,
  GarmentType,
  PaymentMethod,
  PantsSize,
  CustomOrderItemFormData,
  CustomOrderFormData,
} from "@/types";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

const GARMENT_LABELS: Record<GarmentType, string> = {
  shirt: "เสื้อ",
  phathung: "ผ้าถุง",
  pants: "กางเกง",
};

const PANTS_SIZES: PantsSize[] = ["S", "M", "L", "XL"];

const SHIRT_FIELDS: Array<{
  key: keyof Pick<
    CustomOrderItemFormData["measurements"],
    | "chest"
    | "waist"
    | "hips"
    | "shirt_length"
    | "shoulder"
    | "arm_length"
    | "arm_circumference"
    | "wrist"
  >;
  label: string;
}> = [
  { key: "chest", label: "อก" },
  { key: "waist", label: "เอว" },
  { key: "hips", label: "สะโพก" },
  { key: "shirt_length", label: "ความยาวเสื้อ" },
  { key: "shoulder", label: "ไหล่" },
  { key: "arm_length", label: "ความยาวแขน" },
  { key: "arm_circumference", label: "รอบวงแขน" },
  { key: "wrist", label: "ปลายแขน" },
];

const PHATHUNG_FIELDS: Array<{
  key: keyof Pick<
    CustomOrderItemFormData["measurements"],
    "waist" | "hips" | "length"
  >;
  label: string;
}> = [
  { key: "waist", label: "เอว" },
  { key: "hips", label: "สะโพก" },
  { key: "length", label: "ความยาว" },
];

function makeBlankItem(): CustomOrderItemFormData {
  return {
    garment_type: "shirt",
    price: 0,
    size: "",
    measurements: {},
  };
}

function makeInitialForm(): CustomOrderFormData {
  return {
    customer_id: null,
    customer_name: "",
    customer_phone: "",
    customer_line: "",
    tailor_id: "",
    total_price: 0,
    deposit: 0,
    deposit_method: "cash",
    due_date: "",
    is_urgent: false,
    notes: "",
    items: [makeBlankItem()],
  };
}

// ─── Step indicator ──────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: number }) {
  const steps = ["ลูกค้า", "รายการ", "รายละเอียด", "ยืนยัน"];
  return (
    <div className="flex items-center gap-0 px-6 pt-5 pb-4">
      {steps.map((label, idx) => {
        const num = idx + 1;
        const active = num === step;
        const done = num < step;
        return (
          <div key={num} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  done
                    ? "bg-indigo-600 text-white"
                    : active
                    ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {done ? "✓" : num}
              </div>
              <span
                className={`mt-1 text-[10px] font-medium ${
                  active ? "text-indigo-600" : done ? "text-gray-600" : "text-gray-400"
                }`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`mb-3.5 mx-1 h-px w-8 ${done ? "bg-indigo-400" : "bg-gray-200"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Step 1: Customer ────────────────────────────────────────────────────────

function Step1Customer({
  form,
  setForm,
  selectedCustomer,
  setSelectedCustomer,
}: {
  form: CustomOrderFormData;
  setForm: React.Dispatch<React.SetStateAction<CustomOrderFormData>>;
  selectedCustomer: Customer | null;
  setSelectedCustomer: (c: Customer | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    setSearching(true);
    const { data } = await supabase
      .from("customers")
      .select("*")
      .or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
      .limit(8);
    setResults(data ?? []);
    setShowDropdown(true);
    setSearching(false);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, search]);

  const selectCustomer = (c: Customer) => {
    setSelectedCustomer(c);
    setForm((f) => ({ ...f, customer_id: c.id, customer_name: "", customer_phone: "", customer_line: "" }));
    setQuery("");
    setShowDropdown(false);
    setShowNewForm(false);
  };

  const clearCustomer = () => {
    setSelectedCustomer(null);
    setForm((f) => ({ ...f, customer_id: null }));
    setQuery("");
    setShowNewForm(false);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-gray-900">เลือกลูกค้า</h2>

      {selectedCustomer ? (
        <div className="flex items-center gap-2 rounded-xl border-2 border-indigo-200 bg-indigo-50 px-4 py-3">
          <div className="flex-1">
            <p className="font-semibold text-indigo-900">{selectedCustomer.name}</p>
            {selectedCustomer.phone && (
              <p className="text-xs text-indigo-600">{selectedCustomer.phone}</p>
            )}
          </div>
          <button
            onClick={clearCustomer}
            className="rounded-full bg-indigo-100 p-1 text-indigo-500 hover:bg-indigo-200"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 1 && setShowDropdown(true)}
            placeholder="ค้นหาชื่อหรือเบอร์โทร..."
            className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-sm focus:border-indigo-400 focus:outline-none"
          />
          {searching && (
            <div className="absolute right-3 top-3 text-gray-400 text-xs">กำลังค้นหา...</div>
          )}

          {showDropdown && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl border border-gray-200 bg-white shadow-lg overflow-hidden">
              {results.map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectCustomer(c)}
                  className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-gray-50 border-b last:border-b-0"
                >
                  <span className="font-medium text-gray-900 text-sm">{c.name}</span>
                  {c.phone && <span className="text-xs text-gray-500">{c.phone}</span>}
                </button>
              ))}
              <button
                onClick={() => {
                  setShowNewForm(true);
                  setShowDropdown(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-indigo-600 hover:bg-indigo-50"
              >
                <span>+</span> เพิ่มลูกค้าใหม่
              </button>
            </div>
          )}

          {!showDropdown && !showNewForm && (
            <button
              onClick={() => setShowNewForm(true)}
              className="mt-2 text-sm text-indigo-600 hover:underline"
            >
              + เพิ่มลูกค้าใหม่
            </button>
          )}
        </div>
      )}

      {showNewForm && !selectedCustomer && (
        <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
          <p className="text-sm font-semibold text-indigo-800">ข้อมูลลูกค้าใหม่</p>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              ชื่อ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.customer_name}
              onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
              placeholder="ชื่อลูกค้า"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">เบอร์โทร</label>
            <input
              type="tel"
              value={form.customer_phone}
              onChange={(e) => setForm((f) => ({ ...f, customer_phone: e.target.value }))}
              placeholder="0xx-xxx-xxxx"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">LINE</label>
            <input
              type="text"
              value={form.customer_line}
              onChange={(e) => setForm((f) => ({ ...f, customer_line: e.target.value }))}
              placeholder="LINE ID"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <button
            onClick={() => {
              setShowNewForm(false);
              setQuery("");
            }}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            ยกเลิก
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Step 2: Items ───────────────────────────────────────────────────────────

function ItemCard({
  item,
  index,
  total,
  onChange,
  onDelete,
}: {
  item: CustomOrderItemFormData;
  index: number;
  total: number;
  onChange: (updated: CustomOrderItemFormData) => void;
  onDelete: () => void;
}) {
  const updateMeasurement = (key: string, val: string) => {
    const num = val === "" ? undefined : Number(val);
    onChange({ ...item, measurements: { ...item.measurements, [key]: num } });
  };

  return (
    <div className="rounded-xl border-2 border-gray-200 p-4 space-y-3 relative">
      {total > 1 && (
        <button
          onClick={onDelete}
          className="absolute right-3 top-3 rounded-full bg-red-50 p-1 text-red-400 hover:bg-red-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        ชิ้นงานที่ {index + 1}
      </p>

      {/* Garment type */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">ประเภทงาน</label>
        <div className="flex gap-2">
          {(["shirt", "phathung", "pants"] as GarmentType[]).map((g) => (
            <button
              key={g}
              onClick={() => onChange({ ...item, garment_type: g, size: "", measurements: {} })}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                item.garment_type === g
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {GARMENT_LABELS[g]}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">ราคา (บาท)</label>
        <input
          type="number"
          min={0}
          value={item.price || ""}
          onChange={(e) => onChange({ ...item, price: Number(e.target.value) || 0 })}
          placeholder="0"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {/* Shirt measurements */}
      {item.garment_type === "shirt" && (
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-2">การวัดขนาด (ซม.)</label>
          <div className="grid grid-cols-2 gap-2">
            {SHIRT_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label className="block text-[10px] text-gray-500 mb-0.5">{label}</label>
                <input
                  type="number"
                  min={0}
                  value={
                    item.measurements[key as keyof typeof item.measurements] !== undefined &&
                    item.measurements[key as keyof typeof item.measurements] !== null
                      ? String(item.measurements[key as keyof typeof item.measurements])
                      : ""
                  }
                  onChange={(e) => updateMeasurement(key, e.target.value)}
                  placeholder="–"
                  className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Phathung measurements */}
      {item.garment_type === "phathung" && (
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-2">การวัดขนาด (ซม.)</label>
          <div className="grid grid-cols-3 gap-2">
            {PHATHUNG_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label className="block text-[10px] text-gray-500 mb-0.5">{label}</label>
                <input
                  type="number"
                  min={0}
                  value={
                    item.measurements[key as keyof typeof item.measurements] !== undefined &&
                    item.measurements[key as keyof typeof item.measurements] !== null
                      ? String(item.measurements[key as keyof typeof item.measurements])
                      : ""
                  }
                  onChange={(e) => updateMeasurement(key, e.target.value)}
                  placeholder="–"
                  className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pants size */}
      {item.garment_type === "pants" && (
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">ไซส์</label>
          <div className="flex gap-2">
            {PANTS_SIZES.map((s) => (
              <button
                key={s}
                onClick={() => onChange({ ...item, size: s })}
                className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                  item.size === s
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Step2Items({
  form,
  setForm,
}: {
  form: CustomOrderFormData;
  setForm: React.Dispatch<React.SetStateAction<CustomOrderFormData>>;
}) {
  const activeItems = form.items.filter((i) => !i._destroy);

  const updateItem = (realIdx: number, updated: CustomOrderItemFormData) => {
    setForm((f) => {
      const newItems = [...f.items];
      newItems[realIdx] = updated;
      const total = newItems.filter((i) => !i._destroy).reduce((s, i) => s + (i.price || 0), 0);
      return { ...f, items: newItems, total_price: total };
    });
  };

  const deleteItem = (realIdx: number) => {
    setForm((f) => {
      const newItems = [...f.items];
      if (newItems[realIdx].id) {
        newItems[realIdx] = { ...newItems[realIdx], _destroy: true };
      } else {
        newItems.splice(realIdx, 1);
      }
      const total = newItems.filter((i) => !i._destroy).reduce((s, i) => s + (i.price || 0), 0);
      return { ...f, items: newItems, total_price: total };
    });
  };

  const addItem = () => {
    setForm((f) => ({ ...f, items: [...f.items, makeBlankItem()] }));
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-gray-900">รายการชิ้นงาน</h2>

      {form.items.map((item, realIdx) => {
        if (item._destroy) return null;
        const displayIdx = form.items
          .slice(0, realIdx)
          .filter((i) => !i._destroy).length;
        return (
          <ItemCard
            key={realIdx}
            item={item}
            index={displayIdx}
            total={activeItems.length}
            onChange={(updated) => updateItem(realIdx, updated)}
            onDelete={() => deleteItem(realIdx)}
          />
        );
      })}

      <button
        onClick={addItem}
        className="w-full rounded-xl border-2 border-dashed border-indigo-200 py-3 text-sm font-medium text-indigo-500 hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
      >
        + เพิ่มชิ้นงาน
      </button>

      {activeItems.length > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
          <span className="text-sm text-gray-600">รวมทั้งหมด</span>
          <span className="text-lg font-bold text-indigo-700">
            ฿{form.total_price.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Step 3: Tailor / Date / Price ───────────────────────────────────────────

function Step3Details({
  form,
  setForm,
  tailors,
}: {
  form: CustomOrderFormData;
  setForm: React.Dispatch<React.SetStateAction<CustomOrderFormData>>;
  tailors: Tailor[];
}) {
  const balance = form.total_price - form.deposit;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-gray-900">รายละเอียดงาน</h2>

      {/* Tailor */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">ช่างตัด</label>
        <select
          value={form.tailor_id}
          onChange={(e) => setForm((f) => ({ ...f, tailor_id: e.target.value }))}
          className="w-full rounded-xl border-2 border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none bg-white"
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
        <label className="block text-xs font-medium text-gray-600 mb-1">
          กำหนดส่ง <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={form.due_date}
          onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
          className="w-full rounded-xl border-2 border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {/* Total price */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">ราคารวม (บาท)</label>
        <input
          type="number"
          min={0}
          value={form.total_price || ""}
          onChange={(e) => setForm((f) => ({ ...f, total_price: Number(e.target.value) || 0 }))}
          placeholder="0"
          className="w-full rounded-xl border-2 border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {/* Deposit */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          มัดจำ (บาท) <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min={0}
          max={form.total_price}
          value={form.deposit || ""}
          onChange={(e) => setForm((f) => ({ ...f, deposit: Number(e.target.value) || 0 }))}
          placeholder="0"
          className="w-full rounded-xl border-2 border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none"
        />
      </div>

      {/* Deposit method */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">วิธีชำระมัดจำ</label>
        <div className="flex gap-2">
          {(["cash", "transfer"] as PaymentMethod[]).map((m) => (
            <button
              key={m}
              onClick={() => setForm((f) => ({ ...f, deposit_method: m }))}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                form.deposit_method === m
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {m === "cash" ? "เงินสด" : "โอน"}
            </button>
          ))}
        </div>
      </div>

      {/* Balance */}
      <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
        <span className="text-sm text-gray-600">ยอดคงเหลือ</span>
        <span className={`text-lg font-bold ${balance < 0 ? "text-red-600" : "text-gray-900"}`}>
          ฿{balance.toLocaleString()}
        </span>
      </div>

      {/* Urgent */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={form.is_urgent}
          onChange={(e) => setForm((f) => ({ ...f, is_urgent: e.target.checked }))}
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span className="text-sm font-medium text-gray-700">งานด่วน</span>
        {form.is_urgent && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
            ด่วน
          </span>
        )}
      </label>

      {/* Notes */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">หมายเหตุ</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="บันทึกเพิ่มเติม..."
          rows={3}
          className="w-full rounded-xl border-2 border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none resize-none"
        />
      </div>
    </div>
  );
}

// ─── Step 4: Confirm ─────────────────────────────────────────────────────────

function Step4Confirm({
  form,
  selectedCustomer,
  tailors,
}: {
  form: CustomOrderFormData;
  selectedCustomer: Customer | null;
  tailors: Tailor[];
}) {
  const customerName = selectedCustomer?.name ?? form.customer_name;
  const tailor = tailors.find((t) => t.id === form.tailor_id);
  const activeItems = form.items.filter((i) => !i._destroy);
  const balance = form.total_price - form.deposit;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-gray-900">ยืนยันรายการ</h2>

      <div className="rounded-xl border-2 border-gray-200 divide-y divide-gray-100">
        {/* Customer */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">ลูกค้า</span>
          <span className="text-sm font-semibold text-gray-900">{customerName}</span>
        </div>

        {/* Items */}
        <div className="px-4 py-3">
          <span className="text-xs text-gray-500 block mb-2">รายการ</span>
          <div className="space-y-1">
            {activeItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="text-sm text-gray-700">
                  {GARMENT_LABELS[item.garment_type]}
                  {item.garment_type === "pants" && item.size ? ` (${item.size})` : ""}
                </span>
                <span className="text-sm font-medium text-gray-900">
                  ฿{item.price.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tailor */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">ช่างตัด</span>
          <span className="text-sm text-gray-900">{tailor?.name ?? "ยังไม่ระบุ"}</span>
        </div>

        {/* Due date */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">กำหนดส่ง</span>
          <span className="text-sm text-gray-900">
            {form.due_date
              ? new Date(form.due_date).toLocaleDateString("th-TH", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "–"}
          </span>
        </div>

        {/* Total */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">ราคารวม</span>
          <span className="text-sm font-bold text-gray-900">
            ฿{form.total_price.toLocaleString()}
          </span>
        </div>

        {/* Deposit */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">มัดจำ</span>
          <span className="text-sm text-gray-900">
            ฿{form.deposit.toLocaleString()} ({form.deposit_method === "cash" ? "เงินสด" : "โอน"})
          </span>
        </div>

        {/* Balance */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-500">ยอดคงเหลือ</span>
          <span className="text-sm font-bold text-indigo-700">
            ฿{balance.toLocaleString()}
          </span>
        </div>

        {/* Urgent */}
        {form.is_urgent && (
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-gray-500">สถานะ</span>
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
              งานด่วน
            </span>
          </div>
        )}

        {/* Notes */}
        {form.notes && (
          <div className="px-4 py-3">
            <span className="text-xs text-gray-500 block mb-1">หมายเหตุ</span>
            <p className="text-sm text-gray-700">{form.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

export default function CustomOrderModal({ onClose, onSuccess }: Props) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<CustomOrderFormData>(makeInitialForm);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState(false);

  // Fetch tailors once
  useEffect(() => {
    supabase
      .from("tailors")
      .select("*")
      .order("name")
      .then(({ data }) => setTailors(data ?? []));
  }, []);

  // ── Validation ──────────────────────────────────────────────────────────

  const validateStep1 = (): string | null => {
    if (selectedCustomer) return null;
    if (form.customer_name.trim()) return null;
    return "กรุณาเลือกลูกค้าหรือกรอกชื่อลูกค้าใหม่";
  };

  const validateStep2 = (): string | null => {
    const active = form.items.filter((i) => !i._destroy);
    if (active.length === 0) return "กรุณาเพิ่มอย่างน้อยหนึ่งชิ้นงาน";
    for (const item of active) {
      if (!item.garment_type) return "กรุณาเลือกประเภทงานให้ครบ";
      if (!item.price || item.price <= 0) return "กรุณาระบุราคาสำหรับทุกชิ้นงาน";
    }
    return null;
  };

  const validateStep3 = (): string | null => {
    if (!form.due_date) return "กรุณาระบุกำหนดส่ง";
    if (!form.deposit || form.deposit <= 0) return "กรุณาระบุยอดมัดจำ";
    if (form.deposit > form.total_price) return "ยอดมัดจำต้องไม่เกินราคารวม";
    return null;
  };

  const advance = () => {
    setError(null);
    let err: string | null = null;

    if (step === 1) err = validateStep1();
    else if (step === 2) err = validateStep2();
    else if (step === 3) err = validateStep3();

    if (err) {
      setError(err);
      return;
    }
    setStep((s) => s + 1);
  };

  const back = () => {
    setError(null);
    setStep((s) => s - 1);
  };

  // ── Submit ──────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    setError(null);
    setSaving(true);

    try {
      let customerId = form.customer_id;

      // 1. Create new customer if needed
      if (!customerId && form.customer_name.trim()) {
        const { data: newCustomer, error: custErr } = await supabase
          .from("customers")
          .insert({
            name: form.customer_name.trim(),
            phone: form.customer_phone.trim() || null,
            line_contact: form.customer_line.trim() || null,
          })
          .select()
          .single();

        if (custErr || !newCustomer) {
          setError("ไม่สามารถสร้างลูกค้าใหม่ได้: " + (custErr?.message ?? ""));
          setSaving(false);
          return;
        }
        customerId = newCustomer.id;
      }

      if (!customerId) {
        setError("กรุณาเลือกลูกค้า");
        setSaving(false);
        return;
      }

      // 2. Insert custom order
      const { data: order, error: orderErr } = await supabase
        .from("custom_orders")
        .insert({
          customer_id: customerId,
          tailor_id: form.tailor_id || null,
          total_price: form.total_price,
          deposit: form.deposit,
          deposit_method: form.deposit_method,
          due_date: form.due_date,
          is_urgent: form.is_urgent,
          notes: form.notes.trim() || null,
          status: "pending",
        })
        .select()
        .single();

      if (orderErr || !order) {
        setError("ไม่สามารถสร้างออเดอร์ได้: " + (orderErr?.message ?? ""));
        setSaving(false);
        return;
      }

      // 3. Insert order items
      const activeItems = form.items.filter((i) => !i._destroy);
      const itemRows = activeItems.map((item) => ({
        custom_order_id: order.id,
        garment_type: item.garment_type,
        price: item.price,
        size: item.garment_type === "pants" && item.size ? item.size : null,
        measurements:
          item.garment_type === "pants"
            ? {}
            : Object.fromEntries(
                Object.entries(item.measurements).filter(
                  ([, v]) => v !== undefined && v !== null
                )
              ),
      }));

      const { error: itemsErr } = await supabase
        .from("custom_order_items")
        .insert(itemRows);

      if (itemsErr) {
        setError("ไม่สามารถบันทึกรายการชิ้นงานได้: " + itemsErr.message);
        setSaving(false);
        return;
      }

      // Success
      setToast(true);
      setTimeout(() => {
        setToast(false);
        onSuccess();
        onClose();
      }, 1500);
    } catch (e) {
      setError("เกิดข้อผิดพลาด: " + String(e));
      setSaving(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 pt-5 pb-3 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">สั่งตัด</h2>
            <p className="text-xs text-gray-500">Custom Order</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step Indicator */}
        <div className="shrink-0 border-b">
          <StepIndicator step={step} />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {step === 1 && (
            <Step1Customer
              form={form}
              setForm={setForm}
              selectedCustomer={selectedCustomer}
              setSelectedCustomer={setSelectedCustomer}
            />
          )}
          {step === 2 && <Step2Items form={form} setForm={setForm} />}
          {step === 3 && (
            <Step3Details form={form} setForm={setForm} tailors={tailors} />
          )}
          {step === 4 && (
            <Step4Confirm
              form={form}
              selectedCustomer={selectedCustomer}
              tailors={tailors}
            />
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-6 mb-2 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700 shrink-0">
            {error}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t px-6 py-4 shrink-0">
          {step > 1 ? (
            <button
              onClick={back}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              ย้อนกลับ
            </button>
          ) : (
            <button
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100"
            >
              ยกเลิก
            </button>
          )}

          {step < 4 ? (
            <button
              onClick={advance}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              ถัดไป →
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="rounded-xl bg-green-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "กำลังบันทึก..." : "✅ บันทึก"}
            </button>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg z-[60]">
          บันทึกออเดอร์สั่งตัดเรียบร้อยแล้ว
        </div>
      )}
    </div>
  );
}
