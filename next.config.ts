import type { NextConfig } from "next";
import { securityHeaders } from "./lib/securityHeaders";

const nextConfig: NextConfig = {
  // Keep Next's floating badge off the mobile Home link in development.
  devIndicators: false,
  // ไม่ส่ง X-Powered-By: Next.js (รายงาน pentest 2026-12-23 ข้อ 3)
  poweredByHeader: false,
  images: {
    // รูปสินค้า = รูปถ่ายมือถือ ไม่จำเป็นต้อง generate เกิน 1920px (ลดภาระ optimizer/กัน upscale เว่อร์)
    // เพิ่ม 400 ให้จอเล็ก/การ์ดสินค้าขอ thumbnail 400px ได้ (ตรงกับที่ BFF pre-warm ไว้ ผ่าน stockImageLoader)
    deviceSizes: [400, 640, 750, 828, 1080, 1200, 1920],
    // รูปสินค้ามาจาก backend proxy (/api/v1/stock-image/*) — จำกัดเฉพาะ host จริง (กัน image optimizer เป็น open proxy)
    remotePatterns: [
      { protocol: "https", hostname: "ddmobilewebsite.fourwheel.in.th" },
      { protocol: "http", hostname: "localhost" },   // dev backend
    ],
  },
  async headers() {
    return [
      {
        // security headers ทุกหน้า — รายละเอียด/เหตุผลอยู่ใน lib/securityHeaders.ts
        source: "/:path*",
        headers: securityHeaders({
          dev: process.env.NODE_ENV !== "production",
          apiUrl: process.env.NEXT_PUBLIC_API_URL,
          stockApiUrl: process.env.NEXT_PUBLIC_STOCK_API_URL,
        }),
      },
      {
        // เฟรม iPhone Duo หน้าแรก (90 ไฟล์) — Vercel ตั้งค่าเริ่มต้นไฟล์ใน public/ เป็น max-age=0, must-revalidate
        // ลูกค้าที่กลับมาเข้าเว็บจึงต้องถามเซิร์ฟเวอร์ซ้ำทีละไฟล์ทั้ง 90 ไฟล์ (วัดจริง ~1.9 วิ แม้มีไฟล์ในเครื่องแล้ว)
        // ⚠️ immutable = เบราว์เซอร์ไม่ถามอีกเลย 1 ปี → ถ้าเรนเดอร์เฟรมใหม่ ต้องย้ายไปโฟลเดอร์ชื่อใหม่ (เช่น hero-duo-v2)
        source: "/images/hero-duo/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
