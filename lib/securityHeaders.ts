/**
 * Security headers ของหน้าเว็บทุกหน้า (ใช้ใน next.config.ts → headers())
 * ที่มา: รายงาน pentest 2026-12-23 — ข้อ 1 (CORS *), ข้อ 2 (security headers หาย), ข้อ 3 (X-Powered-By)
 *
 * ⚠️ ไฟล์นี้ถูก import จาก next.config.ts → ห้ามใช้ alias "@/" และห้าม import โค้ดฝั่งเว็บ
 *
 * CSP — แหล่งที่เว็บโหลดจริง (ตรวจจากโค้ด 2026-12-23):
 * - API หลัก (NEXT_PUBLIC_API_URL): ข้อมูล + รูปสินค้า/รีวิว/คลิป (img/media/connect)
 * - ระบบ Stock (NEXT_PUBLIC_STOCK_API_URL): หน้าแอดมิน
 * - blob: รูปตัวอย่างก่อนอัปโหลด (img) · คลิปที่ย่อแล้ว (media) · mediabunny สร้าง Worker จาก blob: (worker)
 * - ไม่มี script/iframe ภายนอก ไม่มี analytics · ฟอนต์ next/font เสิร์ฟจากโดเมนเราเอง
 * - LINE / Facebook / แผนที่ เป็น "ลิงก์" (navigation) ไม่อยู่ใต้ CSP
 *
 * script-src ต้องมี 'unsafe-inline': Next.js App Router ฝัง inline script ทุกหน้า
 *   ทางเลี่ยงคือ nonce ซึ่งบังคับให้ทุกหน้าเป็น dynamic (เสียแคช/ความเร็วที่ทำไว้) — เลือกไม่ทำ
 *   แต่ยังบล็อกสคริปต์จากโดเมนอื่น · ห้าม plugin · ห้ามฝังเว็บเราในเว็บอื่น · จำกัดปลายทางที่ส่งข้อมูลออกได้
 * ไม่ใส่ 'unsafe-eval' ใน production (มีเฉพาะตอน dev เพราะ React dev ต้องใช้)
 */

export interface SecurityHeaderOptions {
  dev: boolean;
  /** NEXT_PUBLIC_API_URL (เต็ม เช่น https://host/api/v1) */
  apiUrl?: string;
  /** NEXT_PUBLIC_STOCK_API_URL */
  stockApiUrl?: string;
}

export const SITE_ORIGIN = "https://www.ddmobileshop.com";
const DEFAULT_API = "https://ddmobilewebsite.fourwheel.in.th/api/v1";
const DEFAULT_STOCK_API = "https://stockddmobile.fourwheel.in.th/api/v1";

const originOf = (url: string | undefined, fallback: string) => {
  try {
    return new URL(url || fallback).origin;
  } catch {
    return new URL(fallback).origin;
  }
};

export function contentSecurityPolicy({ dev, apiUrl, stockApiUrl }: SecurityHeaderOptions): string {
  const api = originOf(apiUrl, DEFAULT_API);
  const stock = originOf(stockApiUrl, DEFAULT_STOCK_API);
  const backends = [...new Set([api, stock])];
  const devHosts = dev ? ["http://localhost:*", "ws://localhost:*"] : [];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...backends, ...(dev ? ["http://localhost:*"] : [])],
    "media-src": ["'self'", "blob:", ...backends, ...(dev ? ["http://localhost:*"] : [])],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...backends, ...devHosts],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(opts: SecurityHeaderOptions): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(opts) },
    // 2 ปี + subdomain ของ www (ไม่ใส่ preload: การลงทะเบียน preload list ย้อนกลับยากและกระทบทุก subdomain ของ ddmobileshop.com)
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // เว็บไม่ใช้กล้อง/ไมค์/ตำแหน่ง/ชำระเงินผ่านเบราว์เซอร์ · ช่องเลือกรูป (input file + กล้องมือถือ) ไม่ถูกบล็อกโดย policy นี้
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    // Vercel ใส่ Access-Control-Allow-Origin: * ให้หน้าที่แคชไว้ — หน้าเว็บไม่มีใครต้องอ่านข้ามโดเมน จึงจำกัดเป็นโดเมนเราเอง
    { key: "Access-Control-Allow-Origin", value: SITE_ORIGIN },
    { key: "X-DNS-Prefetch-Control", value: "on" },
  ];
}
