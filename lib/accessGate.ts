/**
 * กำแพงสมาชิก — ใครเข้าหน้าไหนได้ (pure function: ใช้ใน proxy.ts และทดสอบตรง ๆ ได้)
 *
 * กติกา (ตกลงกับร้าน):
 *  - เปิดสาธารณะ: หน้าแรก + หน้าแนะนำบริการ (ฟอร์มในหน้ายังต้องล็อกอิน) + ล็อกอิน/ลืมรหัสผ่าน/นโยบาย/ติดต่อ
 *    + ลิงก์ระบบ /r (ดูรูปเครื่องจากแชท LINE) และ /d (QR ติดเครื่องหน้าร้าน → พาไปหน้าเครื่อง)
 *    + หน้ารีวิวร้าน /reviews และลิงก์ขอรีวิว /review/{token} (ลูกค้าที่ซื้อนอกเว็บไม่มีบัญชี)
 *    + หน้า Landing ยิงแอด /p/{slug} (คนจากโฆษณายังไม่มีบัญชี — ต้องเห็นคลิป/รีวิว/ปุ่มทักไลน์ได้ทันที)
 *    + หน้าประกาศการชำระค่างวด /payment-notice (แอดมินส่งลิงก์ให้ลูกค้าผ่อนทางแชท — ลูกค้าส่วนใหญ่ไม่มีบัญชีเว็บ)
 *    + หน้าสินค้า /products และ /products/{id} (สวิตช์ PRODUCT_PAGES_PUBLIC ด้านล่าง)
 *  - หน้าอื่นทั้งหมด = สมาชิกเท่านั้น (allowlist: หน้าที่เพิ่มใหม่ถูกล็อกโดยอัตโนมัติ ไม่หลุดเพราะลืมตั้ง)
 *  - สมาชิกที่ข้อมูลยังไม่ครบ (ชื่อ/เบอร์/ที่อยู่) → พาไปเติมที่หน้าโปรไฟล์ก่อน แล้วกลับหน้าเดิม
 *
 * ⚠️ นี่คือด่าน UX (กันคนทั่วไป) ตัดสินจาก cookie dd_session ที่หน้าเว็บตั้งเอง — ข้อมูลที่ต้องปลอดภัยจริง
 *    (คำสั่งซื้อ/โปรไฟล์/คำขอบริการ) backend ตรวจ JWT ทุกครั้งอยู่แล้ว
 */
export const SESSION_COOKIE = "dd_session";
/** c = สมาชิกข้อมูลครบ (หรือพนักงาน) · i = ล็อกอินแล้วแต่ข้อมูลไม่ครบ */
export type SessionState = "c" | "i";

// ลืมรหัสผ่าน/ตั้งรหัสใหม่ต้องเปิดสาธารณะ — คนที่ใช้หน้านี้คือคนที่เข้าสู่ระบบไม่ได้
export const PUBLIC_PATHS = new Set(["/", "/login", "/forgot-password", "/reset-password", "/privacy", "/contact", "/sell", "/trade-in", "/services", "/installments", "/reviews", "/payment-notice", "/links", "/meta"]);
export const PUBLIC_PREFIXES = ["/r/", "/d/", "/review/", "/p/"];
export const COMPLETE_PROFILE_PATH = "/profile";

export type GateDecision = { type: "allow" } | { type: "redirect"; location: string };

/**
 * หน้าสินค้าเปิดให้คนที่ไม่ล็อกอินดูได้ (ตกลงกับร้าน 2026-12-05): รายการสินค้า /products + หน้าสินค้า /products/{id}
 * เห็นครบเหมือนสมาชิก — ราคา ตัวเลือกสี/ความจุ สต็อก แผนผ่อน รีวิว ปุ่มซื้อทาง LINE
 * ส่วนที่ยังต้องล็อกอินตามเดิม: ฟอร์มขอผ่อน (ขึ้นปุ่มสมัคร/เข้าสู่ระบบ แล้วพากลับหน้าเดิม) · ตะกร้า/ชำระเงิน · เปรียบเทียบ
 *
 * ↩️ กลับไปเป็น "สมาชิกเท่านั้น": เปลี่ยนเป็น false (หรือคอมเมนต์บรรทัด `true` แล้วเปิด `false`) แล้ว deploy
 */
export const PRODUCT_PAGES_PUBLIC = true;
// export const PRODUCT_PAGES_PUBLIC = false;   // ← หน้าสินค้าเฉพาะสมาชิก (แบบเดิมก่อน 2026-12-05)

/** /products หรือ /products/... (ไม่รวม /productsx) */
export const isProductPath = (pathname: string) => pathname === "/products" || pathname.startsWith("/products/");

export const isPublicPath = (pathname: string, productPagesPublic: boolean = PRODUCT_PAGES_PUBLIC) =>
  PUBLIC_PATHS.has(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))
  || (productPagesPublic && isProductPath(pathname));

/**
 * สวิตช์ฉุกเฉิน: NEXT_PUBLIC_MEMBERS_WALL=off → ปิดกำแพง (ดูสินค้าได้อิสระเหมือนก่อนมีกำแพง)
 * การทำรายการ (ชำระเงิน/ส่งคำขอบริการ) ยังต้องเป็นสมาชิกตามเดิม เพราะ backend บังคับเอง
 * ดูขั้นตอน rollback เต็มที่ docs/rollback/members-wall.md
 */
export const membersWallEnabled = (flag: string | undefined) => flag !== "off";

export function gate(pathname: string, search: string, session: string | undefined, wallEnabled = true): GateDecision {
  if (!wallEnabled || isPublicPath(pathname)) return { type: "allow" };
  const back = encodeURIComponent(pathname + (search || ""));
  if (session !== "c" && session !== "i") return { type: "redirect", location: `/login?redirect=${back}` };
  if (session === "i" && pathname !== COMPLETE_PROFILE_PATH) {
    return { type: "redirect", location: `${COMPLETE_PROFILE_PATH}?complete=1&redirect=${back}` };
  }
  return { type: "allow" };
}

/** ปลายทางหลังล็อกอิน/เติมข้อมูล: เฉพาะ path ภายในเว็บ (กัน open-redirect ไป "//evil.com" หรือ "/\evil") */
export function safeRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!/^\/(?!\/|\\)/.test(raw)) return null;
  return raw;
}

/** หน้าล็อกอินที่พากลับหน้าเดิมหลังล็อกอินสำเร็จ (เช่น ลิงก์จากการ์ด LINE /admin?menu=installments) */
export function loginPathFor(pathname: string, search = ""): string {
  return `/login?redirect=${encodeURIComponent(pathname + search)}`;
}

/** ปลายทางเป็นหน้าทีมงาน (หลังบ้าน/พนักงาน) — หน้าล็อกอินไม่ชวนสมัครสมาชิก */
export const isStaffPath = (path: string | null | undefined) => !!path && /^\/(admin|employee)(?=$|[/?#])/.test(path);
