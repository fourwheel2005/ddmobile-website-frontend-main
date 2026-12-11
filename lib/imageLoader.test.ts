import { describe, expect, it } from "vitest";
import { stockImageAt, stockImageLoader } from "./imageLoader";

const STOCK = "https://ddmobilewebsite.fourwheel.in.th/api/v1/stock-image/b9b28bc8-d268-44c2-8821-780c6dce462a";

describe("รูปจาก Stock ขอขนาดที่ BFF ย่อไว้แล้ว", () => {
  it("ปัดขึ้นเป็นความกว้างที่ BFF รองรับ (200/400/800/1200)", () => {
    expect(stockImageAt(STOCK, 64)).toBe(`${STOCK}?w=200`);
    expect(stockImageAt(STOCK, 200)).toBe(`${STOCK}?w=200`);
    expect(stockImageAt(STOCK, 384)).toBe(`${STOCK}?w=400`);
    expect(stockImageAt(STOCK, 1080)).toBe(`${STOCK}?w=1200`);
  });

  it("ใหญ่เกินกว่าที่รองรับ → ใช้ 1200 (BFF ไม่รับค่าอื่น)", () => {
    expect(stockImageAt(STOCK, 1920)).toBe(`${STOCK}?w=1200`);
  });

  it("แทนที่ ?w เดิม (รูปปกมี ?w=800 ติดมา) ไม่ต่อซ้อน", () => {
    expect(stockImageAt(`${STOCK}?w=800`, 200)).toBe(`${STOCK}?w=200`);
  });

  it("แกลเลอรี (ลิงก์ต้นฉบับไม่มี ?w) ก็ได้รูปย่อ — หน้า detail ไม่ต้องโหลดต้นฉบับหลายร้อย KB", () => {
    expect(stockImageLoader({ src: STOCK, width: 828 })).toBe(`${STOCK}?w=1200`);
    expect(stockImageLoader({ src: STOCK, width: 640 })).toBe(`${STOCK}?w=800`);
  });

  it("รูปที่ไม่ใช่ของ Stock คืนเดิม", () => {
    expect(stockImageAt("/images/logo.png", 200)).toBe("/images/logo.png");
    expect(stockImageAt("https://cdn.example.com/a.jpg", 200)).toBe("https://cdn.example.com/a.jpg");
  });
});
