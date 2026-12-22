import { existsSync } from "node:fs";
import { DUO_FRAMES, frameSrc } from "@/components/HeroPhone";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import FeaturedPhones, { buildSlides, startRotation, type HomeItem } from "./FeaturedPhones";

const pro: HomeItem = {
  id: "pro", productName: "iPhone 17 Pro Max", type: "MODEL", condition: "NEW", conditionLabel: "มือ 1",
  options: [{ variantId: "sold", quantity: 0, color: "Cosmic Orange", storage: "256GB" },
    { variantId: "orange", quantity: 1, color: "Cosmic Orange", storage: "512GB" }],
};
const air = { ...pro, id: "air", productName: "iPhone Air", options: [], imageUrl: "/air.webp" };
const sixteen = { ...air, id: "16", productName: "iPhone 16", imageUrl: "/16.webp" };

describe("featured phones", () => {
  afterEach(() => vi.useRealTimers());

  it("waits for the gate, pauses and cycles through all four at 6500 ms intervals", () => {
    vi.useFakeTimers();
    let index = 0;
    const ready = { seen: false, visible: true, inView: true, playing: true, blocked: false };
    const start = () => startRotation(ready, 4, next => { index = next(index); });
    let stop = start();
    vi.advanceTimersByTime(13000);
    expect(index).toBe(0);
    stop();
    ready.seen = true;
    stop = start();
    vi.advanceTimersByTime(6499);
    expect(index).toBe(0);
    vi.advanceTimersByTime(1);
    expect(index).toBe(1);
    for (const expected of [2, 3, 0]) {
      vi.advanceTimersByTime(6500);
      expect(index).toBe(expected);
    }
    stop();
    for (const reason of [{ visible: false }, { inView: false }, { playing: false }, { blocked: true }]) {
      const cancel = startRotation({ ...ready, ...reason }, 4, next => { index = next(index); });
      vi.advanceTimersByTime(6500);
      expect(index).toBe(0);
      cancel();
    }
  });

  it("matches available variants, preserves catalog order and never sells Duo", () => {
    const rows = [air, { ...sixteen, condition: "SECOND_HAND", id: "used" }, pro, sixteen];
    expect(buildSlides(rows).map(s => s.kind === "duo" ? s.kind : s.id)).toEqual(["pro", "duo", "air", "16"]);
    expect(buildSlides(rows)[0]).toMatchObject({ variantId: "orange", artwork: "orange" });
    expect(rows[0]).toBe(air);
    expect(buildSlides([])).toEqual([{ kind: "duo" }]);
    const html = renderToStaticMarkup(<FeaturedPhones products={[]} onBudget={() => {}} />);
    expect(html).toContain("iPhone Duo");
    expect(html).not.toContain('href="/products/');
  });

  it("renders the inline Duo player with a still fallback and a complete B sequence", () => {
    const html = renderToStaticMarkup(<FeaturedPhones products={[]} onBudget={() => {}} />);
    expect(html).toContain("<canvas");
    expect(html).toContain(frameSrc(89, 640));
    expect(html).not.toContain("โมเดลจำลอง");
    expect(html).toContain("เล่นภาพเคลื่อนไหว");
    expect(DUO_FRAMES).toBe(90);
    for (let n = 0; n < DUO_FRAMES; n++) expect(existsSync(`public${frameSrc(n, 640)}`)).toBe(true);
  });

  it.each([
    ["Silver", "silver"], ["สีเงิน", "silver"], ["สีน้ำเงินเข้ม", "blue"],
    ["Deep Blue", "blue"], ["CosmicOrange", "orange"], ["Other", "stock"],
  ])("keeps the available %s variant and its own photo when choosing the hero presentation", (color, artwork) => {
    const variant = { variantId: "available", quantity: 1, color, storage: "256GB", imageUrl: "/original.webp" };
    const item = { ...pro, options: [pro.options![0], variant] };
    expect(buildSlides([item])[0]).toMatchObject({ variantId: "available", artwork, image: variant.imageUrl });
    const html = renderToStaticMarkup(<FeaturedPhones products={[item]} onBudget={() => {}} />);
    expect(html).toContain('href="/products/pro?variant=available"');
    expect(html).toContain("ขยายภาพ iPhone 17 Pro Max");
    expect(html.includes("เปลี่ยนมุมมอง iPhone 17 Pro Max")).toBe(artwork !== "stock");
  });

  it("uses the matching Air and 16 artwork only for the corresponding colors", () => {
    expect(buildSlides([{ ...air, color: "Sky Blue" }, { ...sixteen, color: "Teal" }]).slice(1))
      .toMatchObject([{ artwork: "air" }, { artwork: "teal" }]);
    expect(buildSlides([air, sixteen]).slice(1)).toMatchObject([{ artwork: "stock" }, { artwork: "stock" }]);
  });

  it("skips missing, sold, reserved, out-of-stock and different models", () => {
    expect(buildSlides([{ ...pro, sold: true }, { ...sixteen, stockState: "RESERVED" },
      { ...air, quantity: 0 }, { ...sixteen, productName: "iPhone 16 Pro" },
      { ...pro, options: [pro.options![0]] }])).toEqual([{ kind: "duo" }]);
  });
});
