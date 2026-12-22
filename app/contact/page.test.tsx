import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyGallery, loadStoreGallery, PHOTO_CATEGORIES } from "@/lib/storeGallery";
import { LINE_URL, LINE_ID, TEL_HREF, FACEBOOK_URL, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { COMPANY, COMPANY_ADDRESS } from "@/lib/company";
import ContactPage from "./page";

vi.mock("@/lib/storeGallery", async original => ({
  ...await original<typeof import("@/lib/storeGallery")>(), loadStoreGallery: vi.fn(),
}));

describe("Contact information and visitor directions", () => {
  beforeEach(() => { vi.mocked(loadStoreGallery).mockResolvedValue(emptyGallery()); });
  it("links to the configured channels and keeps the legal contact separate", async () => {
    const html = renderToStaticMarkup(await ContactPage());
    for (const href of [TEL_HREF, LINE_URL, INSTAGRAM_URL, TIKTOK_URL, FACEBOOK_URL, COMPANY.telHref, "/payment-notice", "/reviews#photos", "/products", "/installments", "/trade-in"]) {
      expect(html).toContain(`href="${href}"`);
    }
    for (const text of [LINE_ID, COMPANY.legalName, COMPANY.registrationNo, COMPANY_ADDRESS, "U-FRIEND", "จุดเริ่มต้น"]) expect(html).toContain(text);
  });
  it("keeps directions reachable without suggesting the registered address as a storefront", async () => {
    const html = renderToStaticMarkup(await ContactPage());
    expect(html).toContain('href="#directions"');
    expect(html).toContain('id="directions"');
    expect(html).toContain("โทรถามทาง");
    expect(html).not.toContain("Google Maps");
    expect(html).not.toContain('href="#store"');
  });
  it("shows all gallery sections, the configured map and business hours", async () => {
    const gallery = emptyGallery();
    gallery.profile = { address: "ที่อยู่ตัวอย่าง", hours: "เวลาตัวอย่าง", landmark: "ป้ายหน้าร้าน", parking: "จุดจอดตัวอย่าง", mapsUrl: "https://maps.example.test/shop" };
    for (const category of PHOTO_CATEGORIES) {
      gallery.photos[category] = [{ category, id: 1, width: 300, height: 400, url: `/${category}.jpg`, title: category, subtitle: null, sortOrder: 1, visible: true }];
    }
    vi.mocked(loadStoreGallery).mockResolvedValue(gallery);
    const html = renderToStaticMarkup(await ContactPage());
    for (const id of ["store", "team", "technicians", "directions"]) expect(html.match(new RegExp(`id="${id}"`, "g"))).toHaveLength(1);
    for (const field of Object.values(gallery.profile)) expect(html).toContain(field);
    expect(html).toContain("นำทาง Google Maps");
  });
  it("shows a standalone landmark and links to team photos without a store photo", async () => {
    const gallery = emptyGallery();
    gallery.profile.landmark = "จุดนัดพบตัวอย่าง";
    gallery.photos.TEAM = [{ category: "TEAM", id: 1, width: 300, height: 400, url: "/team.jpg", title: null, subtitle: null, sortOrder: 1, visible: true }];
    vi.mocked(loadStoreGallery).mockResolvedValue(gallery);
    const html = renderToStaticMarkup(await ContactPage());
    expect(html).toContain("จุดนัดพบตัวอย่าง");
    expect(html).toContain('href="#team"');
  });
});
