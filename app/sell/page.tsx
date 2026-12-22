import type { Metadata } from "next";
import { Camera, HandCoins, Zap } from "lucide-react";
import styles from "@/components/service/Service.module.css";
import ServiceHero from "@/components/service/ServiceHero";
import ServiceRequestForm from "@/components/service/ServiceRequestForm";
import { SERVICES } from "@/lib/services";

export const metadata: Metadata = {
  title: `${SERVICES.SELL.label} iPhone / iPad รับเงินสด | DD Mobile`,
  description: "ขาย iPhone / iPad ให้ ดีดี โมบาย — แนบรูปเครื่อง 5 รูป ทีมงานประเมินราคาและติดต่อกลับทาง LINE",
};

export default function SellPage() {
  return (
    <div className={styles.page}>
      <ServiceHero
        service="SELL"
        badge="ประเมินราคาฟรี · รับเงินสด"
        title={SERVICES.SELL.label}
        highlight="ขาย iPhone / iPad ได้ราคาดี"
        desc="กรอกรุ่นและสภาพเครื่อง แนบรูปเครื่องอย่างน้อย 5 รูป (ด้านหน้า / ด้านหลัง / ขอบเครื่อง / หน้าจอ / จุดตำหนิ) ทีมงานประเมินราคาแล้วติดต่อกลับทาง LINE"
        points={[
          { icon: Camera, t: "แนบรูป 5 รูป", d: "ประเมินจากสภาพจริง แม่นยำ" },
          { icon: Zap, t: "ตอบไว", d: "ทีมงานตีราคาภายในวัน" },
          { icon: HandCoins, t: "รับเงินสด", d: "ตกลงราคาแล้วรับเงินทันที" },
        ]}
      />
      <section id="service-request" className={styles.serviceBody}>
        <ServiceRequestForm initialServices={["SELL"]} />
      </section>
    </div>
  );
}
