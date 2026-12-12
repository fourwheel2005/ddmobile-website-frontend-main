"use client";
import { useRef, useState, type MouseEvent } from "react";
import { CircleCheck, Copy, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import { PAYMENT_ACCOUNT, paymentAckLineUrl, paymentAckMessage } from "@/lib/paymentNotice";

/**
 * ขั้นยืนยัน: ชื่อผู้ทำสัญญา (ไม่บังคับ) + ติ๊กยอมรับ → ลิงก์เปิดแชท LINE OA พร้อมข้อความยืนยันในช่องพิมพ์
 * ปุ่มเป็นลิงก์จริง (<a href>) ไม่ใช่ window.location — เบราว์เซอร์ในแอป LINE เปิด deep link จากการแตะลิงก์ได้แน่นอนกว่า
 * ยังไม่ติ๊ก = aria-disabled: แตะแล้วพาไปที่ช่องติ๊กพร้อมบอกเหตุผล (ไม่ใช้ disabled เพราะปุ่ม disabled แตะแล้วเงียบ)
 */
export default function PaymentAckForm() {
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [needAgree, setNeedAgree] = useState(false);
  const [opened, setOpened] = useState(false);
  const agreeRef = useRef<HTMLInputElement>(null);
  const href = agreed ? paymentAckLineUrl(name) : "#pn-agree";

  const onConfirm = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!agreed) {
      e.preventDefault();
      setNeedAgree(true);
      agreeRef.current?.focus();
      toast.error("กรุณาติ๊กยอมรับก่อนนะครับ");
      return;
    }
    setOpened(true);   // ปล่อยลิงก์ทำงานตามปกติ → LINE เปิด
  };

  // คอมที่ไม่มีแอป LINE: LINE เปิดหน้า QR และข้อความหาย → ให้คัดลอกไปวางเองได้
  const onCopyMessage = async () => {
    if (await copyText(paymentAckMessage(name).trimEnd())) toast.success("คัดลอกข้อความแล้ว — วางในแชท LINE ของร้านได้เลย");
    else toast.error("คัดลอกไม่ได้");
  };

  return (
    <div className="rounded-[20px] border-[1.5px] border-blue-200 bg-white p-[18px] shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_rgba(29,78,216,.08)]">
      <label htmlFor="pn-name" className="block text-[15px] font-semibold text-slate-900">
        ชื่อ-นามสกุล ผู้ทำสัญญา <span className="font-normal text-slate-600">(ไม่บังคับ)</span>
      </label>
      <input id="pn-name" type="text" autoComplete="name" maxLength={80} placeholder="เช่น สมชาย ใจดี" aria-describedby="pn-name-help"
             value={name} onChange={(e) => setName(e.target.value)}
             className="mt-1.5 min-h-12 w-full rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 focus:border-blue-600 focus:shadow-[0_0_0_4px_rgba(37,99,235,.15)]" />
      <p id="pn-name-help" className="mt-1.5 text-[13px] text-slate-600">ใส่ไว้ให้แอดมินตรวจได้เร็วขึ้น · ไม่ใส่ก็พิมพ์ต่อในแชทได้</p>

      <label htmlFor="pn-agree"
             className={`mt-4 flex cursor-pointer items-start gap-3 rounded-[14px] border-[1.5px] p-3.5 transition-colors ${
               needAgree && !agreed ? "border-red-700 bg-red-50" : agreed ? "border-blue-600 bg-[#E8F0FF]" : "border-blue-100 bg-blue-50"
             }`}>
        <input ref={agreeRef} id="pn-agree" type="checkbox" checked={agreed}
               onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setNeedAgree(false); }}
               className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded-md accent-blue-700" />
        <span className="text-[15px] font-medium text-slate-900">
          ฉันอ่านและเข้าใจแล้ว จะโอนค่างวดจาก<b>บัญชีชื่อเดียวกับผู้ทำสัญญา</b> เข้าบัญชี <b>{PAYMENT_ACCOUNT.bankShort} {PAYMENT_ACCOUNT.number}</b> เท่านั้น
        </span>
      </label>

      <a href={href} onClick={onConfirm} aria-disabled={!agreed} aria-describedby="pn-confirm-hint"
         className={`mt-4 flex min-h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-xl px-4 font-display text-[17px] font-semibold text-white transition-[background-color,opacity,transform] ${
           agreed ? "bg-blue-700 shadow-[0_8px_20px_rgba(29,78,216,.30)] hover:bg-blue-900 active:scale-[.98]" : "cursor-not-allowed bg-blue-700 opacity-45"
         }`}>
        <MessageCircle size={22} aria-hidden /> ยืนยันรับทราบ ทาง LINE
      </a>
      <p id="pn-confirm-hint" className="mt-2.5 text-center text-[13px] text-slate-600">
        ติ๊กยอมรับก่อน แล้วกดปุ่มเพื่อเปิดแชท LINE ของร้าน พร้อมข้อความยืนยันให้อัตโนมัติ
      </p>

      <div role="status" aria-live="polite">
        {opened && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-[14px] border border-green-200 bg-green-50 p-3.5 text-green-700">
            <CircleCheck size={22} aria-hidden className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <strong className="block font-display">เปิด LINE แล้ว อย่าลืมกด “ส่ง” ในแชทนะครับ</strong>
              <p className="text-[15px] text-green-800">
                ข้อความยืนยันรออยู่ในช่องพิมพ์ ถ้า LINE ไม่เปิด <a href={href} className="font-semibold text-blue-700 underline">แตะที่นี่อีกครั้ง</a>
              </p>
              <button type="button" onClick={onCopyMessage}
                      className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-blue-700 hover:underline">
                <Copy size={15} aria-hidden /> หรือคัดลอกข้อความไปวางเอง
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
