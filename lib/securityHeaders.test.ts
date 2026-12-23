import { describe, it, expect } from "vitest";
import { SITE_ORIGIN, contentSecurityPolicy, securityHeaders } from "./securityHeaders";

const prod = { dev: false, apiUrl: "https://ddmobilewebsite.fourwheel.in.th/api/v1", stockApiUrl: "https://stockddmobile.fourwheel.in.th/api/v1" };
const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(name + " "))?.slice(name.length + 1).split(" ") ?? [];

describe("security headers (pentest 2026-12-23)", () => {
  it("มี header ครบ 6 ตัวตามรายงาน + CORS ไม่ใช่ wildcard", () => {
    const h = Object.fromEntries(securityHeaders(prod).map((x) => [x.key, x.value]));
    for (const k of ["Content-Security-Policy", "Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]) {
      expect(h[k], k).toBeTruthy();
    }
    expect(h["Strict-Transport-Security"]).toMatch(/max-age=63072000/);
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Access-Control-Allow-Origin"]).toBe(SITE_ORIGIN);
    expect(h["Access-Control-Allow-Origin"]).not.toBe("*");
  });

  it("CSP production: ไม่มี unsafe-eval · ห้ามฝังเว็บ · ห้าม plugin · บังคับ https", () => {
    const csp = contentSecurityPolicy(prod);
    expect(directive(csp, "script-src")).not.toContain("'unsafe-eval'");
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("localhost");
  });

  it("CSP อนุญาตเฉพาะ backend ของร้าน (ข้อมูล/รูป/คลิป) + blob: สำหรับพรีวิวรูปและ worker ย่อคลิป", () => {
    const csp = contentSecurityPolicy(prod);
    for (const d of ["connect-src", "img-src", "media-src"]) {
      expect(directive(csp, d)).toContain("https://ddmobilewebsite.fourwheel.in.th");
      expect(directive(csp, d)).toContain("https://stockddmobile.fourwheel.in.th");
      expect(directive(csp, d)).not.toContain("https:");
      expect(directive(csp, d)).not.toContain("*");
    }
    expect(directive(csp, "img-src")).toContain("blob:");
    expect(directive(csp, "worker-src")).toContain("blob:");
  });

  it("ใช้ origin จาก env (เช่น preview ที่ชี้ backend อื่น) และ URL เสียไม่ทำให้ config พัง", () => {
    expect(contentSecurityPolicy({ dev: false, apiUrl: "https://api.preview.example/api/v1" })).toContain("https://api.preview.example");
    expect(contentSecurityPolicy({ dev: false, apiUrl: "not a url" })).toContain("https://ddmobilewebsite.fourwheel.in.th");
  });

  it("dev: อนุญาต unsafe-eval และ localhost (React dev/HMR/backend ในเครื่อง) · ไม่บังคับ https", () => {
    const csp = contentSecurityPolicy({ dev: true });
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "connect-src")).toContain("ws://localhost:*");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});
