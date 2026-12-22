/**
 * ลิงก์ตรงเข้าเมนูหลังบ้าน (/admin?menu=…) — ปุ่ม "เปิดในหลังบ้าน" บนการ์ด LINE ของแอดมินใช้ลิงก์นี้
 * slug ต้องตรงกับ backend `LineAdminChannel.adminUrl(...)`
 */
export const ADMIN_MENU_SLUGS: Record<string, string> = {
  "meta-ads": "ลิงก์โฆษณา Meta",
  links: "รวมลิงก์ร้าน",
  orders: "คำสั่งซื้อ (เว็บ)",
  installments: "คำขอผ่อนสินค้า",
  "trade-in": "คำขอขาย/บอลลูน",
  reviews: "รีวิวลูกค้า",
  "social-reviews": "รีวิว Facebook + รูป",
  "store-gallery": "หน้าร้าน & ทีมงาน",
  "product-clips": "คลิปสินค้า",
  "landing-pages": "หน้า Landing ยิงแอด",
};

/** ชื่อเมนูจาก query string (?menu=installments) · ไม่รู้จัก/ไม่มี = null (อยู่หน้าเดิม) */
export function menuFromSearch(search: string): string | null {
  const slug = new URLSearchParams(search).get("menu");
  return slug && Object.prototype.hasOwnProperty.call(ADMIN_MENU_SLUGS, slug) ? ADMIN_MENU_SLUGS[slug] : null;
}
