"use client";
import { Suspense, useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import SaveProductButton from "@/components/store/SaveProductButton";
import Link from "next/link";
import Image from "next/image";
import api from "@/lib/api";
import { stockImageAt, stockImageLoader } from "@/lib/imageLoader";
import { getCatalogItem } from "@/lib/catalog";
import { baht } from "@/lib/money";
import { stockPromo } from "@/lib/promo";
import dynamic from "next/dynamic";
import {
  Smartphone, ShieldCheck, CheckCircle2, XCircle,
  ArrowLeft, ChevronRight, Star, BatteryMedium, Hash, ShoppingCart, Zap, IdCard, CreditCard, MessageCircle
} from "lucide-react";
import { WEB_CHECKOUT, bestCoupon, buildBuyMessage, buyStatus, intentForCondition, reservedLabel, type BuyStatus, type Buyer, type Coupon } from "@/lib/commerce";
import { lineChatUrl } from "@/lib/contact";
import { readStoredUser } from "@/lib/profile";
import toast from "react-hot-toast";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useProductPlan } from "@/lib/useProductPlan";
import { plansOf, selectedQuote } from "@/lib/planChoice";
import styles from "@/components/store/Detail.module.css";
import { useCart } from "@/context/CartContext";
import InstallmentBox, { type InstallmentInfo, type InstallmentSelection } from "@/components/InstallmentBox";
import type { InstallmentInterest } from "@/lib/serviceRequest";

// ฟอร์มผ่อน (แนบบัตรประชาชน) โหลดเมื่อกด "ยืนยันผ่อนเครื่องนี้" เท่านั้น — หน้าสินค้าไม่ต้องแบก JS ของฟอร์ม
const InstallmentRequestDialog = dynamic(() => import("@/components/service/InstallmentRequestDialog"), { ssr: false });
import ProductReviews from "@/components/ProductReviews";
import ProductClipsSection from "@/components/clips/ProductClipsSection";
import ProductConfidence from "@/components/ProductConfidence";
import { initialProductOption } from "@/lib/productOption";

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
  condition: string;
  conditionLabel: string;
  quantity: number;
  minPrice: number | null;
  maxPrice: number | null;
  imageUrl: string | null;
  gallery: string[] | null;
  avgBatteryHealth: number | null;
  imei: string | null;
  warrantyExpire: string | null;
  grade: string | null;
  options: VariantOption[] | null;
  sold?: boolean;
  soldAt?: string | null;
  stockState?: string | null;   // S13: AVAILABLE | SOLD · FIX-214: RESERVED (จองแล้ว) | DEPOSITED (วางมัดจำแล้ว)
  photoCount?: number | null;   // S13: จำนวนรูปจริง
  originalMinPrice?: number | null;   // FIX-217: minPrice = ราคาโปรแล้ว · ราคาเดิมคู่กัน
  promoName?: string | null;
  promoEndsAt?: string | null;
  /** FIX-220: ผลตรวจสภาพมือสองที่ร้านกรอกใน Stock — ข้อความพร้อมโชว์ · null = ยังไม่กรอก */
  conditionReport?: {
    checkedAt: string | null;
    screen: string | null;
    body: string | null;
    camera: string | null;
    faceId: string | null;
    accessories: string | null;
    conditionNote: string | null;
    warrantyTerms: string | null;
  } | null;
}

function safeProductsReturn(raw: string | null) {
  return raw && /^\/products(?:\?|$)/.test(raw) ? raw : "/products";
}

export default function ProductDetailPage() {
  const params = useParams();
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-base" />}>
      <ProductDetailContent key={String(params.id)} />
    </Suspense>
  );
}

function ProductDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedVariantId = searchParams.get("variant");
  const returnTo = safeProductsReturn(searchParams.get("returnTo"));
  const { add } = useCart();
  const reduceMotion = useReducedMotion();
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [reviewCount, setReviewCount] = useState<number | null>(null);
  const options = item?.options ?? [];
  const selOption = item?.type === "MODEL" ? initialProductOption(options, requestedVariantId) : null;
  const selColor = selOption?.color ?? null;
  const selStorage = selOption?.storage ?? null;
  const plan = useProductPlan(item && item.type !== "GROUP" && !item.sold ? {
    type: item.type, id: item.id, storage: selStorage, variantId: selOption?.variantId ?? null,
  } : null);
  const installment = plan.info;
  useEffect(() => {
    if (installment && location.hash === "#installment-box") {
      const frame = requestAnimationFrame(() => {
        document.getElementById("installment-box")?.scrollIntoView({ block: "start", behavior: "instant" });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [installment]);

  const [installmentReq, setInstallmentReq] = useState<InstallmentInterest | null>(null);   // เปิดฟอร์มผ่อน (snapshot เครื่อง+แผน)
  // ซื้อผ่าน LINE: คูปองที่ลดมากสุด + ชื่อ/เบอร์ผู้ซื้อ แนบไปในข้อความ (เดิมคูปองเห็น/ใช้ได้ที่หน้า checkout หน้าเดียว)
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  useEffect(() => {
    if (WEB_CHECKOUT) return;
    let alive = true;
    const f = requestAnimationFrame(() => { const u = readStoredUser(); if (alive && u) setBuyer({ name: u.name, tel: u.tel }); });
    // คนที่ไม่ล็อกอิน (หน้าสินค้าเปิดสาธารณะ) ไม่มีคูปอง — ไม่ต้องยิง (ได้ 401 ทุกครั้ง)
    if (readStoredUser()) {
      api.get<Coupon[]>("/coupons/mine")
        .then((r) => { if (alive) setCoupon(bestCoupon(Array.isArray(r.data) ? r.data : [])); })
        .catch(() => { /* ไม่มีคูปอง/ผิดพลาด → ส่งข้อความโดยไม่มีโค้ด */ });
    }
    return () => { alive = false; cancelAnimationFrame(f); };
  }, []);

  useEffect(() => {
    let current = true;
    const fetchItem = async () => {
      try {
        const raw = Array.isArray(params.id) ? params.id[0] : params.id;
        const id = decodeURIComponent(raw || "");
        const found = await getCatalogItem<CatalogItem>(id);
        if (!current) return;
        setItem(found);
        if (!found) toast.error("ไม่พบสินค้านี้");
      } catch (error) {
        if (!current) return;
        console.error("Error fetching item:", error);
        toast.error("โหลดข้อมูลสินค้าไม่สำเร็จ");
      } finally {
        if (current) setIsLoading(false);
      }
    };
    if (params.id) fetchItem();
    return () => { current = false; };
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="page-wrapper min-h-screen bg-bg-base">
        <div className="container-dd pt-6 pb-48 md:py-10">
          <div className="skeleton mb-4 h-4 w-64 rounded" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* ให้ตรงกับ stage รูปจริง (h-[min(52vh,420px)] lg:aspect-square) กันหน้ากระตุกตอนโหลดเสร็จ */}
            <div className="skeleton h-[min(52vh,420px)] w-full rounded-2xl lg:aspect-square lg:h-auto" />
            <div className="space-y-4">
              <div className="skeleton h-3 w-32 rounded" />
              <div className="skeleton h-8 w-3/4 rounded" />
              <div className="flex gap-2"><div className="skeleton h-6 w-20 rounded-full" /><div className="skeleton h-6 w-24 rounded-full" /></div>
              <div className="skeleton h-24 w-full rounded-2xl" />
              <div className="skeleton h-10 w-1/2 rounded" />
              <div className="space-y-2 pt-4"><div className="skeleton h-3 w-full rounded" /><div className="skeleton h-3 w-5/6 rounded" /><div className="skeleton h-3 w-2/3 rounded" /></div>
              <div className="flex gap-3 pt-4"><div className="skeleton h-12 flex-1 rounded-full" /><div className="skeleton h-12 flex-1 rounded-full" /></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg-base px-4 text-center">
        <Smartphone size={56} className="mb-5 text-text-disabled" />
        <h1 className="text-2xl font-bold text-text-heading">ไม่พบสินค้านี้</h1>
        <p className="mb-7 mt-2 text-sm text-text-muted">สินค้าอาจถูกขายไปแล้ว หรือ URL ไม่ถูกต้อง</p>
        <Link href="/products" className="btn-primary">ดูสินค้าทั้งหมด</Link>
      </div>
    );
  }

  const isNew = item.condition === "NEW";
  const isUnit = item.type === "UNIT";
  const isModel = item.type === "MODEL";
  const isAccessory = item.type === "GROUP";   // อุปกรณ์เสริม — ไม่มีผ่อน


  // มือ 1 (MODEL): ตัวเลือกสี/ความจุ
  const colors = Array.from(new Set(options.map((o) => o.color).filter((c): c is string => !!c)));
  const storagesForColor = (c: string | null) =>
    Array.from(new Set(options.filter((o) => o.color === c).map((o) => o.storage).filter((s): s is string => !!s)));
  // ค่าที่ใช้แสดง/ซื้อ (MODEL ใช้ option ที่เลือก, อื่น ๆ ใช้ item)
  const effPrice = isModel ? (selOption?.price ?? null) : item.minPrice;
  const effQty = isModel ? (selOption?.quantity ?? 0) : item.quantity;
  const effVariantId = isModel ? (selOption?.variantId ?? item.variantId) : item.variantId;
  const effColor = isModel ? (selOption?.color ?? null) : item.color;
  const effStorage = isModel ? (selOption?.storage ?? null) : item.storage;
  // gallery รวมรูปปก (index 0) อยู่แล้ว → ใช้ gallery ตรง ๆ + dedupe กันรูปซ้ำ (cover ซ้ำ / URL ซ้ำจาก Stock)
  const rawImages = isModel
    ? (selOption?.gallery && selOption.gallery.length > 0 ? selOption.gallery : (selOption?.imageUrl ? [selOption.imageUrl] : []))
    : (item.gallery && item.gallery.length > 0 ? item.gallery : (item.imageUrl ? [item.imageUrl] : []));
  const images = Array.from(new Set(rawImages.filter((x): x is string => !!x)));
  const mainImg = images[activeImg] ?? images[0] ?? null;
  const canBuy = buyStatus(!!item.sold, effQty, effPrice, item.stockState) === "available";
  const selected = installment && selectedQuote(installment, effPrice, plan.choice);
  const howToParams = new URLSearchParams({ product: item.id, returnTo });
  if (selOption) howToParams.set("variant", selOption.variantId);
  const pickOption = (option?: VariantOption) => {
    if (!option || option === selOption) return;
    const url = new URL(window.location.href);
    url.searchParams.set("variant", option.variantId);
    url.hash = "";
    window.history.replaceState(null, "", url);
    setActiveImg(0);
  };
  const pickColor = (color: string) => {
    const matches = options.filter(o => o.color === color);
    pickOption(matches.find(o => o.storage === selStorage && o.quantity > 0)
      ?? matches.find(o => o.quantity > 0) ?? matches[0]);
  };

  /** snapshot เครื่อง + แผนที่ลูกค้าเห็นตอนกดยืนยันผ่อน (ราคา/แผนใน Stock เปลี่ยนภายหลังได้) */
  const installmentSnapshot = (sel: InstallmentSelection | null): InstallmentInterest => ({
    catalogId: isModel ? effVariantId : item.id,
    productName: item.productName,
    color: effColor,
    storage: effStorage,
    conditionLabel: item.conditionLabel,
    sku: item.sku,
    imei: isUnit ? item.imei : null,
    price: effPrice,
    planLabel: sel?.planLabel ?? null,
    downPayment: sel?.downPayment ?? null,
    months: sel?.months ?? null,
    monthly: sel?.monthly ?? null,
    note: "",
  });

  const toCartItem = () => ({
    catalogId: isModel ? effVariantId : item.id,
    type: (isModel ? "GROUP" : item.type) as "UNIT" | "GROUP",
    productName: item.productName, variantId: effVariantId,
    condition: item.condition, conditionLabel: item.conditionLabel, sku: item.sku,
    color: effColor, storage: effStorage,
    imageUrl: isModel ? (selOption?.imageUrl ?? item.imageUrl) : item.imageUrl,
    unitPrice: effPrice ?? 0, maxStock: isModel ? effQty : (item.type === "UNIT" ? 1 : item.quantity),
  });
  const addToCart = () => {
    const r = add(toCartItem());
    if (r.ok) toast.success("เพิ่มลงตะกร้าแล้ว");
    else toast(r.reason || "เพิ่มไม่ได้", { icon: <ShoppingCart size={18} className="text-yellow-hover" /> });
  };
  const buyNow = () => {
    const r = add(toCartItem());
    if (r.ok || r.reason === "เครื่องนี้อยู่ในตะกร้าแล้ว") router.push("/checkout");
    else toast(r.reason || "เพิ่มไม่ได้", { icon: <ShoppingCart size={18} className="text-yellow-hover" /> });
  };
  const priceText = baht(effPrice, "สอบถามราคา");
  // ผ่อนเริ่มต้น = งวดที่ถูกที่สุด "ข้ามทุกแผน" — จับคู่ ดาวน์+ค่างวด ให้มาจากแผนเดียวกัน (ไม่ปนแผน)
  const installmentPlansForCalc = installment ? plansOf(installment) : [];
  let bestInstallmentTerm: InstallmentInfo["terms"][number] | null = null;
  let bestInstallmentDown: number | null = installment?.downPayment ?? null;
  for (const p of installmentPlansForCalc) {
    for (const t of p.terms ?? []) {
      if (!bestInstallmentTerm || t.monthly < bestInstallmentTerm.monthly) {
        bestInstallmentTerm = t;
        bestInstallmentDown = t.down ?? p.down;   // ดาวน์เฉพาะงวด (ถ้าตั้ง) ไม่งั้นดาวน์ของ "แผนเดียวกัน" กับค่างวดที่ถูกที่สุด
      }
    }
  }
  // FIX-217: โปรจาก Stock ของตัวที่เลือกอยู่ — effPrice เป็นราคาโปรแล้ว · ราคาเดิมยังโชว์คู่กัน (โปรมีกำหนดเวลา)
  const flash = item.sold ? null : isModel
    ? stockPromo(effPrice, selOption?.originalPrice, selOption?.promoName, selOption?.promoEndsAt)
    : stockPromo(effPrice, item.originalMinPrice, item.promoName, item.promoEndsAt);

  // ซื้อผ่าน LINE — สถานะยึดตัวเลือกที่เลือกอยู่ (effQty/effPrice) ชุดเดียวกับเงื่อนไขปุ่มเดิม (canBuy)
  const status: BuyStatus = buyStatus(!!item.sold, effQty, effPrice, item.stockState);
  const reserved = reservedLabel(item.stockState);   // FIX-214
  const buyMessage = buildBuyMessage({
    status, productName: item.productName, color: effColor, storage: effStorage, conditionLabel: item.conditionLabel,
    sku: item.sku, imei: isUnit ? item.imei : null,
    price: flash?.priceBefore ?? effPrice, promo: flash?.priceBefore != null ? flash : null, coupon, buyer,
    url: `${window.location.origin}/products/${encodeURIComponent(item.id)}${isModel ? `?variant=${encodeURIComponent(effVariantId)}` : ""}`,
  });
  // กดแล้ว: คัดลอกข้อความสำรอง (เดสก์ท็อปไม่มีแอป LINE ข้อความจะหาย) + นับสถิติดีมานด์ — ไม่ขวางการเปิด LINE
  const onBuyViaLine = () => {
    navigator.clipboard?.writeText(buyMessage).catch(() => { /* ไม่เป็นไร */ });
    api.post("/intent", { service: intentForCondition(item.condition) }).catch(() => {});
  };
  const BUY_LABEL: Record<BuyStatus, { title: string; sub: string; short: string }> = {
    available: { title: "ซื้อเครื่องนี้ · ทักแอดมินทาง LINE", sub: "แอดมินยืนยันสต็อก ราคา และนัดรับ/จัดส่งให้ในแชท", short: "ซื้อ · ทัก LINE" },
    out: { title: "สอบถาม / สั่งจอง ทาง LINE", sub: "สินค้าหมดชั่วคราว — แอดมินเช็คของเข้าให้", short: "สั่งจอง · LINE" },
    sold: { title: "สอบถามเครื่องอื่นทาง LINE", sub: "เครื่องนี้ขายแล้ว — แอดมินหาเครื่องที่ใกล้เคียงให้", short: "ถามรุ่นอื่น · LINE" },
    reserved: { title: "สอบถามเครื่องอื่นทาง LINE", sub: "เครื่องนี้มีลูกค้าจอง/วางมัดจำแล้ว — แอดมินหาเครื่องที่ใกล้เคียงให้", short: "ถามรุ่นอื่น · LINE" },
    "ask-price": { title: "สอบถามราคาทาง LINE", sub: "แอดมินแจ้งราคาและโปรโมชันล่าสุดให้", short: "ถามราคา · LINE" },
  };
  // มือสองที่ไม่มีวันประกัน → "ยังไม่ได้ระบุ" (ไม่ default เป็น "ตรวจเช็คแล้ว" ที่ดูเหมือนตรวจ — plan S13)
  const warranty = item.warrantyExpire
    ? `ประกันถึง ${new Date(item.warrantyExpire).toLocaleDateString("th-TH")}`
    : isNew ? "ประกันศูนย์ 1 ปี" : "ยังไม่ได้ระบุ";

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <nav aria-label="breadcrumb" className={styles.crumb}>
          <Link href="/">หน้าหลัก</Link><ChevronRight size={14} />
          <button className={styles.mobileBack} onClick={() => router.push(returnTo)} aria-label={`กลับไปหน้าสินค้าทั้งหมดจาก ${item.productName}`}>สินค้าทั้งหมด</button>
          <Link className={styles.desktopBack} href={returnTo}>สินค้าทั้งหมด</Link>
          <ChevronRight size={14} /><span>{item.productName}</span>
          <button onClick={() => router.push(returnTo)} className={styles.back}><ArrowLeft size={16} /> ย้อนกลับ</button>
        </nav>
        <div className={styles.layout}>
          <div className={styles.gallery}>
            <div className={styles.stage}>
              <span className={styles.condition}>{item.conditionLabel}</span>
              <div className="absolute right-3 top-3 z-30">
                <SaveProductButton id={item.id} name={item.productName} />
              </div>
              {/* เครื่องขายแล้ว — ป้ายทับกลางรูป */}
              {item.sold && (
                <span className="absolute inset-0 z-20 flex items-center justify-center">
                  <span className="-rotate-12 rounded-xl border-2 border-white/90 bg-text-heading/85 px-6 py-2 text-2xl font-extrabold tracking-wide text-white shadow-xl">
                    ขายแล้ว
                  </span>
                </span>
              )}
              {!item.sold && reserved && (
                <span className="absolute inset-0 z-20 flex items-center justify-center">
                  <span className="-rotate-12 rounded-xl border-2 border-white/90 bg-amber-600/90 px-6 py-2 text-2xl font-extrabold tracking-wide text-white shadow-xl">
                    {reserved}
                  </span>
                </span>
              )}
              <AnimatePresence mode="wait" initial={false}>
                {mainImg ? (
                  <motion.div
                    key={mainImg}
                    className="relative h-full w-full"
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                    transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
                  >
                    {/* รูปฝั่ง Stock ผ่าน normalize (ตัดขอบว่าง + margin สม่ำเสมอที่ต้นทาง) แล้ว —
                        ทั้งมือ 1/มือ 2/อุปกรณ์เสริมเฟรมเท่ากัน → object-contain ล้วน เต็มกรอบพอดี ไม่ต้อง zoom ชดเชยรายชนิด */}
                    {/* loader → ขอรูปที่ BFF ย่อ+แคชไว้แล้วโดยตรง (เดิมผ่าน optimizer ของ Vercel ที่ต้องดึงต้นฉบับมา re-encode อีกรอบ) */}
                    <Image src={mainImg} alt={item.productName} fill priority loader={stockImageLoader} sizes="(max-width: 1024px) 92vw, 46vw"
                           className={`object-contain transition-transform duration-300 ${item.sold ? "opacity-40 grayscale" : ""}`} />
                  </motion.div>
                ) : (
                  <div className="grid justify-items-center gap-3 text-sm text-text-muted">
                    <Smartphone size={80} className="text-text-disabled" />
                    ยังไม่มีรูปสินค้าตัวเลือกนี้
                  </div>
                )}
              </AnimatePresence>
            </div>
            {images.length > 1 && (
              <div className="mt-4 rounded-2xl border border-border-default bg-white/80 p-3 backdrop-blur-sm">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-text-heading">ภาพสินค้าหลายมุม</p>
                  <p className="text-[11px] text-text-muted">{images.length} ภาพ · เลือกดูรายละเอียดได้</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {images.map((src, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImg(i)}
                      className={`h-16 w-16 overflow-hidden rounded-lg border bg-white p-1 transition ${i === activeImg ? "border-yellow ring-2 ring-yellow" : "border-border-default hover:border-text-muted"}`}
                      aria-label={`ดูรูปที่ ${i + 1}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={stockImageAt(src, 200)} alt={`${item.productName} รูปที่ ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={styles.info}>
            <h1>{item.productName}</h1>
            <p className={styles.variant}>{[effStorage, effColor, item.conditionLabel, item.grade && `เกรด ${item.grade}`].filter(Boolean).join(" · ")}</p>
            <div className={styles.meta}>
              <a href={reviewCount ? "#product-reviews" : "/reviews#photos"}>
                <Star size={18} fill="#ffd400" /> {reviewCount ? `อ่านรีวิวรุ่นนี้ (${reviewCount})` : "ดูรีวิวลูกค้า"} <ChevronRight size={16} />
              </a>
              {item.sold || reserved || effQty <= 0 ? (
                <span className="text-amber-800"><XCircle size={15} /> {item.sold ? "ขายแล้ว" : reserved || "สินค้าหมดชั่วคราว"}</span>
              ) : <span className="text-success-text"><CheckCircle2 size={15} /> {isUnit ? "พร้อมส่ง" : `พร้อมส่ง ${effQty} ชิ้น`}</span>}
              {item.avgBatteryHealth != null && <span><BatteryMedium size={16} /> แบตเตอรี่ {item.avgBatteryHealth}%</span>}
            </div>
            <div className={styles.cash}>
              ราคาซื้อสด
              <div>
                {flash?.priceBefore != null && <del>{baht(flash.priceBefore)}</del>}
                <strong>{priceText}{isAccessory && item.maxPrice != null && item.maxPrice !== item.minPrice ? ` – ${baht(item.maxPrice)}` : ""}</strong>
              </div>
            </div>
              {flash && (
                <div className={styles.promo}>
                  <span className="inline-flex items-center gap-1 rounded-full bg-yellow px-2.5 py-0.5 text-xs font-bold text-text-heading"><Zap size={11} className="fill-text-heading" /> {flash.label}</span>
                  <span className="text-sm font-semibold">{flash.name}</span>
                  <FlashCountdown endAt={flash.endAt} />
                  <span className="w-full text-xs">
                    ราคาพิเศษช่วงเวลาจำกัด{flash.priceBefore != null ? ` · ราคาปกติ ฿${flash.priceBefore.toLocaleString()}` : ""} · หมดโปรกลับเป็นราคาปกติ
                  </span>
                </div>
              )}

            {isModel && options.length > 0 && (
              <div className={styles.options}>
                {colors.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-semibold text-text-heading">สี</p>
                    <div className="flex flex-wrap gap-2">
                      {colors.map((c) => {
                        const opt = options.find((o) => o.color === c);
                        const active = c === selColor;
                        // สีที่หมดสต๊อก (ทุกความจุ qty 0) → โชว์จาง + ป้าย "หมด" แบบ Shopee (ยังกดดูได้)
                        const soldOut = !options.some((o) => o.color === c && o.quantity > 0);
                        return (
                          <button
                            key={c}
                            aria-pressed={active} onClick={() => pickColor(c)}
                            title={soldOut ? `${c} — สินค้าหมด (รอเติมสต๊อก)` : c}
                            className={`relative flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${active ? "border-yellow ring-2 ring-yellow text-text-heading" : "border-border-default text-text-body hover:border-text-muted"} ${soldOut ? "opacity-40" : ""}`}
                          >
                            {opt?.imageUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={stockImageAt(opt.imageUrl, 200)} alt="" className={`h-7 w-7 rounded object-cover ${soldOut ? "grayscale" : ""}`} />
                            )}
                            {c}
                            {soldOut && <span className="ml-1 rounded bg-text-heading/10 px-1 text-[11px] font-medium text-text-muted">หมด</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {storagesForColor(selColor).length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-semibold text-text-heading">ความจุ</p>
                    <div className="flex flex-wrap gap-2">
                      {storagesForColor(selColor).map((s) => {
                        const opt = options.find((o) => o.color === selColor && o.storage === s);
                        const out = !opt || opt.quantity <= 0;
                        const active = s === selStorage;
                        return (
                          <button
                            key={s}
                            aria-pressed={active} onClick={() => pickOption(opt)}
                            disabled={out}
                            className={`rounded-xl border px-4 py-2 text-sm transition ${active ? "border-yellow ring-2 ring-yellow text-text-heading" : "border-border-default text-text-body hover:border-text-muted"} ${out ? "opacity-40" : ""}`}
                          >
                            {s}{out ? " · หมด" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isAccessory && !item.sold && (
              <div className={styles.plans}>
                {plan.loading && <p role="status">กำลังโหลดแผนผ่อน…</p>}
                {plan.failed && <p role="alert">โหลดแผนผ่อนไม่สำเร็จ <button className="underline" onClick={plan.retry}>ลองอีกครั้ง</button></p>}
                {installment && (
                  <InstallmentBox key={effVariantId} info={installment} price={effPrice} choice={plan.choice} onChange={plan.select}
                    onConfirm={sel => setInstallmentReq(installmentSnapshot(sel))} />
                )}
                <div className={styles.more}>
                  {bestInstallmentTerm && <span>ผ่อนเริ่ม {baht(bestInstallmentTerm.monthly)}/เดือน · ดาวน์ {baht(bestInstallmentDown)}</span>}
                  <Link href={`/installments?${howToParams}`}>ดูวิธีผ่อน <ChevronRight size={16} /></Link>
                </div>
              </div>
            )}

            <div className={styles.details}>
              <p className="text-sm text-text-muted">{item.brand} · {item.category}</p>
              <h2 className="font-bold text-text-heading">รายละเอียด</h2>

              <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">สภาพเครื่อง</span><span className="col-span-2 font-medium text-text-heading">{item.conditionLabel}</span></div>
              <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">หมวดหมู่</span><span className="col-span-2 font-medium text-text-heading">{item.category}</span></div>
              {effColor && <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">สี</span><span className="col-span-2 font-medium text-text-heading">{effColor}</span></div>}
              {effStorage && <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">ความจุ</span><span className="col-span-2 font-medium text-text-heading">{effStorage}</span></div>}
              {isUnit && item.imei && <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">IMEI</span><span className="col-span-2 flex items-center gap-1.5 font-mono text-xs text-text-body"><Hash size={13} /> {item.imei}</span></div>}
              <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">SKU</span><span className="col-span-2 font-mono text-xs text-text-body">{item.sku}</span></div>
              {!isUnit && <div className="grid grid-cols-3 gap-2 text-sm"><span className="text-text-muted">การรับประกัน</span><span className="col-span-2 flex items-center gap-2 font-medium text-success-text"><ShieldCheck size={16} /> {warranty}</span></div>}

              <p className="text-xs text-text-muted">ประกันตามเงื่อนไขสินค้า · สต็อกอัปเดตเรียลไทม์ · จัดส่งทั่วไทย</p>
              {/* มือสอง: กล่องความมั่นใจ — ของจริงจาก Stock + "ยังไม่ได้ระบุ" สำหรับที่ยังไม่บันทึก (S13) */}
              {isUnit && (
                <ProductConfidence data={{
                  grade: item.grade,
                  batteryHealth: item.avgBatteryHealth,
                  warrantyExpire: item.warrantyExpire,
                  warrantyTerms: item.conditionReport?.warrantyTerms,
                  photoCount: item.photoCount ?? (item.gallery?.length ?? null),
                  stockState: item.stockState ?? (item.sold ? "SOLD" : "AVAILABLE"),
                  // FIX-220: ผลตรวจที่ร้านกรอกใน Stock (รับเข้า/แก้ไขเครื่อง)
                  batteryCheckedAt: item.conditionReport?.checkedAt,
                  inspection: item.conditionReport ? {
                    screen: item.conditionReport.screen, body: item.conditionReport.body,
                    camera: item.conditionReport.camera, faceId: item.conditionReport.faceId,
                  } : null,
                  accessories: item.conditionReport?.accessories,
                  defectNotes: item.conditionReport?.conditionNote,
                }} />
              )}
            </div>

            <div className="mt-8 space-y-3">
              {WEB_CHECKOUT ? (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button disabled={!canBuy} onClick={addToCart} className="btn-secondary flex-1 py-3.5 text-base disabled:opacity-40">
                    <ShoppingCart size={20} /> เพิ่มลงตะกร้า
                  </button>
                  <button disabled={!canBuy} onClick={buyNow} className="btn-primary flex-1 py-3.5 text-base disabled:opacity-40">
                    <Zap size={20} /> {item.sold ? "ขายแล้ว" : reserved ? reserved : effQty > 0 ? (effPrice == null ? "สอบถามราคา" : "ซื้อเลย") : "สินค้าหมด"}
                  </button>
                </div>
              ) : (
                /* ปิดการสั่งบนเว็บ — ปิดการขายในแชท LINE พร้อมรายละเอียดเครื่อง/โปร/คูปอง/ผู้ซื้อ */
                <a href={lineChatUrl(buyMessage)} target="_blank" rel="noopener noreferrer" onClick={onBuyViaLine}
                  className="line-cta group flex w-full items-center gap-3 rounded-full bg-line px-5 py-3.5 text-white shadow-[var(--shadow-line)] transition-transform hover:-translate-y-0.5">
                  <MessageCircle size={24} className="flex-shrink-0" />
                  <span className="flex flex-col text-left leading-tight">
                    <span className="text-base font-bold">{BUY_LABEL[status].title}</span>
                    <span className="text-[11px] font-medium text-white/85">{BUY_LABEL[status].sub}</span>
                  </span>
                  <ChevronRight size={20} className="ml-auto flex-shrink-0 transition-transform group-hover:translate-x-1" />
                </a>
              )}
              {/* ผ่อน (ยังไม่มีตารางผ่อน) → ฟอร์มแนบบัตรประชาชน แล้วส่งเข้า LINE · มีตารางผ่อน = ปุ่มอยู่ใน InstallmentBox */}
              {!item.sold && !plan.loading && !installment && !isAccessory && (
                <button type="button" onClick={() => setInstallmentReq(installmentSnapshot(null))}
                  className={`group flex w-full items-center gap-3 rounded-full px-5 py-3.5 transition-transform hover:-translate-y-0.5 ${WEB_CHECKOUT
                    ? "line-cta bg-line text-white shadow-[var(--shadow-line)]"
                    : "border-2 border-line bg-white text-text-heading"}`}>
                  <IdCard size={24} className={`flex-shrink-0 ${WEB_CHECKOUT ? "" : "text-line"}`} />
                  <span className="flex flex-col text-left leading-tight">
                    <span className="text-base font-bold">ยืนยันผ่อนเครื่องนี้</span>
                    <span className={`text-[11px] font-medium ${WEB_CHECKOUT ? "text-white/85" : "text-text-muted"}`}>แนบบัตรประชาชนใบเดียว · อนุมัติไวใน 1 วัน · ไม่ต้องใช้บัตรเครดิต</span>
                  </span>
                  <ChevronRight size={20} className="ml-auto flex-shrink-0 transition-transform group-hover:translate-x-1" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* คลิปที่ร้านถ่ายเครื่องนี้/รุ่นนี้ (ซ่อนเองถ้าไม่มี) */}
        <ProductClipsSection item={item} />

        {/* รีวิวจากผู้ซื้อจริง (histogram + filter + relevance sort แบบ Shopee) */}
        {/* S15B: UNIT/GROUP จับกลุ่มรีวิวด้วย variantId (เสถียร) · MODEL คร่อมหลาย variant → ใช้ชื่อ */}
        <ProductReviews onCount={setReviewCount} productName={item.productName} variantId={item.type === "MODEL" ? undefined : item.variantId} />
      </div>

      {/* Sticky decision bar (มือถือ): ให้เทียบซื้อสดกับผ่อนได้ในจุดตัดสินใจเดียว */}
      <div className={styles.dock} data-plan-bar>
        <div className={styles.quote}>
          <span>ซื้อสด <b>{priceText}</b></span>
          {selected?.monthly != null && <span>ยอดที่คุณเลือก <b>{baht(selected.monthly)}/ด.</b></span>}
          {WEB_CHECKOUT && (
            <button disabled={!canBuy} onClick={addToCart} aria-label="เพิ่มลงตะกร้า" className="btn-secondary ml-auto px-3 py-2.5 disabled:opacity-40">
              <ShoppingCart size={18} />
            </button>
          )}
        </div>
        <div className={styles.dockActions}>
          {WEB_CHECKOUT ? (
            <button disabled={!canBuy} onClick={buyNow} className="btn-secondary border-text-heading bg-white py-3 text-sm font-bold disabled:opacity-40">
              <Zap size={17} /> {item.sold ? "ขายแล้ว" : reserved ? reserved : effQty > 0 ? "ซื้อสด" : "สินค้าหมด"}
            </button>
          ) : (
            <a href={lineChatUrl(buyMessage)} target="_blank" rel="noopener noreferrer" onClick={onBuyViaLine}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-3 text-sm font-bold ${bestInstallmentTerm
                ? "border border-line bg-white text-line" : "bg-line text-white shadow-[var(--shadow-line)]"}`}>
              <MessageCircle size={17} /> {BUY_LABEL[status].short}
            </a>
          )}
          {/* พาไปกล่องผ่อนก่อน — ให้เลือกแผน/งวดเองแล้วค่อยยืนยัน (ไม่ข้ามไปส่งด้วยแผนที่ไม่ได้เลือก) */}
          {bestInstallmentTerm && (
            <button type="button" onClick={() => document.getElementById("installment-box")?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" })}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-yellow px-3 py-3 text-sm font-bold text-text-heading">
              <CreditCard size={17} /> ผ่อนเริ่ม {baht(bestInstallmentTerm.monthly)}
            </button>
          )}
        </div>
      </div>

      {installmentReq && <InstallmentRequestDialog product={installmentReq} onClose={() => setInstallmentReq(null)} />}
    </div>
  );
}

/** นับถอยหลังโปร (โชว์เมื่อเหลือ < 72 ชม. — ไกลกว่านั้นโชว์วันสิ้นสุด) */
function FlashCountdown({ endAt }: { endAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endAt]);
  if (!endAt) return null;
  const end = new Date(endAt).getTime();
  if (isNaN(end)) return null;
  const left = end - now;
  if (left <= 0) return null;
  if (left > 72 * 3600_000) {
    return <span className="text-xs font-medium text-price">ถึง {new Date(endAt).toLocaleDateString("th-TH", { day: "numeric", month: "short" })}</span>;
  }
  const h = Math.floor(left / 3600_000), m = Math.floor((left % 3600_000) / 60_000), sec = Math.floor((left % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-price">
      เหลือ {pad(h)}:{pad(m)}:{pad(sec)}
    </span>
  );
}
