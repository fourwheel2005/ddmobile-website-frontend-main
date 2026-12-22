"use client";

import { Heart } from "lucide-react";
import { useSavedProducts } from "@/lib/useSavedProducts";

export default function SaveProductButton({ id, name }: { id: string; name: string }) {
  const { ids, toggle } = useSavedProducts();
  const saved = ids.includes(id);
  return (
    <button type="button" aria-label={`ถูกใจ ${name}`} aria-pressed={saved}
      onClick={() => toggle(id)}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-white/95 text-text-heading shadow-sm transition-colors hover:bg-yellow-muted aria-pressed:text-price">
      <Heart size={20} fill={saved ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}
