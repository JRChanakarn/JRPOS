"use client";

interface Props {
  total: number;
  onConfirm: (method: "cash" | "transfer") => void;
  onClose: () => void;
}

export default function PaymentModal({ total, onConfirm, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-2 text-lg font-semibold text-gray-900">ชำระเงิน</h3>
        <p className="mb-6 text-2xl font-bold text-gray-900">
          ฿{total.toLocaleString()}
        </p>

        <div className="space-y-3">
          <button
            onClick={() => onConfirm("cash")}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 p-4 transition hover:border-green-500 hover:bg-green-50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 text-green-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">เงินสด</p>
              <p className="text-sm text-gray-500">ชำระด้วยเงินสด</p>
            </div>
          </button>

          <button
            onClick={() => onConfirm("transfer")}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 p-4 transition hover:border-blue-500 hover:bg-blue-50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 text-blue-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
              </svg>
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">โอนเงิน</p>
              <p className="text-sm text-gray-500">โอนผ่านบัญชีธนาคาร / พร้อมเพย์</p>
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700"
        >
          ยกเลิก
        </button>
      </div>
    </div>
  );
}
