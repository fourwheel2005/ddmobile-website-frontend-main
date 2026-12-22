"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Smartphone, X } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { stockImageLoader } from "@/lib/imageLoader";
import { baht } from "@/lib/money";
import { isAvailableOption, itemStorages, relevanceScore, type SearchableItem } from "@/lib/productSearch";
import { useSavedProducts } from "@/lib/useSavedProducts";
import { reservedLabel } from "@/lib/commerce";
import SaveProductButton from "./SaveProductButton";
import StoreDialog from "./StoreDialog";
import styles from "./StorefrontNav.module.css";

type Item = SearchableItem & { imageUrl?: string | null; conditionLabel: string };

// A new model may store its colors only on the individual stock options.
function pickerItem(item: Item): Item {
  if (item.type !== "MODEL" || !item.options?.length) return item;
  const colors = item.options.filter(isAvailableOption).map(option => option?.color).filter(Boolean);
  return { ...item, color: [...new Set(colors)].join(" / ") || item.color };
}

export default function ProductPicker({ mode, close }: { mode: "search" | "saved"; close: () => void }) {
  const { ids, toggle } = useSavedProducts();
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const saved = mode === "saved";

  useEffect(() => {
    let current = true;
    getCatalog<Item>({ force: attempt > 0 }).then(
      list => { if (current) setCatalog(list.map(pickerItem)); },
      () => { if (current) setError(true); },
    );
    return () => { current = false; };
  }, [attempt]);

  const items = catalog ?? [];
  const term = query.trim().replaceAll("ไอโฟน", "iphone");
  const byId = new Map(items.map(item => [item.id, item]));
  const results = saved ? ids.map(id => byId.get(id)).filter((p): p is Item => !!p)
    : !term ? items : items.map(item => ({ item, score: relevanceScore(item, term) }))
      .filter(row => row.score > 0)
      .sort((a, b) => Number(!!a.item.sold) - Number(!!b.item.sold) || b.score - a.score)
      .map(row => row.item);

  return (
    <StoreDialog titleId="picker-title" onDismiss={close}>
      <div className={styles.heading}>
        <h2 id="picker-title">{saved ? "รายการที่ถูกใจ" : "ค้นหาสินค้า"}</h2>
        <button type="button" className={styles.icon} onClick={close} aria-label="ปิด"><X /></button>
      </div>
      {!saved && <label className={styles.field}>
        <Search size={20} aria-hidden />
        <input type="search" data-initial-focus aria-label="ค้นหารุ่น สี หรือความจุ" placeholder="ค้นหา iPhone รุ่น สี หรือความจุ"
          value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={event => {
            // A native search input otherwise consumes Escape to clear its text.
            if (event.key === "Escape" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              close();
            }
          }} />
      </label>}
      <div className={styles.results}>
        {error ? <div role="alert">โหลดสินค้าไม่สำเร็จ <button className="underline" onClick={() => {
          setError(false); setAttempt(n => n + 1);
        }}>ลองอีกครั้ง</button></div> : !catalog ? <p role="status">กำลังโหลดสินค้า…</p> : <>
          <p role="status" className="text-sm text-text-muted">
            {results.length ? `พบ ${results.length} รายการ` : saved ? (ids.length ? "ไม่มีเครื่องที่ยังอยู่ในรายการขาย" : "ยังไม่มีรายการที่ถูกใจ") : "ไม่พบสินค้า ลองค้นหาด้วยชื่อรุ่นอื่น"}
          </p>
          {results.map(item => (
            <div key={item.id} className={styles.result}>
              <Link href={`/products/${encodeURIComponent(item.id)}`} onClick={close} prefetch={false}>
                {item.imageUrl ? <Image src={item.imageUrl} width={56} height={56} loader={stockImageLoader} alt="" /> : <Smartphone />}
                <span><strong>{item.productName}</strong>
                  <small>{[item.conditionLabel, itemStorages(item).join(" / "), item.color].filter(Boolean).join(" · ")}</small>
                  <b>{item.sold ? "ขายแล้ว" : reservedLabel(item.stockState) || baht(item.minPrice, "สอบถามราคา")}</b>
                </span>
              </Link>
              <SaveProductButton id={item.id} name={item.productName} />
            </div>
          ))}
          {saved && ids.filter(id => !byId.has(id)).map(id => (
            <div key={id} className={styles.result}>สินค้านี้ไม่อยู่ในรายการขายแล้ว
              <button className="underline" onClick={() => toggle(id)}>นำออก</button>
            </div>
          ))}
        </>}
      </div>
      <Link className="btn-primary w-full" onClick={close} href="/products">ดูสินค้าทั้งหมด</Link>
    </StoreDialog>
  );
}
