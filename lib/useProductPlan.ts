"use client";
import { useEffect, useState } from "react";
import api from "./api";
import type { InstallmentInfo } from "@/components/InstallmentBox";
import { initialChoice, forgetPlan, rememberPlan, restorePlan, type PlanChoice, type PlanTarget } from "./planChoice";

interface LoadedPlan {
  key: string;
  info: InstallmentInfo | null;
  choice: PlanChoice;
  failed?: boolean;
}

export function useProductPlan(target: PlanTarget | null) {
  const [loaded, setLoaded] = useState<LoadedPlan | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { id, variantId = null, storage = null, type } = target ?? {};
  const key = JSON.stringify([type, id, variantId, storage, attempt]);
  // Hide the previous quote synchronously, even before the next request starts.
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    if (!type || !id) return;
    const controller = new AbortController();
    const { signal } = controller;
    const request = type === "UNIT"
      ? api.get<InstallmentInfo>(`/installment/serial/${encodeURIComponent(id)}`, { signal })
      : api.get<InstallmentInfo>("/installment/model", {
        params: { productId: id, storage: storage ?? "", ...(variantId ? { variantId } : {}) }, signal,
      });
    request.then(({ status, data }) => {
      if (signal.aborted) return;
      const info = status !== 204 && data && (data.downPayment != null || data.terms?.length || data.plans?.length)
        ? data : null;
      if (!info) forgetPlan();
      setLoaded({ key, info, choice: info ? restorePlan({ id, type, variantId, storage }, info) : initialChoice });
    }).catch(() => {
      if (!signal.aborted) setLoaded({ key, info: null, choice: initialChoice, failed: true });
    });
    return () => controller.abort();
  }, [id, type, storage, variantId, key]);

  function select(choice: PlanChoice) {
    if (!target || !current?.info) return;
    rememberPlan(target, current.info, choice);
    setLoaded({ ...current, choice });
  }
  return {
    info: current?.info ?? null, choice: current?.choice ?? initialChoice, select,
    loading: !!target && !current, failed: !!current?.failed, retry: () => setAttempt(n => n + 1),
  };
}
