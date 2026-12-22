"use client";
import { Suspense, useEffect, useState } from "react";
import {
  CheckCircle2, MessageCircle, FileSignature, ShoppingBag, UserCheck, FileText, IdCard
} from "lucide-react";
import Link from "next/link";
import styles from "./Guide.module.css";
import api from "@/lib/api";
import PlanPreview from "@/components/store/PlanPreview";
import { buildInstLookup, minValidMonthly, type InstallmentPlan, type InstallmentSerial } from "@/lib/installment";
import { LINE_URL } from "@/lib/contact";
import { SERVICES } from "@/lib/services";

export default function InstallmentsPage() {
  const [instFor, setInstFor] = useState(() => buildInstLookup([], []));
  const [minMonthly, setMinMonthly] = useState<number | null>(null);
  const [rateReady, setRateReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadLowestInstallment = async () => {
      try {
        const [plansRes, serialsRes] = await Promise.all([
          api.get("/installment/plans"),
          api.get("/installment/serials"),
        ]);
        const plans = Array.isArray(plansRes.data) ? plansRes.data as InstallmentPlan[] : [];
        const serials = Array.isArray(serialsRes.data) ? serialsRes.data as InstallmentSerial[] : [];
        if (!cancelled) setInstFor(() => buildInstLookup(plans, serials));
        // ค่างวดต่ำสุดจาก terms ที่ "งวดสมเหตุสมผล" เท่านั้น — กันข้อมูลกรอกสลับช่อง (months↔monthly) โผล่เป็น ฿12
        const perModelMin = [
          ...plans.map((plan) => minValidMonthly(plan.terms)),
          ...serials.map((serial) => minValidMonthly(serial.terms)),
        ].filter((v): v is number => v != null);
        if (!cancelled) setMinMonthly(perModelMin.length > 0 ? Math.min(...perModelMin) : null);
      } catch {
        // ไม่เดาราคาเมื่อข้อมูลตารางผ่อนไม่พร้อม
      } finally {
        if (!cancelled) setRateReady(true);
      }
    };
    loadLowestInstallment();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="page-wrapper min-h-screen bg-bg-base">

      <div className="bg-[#f5f6f7]">
        <Suspense fallback={<p className="container-dd py-8">กำลังโหลดเครื่องคำนวณ…</p>}>
          <PlanPreview instFor={instFor} rateReady={rateReady} />
        </Suspense>
      </div>

      <section id="installment-steps" aria-labelledby="guide-title" className={styles.guide}>
        <div className={styles.overview}>
          <div>
            <strong>อาชีพไหนก็ผ่อนได้</strong>
            <h2 id="guide-title">อยากได้มือถือ แต่ไม่มีบัตรเครดิต ทำไงดี?</h2>
            <p>ที่ ดีดี โมบาย เราช่วยให้คุณเลือกแผนผ่อนตามรุ่นและคุณสมบัติของคุณได้ง่ายขึ้น โดยแอดมินจะยืนยันเงื่อนไขก่อนดำเนินการทุกครั้ง</p>
          </div>
          <div className={styles.rate} role="status">
            {!rateReady ? "กำลังตรวจแผนผ่อน…" : minMonthly == null ? "ดูแผนผ่อนของแต่ละรุ่น" : (
              <>ผ่อนเริ่มต้นเพียง <span><b>฿{minMonthly.toLocaleString("th-TH")}</b> /เดือน</span></>
            )}
            <a href="#plan-preview">กลับไปคำนวณค่างวด ↑</a>
          </div>
        </div>
        <ul className={styles.benefits}>
          {benefits.map(item => <li key={item}><CheckCircle2 size={18} />{item}</li>)}
        </ul>

        <h2>3 ขั้นตอนง่ายๆ รับเครื่องชัวร์</h2>
        <ol className={styles.steps}>
          {steps.map((step, idx) => (
            <li key={step.title}>
              <div>{step.icon} ขั้นตอนที่ {idx + 1}</div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </li>
          ))}
        </ol>

        <h2>รายละเอียด สิ่งที่ต้องเตรียม</h2>
        <div className={styles.requirements}>
          {requirements.map(({ title, items, icon: Icon }) => (
            <section key={title}>
              <h3><Icon size={22} />{title}</h3>
              <ul>{items.map(item => <li key={item}><CheckCircle2 size={17} />{item}</li>)}</ul>
            </section>
          ))}
        </div>
        <div className={styles.actions}>
          <div>
            <h2>พร้อมแล้วใช่ไหม?</h2>
            <p>แนบบัตรประชาชนใบเดียว ส่งคำขอผ่อนได้เลย หรือทักแชทแอดมินเพื่อประเมินสิทธิ์ ไม่มีค่าใช้จ่าย</p>
            <Link href="/products">ดูสินค้าน่าสนใจ →</Link>
          </div>
          <div>
            <Link href={SERVICES.INSTALLMENT.href}><IdCard size={20} /> ส่งคำขอผ่อน (แนบบัตรประชาชน)</Link>
            <a href={LINE_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} /> ทักแชทแอดมิน (LINE)</a>
          </div>
        </div>
      </section>
    </div>
  );
}

const benefits = [
  "ใช้บัตรประชาชนใบเดียวในการทำเรื่อง",
  "ดาวน์ถูก ผ่อนสบาย จ่ายเงินผ่านแอปได้",
  "เครื่องแท้มือ 1 รับประกันศูนย์ไทย",
  "มีหน้าร้านชัดเจน ปลอดภัย ไว้ใจได้"
];

const steps = [
  { icon: <MessageCircle size={28} />, title: "ทักแชทหาแอดมิน", desc: "แจ้งรุ่นที่สนใจ สอบถามเงื่อนไข และส่งเอกสารเบื้องต้นผ่านแชทได้เลย" },
  { icon: <FileSignature size={28} />, title: "ลงทะเบียน", desc: "กรอกข้อมูลยืนยันตัวตนง่ายๆ ทราบผลอนุมัติไวภายใน 1 วัน" },
  { icon: <ShoppingBag size={28} />, title: "นัดรับเครื่อง", desc: "รับเครื่องที่หน้าร้าน หรือจัดส่งด่วนถึงบ้าน พร้อมแกะกล่องเช็คเครื่อง" }
];

const requirements = [
  { title: "คุณสมบัติ", icon: UserCheck, items: ["นักศึกษา อายุ 18 ปีขึ้นไป", "บุคคลธรรมดา อายุ 20 - 60 ปี", "มีบัตรประชาชนสัญชาติไทย", "พนักงานประจำ / อาชีพอิสระ / ธุรกิจส่วนตัว"] },
  { title: "เอกสารที่ต้องเตรียม", icon: FileText, items: ["บัตรประชาชนตัวจริง", "สลิปเงินเดือน หรือ เอกสารแสดงรายได้", "ทะเบียนนักศึกษา หรือ บัตรนักศึกษาตัวจริง (สำหรับนักศึกษา)"] },
];
