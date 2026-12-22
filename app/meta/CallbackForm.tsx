"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { CircleCheck, Loader2, PhoneCall, UserRound, Phone } from "lucide-react";
import { contactDetails } from "@/lib/metaLeads";
import { newSubmissionKey } from "@/lib/serviceRequest";
import { TEL, TEL_HREF } from "@/lib/contact";

const endpoint = (process.env.NEXT_PUBLIC_API_URL || "https://ddmobilewebsite.fourwheel.in.th/api/v1").replace(/\/+$/, "") + "/meta-leads";

export default function CallbackForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lock = useRef(false);
  const key = useRef("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const fields = new FormData(event.currentTarget);
    const contact = contactDetails(String(fields.get("name") ?? ""), String(fields.get("phone") ?? ""));
    if (contact.error) return setError(contact.error);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      key.current ||= newSubmissionKey();
      const response = await fetch(endpoint, {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contact, submissionKey: key.current }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 204) setDone(true);
      else if (response.status === 429) setError("ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่");
      else setError("ยังส่งคำขอไม่ได้ กรุณาลองใหม่หรือโทรหาร้าน");
    } catch {
      setError("ยังยืนยันการส่งไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (done) return (
    <div className="p-8 text-center" role="status">
      <CircleCheck className="mx-auto mb-4 text-green-700" size={48} />
      <h2 className="text-xl">รับคำขอแล้ว</h2>
      <p className="my-3">ทีม DD Mobile จะโทรกลับตามเบอร์ที่คุณให้ไว้</p>
      <Link prefetch={false} href="/" className="inline-block p-3 font-semibold underline">กลับหน้าแรก</Link>
    </div>
  );
  return (
    <form method="post" onSubmit={submit} onChange={() => { key.current = ""; setError(""); }} className="space-y-4 p-5 sm:p-7">
      <div>
        <h2 className="text-xl">ให้ทีมงานโทรกลับ</h2>
        <p className="mt-1 text-sm text-stone-600">สอบถามราคาประเมินและเงื่อนไขได้โดยไม่ต้องสมัครสมาชิก</p>
      </div>
      <fieldset disabled={busy} className="grid gap-3">
        <label className="text-sm font-semibold">ชื่อที่ใช้ติดต่อ
          <span className="relative mt-1.5 block">
            <UserRound size={18} className="absolute left-4 top-4 text-stone-500" />
            <input className="h-12 w-full rounded-xl border border-stone-300 pl-11 pr-3 text-base font-normal focus:outline-2 focus:outline-amber-500" required name="name" autoComplete="name" maxLength={100} placeholder="ชื่อของคุณ" />
          </span>
        </label>
        <label className="text-sm font-semibold">เบอร์มือถือ
          <span className="relative mt-1.5 block">
            <Phone size={18} className="absolute left-4 top-4 text-stone-500" />
            <input className="h-12 w-full rounded-xl border border-stone-300 pl-11 pr-3 text-base font-normal focus:outline-2 focus:outline-amber-500" required name="phone" autoComplete="tel" type="tel" maxLength={20} placeholder="08X XXX XXXX" />
          </span>
        </label>
      </fieldset>
      <p className="text-xs leading-relaxed text-stone-600">DD Mobile จะเก็บชื่อและเบอร์เพื่อโทรกลับเกี่ยวกับบริการนี้ การส่งคำขอยังไม่ใช่การอนุมัติหรือทำสัญญา <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold underline">นโยบายความเป็นส่วนตัว</a></p>
      {error && <p role="alert" className="text-sm text-red-700">{error} <a href={TEL_HREF} className="underline">{TEL}</a></p>}
      <button type="submit" disabled={busy} className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-yellow font-bold text-black transition hover:bg-yellow-hover motion-safe:active:scale-[.98]">
        {busy ? <Loader2 size={19} className="motion-safe:animate-spin" /> : <PhoneCall size={19} />}
        {busy ? "กำลังส่ง…" : "ขอให้โทรกลับ"}
      </button>
    </form>
  );
}
