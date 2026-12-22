"use client";
import { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { getCatalog } from "@/lib/catalog";
import { baht } from "@/lib/money";
import { Search, Smartphone, ChevronDown, X, ChevronRight, Sparkles, RotateCcw, ShoppingCart, Cable, Zap, Star, SlidersHorizontal, Scale } from "lucide-react";
import SaveProductButton from "@/components/store/SaveProductButton";
import Link from "next/link";
import CatalogSearch from "@/components/store/CatalogSearch";
import BudgetPicker from "@/components/store/BudgetPicker";
import StoreDialog from "@/components/store/StoreDialog";
import styles from "@/components/store/Catalog.module.css";
import Image from "next/image";
import { stockImageLoader, IMAGE_BLUR_DATA_URL } from "@/lib/imageLoader";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ProductGridSkeleton } from "@/components/Skeletons";
import ProductFilterPanel, { batteryLabel } from "@/components/ProductFilterPanel";
import { useCart } from "@/context/CartContext";
import { WEB_CHECKOUT, reservedLabel } from "@/lib/commerce";
import { buildInstLookup, type InstallmentPlan, type InstallmentSerial } from "@/lib/installment";
import { stockPromo } from "@/lib/promo";
import { searchProducts, catalogQuery, itemStorages, deriveFacets, emptyFacet, kindOf, type ProductFilters, type SortKey } from "@/lib/productSearch";
import { useCompare, COMPARE_MAX } from "@/lib/useCompare";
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
  ["NEW", "มือ 1 (ใหม่)", Sparkles, "มือ 1"],
  ["SECOND_HAND", "มือ 2 (มือสอง)", RotateCcw, "มือ 2"],
  ["ACCESSORY", "อุปกรณ์เสริม", Cable, "อุปกรณ์เสริม"],
] as const;

const priceText = (v: number | null) => baht(v, "สอบถามราคา");

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-base" />}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsContent() {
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
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [serials, setSerials] = useState<InstallmentSerial[]>([]);
  // ★ ต่อสินค้า (จากรีวิวผู้ซื้อจริง) — จับคู่ด้วย variantId (เสถียร S15) ก่อน แล้ว fallback ชื่อ (legacy/MODEL)
  const [ratingByVariant, setRatingByVariant] = useState<Map<string, { average: number; count: number }>>(new Map());
  const [ratingByName, setRatingByName] = useState<Map<string, { average: number; count: number }>>(new Map());
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 971px)");
    const onResize = () => { if (desktop.matches) setFilterOpen(false); };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);
  const listHref = listUrl(cond, sortBy);
  const detailHref = (id: string) => `/products/${encodeURIComponent(id)}?returnTo=${encodeURIComponent(listHref)}`;

  const setFacetPatch = (patch: Partial<ProductFilters>) => setFacet((s) => ({ ...s, ...patch }));
  const clearAll = () => { setFacet(emptyFacet()); setSearch(""); };

  // Both controls filter the loaded catalog locally. Write the URL synchronously so rapid
  // category and sort changes cannot finish out of order.
  const changeCondition = (next: Cond) => {
    if (next === cond) return;
    setCond(next);
    setFacet(emptyFacet());   // รีเซ็ตตัวกรองเมื่อเปลี่ยนหมวด — เกรด/แบต/รุ่น/ความจุ ต่างกันต่อหมวด
    setFilterOpen(false);
    setSortBy(defaultSort(next));
    window.history.replaceState(null, "", listUrl(next, defaultSort(next)));
  };

  const changeSort = (next: SortKey) => {
    setSortBy(next);
    window.history.replaceState(null, "", listUrl(cond, next));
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
    () => searchProducts(items, { ...facet, query: catalogQuery(search) }, cond, sortBy),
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

  const filterPanel = (
    <ProductFilterPanel cond={cond} facets={facets} filters={filters} onChange={setFacetPatch} onClear={clearAll}
      onDismiss={filterOpen ? () => setFilterOpen(false) : undefined} resultCount={displayed.length} />
  );
  const chips = [
    ...(hasQuery ? [{ label: `“${search.trim()}”`, clear: () => setSearch("") }] : []),
    ...(facet.model ? [{ label: facet.model, clear: () => setFacetPatch({ model: "" }) }] : []),
    ...(facet.grade ? [{ label: `เกรด ${facet.grade}`, clear: () => setFacetPatch({ grade: "" }) }] : []),
    ...facet.storages.map(s => ({ label: s, clear: () => setFacetPatch({ storages: facet.storages.filter(v => s !== v) }) })),
    ...(facet.battery !== "all" ? [{ label: `แบต ${batteryLabel(facet.battery)}`, clear: () => setFacetPatch({ battery: "all" }) }] : []),
    ...(facet.maxPrice != null ? [{ label: `ไม่เกิน ${baht(facet.maxPrice)}`, clear: () => setFacetPatch({ maxPrice: null }) }] : []),
  ];

  const renderCard = (it: CatalogItem, priority = false) => {
    const inst = instFor(it);
    const flash = it.sold ? null : stockPromo(it.minPrice, it.originalMinPrice, it.promoName, it.promoEndsAt);
    const rt = (it.variantId && ratingByVariant.get(it.variantId)) || ratingByName.get(it.productName);
    const selected = compare.has(it.id);
    const reserved = reservedLabel(it.stockState);
    const unavailable = it.sold ? "ขายแล้ว" : reserved || (it.quantity <= 0 ? "หมดชั่วคราว" : null);
    const quickBuy = WEB_CHECKOUT && !unavailable && it.type !== "MODEL" && it.minPrice != null && it.quantity > 0;
    const range = it.type !== "UNIT" && it.maxPrice != null && it.maxPrice !== it.minPrice;
    const specs = it.type === "MODEL" ? itemStorages(it).join(" / ") : [it.storage, it.color].filter(Boolean).join(" · ");
    return (
      <motion.article key={it.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }} className={styles.card} data-selected={selected}>
        <div className={styles.save}><SaveProductButton id={it.id} name={it.productName} /></div>
        <Link className={styles.product} href={detailHref(it.id)} prefetch={false}>
          <span className={styles.condition} data-new={it.condition === "NEW"}>{it.conditionLabel}</span>
          <div className={styles.pic}>
            {it.imageUrl ? (
              <Image src={it.imageUrl} alt={it.productName} fill loader={stockImageLoader} placeholder="blur"
                blurDataURL={IMAGE_BLUR_DATA_URL} priority={priority} sizes="(max-width:740px) 38vw, 200px"
                className={it.sold ? "opacity-40 grayscale" : ""} />
            ) : <Smartphone size={44} className="text-text-disabled" />}
            {unavailable && <span>{unavailable}</span>}
          </div>
          <div className={styles.info}>
            <h3>{it.productName}</h3>
            <p>{specs || it.category}</p>
            {it.type === "MODEL" && <p>{it.options?.length ?? 0} ตัวเลือก (สี/ความจุ)</p>}
            {(it.grade || it.avgBatteryHealth != null) && <p>
              {[it.grade && `เกรด ${it.grade}`, it.avgBatteryHealth != null && `แบต ${it.avgBatteryHealth}%`].filter(Boolean).join(" · ")}
            </p>}
            {flash && <span className={styles.promo}><Zap size={13} /> {flash.label}</span>}
            <div className={styles.price}>
              {flash?.priceBefore != null ?
                <>{baht(flash.priceAfter)} <del>{baht(flash.priceBefore)}</del></>
                : <>{priceText(it.minPrice)}{range ? ` – ${baht(it.maxPrice)}` : ""}</>}
            </div>
            {!it.sold && inst && <>
              <div className={styles.plan}>
                {inst.monthly != null && <b>ผ่อนเริ่ม {baht(inst.monthly)}/เดือน</b>}
                {inst.down != null && <span>ดาวน์ {baht(inst.down)}</span>}
              </div>
              {inst.note && <small>{inst.note}</small>}
            </>}
            <div className={styles.stock} data-status={unavailable ? "unavailable" : "ready"}>
              {unavailable || (it.type === "UNIT" ? "พร้อมส่ง" : `พร้อมส่ง ${it.quantity} ชิ้น`)}
              {!it.sold && !quickBuy && <span>{it.type === "MODEL" ? "เลือกแบบ" : "ดูเครื่อง"} <ChevronRight size={14} /></span>}
            </div>
          </div>
        </Link>
        <div className={styles.actions}>
          <Link href={rt?.count ? `${detailHref(it.id)}#product-reviews` : "/reviews#photos"} prefetch={false}>
            <Star size={16} fill="#ffd400" />{rt?.count ? `${rt.average.toFixed(1)} รีวิว (${rt.count.toLocaleString()})` : "ดูรีวิวลูกค้า"}
            <ChevronRight size={14} />
          </Link>
          {quickBuy && <button onClick={e => quickAdd(e, it)} aria-label="เพิ่มลงตะกร้า"><ShoppingCart size={18} /></button>}
          {!it.sold && <button type="button" onClick={() => {
            if (!compare.toggle(it.id)) toast(`เปรียบเทียบได้สูงสุด ${COMPARE_MAX} รายการ`);
          }} aria-pressed={selected} aria-label={selected ? "เอาออกจากการเปรียบเทียบ" : "เพิ่มลงการเปรียบเทียบ"}>
            <Scale size={16} /> {selected ? "เทียบอยู่" : "เปรียบเทียบ"}
          </button>}
        </div>
      </motion.article>
    );
  };

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className={styles.wrap}>
        <nav className={styles.crumb} aria-label="เส้นทางหน้า"><Link href="/">หน้าหลัก</Link><ChevronRight size={14} /> สินค้าทั้งหมด</nav>
        <div className={styles.head}>
          <h1>สินค้าทั้งหมด</h1>
          <CatalogSearch items={items} displayed={displayed} value={search} onChange={setSearch} detailHref={detailHref} />
          <div className={styles.tabs} role="group" aria-label="หมวดสินค้า">
            {CONDS.map(([k, label, Icon, short]) => (
              <button key={k} aria-pressed={cond === k} aria-label={label} onClick={() => changeCondition(k)}>
                <Icon size={17} aria-hidden /><span>{label}</span><span>{short}</span><b>{condCounts[k]}</b>
              </button>
            ))}
          </div>
          <button className={styles.budget} aria-haspopup="dialog" onClick={e => {
            e.currentTarget.focus({ preventScroll: true }); setBudgetOpen(true);
          }}><SlidersHorizontal size={16} /> เลือกตามงบผ่อน</button>
        </div>
        {budgetOpen && <BudgetPicker items={items} instFor={instFor} loading={isLoading} close={() => setBudgetOpen(false)}
          detailHref={detailHref} />}
        <div className={styles.layout}>
          {filterOpen ?
            <StoreDialog titleId="filter-title" onDismiss={() => setFilterOpen(false)}>{filterPanel}</StoreDialog> :
            <aside className={styles.aside}>{filterPanel}</aside>}
          <div className={styles.results}>
            <div className={styles.tools}>
              <button aria-expanded={filterOpen} aria-haspopup="dialog" className={styles.filterButton} onClick={e => {
                e.currentTarget.focus({ preventScroll: true }); setFilterOpen(true);
              }}>
                <SlidersHorizontal size={18} /> ตัวกรอง{activeCount > 0 && ` (${activeCount})`}
              </button>
              <span className={styles.count} role="status">{!isLoading && !error && <>พบ <b>{displayed.length}</b> รายการ</>}</span>
              <div className={styles.sort}>
                <ChevronDown size={18} aria-hidden />
                <select value={sortBy} onChange={e => changeSort(e.target.value as SortKey)} aria-label="เรียงลำดับ">
                  {sortOptions.filter(o => !(o.phonesOnly && cond === "ACCESSORY")).map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
                </select>
              </div>
            </div>
            {chips.length > 0 && <div className={styles.chips} role="group" aria-label="ตัวกรองที่ใช้">
              {chips.map(({ label, clear }, i) => <button key={`${label}-${i}`} onClick={clear} aria-label={`ลบ ${label}`}>
                <span>{label}</span><X size={14} />
              </button>)}
              <button onClick={clearAll}>ล้างทั้งหมด</button>
            </div>}

            {isLoading ? (
              <ProductGridSkeleton count={6} />
            ) : error ? (
              <div className={styles.empty} role="alert">
                <Smartphone size={42} />
                <h2>โหลดสินค้าไม่สำเร็จ</h2>
                <button className="btn-secondary" onClick={() => window.location.reload()}>ลองอีกครั้ง</button>
              </div>
            ) : displayed.length === 0 ? (
              <div className={styles.empty}>
                <Search size={40} />
                <h2>ไม่พบสินค้าที่ตรงเงื่อนไข</h2>
                <p>ลองเปลี่ยนคำค้นหา หมวดสินค้า หรือตัวกรอง</p>
                {chips.length > 0 && <button onClick={clearAll} className="btn-primary"><RotateCcw size={15} /> ล้างตัวกรองทั้งหมด</button>}
              </div>
            ) : hasQuery ? (
              <div className={styles.grid}>{displayed.map((it, i) => renderCard(it, i < 4))}</div>
            ) : grouped.map(([cat, list], gi) => (
              <section key={cat}>
                <h2 className={styles.category}>{cat} <small>{list.length} รายการ</small></h2>
                <div className={styles.grid}>{list.map((it, i) => renderCard(it, gi === 0 && i < 4))}</div>
              </section>
            ))}
          </div>
        </div>
      </div>
      {compare.count > 0 && <div className="h-24" aria-hidden="true" />}
      <CompareBar catalog={items} loading={isLoading} />
    </div>
  );
}
