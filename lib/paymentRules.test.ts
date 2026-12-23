import { describe, it, expect } from "vitest";
import {
  ADVANCE_PAYMENT_RULES, DAMAGE_RATES, DAMAGE_RULES, DEVICE_LIMIT_RULES, FULL_SETTLEMENT, REMINDER_RULES, SERVICE_FEE_RULES,
  UNLOCK_RULES, WARRANTY_RULES, splitEmphasis, type RuleDoc,
} from "./paymentRules";

const allText = (d: RuleDoc) =>
  [d.title, d.intro, ...d.groups.flatMap((g) => [g.title, g.text ?? "", g.caution ?? "", g.footnote ?? "", ...(g.list ?? []),
    ...(g.items ?? []).flatMap((i) => [i.term ?? "", i.text])]), d.note?.text ?? ""]
    .join("\n").replace(/\*\*/g, "");

describe("ระเบียบของร้าน — ถอดครบตามภาพประกาศ", () => {
  it("ทยอยฝากยอด: ขั้นต่ำ 100 บาท · ก่อน 00:00 น. ของวันที่ในสัญญา · ส่งสลิปทุกครั้ง", () => {
    const t = allText(ADVANCE_PAYMENT_RULES);
    expect(ADVANCE_PAYMENT_RULES.groups.map((g) => g.title)).toEqual(["การทยอยฝากยอดล่วงหน้า", "เงื่อนไขและยอดชำระขั้นต่ำ", "ขั้นตอนการแจ้งยอด"]);
    expect(t).toContain("ขั้นต่ำเริ่มต้นที่ 100 บาท ขึ้นไป");
    expect(t).toContain("(ก่อนเวลา 00:00 น. ของวันที่ระบุในสัญญา)");
    expect(t).toContain("โปรดส่งหลักฐานการชำระยอด (สลิป) ให้ทางเจ้าหน้าที่ทุกครั้ง");
  });
  it("ค่าบริการ: งวดแรกล็อค 18.00 น. ปลดล็อก 500 · เลื่อนได้ ≤7 วัน วันละ 50 · ตัดรอบ 00:00 · ระงับเกิน 7 วัน · ปลดล็อค 10-15 นาที", () => {
    const t = allText(SERVICE_FEE_RULES);
    expect(SERVICE_FEE_RULES.groups.map((g) => g.title)).toEqual(["กำหนดการชำระและค่าธรรมเนียม", "กรณีค้างชำระเกินกำหนด", "ขั้นตอนการปลดล็อคระบบ"]);
    for (const s of ["ระบบจะล็อคเครื่อง 18.00 น. และจะมีค่าปลดล็อก 500 บาท", "ชำระล่าช้าหลังเวลา 17.00 น. ของวันครบกำหนดชำระ โดยไม่ได้แจ้งขอเลื่อนชำระ", "ไม่เกิน 7 วัน", "วันละ 50 บาท", "เวลา 00:00 น.",
      "หากค้างชำระเกิน 7 วัน ระบบจะระงับการใช้งาน", "ค่าธรรมเนียมในการปลดล็อค จำนวน 500 บาท", "ภายใน 10 - 15 นาที"]) {
      expect(t).toContain(s);
    }
    expect(SERVICE_FEE_RULES.note?.text).toContain("เพื่อหลีกเลี่ยงการถูกระงับการใช้งานและค่าธรรมเนียมเพิ่มเติม");
  });
  it("แจ้งเตือน: ล่วงหน้า 5 วัน · เลื่อนแล้วแจ้งทุกวัน · Admin ทักวันครบกำหนด · ยื่นคำร้องนอกรอบ", () => {
    const t = allText(REMINDER_RULES);
    expect(REMINDER_RULES.groups.map((g) => g.title)).toEqual(["ระบบการแจ้งเตือนอัตโนมัติ", "การดูแลและสรุปยอดโดยเจ้าหน้าที่ (Admin)", "หมายเหตุสำคัญ"]);
    for (const s of ["ล่วงหน้า 5 วันก่อนถึงกำหนด", "“ทุกวัน”", "ในวันที่ครบกำหนดชำระ", "(ยอดค้างชำระ + ค่าปรับรายวัน)", "“ยื่นคำร้องนอกรอบ”"]) {
      expect(t).toContain(s);
    }
  });
  it("id ไม่ซ้ำกัน (ใช้เป็น anchor ของสารบัญ)", () => {
    const ids = ALL.map((d) => d.id);
    expect(new Set(ids).size).toBe(ALL.length);
  });
});

const ALL = [ADVANCE_PAYMENT_RULES, SERVICE_FEE_RULES, REMINDER_RULES, WARRANTY_RULES, DEVICE_LIMIT_RULES, UNLOCK_RULES, DAMAGE_RULES];

describe("เงื่อนไขที่ปรับจากระบบเช่า → ระบบผ่อนของร้าน", () => {
  it("รับประกัน 1 เดือน (30 วัน) แทน “ตลอดระยะเวลาเช่า” และระบุสิ่งที่ไม่อยู่ในประกัน", () => {
    const t = allText(WARRANTY_RULES);
    expect(t.replace(/\u00a0/g, " ")).toContain("รับประกัน 1 เดือน (30 วัน)");
    expect(t).toContain("นับจากวันที่รับเครื่อง");
    expect(WARRANTY_RULES.groups[0].title).toBe("ลักษณะสัญญาเช่าซื้อโทรศัพท์มือถือแบบผ่อนชำระ");
    expect(t).toContain("ไม่อยู่ในการรับประกัน");
  });
  it("ไม่มีถ้อยคำของระบบเช่า/แพลตฟอร์มอื่นหลุดมา (เช่าใช้ · ระยะเวลาเช่า · ซื้อขาด · แพลตฟอร์ม · Octop · 31 วัน)", () => {
    const t = ALL.map(allText).join("\n") + DAMAGE_RATES.flatMap((g) => g.rows.map((r) => r.part + r.rate)).join("\n");
    for (const w of ["เช่าใช้", "ระยะเวลาเช่า", "ผู้ให้เช่า", "ซื้อขาด", "แพลตฟอร์ม", "Octop", "31 วัน"]) expect(t).not.toContain(w);
  });
  it("ข้อจำกัดเครื่อง 10 ข้อ + เลื่อนอัปเดตได้ 3 ครั้ง · ปลดระบบเมื่อเช่าซื้อครบ · เปิดใช้งานคืนใน 10-15 นาที", () => {
    expect(DEVICE_LIMIT_RULES.groups[0].list).toHaveLength(10);
    expect(allText(DEVICE_LIMIT_RULES)).toContain("เลื่อนการอัปเดตได้ 3 ครั้ง");
    expect(allText(UNLOCK_RULES)).toContain("ภายใน 10-15 นาที");
    expect(allText(UNLOCK_RULES)).toContain("เมื่อชำระครบตามสัญญา");
  });
  it("ใช้คำว่า เช่าซื้อ แทน ผ่อน ใน 4 ส่วนใหม่ (ระหว่างเช่าซื้อโทรศัพท์ · เมื่อเช่าซื้อครบ)", () => {
    const t = [WARRANTY_RULES, DEVICE_LIMIT_RULES, UNLOCK_RULES, DAMAGE_RULES].map(allText).join("\n");
    for (const w of ["ระหว่างผ่อนชำระ", "เมื่อผ่อนครบ"]) expect(t).not.toContain(w);
    expect(t).toContain("ระหว่างเช่าซื้อโทรศัพท์");
    expect(t).toContain("เมื่อเช่าซื้อครบตามสัญญา");
  });
  it("ตารางชดเชย: % ตามเกณฑ์ · กรณีร้ายแรง = ชำระยอดคงเหลือทั้งหมด · ไม่มีช่องหูฟัง (iPhone ไม่มี)", () => {
    const rows = DAMAGE_RATES.flatMap((g) => g.rows);
    const rate = (p: string) => rows.find((r) => r.part.startsWith(p))?.rate;
    expect(rate("หน้าจอภายนอกแตก")).toBe("20%");
    expect(rate("หน้าจอภายในแตก")).toBe("35%");
    expect(rate("ตัวเครื่องโค้งงอ")).toBe("65%");
    expect(rate("บอร์ดหลักเสียหาย")).toBe("50%");
    expect(rate("ปุ่ม Home")).toBe("14%");
    expect(rate("น้ำเข้า")).toBe(FULL_SETTLEMENT);
    expect(rate("ออกจาก iCloud")).toBe(FULL_SETTLEMENT);
    expect(rows.every((r) => r.rate === FULL_SETTLEMENT || /^\d+%$/.test(r.rate))).toBe(true);
    expect(rows.some((r) => r.part.includes("ช่องหูฟัง"))).toBe(false);
  });
});

describe("splitEmphasis", () => {
  it("ช่วงคี่ = ข้อความที่เน้น", () => {
    expect(splitEmphasis("ค่าปลดล็อก **500 บาท** ทันที")).toEqual(["ค่าปลดล็อก ", "500 บาท", " ทันที"]);
    expect(splitEmphasis("ไม่มีเน้น")).toEqual(["ไม่มีเน้น"]);
  });
});
