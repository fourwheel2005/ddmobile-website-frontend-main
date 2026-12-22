"use client";

import { SlidersHorizontal, RotateCcw, BatteryFull, BatteryMedium, BatteryLow, BatteryWarning, X } from "lucide-react";
import { hasActiveFilters, type Cond, type Facets, type ProductFilters, type BatteryBand } from "@/lib/productSearch";
import styles from "./store/Catalog.module.css";

const BATTERY_BANDS: { key: BatteryBand; label: string; icon: typeof BatteryFull }[] = [
  { key: "all", label: "ทั้งหมด", icon: BatteryMedium },
  { key: "gte90", label: "90% ขึ้นไป", icon: BatteryFull },
  { key: "b80to89", label: "80% - 89%", icon: BatteryLow },
  { key: "lt80", label: "ต่ำกว่า 80%", icon: BatteryWarning },
];

export const batteryLabel = (key: BatteryBand) => BATTERY_BANDS.find(b => b.key === key)?.label;

export default function ProductFilterPanel({
  cond, facets, filters, onChange, onClear, onDismiss, resultCount,
}: {
  cond: Cond;
  facets: Facets;
  filters: ProductFilters;
  onChange: (patch: Partial<ProductFilters>) => void;
  onClear: () => void;
  onDismiss?: () => void;
  resultCount: number;
}) {
  const isUsed = cond === "SECOND_HAND";
  const modelLabel = cond === "ACCESSORY" ? "ชนิดสินค้า" : "รุ่น";
  const toggleStorage = (s: string) => {
    const has = filters.storages.includes(s);
    onChange({ storages: has ? filters.storages.filter(x => x !== s) : [...filters.storages, s] });
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelTitle}>
        <h2 id="filter-title"><SlidersHorizontal size={18} /> ตัวกรองสินค้า</h2>
        {hasActiveFilters(filters) && <button onClick={onClear}><RotateCcw size={14} /> ล้างค่า</button>}
        {onDismiss && <button onClick={onDismiss} aria-label="ปิดตัวกรอง"><X size={20} /></button>}
      </div>
      <div className={styles.fields}>
        {facets.models.length > 0 && <label>
          {modelLabel}
          <select id="filter-model" aria-label={modelLabel} value={filters.model} onChange={e => onChange({ model: e.target.value })}>
            <option value="">ทุก{modelLabel}</option>
            {facets.models.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>}
        {isUsed && facets.grades.length > 0 && <label>
          เกรดสภาพ
          <select id="filter-grade" aria-label="เกรดสภาพ" value={filters.grade} onChange={e => onChange({ grade: e.target.value })}>
            <option value="">ทั้งหมด</option>
            {facets.grades.map(g => <option key={g} value={g}>เกรด {g}</option>)}
          </select>
        </label>}
        {facets.storages.length > 0 && <fieldset>
          <legend>ความจุ <small>เลือกได้หลายขนาด</small></legend>
          <div className={styles.sizes}>
            {facets.storages.map(s => <button key={s} aria-pressed={filters.storages.includes(s)} onClick={() => toggleStorage(s)}>{s}</button>)}
          </div>
        </fieldset>}
        {isUsed && <fieldset>
          <legend>สุขภาพแบตเตอรี่</legend>
          <div className={styles.battery}>
            {BATTERY_BANDS.map(({ key, label, icon: Icon }) => (
              <button key={key} aria-pressed={filters.battery === key} onClick={() => onChange({ battery: key })}>
                <Icon size={15} aria-hidden /> {label}
              </button>
            ))}
          </div>
        </fieldset>}
        <label>
          งบไม่เกิน (บาท)
          <input id="filter-price" type="number" inputMode="numeric" min={0} step={1} value={filters.maxPrice ?? ""}
            onChange={e => onChange({ maxPrice: e.target.value ? Math.max(0, e.target.valueAsNumber) : null })}
            placeholder="เช่น 20000" />
        </label>
      </div>
      {onDismiss && <div className={styles.apply}>
        <button onClick={onDismiss}>ดูผลลัพธ์ <span aria-live="polite">{resultCount} รายการ</span></button>
      </div>}
    </div>
  );
}
