import { expect, it } from "vitest";
import { gate, isPublicPath } from "./accessGate";
import { isChromelessPath } from "./chromeless";
import { menuFromSearch } from "./adminMenu";
import { LINE_ADD_FRIEND_URL, LINE_ID, LINE_URL } from "./contact";
import { storeDestination, publishedLinks, validStoreLink, storeLinks, storeLinkUrl } from "./storeLinks";

it("opens the standalone hub for visitors without exposing admin or nested paths", () => {
  expect(gate("/links", "?src=bio", undefined)).toEqual({ type: "allow" });
  expect(isChromelessPath("/links")).toBe(true);
  expect(isPublicPath("/links/private")).toBe(false);
  expect(isPublicPath("/admin")).toBe(false);
  expect(menuFromSearch("?menu=links")).toBe("รวมลิงก์ร้าน");
});

it("copies absolute public URLs and preserves external destinations", () => {
  const origin = "https://shop.example";
  expect(storeLinkUrl(origin)).toBe(origin + "/links");
  for (const { href } of storeLinks) {
    if (href.startsWith("/")) {
      expect(isPublicPath(href)).toBe(true);
      expect(storeLinkUrl(origin, href)).toBe(origin + href);
    } else {
      expect(href).toMatch(/^(https:\/\/|tel:)/);
      expect(storeLinkUrl(origin, href)).toBe(href);
    }
  }
});

it("uses defaults only for an unconfigured list and preserves custom order", () => {
  expect(publishedLinks([])).toEqual(storeLinks);
  expect(publishedLinks(storeLinks)).toEqual(storeLinks);
  const custom = [storeLinks[2], { id: "web", name: "ใหม่", href: "https://example.com" }];
  expect(publishedLinks(custom)).toEqual(custom);
  expect(() => publishedLinks([{ id: "constructor", href: "/", name: "x" }])).toThrow();
  expect(() => publishedLinks({})).toThrow();
});

it("rejects unsafe link formats", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "//other.test", "/\\other.test", "https://a@b.com", "tel:abc", "http://example.com"]) {
    expect(validStoreLink(url)).toBe(false);
  }
});

it("opens the shop chat without changing custom LINE accounts or other links", () => {
  for (const href of [LINE_URL, LINE_ADD_FRIEND_URL, LINE_URL.replace("@", "%40")]) {
    const url = new URL(storeDestination({ id: "line", href }));
    expect(url.origin).toBe("https://line.me");
    expect(url.pathname).toBe("/R/oaMessage/" + encodeURIComponent(LINE_ID) + "/");
    expect(decodeURIComponent(url.search)).toContain("DD Mobile");
  }
  for (const href of ["https://line.me/R/ti/p/@other", "https://lin.ee/other", "https://example.com"]) {
    expect(storeDestination({ id: "line", href })).toBe(href);
  }
  expect(storeDestination({ id: "web", href: LINE_URL })).toBe(LINE_URL);
});
