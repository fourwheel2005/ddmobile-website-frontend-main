import { statSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  AGREEMENT_TEXT, ID_CARD_MAX_BYTES, PAYMENT_ACCOUNT, PAYMENT_NOTICE_OG_IMAGE, PAYMENT_NOTICE_PATH, accountDigits, canShareFile, cleanContractName, idCardFileError,
  paymentAckLineUrl, paymentAckMessage, paymentNoticeShareMessage, paymentNoticeUrl,
} from "./paymentNotice";
import { EXCHANGE_LINE_ID, LINE_ID, PAYMENT_LINE_ID } from "./contact";

const decodeLineMessage = (url: string) => decodeURIComponent(url.split("/?")[1]);

describe("บัญชีรับชำระค่างวด", () => {
  it("ตรงกับประกาศของร้าน (กสิกรไทย 236-8-29626-3 บจก.บัดดี้ดี ดิเทล)", () => {
    expect(PAYMENT_ACCOUNT.number).toBe("236-8-29626-3");
    expect(PAYMENT_ACCOUNT.name).toBe("บจก.บัดดี้ดี ดิเทล");
    expect(PAYMENT_ACCOUNT.bank).toContain("กสิกรไทย");
  });
  it("ปุ่มคัดลอกได้ตัวเลขล้วน 10 หลัก (วางในแอปธนาคารได้ทันที)", () => {
    expect(accountDigits()).toBe("2368296263");
  });
});

describe("ข้อความยืนยันรับทราบใน LINE", () => {
  it("บรรทัดแรก = ✅ ข้อความยินยอมของร้าน (ตรงกับช่องติ๊ก)", () => {
    expect(AGREEMENT_TEXT).toBe("ยินยอมและยอมรับกฎ พร้อมทำตามเงื่อนไขของร้านดีดีโมบายทั้งหมด");
    expect(paymentAckMessage().split("\n")[0]).toBe(`✅ ${AGREEMENT_TEXT}`);
  });
  it("มีเงื่อนไข + บัญชีร้าน + ชื่อผู้ทำสัญญา และปิดท้ายด้วยขึ้นบรรทัด (กัน fbclid ต่อติดชื่อ)", () => {
    const m = paymentAckMessage("สมชาย ใจดี");
    expect(m).toContain("อ่านประกาศการชำระค่างวดและระเบียบของร้านครบแล้ว");
    expect(m).toContain("จะโอนจากบัญชีชื่อเดียวกับผู้ทำสัญญาเท่านั้น");
    expect(m).toContain("กสิกรไทย 236-8-29626-3 (บจก.บัดดี้ดี ดิเทล)");
    expect(m.endsWith("ชื่อผู้ทำสัญญา: สมชาย ใจดี\n")).toBe(true);
  });
  it("ไม่กรอกชื่อ = เว้นไว้ให้พิมพ์ต่อในแชท", () => {
    expect(paymentAckMessage().endsWith("ชื่อผู้ทำสัญญา: \n")).toBe(true);
    expect(paymentAckMessage("   ").endsWith("ชื่อผู้ทำสัญญา: \n")).toBe(true);
  });
  it("ชื่อที่วางมาหลายบรรทัด/ช่องว่างซ้ำ ถูกยุบเป็นบรรทัดเดียว ยาวไม่เกิน 80", () => {
    expect(cleanContractName("  สมชาย \n\t ใจดี  ")).toBe("สมชาย ใจดี");
    expect(cleanContractName("ก".repeat(200))).toHaveLength(80);
  });
  it("เปิดแชท OA ประกาศค่างวด @051dzabd (ไม่ใช่ OA ร้าน/ไอโฟนแลกเงิน) พร้อมข้อความ", () => {
    expect(PAYMENT_LINE_ID).toBe("@051dzabd");
    expect(PAYMENT_LINE_ID).not.toBe(LINE_ID);
    expect(PAYMENT_LINE_ID).not.toBe(EXCHANGE_LINE_ID);
    const url = paymentAckLineUrl("สมชาย ใจดี");
    expect(url.startsWith("https://line.me/R/oaMessage/%40051dzabd/?")).toBe(true);
    expect(decodeLineMessage(url)).toBe(paymentAckMessage("สมชาย ใจดี"));
  });
  it("ชื่อที่มี & ? # ไม่ทำให้ลิงก์แตก", () => {
    const url = paymentAckLineUrl("A&B ?#x");
    expect(url.split("/?")[1]).not.toMatch(/[&?#\s]/);
    expect(decodeLineMessage(url)).toContain("ชื่อผู้ทำสัญญา: A&B ?#x");
  });
});

describe("ลิงก์ + ข้อความที่แอดมินส่งให้ลูกค้า", () => {
  it("ลิงก์เต็มจาก origin ของหน้าที่เปิดอยู่", () => {
    expect(PAYMENT_NOTICE_PATH).toBe("/payment-notice");
    expect(paymentNoticeUrl("https://www.ddmobileshop.com")).toBe("https://www.ddmobileshop.com/payment-notice");
    expect(paymentNoticeUrl("https://www.ddmobileshop.com/")).toBe("https://www.ddmobileshop.com/payment-notice");
  });
  it("ข้อความมีหัวข้อประกาศ + กฎชื่อตรงกัน และจบด้วยลิงก์บรรทัดของมันเอง (LINE ทำเป็นลิงก์กดได้)", () => {
    const url = "https://www.ddmobileshop.com/payment-notice";
    const lines = paymentNoticeShareMessage(url).split("\n");
    expect(lines[0]).toBe("📌 ประกาศสำคัญจากดีดีโมบาย");
    expect(lines).toContain("ชื่อผู้ทำสัญญา และชื่อบัญชีผู้โอน ต้องเป็นชื่อเดียวกันเท่านั้น");
    expect(lines.at(-1)).toBe(url);
  });
});

describe("รูปบัตรประชาชน", () => {
  it("ข้อความยืนยันบอกแอดมินว่าแนบรูปบัตรมาด้วย", () => {
    expect(paymentAckMessage()).toContain("• แนบรูปบัตรประชาชนผู้ทำสัญญามาพร้อมข้อความนี้");
  });
  it("รับเฉพาะไฟล์รูป ไม่เกิน 20 MB", () => {
    expect(idCardFileError({ type: "image/jpeg", size: 3_000_000 })).toBeNull();
    expect(idCardFileError({ type: "image/heic", size: 5_000_000 })).toBeNull();
    expect(idCardFileError({ type: "application/pdf", size: 1000 })).toMatch(/ไฟล์รูปภาพ/);
    expect(idCardFileError({ type: "image/png", size: ID_CARD_MAX_BYTES + 1 })).toMatch(/20 MB/);
  });
  it("canShareFile: ใช้แผ่นแชร์ได้เฉพาะเมื่อมี share + canShare และรองรับไฟล์", () => {
    const file = { name: "id.jpg" } as File;
    const share = async () => {};
    expect(canShareFile(undefined, file)).toBe(false);
    expect(canShareFile({ share } as unknown as Navigator, file)).toBe(false);
    expect(canShareFile({ share, canShare: () => false } as unknown as Navigator, file)).toBe(false);
    expect(canShareFile({ share, canShare: () => true } as unknown as Navigator, file)).toBe(true);
    expect(canShareFile({ share, canShare: () => { throw new Error("x"); } } as unknown as Navigator, file)).toBe(false);
  });
});

describe("ภาพตัวอย่างลิงก์", () => {
  it("ไฟล์มีอยู่จริงใน public และเล็กกว่า 300 KB (แชทโหลดทัน)", () => {
    const size = statSync(new URL(`../public${PAYMENT_NOTICE_OG_IMAGE.path}`, import.meta.url)).size;
    expect(size).toBeGreaterThan(10_000);
    expect(size).toBeLessThan(300 * 1024);
  });
});
