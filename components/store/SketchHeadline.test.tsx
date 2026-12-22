import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SketchHeadline from "./SketchHeadline";

describe("Handwritten store headline", () => {
  const html = renderToStaticMarkup(<SketchHeadline ready={false} />);

  it("keeps one accessible Thai heading and a complete static sketch before hydration", () => {
    expect(html).toContain('<h1 id="store-title"');
    expect(html).toContain('class="sr-only">iPhone ที่ใช่ ผ่อนในงบคุณ</span>');
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).not.toContain('data-ink="waiting"');
    expect(renderToStaticMarkup(<SketchHeadline ready />)).toBe(html);
  });

  it("orders pen strokes, including the marks and final underline, within four seconds", () => {
    const timings = Array.from(html.matchAll(/animation-delay:(\d+)ms;animation-duration:(\d+)ms/g),
      ([, start, duration]) => ({ start: Number(start), end: Number(start) + Number(duration) }));
    expect(timings.length).toBeGreaterThanOrEqual(25);
    expect(html.match(/pathLength="1"/g)).toHaveLength(timings.length);
    for (let i = 1; i < timings.length; i++) {
      expect(timings[i].start).toBeGreaterThanOrEqual(timings[i-1].end);
    }
    expect(timings.at(-1)!.end).toBeLessThan(4000);
  });
});
