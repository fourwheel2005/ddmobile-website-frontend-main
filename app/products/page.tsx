"use client";
import { Suspense, useState, useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { getCatalog } from "@/lib/catalog";
import { baht } from "@/lib/money";
import { Search, Smartphone, CheckCircle2, ArrowUpDown, X, BatteryMedium, Sparkles, RotateCcw, ShoppingCart, CreditCard, Cable, Zap, Star, SlidersHorizontal, Scale } from "lucide-react";
import SaveProductButton from "@/components/store/SaveProductButton";
import Link from "next/link";
import Image from "next/image";
import { stockImageLoader, IMAGE_BLUR_DATA_URL } from "@/lib/imageLoader";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ProductGridSkeleton } from "@/components/Skeletons";
import Tilt from "@/components/Tilt";
import ProductFilterPanel from "@/components/ProductFilterPanel";
import { useCart } from "@/context/CartContext";
import { WEB_CHECKOUT, reservedLabel } from "@/lib/commerce";
import { buildInstLookup, type InstallmentPlan, type InstallmentSerial } from "@/lib/installment";
import { stockPromo } from "@/lib/promo";
import { searchProducts, deriveFacets, emptyFacet, kindOf, type ProductFilters, type SortKey } from "@/lib/productSearch";
import { useCompare } from "@/lib/useCompare";
import CompareBar from "@/components/CompareBar";

interface VariantOption {
  variantId: string;
  color: string | null;
  storage: string | null;
  price: number | null;
  quantity: number;
  imageUrl: string | null;
  gallery: string[] | null;
  originalPrice?: number | null;   // FIX-217: ราคาเดิมเมื่อสีนี้ติดโปรจาก Stock
  promoName?: string | null;
  promoEndsAt?: string | null;
}

interface CatalogItem {
  id: string;
  type: "MODEL" | "UNIT" | "GROUP";
  variantId: string;
  productName: string;
  brand: string;
  category: string;
  sku: string;
  color: string | null;
  storage: string | null;
  condition: string;        // NEW | SECOND_HAND
  conditionLabel: string;   // มือ 1 | มือ 2
  quantity: number;
  minPrice: number | null;
  maxPrice: number | null;
  imageUrl: string | null;
  latestReceivedAt: string | null;
  avgBatteryHealth: number | null;
  grade: string | null;     // เกรดสภาพ (มือ 2) — มาจาก /catalog เดียวกับหน้า detail
  imei: string | null;
  warrantyExpire: string | null;
  options: VariantOption[] | null;
  score: number;
  sold?: boolean;          // เครื่องที่ขายแล้ว — โชว์ป้าย "ขายแล้ว" + รูปจาง ไม่ให้ซื้อ
  soldAt?: string | null;
  stockState?: string | null;   // FIX-214: RESERVED (จองแล้ว) / DEPOSITED (วางมัดจำแล้ว)
  originalMinPrice?: number | null;   // FIX-217: minPrice = ราคาโปรแล้ว · ราคาเดิมคู่กัน
  promoName?: string | null;
  promoEndsAt?: string | null;
}

type Cond = "NEW" | "SECOND_HAND" | "ACCESSORY";

const conditionFromParam = (value: string | null): Cond =>
  value === "SECOND_HAND" || value === "ACCESSORY" ? value : "NEW";

// phonesOnly = เรียงตามรุ่นมือถือ — ไม่มีความหมายกับอุปกรณ์เสริม จึงซ่อนในแท็บนั้น
const sortOptions: { key: SortKey; label: string; phonesOnly?: boolean }[] = [
  { key: "recommended", label: "แนะนำ" },
  { key: "model-asc", label: "รุ่นต่ำ → สูง", phonesOnly: true },
  { key: "model-desc", label: "รุ่นสูง → ต่ำ", phonesOnly: true },
  { key: "price-asc", label: "ราคาน้อย → มาก" },
  { key: "price-desc", label: "ราคามาก → น้อย" },
  { key: "newest", label: "มาใหม่ล่าสุด" },
  { key: "name", label: "ชื่อ ก-ฮ / A-Z" },
];

// มือ 2 มีหลายรุ่นปนกัน → เริ่มที่เรียงรุ่นต่ำ → สูง · หมวดอื่นเริ่มที่ "แนะนำ"
const defaultSort = (cond: Cond): SortKey => (cond === "SECOND_HAND" ? "model-asc" : "recommended");
const sortFromParam = (value: string | null, cond: Cond): SortKey => {
  const opt = sortOptions.find((o) => o.key === value);
  return opt && !(opt.phonesOnly && cond === "ACCESSORY") ? opt.key : defaultSort(cond);
};
// ?sort= ใส่เฉพาะเมื่อไม่ใช่ค่าเริ่มต้นของหมวด — กดกลับจากหน้าสินค้าแล้วยังเรียงแบบเดิม
const listUrl = (cond: Cond, sort: SortKey) =>
  `/products?condition=${cond}${sort === defaultSort(cond) ? "" : `&sort=${sort}`}`;

const CONDS = [
  ["NEW", "มือ 1 (ใหม่)", Sparkles, "bg-success-text"],
  ["SECOND_HAND", "มือ 2 (มือสอง)", RotateCcw, "bg-info-text"],
  ["ACCESSORY", "อุปกรณ์เสริม", Cable, "bg-text-heading"],
] as const;

const priceText = (v: number | null) => baht(v, "สอบถามราคา");

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i === -1) return <>{text}</>;
  return (<>{text.slice(0, i)}<mark className="rounded bg-yellow/50 px-0.5 text-text-heading">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>);
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-base" />}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { add } = useCart();
  const compare = useCompare();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");
  const [cond, setCond] = useState<Cond>(() => conditionFromParam(searchParams.get("condition")));
  const [sortBy, setSortBy] = useState<SortKey>(() => sortFromParam(searchParams.get("sort"), conditionFromParam(searchParams.get("condition"))));
  const [facet, setFacet] = useState<Omit<ProductFilters, "query">>(emptyFacet);
  const [filterOpen, setFilterOpen] = useState(false);   // มือถือ: เปิด/ปิดแผงตัวกรอง
  const [showSuggest, setShowSuggest] = useState(false);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [serials, setSerials] = useState<InstallmentSerial[]>([]);
  // ★ ต่อสินค้า (จากรีวิวผู้ซื้อจริง) — จับคู่ด้วย variantId (เสถียร S15) ก่อน แล้ว fallback ชื่อ (legacy/MODEL)
  const [ratingByVariant, setRatingByVariant] = useState<Map<string, { average: number; count: number }>>(new Map());
  const [ratingByName, setRatingByName] = useState<Map<string, { average: number; count: number }>>(new Map());
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listHref = listUrl(cond, sortBy);
  const detailHref = (id: string) => `/products/${encodeURIComponent(id)}?returnTo=${encodeURIComponent(listHref)}`;

  const setFacetPatch = (patch: Partial<ProductFilters>) => setFacet((s) => ({ ...s, ...patch }));
  const clearAll = () => { setFacet(emptyFacet()); setSearch(""); };

  const changeCondition = (next: Cond) => {
    setCond(next);
    setFacet(emptyFacet());   // รีเซ็ตตัวกรองเมื่อเปลี่ยนหมวด — เกรด/แบต/รุ่น/ความจุ ต่างกันต่อหมวด
    setFilterOpen(false);
    setSortBy(defaultSort(next));
    router.replace(listUrl(next, defaultSort(next)), { scroll: false });
  };

  const changeSort = (next: SortKey) => {
    setSortBy(next);
    router.replace(listUrl(cond, next), { scroll: false });
  };

  useEffect(() => {
    const fetchCatalog = async () => {
      setIsLoading(true);
      setError(false);
      try {
        const [catalog, plan, ser, rt] = await Promise.all([
          getCatalog<CatalogItem>(),
          api.get("/installment/plans").catch(() => ({ data: [] })),
          api.get("/installment/serials").catch(() => ({ data: [] })),
          api.get("/reviews/ratings").catch(() => ({ data: [] })),
        ]);
        setItems(catalog);
        setPlans(Array.isArray(plan.data) ? plan.data : []);
        setSerials(Array.isArray(ser.data) ? ser.data : []);
        const byVar = new Map<string, { average: number; count: number }>();
        const byName = new Map<string, { average: number; count: number }>();
        (Array.isArray(rt.data) ? rt.data : []).forEach((r: { productName: string; average: number; count: number; variantId: string | null }) => {
          if (r.variantId) byVar.set(r.variantId, r);
          else if (r.productName) byName.set(r.productName, r);
        });
        setRatingByVariant(byVar);
        setRatingByName(byName);
      } catch (e) {
        console.error("Catalog error:", e);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCatalog();
  }, []);

  // ตารางผ่อน (overlay DD) → ผ่อนเริ่มต้นต่อสินค้า (มือ1 ตาม productId+ความจุ / มือ2 ตาม serialId)
  const instFor = useMemo(() => buildInstLookup(plans, serials), [plans, serials]);

  // นับเฉพาะของที่ยังซื้อได้ — ไม่รวมการ์ด "ขายแล้ว" (social proof) กันตัวเลขแท็บโป่งจนงง (FIX-121)
  const condCounts = useMemo(() => ({
    NEW: items.filter((i) => kindOf(i) === "NEW" && !i.sold && !reservedLabel(i.stockState)).length,
    SECOND_HAND: items.filter((i) => kindOf(i) === "SECOND_HAND" && !i.sold && !reservedLabel(i.stockState)).length,
    ACCESSORY: items.filter((i) => kindOf(i) === "ACCESSORY" && !i.sold && !reservedLabel(i.stockState)).length,
  }), [items]);

  // facet ที่มีจริงในหมวดปัจจุบัน (auto-hide ตัวที่ว่าง)
  const facets = useMemo(() => deriveFacets(items, cond), [items, cond]);
  const filters: ProductFilters = { ...facet, query: search };
  const hasQuery = search.trim().length > 0;
  const activeCount = (facet.model ? 1 : 0) + (facet.grade ? 1 : 0) + facet.storages.length + (facet.battery !== "all" ? 1 : 0) + (facet.maxPrice != null ? 1 : 0);

  // กรอง + จัดอันดับ (client-side, instant) — algorithm รวมใน lib/productSearch (เทสต์แยกแล้ว)
  const displayed = useMemo(
    () => searchProducts(items, { ...facet, query: search }, cond, sortBy),
    [items, facet, search, cond, sortBy]
  );

  // โหมด browse (ไม่มีคำค้น) → จัดกลุ่มตามหมวด · โหมด search → flat ranked
  const grouped = useMemo(() => {
    const m = new Map<string, CatalogItem[]>();
    displayed.forEach((it) => {
      const k = it.category || "อื่นๆ";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(it);
    });
    const isPhone = (c: string) => /iphone|โทรศัพท์|มือถือ|phone/i.test(c);
    return Array.from(m.entries()).sort((a, b) => {
      const pa = isPhone(a[0]) ? 0 : 1, pb = isPhone(b[0]) ? 0 : 1;
      return pa !== pb ? pa - pb : b[1].length - a[1].length;
    });
  }, [displayed]);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return items.filter((it) => it.productName.toLowerCase().includes(q)).slice(0, 6);
  }, [items, search]);

  const quickAdd = (e: React.MouseEvent, it: CatalogItem) => {
    e.preventDefault(); e.stopPropagation();
    const r = add({
      catalogId: it.id, type: it.type as "UNIT" | "GROUP", productName: it.productName, variantId: it.variantId,
      condition: it.condition, conditionLabel: it.conditionLabel, sku: it.sku,
      color: it.color, storage: it.storage, imageUrl: it.imageUrl,
      unitPrice: it.minPrice ?? 0, maxStock: it.type === "UNIT" ? 1 : it.quantity,
    });
    if (r.ok) toast.success("เพิ่มลงตะกร้าแล้ว");
    else toast(r.reason || "เพิ่มไม่ได้", { icon: <ShoppingCart size={18} className="text-yellow-hover" /> });
  };

  // การ์ดสินค้า — ใช้ร่วมทั้งโหมด grouped และ flat (เลี่ยง JSX ซ้ำ)
  // priority = การ์ดที่อยู่เหนือ fold (โหลดทันที ไม่ lazy) เพื่อให้แถวแรกขึ้นเร็ว
  const renderCard = (it: CatalogItem, priority = false) => {
    const inst = instFor(it);
    // FIX-217: โปรจาก Stock — minPrice เป็นราคาโปรแล้ว ราคาเดิมขีดฆ่าคู่กัน
    const flash = it.sold ? null : stockPromo(it.minPrice, it.originalMinPrice, it.promoName, it.promoEndsAt);
    const rt = (it.variantId && ratingByVariant.get(it.variantId)) || ratingByName.get(it.productName);
    return (
      <motion.div key={it.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
        <Tilt className="relative h-full" max={5} scale={1.02} radius={18}>
          <div className="absolute right-1 top-1 z-30">
            <SaveProductButton id={it.id} name={it.productName} />
          </div>
          <Link href={detailHref(it.id)} className="card-dd group flex h-full flex-col overflow-hidden !p-0">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-bg-subtle p-4">
              <span className={`badge-dd absolute left-3 top-3 z-10 ${it.condition === "NEW" ? "badge-success" : "badge-info"}`}>
                {it.condition === "NEW" ? <Sparkles size={11} /> : <RotateCcw size={11} />} {it.conditionLabel}
              </span>
              {flash && (
                <span className="absolute left-3 top-14 z-10 inline-flex items-center gap-1 rounded-full bg-price px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                  <Zap size={11} className="fill-white" /> {flash.label}
                </span>
              )}
              {it.imageUrl ? (
                <Image src={it.imageUrl} alt={it.productName} fill loader={stockImageLoader} placeholder="blur" blurDataURL={IMAGE_BLUR_DATA_URL} priority={priority} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className={`object-contain transition-transform duration-300 group-hover:scale-105 ${it.sold ? "opacity-40 grayscale" : ""}`} />
              ) : (
                <Smartphone size={52} className={`text-text-disabled ${it.sold ? "opacity-40" : ""}`} />
              )}
              {it.sold && (
                <span className="absolute inset-0 z-10 flex items-center justify-center">
                  <span className="-rotate-12 rounded-lg border-2 border-white/90 bg-text-heading/85 px-4 py-1.5 text-base font-extrabold tracking-wide text-white shadow-lg">
                    ขายแล้ว
                  </span>
                </span>
              )}
              {!it.sold && reservedLabel(it.stockState) && (
                <span className="absolute inset-0 z-10 flex items-center justify-center">
                  <span className="-rotate-12 rounded-lg border-2 border-white/90 bg-amber-600/90 px-4 py-1.5 text-base font-extrabold tracking-wide text-white shadow-lg">
                    {reservedLabel(it.stockState)}
                  </span>
                </span>
              )}
              {!it.sold && inst?.down != null && (
                <span className="absolute bottom-0 left-0 z-10 rounded-tr-xl bg-text-heading px-3 py-1.5 text-xs font-bold text-white shadow-md">
                  ดาวน์ <span className="text-yellow">฿{inst.down.toLocaleString()}</span>
                </span>
              )}
              {/* ปุ่มเลือกเปรียบเทียบ (S13) — กันคลิกทะลุไปเปิดหน้า detail */}
              {!it.sold && (
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (!compare.toggle(it.id)) toast("เปรียบเทียบได้สูงสุด 3 รายการ"); }}
                  aria-pressed={compare.has(it.id)}
                  aria-label={compare.has(it.id) ? "เอาออกจากการเปรียบเทียบ" : "เพิ่มลงการเปรียบเทียบ"}
                  className={`absolute bottom-2 right-2 z-10 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold shadow-sm transition-colors ${compare.has(it.id) ? "bg-yellow text-on-yellow" : "bg-white/90 text-text-body hover:bg-white"}`}
                >
                  <Scale size={12} /> {compare.has(it.id) ? "เทียบอยู่" : "เทียบ"}
                </button>
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="line-clamp-2 text-sm font-semibold text-text-heading group-hover:text-yellow-hover">{it.productName}</h3>
              {rt && (
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-text-muted">
                  <Star size={11} className="fill-yellow text-yellow" />
                  <span className="font-semibold text-text-heading">{rt.average.toFixed(1)}</span> ({rt.count.toLocaleString()} รีวิว)
                </p>
              )}
              <p className="mt-1 line-clamp-1 text-xs text-text-muted">
                {it.type === "MODEL"
                  ? `${it.options?.length ?? 0} ตัวเลือก (สี/ความจุ)`
                  : [it.color, it.storage].filter(Boolean).join(" · ") || it.category}
                {it.avgBatteryHealth != null && <span className="ml-1 inline-flex items-center gap-0.5"><BatteryMedium size={11} /> {it.avgBatteryHealth}%</span>}
              </p>
              <div className="mt-auto pt-3">
                <p className="text-xs text-text-muted">ราคา</p>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className={`font-bold text-price ${it.minPrice == null ? "text-sm" : "text-lg"}`}>
                    {flash?.priceBefore != null ? (
                      <><span className="mr-1.5 align-middle text-xs font-medium text-text-muted line-through">{baht(flash.priceBefore)}</span>{baht(flash.priceAfter)}</>
                    ) : (
                      <>{priceText(it.minPrice)}{(it.type === "GROUP" || it.type === "MODEL") && it.maxPrice != null && it.maxPrice !== it.minPrice ? ` - ${Number(it.maxPrice).toLocaleString()}` : ""}</>
                    )}
                  </p>
                  {it.sold ? null : it.type === "MODEL" ? (
                    <span className="flex h-8 flex-shrink-0 items-center rounded-full bg-bg-tinted px-3 text-[11px] font-semibold text-text-body">เลือกแบบ →</span>
                  ) : !WEB_CHECKOUT ? (
                    /* ปิดการสั่งบนเว็บ — การ์ดพาไปหน้าเครื่อง (มีปุ่มซื้อผ่าน LINE + ผ่อน) */
                    <span className="flex h-8 flex-shrink-0 items-center rounded-full bg-bg-tinted px-3 text-[11px] font-semibold text-text-body">ดูเครื่อง →</span>
                  ) : it.minPrice != null && it.quantity > 0 ? (
                    <button onClick={(e) => quickAdd(e, it)} aria-label="เพิ่มลงตะกร้า" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow transition-transform hover:scale-110">
                      <ShoppingCart size={15} />
                    </button>
                  ) : null}
                </div>
                {!it.sold && inst?.monthly != null && (
                  <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-yellow/15 px-2 py-1.5 text-xs font-bold text-text-heading">
                    <CreditCard size={13} className="flex-shrink-0 text-yellow-hover" />
                    ผ่อนเริ่ม ฿{inst.monthly.toLocaleString()}<span className="font-medium text-text-muted">/เดือน</span>
                  </div>
                )}
                {!it.sold && inst?.note && (
                  <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-yellow-text"><Sparkles size={11} className="flex-shrink-0" /> <span className="line-clamp-1">{inst.note}</span></p>
                )}
                {it.sold ? (
                  <span className="badge-dd bg-text-heading/10 text-text-muted">
                    <CheckCircle2 size={12} /> ขายแล้ว
                  </span>
                ) : reservedLabel(it.stockState) ? (
                  <span className="badge-dd bg-amber-100 text-amber-800">{reservedLabel(it.stockState)}</span>
                ) : it.quantity > 0 ? (
                  <span className="badge-dd badge-success">
                    <CheckCircle2 size={12} /> {it.type === "UNIT" ? "พร้อมส่ง" : `พร้อมส่ง ${it.quantity} ชิ้น`}
                  </span>
                ) : (
                  <span className="badge-dd badge-error">หมดชั่วคราว</span>
                )}
              </div>
            </div>
          </Link>
        </Tilt>
      </motion.div>
    );
  };

  return (
    <div className="page-wrapper min-h-screen bg-bg-base">
      <div className="container-dd py-8 md:py-12">

        {/* Header + Search */}
        <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="section-label">พร้อมขาย · อัปเดตเรียลไทม์จากคลัง</p>
            <h1 className="text-2xl font-bold text-text-heading md:text-4xl">มือถือทั้งหมด</h1>
          </div>
          <div className="relative w-full md:w-96">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input
              type="text"
              id="catalog-search"
              placeholder="ค้นหารุ่น / ความจุ / ยี่ห้อ..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setShowSuggest(true); }}
              onFocus={() => {
                if (blurTimer.current) clearTimeout(blurTimer.current);
                setShowSuggest(true);
              }}
              onBlur={() => { blurTimer.current = setTimeout(() => setShowSuggest(false), 150); }}
              aria-label="ค้นหาสินค้า"
              className="input-dd pl-11 pr-9"
            />
            {search && (
              <button onClick={() => { setSearch(""); setShowSuggest(false); }} aria-label="ล้างคำค้นหา" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-text-muted hover:text-text-heading">
                <X size={16} />
              </button>
            )}
            {showSuggest && suggestions.length > 0 && (
              <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-border-default bg-white shadow-[var(--shadow-hover)]" onMouseDown={() => { if (blurTimer.current) clearTimeout(blurTimer.current); }}>
                {suggestions.map((s) => (
                  <Link key={s.id} href={detailHref(s.id)} className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-bg-subtle">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-bg-subtle">
                      {s.imageUrl ? <Image src={s.imageUrl} loader={stockImageLoader} alt={s.productName} width={40} height={40} sizes="40px" className="h-full w-full object-contain p-1" /> : <Smartphone size={18} className="text-text-disabled" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text-heading"><Highlight text={s.productName} query={search} /></p>
                      <p className="text-xs text-text-muted">{s.conditionLabel}{s.storage ? ` · ${s.storage}` : ""}{s.color ? ` · ${s.color}` : ""}</p>
                    </div>
                    <span className="flex-shrink-0 text-sm font-bold text-price">{priceText(s.minPrice)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* หมวดหลัก: มือ 1 / มือ 2 / อุปกรณ์เสริม — เลื่อนแนวนอนบนจอเล็ก (ไม่ wrap เสียทรง) */}
        <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-border-default bg-bg-subtle p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:inline-flex sm:flex-wrap">
          {CONDS.map(([k, label, Icon, activeBg]) => (
            <button
              key={k}
              onClick={() => changeCondition(k)}
              className={`inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors sm:px-5 ${cond === k ? `${activeBg} text-white` : "text-text-body hover:text-text-heading"}`}
            >
              <Icon size={15} /> {label} <span className="opacity-70">({condCounts[k]})</span>
            </button>
          ))}
        </div>

        {/* 2 คอลัมน์: แผงตัวกรอง (ซ้าย) + ผลลัพธ์ (ขวา) */}
        <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
          {/* แผงตัวกรอง */}
          <aside className="mb-5 lg:mb-0">
            <button
              onClick={() => setFilterOpen((o) => !o)}
              aria-expanded={filterOpen}
              className="mb-3 flex w-full items-center justify-between rounded-xl border border-border-default bg-white px-4 py-3 font-semibold text-text-heading shadow-sm lg:hidden"
            >
              <span className="flex items-center gap-2"><SlidersHorizontal size={17} className="text-yellow-hover" /> ตัวกรองสินค้า</span>
              {activeCount > 0 && <span className="rounded-full bg-yellow px-2 py-0.5 text-xs font-bold text-on-yellow">{activeCount}</span>}
            </button>
            <div className={`${filterOpen ? "block" : "hidden"} lg:sticky lg:top-20 lg:block`}>
              <ProductFilterPanel cond={cond} facets={facets} filters={filters} onChange={setFacetPatch} onClear={clearAll} />
            </div>
          </aside>

          {/* ผลลัพธ์ */}
          <div>
            {/* toolbar: sort + count */}
            <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-border-default pb-4">
              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={15} />
                <select value={sortBy} onChange={(e) => changeSort(e.target.value as SortKey)} aria-label="เรียงลำดับ" className="input-dd w-auto cursor-pointer py-2 pl-9 pr-8 text-sm">
                  {sortOptions.filter((o) => !(o.phonesOnly && cond === "ACCESSORY")).map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                </select>
              </div>
              {!isLoading && <span className="ml-auto text-sm text-text-muted">พบ <span className="font-semibold text-text-heading">{displayed.length}</span> รายการ</span>}
            </div>

            {/* Grid */}
            {isLoading ? (
              <ProductGridSkeleton count={6} />
            ) : error ? (
              <div className="rounded-2xl border border-dashed border-border-default bg-bg-subtle py-24 text-center">
                <Smartphone size={44} className="mx-auto mb-3 text-text-disabled" />
                <h3 className="text-lg font-bold text-text-heading">โหลดสินค้าไม่สำเร็จ</h3>
                <p className="mt-1 text-sm text-text-muted">กรุณาลองใหม่อีกครั้งภายหลัง</p>
              </div>
            ) : displayed.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-default bg-bg-subtle py-24 text-center">
                <Smartphone size={44} className="mx-auto mb-3 text-text-disabled" />
                <h3 className="text-lg font-bold text-text-heading">ไม่พบสินค้าที่ตรงเงื่อนไข</h3>
                <p className="mt-1 text-sm text-text-muted">ลองปรับคำค้นหาหรือตัวกรองดูอีกครั้ง</p>
                {(hasQuery || activeCount > 0) && (
                  <button onClick={clearAll} className="btn-secondary mt-5 inline-flex"><RotateCcw size={15} /> ล้างตัวกรองทั้งหมด</button>
                )}
              </div>
            ) : hasQuery ? (
              // โหมดค้นหา — flat ranked (เรียงตามความเกี่ยวข้อง)
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                {displayed.map((it, i) => renderCard(it, i < 4))}
              </div>
            ) : (
              // โหมด browse — จัดกลุ่มตามหมวด
              <div className="space-y-10">
                {grouped.map(([cat, list], gi) => (
                  <section key={cat}>
                    <div className="mb-4 flex items-center gap-2.5 border-l-4 border-yellow pl-3">
                      <h2 className="text-lg font-bold text-text-heading md:text-xl">{cat}</h2>
                      <span className="rounded-full bg-bg-subtle px-2.5 py-0.5 text-xs font-medium text-text-muted">{list.length} รายการ</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                      {list.map((it, i) => renderCard(it, gi === 0 && i < 4))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {compare.count > 0 && <div className="h-20" aria-hidden="true" />}
      <CompareBar catalog={items} />
    </div>
  );
}
