import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/securityHeaders";

/** /robots.txt — ให้ค้นหาเฉพาะหน้าสาธารณะ ไม่ให้ bot ไล่หน้าหลังบ้าน/หน้าบัญชีลูกค้า */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/employee", "/profile", "/orders", "/cart", "/checkout", "/login", "/forgot-password", "/reset-password", "/payment-notice", "/r/", "/d/", "/review/"],
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
