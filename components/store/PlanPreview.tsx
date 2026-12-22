"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { SERVICES } from "@/lib/services";
import { getCatalog } from "@/lib/catalog";
import { baht } from "@/lib/money";
import { isAvailableOption } from "@/lib/productSearch";
import { rememberPlan, type PlanTarget } from "@/lib/planChoice";
import { useProductPlan } from "@/lib/useProductPlan";
import type { InstInfo } from "@/lib/installment";
import { available, type HomeItem } from "./FeaturedPhones";
import InstallmentBox from "../InstallmentBox";
import BudgetPicker from "./BudgetPicker";
import styles from "./Plan.module.css";

type Device = Omit<HomeItem, "options"> & {
  options?: ({ variantId: string; price: number | null; quantity: number; color: string | null; storage: string | null })[] | null;
  grade?: string | null;
  avgBatteryHealth?: number | null;
};

type Option = PlanTarget & { name: string; price: number | null; key: string };

function choices(items: Device[]) {
  const result: Option[] = [];
  for (const item of items.filter(available).sort((a, b) => (b.minPrice ?? 0) - (a.minPrice ?? 0))) {
    const { id, type } = item;
    if (type !== "MODEL" && type !== "UNIT") continue;
    const variants = type === "MODEL" ? item.options?.filter(isAvailableOption) ?? [] : [null];
    for (const v of variants) {
      const storage = v ? v.storage : item.storage ?? null;
      const variantId = v?.variantId ?? null;
      const name = [item.productName, storage, v ? v.color : item.color, item.conditionLabel,
        item.grade && `เกรด ${item.grade}`, item.avgBatteryHealth != null && `แบต ${item.avgBatteryHealth}%`].filter(Boolean).join(" · ");
      result.push({ id, type, variantId, storage, price: v ? v.price : item.minPrice ?? null, name, key: JSON.stringify([id, variantId]) });
    }
  }
  return result;
}

export default function PlanPreview({ instFor, rateReady }: {
  instFor: (item: HomeItem) => InstInfo | null; rateReady: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [items, setItems] = useState<Device[] | null>(null);
  const [budget, setBudget] = useState(false);
  useEffect(() => {
    let alive = true;
    getCatalog<Device>().then(data => { if (alive) setItems(data); })
      .catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, []);

  const options = useMemo(() => choices(items ?? []), [items]);
  const id = params.get("product");
  const variant = params.get("variant");
  const current = id ? options.find(o => o.id === id && (!variant || variant === o.variantId)) : options[0];
  const { info, loading, failed, retry, select, choice } = useProductPlan(current ?? null);

  const choose = (option: Option) => {
    const url = new URL(window.location.href);
    url.searchParams.set("product", option.id);
    if (option.variantId) url.searchParams.set("variant", option.variantId);
    else url.searchParams.delete("variant");
    window.history.replaceState(null, "", url);
  };

  function detailUrl(option: Option) {
    const query = new URLSearchParams();
    const back = params.get("returnTo");
    if (back && /^\/products(?:\?|$)/.test(back)) query.set("returnTo", back);
    if (option.variantId) query.set("variant", option.variantId);
    return `/products/${encodeURIComponent(option.id)}${query.size ? "?" + query : ""}`;
  }

  return (
    <section id="plan-preview" className={styles.preview}>
      <nav aria-label="เส้นทางหน้า"><Link href="/">หน้าหลัก</Link><ChevronRight size={14} /> ผ่อนสินค้า</nav>
      <div className={styles.intro}>
        <strong>ตัวอย่างการคำนวณ</strong>
        <h1>วางแผนผ่อน<br />ก่อนเลือกเครื่อง</h1>
        <p>เลือกดูแต่ละรุ่นเพื่อเทียบเงินที่ต้องเตรียมวันแรก ค่างวดต่อเดือน และยอดรวมเมื่อผ่อนครบ</p>
        <div>
          <button type="button" aria-haspopup="dialog" onClick={e => { e.currentTarget.focus(); setBudget(true); }}>
            เลือกรุ่นตามงบ <ArrowRight size={18} />
          </button>
          <a href="#installment-steps">ดูขั้นตอนการผ่อน <ChevronDown size={17} /></a>
        </div>
        <aside className={styles.manual}>
          <b>ทราบรุ่นที่ต้องการแล้ว?</b>
          <Link href={SERVICES.INSTALLMENT.href}>ยื่นผ่อนโดยระบุรุ่นเอง <ArrowRight size={16} /></Link>
        </aside>
      </div>
      {budget && <BudgetPicker items={items ?? []} instFor={instFor} loading={!items || !rateReady} close={() => setBudget(false)} />}
      <div className={styles.selector}>
        <label htmlFor="preview-product">เลือกรุ่นเพื่อคำนวณเงินดาวน์</label>
        {!items ? <p role="status">กำลังโหลดสินค้า…</p> : !options.length ? (
          <p>ยังไม่มีสินค้าให้คำนวณ <Link className="underline" href="/products">ดูสินค้าทั้งหมด</Link></p>
        ) : (
          <select id="preview-product" value={current?.key ?? ""} onChange={e => {
            const option = options.find(o => o.key === e.target.value);
            if (option) choose(option);
          }}>
            {!current && <option value="" disabled>ไม่พบเครื่องเดิม กรุณาเลือกใหม่</option>}
            {options.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}
          </select>
        )}
        {current && <>
          <div className={styles.cost}>ราคาซื้อสด <b>{baht(current.price, "สอบถามราคา")}</b></div>
          {loading ? <p role="status">กำลังโหลดแผนผ่อน…</p> : failed ? (
            <p role="alert">โหลดแผนผ่อนไม่สำเร็จ <button className="underline" onClick={retry}>ลองอีกครั้ง</button></p>
          ) : info ? (
            <InstallmentBox key={current.key} info={info} price={current.price} preview choice={choice} onChange={select}
              onConfirm={() => {
                rememberPlan(current, info, choice);
                router.push(detailUrl(current) + "#installment-box");
              }} />
          ) : <p>ยังไม่มีแผนผ่อนสำหรับเครื่องนี้ <Link className="underline" href={detailUrl(current)}>ดูรายละเอียดเครื่อง</Link></p>}
          {info && !loading && !failed && <p className={styles.next}>ยืนยันแผนนี้ที่หน้าสินค้า แล้วแนบบัตรประชาชนเพื่อยื่นผ่อน</p>}
        </>}
      </div>
    </section>
  );
}
