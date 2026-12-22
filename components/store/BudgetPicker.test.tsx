import { expect, it } from "vitest";
import { withinBudget } from "./BudgetPicker";

it("requires the same available plan to meet both inclusive limits", () => {
  const plan = { down: 9900, monthly: 3590, note: null };
  expect(withinBudget(plan, 9900, 3590)).toBe(true);
  expect(withinBudget(plan, 9899, 3590)).toBe(false);
  expect(withinBudget(plan, 9900, 3589)).toBe(false);
  expect(withinBudget({ ...plan, monthly: null }, 9900, 3590)).toBe(false);
  expect(withinBudget(null, 9900, 3590)).toBe(false);
});
