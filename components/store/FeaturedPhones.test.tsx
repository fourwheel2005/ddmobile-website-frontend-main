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
    expect(buildSlides(rows)[0]).toMatchObject({ variantId: "orange", orange: true });
    expect(rows[0]).toBe(air);
    expect(buildSlides([])).toEqual([{ kind: "duo" }]);
    const html = renderToStaticMarkup(<FeaturedPhones products={[]} onBudget={() => {}} />);
    expect(html).toContain("iPhone Duo");
    expect(html).not.toContain('href="/products/');
  });

  it("skips missing, sold, reserved, out-of-stock and different models", () => {
    expect(buildSlides([{ ...pro, sold: true }, { ...sixteen, stockState: "RESERVED" },
      { ...air, quantity: 0 }, { ...sixteen, productName: "iPhone 16 Pro" },
      { ...pro, options: [pro.options![0]] }])).toEqual([{ kind: "duo" }]);
  });
});
