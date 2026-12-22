"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import api from "@/lib/api";
import { buildInstLookup, type InstallmentPlan, type InstallmentSerial } from "@/lib/installment";
import { isAvailableOption } from "@/lib/productSearch";
import styles from "@/components/store/Compare.module.css";
import { useCompare } from "@/lib/useCompare";
import { baht } from "@/lib/money";
import { gradeDescription } from "@/lib/gradeInfo";
import { stockImageLoader, IMAGE_BLUR_DATA_URL } from "@/lib/imageLoader";
import { ArrowLeft, Scale, Smartphone, X, Loader2 } from "lucide-react";

interface CmpItem {
  id: string;
  type: string;
  productName: string;
  conditionLabel: string;
  category: string;
  color: string | null;
  storage: string | null;
  minPrice: number | null;
  imageUrl: string | null;
  grade: string | null;
  avgBatteryHealth: number | null;
  warrantyExpire: string | null;
  options?: ({ storage: string | null; color: string | null; quantity?: number | null } | null)[] | null;
  sold?: boolean;
  quantity?: number;
  stockState?: string | null;
  photoCount?: number | null;
}

const UNSPEC = <span className="text-text-muted">ยังไม่ได้ระบุ</span>;
const dateTh = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
};

function choices(it: CmpItem, key: "storage" | "color") {
  const values = it.options?.filter(isAvailableOption).map(option => option?.[key]).filter(Boolean);
  return it[key] || [...new Set(values)].join(" / ") || UNSPEC;
}

// แถวคุณสมบัติที่ normalize แล้วเท่านั้น (ไม่เทียบ field ที่ยังดิบ) — value ว่าง = "ยังไม่ได้ระบุ"
const ATTRS: { label: string; render: (it: CmpItem, index: number) => React.ReactNode }[] = [
  { label: "ราคา", render: (it) => <span className="font-bold text-price">{baht(it.minPrice, "สอบถามราคา")}</span> },
  { label: "สภาพ", render: (it) => it.conditionLabel },
  { label: "หมวดหมู่", render: (it) => it.category || UNSPEC },
  { label: "ความจุ", render: (it) => choices(it, "storage") },
  { label: "สี", render: (it) => choices(it, "color") },
  { label: "เกรดสภาพ", render: (it) => (it.grade ? <span title={gradeDescription(it.grade) ?? undefined}>เกรด {it.grade}</span> : UNSPEC) },
  { label: "แบตเตอรี่", render: (it) => (it.avgBatteryHealth != null ? `${it.avgBatteryHealth}%` : UNSPEC) },
  { label: "ประกันถึง", render: (it) => dateTh(it.warrantyExpire) || UNSPEC },
  { label: "รูปจริง", render: (it) => (it.photoCount != null && it.photoCount > 0 ? `${it.photoCount} รูป` : UNSPEC) },
  { label: "สถานะ", render: (it) => (it.sold || it.stockState === "SOLD" ? "ขายแล้ว" : it.stockState === "RESERVED" ? "จองแล้ว"
      : it.stockState === "DEPOSITED" ? "วางมัดจำแล้ว" : it.quantity === 0 ? "หมดชั่วคราว" : it.stockState === "AVAILABLE" ? "พร้อมขาย" : UNSPEC) },
];

export default function ComparePage() {
  const router = useRouter();
  const { ids, remove, clear } = useCompare();
  const [catalog, setCatalog] = useState<CmpItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [serials, setSerials] = useState<InstallmentSerial[]>([]);
  const instFor = useMemo(() => buildInstLookup(plans, serials), [plans, serials]);

  useEffect(() => {
    let current = true;
    getCatalog<CmpItem>()
      .then(c => { if (current) setCatalog(c); })
      .catch(() => { if (current) setFailed(true); })
      .finally(() => { if (current) setLoading(false); });
    api.get("/installment/plans").then(r => {
      if (current && Array.isArray(r.data)) setPlans(r.data);
    }).catch(() => {});
    api.get("/installment/serials").then(r => {
      if (current && Array.isArray(r.data)) setSerials(r.data);
    }).catch(() => {});
    return () => { current = false; };
  }, []);

  const items = ids.map(id => catalog.find(it => it.id === id)).filter((it): it is CmpItem => !!it);
  const missing = ids.filter(id => !items.some(it => it.id === id));
  const rows = [...ATTRS];
  const offers = items.map(it => it.sold || it.stockState === "SOLD" ? null : instFor(it));
  if (offers.some(plan => plan?.monthly != null)) {
    rows.splice(1, 0,
      { label: "เงินดาวน์", render: (_, index) => baht(offers[index]?.down, "—") },
      { label: "ผ่อนเริ่มต้น", render: (_, index) => {
        const amount = offers[index]?.monthly;
        return amount == null ? "—" : <b className={styles.monthly}>{baht(amount)}/เดือน</b>;
      } },
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <button onClick={() => router.back()} className={styles.back}><ArrowLeft size={17} /> กลับไปเลือกสินค้าต่อ</button>
        <div className={styles.title}>
          <h1><Scale size={27} /> เปรียบเทียบสินค้า</h1>
          {ids.length > 0 && <button onClick={clear} className={styles.clear}>ล้างทั้งหมด</button>}
        </div>

        {!loading && !failed && missing.map((id, i) => (
          <div key={id} className={styles.notice}>
            ไม่พบสินค้าที่เลือกในรายการขาย
            <button className={styles.clear} onClick={() => remove(id)} aria-label={`นำรายการที่หาไม่พบ ${i + 1} ออก`}>นำออก</button>
          </div>
        ))}
        {loading ? (
          <div className={styles.empty} role="status"><Loader2 size={36} className="animate-spin" />กำลังโหลดสินค้า…</div>
        ) : failed ? (
          <div className={styles.empty} role="alert">
            โหลดสินค้าไม่สำเร็จ
            <button className="btn-secondary" onClick={() => window.location.reload()}>ลองอีกครั้ง</button>
          </div>
        ) : !items.length ? (
          <div className={styles.empty}>
            <Smartphone size={44} />
            <h2>ยังไม่ได้เลือกสินค้าเปรียบเทียบ</h2>
            <p>เลือกสินค้า 2–3 รายการจากหน้ารวมสินค้า แล้วกดเปรียบเทียบ</p>
            <Link href="/products" className="btn-primary">ไปเลือกสินค้า</Link>
          </div>
        ) : (
          <>
            {items.length < 2 && <p className={styles.notice}>เลือกอีกหนึ่งรายการเพื่อเทียบกัน <Link href="/products">เลือกเพิ่ม</Link></p>}
            {items.length === 3 && <p className={styles.hint}>เลื่อนตารางไปด้านข้างเพื่อดูครบทั้ง 3 เครื่อง</p>}
            <div className={styles.tableWrap} role="region" aria-label="ตารางเปรียบเทียบสินค้า" tabIndex={0}>
              <table>
                <caption className="sr-only">ตารางเปรียบเทียบคุณสมบัติสินค้า</caption>
                <thead>
                  <tr>
                    <th scope="col">คุณสมบัติ</th>
                    {items.map(it => (
                      <th key={it.id} scope="col">
                        <Link href={`/products/${encodeURIComponent(it.id)}`}>
                          {it.imageUrl ? <Image src={it.imageUrl} alt="" width={130} height={130} loader={stockImageLoader}
                            placeholder="blur" blurDataURL={IMAGE_BLUR_DATA_URL} /> : <Smartphone size={40} />}
                          <span>{it.productName}</span>
                          {it.storage && <small className="font-medium text-text-muted">
                            {[it.storage, it.grade && `เกรด ${it.grade}`].filter(Boolean).join(" · ")}
                          </small>}
                        </Link>
                        <button onClick={() => remove(it.id)}><X size={14} /> เอาออก</button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {items.map((it, index) => <td key={it.id}>{row.render(it, index)}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">ดูสินค้า</th>
                    {items.map(it => (
                      <td key={it.id}><Link href={`/products/${encodeURIComponent(it.id)}`} className={styles.go}>ดูรายละเอียด</Link></td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
