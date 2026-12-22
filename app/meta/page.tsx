import Link from "next/link";
import Image from "next/image";
import CompanyInfo from "@/components/CompanyInfo";
import { META_URL } from "@/lib/metaLeads";
import CallbackForm from "./CallbackForm";

const title = "ให้ DD Mobile โทรกลับ | บริการผ่อนบอลลูน";
const description = "สอบถามการประเมิน iPhone หรือ iPad ของคุณกับทีม DD Mobile ฝากชื่อและเบอร์มือถือเพื่อให้ร้านโทรกลับ";
export const metadata = {
  title, description, alternates: { canonical: META_URL },
  openGraph: { title, description, url: META_URL, images: [new URL("/images/logo.png", META_URL).href] },
};

export default function MetaPage() {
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
            <p className="mt-3 max-w-[64%] text-sm leading-relaxed text-stone-200">นำ iPhone หรือ iPad มาแลกเงิน แล้วผ่อนใช้เครื่องเดิมต่อ</p>
            <Image src="/images/iphone-17-promax-orange-back.webp" alt="" width={170} height={265} priority
              className="absolute -right-1 top-10 -z-10 h-[110%] w-[39%] rotate-12 object-contain object-top" />
          </header>
          <CallbackForm />
        </div>
        <footer className="mt-6 px-2 text-center text-xs text-stone-600">
          <CompanyInfo />
          <a href="/contact" className="inline-block py-3 underline">ติดต่อร้าน</a>
        </footer>
      </div>
    </div>
  );
}
