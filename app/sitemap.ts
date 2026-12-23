import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/securityHeaders";

/** /sitemap.xml — หน้าสาธารณะหลัก (หน้าสินค้ารายตัวมาจากลิงก์ในหน้า /products) */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/products", "/installments", "/sell", "/trade-in", "/services", "/reviews", "/contact", "/privacy"];
  return pages.map((p) => ({ url: `${SITE_ORIGIN}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
}
