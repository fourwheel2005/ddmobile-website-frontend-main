"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Facebook, Phone, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { META_URL, stages, type LeadPage } from "@/lib/metaLeads";

const endpoint = "/admin/meta-leads";
const time = new Intl.DateTimeFormat("th-TH", {
  day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok",
});

export default function MetaLeadsAdmin() {
  const [page, setPage] = useState<LeadPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cursors, setCursors] = useState<number[]>([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    api.get<LeadPage>(endpoint, { params: { before: cursors.at(-1) }, signal: abort.signal, timeout: 12000 })
      .then(({ data }) => {
        if (!Array.isArray(data?.items)) throw new Error();
        if (!abort.signal.aborted) setPage(data);
      })
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [cursors, version]);

  function load(next: number[]) {
    setFailed(false);
    setPage(null);
    setCursors(next);
    setVersion(v => v + 1);
  }

  async function mark(id: number) {
    setBusy(true);
    try {
      const result = await api.put(endpoint + "/" + id + "/contacted", undefined, { timeout: 12000 });
      if (result.status !== 204) throw new Error();
      load(cursors);
    } catch {
      toast.error("ยังบันทึกสถานะไม่ได้ กรุณาลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="rounded-3xl border border-yellow/40 bg-gradient-to-br from-yellow-muted to-white p-5 sm:p-7">
        <h2 className="flex items-center gap-2 text-xl"><Facebook className="text-blue-600" /> ลิงก์โฆษณา Meta</h2>
        <p className="mt-2 text-sm text-text-body">เลือกปลายทางเป็นเว็บไซต์ใน Ads Manager แล้ววางลิงก์นี้ ลูกค้าส่งข้อมูลเครื่องแล้วคัดกรองต่อใน LINE ไอโฟนแลกเงิน</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <input aria-label="URL สำหรับโฆษณา" readOnly value={META_URL} onFocus={e => e.target.select()} className="min-w-0 basis-full rounded-xl border border-stone-200 bg-white p-3 text-sm sm:flex-1" />
          <button className="inline-flex items-center gap-2 rounded-xl bg-yellow px-4 py-3 font-bold hover:bg-yellow-hover" onClick={async () => {
            if (await copyText(META_URL)) toast.success("คัดลอกลิงก์แล้ว");
            else window.prompt("คัดลอกลิงก์นี้", META_URL);
          }}><Copy size={17} /> คัดลอกลิงก์</button>
          <a href="/meta" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-3 font-semibold shadow-sm"><ExternalLink size={17} /> ดูหน้าจริง</a>
        </div>
      </section>
      <section className="rounded-3xl border border-border-default bg-white p-5 sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl">คำขอจากเว็บไซต์</h2>
          <button disabled={busy} className="inline-flex items-center gap-2 py-3 text-sm" onClick={() => load([])}><RefreshCw size={16} /> โหลดล่าสุด</button>
        </div>
        <p className="mb-4 text-sm text-text-muted">เรียงจากล่าสุด · เบอร์ที่ลูกค้ากรอกยังไม่ผ่านการยืนยัน</p>
        {failed ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">โหลดรายชื่อไม่ได้ กรุณาลองโหลดล่าสุดอีกครั้ง</p>
          : !page ? <p role="status">กำลังโหลด…</p>
          : !page.items.length ? <p className="py-8 text-center text-text-muted">ยังไม่มีคำขอจากเว็บไซต์</p>
          : <ul className="divide-y divide-stone-100">
            {page.items.map(item => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-bold wrap-anywhere">{item.name}</p>
                  {item.reference && <p className="text-sm">DD-{item.reference} · iPhone {item.model} {item.capacity}</p>}
                  <p className="text-xs text-text-muted">{time.format(new Date(item.createdAt))}</p>
                </div>
                <span className="rounded-full bg-yellow-muted px-3 py-1 text-xs font-semibold">
                  {item.screeningStatus ? stages[item.screeningStatus] ?? "รออัปเดต" : "ขอให้โทรกลับ"}
                </span>
                <a href={"tel:" + item.phone} className="inline-flex items-center gap-2 py-2 font-semibold tabular-nums text-blue-700"><Phone size={16} /> {item.phone}</a>
                {item.contactedAt
                  ? <span className="inline-flex w-40 items-center justify-center gap-1 rounded-xl bg-green-50 py-3 text-sm text-green-800"><Check size={16} /> ติดต่อแล้ว</span>
                  : <button disabled={busy} className="w-40 rounded-xl border border-stone-200 py-3 text-sm font-semibold hover:bg-yellow-muted" onClick={() => mark(item.id)}>บันทึกว่าติดต่อแล้ว</button>}
              </li>
            ))}
          </ul>}
        <div className="mt-3 flex justify-between text-sm font-semibold">
          {cursors.length > 0 && <button disabled={busy} onClick={() => load(cursors.slice(0, -1))}>← ก่อนหน้า</button>}
          {page?.more && page.items.length > 0 && <button disabled={busy} className="ml-auto" onClick={() => load([...cursors, page.items[page.items.length - 1].id])}>ถัดไป →</button>}
        </div>
      </section>
    </div>
  );
}
