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
