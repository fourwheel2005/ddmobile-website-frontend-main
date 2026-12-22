"use client";

import Link from "next/link";
import Image from "next/image";
import { Scale, X, Smartphone } from "lucide-react";
import { useCompare, COMPARE_MAX } from "@/lib/useCompare";
import { stockImageLoader } from "@/lib/imageLoader";
import styles from "./store/Compare.module.css";

type Choice = { id: string; productName: string; imageUrl: string | null; storage?: string | null; color?: string | null };

export default function CompareBar({ catalog, loading }: { catalog: Choice[]; loading: boolean }) {
  const { ids, count, remove, clear } = useCompare();
  if (!count) return null;
  const chosen = ids.map(id => catalog.find(item => item.id === id));
  const ready = chosen.filter(Boolean).length >= 2;
  const text = `เปรียบเทียบ (${count}/${COMPARE_MAX})`;

  return (
    <section data-compare-bar className={styles.bar} aria-label="สินค้าที่เลือกเปรียบเทียบ">
      <div>
        <Scale className={styles.symbol} size={22} aria-hidden />
        <ul>
          {ids.map((id, i) => {
            const item = chosen[i];
            const name = item ? [item.productName, item.storage, item.color].filter(Boolean).join(" · ")
              : loading ? "กำลังโหลด…" : "ไม่พบสินค้า";
            return (
              <li key={id}>
                <button onClick={() => remove(id)} aria-label={`เอา ${name} ออกจากการเปรียบเทียบ`} title={`นำออก · ${name}`}>
                  {item?.imageUrl ? <Image src={item.imageUrl} loader={stockImageLoader} alt="" width={32} height={36} /> : <Smartphone size={18} />}
                  <span>{name}</span><X size={15} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
        <button className={styles.clear} onClick={clear}>ล้าง</button>
        {ready ? <Link className={styles.go} prefetch={false} href="/compare">{text}</Link>
          : <button className={styles.go} disabled>{text}</button>}
      </div>
    </section>
  );
}
