"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CreditCard, X } from "lucide-react";
import { contractTotal } from "@/lib/installment";
import { baht } from "@/lib/money";
import type { InstallmentInterest } from "@/lib/serviceRequest";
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
      className="fixed inset-0 m-auto max-h-[94dvh] w-[94%] max-w-2xl rounded-2xl bg-white text-text-heading backdrop:bg-black/50">
      <div className="relative my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-default bg-bg-base p-4 shadow-[0_24px_60px_rgba(16,24,40,0.22)] sm:p-6">
        <button type="button" onClick={onClose} aria-label="ปิด" className="modal-close size-11"><X size={20} /></button>
        <div className="mb-4 flex items-center gap-2 pr-12">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-yellow/20 text-yellow-hover"><CreditCard size={18} /></span>
          <div className="min-w-0">
            <h2 id="inst-dialog-title" className="text-lg font-bold text-text-heading">ยืนยันผ่อนเครื่องนี้</h2>
            <p className="text-sm text-text-muted">{[product.productName, product.storage, product.color].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        {total != null && <div className="mb-4 rounded-xl bg-[#fff6c6] p-3 text-sm font-medium" data-confirm-quote>
          {product.planLabel && <p className="mb-1 break-words">{product.planLabel}</p>}
          <p>ดาวน์ {baht(downPayment)} · ผ่อน {baht(monthly)} × {months} เดือน</p>
          <p className="mt-1 text-base font-bold">รวมเงินดาวน์และค่างวด {baht(total)}</p>
        </div>}
        <ServiceRequestForm initialServices={["INSTALLMENT"]} lockedServices={["INSTALLMENT"]} presetInstallment={product} />
      </div>
    </dialog>,
    document.body,
  );
}
