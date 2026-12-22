import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { QuoteCheck } from "@/lib/serviceRequest";
import { EXCHANGE_LINE_ADD_FRIEND_URL, EXCHANGE_SCREENING_URL, EXCHANGE_START_MESSAGE } from "@/lib/contact";
import { SERVICES } from "@/lib/services";
import BalloonPage from "@/app/trade-in/page";
import InstallmentsPage from "@/app/installments/page";
import ServicesFromQuery from "./ServicesFromQuery";
import { Field, IssueContext } from "./FormParts";
import { ServicePicker } from "./ServiceRequestForm";
import SubmitSuccess from "./SubmitSuccess";

const query = vi.hoisted(() => new URLSearchParams());
vi.mock("next/navigation", () => ({ useRouter: () => ({}), useSearchParams: () => query }));
vi.mock("@/lib/api", () => ({ default: {} }));

describe("Storefront B service entry points", () => {
  it("keeps preview, manual application, documents and all three steps", () => {
    const html = renderToStaticMarkup(<InstallmentsPage />);
    for (const copy of ["plan-preview", "installment-steps", "ทักแชทหาแอดมิน", "ลงทะเบียน", "นัดรับเครื่อง",
      "สลิปเงินเดือน", "บัตรนักศึกษา", "คุณสมบัติ", SERVICES.INSTALLMENT.href]) expect(html).toContain(copy);
    expect(html).not.toContain("฿");
  });

  it.each(["INSTALLMENT", "SELL,INSTALLMENT", "BALLOON"])("reads %s without exposing fields before member checks", s => {
    query.set("s", s);
    const html = renderToStaticMarkup(<ServicesFromQuery />);
    expect(html).toContain(s === "INSTALLMENT" ? "แบบฟอร์มยื่นผ่อน" : "เลือกบริการที่คุณต้องการ");
    expect(html).toContain("กำลังตรวจข้อมูลสมาชิก");
    expect(html).not.toContain('type="file"');
  });

  it("keeps the LINE screening and friend links separate from the balloon form", () => {
    const html = renderToStaticMarkup(<BalloonPage />).replaceAll("&amp;", "&");
    for (const value of [EXCHANGE_SCREENING_URL, EXCHANGE_LINE_ADD_FRIEND_URL, EXCHANGE_START_MESSAGE]) expect(html).toContain(value);
    expect(html).not.toContain("กำลังตรวจข้อมูลสมาชิก");
  });

  it("displays three services and preselects the requested pair", () => {
    const html = renderToStaticMarkup(<ServicePicker value={["SELL", "INSTALLMENT"]} onChange={() => {}} />);
    expect(html.match(/type="checkbox"/g)).toHaveLength(3);
    expect(html.match(/checked=""/g)).toHaveLength(2);
  });

  it("places the alert at the affected field only", () => {
    const html = renderToStaticMarkup(
      <IssueContext.Provider value={{ field: "consent", message: "กรุณายืนยันการยินยอมให้ใช้ข้อมูลเพื่อพิจารณาการผ่อน" }}>
        <Field field="idCard">บัตร</Field>
        <Field field="consent">ความยินยอม</Field>
      </IssueContext.Provider>
    );
    expect(html.match(/role="alert"/g)).toHaveLength(1);
    expect(html).toMatch(/data-field="consent"[^>]*aria-describedby=.*กรุณายืนยัน/);
  });
});

describe("Saved installment result", () => {
  function receipt(check: QuoteCheck, monthly: number | null) {
    return renderToStaticMarkup(<SubmitSuccess done={{
      res: { refCode: "TEST-05", photoCount: 0, idCardAttached: true, tradeInId: null, installmentId: 1,
        duplicate: false, galleryToken: null, installment: {
          price: 48900, downPayment: 21900, months: 12, monthly, planLabel: null, check,
        } },
      message: "TEST-05", shareFiles: [], shareLabels: [], previews: [],
    }} />);
  }
  it.each([["MATCHED", 2590, "52,980"], ["ADJUSTED", 2610, "53,220"]] as const)("shows the server total for %s", (status, monthly, total) => {
    const html = receipt(status, monthly);
    expect(html).toContain("฿" + total);
    expect(html).toContain("TEST-05");
    expect(html).not.toContain("<img");
    expect(html.includes("ถูกปรับตามแผนล่าสุด")).toBe(status === "ADJUSTED");
  });
  it.each(["NONE", "UNVERIFIED", "MATCHED"] as const)("does not present a missing or unconfirmed total for %s", check => {
    const html = receipt(check, check === "MATCHED" ? null : 2590);
    expect(html).not.toContain("data-saved-quote");
    expect(html).toContain("เปิดแชท LINE");
  });
});
