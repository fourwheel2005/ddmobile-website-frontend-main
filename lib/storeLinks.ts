import { FACEBOOK_URL, INSTAGRAM_URL, LINE_URL, TEL, TEL_HREF, TIKTOK_URL } from "./contact";

export const storeLinks = [
  { id: "shop", name: "เลือกดูสินค้า", href: "/products" },
  { id: "line", name: "แชทกับร้านทาง LINE", href: LINE_URL },
  { id: "plan", name: "ขั้นตอนการผ่อน", href: "/installments" },
  { id: "reviews", name: "รีวิวจากลูกค้า", href: "/reviews" },
  { id: "facebook", name: "Facebook", href: FACEBOOK_URL },
  { id: "tiktok", name: "TikTok", href: TIKTOK_URL },
  { id: "instagram", name: "Instagram", href: INSTAGRAM_URL },
  { id: "phone", name: "โทร " + TEL, href: TEL_HREF },
  { id: "web", name: "เว็บไซต์ DD Mobile", href: "/" },
] as const;

export function storeLinkUrl(origin: string, href = "/links") {
  return new URL(href, origin).href;
}

export type StoreLink = { id: typeof storeLinks[number]["id"]; name: string; href: string };

export const linkIcons: Record<StoreLink["id"], string> = {
  web: "เว็บไซต์", shop: "แบนเนอร์มือถือ", line: "LINE", plan: "เอกสาร",
  reviews: "ดาว", facebook: "Facebook", tiktok: "TikTok", instagram: "Instagram", phone: "โทรศัพท์",
};

export function validStoreLink(href: string) {
  if (!href || href.length > 420 || /[\s\\]/.test(href)) return false;
  if (/^tel:\+?\d{6,15}$/.test(href)) return true;
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  if (!/^https:\/\/[^/]/.test(href)) return false;
  try {
    const url = new URL(href);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function publishedLinks(data: unknown): readonly StoreLink[] {
  if (!Array.isArray(data) || !data.every(item => item && Object.hasOwn(linkIcons, item.id)
    && typeof item.name === "string" && typeof item.href === "string" && validStoreLink(item.href))) {
    throw new Error("ข้อมูลลิงก์ร้านไม่ถูกต้อง");
  }
  return data.length ? data : storeLinks;
}
