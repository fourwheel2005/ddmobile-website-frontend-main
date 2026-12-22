"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Smartphone, X } from "lucide-react";
import { stockImageLoader } from "@/lib/imageLoader";
import { baht } from "@/lib/money";
import { catalogQuery, catalogSuggestions, type SearchableItem } from "@/lib/productSearch";
import { reservedLabel } from "@/lib/commerce";
import styles from "./Catalog.module.css";

type Item = SearchableItem & { conditionLabel: string; imageUrl: string | null };

function Highlight({ text, query }: { text: string; query: string }) {
  const q = catalogQuery(query);
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? text : <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export default function CatalogSearch({ items, displayed, value, onChange, detailHref }: {
  items: Item[];
  displayed: Item[];
  value: string;
  onChange: (value: string) => void;
  detailHref: (id: string) => string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const suggestions = useMemo(() => open ? catalogSuggestions(items, displayed, value) : [], [open, items, displayed, value]);
  const expanded = suggestions.length > 0;
  const active = expanded && cursor >= 0 && cursor < suggestions.length;
  const dismiss = () => { setOpen(false); setCursor(-1); };

  return (
    <div className={styles.search} onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) dismiss();
    }}>
      <Search size={21} aria-hidden />
      <input id="catalog-search" ref={input} type="text" role="combobox" autoComplete="off" enterKeyHint="search"
        aria-label="ค้นหาสินค้า" placeholder="ค้นหารุ่น ความจุ หรือยี่ห้อ" value={value}
        aria-autocomplete="list" aria-expanded={expanded} aria-controls="catalog-matches"
        aria-activedescendant={active ? `catalog-choice-${cursor}` : undefined}
        onChange={e => { onChange(e.target.value); setCursor(-1); setOpen(true); }}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" || e.key === "Enter") {
            e.preventDefault();
            if (e.key === "Enter" && active) router.push(detailHref(suggestions[cursor].id));
            dismiss();
            input.current?.blur();
          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!expanded) { setOpen(true); return; }
            const next = e.key === "ArrowDown" ? (cursor + 1) % suggestions.length
              : cursor <= 0 ? suggestions.length - 1 : cursor - 1;
            setCursor(next);
            document.getElementById(`catalog-choice-${next}`)?.scrollIntoView({ block: "nearest" });
          }
        }} />
      {value ? <button type="button" aria-label="ล้างคำค้นหา" onClick={() => {
        onChange(""); input.current?.focus(); dismiss();
      }}><X size={19} /></button> : <kbd aria-hidden>/</kbd>}
      <div className={styles.matches} role="listbox" id="catalog-matches" aria-label="สินค้าแนะนำจากคำค้น" hidden={!expanded}>
        {suggestions.map((item, i) => (
          <Link key={item.id} tabIndex={-1} id={`catalog-choice-${i}`} role="option" aria-selected={i === cursor}
            href={detailHref(item.id)} onMouseDown={e => e.preventDefault()} onClick={dismiss} prefetch={false}>
            {item.imageUrl ? <Image src={item.imageUrl} loader={stockImageLoader} alt="" width={42} height={42} /> : <Smartphone size={26} />}
            <span><strong><Highlight text={item.productName} query={value} /></strong>
              <small>{[item.conditionLabel, item.storage, item.color].filter(Boolean).join(" · ")}</small>
            </span>
            <b>{item.sold ? "ขายแล้ว" : reservedLabel(item.stockState) || baht(item.minPrice, "สอบถามราคา")}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}
