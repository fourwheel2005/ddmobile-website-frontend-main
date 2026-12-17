import { describe, it, expect } from "vitest";
import { COMPANY, COMPANY_LINES, organizationJsonLd } from "./company";

describe("ข้อมูลผู้ประกอบการ (Meta ยืนยันเพจ)", () => {
  it("ข้อความ 4 บรรทัดตรงกับที่ร้านให้มาทุกตัวอักษร", () => {
    expect(COMPANY_LINES).toEqual([
      "DDMOBILE (ดีดีโมบาย) ดำเนินการโดย บริษัท บัดดี้ดี ดิเทล จำกัด",
      "เลขทะเบียนนิติบุคคล 0755569000465",
      "555/133 หมู่ที่ 1 ตำบลบางแก้ว อำเภอเมืองสมุทรสงคราม จังหวัดสมุทรสงคราม 75000",
      "โทร. 083-935-8181",
    ]);
  });
  it("เลขทะเบียน 13 หลัก · ลิงก์โทรตรงกับเบอร์ที่แสดง", () => {
    expect(COMPANY.registrationNo).toMatch(/^\d{13}$/);
    expect(COMPANY.telHref).toBe(`tel:${COMPANY.tel.replace(/-/g, "")}`);
  });
  it("JSON-LD Organization มีชื่อบริษัท เลขทะเบียน ที่อยู่ เบอร์ และเพจ Facebook", () => {
    const j = organizationJsonLd();
    expect(j["@type"]).toBe("Organization");
    expect(j.legalName).toBe("บริษัท บัดดี้ดี ดิเทล จำกัด");
    expect(j.taxID).toBe("0755569000465");
    expect(j.address.postalCode).toBe("75000");
    expect(j.telephone).toBe("+66-83-935-8181");
    expect(j.sameAs.some((u) => u.includes("facebook.com"))).toBe(true);
  });
});
