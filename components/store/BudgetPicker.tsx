"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import type { InstInfo } from "@/lib/installment";
import { baht } from "@/lib/money";
import { available, type HomeItem } from "./FeaturedPhones";
import StoreDialog from "./StoreDialog";

export function withinBudget(plan: InstInfo | null | undefined, deposit: number, month: number) {
  return plan?.down != null && plan.monthly != null && plan.down <= deposit && plan.monthly <= month;
}

export default function BudgetPicker({ items, instFor, loading, close, detailHref }: {
  items: HomeItem[];
  instFor: (item: HomeItem) => InstInfo | null;
  loading: boolean;
  close: () => void;
  detailHref?: (id: string) => string;
}) {
  const plans = useMemo(() => items.filter(available).map(item => ({ item, plan: instFor(item) }))
    .filter(({ plan }) => plan?.down != null && plan.monthly != null), [items, instFor]);
  const [down, setDown] = useState<number | "">(10000);
  const [monthly, setMonthly] = useState<number | "">(3000);
  const matches = plans.filter(({ plan }) => down !== "" && monthly !== "" && withinBudget(plan, down, monthly));
  const maxFor = (key: "down" | "monthly", min: number) =>
    Math.ceil(plans.reduce((max, { plan }) => Math.max(max, plan?.[key] ?? 0), min) / 100) * 100;

  return (
    <StoreDialog titleId="budget-title" onDismiss={close}>
      <div className="mb-4 flex items-center justify-between">
        <h2 id="budget-title" className="text-2xl font-bold">เลือกรุ่นตามงบ</h2>
        <button className="grid size-11 place-items-center rounded-full bg-bg-subtle" aria-label="ปิด" onClick={close}><X /></button>
      </div>
      {loading ? <p role="status">กำลังโหลดแผนผ่อน…</p> : !plans.length ?
        <p role="status">ยังไม่มีข้อมูลแผนผ่อนที่ใช้เทียบงบได้ ลองดูรุ่นและราคาในหน้าสินค้า</p> : <>
        <div className="grid gap-3 rounded-xl bg-bg-subtle p-4">
          {([
            ["เงินดาวน์ไม่เกิน", down, setDown, maxFor("down", 10000)],
            ["ค่างวดต่อเดือนไม่เกิน", monthly, setMonthly, maxFor("monthly", 4000)],
          ] as const).map(([text, value, update, max]) =>
            <div key={text} className="grid gap-1">
              <label className="flex flex-wrap items-center justify-between gap-1">
                {text}
                <span className="flex items-center gap-1 rounded-lg border border-border-default bg-white px-2 font-bold">
                  ฿
                  <input type="text" inputMode="numeric" maxLength={8} value={value} aria-label={`${text} (บาท)`}
                    className="min-h-10 w-[5.5rem] text-right text-base"
                    onFocus={event => event.currentTarget.select()}
                    onChange={event => {
                      const raw = event.target.value.replace(/[,\s฿]/g, "");
                      if (/^\d*$/.test(raw)) update(raw ? Number(raw) : "");
                    }} />
                </span>
              </label>
              <input type="range" min={0} max={Math.max(max, Number(value))} step={1} value={Number(value)}
                className="min-h-6 w-full accent-[#191919]" aria-label={text} aria-valuetext={baht(Number(value))}
                onChange={event => update(event.target.valueAsNumber)} />
            </div>)}
        </div>
        <div className="my-3 flex items-center justify-between">
          <strong role="status">พบ {matches.length} รายการ</strong>
          <button className="text-sm underline" onClick={() => { setDown(10000); setMonthly(3000); }}>ล้างตัวกรอง</button>
        </div>
        <div className="max-h-[35dvh] overflow-auto">
          {down === "" || monthly === "" ? <p>กรอกงบเงินดาวน์และค่างวดให้ครบ</p>
            : !matches.length && <p>ลองเพิ่มงบเงินดาวน์หรือค่างวดต่อเดือน</p>}
          {matches.map(({ item, plan }) => (
            <Link key={item.id} href={detailHref?.(item.id) ?? `/products/${encodeURIComponent(item.id)}`} onClick={close} prefetch={false}
              className="flex items-center justify-between border-t border-border-default py-3 hover:bg-yellow/10">
              <div>
                <strong>{item.productName}</strong>
                <span className="ml-2 text-sm text-text-muted">{[item.conditionLabel, item.storage, item.color].filter(Boolean).join(" · ")}</span>
                <p className="text-sm">ดาวน์ {baht(plan?.down)} · ผ่อน {baht(plan?.monthly)}/เดือน</p>
              </div>
              <ChevronRight className="shrink-0" size={18} />
            </Link>
          ))}
        </div>
        <p className="mt-3 text-sm text-text-muted">เทียบจากแผนผ่อนเริ่มต้นของแต่ละรายการ ยอดจริงขึ้นอยู่กับตัวเลือกและระยะเวลาผ่อน</p>
      </>}
      <Link href="/products" className="btn-primary mt-4 w-full" onClick={close}>ดูสินค้าทั้งหมด</Link>
    </StoreDialog>
  );
}
