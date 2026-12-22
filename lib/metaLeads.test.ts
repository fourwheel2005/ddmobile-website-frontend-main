import { expect, it } from "vitest";
import { gate, isPublicPath } from "./accessGate";
import { isChromelessPath } from "./chromeless";
import { menuFromSearch } from "./adminMenu";
import { capacities, exchangeMessage, META_URL, contactDetails } from "./metaLeads";

it("opens the DD Mobile ad form without a session but protects dashboard routes", () => {
  expect(META_URL).toBe("https://www.ddmobileshop.com/meta");
  expect(gate("/meta", "?fbclid=example", undefined)).toEqual({ type: "allow" });
  expect(isChromelessPath("/meta")).toBe(true);
  expect(isPublicPath("/meta/private")).toBe(false);
  expect(isPublicPath("/admin")).toBe(false);
  expect(menuFromSearch("?menu=meta-ads")).toBe("ลิงก์โฆษณา Meta");
});
it("normalizes common Thai phone formats", () => {
  for (const phone of ["+66 80 000 0000", "080-000-0000", "0800000000"]) {
    expect(contactDetails(" สมใจ  ทดสอบ ", phone)).toEqual({ name: "สมใจ ทดสอบ", phone: "0800000000" });
  }
});
it("rejects invalid contacts", () => {
  for (const name of ["...", " ", "123", "<script>", "a".repeat(101)]) expect(contactDetails(name, "0800000000")).toHaveProperty("error");
  for (const tel of ["", "020000000", "089", "1234567890", "0800000000x"]) expect(contactDetails("สมใจ", tel)).toHaveProperty("error");
});

it("limits exchange choices and prepares a reference-only LINE message", () => {
  expect(capacities("15 Pro Max")).toEqual(["256GB", "512GB", "1TB"]);
  expect(capacities("13 mini")).toContain("128GB");
  expect(capacities("12")).toEqual([]);
  expect(capacities("iPad")).toEqual([]);
  const ref = "00000000-0000-4000-8000-000000000001";
  expect(exchangeMessage(ref)).toBe("คำขอไอโฟนแลกเงิน DD Mobile\nDD-" + ref + "\n");
  expect(() => exchangeMessage("bad")).toThrow();
});
