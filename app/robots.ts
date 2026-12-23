import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/securityHeaders";

/**
 * /robots.txt — ไม่ให้ bot ไล่หน้าหลังบ้าน/หน้าบัญชีลูกค้า
 *
 * ⚠️ ห้ามใส่หน้าที่ส่งเป็นลิงก์ในแชท (/payment-notice, /r/, /d/, /review/):
 * bot ที่ทำตัวอย่างลิงก์ (Facebook/Messenger/LINE) อาจทำตาม robots.txt → ภาพ/หัวข้อตัวอย่างไม่ขึ้น
 * และ Google จะอ่าน noindex ในหน้าไม่ได้ · หน้าเหล่านี้กันการค้นหาด้วย noindex ใน metadata อยู่แล้ว (/d/ แค่ redirect)
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/employee", "/profile", "/orders", "/cart", "/checkout", "/login", "/forgot-password", "/reset-password"],
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
