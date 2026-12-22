"use client";
import { useEffect, useRef } from "react";
import { Toaster } from "react-hot-toast";
import { createPortal } from "react-dom";
import { CreditCard, X } from "lucide-react";
import { contractTotal } from "@/lib/installment";
import { baht } from "@/lib/money";
import type { InstallmentInterest } from "@/lib/serviceRequest";
import styles from "./Service.module.css";
import ServiceRequestForm from "./ServiceRequestForm";

/**
 * "ยืนยันผ่อนเครื่องนี้" จากหน้าสินค้า — ฟอร์มผ่อนเครื่อง (บัตรประชาชน + ยินยอม + ติดต่อกลับ)
 * พร้อม snapshot เครื่อง/แผนที่ลูกค้าเลือก → บันทึกเข้าระบบ แล้วกดเปิด LINE พร้อมเลขอ้างอิง
 *
 * ปิดได้ด้วยปุ่ม X / Esc เท่านั้น — คลิกพื้นหลังไม่ปิด (กันแตะพลาดแล้วรูปบัตร/ข้อมูลที่กรอกหาย)
 * ผู้เรียกควร import แบบ dynamic (โหลด JS ของฟอร์มเมื่อกดปุ่มจริงเท่านั้น)
 */
export default function InstallmentRequestDialog({ product, onClose }: {
  product: InstallmentInterest;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { downPayment, monthly, months } = product;
  const total = downPayment != null && monthly != null && months != null
    ? contractTotal(downPayment, monthly, months) : null;

  // ล็อกการเลื่อนหน้าหลังโมดัล (มือถือเลื่อนทะลุแล้วหลงตำแหน่ง)
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { el.close(); document.body.style.overflow = prev; };
  }, []);

  return createPortal(
    <dialog ref={dialog} aria-labelledby="inst-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }}
      className={styles.dialog}>
      {/* native dialog อยู่เหนือ Toaster ของ layout จึงต้องแสดงผลการส่งในชั้นนี้ด้วย */}
      <Toaster position="top-center" />
      <header>
        <CreditCard />
        <div className="min-w-0">
          <h2 id="inst-dialog-title" className="text-lg font-bold text-text-heading">ยืนยันผ่อนเครื่องนี้</h2>
          <p className="text-sm text-text-muted">{[product.productName, product.storage, product.color].filter(Boolean).join(" · ")}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="ปิด"><X size={20} /></button>
      </header>
      <div className={styles.dialogBody}>
        {total != null && <div data-confirm-quote>
          {product.planLabel && <p className="mb-1 break-words">{product.planLabel}</p>}
          <p>ดาวน์ {baht(downPayment)} · ผ่อน {baht(monthly)} × {months} เดือน</p>
          <p className="mt-1 text-base font-bold">รวมเงินดาวน์และค่างวด <b>{baht(total)}</b></p>
        </div>}
        <ServiceRequestForm initialServices={["INSTALLMENT"]} lockedServices={["INSTALLMENT"]} presetInstallment={product} />
      </div>
    </dialog>,
    document.body,
  );
}
