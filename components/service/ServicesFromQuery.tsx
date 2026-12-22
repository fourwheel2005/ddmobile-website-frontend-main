"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, CreditCard, HandCoins, ChevronRight, IdCard, MessageCircle, Smartphone, UserRound } from "lucide-react";
import styles from "./Service.module.css";
import { SERVICES, parseServices, type ServiceCode } from "@/lib/services";
import ServiceRequestForm from "./ServiceRequestForm";

/** /services?s=SELL,INSTALLMENT → ติ๊กบริการไว้ให้ล่วงหน้า (ค่ามั่วถูกทิ้ง) · key ตาม query ให้ฟอร์มเริ่มใหม่เมื่อ query เปลี่ยน */
export default function ServicesFromQuery() {
  const raw = useSearchParams().get("s");
  return <RequestPage key={raw ?? ""} initial={parseServices(raw)} />;
}

function RequestPage({ initial }: { initial: ServiceCode[] }) {
  const [services, setServices] = useState(initial);
  const installment = services.length === 1 && services[0] === "INSTALLMENT";
  const title = installment ? "แบบฟอร์มยื่นผ่อน" : "เลือกบริการที่คุณต้องการ";
  return (
    <>
      <nav aria-label="เส้นทางหน้า" className={styles.crumb}>
        <Link href="/">หน้าหลัก</Link><ChevronRight size={14} />
        {installment && <><Link href="/installments">ผ่อนสินค้า</Link><ChevronRight size={14} /></>}
        {title}
      </nav>
      <div className={styles.columns}>
        <section className={styles.intro}>
          <strong>กรอกครั้งเดียว · ทีมงานติดต่อกลับทาง LINE</strong>
          <h1>{title}</h1>
          <p>{installment ? "ระบุรุ่นที่สนใจ แนบรูปบัตรประชาชนด้านหน้า แล้วตรวจข้อมูลติดต่อก่อนส่งคำขอ" :
            "ติ๊กเลือกบริการได้มากกว่า 1 อย่าง ระบบจะแสดงช่องข้อมูลที่ต้องกรอกตามบริการที่เลือก"}</p>
          {installment ? <ol>
            <li><Smartphone /><span><b>เลือกบริการ</b><small>ระบุรุ่นและรายละเอียดเครื่อง</small></span></li>
            <li><IdCard /><span><b>แนบเอกสาร</b><small>แนบรูปตามบริการที่เลือก</small></span></li>
            <li><UserRound /><span><b>ตรวจข้อมูล</b><small>เช็กชื่อ เบอร์โทร และที่อยู่</small></span></li>
            <li><MessageCircle /><span><b>แจ้งทาง LINE</b><small>ส่งเลขอ้างอิงให้แอดมินหลังยื่นคำขอ</small></span></li>
          </ol> : (
            <ul>
              {([["SELL", HandCoins], ["INSTALLMENT", CreditCard], ["BALLOON", Banknote]] as const).map(([code, Icon]) => (
                <li key={code}><Icon /><span><b>{SERVICES[code].label}</b><small>{SERVICES[code].desc}</small></span></li>
              ))}
            </ul>
          )}
          <Link href="/installments">คำนวณค่างวดและดูวิธีผ่อน <ArrowRight size={17} /></Link>
        </section>
        <ServiceRequestForm initialServices={initial} onServicesChange={setServices} />
      </div>
    </>
  );
}
