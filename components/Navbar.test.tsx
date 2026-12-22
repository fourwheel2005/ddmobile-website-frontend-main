import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";

const state = vi.hoisted(() => ({ pathname: "/", count: 0, checkout: false }));

// Exercise the real Navbar markup without mounting auth, notifications or API clients.
vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ count: state.count, clear: vi.fn() }) }));
vi.mock("@/lib/commerce", () => ({ get WEB_CHECKOUT() { return state.checkout; } }));
vi.mock("@/lib/api", () => ({ default: {} }));
vi.mock("@/lib/session", () => ({ clearSession: vi.fn(), syncSessionCookie: vi.fn() }));
vi.mock("@/components/NotificationBell", () => ({ default: () => null }));
vi.mock("@/components/IntentGate", () => ({ default: () => <div data-intent-gate="" /> }));

function renderNav(pathname = "/") {
  state.pathname = pathname;
  return renderToStaticMarkup(<Navbar />);
}

describe("Storefront navigation before sign-in", () => {
  beforeEach(() => {
    state.count = 0;
    state.checkout = false;
  });

  it("keeps the service picker, sign-in and existing storefront destinations available", () => {
    const html = renderNav();
    expect(html).toContain("data-intent-gate");
    for (const href of ["/", "/products", "/installments", "/sell", "/trade-in", "/contact", "/login"]) {
      expect(html).toContain(`href="${href}"`);
    }
    for (const href of ["/admin", "/employee", "/orders", "/profile"]) {
      expect(html).not.toContain(`href="${href}"`);
    }
  });

  it("offers the B search, saved products, reviews and mobile menu", () => {
    const html = renderNav("/reviews");
    expect(html).toContain('aria-label="หมวดหมู่หลัก"');
    expect(html).toContain('href="/reviews"');
    expect(html).toContain('aria-label="ค้นหาสินค้า"');
    expect(html).toContain('aria-label="รายการที่ถูกใจ');
    expect(html).toContain('aria-label="เปิดเมนู"');
  });

  it("keeps all seven desktop destinations and the five mobile shortcuts in order", () => {
    const html = renderNav();
    const menu = (label: string) => {
      const nav = html.split(`aria-label="${label}"`)[1]?.split("</nav>")[0] ?? "";
      return [...nav.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    };
    expect(menu("หมวดหมู่หลัก")).toEqual([
      "/", "/products", "/installments", "/sell", "/trade-in", "/reviews", "/contact",
    ]);
    expect(menu("ทางลัดมือถือ")).toEqual(["/", "/products", "/installments", "/reviews", "/contact"]);
  });

  it.each(["/admin", "/admin/products", "/p/iphone", "/payment-notice", "/links"])(
    "keeps the storefront off %s",
    (pathname) => expect(renderNav(pathname)).toBe(""),
  );

  it.each([
    { checkout: false, count: 0, visible: false },
    { checkout: false, count: 2, visible: true },
    { checkout: true, count: 0, visible: true },
    { checkout: true, count: 2, visible: true },
  ])("cart visibility with checkout=$checkout and count=$count", ({ checkout, count, visible }) => {
    state.checkout = checkout;
    state.count = count;
    expect(renderNav().includes('href="/cart"')).toBe(visible);
  });

  it("marks only products as current on the detail page", () => {
    const anchors = renderNav("/products/sample").match(/<a\s[^>]*aria-current="page"[^>]*>/g) ?? [];
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) expect(anchor).toContain('href="/products"');
  });
});
