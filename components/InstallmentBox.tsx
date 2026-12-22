"use client";
import { useId, useState } from "react";
import { baht } from "@/lib/money";
import { initialChoice, selectedQuote, termQuote, type PlanChoice } from "@/lib/planChoice";
import styles from "./store/Plan.module.css";
import { Sparkles, CreditCard, FileText, CheckCircle2, IdCard, ArrowRight, Plus, Minus, ChevronUp, Pencil, TrendingDown } from "lucide-react";
import { MAX_DOWN_PERCENT, contractTotal, priceDownCap, quickDowns, stepDown } from "@/lib/installment";

/** down = ดาวน์เฉพาะงวดนี้ (ร้านตั้งจาก Stock FIX-200) · null/ไม่มี = ใช้ดาวน์ของแผน */
export interface InstallmentTerm { months: number; monthly: number; down?: number | null; }
/** หนึ่งแผนผ่อน (ปุ่มเลือก) — ดาวน์ 1 ค่า + งวดหลายช่วง + โปรโม */
export interface InstallmentPlanOption {
  label: string | null;
  down: number | null;
  promo: string | null;
  terms: InstallmentTerm[];
}
export interface InstallmentInfo {
  kind: string;
  downPayment: number | null;   // = แผนแรก (back-compat)
  terms: InstallmentTerm[];      // = งวดของแผนแรก (back-compat)
  note: string | null;
  plans?: InstallmentPlanOption[] | null;   // แผนหลายแบบ (ปุ่มเลือก) — มีอย่างน้อย 1 แผนเมื่อมีข้อมูลผ่อน
  // FIX-217: โปรจาก Stock — plans เป็นแผนโปรแล้ว · originalPlans = ดาวน์/ผ่อนปกติ (ลำดับแผน/งวดตรงกัน)
  promoName?: string | null;
  promoEndsAt?: string | null;
  originalPlans?: InstallmentPlanOption[] | null;
}

/** ดาวน์/ค่างวดปกติ (ก่อนโปร) ของงวดเดียวกัน — null = ไม่มีโปร หรือหาคู่ไม่เจอ */
export function originalQuote(info: InstallmentInfo, planIndex: number, months: number | undefined) {
  if (!info.promoName || months == null) return null;
  const plan = info.originalPlans?.[planIndex];
  const t = plan?.terms?.find((x) => x.months === months);
  if (!plan || !t) return null;
  return { down: t.down != null ? t.down : plan.down, monthly: t.monthly };
}

/** แผนที่ลูกค้าเลือกตอนกด "ยืนยันผ่อนเครื่องนี้" — ส่งต่อเป็น snapshot ในคำขอผ่อน */
export interface InstallmentSelection {
  planLabel: string | null;   // ชื่อแผน (+ โปรโมชัน) ถ้ามี
  downPayment: number | null;
  months: number | null;
  monthly: number | null;
}

const fmt = (n: number) => n.toLocaleString("th-TH");

/**
 * กล่องผ่อน: แสดง เงินดาวน์ + ค่างวดต่อเดือน (เลือกแผน/จำนวนงวดได้)
 * ปุ่ม "ยืนยันผ่อนเครื่องนี้" → onConfirm(แผนที่เลือก) — หน้าสินค้าเปิดฟอร์มแนบบัตรประชาชน แล้วค่อยส่งเข้า LINE
 * (ลิงก์ LINE แนบรูปบัตรไม่ได้ จึงต้องอัปโหลดเข้าระบบร้านก่อน)
 *
 * เพิ่มดาวน์เอง: ลูกค้ากรอกยอดดาวน์ที่ต้องการ (ดาวน์ของแผน – 70% ของราคา) → ค่างวดทุกช่วงคำนวณใหม่ทันที
 * ดอกเท่าเดิม ห้ามลด: ส่วนที่ดาวน์เพิ่มหักเฉลี่ยออกจากค่างวด ยอดผ่อนจบไม่น้อยกว่าเดิม (lib/installment.ts#monthlyForDown)
 * · ต้องมีราคาเครื่อง (price) ถึงจะเปิดให้เพิ่มดาวน์ (ใช้หาเพดาน 70%)
 */
export default function InstallmentBox({ info, price, onConfirm, choice, onChange, preview = false }: {
  choice?: PlanChoice;
  onChange?: (choice: PlanChoice) => void;
  preview?: boolean;
  info: InstallmentInfo;
  price?: number | null;
  onConfirm: (sel: InstallmentSelection) => void;
}) {
  const [local, setLocal] = useState(initialChoice);
  const active = choice ?? local;
  const update = onChange ?? setLocal;
  const { plan: planSel, term: sel, desired } = active;
  const { plans, plan, terms, term, range, base: baseDown, down, monthly, total } = selectedQuote(info, price, active);
  const [editing, setEditing] = useState(true);
  const [draft, setDraft] = useState("");          // ข้อความระหว่างพิมพ์ (โฟกัสอยู่) — นอกนั้นช่องโชว์ดาวน์ที่ใช้จริงของงวดนี้
  const [focused, setFocused] = useState(false);
  const inputId = useId();
  const original = originalQuote(info, planSel, term?.months);
  const quoteFor = (t: InstallmentTerm) => termQuote(plan, t, price, desired);
  const extra = baseDown != null && down != null ? down - baseDown : 0;
  const perMonthSaved = term && monthly != null ? term.monthly - monthly : 0;
  const rounding = term && baseDown != null && total != null
    ? total - contractTotal(baseDown, term.monthly, term.months) : 0;

  const planLabel = (p: InstallmentPlanOption, i: number) =>
    p.label?.trim() || (p.down != null ? `ดาวน์ ${baht(p.down)}` : `แผน ${i + 1}`);

  const pickPlan = (i: number) => update({ ...active, plan: i, term: 0 });   // เปลี่ยนแผน → รีเซ็ตงวดเป็นช่วงแรก

  /** ตั้งยอดดาวน์ที่ขอ (ปุ่ม/ช่องกรอก) — null = ดาวน์ปกติ · เกินเพดานเก็บเป็นเพดาน (เพดาน = 70% ของราคา) */
  const setDesired = (value: number | null) => update({ ...active, desired: value });
  const applyDown = (v: number | null) => {
    if (!range || v == null || !Number.isFinite(v)) { setDesired(null); return; }
    setDesired(Math.min(range.max, Math.max(0, Math.round(v))));
  };
  const typed = Number(draft.replace(/[^\d]/g, ""));
  const draftHint = !range || !focused || draft === "" ? null
    : typed < range.min ? `ดาวน์ขั้นต่ำ ${baht(range.min)}`
    : typed > range.max ? `ดาวน์ได้สูงสุด ${baht(range.max)}${price != null && range.max === priceDownCap(price) ? ` (${MAX_DOWN_PERCENT}% ของราคาเครื่อง)` : ""}`
    : null;

  const confirm = () => {
    // ลูกค้าเพิ่มดาวน์เอง → แนบแผนเดิมของร้านไว้หน้าสุด (แอดมินเห็นที่มาของตัวเลข · ตัด 100 ตัวไม่หาย)
    const custom = extra > 0 && term && baseDown != null
      ? `ดาวน์เพิ่มเอง (แผนร้าน ดาวน์ ${baht(baseDown)} · ${baht(term.monthly)}x${term.months}ด.)` : null;
    const label = [custom, plans.length > 1 ? planLabel(plan, planSel) : null, plan.promo].filter(Boolean).join(" · ");
    onConfirm({
      planLabel: label ? label.slice(0, 100) : null,
      downPayment: down ?? null,
      months: term?.months ?? null,
      monthly: monthly ?? null,
    });
  };

  return (
    <section id="installment-box" aria-labelledby={`${inputId}-heading`} className={styles.box}>
      <h2 id={`${inputId}-heading`} className={styles.heading}>
        <CreditCard size={19} /> {preview ? "คำนวณแผนผ่อนตัวอย่าง" : "คำนวณแผนผ่อน"}
      </h2>
      <div className={styles.content}>
        {info.promoName && (
          <div className="mb-4 rounded-xl border border-price/30 bg-price/5 px-3 py-2 text-xs">
            <span className="mr-1.5 inline-flex items-center gap-1 rounded-full bg-price px-2 py-0.5 font-bold text-white">
              <Sparkles size={11} /> โปรพิเศษ
            </span>
            <span className="font-semibold text-text-heading">{info.promoName}</span>
            {original && (original.down !== baseDown || original.monthly !== term?.monthly) && (
              <p className="mt-1 text-text-muted">
                ราคาปกติงวดนี้: ดาวน์ <span className="line-through">{baht(original.down)}</span>
                {" · "}<span className="line-through">{baht(original.monthly)}</span>/เดือน · ราคาโปรมีกำหนดเวลา
              </p>
            )}
          </div>
        )}
        {/* เลือกแผนผ่อน (ถ้ามีหลายแผน) — ตั้งจากร้าน (Stock) */}
        {plans.length > 1 && (
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold text-text-heading">เลือกแผนผ่อน</p>
            <div className="flex flex-wrap gap-2">
              {plans.map((p, i) => (
                <button
                  key={i}
                  aria-pressed={i === planSel}
                  onClick={() => pickPlan(i)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    i === planSel ? "border-yellow bg-yellow/15 ring-2 ring-yellow text-text-heading" : "border-border-default text-text-body hover:border-text-muted"
                  }`}
                >
                  {planLabel(p, i)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ดาวน์ | ค่างวด — 2 การ์ดเท่ากัน โครง 3 แถวเหมือนกัน (หัวข้อ · ตัวเลข · บรรทัดรอง) */}
        <div className={styles.stats}>
          <div className={styles.stat}>
            <p className={styles.label}>เงินดาวน์</p>
            <p className={styles.value}>{baht(down)}</p>
            <div className="mt-2 flex min-h-8 items-center">
              {range ? (
                <button
                  type="button"
                  onClick={() => setEditing(!editing)}
                  aria-label={editing ? "ย่อช่องกรอกเงินดาวน์" : "แก้ไขเงินดาวน์"}
                  aria-expanded={editing}
                  aria-controls={`${inputId}-panel`}
                  className={`inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition ${
                    editing || extra > 0
                      ? "border-yellow bg-yellow/20 text-text-heading"
                      : "border-yellow/60 bg-white text-yellow-text hover:border-yellow hover:bg-yellow/10"
                  }`}
                >
                  {editing ? <ChevronUp size={13} /> : extra > 0 ? <Pencil size={12} /> : <Plus size={13} />}
                  {editing ? "ย่อช่องกรอก" : extra > 0 ? "แก้ไขดาวน์" : "เพิ่มดาวน์"}
                </button>
              ) : (
                <span className="text-xs text-text-muted">ดาวน์ขั้นต่ำของแผน</span>
              )}
            </div>
          </div>

          <div className={styles.stat}>
            <p className={styles.label}>ค่างวด / เดือน</p>
            {term && monthly != null ? (
              <p className={styles.value}>{baht(monthly)}</p>
            ) : (
              <p className="mt-1 text-lg font-semibold text-text-muted">สอบถามแอดมิน</p>
            )}
            <div className="mt-2 flex min-h-8 items-center">
              {term && (perMonthSaved > 0 ? (
                <span className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full bg-success-bg px-3 text-xs font-semibold text-success-text">
                  <TrendingDown size={13} /> ลดลง {baht(perMonthSaved)}
                </span>
              ) : (
                <span className="inline-flex min-h-8 items-center whitespace-nowrap rounded-full bg-bg-subtle px-3 text-xs font-semibold text-text-body">
                  × {term.months} เดือน
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* แผงกรอกดาวน์ที่ต้องการ */}
        {editing && range && (
          <div id={`${inputId}-panel`} className={styles.editor}>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={inputId} className="text-sm font-bold text-text-heading">เงินดาวน์ที่ต้องการ</label>
              <span className="text-[11px] tabular-nums text-text-muted">{baht(range.min)} – {baht(range.max)}</span>
            </div>

            {/* − [ ฿ ยอด ] + — ปุ่มสองข้างขนาดเท่ากัน ช่องกลางตัวเลขใหญ่ */}
            <div className="mt-3 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
              <button
                type="button"
                onClick={() => applyDown(stepDown(down ?? range.min, -1, range))}
                disabled={(down ?? range.min) <= range.min}
                aria-label="ลดเงินดาวน์ 500 บาท"
                className="flex h-12 w-full items-center justify-center rounded-xl border border-border-default bg-white text-text-heading transition hover:border-yellow hover:bg-yellow/10"
              >
                <Minus size={18} />
              </button>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-text-muted">฿</span>
                <input
                  id={inputId}
                  inputMode="numeric"
                  enterKeyHint="done"
                  autoComplete="off"
                  value={focused ? draft : down != null ? fmt(down) : ""}
                  onFocus={(e) => { setDraft(down != null ? fmt(down) : ""); setFocused(true); e.target.select(); }}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 7);
                    setDraft(digits ? fmt(Number(digits)) : "");
                    // คำนวณสดเมื่ออยู่ในช่วง · นอกช่วง (กำลังพิมพ์ "5" → "5000") รอบีบตอนออกจากช่อง
                    const n = Number(digits);
                    if (digits && n >= range.min && n <= range.max) setDesired(n);
                  }}
                  onBlur={() => { setFocused(false); applyDown(draft === "" ? null : typed); }}
                  onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                  aria-describedby={`${inputId}-hint`}
                  aria-invalid={!!draftHint}
                  className={styles.input}
                />
              </div>
              <button
                type="button"
                onClick={() => applyDown(stepDown(down ?? range.min, 1, range))}
                disabled={(down ?? range.min) >= range.max}
                aria-label="เพิ่มเงินดาวน์ 500 บาท"
                className="flex h-12 w-full items-center justify-center rounded-xl border border-border-default bg-white text-text-heading transition hover:border-yellow hover:bg-yellow/10"
              >
                <Plus size={18} />
              </button>
            </div>

            {/* ปุ่มลัด — กริดเท่ากันทุกช่อง */}
            {(() => {
              const qs = quickDowns(range);
              return (
                <div className={styles.quick} style={{ gridTemplateColumns: `repeat(${qs.length}, minmax(0, 1fr))` }}>
                  {qs.map((v, i) => {
                    const pressed = down === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => applyDown(i === 0 ? null : v)}
                        aria-pressed={pressed}
                        className={`flex min-h-11 flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition ${
                          pressed ? "border-yellow bg-yellow/15 ring-2 ring-yellow" : "border-border-default hover:border-text-muted"
                        }`}
                      >
                        <span className="text-[10px] leading-tight text-text-muted">
                          {i === 0 ? "ดาวน์ปกติ" : i === qs.length - 1 ? "สูงสุด" : "ดาวน์"}
                        </span>
                        <span className="text-xs font-bold tabular-nums leading-tight text-text-heading sm:text-sm">{fmt(v)}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            <p id={`${inputId}-hint`} className={styles.hint} data-error={!!draftHint}>
              {draftHint ?? (extra > 0 ? `เพิ่มเงินดาวน์ ${baht(extra)} หักเฉลี่ยจากค่างวด ดอกเบี้ยเท่าเดิม`
                : "กรอกเงินดาวน์เพื่อคำนวณค่างวดอัตโนมัติ")}
            </p>
          </div>
        )}

        {/* เลือกจำนวนงวด (ถ้ามีหลายช่วง) */}
        {terms.length > 1 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-text-heading">เลือกจำนวนงวด</p>
            <div className="flex flex-wrap gap-2">
              {terms.map((t, i) => {
                // ค่างวดของงวดนั้นตามดาวน์ที่ลูกค้าเลือก · ดาวน์ต่างจากที่โชว์อยู่ (ร้านตั้งดาวน์รายงวด) → บอกไว้ในปุ่ม
                const q = quoteFor(t);
                return (
                  <button
                    key={i}
                    aria-pressed={i === sel}
                    onClick={() => update({ ...active, term: i })}
                    className={`rounded-xl border px-3 py-2 text-sm tabular-nums transition ${
                      i === sel ? "border-yellow ring-2 ring-yellow text-text-heading" : "border-border-default text-text-body hover:border-text-muted"
                    }`}
                  >
                    {t.months} เดือน · {baht(q.monthly)}
                    {q.down != null && q.down !== down && (
                      <span className="ml-1 text-xs text-text-muted">· ดาวน์ {baht(q.down)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {total != null && term ? (
          <>
            <div className={styles.total}>
              รวมเงินดาวน์และค่างวด <output aria-live="polite">{baht(total)}</output>
            </div>
            <p className={styles.summary}>
              ดาวน์ <b>{baht(down)}</b> แล้วผ่อน <b>{baht(monthly)}</b> × {term.months} เดือน
            </p>
            {rounding > 0 && <p className={styles.hint}>ปัดค่างวดขึ้นเป็นบาทเต็ม ยอดรวมจึงสูงกว่าแผนเดิม {baht(rounding)}</p>}
            {extra > 0 && <p className={styles.hint}>แอดมินยืนยันยอดจริงอีกครั้งในแชท</p>}
          </>
        ) : <p className={styles.hint}>ข้อมูลแผนยังไม่ครบ กรุณาสอบถามยอดกับแอดมิน</p>}

        {/* โปรโมชันพิเศษ (ของแผนที่เลือก) */}
        {plan.promo && plan.promo !== info.promoName && (   /* ชื่อโปร Stock โชว์ด้านบนแล้ว */
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-pink-50 px-4 py-3 text-sm font-semibold text-pink-700">
            <Sparkles size={16} className="flex-shrink-0" /> {plan.promo}
          </div>
        )}

        {/* เอกสารที่ใช้ + จุดเด่น */}
        <div className="mt-4 rounded-xl border border-border-default bg-white p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-text-heading">
            <FileText size={15} className="text-yellow-hover" /> เอกสารที่ใช้ผ่อน
          </p>
          <p className="flex items-center gap-2 text-sm text-text-body">
            <IdCard size={18} className="flex-shrink-0 text-success-text" /> ใช้<span className="font-bold text-text-heading">บัตรประชาชนใบเดียว</span>เท่านั้น
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {["อนุมัติไวใน 1 วัน", "ไม่ต้องใช้บัตรเครดิต", "อาชีพไหนก็ผ่อนได้"].map((b) => (
              <span key={b} className="inline-flex items-center gap-1 rounded-full bg-bg-subtle px-2.5 py-1 text-[11px] font-medium text-text-body">
                <CheckCircle2 size={11} className="text-success-text" /> {b}
              </span>
            ))}
          </div>
        </div>

        <button type="button" onClick={confirm} className="btn-primary mt-5 w-full py-3.5 text-base">
          {preview ? "ดูเครื่องพร้อมแผนนี้" : "ยืนยันผ่อนเครื่องนี้"} <ArrowRight size={18} />
        </button>
        {!preview && <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-text-muted">
          <IdCard size={13} /> แนบรูปบัตรประชาชน → ส่งข้อมูล → เปิดแชท LINE พร้อมเลขอ้างอิง
        </p>}
      </div>
    </section>
  );
}
