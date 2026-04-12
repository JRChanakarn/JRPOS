import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JRPOS - ระบบขายหน้าร้าน",
  description: "ระบบ POS สำหรับร้านขายเสื้อผ้าพื้นเมืองและแฟชั่น",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body className="bg-gray-100 antialiased">{children}</body>
    </html>
  );
}
