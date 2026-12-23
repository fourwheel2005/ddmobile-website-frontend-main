import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeftRight, BellRing, Check, ChevronRight, CircleCheck, CircleX, FileText, HandHeart, Hourglass, Landmark,
  Megaphone, MessageCircle, Phone, Search, Send, ShieldCheck, Smartphone, TriangleAlert, User, type LucideIcon,
} from "lucide-react";
import CopyAccountButton from "@/components/payment-notice/CopyAccountButton";
import DbdLogo from "@/components/DbdLogo";
import CompanyInfo from "@/components/CompanyInfo";
import PaymentAckForm from "@/components/payment-notice/PaymentAckForm";
import { PAYMENT_LINE_ID, TEL, TEL_HREF } from "@/lib/contact";
import { PAYMENT_ACCOUNT, PAYMENT_NOTICE_OG_IMAGE, PAYMENT_NOTICE_PATH } from "@/lib/paymentNotice";
import { SITE_ORIGIN } from "@/lib/securityHeaders";
import {
  ADVANCE_PAYMENT_RULES, DAMAGE_RATES, DAMAGE_RULES, DEVICE_LIMIT_RULES, FULL_SETTLEMENT, REMINDER_RULES, SERVICE_FEE_RULES,
  UNLOCK_RULES, WARRANTY_RULES, splitEmphasis, type RuleDoc,
} from "@/lib/paymentRules";

// URL เต็มเสมอ: LINE / Facebook ไม่รับ og:image แบบ path สั้น
const OG_IMAGE = {
  url: `${SITE_ORIGIN}${PAYMENT_NOTICE_OG_IMAGE.path}`,
  width: PAYMENT_NOTICE_OG_IMAGE.width, height: PAYMENT_NOTICE_OG_IMAGE.height, alt: PAYMENT_NOTICE_OG_IMAGE.alt, type: "image/jpeg",
};

export const metadata: Metadata = {
  title: "ประกาศการชำระค่างวดและเงื่อนไขการผ่อน | DD Mobile",
  description: `ชื่อผู้ทำสัญญาและชื่อบัญชีผู้โอนต้องเป็นชื่อเดียวกันเท่านั้น · บัญชีที่ถูกต้อง ${PAYMENT_ACCOUNT.bank} ${PAYMENT_ACCOUNT.number} ${PAYMENT_ACCOUNT.name} · ระเบียบการชำระค่างวดของร้าน`,
  robots: { index: false, follow: false },   // ลิงก์ที่แอดมินส่งให้ลูกค้าผ่อน ไม่ใช่หน้าสำหรับค้นหา
  alternates: { canonical: PAYMENT_NOTICE_PATH },
  openGraph: {
    type: "website",
    siteName: "DD Mobile",
    title: "📌 ประกาศจากดีดีโมบาย · การชำระค่างวดและเงื่อนไขการผ่อน",
    description: "ชื่อผู้ทำสัญญาและชื่อบัญชีผู้โอนต้องตรงกันเท่านั้น · กรุณาอ่านให้ครบและกดยืนยันรับทราบ",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
};

export const viewport = { themeColor: "#1D4ED8" };

const CARD = "rounded-[20px] border border-blue-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_rgba(29,78,216,.08)]";
const LINE_OA_URL = `https://line.me/R/ti/p/${PAYMENT_LINE_ID}`;

/** สารบัญ = ลำดับ section บนหน้า (เลขตรงกับหัวข้อ) */
const TOC = [
  { id: "pn-transfer", label: "ชื่อผู้โอนต้องตรงกัน" },
  { id: "pn-account", label: "ช่องทางการโอนเงิน" },
  { id: "pn-bbl", label: "สลิปธนาคารกรุงเทพ" },
  { id: ADVANCE_PAYMENT_RULES.id, label: "การทยอยฝากยอด" },
  { id: SERVICE_FEE_RULES.id, label: "ค่าบริการและค่าปรับ" },
  { id: REMINDER_RULES.id, label: "ระบบแจ้งเตือน" },
  { id: WARRANTY_RULES.id, label: "รับประกัน 30 วัน" },
  { id: DEVICE_LIMIT_RULES.id, label: "ข้อจำกัดการใช้งาน" },
  { id: UNLOCK_RULES.id, label: "ปลดล็อคเครื่อง" },
  { id: DAMAGE_RULES.id, label: "ชดเชยความเสียหาย" },
  { id: "pn-warning", label: "คำเตือน" },
  { id: "confirm", label: "ยืนยันรับทราบ" },
];
const num = (id: string) => TOC.findIndex((t) => t.id === id) + 1;

/**
 * ประกาศการชำระค่างวด + ระเบียบการผ่อนชำระของร้าน — หน้าเดี่ยว ธีมฟ้า-ขาว (ไม่มีเมนูเว็บ: lib/chromeless)
 * เนื้อหาถอดครบจากภาพประกาศของร้าน 6 ภาพ (ระเบียบ 3 ฉบับอยู่ใน lib/paymentRules.ts) → ยินยอมทาง LINE OA @051dzabd
 * แบบร่าง/เหตุผลการออกแบบ: design/payment-notice/README.md
 */
export default function PaymentNoticePage() {
  return (
    <div className="min-h-dvh bg-[radial-gradient(1200px_500px_at_50%_-120px,#DBEAFE_0%,transparent_70%),linear-gradient(180deg,#F0F9FF_0%,#fff_55%)] text-slate-800">
      <a href="#confirm" className="absolute -top-12 left-3 z-50 rounded-lg bg-blue-700 px-3.5 py-2.5 font-semibold text-white focus:top-3">ข้ามไปยืนยันรับทราบ</a>

      <div className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-4 md:pt-10">
        <header className="flex items-center justify-between px-0.5 pb-4 pt-1">
          <Link href="/" aria-label="DD Mobile หน้าหลัก" className="flex min-h-11 items-center gap-2.5 text-slate-900">
            <Image src="/images/logo.png" alt="" width={36} height={36} className="rounded-[10px]" priority />
            <span className="font-display text-lg font-bold tracking-wide">DD<span className="text-blue-700">MOBILE</span></span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-2.5 py-1.5 text-[13px] font-semibold text-blue-900">
            <ShieldCheck size={16} aria-hidden /> ประกาศทางการ
          </span>
        </header>

        <section aria-labelledby="pn-title"
                 className="relative overflow-hidden rounded-[20px] bg-[radial-gradient(400px_200px_at_100%_0%,rgba(255,255,255,.18),transparent_60%),linear-gradient(135deg,#1D4ED8_0%,#2563EB_55%,#3B82F6_100%)] px-5 pb-5 pt-[22px] text-white shadow-[0_12px_32px_rgba(29,78,216,.28)] md:px-[26px] md:pb-6 md:pt-7">
          <span aria-hidden className="pointer-events-none absolute -bottom-20 -right-[60px] h-[220px] w-[220px] rounded-full border-[28px] border-white/[.08]" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-[13px] font-semibold">
            <Megaphone size={15} aria-hidden /> ประกาศจากดีดีโมบาย
          </span>
          <h1 id="pn-title" className="mt-3.5 font-display text-[23px] font-bold leading-tight text-white min-[360px]:text-[26px] md:text-[30px]">
            การชำระค่างวด<br />และเงื่อนไขการผ่อนของร้าน
          </h1>
          <p className="relative mt-1.5 text-base leading-relaxed text-[#E0ECFF]">
            สำหรับ<strong className="font-semibold text-white">ลูกค้าที่ผ่อนมือถือกับทางร้านทุกท่าน</strong> กรุณาอ่านให้ครบทุกข้อ แล้วกดยืนยันรับทราบด้านล่าง
          </p>
        </section>

        <nav aria-label="สารบัญ" className="mt-[18px]">
          <ol className="grid grid-cols-2 gap-2">
            {TOC.map((t, i) => (
              <li key={t.id}>
                <a href={`#${t.id}`}
                   className="flex min-h-11 items-center gap-2 rounded-[10px] border border-blue-100 bg-white px-2.5 py-2 text-[13px] font-semibold leading-tight text-blue-900 transition-colors hover:border-blue-300 hover:bg-blue-50">
                  <span aria-hidden className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-blue-700 font-display text-xs text-white">{i + 1}</span>
                  {t.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* 1 ชื่อต้องตรงกัน (ประกาศหลัก) */}
        <Section id="pn-transfer" title="เงื่อนไขการโอน">
          <div className={`${CARD} p-[18px]`}>
            <p className="flex items-start gap-2.5 font-display text-lg font-bold leading-snug text-slate-900">
              <TriangleAlert size={22} aria-hidden className="mt-0.5 shrink-0 text-blue-700" />
              ชื่อผู้ทำสัญญา และชื่อบัญชีผู้โอน ต้องเป็นชื่อเดียวกันเท่านั้น
            </p>

            <div role="img" aria-label="ชื่อผู้ทำสัญญา ต้องเท่ากับ ชื่อบัญชีผู้โอน" className="mt-3.5 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
              <MatchBox icon={<FileText size={26} aria-hidden />}>ชื่อผู้ทำสัญญา</MatchBox>
              <span aria-hidden className="grid h-9 w-9 place-items-center self-center rounded-full bg-blue-700 font-display text-[22px] font-bold leading-none text-white">=</span>
              <MatchBox icon={<User size={26} aria-hidden />}>ชื่อบัญชีผู้โอน</MatchBox>
            </div>

            <p className="mt-3.5 rounded-[10px] bg-blue-50 px-3.5 py-3 font-semibold text-blue-900">
              ทางร้าน <u>ไม่รับการโอนจากบัญชีบุคคลอื่นแทน</u> ทุกกรณี
            </p>

            <div className="mt-3 grid gap-2">
              <p className="flex items-center gap-2.5 rounded-[10px] bg-green-50 px-3 py-2.5 text-[15px] font-medium text-green-700">
                <CircleCheck size={22} aria-hidden className="shrink-0" /> โอนจากบัญชีของผู้ทำสัญญาเอง
              </p>
              <p className="flex items-center gap-2.5 rounded-[10px] bg-red-50 px-3 py-2.5 text-[15px] font-medium text-red-700">
                <CircleX size={22} aria-hidden className="shrink-0" /> โอนจากบัญชีญาติ แฟน เพื่อน หรือบุคคลอื่น
              </p>
            </div>

            <div role="note" className="mt-3 flex items-start gap-3 rounded-[14px] border border-red-200 bg-red-50 p-3.5 text-red-700">
              <TriangleAlert size={22} aria-hidden className="mt-0.5 shrink-0" />
              <div>
                <strong className="block font-display text-base">สำคัญมาก</strong>
                <p className="text-[15px] text-red-900">
                  หากมีการโอนจากบัญชีที่ชื่อไม่ตรงกับผู้ทำสัญญา ทางร้านขอสงวนสิทธิ์ <b>ไม่รับยอดดังกล่าว</b> และ <b>ไม่มีการคืนเงินทุกกรณี</b>
                </p>
              </div>
            </div>
          </div>
        </Section>

        {/* 2 ช่องทางการโอนเงิน */}
        <Section id="pn-account" title="ช่องทางการโอนเงิน" tag="Payment information">
          <div className={`${CARD} overflow-hidden`}>
            <div className="flex items-center gap-3 border-b border-dashed border-blue-200 bg-gradient-to-b from-blue-50 to-white px-[18px] py-4">
              {/* สีประจำธนาคารกสิกรไทย (ไม่ใช้โลโก้ทางการ) */}
              <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#00A950] text-white"><Landmark size={24} /></span>
              <div>
                <p className="text-[13px] text-slate-600">ธนาคาร</p>
                <p className="font-display text-[17px] font-bold text-slate-900">{PAYMENT_ACCOUNT.bank}</p>
              </div>
              <span className="ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-700">
                <Check size={14} strokeWidth={2.6} aria-hidden /> บัญชีร้าน
              </span>
            </div>
            <div className="px-[18px] pb-[18px] pt-4">
              <p id="pn-acc-label" className="text-[13px] text-slate-600">เลขที่บัญชี</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span aria-labelledby="pn-acc-label" className="whitespace-nowrap font-display text-[clamp(22px,6.4vw,28px)] font-bold tabular-nums tracking-wide text-blue-900">
                  {PAYMENT_ACCOUNT.number}
                </span>
                <CopyAccountButton />
              </div>
              <p className="mt-3 text-[13px] text-slate-600">ชื่อบัญชี</p>
              <p className="text-[17px] font-semibold text-slate-900">{PAYMENT_ACCOUNT.name}</p>
            </div>
            <ul className="grid grid-cols-3 border-t border-blue-100 text-center text-[13px] font-semibold text-green-700">
              <Perk icon={ArrowLeftRight}>โอนง่าย</Perk>
              <Perk icon={ShieldCheck}>ปลอดภัย</Perk>
              <Perk icon={BellRing}>แจ้งสลิปไว้ได้เลย</Perk>
            </ul>
          </div>
          <p className="mt-3 flex items-start gap-2.5 rounded-[14px] bg-amber-50 px-3.5 py-3 text-[15px] text-amber-800">
            <Search size={20} aria-hidden className="mt-0.5 shrink-0" />
            <span>เพื่อป้องกันปัญหาและความผิดพลาด กรุณา<b>ตรวจสอบชื่อบัญชีก่อนโอนทุกครั้ง</b>ครับ</span>
          </p>
        </Section>

        {/* 3 ธนาคารกรุงเทพ: รอ 10–15 นาทีแล้วค่อยส่งสลิป */}
        <Section id="pn-bbl" title="ลูกค้าที่โอนจากธนาคารกรุงเทพ" tag="แจ้งลูกค้า DD Mobile">
          <div className={`${CARD} p-[18px]`}>
            <div role="note" className="rounded-[14px] bg-red-700 px-4 py-3.5 text-center text-white">
              <p className="flex items-center justify-center gap-1.5 font-display text-lg font-bold">
                <TriangleAlert size={20} aria-hidden /> สำคัญ <TriangleAlert size={20} aria-hidden />
              </p>
              <p className="mt-1 text-[15px] leading-relaxed">เมื่อลูกค้าชำระค่างวดจากธนาคารกรุงเทพ</p>
              <p className="text-[15px] leading-relaxed">
                ต้องส่ง <b className="text-yellow-200">สลิปหลังจากโอนเงินมาแล้ว 10-15 นาที</b> ระบบจึงตัดยอด
              </p>
            </div>

            <div className="mt-3 rounded-[14px] border border-green-200 bg-green-50 p-3.5">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-green-700"><CircleCheck size={22} aria-hidden /> วิธีที่ถูกต้อง</p>
              <p className="mt-1 text-base font-semibold text-slate-900">หลังโอนเงินแล้ว กรุณารอ <span className="text-green-700">10-15 นาที</span> แล้วค่อยส่งสลิป</p>
              <p className="text-[13px] text-slate-600">เพื่อให้ระบบตัดยอดอัตโนมัติ</p>
              <Flow tone="ok" steps={[
                { icon: Smartphone, text: "โอนเงินผ่าน App BBL" },
                { icon: Hourglass, text: "รอ 15 นาที" },
                { icon: Send, text: "ส่งสลิป" },
                { icon: CircleCheck, text: "ตรวจสอบสำเร็จ → ตัดยอด" },
              ]} />
            </div>

            <div className="mt-3 rounded-[14px] border border-red-200 bg-red-50 p-3.5">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-red-700"><CircleX size={22} aria-hidden /> วิธีที่ผิด</p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                หากโอนแล้วส่งสลิปทันที ระบบอาจยังไม่ตัดยอด และขึ้นว่า <span className="text-red-700">“สลิปมีปัญหา”</span>
              </p>
              <Flow tone="no" steps={[
                { icon: Smartphone, text: "โอนเงินผ่าน App BBL" },
                { icon: Send, text: "ส่งสลิป" },
                { icon: CircleX, text: "ระบบตรวจสอบล้มเหลว ไม่ตัดยอด (สลิปมีปัญหา)" },
              ]} />
            </div>

            <p className="mt-3 flex items-center gap-2.5 rounded-[14px] border border-amber-200 bg-amber-50 px-3.5 py-3 text-[15px] text-slate-900">
              <HandHeart size={22} aria-hidden className="shrink-0 text-amber-700" />
              <span><b>เพื่อความรวดเร็ว</b> กรุณา<b className="text-amber-800">รอครบเวลา</b>แล้วค่อยส่งสลิป · ขอบคุณค่ะ/ครับ</span>
            </p>
          </div>
        </Section>

        {/* 4–6 ระเบียบ 3 ฉบับ */}
        <RuleSection doc={ADVANCE_PAYMENT_RULES} />
        <RuleSection doc={SERVICE_FEE_RULES} />
        <RuleSection doc={REMINDER_RULES} />

        {/* 7–10 สัญญา/รับประกัน 30 วัน · ข้อจำกัดเครื่อง · ปลดระบบ · ชดเชยความเสียหาย */}
        <RuleSection doc={WARRANTY_RULES} />
        <RuleSection doc={DEVICE_LIMIT_RULES} />
        <RuleSection doc={UNLOCK_RULES} />
        <RuleSection doc={DAMAGE_RULES}><DamageTable n={DAMAGE_RULES.groups.length + 1} /></RuleSection>

        {/* 7 คำเตือน */}
        <Section id="pn-warning" title="คำเตือน!!">
          <div className="overflow-hidden rounded-[20px] border-2 border-red-200 bg-white shadow-[0_8px_24px_rgba(185,28,28,.10)]">
            <div className="p-[18px]">
              <p className="font-display text-[28px] font-bold leading-none text-red-700">ไม่ผ่อน</p>
              <ul className="mt-2 space-y-1 text-[17px] font-semibold leading-snug text-slate-900">
                <li>เอาเครื่องไปปลดใช้หรือขาย</li>
                <li>ร้านยังสามารถตามเครื่องได้</li>
                <li>มีความผิดฐานยักยอกทรัพย์หรือฉ้อโกง</li>
              </ul>
              <p className="mt-3.5 rounded-xl bg-red-700 px-4 py-3 text-center font-display text-xl font-bold text-white">
                จำคุก 3 ปี ปรับ 6 หมื่นบาท
              </p>
              <p className="mt-3 text-right text-[15px] text-slate-700">
                ด้วยความปรารถนาดีจาก <b className="font-display text-lg text-blue-900">ดีดีโมบาย</b>
              </p>
              <a href={TEL_HREF} className="mt-2 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 font-display text-xl font-bold tabular-nums text-blue-900 hover:bg-blue-100">
                <Phone size={20} aria-hidden /> {TEL}
              </a>
            </div>
            <div className="border-t border-red-100 bg-blue-50/60 p-[18px] text-[15px] leading-relaxed">
              <p className="font-semibold text-blue-900">หากผู้ซื้อไม่สะดวกชำระค่าสินค้าในทุกกรณี</p>
              <p className="mt-1 font-bold text-red-700">*โปรดติดต่อผู้ขายเพื่อแจ้งคืนเครื่อง*</p>
              <p className="mt-1 text-blue-900">(ผู้ขายจะพิจารณาสภาพเครื่อง เพื่อประเมินราคา ก่อนยุติสัญญา)</p>
              <p className="mt-1 text-blue-900">
                หากผู้ซื้อต้องการคืนเครื่อง ผู้ซื้อจะต้องชำระค่างวดที่ค้างชำระ ค่าล่าช้า ค่าปลดล็อค และค่าติดตามทวงถาม เพื่อดำเนินการยุติสัญญา
              </p>
            </div>
          </div>
        </Section>

        <div className="mt-[22px] rounded-[20px] border border-blue-100 bg-white/70 p-4 text-center">
          <p className="text-[15px] font-medium text-slate-900">หากลูกค้ามีข้อสงสัยตรงไหน สามารถสอบถามแอดมินตอนนี้ได้เลยครับ 😉</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={LINE_OA_URL} target="_blank" rel="noopener noreferrer"
               className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-line px-3 text-sm font-semibold text-white hover:opacity-90">
              <MessageCircle size={17} aria-hidden /> ทักแอดมิน LINE
            </a>
            <a href={TEL_HREF} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-sm font-semibold text-blue-900 hover:bg-blue-50">
              <Phone size={17} aria-hidden /> <span className="whitespace-nowrap tabular-nums">{TEL}</span>
            </a>
          </div>
        </div>

        {/* 8 ยืนยัน */}
        <Section id="confirm" title="ยืนยันรับทราบ">
          <PaymentAckForm />
        </Section>

        <footer className="mt-[26px] text-center">
          <p className="font-display text-[17px] font-semibold text-blue-900">ดีดีโมบายขอบคุณครับ 🙇🏼‍♂️</p>
          <CompanyInfo className="mt-2 text-[13px] text-slate-600 [&_b]:text-slate-800" />
          <small className="mt-1 block text-[13px] text-slate-600">www.ddmobileshop.com</small>
          <DbdLogo />
        </footer>
      </div>
    </div>
  );
}

function Section({ id, title, tag, children }: { id: string; title: string; tag?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mt-[26px] scroll-mt-4">
      <div className="mb-2.5 flex items-start gap-2.5">
        <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-blue-200 bg-blue-50 font-display text-sm font-bold text-blue-700">{num(id)}</span>
        <div className="min-w-0">
          {tag && <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">{tag}</p>}
          <h2 id={`${id}-h`} className="font-display text-[19px] font-bold leading-snug text-slate-900">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

/** ระเบียบ 1 ฉบับ: คำนำ → หัวข้อย่อย (ข้อความ/รายการ "หัวข้อ : รายละเอียด") → หมายเหตุ */
function RuleSection({ doc, children }: { doc: RuleDoc; children?: ReactNode }) {
  return (
    <Section id={doc.id} title={doc.title}>
      <div className={`${CARD} p-[18px]`}>
        <p className="text-[15px] leading-relaxed text-slate-600">{doc.intro}</p>
        {doc.groups.map((g, i) => (
          <div key={g.title} className="mt-4 border-t border-blue-100 pt-4">
            <h3 className="flex gap-1.5 font-display text-[17px] font-bold leading-snug text-blue-900">
              <span className="tabular-nums">{i + 1}.</span> {g.title}
            </h3>
            {g.text && <p className="mt-1.5 text-[15px] leading-relaxed text-slate-800"><Emph text={g.text} /></p>}
            {g.items && (
              <ul className="mt-2 space-y-2">
                {g.items.map((it) => (
                  <li key={it.text} className="rounded-[10px] bg-slate-50 px-3 py-2.5 text-[15px] leading-relaxed text-slate-800">
                    {it.term && <b className="block font-semibold text-slate-900">{it.term}</b>}
                    <Emph text={it.text} />
                  </li>
                ))}
              </ul>
            )}
            {g.list && (
              <ol className="mt-2 grid gap-1.5">
                {g.list.map((t, j) => (
                  <li key={t} className="flex gap-2.5 rounded-[10px] bg-slate-50 px-3 py-2 text-[15px] leading-snug text-slate-800">
                    <span aria-hidden className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-blue-100 font-display text-[11px] font-bold text-blue-800">{j + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            )}
            {g.caution && (
              <p className="mt-2.5 flex items-start gap-2 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2.5 text-[15px] leading-relaxed text-amber-900">
                <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-amber-700" /> <span>{g.caution}</span>
              </p>
            )}
            {g.footnote && <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{g.footnote}</p>}
          </div>
        ))}
        {children}
        {doc.note && (
          <p className="mt-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2.5 text-[15px] leading-relaxed text-red-900">
            <b className="text-red-700">{doc.note.term}:</b> <Emph text={doc.note.text} />
          </p>
        )}
      </div>
    </Section>
  );
}

/** ตารางอัตราชดเชย (% ของราคาตลาด ณ วันประเมิน) จัดกลุ่มตามชิ้นส่วน */
function DamageTable({ n }: { n: number }) {
  return (
    <div className="mt-4 border-t border-blue-100 pt-4">
      <h3 className="flex gap-1.5 font-display text-[17px] font-bold leading-snug text-blue-900">
        <span className="tabular-nums">{n}.</span> อัตราการชดเชยแบบละเอียด
      </h3>
      <p className="mt-1 text-[13px] text-slate-600">คิดเป็น % ของราคาตลาดของเครื่อง ณ วันที่ประเมิน</p>
      <div className="mt-2 space-y-3">
        {DAMAGE_RATES.map((g) => (
          <div key={g.group}>
            <p className="mb-1 text-[13px] font-semibold text-blue-700">{g.group}</p>
            <dl className="overflow-hidden rounded-[10px] border border-slate-200">
              {g.rows.map((r) => (
                <div key={r.part} className="flex items-baseline justify-between gap-3 px-3 py-2 text-[15px] odd:bg-slate-50 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-slate-100">
                  <dt className="min-w-0 leading-snug text-slate-800">{r.part}</dt>
                  <dd className={`shrink-0 text-right font-display font-bold tabular-nums ${r.rate === FULL_SETTLEMENT ? "max-w-[45%] text-sm leading-snug text-red-700" : "text-blue-900"}`}>{r.rate}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}

/** `**…**` → ตัวหนาสีแดง (ตัวเลขเงินตามภาพต้นฉบับ) */
function Emph({ text }: { text: string }) {
  return <>{splitEmphasis(text).map((part, i) => (i % 2 ? <b key={i} className="whitespace-nowrap font-bold text-red-700">{part}</b> : part))}</>;
}

function Flow({ steps, tone }: { steps: { icon: LucideIcon; text: string }[]; tone: "ok" | "no" }) {
  const last = tone === "ok" ? "border-green-300 text-green-700" : "border-red-300 text-red-700";
  return (
    <ol aria-label="ขั้นตอน" className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-2">
      {steps.map(({ icon: Icon, text }, i) => (
        <li key={text} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={16} aria-hidden className="shrink-0 text-slate-400" />}
          <span className={`inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1.5 text-[13px] font-semibold leading-tight ${
            i === steps.length - 1 ? last : "border-slate-200 text-slate-700"
          }`}>
            <Icon size={15} aria-hidden className="shrink-0" /> {text}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Perk({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-1 px-1 py-3 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-blue-100">
      <Icon size={20} aria-hidden /> {children}
    </li>
  );
}

function MatchBox({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-blue-200 bg-blue-50 px-2 py-3.5 text-center text-sm font-semibold leading-snug text-blue-900 min-[360px]:text-[15px]">
      <span className="text-blue-700">{icon}</span>
      {children}
    </div>
  );
}
