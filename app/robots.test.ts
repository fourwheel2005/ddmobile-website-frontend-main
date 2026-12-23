import { describe, it, expect } from "vitest";
import robots from "./robots";

const disallow = () => [(robots().rules as { disallow: string[] }).disallow].flat();

describe("/robots.txt", () => {
  it("ไม่บล็อกหน้าที่ส่งเป็นลิงก์ในแชท (ไม่งั้นภาพตัวอย่างใน Messenger/Facebook อาจไม่ขึ้น)", () => {
    for (const p of ["/payment-notice", "/r/abc", "/d/abc", "/review/abc", "/p/iphone", "/products", "/"]) {
      expect(disallow().some((d) => p.startsWith(d)), p).toBe(false);
    }
  });
  it("ยังกันหน้าหลังบ้านและหน้าบัญชีลูกค้า", () => {
    for (const p of ["/admin", "/employee", "/profile", "/orders", "/cart"]) expect(disallow()).toContain(p);
  });
});
