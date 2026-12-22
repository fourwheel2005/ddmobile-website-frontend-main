import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import PaymentNoticePage from "@/app/payment-notice/page";
import { withDefaults } from "@/lib/campaign";
import CampaignLanding from "./campaign/CampaignLanding";
import Footer from "./Footer";
import StoreLinks from "./StoreLinks";

const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
vi.mock("@/context/CookieConsentContext", () => ({ useCookieConsent: () => ({}) }));

it.each([
  ["/", null],
  ["/products", null],
  ["/links", <StoreLinks key="links" links={[]} />],
  ["/payment-notice", <PaymentNoticePage key="notice" />],
  ["/p/test", <CampaignLanding key="campaign" title="Test" content={withDefaults({})} media={[]} />],
] as const)("renders the DBD logo once in the correct footer on %s", (pathname, content) => {
  route.pathname = pathname;
  const markup = renderToStaticMarkup(<>{content}<Footer /></>);
  expect(markup.match(/src="\/images\/dbd\.png"/g)).toHaveLength(1);
  expect(markup).toContain('alt="DBD กรมพัฒนาธุรกิจการค้า"');
  expect(markup).toMatch(/src="\/images\/dbd\.png"[^>]*>(<\/\w+>)*$/);
});
