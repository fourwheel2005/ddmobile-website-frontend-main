"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { CircleCheck, Loader2, MessageCircle, Copy, UserRound, Phone } from "lucide-react";
import { leadEndpoint, capacities, contactDetails, exchangeMessage, exchangeModels } from "@/lib/metaLeads";
import { newSubmissionKey } from "@/lib/serviceRequest";
import { copyText } from "@/lib/clipboard";
import { EXCHANGE_LINE_ID, EXCHANGE_LINE_ADD_FRIEND_URL, TEL, TEL_HREF } from "@/lib/contact";

export default function CallbackForm({ exchange }: { exchange: boolean }) {
  const [callback, setCallback] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState("");
  const [reference, setReference] = useState("");
  const [copied, setCopied] = useState(false);
  const lock = useRef(false);
  const key = useRef("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const fields = new FormData(event.currentTarget);
    const contact = contactDetails(String(fields.get("name") ?? ""), String(fields.get("phone") ?? ""));
    if (contact.error) return setError(contact.error);
    const capacity = String(fields.get("capacity") ?? "");
    if (exchange && !capacities(model).includes(capacity)) return setError("กรุณาเลือกรุ่นและความจุ");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      key.current ||= newSubmissionKey();
      const details = { ...contact, submissionKey: key.current };
      const response = await fetch(exchange ? leadEndpoint + "/exchange" : leadEndpoint, {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exchange ? { contact: details, model, capacity } : details),
        signal: AbortSignal.timeout(15000),
      });
      if (!exchange && response.status === 204) setCallback(true);
      else if (exchange && response.status === 200) {
        const data = await response.json();
        exchangeMessage(data.reference);
        setReference(data.reference);
        window.scrollTo(0, 0);
      }
      else if (response.status === 429) setError("ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่");
      else setError("ยังส่งคำขอไม่ได้ กรุณาลองใหม่หรือโทรหาร้าน");
    } catch {
      setError("ยังยืนยันการส่งไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (callback) return (
    <div className="p-8 text-center" role="status">
      <CircleCheck className="mx-auto mb-4 text-green-700" size={48} />
      <h2 className="text-xl">รับคำขอแล้ว</h2>
      <p className="my-3">ทีม DD Mobile จะโทรกลับตามเบอร์ที่คุณให้ไว้</p>
      <Link href="/" className="underline">กลับหน้าแรก</Link>
    </div>
  );

  if (reference) {
    const message = exchangeMessage(reference);
    const url = "https://line.me/R/oaMessage/" + encodeURIComponent(EXCHANGE_LINE_ID) + "/?" + encodeURIComponent(message);
    return (
      <div className="p-6 text-center">
        <CircleCheck className="mx-auto mb-3 text-green-700" size={40} />
        <h2 role="status" className="text-xl">บันทึกคำขอ DD-{reference.slice(0, 8)} แล้ว</h2>
        <p className="my-3 text-sm">เปิด LINE ไอโฟนแลกเงิน {EXCHANGE_LINE_ID} แล้วกด <b>ส่ง</b> ข้อความที่เตรียมไว้ บอทจะถามจังหวัดต่อทันที</p>
        <a href={url} rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-green-700 p-4 font-bold text-white hover:bg-green-800">
          <MessageCircle size={20} /> คัดกรองต่อใน LINE
        </a>
        <div className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">
          เปิดแชทไม่ได้หรือข้อความไม่ขึ้น? <a href={EXCHANGE_LINE_ADD_FRIEND_URL} className="underline">เพิ่มเพื่อน</a> แล้ววางข้อความเอง
          <button className="mx-auto flex items-center gap-2 py-3 font-semibold" onClick={async () => {
            if (await copyText(message)) setCopied(true);
            else window.prompt("คัดลอกข้อความทั้งหมดไปส่งใน LINE", message);
          }}><Copy size={16} />{copied ? "คัดลอกแล้ว" : "คัดลอกข้อความ"}</button>
          <p className="text-xs text-stone-600">รหัสใช้ได้ 24 ชั่วโมง ใช้ได้กับบัญชีเดียว กรุณาอย่าส่งต่อ</p>
        </div>
        <Link prefetch={false} href="/" className="inline-block pt-5 text-sm underline">กลับหน้าแรก</Link>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={submit} onChange={() => { key.current = ""; setError(""); }} className="space-y-4 p-5 sm:p-7">
      <div>
        <h2 className="text-xl">{exchange ? "ส่งคำขอประเมินเบื้องต้น" : "ให้ทีมงานโทรกลับ"}</h2>
        <p className="mt-1 text-sm text-stone-600">{exchange ? "ขั้นที่ 1 จาก 2 · กรอกข้อมูล แล้วไปตอบคำถามต่อใน LINE" : "ฝากชื่อและเบอร์เพื่อสอบถามรายละเอียด"}</p>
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
        {exchange && <div className="grid grid-cols-[1.35fr_1fr] gap-2">
          <label className="min-w-0 text-sm font-semibold">รุ่น iPhone
            <select required name="model" className="input-dd mt-1.5" value={model} onChange={e => setModel(e.target.value)}>
              <option value="">เลือกรุ่น</option>
              {exchangeModels.map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-sm font-semibold">ความจุ
            <select required name="capacity" key={model} disabled={!model} className="input-dd mt-1.5" defaultValue="">
              <option value="">เลือก</option>
              {capacities(model).map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>}
      </fieldset>
      <p className="text-xs leading-relaxed text-stone-600">{exchange ? "ร้านจะเก็บชื่อ เบอร์ และข้อมูลเครื่องเพื่อติดต่อและประเมิน เมื่อกดส่งใน LINE บอทจะรับรุ่นและความจุไปคัดกรองต่อ การส่งคำขอยังไม่ใช่การอนุมัติ" : "ร้านจะเก็บชื่อและเบอร์เพื่อโทรกลับเกี่ยวกับบริการนี้"} <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold underline">นโยบายความเป็นส่วนตัว</a></p>
      {error && <p role="alert" className="text-sm text-red-700">{error} <a href={TEL_HREF} className="underline">{TEL}</a></p>}
      <button type="submit" disabled={busy} className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-yellow font-bold text-black transition hover:bg-yellow-hover motion-safe:active:scale-[.98]">
        {busy ? <Loader2 size={19} className="motion-safe:animate-spin" /> : <MessageCircle size={19} />}
        {busy ? "กำลังส่ง…" : exchange ? "ส่งคำขอและไปต่อที่ LINE" : "ขอให้โทรกลับ"}
      </button>
    </form>
  );
}
