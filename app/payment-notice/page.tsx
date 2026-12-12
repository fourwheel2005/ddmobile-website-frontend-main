import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CircleCheck, CircleX, FileText, Landmark, Megaphone, Search, ShieldCheck, TriangleAlert, User, Check } from "lucide-react";
import CopyAccountButton from "@/components/payment-notice/CopyAccountButton";
import PaymentAckForm from "@/components/payment-notice/PaymentAckForm";
import { PAYMENT_ACCOUNT, PAYMENT_NOTICE_PATH } from "@/lib/paymentNotice";

export const metadata: Metadata = {
  title: "ประกาศการชำระค่างวด | DD Mobile",
  description: `ชื่อผู้ทำสัญญาและชื่อบัญชีผู้โอนต้องเป็นชื่อเดียวกันเท่านั้น · บัญชีที่ถูกต้อง ${PAYMENT_ACCOUNT.bank} ${PAYMENT_ACCOUNT.number} ${PAYMENT_ACCOUNT.name}`,
  robots: { index: false, follow: false },   // ลิงก์ที่แอดมินส่งให้ลูกค้าผ่อน ไม่ใช่หน้าสำหรับค้นหา
  alternates: { canonical: PAYMENT_NOTICE_PATH },
  openGraph: {
    type: "website",
    siteName: "DD Mobile",
    title: "📌 ประกาศจากดีดีโมบาย · การชำระค่างวด",
    description: "ชื่อผู้ทำสัญญาและชื่อบัญชีผู้โอนต้องตรงกันเท่านั้น · กรุณาอ่านและกดยืนยันรับทราบ",
  },
};

export const viewport = { themeColor: "#1D4ED8" };

/**
 * ประกาศการชำระค่างวด / ฝากยอดค่างวด — หน้าเดี่ยว ธีมฟ้า-ขาว (ไม่มีเมนูเว็บ: lib/chromeless)
 * 1 เงื่อนไข (ชื่อต้องตรงกัน) → 2 บัญชีที่ถูกต้อง → 3 ยืนยันรับทราบทาง LINE OA @051dzabd
 * แบบร่าง/เหตุผลการออกแบบ: design/payment-notice/README.md
 */
export default function PaymentNoticePage() {
  return (
    <div className="min-h-dvh bg-[radial-gradient(1200px_500px_at_50%_-120px,#DBEAFE_0%,transparent_70%),linear-gradient(180deg,#F0F9FF_0%,#fff_55%)] text-slate-800">
      <a href="#confirm" className="absolute -top-12 left-3 z-50 rounded-lg bg-blue-700 px-3.5 py-2.5 font-semibold text-white focus:top-3">ข้ามไปยืนยันรับทราบ</a>

      <div className="mx-auto w-full max-w-[520px] px-4 pb-8 pt-4 md:pt-10">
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
            การชำระค่างวด<br />และการฝากยอดค่างวด
          </h1>
          <p className="relative mt-1.5 text-base leading-relaxed text-[#E0ECFF]">
            สำหรับ<strong className="font-semibold text-white">ลูกค้าที่ผ่อนมือถือกับทางร้านทุกท่าน</strong> กรุณาอ่านให้จบ แล้วกดยืนยันรับทราบด้านล่าง
          </p>
        </section>

        <ol aria-label="ขั้นตอน" className="mt-[18px] grid grid-cols-3 gap-2">
          {["อ่านเงื่อนไข", "เช็กบัญชีร้าน", "กดยืนยัน"].map((t, i) => (
            <li key={t} className="flex flex-col items-center gap-1 whitespace-nowrap rounded-[10px] border border-blue-100 bg-white px-1 py-2.5 text-center text-xs font-semibold leading-tight text-blue-900 min-[360px]:text-[13px]">
              <span aria-hidden className="grid h-[22px] w-[22px] place-items-center rounded-full bg-blue-700 font-display text-xs text-white">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>

        {/* 1 เงื่อนไข */}
        <section aria-labelledby="pn-s1" className="mt-[22px]">
          <SectionHead n={1} id="pn-s1">เงื่อนไขการโอน</SectionHead>
          <div className="rounded-[20px] border border-blue-100 bg-white p-[18px] shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_rgba(29,78,216,.08)]">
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
        </section>

        {/* 2 บัญชี */}
        <section aria-labelledby="pn-s2" className="mt-[22px]">
          <SectionHead n={2} id="pn-s2">บัญชีที่ถูกต้อง</SectionHead>
          <div className="overflow-hidden rounded-[20px] border border-blue-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_rgba(29,78,216,.08)]">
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
          </div>
          <p className="mt-3 flex items-start gap-2.5 rounded-[14px] bg-amber-50 px-3.5 py-3 text-[15px] text-amber-800">
            <Search size={20} aria-hidden className="mt-0.5 shrink-0" />
            <span>เพื่อป้องกันปัญหาและความผิดพลาด กรุณา<b>ตรวจสอบชื่อบัญชีก่อนโอนทุกครั้ง</b>ครับ</span>
          </p>
        </section>

        {/* 3 ยืนยัน */}
        <section aria-labelledby="pn-s3" id="confirm" className="mt-[22px] scroll-mt-4">
          <SectionHead n={3} id="pn-s3">ยืนยันรับทราบ</SectionHead>
          <PaymentAckForm />
        </section>

        <footer className="mt-[26px] text-center">
          <p className="font-display text-[17px] font-semibold text-blue-900">ดีดีโมบายขอบคุณครับ 🙇🏼‍♂️</p>
          <small className="mt-1 block text-[13px] text-slate-600">DD Mobile · www.ddmobileshop.com</small>
        </footer>
      </div>
    </div>
  );
}

function SectionHead({ n, id, children }: { n: number; id: string; children: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center gap-2.5">
      <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full border border-blue-200 bg-blue-50 font-display text-sm font-bold text-blue-700">{n}</span>
      <h2 id={id} className="font-display text-[19px] font-bold text-slate-900">{children}</h2>
    </div>
  );
}

function MatchBox({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-blue-200 bg-blue-50 px-2 py-3.5 text-center text-sm font-semibold leading-snug text-blue-900 min-[360px]:text-[15px]">
      <span className="text-blue-700">{icon}</span>
      {children}
    </div>
  );
}
