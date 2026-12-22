"use client";
import { useState, useEffect, useMemo } from "react";
import api from "@/lib/api";
import { getCatalog } from "@/lib/catalog";
import { LINE_URL } from "@/lib/contact";
import { stockPromo } from "@/lib/promo";
import { buildInstLookup, type InstallmentPlan, type InstallmentSerial, type InstInfo } from "@/lib/installment";
import {
  Zap, ShieldCheck, Smartphone, CreditCard,
  MessageCircle, ChevronRight, Sparkles, ArrowRight, Star
} from "lucide-react";
import SaveProductButton from "@/components/store/SaveProductButton";
import Link from "next/link";
import Image from "next/image";
import { stockImageLoader, IMAGE_BLUR_DATA_URL } from "@/lib/imageLoader";
import Reveal from "@/components/Reveal";
import Tilt from "@/components/Tilt";
import FeaturedPhones, { available, type HomeItem } from "@/components/store/FeaturedPhones";
import BudgetPicker from "@/components/store/BudgetPicker";
import styles from "@/components/store/FeaturedPhones.module.css";
import { reservedLabel } from "@/lib/commerce";
import { baht } from "@/lib/money";
import PromoCarousel from "@/components/PromoCarousel";
import ReviewsSection from "@/components/ReviewsSection";
import SocialReviewsSection from "@/components/reviews/SocialReviewsSection";
import StoreTeaser from "@/components/store/StoreTeaser";
import ProductClipsSection from "@/components/clips/ProductClipsSection";
import { ProductGridSkeleton } from "@/components/Skeletons";

export default function Home() {
  const [budget, setBudget] = useState(false);
  const [products, setProducts] = useState<HomeItem[]>([]);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [serials, setSerials] = useState<InstallmentSerial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const [catalog, plan, ser] = await Promise.all([
          getCatalog<HomeItem>(),
          api.get("/installment/plans").catch(() => ({ data: [] })),
          api.get("/installment/serials").catch(() => ({ data: [] })),
        ]);
        setProducts(catalog);
        setPlans(Array.isArray(plan.data) ? plan.data : []);
        setSerials(Array.isArray(ser.data) ? ser.data : []);
      } catch (error) {
        console.error("Error fetching catalog:", error);
        setLoadError(true);   // โชว์ error จริง — ไม่หลอกผู้ใช้ว่า "ยังไม่มีสินค้า"
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const instFor = useMemo(() => buildInstLookup(plans, serials), [plans, serials]);

  return (
    <div className={`page-wrapper flex min-h-screen flex-col ${styles.home}`}>
      <FeaturedPhones products={products} loading={isLoading} onBudget={() => setBudget(true)} />
      {budget && <BudgetPicker items={products} instFor={instFor} loading={isLoading} close={() => setBudget(false)} />}

      <section className={styles.featured} aria-labelledby="recommended">
        <div className={styles.top}>
          <h2 id="recommended">สินค้าแนะนำ</h2>
          <Link href="/products">ดูสินค้าทั้งหมด <ArrowRight size={17} /></Link>
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={4} />
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-border-default bg-bg-subtle py-16 text-center">
            <Smartphone size={40} className="mx-auto mb-3 text-text-disabled" />
            <p className="font-bold text-text-heading">โหลดสินค้าไม่สำเร็จ</p>
            <p className="mt-1 text-sm text-text-muted">กรุณาลองใหม่อีกครั้ง หรือทักไลน์สอบถามได้เลย</p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-default py-16 text-center text-text-muted">
            ยังไม่มีสินค้าในระบบ
          </div>
        ) : (
          <Reveal className={`reveal-stagger ${styles.cards}`}>
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} inst={instFor(product)} />
            ))}
          </Reveal>
        )}
      </section>

      <div className={styles.reviews} id="reviews">
        <SocialReviewsSection />
        <ReviewsSection />
      </div>

      {/* ===================== PROMO CAROUSEL ===================== */}
      <PromoCarousel />

      {/* ===================== 3 STEPS ===================== */}
      <section className="container-dd py-12 md:py-16">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-text-heading md:text-3xl">3 ขั้นตอนง่ายๆ รับเครื่องทันที</h2>
          <p className="mt-2 text-text-muted">ผ่อนไอโฟนไม่ยุ่งยาก ทำตามนี้ได้เลย</p>
        </div>
        <Reveal className="reveal-stagger grid grid-cols-1 gap-5 sm:grid-cols-3">
          {steps.map((step, idx) => (
            <div key={idx} className="card-dd text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-yellow text-lg font-bold text-text-heading">
                {idx + 1}
              </div>
              <h3 className="mb-2 text-lg font-bold text-text-heading">{step.title}</h3>
              <p className="text-sm text-text-muted">{step.desc}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* ===================== WHY CHOOSE US ===================== */}
      <section className="bg-bg-subtle py-12 md:py-16">
        <div className="container-dd">
          <div className="mb-8 text-center">
            <p className="section-label justify-center">ทำไมต้องดีดีโมบาย</p>
            <h2 className="text-2xl font-bold text-text-heading md:text-3xl">ร้านมือถือที่เข้าใจคุณมากที่สุด</h2>
          </div>
          <Reveal className="reveal-stagger grid grid-cols-1 gap-5 sm:grid-cols-3">
            {features.map((item, index) => (
              <div key={index} className="card-dd">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-yellow text-text-heading">
                  {item.icon}
                </div>
                <h3 className="mb-2 text-lg font-bold text-text-heading">{item.title}</h3>
                <p className="text-sm leading-relaxed text-text-muted">{item.desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* คลิปสินค้าที่ร้านถ่ายเอง (หลังบ้าน → คลิปสินค้า · ซ่อนอัตโนมัติถ้ายังไม่มีคลิป) */}
      <ProductClipsSection />

      {/* ===================== CTA ===================== */}
      {/* หน้าร้าน + ทีมงาน (รูปจากหลังบ้าน · ซ่อนอัตโนมัติถ้ายังไม่มีรูป) */}
      <StoreTeaser />

      <section className="container-dd pb-12 md:pb-16">
        <Reveal>
        <div className="rounded-3xl bg-yellow px-6 py-10 text-center md:px-16 md:py-14">
          <h2 className="text-2xl font-bold text-text-heading md:text-3xl">พร้อมเป็นเจ้าของเครื่องใหม่แล้วหรือยัง?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-text-heading/70 md:text-base">
            ไม่ต้องรอเก็บเงินก้อน ทักแชทหาแอดมินวันนี้ ประเมินสิทธิ์ฟรี ไม่มีค่าใช้จ่ายแอบแฝง
          </p>
          <a href={LINE_URL} target="_blank" rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-text-heading px-7 py-3 font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5">
            <MessageCircle size={20} /> ทักไลน์สอบถามเลย
          </a>
        </div>
        </Reveal>
      </section>

    </div>
  );
}

function ProductCard({ product, inst }: { product: HomeItem; inst?: InstInfo | null }) {
  const status = product.sold ? "ขายแล้ว" : reservedLabel(product.stockState) || (!available(product) ? "หมดชั่วคราว" : null);
  const flash = status ? null : stockPromo(product.minPrice, product.originalMinPrice, product.promoName, product.promoEndsAt);
  const choices = product.options?.filter(option => option && (option.quantity == null || option.quantity > 0));
  const specs = choices?.length === 1 ? choices[0] : null;
  const detail = choices && choices.length > 1
    ? `มี ${choices.length} ตัวเลือก`
    : [product.storage ?? specs?.storage, product.color ?? specs?.color].filter(Boolean).join(" · ");
  return (
    <Tilt className={styles.card} max={5} scale={1.02} radius={14}>
      <div className="absolute right-1 top-1 z-30">
        <SaveProductButton id={product.id} name={product.productName} />
      </div>
      <Link href={`/products/${encodeURIComponent(product.id)}`} className="group flex flex-1 flex-col">
        <div className={styles.pic}>
          <span className={styles.badge} data-new={product.condition === "NEW"}>{product.conditionLabel}</span>
          {flash && <span className="absolute bottom-1 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-price px-2 py-1 text-xs font-bold text-white">
            <Zap size={11} className="fill-white" /> {flash.label}
          </span>}
          {product.imageUrl ? (
            <Image src={product.imageUrl} alt={product.productName} fill loader={stockImageLoader} placeholder="blur"
              blurDataURL={IMAGE_BLUR_DATA_URL} sizes="(max-width: 970px) 50vw, 25vw" />
          ) : <Smartphone size={48} className="absolute inset-0 m-auto text-text-disabled" />}
        </div>
        <div className="flex flex-1 flex-col p-2.5 sm:p-4">
          <h3 className="text-base font-bold leading-tight sm:text-xl">{product.productName}</h3>
          <p className="mt-1 text-xs text-text-muted sm:text-sm">{detail || product.brand}</p>
          <div className="mt-auto pt-2">
            <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold text-price sm:text-2xl">
              {baht(product.minPrice, "สอบถามราคา")}
              {flash?.priceBefore != null && <del className="text-xs font-medium text-text-muted">{baht(flash.priceBefore)}</del>}
            </p>
            {status ? <strong className="text-sm">{status}</strong> : <>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs sm:text-sm">
                {inst?.down != null && <b className="rounded-md bg-[#ffed90] px-1.5 py-1">ดาวน์ {baht(inst.down)}</b>}
                {inst?.monthly != null && <span>ผ่อนเริ่ม <b>{baht(inst.monthly)}</b>/เดือน</span>}
              </div>
              {inst?.note && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-yellow-text">
                <Sparkles size={12} className="shrink-0" />{inst.note}
              </p>}
            </>}
          </div>
        </div>
      </Link>
      <Link className={styles.reviewLink} href="/reviews#photos">
        <Star size={16} fill="#ffd400" /> ดูรีวิวลูกค้า <ChevronRight size={15} />
      </Link>
    </Tilt>
  );
}

const steps = [
  { title: "ทักแชทหาแอดมิน", desc: "เลือกเครื่องรุ่นที่ชอบ ส่งเอกสารตรวจสอบสิทธิ์เบื้องต้น" },
  { title: "ยืนยันตัวตน", desc: "ใช้เพียงบัตรประชาชนใบเดียว อนุมัติไวใน 24 ชม." },
  { title: "รับเครื่องทันที", desc: "นัดรับเครื่องที่หน้าร้าน หรือจัดส่งด่วนถึงหน้าบ้าน" }
];

const features = [
  { icon: <Zap size={22} />, title: "อนุมัติไว", desc: "ยื่นเรื่องเช้า ได้เครื่องเย็น ไม่ต้องรอนานให้เสียเวลา" },
  { icon: <ShieldCheck size={22} />, title: "มั่นใจ 100%", desc: "เครื่องแท้แกะกล่อง ประกันศูนย์ Apple ประเทศไทย 1 ปีเต็ม" },
  { icon: <CreditCard size={22} />, title: "ไม่ต้องมีบัตร", desc: "อาชีพไหนก็ผ่อนได้ นักศึกษา อาชีพอิสระ พนักงานประจำ" }
];
