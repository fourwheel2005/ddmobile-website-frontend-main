import type { Metadata } from "next";
import { Banknote, Clock, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import styles from "@/components/service/Service.module.css";
import ServiceHero from "@/components/service/ServiceHero";
import ServiceRequestForm from "@/components/service/ServiceRequestForm";
import { SERVICES } from "@/lib/services";
import { EXCHANGE_LINE_ADD_FRIEND_URL, EXCHANGE_SCREENING_URL, EXCHANGE_START_MESSAGE } from "@/lib/contact";

/**
 * true = หน้านี้ส่งลูกค้าไปคัดกรองในแชท LINE OA "ไอโฟนแลกเงิน" (บอทถามรุ่น/จังหวัด/อายุ/… แล้วส่งการ์ดให้แอดมินอนุมัติ)
 * false = กลับไปใช้ฟอร์มบนเว็บแบบเดิม (ServiceRequestForm) — สลับคอมเมนต์บรรทัดเดียว
 */
const SCREEN_VIA_LINE: boolean = true;
// const SCREEN_VIA_LINE: boolean = false;

// URL เดิม /trade-in คงไว้ (ลิงก์/QR/โฆษณาเดิมไม่พัง) — ชื่อบริการใหม่ "ผ่อนบอลลูน (บริการแลกเงิน)"
export const metadata: Metadata = {
  title: `${SERVICES.BALLOON.label} | DD Mobile`,
  description: "นำ iPhone / iPad มาแลกเงินสด แล้วผ่อนใช้เครื่องเดิมต่อได้ — ประเมินราคาฟรี ได้เงินไวภายในวันเดียว",
};

const STEPS = [
  { t: "กดปุ่ม \"เริ่มคัดกรองทาง LINE\"", d: "เปิดแชท LINE ไอโฟนแลกเงิน (ยังไม่เป็นเพื่อน กดเพิ่มเพื่อนก่อนได้เลย)" },
  { t: `กดส่งข้อความ "${EXCHANGE_START_MESSAGE}"`, d: "ข้อความพิมพ์รอไว้ในช่องแชทให้แล้ว" },
  { t: "กดปุ่ม \"ไอโฟนแลกเงิน\" บนการ์ด", d: "ตอบคำถามสั้น ๆ เรื่องรุ่นและสภาพเครื่อง ทีมงานตีราคาให้ในแชท" },
];

export default function BalloonPage() {
  return (
    <div className={styles.page}>
      <ServiceHero
        service="BALLOON"
        screeningUrl={SCREEN_VIA_LINE ? EXCHANGE_SCREENING_URL : undefined}
        badge="ประเมินราคาฟรี · ไม่มีค่าใช้จ่าย"
        title={SERVICES.BALLOON.label}
        highlight="เปลี่ยนเป็นเงินสดได้ทันที"
        desc={SCREEN_VIA_LINE
          ? "นำ iPhone / iPad ของคุณมาแลกเงินสด แล้วผ่อนใช้เครื่องเดิมต่อได้ — กดปุ่มด้านล่างเพื่อเริ่มคัดกรองทาง LINE ทีมงานตีราคาจริงให้ในแชท"
          : "นำ iPhone / iPad ของคุณมาแลกเงินสด แล้วผ่อนใช้เครื่องเดิมต่อได้ — กรอกสภาพเครื่องด้านล่าง ทีมงานตีราคาจริงและติดต่อกลับทาง LINE"}
        points={[
          { icon: Clock, t: "ได้เงินไว", d: "ประเมิน + ตีราคาภายในวันเดียว" },
          { icon: ShieldCheck, t: "ไม่ใช่การจำนำ", d: "ได้เครื่องกลับไปใช้ต่อ" },
          { icon: Banknote, t: "วงเงินสูง", d: "ตีราคาตามรุ่นและสภาพจริง" },
        ]}
      />
      <section id="service-request" className={styles.serviceBody}>
        {SCREEN_VIA_LINE ? <LineScreening /> : <ServiceRequestForm initialServices={["BALLOON"]} />}
      </section>
    </div>
  );
}

/** เริ่มคัดกรองในแชท LINE OA ไอโฟนแลกเงิน แทนฟอร์มบนเว็บ */
function LineScreening() {
  return (
    <div className="rounded-3xl bg-yellow p-4 text-center md:p-10">
      <h2 className="text-2xl font-bold text-text-heading md:text-3xl">เริ่มคัดกรองทาง LINE</h2>
      <p className="mt-2 text-sm font-medium text-text-heading/70 md:text-base">ใช้เวลาไม่กี่นาที ไม่มีค่าใช้จ่าย</p>

      <ol className="mx-auto mt-6 max-w-xl space-y-3 text-left">
        {STEPS.map((s, i) => (
          <li key={s.t} className="flex items-start gap-3 rounded-2xl bg-white/80 p-4">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-text-heading text-sm font-bold text-white">{i + 1}</span>
            <span className="min-w-0">
              <span className="block font-bold text-text-heading">{s.t}</span>
              <span className="text-sm text-text-muted">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={EXCHANGE_SCREENING_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-text-heading px-8 py-3.5 font-semibold text-white transition-transform hover:-translate-y-0.5">
          <MessageCircle size={20} aria-hidden /> เริ่มคัดกรองทาง LINE
        </a>
        <a href={EXCHANGE_LINE_ADD_FRIEND_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-text-heading/20 bg-white px-8 py-3.5 font-semibold text-text-heading transition-colors hover:bg-bg-subtle">
          <UserPlus size={20} aria-hidden /> เพิ่มเพื่อน LINE
        </a>
      </div>
      <p className="mt-4 text-xs text-text-heading/70">
        เปิดบนคอมพิวเตอร์ที่ไม่มีแอป LINE: สแกน QR ที่ขึ้นมาด้วยมือถือ แล้วพิมพ์ &quot;{EXCHANGE_START_MESSAGE}&quot; ส่งในแชท
      </p>
    </div>
  );
}
