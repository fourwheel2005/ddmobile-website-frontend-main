import Link from "next/link";
import Image from "next/image";
import DbdLogo from "@/components/DbdLogo";
import CompanyInfo from "@/components/CompanyInfo";
import { leadEndpoint, META_URL } from "@/lib/metaLeads";
import CallbackForm from "./CallbackForm";

const title = "ไอโฟนแลกเงิน | DD Mobile";
const description = "ส่งข้อมูล iPhone เพื่อขอประเมินเบื้องต้นกับ DD Mobile แล้วคัดกรองต่อทาง LINE";
export const metadata = {
  title, description, alternates: { canonical: META_URL },
  openGraph: { title, description, url: META_URL, images: [new URL("/images/logo.png", META_URL).href] },
};

// Keep the live campaign usable while the exchange bot and API are deployed separately.
export const dynamic = "force-dynamic";
export default async function MetaPage() {
  let exchange = false;
  try {
    const response = await fetch(leadEndpoint + "/exchange", { cache: "no-store", signal: AbortSignal.timeout(3000) });
    exchange = response.ok && (await response.json()) === true;
  } catch {
    console.warn("Using callback form while exchange is unavailable");
  }
  return (
    <div className="min-h-svh bg-gradient-to-b from-[#fff0ae] via-[#fff9e5] to-stone-100 px-3 py-4 sm:py-12">
      <div className="mx-auto max-w-[480px]">
        <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_18px_60px_-18px_#69430040]">
          <header className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_right_bottom,#674023,#1b1918_65%)] p-6 sm:p-8">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-2 font-bold text-white">
              <Image src="/images/logo.png" alt="" width={36} height={36} priority />
              DD Mobile
            </Link>
            <h1 className="mt-6 text-[26px] font-bold leading-tight text-white sm:text-3xl">
              ผ่อนบอลลูน<br /><span className="text-yellow">กับ DD Mobile</span>
            </h1>
            <p className="mt-3 max-w-[64%] text-sm leading-relaxed text-stone-200">นำ iPhone มาแลกเงิน แล้วผ่อนใช้เครื่องเดิมต่อ</p>
            <Image src="/images/iphone-17-promax-orange-back.webp" alt="" width={170} height={265} priority
              className="absolute -right-1 top-10 -z-10 h-[110%] w-[39%] rotate-12 object-contain object-top" />
          </header>
          <CallbackForm exchange={exchange} />
        </div>
        <footer className="mt-6 px-2 text-center text-xs text-stone-600">
          <CompanyInfo />
          <a href="/contact" className="inline-block py-3 underline">ติดต่อร้าน</a>
          <DbdLogo />
        </footer>
      </div>
    </div>
  );
}
