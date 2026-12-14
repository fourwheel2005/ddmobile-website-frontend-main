"use client";
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import { CircleCheck, Copy, IdCard, ImagePlus, Lock, MessageCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import { AGREEMENT_TEXT, canShareFile, idCardFileError, paymentAckLineUrl, paymentAckMessage } from "@/lib/paymentNotice";

type Sent = null | "shared" | "line";

/**
 * ขั้นยืนยัน: ชื่อผู้ทำสัญญา (ไม่บังคับ) + ติ๊กยอมรับ + รูปบัตรประชาชน → ส่งเข้า LINE ของร้าน
 *
 * LINE ไม่มีลิงก์ที่แนบรูปเข้าแชทได้ (oaMessage พาไปได้แค่ข้อความ) จึงแยก 2 ทาง:
 * - มือถือที่แชร์ไฟล์ได้ (iOS Safari / Android Chrome): เปิดแผ่นแชร์ พร้อมรูปบัตร + ข้อความยืนยัน → ลูกค้าเลือก LINE → แชทร้าน
 * - เบราว์เซอร์ที่แชร์ไฟล์ไม่ได้ (เช่น เบราว์เซอร์ในแอป LINE บางรุ่น, คอม): ลิงก์เปิดแชทร้านพร้อมข้อความ แล้วบอกวิธีแนบรูปในแชท
 * รูปบัตรอยู่ในเครื่องลูกค้าเท่านั้น ไม่ถูกอัปโหลดขึ้นเว็บ
 * ปุ่มเป็นลิงก์จริง (<a href>) — เบราว์เซอร์ในแอป LINE เปิด deep link จากการแตะลิงก์ได้แน่นอนกว่า window.location
 */
export default function PaymentAckForm() {
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [needAgree, setNeedAgree] = useState(false);
  const [idCard, setIdCardState] = useState<{ file: File; url: string } | null>(null);
  const [needId, setNeedId] = useState(false);
  const [sent, setSent] = useState<Sent>(null);
  const agreeRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const idFile = idCard?.file ?? null;
  const ready = agreed && !!idFile;
  const lineUrl = paymentAckLineUrl(name);

  // รูปตัวอย่างเป็น blob: URL — คืนหน่วยความจำทุกครั้งที่เปลี่ยน/ลบรูป และตอนออกจากหน้า
  const urlRef = useRef<string | null>(null);
  const setIdCard = (file: File | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = file ? URL.createObjectURL(file) : null;
    setIdCardState(file && urlRef.current ? { file, url: urlRef.current } : null);
  };
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const onPickId = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";            // เลือกรูปเดิมซ้ำได้
    if (!f) return;
    const err = idCardFileError(f);
    if (err) return void toast.error(err);
    setIdCard(f);
    setNeedId(false);
    setSent(null);
  };

  const onConfirm = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!agreed) {
      e.preventDefault();
      setNeedAgree(true);
      agreeRef.current?.focus();
      return void toast.error("กรุณาติ๊กยอมรับก่อนนะครับ");
    }
    if (!idFile) {
      e.preventDefault();
      setNeedId(true);
      fileRef.current?.focus();
      return void toast.error("กรุณาแนบรูปบัตรประชาชนก่อนนะครับ");
    }
    if (canShareFile(typeof navigator === "undefined" ? undefined : navigator, idFile)) {
      e.preventDefault();          // แผ่นแชร์ต้องเรียกตรงจากการแตะ (user gesture)
      navigator.share({ files: [idFile], text: paymentAckMessage(name).trimEnd() })
        .then(() => setSent("shared"))
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;   // ลูกค้าปิดแผ่นแชร์เอง
          setSent("line");
          window.location.href = lineUrl;
        });
      return;
    }
    setSent("line");               // ปล่อยลิงก์ทำงานตามปกติ → LINE เปิดพร้อมข้อความ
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
        <span className="text-base font-semibold leading-snug text-slate-900">
          {AGREEMENT_TEXT}
        </span>
      </label>

      {/* รูปบัตรประชาชน (บังคับ) */}
      <div className="mt-4">
        <p className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">
          <IdCard size={18} aria-hidden className="text-blue-700" /> รูปบัตรประชาชนผู้ทำสัญญา <span className="font-normal text-red-700">(จำเป็น)</span>
        </p>
        <input ref={fileRef} id="pn-idcard" type="file" accept="image/*" onChange={onPickId} aria-describedby="pn-idcard-help"
               className="peer sr-only" />
        {idCard ? (
          <div className="mt-1.5 flex items-center gap-3 rounded-[14px] border-[1.5px] border-blue-600 bg-[#E8F0FF] p-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- blob: URL ของรูปในเครื่อง ใช้ next/image ไม่ได้ */}
            <img src={idCard.url} alt="ตัวอย่างรูปบัตรประชาชนที่เลือก" className="h-16 w-24 shrink-0 rounded-lg bg-white object-cover" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 whitespace-nowrap text-[15px] font-semibold text-blue-900"><CircleCheck size={16} aria-hidden /> แนบรูปบัตรแล้ว</p>
              <label htmlFor="pn-idcard" className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-blue-700 underline">เปลี่ยนรูป</label>
            </div>
            <button type="button" onClick={() => { setIdCard(null); setSent(null); }} aria-label="ลบรูปบัตรประชาชน"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-white">
              <X size={20} aria-hidden />
            </button>
          </div>
        ) : (
          <label htmlFor="pn-idcard"
                 className={`mt-1.5 flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] border-[1.5px] border-dashed px-3 py-3 text-center transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-blue-200 ${
                   needId ? "border-red-700 bg-red-50" : "border-blue-300 bg-blue-50 hover:bg-[#E8F0FF]"
                 }`}>
            <ImagePlus size={26} aria-hidden className="text-blue-700" />
            <span className="font-display text-base font-semibold text-blue-900">แตะเพื่อถ่ายรูป หรือเลือกรูปบัตร</span>
            <span className="text-[13px] text-slate-600">เห็นชื่อ เลขบัตร และรูปหน้าชัดเจน</span>
          </label>
        )}
        <p id="pn-idcard-help" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-slate-600">
          <Lock size={14} aria-hidden className="mt-0.5 shrink-0" /> รูปไม่ถูกอัปโหลดขึ้นเว็บไซต์ ส่งตรงเข้าแชท LINE ของร้านเท่านั้น
        </p>
      </div>

      <a href={ready ? lineUrl : "#pn-agree"} onClick={onConfirm} aria-disabled={!ready} aria-describedby="pn-confirm-hint"
         className={`mt-4 flex min-h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-xl px-4 font-display text-[17px] font-semibold text-white transition-[background-color,opacity,transform] ${
           ready ? "bg-blue-700 shadow-[0_8px_20px_rgba(29,78,216,.30)] hover:bg-blue-900 active:scale-[.98]" : "cursor-not-allowed bg-blue-700 opacity-45"
         }`}>
        <MessageCircle size={22} aria-hidden /> ยืนยันและส่งทาง LINE
      </a>
      <p id="pn-confirm-hint" className="mt-2.5 text-center text-[13px] text-slate-600">
        ติ๊กยอมรับและแนบรูปบัตรก่อน แล้วกดปุ่มเพื่อส่งเข้าแชท LINE ของร้าน (ถ้ามีให้เลือกแอป ให้เลือก LINE → แชท <span className="whitespace-nowrap">“ดีดีโมบาย”</span>)
      </p>

      <div role="status" aria-live="polite">
        {sent === "shared" && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-[14px] border border-green-200 bg-green-50 p-3.5 text-green-700">
            <CircleCheck size={22} aria-hidden className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <strong className="block font-display">ส่งรูปบัตรและข้อความยืนยันแล้ว</strong>
              <p className="text-[15px] text-green-800">
                ถ้าในแชทร้านไม่มีข้อความยืนยัน <a href={lineUrl} className="font-semibold text-blue-700 underline">แตะที่นี่เพื่อส่งข้อความอีกครั้ง</a>
              </p>
            </div>
          </div>
        )}
        {sent === "line" && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-[14px] border border-green-200 bg-green-50 p-3.5 text-green-700">
            <CircleCheck size={22} aria-hidden className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <strong className="block font-display">เปิดแชท LINE ของร้านแล้ว เหลืออีก 2 ขั้น</strong>
              <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[15px] text-green-800">
                <li>กด “ส่ง” ข้อความยืนยันที่รออยู่ในช่องพิมพ์</li>
                <li>แนบรูปบัตรประชาชน: แตะปุ่ม <b>+</b> หรือไอคอนรูปภาพในแชท แล้วเลือกรูปบัตร</li>
              </ol>
              <p className="mt-1 text-[15px] text-green-800">
                ถ้า LINE ไม่เปิด <a href={lineUrl} className="font-semibold text-blue-700 underline">แตะที่นี่อีกครั้ง</a>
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
