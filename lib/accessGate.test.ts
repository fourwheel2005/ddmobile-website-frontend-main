import { describe, it, expect } from "vitest";
import { PRODUCT_PAGES_PUBLIC, gate, isProductPath, isPublicPath, isStaffPath, loginPathFor, membersWallEnabled, safeRedirect } from "./accessGate";

describe("gate — กำแพงสมาชิก", () => {
  it("หน้าสาธารณะ: หน้าแรก + แนะนำบริการ + ล็อกอิน/นโยบาย/ติดต่อ เข้าได้โดยไม่ล็อกอิน", () => {
    for (const p of ["/", "/login", "/forgot-password", "/reset-password", "/privacy", "/contact", "/sell", "/trade-in", "/services", "/installments"]) {
      expect(gate(p, "", undefined)).toEqual({ type: "allow" });
    }
  });
  it("ลิงก์ระบบ /r (รูปเครื่องจากแชท LINE) และ /d (QR หน้าร้าน) ต้องไม่ถูกกั้น", () => {
    expect(gate("/r/AbCdEfGhIjKlMnOpQrStUv", "", undefined)).toEqual({ type: "allow" });
    expect(gate("/d/ABC123", "", undefined)).toEqual({ type: "allow" });
  });
  it("หน้ารีวิวร้าน + ลิงก์ขอรีวิว (ลูกค้าที่ซื้อนอกเว็บไม่มีบัญชี) ต้องไม่ถูกกั้น", () => {
    expect(gate("/reviews", "", undefined)).toEqual({ type: "allow" });
    expect(gate("/review/Ab3dEf6hJk7m", "", undefined)).toEqual({ type: "allow" });
    expect(gate("/p/iphone16-nov", "?fbclid=x", undefined)).toEqual({ type: "allow" });   // หน้า Landing จากแอด
    expect(gate("/compare", "", undefined).type).toBe("redirect");                          // /p ไม่ได้เปิดหน้าอื่นตาม
    expect(isPublicPath("/review")).toBe(false);
  });
  it("หน้าประกาศการชำระค่างวด (ลิงก์ที่แอดมินส่งให้ลูกค้าผ่อน) เปิดได้โดยไม่ล็อกอิน — เฉพาะ path นี้", () => {
    expect(gate("/payment-notice", "", undefined)).toEqual({ type: "allow" });
    expect(gate("/payment-notice", "?fbclid=x", undefined)).toEqual({ type: "allow" });
    expect(isPublicPath("/payment-notice/x")).toBe(false);
    expect(isPublicPath("/payment")).toBe(false);
  });
  it("ไม่ล็อกอิน → /login พร้อมหน้าเดิม (รวม query)", () => {
    expect(gate("/orders/9", "?tab=slip&x=%2Fa", undefined)).toEqual({
      type: "redirect", location: "/login?redirect=%2Forders%2F9%3Ftab%3Dslip%26x%3D%252Fa",
    });
  });
  it("allowlist: หน้าที่ไม่ได้ประกาศว่าสาธารณะ (รวมหน้าใหม่ในอนาคต) ถูกล็อกเสมอ", () => {
    for (const p of ["/compare", "/cart", "/checkout", "/orders", "/orders/9", "/profile", "/admin", "/employee", "/some-new-page", "/productsx"]) {
      expect(gate(p, "", undefined).type).toBe("redirect");
    }
    expect(isPublicPath("/sell/extra")).toBe(false);   // ตรงตัวเท่านั้น ไม่ใช่ prefix
    expect(isPublicPath("/rx")).toBe(false);
  });
  it("ล็อกอินแล้วแต่ข้อมูลไม่ครบ → /profile?complete=1 · หน้าโปรไฟล์เองเข้าได้ (ไม่วน)", () => {
    expect(gate("/cart", "", "i")).toEqual({ type: "redirect", location: "/profile?complete=1&redirect=%2Fcart" });
    expect(gate("/profile", "?complete=1&redirect=%2Fcart", "i")).toEqual({ type: "allow" });
  });
  it("สมาชิกข้อมูลครบ → เข้าได้ทุกหน้า · cookie ค่ามั่ว = ไม่ล็อกอิน", () => {
    expect(gate("/checkout", "", "c")).toEqual({ type: "allow" });
    expect(gate("/checkout", "", "admin").type).toBe("redirect");
  });
});

describe("สวิตช์ฉุกเฉิน NEXT_PUBLIC_MEMBERS_WALL", () => {
  it("off → เปิดทุกหน้าเหมือนก่อนมีกำแพง · ค่าอื่น/ไม่ตั้ง → กำแพงทำงาน", () => {
    expect(membersWallEnabled("off")).toBe(false);
    expect(membersWallEnabled(undefined)).toBe(true);
    expect(membersWallEnabled("on")).toBe(true);
    expect(gate("/cart", "", undefined, false)).toEqual({ type: "allow" });
    expect(gate("/checkout", "", "i", false)).toEqual({ type: "allow" });
    expect(gate("/cart", "", undefined, true).type).toBe("redirect");
  });
});

describe("หน้าสินค้าเปิดสาธารณะ (PRODUCT_PAGES_PUBLIC)", () => {
  it("เปิดอยู่: รายการ + หน้าสินค้าทุกแบบ (มือ 1/มือ 2 + ?variant=/returnTo) ไม่ต้องล็อกอิน · ข้อมูลไม่ครบก็ดูได้", () => {
    expect(PRODUCT_PAGES_PUBLIC).toBe(true);
    for (const [p, q] of [["/products", ""], ["/products", "?cond=SECOND_HAND&q=iphone"], ["/products/abc", "?variant=v1&returnTo=%2Fproducts"],
      ["/products/SN%2F123", ""], ["/products/x/y", ""]]) {
      expect(gate(p, q, undefined), p + q).toEqual({ type: "allow" });
      expect(gate(p, q, "i"), p + q).toEqual({ type: "allow" });
    }
  });
  it("ไม่เปิดหน้าอื่นตาม: ตะกร้า/ชำระเงิน/เปรียบเทียบ/คำสั่งซื้อ ยังต้องล็อกอิน · /productsx ไม่ใช่หน้าสินค้า", () => {
    for (const p of ["/cart", "/checkout", "/compare", "/orders", "/productsx", "/product"]) expect(gate(p, "", undefined).type, p).toBe("redirect");
    expect(isProductPath("/products")).toBe(true);
    expect(isProductPath("/products/1")).toBe(true);
    expect(isProductPath("/productsx")).toBe(false);
  });
  it("สวิตช์ปิด (false) → กลับเป็นสมาชิกเท่านั้นแบบเดิม", () => {
    expect(isPublicPath("/products", false)).toBe(false);
    expect(isPublicPath("/products/abc", false)).toBe(false);
    expect(isPublicPath("/", false)).toBe(true);
  });
});

describe("safeRedirect", () => {
  it("รับเฉพาะ path ในเว็บ — กัน open redirect", () => {
    expect(safeRedirect("/products/abc?x=1")).toBe("/products/abc?x=1");
    expect(safeRedirect("//evil.com")).toBeNull();
    expect(safeRedirect("/\\evil.com")).toBeNull();
    expect(safeRedirect("https://evil.com")).toBeNull();
    expect(safeRedirect(null)).toBeNull();
  });
});

describe("loginPathFor / isStaffPath — ลิงก์หลังบ้านจากการ์ด LINE", () => {
  it("ล็อกอินแล้วกลับเมนูเดิม (รวม query)", () => {
    expect(loginPathFor("/admin", "?menu=installments&openExternalBrowser=1"))
      .toBe("/login?redirect=%2Fadmin%3Fmenu%3Dinstallments%26openExternalBrowser%3D1");
    expect(safeRedirect(decodeURIComponent(loginPathFor("/admin", "?menu=trade-in").split("redirect=")[1]))).toBe("/admin?menu=trade-in");
  });
  it("หน้าทีมงาน = /admin, /employee เท่านั้น", () => {
    for (const p of ["/admin", "/admin?menu=installments", "/employee", "/admin/x"]) expect(isStaffPath(p), p).toBe(true);
    for (const p of [null, "", "/", "/administrator", "/products/admin", "/checkout"]) expect(isStaffPath(p), String(p)).toBe(false);
  });
});
