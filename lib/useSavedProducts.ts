"use client";
import { useSyncExternalStore } from "react";

const KEY = "dd-saved-products";
type StorageAccess = () => Pick<Storage, "getItem" | "setItem">;
const empty: readonly string[] = [];

export function createSavedProducts(storage: StorageAccess) {
  const listeners = new Set<() => void>();
  let ids: readonly string[] | undefined;
  function snapshot(): readonly string[] {
    if (ids) return ids;
    try {
      const saved: unknown = JSON.parse(storage().getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) {
        ids = [...new Set(saved.filter((id): id is string => typeof id === "string" && !!id.trim()))];
      }
    } catch { /* Private mode or malformed data. */ }
    return ids ??= empty;
  }
  return {
    snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    toggle(id: string) {
      const prev = snapshot();
      ids = prev.includes(id) ? prev.filter(value => value !== id) : [id, ...prev];
      try { storage().setItem(KEY, JSON.stringify(ids)); } catch { /* Retain in memory. */ }
      listeners.forEach(listener => listener());
    },
  };
}

const saved = createSavedProducts(() => window.sessionStorage);
export function useSavedProducts() {
  const ids = useSyncExternalStore(saved.subscribe, saved.snapshot, () => empty);
  return { ids, toggle: saved.toggle };
}
