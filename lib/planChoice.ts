import type { InstallmentInfo, InstallmentPlanOption, InstallmentTerm } from "@/components/InstallmentBox";
import { contractTotal, downRange, effectiveDown, monthlyForDown } from "./installment";

export type PlanChoice = { plan: number; term: number; desired: number | null };
export const initialChoice: PlanChoice = { plan: 0, term: 0, desired: null };

export function plansOf(info: InstallmentInfo): InstallmentPlanOption[] {
  return info.plans?.length ? info.plans :
    [{ label: null, down: info.downPayment, promo: info.note, terms: info.terms ?? [] }];
}

export function termQuote(plan: InstallmentPlanOption, term: InstallmentTerm | undefined,
  price: number | null | undefined, desired: number | null) {
  const base = term?.down ?? plan.down;
  const range = downRange(price, base, term);
  const down = base == null ? null : effectiveDown(desired, range, base);
  const monthly = term && base != null && down != null && price != null
    ? monthlyForDown(term.monthly, term.months, base, down) : term?.monthly ?? null;
  const total = term && down != null && monthly != null ? contractTotal(down, monthly, term.months) : null;
  return { base, range, down, monthly, total };
}

export function selectedQuote(info: InstallmentInfo, price: number | null | undefined, choice: PlanChoice) {
  const plans = plansOf(info);
  const plan = plans[choice.plan] ?? plans[0];
  const terms = plan.terms ?? [];
  const term = terms[choice.term] ?? terms[0];
  return { plans, plan, terms, term, ...termQuote(plan, term, price, choice.desired) };
}

// Only store the customer's choice in this tab. Prices and payments always come from the latest response.
export interface PlanTarget { id: string; variantId: string | null; storage: string | null; type: "MODEL" | "UNIT" }
export const CHOICE_KEY = "dd-plan-choice-v1";
const TTL = 30 * 60 * 1000;

export function rememberPlan(target: PlanTarget, info: InstallmentInfo, choice: PlanChoice) {
  const plan = plansOf(info)[choice.plan];
  try {
    sessionStorage.setItem(CHOICE_KEY, JSON.stringify({
      id: target.id, variant: target.variantId, plan: choice.plan, label: plan.label, promo: plan.promo,
      months: plan.terms?.[choice.term]?.months ?? null, desired: choice.desired, expires: Date.now() + TTL,
    }));
  } catch { /* storage is optional */ }
}

export function forgetPlan() {
  try { sessionStorage.removeItem(CHOICE_KEY); } catch { /* blocked */ }
}

export function restorePlan(target: PlanTarget, info: InstallmentInfo): PlanChoice {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CHOICE_KEY) ?? "null");
    if (!saved) return initialChoice;
    const plan = plansOf(info)[saved.plan];
    const term = plan?.terms?.findIndex(t => t.months === saved.months) ?? -1;
    if (saved.id === target.id && saved.variant === target.variantId &&
        Number.isFinite(saved.expires) && saved.expires > Date.now() && saved.expires <= Date.now() + TTL &&
        Number.isInteger(saved.plan) && plan && saved.label === plan.label && saved.promo === plan.promo &&
        (term >= 0 || (!plan.terms?.length && saved.months === null)) &&
        (saved.desired === null || (Number.isSafeInteger(saved.desired) && saved.desired >= 0))) {
      return { plan: saved.plan, term: Math.max(0, term), desired: saved.desired };
    }
  } catch { /* corrupt or inaccessible storage */ }
  forgetPlan();
  return initialChoice;
}
