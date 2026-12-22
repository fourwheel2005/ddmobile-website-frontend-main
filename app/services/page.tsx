import type { Metadata } from "next";
import { Suspense } from "react";
import styles from "@/components/service/Service.module.css";
import ServicesFromQuery from "@/components/service/ServicesFromQuery";

export const metadata: Metadata = {
  title: "เลือกบริการ ขายเครื่อง / ผ่อนเครื่อง / ผ่อนบอลลูน | DD Mobile",
  description: "เลือกบริการที่ต้องการ — ขายเครื่อง ผ่อนเครื่อง หรือผ่อนบอลลูน (บริการแลกเงิน) กรอกข้อมูลครั้งเดียว ทีมงานติดต่อกลับทาง LINE",
};

/** หน้า static — อ่าน ?s=SELL,INSTALLMENT ฝั่ง client (ไม่บังคับ render ฝั่ง server ทุก request) */
export default function ServicesPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={<div className="container-dd py-8" role="status">กำลังโหลดแบบฟอร์ม…</div>}>
        <ServicesFromQuery />
      </Suspense>
    </div>
  );
}
