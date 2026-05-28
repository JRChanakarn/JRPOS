"use client";

import { useState, useEffect } from "react";
import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

const PROMPTPAY_ID = process.env.NEXT_PUBLIC_PROMPTPAY_ID ?? "";

interface Props {
  total: number;
  onConfirm: (method: "cash" | "transfer") => void;
  onClose: () => void;
}

function PromptPayQR({ amount }: { amount: number }) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    if (!PROMPTPAY_ID) return;
    setDataUrl("");
    let cancelled = false;
    const payload = generatePayload(PROMPTPAY_ID, { amount });
    QRCode.toDataURL(payload, { width: 220, margin: 2 })
      .then((url) => { if (!cancelled) setDataUrl(url); })
      .catch(console.error);
    return () => { cancelled = true; };
  }, [amount]);

  if (!PROMPTPAY_ID) {
    return (
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center text-sm text-amber-700">
        ยังไม่ได้ตั้งค่า NEXT_PUBLIC_PROMPTPAY_ID
      </div>
    );
  }

  if (!dataUrl) {
    return <div className="flex h-56 items-center justify-center text-sm text-gray-400">กำลังสร้าง QR...</div>;
  }

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <img src={dataUrl} alt="PromptPay QR" className="w-52 h-52 rounded-xl border-4 border-white shadow-md" />
      <div className="text-center">
        <p className="text-xs text-gray-500">สแกนจ่าย PromptPay</p>
        <p className="text-2xl font-bold text-blue-700">฿{amount.toLocaleString()}</p>
      </div>
    </div>
  );
}

export default function PaymentModal({ total, onConfirm, onClose }: Props) {
  const [method, setMethod] = useState<"cash" | "transfer" | null>(null);
  const [received, setReceived] = useState("");

  const receivedNum = Number(received);
  const change = receivedNum - total;
  const canConfirmCash = received !== "" && change >= 0;

  const quickAmounts = [
    500,
    1000,
    total,
    Math.ceil(total / 100) * 100,
  ].filter((v, i, arr) => arr.indexOf(v) === i && v >= total);

  const handleConfirm = () => {
    if (!method) return;
    onConfirm(method);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">ชำระเงิน</h3>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">฿{total.toLocaleString()}</p>
        </div>

        <div className="px-6 py-4 space-y-4">
          {/* Method picker */}
          {!method && (
            <div className="space-y-3">
              <button
                onClick={() => setMethod("cash")}
                className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 p-4 transition hover:border-green-500 hover:bg-green-50"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 text-green-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900">เงินสด</p>
                  <p className="text-sm text-gray-500">คำนวณเงินทอน</p>
                </div>
              </button>

              <button
                onClick={() => setMethod("transfer")}
                className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 p-4 transition hover:border-blue-500 hover:bg-blue-50"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 text-blue-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900">โอนเงิน</p>
                  <p className="text-sm text-gray-500">PromptPay / พร้อมเพย์</p>
                </div>
              </button>
            </div>
          )}

          {/* Cash panel */}
          {method === "cash" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">รับเงินสดมา</span>
                <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">เปลี่ยนวิธีชำระ</button>
              </div>

              <input
                type="number"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
                placeholder="0"
                autoFocus
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-right text-2xl font-bold focus:border-green-400 focus:outline-none"
              />

              {/* Quick amounts */}
              <div className="grid grid-cols-4 gap-1.5">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setReceived(String(amt))}
                    className="rounded-lg border border-gray-200 bg-gray-50 py-1.5 text-xs font-medium text-gray-700 hover:bg-green-50 hover:border-green-300"
                  >
                    ฿{amt.toLocaleString()}
                  </button>
                ))}
              </div>

              {/* Change display */}
              {received !== "" && (
                <div className={`rounded-xl p-3 text-center ${change >= 0 ? "bg-green-50 border-2 border-green-300" : "bg-red-50 border-2 border-red-300"}`}>
                  {change >= 0 ? (
                    <>
                      <p className="text-xs text-green-600">เงินทอน</p>
                      <p className="text-3xl font-bold text-green-700">฿{change.toLocaleString()}</p>
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-red-600">รับเงินไม่พอ ขาดอีก ฿{Math.abs(change).toLocaleString()}</p>
                  )}
                </div>
              )}

              <button
                onClick={handleConfirm}
                disabled={!canConfirmCash}
                className="w-full rounded-xl bg-green-600 py-3.5 font-semibold text-white transition hover:bg-green-700 disabled:opacity-40"
              >
                ✅ ยืนยันรับเงินสด
              </button>
            </div>
          )}

          {/* Transfer panel */}
          {method === "transfer" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">โอน PromptPay</span>
                <button onClick={() => setMethod(null)} className="text-xs text-gray-400 hover:text-gray-600">เปลี่ยนวิธีชำระ</button>
              </div>

              <div className="rounded-xl border-2 border-blue-100 bg-blue-50">
                <PromptPayQR amount={total} />
              </div>

              <p className="text-center text-xs text-gray-500">ตรวจสอบสลิปก่อนกด "ยืนยัน"</p>

              <button
                onClick={handleConfirm}
                disabled={!PROMPTPAY_ID}
                className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                ✅ ยืนยันรับโอนแล้ว
              </button>
            </div>
          )}
        </div>

        <div className="border-t px-6 pb-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
}
