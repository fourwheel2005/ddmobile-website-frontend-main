"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, Banknote, ChevronRight, HandCoins, Maximize2, Pause, Play, Repeat2, Smartphone, X } from "lucide-react";
import { INTENT_SEEN_EVENT, isIntentSeen } from "@/components/IntentGate";
import HeroPhone, { frameSrc, VIEW_FRAME } from "@/components/HeroPhone";
import { stockImageLoader } from "@/lib/imageLoader";
import { LINE_URL } from "@/lib/contact";
import { reservedLabel } from "@/lib/commerce";
import { SERVICES } from "@/lib/services";
import { isAvailableOption, type OptionLike } from "@/lib/productSearch";
import StoreDialog from "./StoreDialog";
import styles from "./FeaturedPhones.module.css";

type Variant = OptionLike & { variantId?: string; imageUrl?: string | null };
export interface HomeItem {
  id: string;
  type: string;
  productName: string;
  condition: string;
  conditionLabel: string;
  brand?: string;
  color?: string | null;
  storage?: string | null;
  imageUrl?: string | null;
  minPrice?: number | null;
  options?: (Variant | null)[] | null;
  quantity?: number | null;
  sold?: boolean;
  stockState?: string | null;
  originalMinPrice?: number | null;
  promoName?: string | null;
  promoEndsAt?: string | null;
}

export function available(item: HomeItem) {
  return !item.sold && !reservedLabel(item.stockState) && (item.quantity == null || item.quantity > 0)
    && (!item.options?.length || item.options.some(isAvailableOption));
}

type Slide = { kind: "duo" } | {
  kind: "product"; id: string; name: string; variantId?: string;
  image: string; orange: boolean; color?: string | null;
};

const models = [
  { name: "iphone17promax", color: /cosmic orange|ส้ม/i, storage: "256GB" },
  { name: "iphoneair", color: /sky blue|ฟ้า/i, storage: "256GB" },
  { name: "iphone16", color: /teal|เขียว/i, storage: "128GB" },
];
const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "").replace(/^apple/, "");

export function buildSlides(items: HomeItem[]): Slide[] {
  const slides: Slide[] = [];
  for (const model of models) {
    let best: Slide | undefined;
    let score = -1;
    for (const item of items) {
      if (!available(item) || !item.id || item.type === "GROUP" || normalize(item.productName) !== model.name) continue;
      const options = item.options?.length ? item.options.filter((o): o is Variant => isAvailableOption(o)) : [null];
      for (const option of options) {
        const color = option?.color ?? item.color;
        const matchesColor = model.color.test(color ?? "");
        const orange = model.name === "iphone17promax" && matchesColor;
        const image = option?.imageUrl || item.imageUrl;
        if (!orange && !image) continue;
        const rank = (item.condition === "NEW" ? 4 : 0) + (matchesColor ? 2 : 0)
          + Number((option?.storage ?? item.storage)?.replace(/\s/g, "").toUpperCase() === model.storage);
        if (rank <= score) continue;
        score = rank;
        best = { kind: "product", id: item.id, variantId: option?.variantId, name: item.productName,
          image: image || "", orange, color };
      }
    }
    if (best) slides.push(best);
    if (model === models[0]) slides.push({ kind: "duo" });
  }
  return slides;
}

type Playback = { seen: boolean; visible: boolean; inView: boolean; playing: boolean; blocked: boolean };
export function startRotation(state: Playback, count: number, update: (next: (n: number) => number) => void) {
  if (!state.seen || !state.visible || !state.inView || !state.playing || state.blocked || count < 2) return () => {};
  const timer = setInterval(() => update(n => (n + 1) % count), 6500);
  return () => clearInterval(timer);
}

const shortcuts = [
  { icon: Smartphone, title: "เครื่องใหม่", hint: "เลือกดูมือหนึ่ง", href: "/products?condition=NEW" },
  { icon: BadgeCheck, title: "มือสอง", hint: "เลือกตามงบ", href: "/products?condition=SECOND_HAND" },
  { icon: HandCoins, title: SERVICES.SELL.navLabel, hint: "ประเมินราคา", href: SERVICES.SELL.href },
  { icon: Banknote, title: "ผ่อนบอลลูน", hint: "บริการแลกเงิน", href: SERVICES.BALLOON.href },
  { icon: Repeat2, title: "เทิร์นเครื่อง", hint: "เก่าแลกใหม่", href: LINE_URL },
];

export default function FeaturedPhones({ products, onBudget }: { products: HomeItem[]; onBudget: () => void }) {
  const slides = useMemo(() => buildSlides(products), [products]);
  const [index, setIndex] = useState(0);
  const [side, setSide] = useState<"both" | "back" | "front">("both");
  const [viewer, setViewer] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [inView, setInView] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hover, setHover] = useState(false);
  const art = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const current = index % slides.length;
  const slide = slides[current];
  const duo = slide.kind === "duo";
  const name = duo ? "iPhone Duo · โมเดลจำลอง" : slide.name;
  const href = duo ? null : `/products/${encodeURIComponent(slide.id)}` +
    (slide.variantId ? `?variant=${encodeURIComponent(slide.variantId)}` : "");

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setPlaying(!motion.matches);
    const onVisible = () => setVisible(!document.hidden);
    const onSeen = () => setSeen(true);
    const onModal = () => setBlocked(!!document.querySelector('dialog[open], [aria-modal="true"]'));
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(art.current!);
    const modals = new MutationObserver(onModal);
    modals.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "aria-modal"] });
    const init = requestAnimationFrame(() => {
      onVisible(); onModal(); onMotion();
      if (isIntentSeen()) onSeen();
    });
    motion.addEventListener("change", onMotion);
    window.addEventListener(INTENT_SEEN_EVENT, onSeen);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(init);
      observer.disconnect();
      modals.disconnect();
      motion.removeEventListener("change", onMotion);
      window.removeEventListener(INTENT_SEEN_EVENT, onSeen);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => startRotation({
    seen, visible, inView, playing, blocked: blocked || viewer || hover || focused,
  }, slides.length, setIndex), [seen, visible, inView, playing, blocked, viewer, hover, focused, slides.length, index]);

  const move = (delta: number) => setIndex(n => (n + delta + slides.length) % slides.length);
  const openViewer = (button: HTMLButtonElement) => {
    button.focus({ preventScroll: true });
    setSide("both");
    setViewer(true);
  };
  const picture = duo
    ? <Image unoptimized src={frameSrc(VIEW_FRAME.open, 640)} width={640} height={542} alt="iPhone Duo จอพับ สี Star White" draggable={false} />
    : slide.orange ? <>
      <Image unoptimized src="/images/iphone-17-promax-orange-back.webp" width={200} height={400} alt="iPhone 17 Pro Max สีส้ม ด้านหลัง" draggable={false} />
      <Image unoptimized src="/images/iphone-17-promax-orange-front.webp" width={200} height={400} alt="ด้านหน้า" draggable={false} />
    </> : <Image src={slide.image} loader={stockImageLoader} width={440} height={400} alt={[slide.name, slide.color].filter(Boolean).join(" ")} draggable={false} />;
  const label = <>{name} <ArrowUpRight size={16} aria-hidden /></>;

  return (
    <div className={styles.market}>
      <nav className={styles.quick} aria-label="บริการของร้าน">
        {shortcuts.map(({ icon: Icon, title, hint, href }) => (
          <Link key={href} href={href} {...(href === LINE_URL && { target: "_blank", rel: "noopener noreferrer" })}>
            <i><Icon size={28} strokeWidth={1.8} aria-hidden /></i>
            <span>{title}<small>{hint}</small></span>
            <ChevronRight size={17} aria-hidden />
          </Link>
        ))}
      </nav>
      <section className={styles.hero} aria-labelledby="store-title">
        <div className={styles.copy}>
          <p className={styles.eyebrow}>ผ่อนง่าย ไม่ต้องใช้บัตรเครดิต</p>
          <h1 id="store-title">iPhone ที่ใช่<br />ผ่อนใน<span>งบคุณ
            <svg viewBox="0 0 240 20" aria-hidden><path d="M1 13Q135 -10 238 10L236 14Q145 5 3 19ZM64 17Q154 5 224 15Q140 10 67 20Z" /></svg>
          </span></h1>
          <p className={styles.lede}>เลือกได้ทั้งมือหนึ่งและมือสอง<br />เทียบเงินดาวน์และค่างวดก่อนตัดสินใจ</p>
          <div className={styles.ctas}>
            <button onClick={event => { event.currentTarget.focus({ preventScroll: true }); onBudget(); }} aria-haspopup="dialog">
              เลือกรุ่นตามงบ <ArrowRight size={19} aria-hidden />
            </button>
            <Link href="/products">ดูสินค้าทั้งหมด</Link>
          </div>
        </div>
        <div ref={art} className={styles.art} role="region" aria-label="รุ่นแนะนำ" aria-roledescription="สไลด์"
          onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
          onFocus={e => setFocused(e.target.matches(":focus-visible"))}
          onBlur={() => setFocused(false)}
          onKeyDown={event => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              move(event.key === "ArrowLeft" ? -1 : 1);
            }
          }}>
          <div className={styles.stage}
            onPointerDown={event => {
              swiped.current = false;
              pointer.current = { x: event.clientX, y: event.clientY };
              (event.target as HTMLElement).setPointerCapture(event.pointerId);
            }}
            onPointerCancel={() => { pointer.current = null; }}
            onPointerUp={event => {
              if (!pointer.current) return;
              const dx = event.clientX - pointer.current.x;
              const dy = event.clientY - pointer.current.y;
              pointer.current = null;
              if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
                swiped.current = true;
                move(dx < 0 ? 1 : -1);
              }
            }}
            onClickCapture={event => {
              if (swiped.current && event.detail) { event.preventDefault(); event.stopPropagation(); }
              swiped.current = false;
            }}>
            <div key={name} className={`${styles.device} ${!duo && slide.orange ? styles.pair : ""}`}>
              {duo ? <button onClick={e => openViewer(e.currentTarget)} aria-label="ดูโมเดล iPhone Duo" aria-haspopup="dialog">{picture}</button>
                : <Link href={href!} aria-label={`ดูรายละเอียด ${name}`} draggable={false}>{picture}</Link>}
            </div>
          </div>
          <button className={styles.turn} onClick={e => openViewer(e.currentTarget)} aria-label={`${duo || slide.orange ? "เปลี่ยนมุมมอง" : "ขยายภาพ"} ${name}`} aria-haspopup="dialog">
            {duo || slide.orange ? <Repeat2 size={20} /> : <Maximize2 size={18} />}
          </button>
          <div className={styles.controls}>
            {slides.length > 1 && <button aria-label="รุ่นก่อนหน้า" onClick={() => move(-1)}><ArrowLeft size={20} /></button>}
            <div className={styles.center}>
              <div className={styles.model} aria-live={playing ? "off" : "polite"}>
                {duo ? <button onClick={e => openViewer(e.currentTarget)}>{label}</button> : <Link href={href!}>{label}</Link>}
              </div>
              {slides.length > 1 && <div className={styles.dots}>
                {slides.map((s, i) => <button key={s.kind === "duo" ? "duo" : s.id} aria-label={s.kind === "duo" ? "iPhone Duo" : s.name}
                  aria-current={current === i ? "true" : undefined} onClick={() => setIndex(i)} />)}
                <button className={styles.play} aria-label={playing ? "หยุดสลับรุ่นอัตโนมัติ" : "เล่นสลับรุ่นอัตโนมัติ"}
                  onClick={() => { setPlaying(!playing); setFocused(false); setHover(false); }}>
                  {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                </button>
              </div>}
            </div>
            {slides.length > 1 && <button aria-label="รุ่นถัดไป" onClick={() => move(1)}><ArrowRight size={20} /></button>}
          </div>
        </div>
      </section>
      {viewer && <StoreDialog titleId="model-title" onDismiss={() => setViewer(false)}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold" id="model-title">{name}</h2>
          <button className="grid size-11 shrink-0 place-items-center rounded-full bg-bg-subtle" aria-label="ปิด" onClick={() => setViewer(false)}><X /></button>
        </div>
        {duo ? <>
          <HeroPhone />
          <p className="text-center text-sm text-text-muted">ลากซ้าย–ขวาหรือใช้ปุ่มลูกศรเพื่อหมุน พับ และกางเครื่อง</p>
        </> : <>
          <div className={`${styles.preview} ${slide.orange ? styles.pair : ""}`} data-side={side}>{picture}</div>
          {slide.orange && <div className="flex justify-center gap-2">
            {(["both", "back", "front"] as const).map((value, i) => (
              <button key={value} aria-pressed={value === side} onClick={() => setSide(value)}
                className="min-h-11 rounded-xl bg-bg-subtle px-3 text-sm font-semibold aria-pressed:bg-yellow">
                {["สองด้าน", "ด้านหลัง", "ด้านหน้า"][i]}
              </button>
            ))}
          </div>}
        </>}
      </StoreDialog>}
    </div>
  );
}
