"use client";
import { useState, useSyncExternalStore } from "react";
import { ChevronDown, Copy, ExternalLink, Info, Megaphone, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import { PAYMENT_LINE_ID } from "@/lib/contact";
import { lineShareUrl } from "@/lib/reviews";
import { PAYMENT_NOTICE_PATH, paymentNoticeShareMessage, paymentNoticeUrl } from "@/lib/paymentNotice";

const noopSubscribe = () => () => {};

/**
 * การ์ดหลังบ้าน (เมนู "ตารางผ่อน"): คัดลอกลิงก์ประกาศการชำระค่างวดส่งให้ลูกค้า
 * ลิงก์ใช้ origin ของหน้าที่เปิดอยู่ (www.ddmobileshop.com ตอนใช้งานจริง) · ลูกค้ายืนยันแล้วข้อความเข้า OA @051dzabd
 */
export default function PaymentNoticeLinkCard() {
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  const url = origin ? paymentNoticeUrl(origin) : PAYMENT_NOTICE_PATH;
  const message = paymentNoticeShareMessage(url);
  const [showMessage, setShowMessage] = useState(false);

  const copy = async (text: string, ok: string) => {
    if (await copyText(text)) toast.success(ok);
    else toast.error("คัดลอกไม่สำเร็จ — กดค้างที่ข้อความแล้วคัดลอกเอง");
  };

  return (
    <section aria-labelledby="pn-admin-title" className="mb-5 rounded-2xl border border-border-default bg-white p-4 shadow-sm md:p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Megaphone size={20} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="pn-admin-title" className="font-display text-base font-bold text-text-heading">ลิงก์ประกาศการชำระค่างวด</h2>
          <p className="text-xs text-text-muted">ส่งให้ลูกค้าผ่อนอ่านประกาศ + ระเบียบการผ่อนชำระทั้งหมด แล้วกดยินยอมทาง LINE</p>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input readOnly value={url} aria-label="ลิงก์ประกาศการชำระค่างวด" onFocus={(e) => e.currentTarget.select()}
               className="input-dd min-w-0 flex-1 font-mono text-sm" />
        <button type="button" onClick={() => copy(url, "คัดลอกลิงก์แล้ว")} className="btn-primary min-h-11 shrink-0">
          <Copy size={16} aria-hidden /> คัดลอกลิงก์
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => copy(message, "คัดลอกข้อความแล้ว — วางในแชทลูกค้าได้เลย")} className="btn-secondary min-h-11">
          <Copy size={16} aria-hidden /> คัดลอกข้อความ + ลิงก์
        </button>
        <a href={lineShareUrl(message)} target="_blank" rel="noopener noreferrer"
           className="inline-flex min-h-11 items-center gap-2 rounded-full bg-line px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
          <MessageCircle size={16} aria-hidden /> ส่งทาง LINE
        </a>
        <a href={PAYMENT_NOTICE_PATH} target="_blank" rel="noopener noreferrer"
           className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-text-heading hover:underline">
          <ExternalLink size={15} aria-hidden /> ดูหน้าที่ลูกค้าเห็น
        </a>
        <button type="button" onClick={() => setShowMessage((v) => !v)} aria-expanded={showMessage}
                className="ml-auto inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-text-muted hover:text-text-heading">
          ข้อความที่จะส่ง <ChevronDown size={14} aria-hidden className={showMessage ? "rotate-180" : ""} />
        </button>
      </div>

      {showMessage && (
        <p className="mt-2 whitespace-pre-line rounded-xl bg-bg-subtle p-3 text-xs leading-relaxed text-text-body">{message}</p>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-text-muted">
        <Info size={13} aria-hidden className="mt-0.5 shrink-0" />
        ลูกค้ากดยืนยันแล้ว แชทจะเปิดที่ LINE OA <code className="rounded bg-bg-subtle px-1 font-mono">{PAYMENT_LINE_ID}</code> พร้อมข้อความ “✅ ยินยอมและยอมรับกฎ พร้อมทำตามเงื่อนไขของร้านดีดีโมบายทั้งหมด” — ลูกค้าต้องกดส่งเอง
      </p>
    </section>
  );
}
