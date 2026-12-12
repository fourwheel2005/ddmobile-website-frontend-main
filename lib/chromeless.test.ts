import { describe, it, expect } from "vitest";
import { isChromelessPath } from "./chromeless";

describe("isChromelessPath — หน้าเดี่ยวไม่มีเมนูเว็บ", () => {
  it("หน้า Landing ยิงแอด + หน้าประกาศค่างวด", () => {
    expect(isChromelessPath("/p/iphone16-nov")).toBe(true);
    expect(isChromelessPath("/payment-notice")).toBe(true);
  });
  it("หน้าอื่นยังมีเมนูตามเดิม", () => {
    for (const p of ["/", "/products", "/installments", "/payment-notice/x", "/p", null, undefined]) {
      expect(isChromelessPath(p)).toBe(false);
    }
  });
});
