import { describe, expect, it, vi } from "vitest";
import { createSavedProducts } from "./useSavedProducts";

describe("saved products per tab", () => {
  it("persists unique IDs, not product details or compare state", () => {
    let raw = '["one", 42, "", "one"]';
    const storage = { getItem: () => raw, setItem: vi.fn((_key: string, value: string) => { raw = value; }) };
    const store = createSavedProducts(() => storage);
    const before = store.snapshot();
    expect(before).toEqual(["one"]);
    expect(store.snapshot()).toBe(before);
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.toggle("two");
    expect(storage.setItem).toHaveBeenCalledWith("dd-saved-products", '["two","one"]');
    expect(createSavedProducts(() => storage).snapshot()).toEqual(["two", "one"]);
    off();
    store.toggle("one");
    expect(store.snapshot()).toEqual(["two"]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("recovers from damaged JSON and denied writes", () => {
    const store = createSavedProducts(() => ({
      getItem: () => "{bad", setItem: () => { throw Error("quota"); },
    }));
    expect(store.snapshot()).toEqual([]);
    store.toggle("one");
    expect(store.snapshot()).toEqual(["one"]);
  });

  it("works in memory when sessionStorage is unavailable", () => {
    const store = createSavedProducts(() => { throw Error("blocked"); });
    store.toggle("one");
    expect(store.snapshot()).toEqual(["one"]);
    store.toggle("one");
    expect(store.snapshot()).toEqual([]);
  });
});
