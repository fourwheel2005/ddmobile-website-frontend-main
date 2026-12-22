import { isLandingPath } from "@/lib/campaign";
import { PAYMENT_NOTICE_PATH } from "@/lib/paymentNotice";

/**
 * หน้าเดี่ยวที่ "ไม่มีเมนูเว็บ" (Navbar / Footer / ปุ่มลอย / ป๊อปอัพถามบริการ) — มีหัว/ท้ายของตัวเอง
 * หน้า Landing ยิงแอด (/p/…) + หน้าประกาศการชำระค่างวด
 */
export const isChromelessPath = (pathname: string | null | undefined) =>
  isLandingPath(pathname) || pathname === PAYMENT_NOTICE_PATH || pathname === "/links" || pathname === "/meta";
