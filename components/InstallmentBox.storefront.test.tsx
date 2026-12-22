import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { initialChoice, rememberPlan, restorePlan, selectedQuote, type PlanTarget } from "@/lib/planChoice";
import InstallmentBox, { type InstallmentInfo } from "./InstallmentBox";

const info: InstallmentInfo = {
  kind: "MODEL", downPayment: 9900, terms: [{ monthly: 3590, months: 12 }], note: null,
};
const render = (price: number | null, data = info) =>
  renderToStaticMarkup(<InstallmentBox info={data} price={price} onConfirm={vi.fn()} />);

it("opens the editor and announces the full contract total by default", () => {
  const html = render(48900);
  expect(html).toContain('value="9,900"');
  expect(html).toMatch(/<output[^>]*aria-live="polite"[^>]*>฿52,980<\/output>/);
});
it("leaves a fixed plan intact when there is no down payment range", () => {
  for (const price of [null, 14500]) {
    expect(render(price)).not.toContain("<input");
    expect(render(price)).toContain("฿52,980");
  }
});
it("does not guess a total without a term", () => {
  expect(render(48900, { ...info, terms: [] })).not.toContain("<output");
});

const device: PlanTarget = { id: "example", variantId: "orange", type: "MODEL", storage: "256GB" };
const request = { plan: 0, term: 0, desired: 10000 };
afterEach(() => { vi.unstubAllGlobals(); });

function save() {
  let raw = "";
  const storage = {
    setItem: (_: string, data: string) => { raw = data; },
    getItem: () => raw,
    removeItem: vi.fn(() => { raw = ""; }),
  };
  vi.stubGlobal("sessionStorage", storage);
  rememberPlan(device, info, request);
  return storage;
}

it("revalidates the saved term and uses the new price and rate", () => {
  const storage = save();
  expect(JSON.parse(storage.getItem())).not.toHaveProperty("monthly");
  expect(JSON.parse(storage.getItem())).not.toHaveProperty("price");
  const next = { ...info, terms: [{ months: 6, monthly: 6590 }, { months: 12, monthly: 3690 }] };
  const restored = restorePlan(device, next);
  expect(restored).toEqual({ ...request, term: 1 });
  expect(selectedQuote(next, 48900, restored)).toMatchObject({ down: 10000, monthly: 3682, total: 54184 });
  expect(selectedQuote(next, 14000, restored)).toMatchObject({ down: 9900, monthly: 3690 });
});

it("uses the requested down payment independently for each term", () => {
  const next = { ...info, terms: [{ months: 10, monthly: 4200, down: 11900 }, ...info.terms] };
  expect(selectedQuote(next, 48900, request)).toMatchObject({ down: 11900, monthly: 4200 });
  expect(selectedQuote(next, 48900, { ...request, term: 1 })).toMatchObject({ down: 10000, monthly: 3582 });
});

it.each([{ id: "other" }, { variant: "blue" }, { months: 9 }, { plan: 5 }, { promo: "expired" },
  { expires: 0 }, { desired: -1 }, { desired: "9900" }])("discards an incompatible choice %j", change => {
  const storage = save();
  storage.setItem("", JSON.stringify({ ...JSON.parse(storage.getItem()), ...change }));
  expect(restorePlan(device, info)).toEqual(initialChoice);
  expect(storage.removeItem).toHaveBeenCalledOnce();
});

it("keeps the calculator usable without session storage", () => {
  vi.stubGlobal("sessionStorage", undefined);
  expect(() => rememberPlan(device, info, request)).not.toThrow();
  expect(restorePlan(device, info)).toEqual(initialChoice);
});
