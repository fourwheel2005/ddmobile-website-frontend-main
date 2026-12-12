"use client";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import { PAYMENT_ACCOUNT, accountDigits } from "@/lib/paymentNotice";

/** คัดลอกเลขบัญชีแบบตัวเลขล้วน (วางในแอปธนาคารได้ทันที) */
export default function CopyAccountButton() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(t);
  }, [done]);

  const onCopy = async () => {
    if (await copyText(accountDigits())) {
      setDone(true);
      toast.success("คัดลอกเลขบัญชีแล้ว");
    } else {
      toast.error("คัดลอกไม่ได้ กดค้างที่เลขบัญชีแทน");
    }
  };

  return (
    <button type="button" onClick={onCopy} aria-label={`คัดลอกเลขบัญชี ${PAYMENT_ACCOUNT.number}`}
            className={`ml-auto inline-flex min-h-11 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 font-display text-base font-semibold transition-colors active:scale-[.98] ${
              done ? "border-green-200 bg-green-50 text-green-700" : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}>
      {done ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
      <span aria-live="polite">{done ? "คัดลอกแล้ว" : "คัดลอก"}</span>
    </button>
  );
}
