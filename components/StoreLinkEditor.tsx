"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { getApiError } from "@/lib/errorMessage";
import { hasUnsavedWork, setUnsaved } from "@/lib/unsavedGuard";
import { linkIcons, publishedLinks, storeLinkUrl, validStoreLink, type StoreLink } from "@/lib/storeLinks";
import { confirmDialog } from "./ui/confirmDialog";

const endpoint = "/admin/store-links";
const discard = () => confirmDialog({
  title: "ทิ้งการแก้ไขลิงก์ที่ยังไม่บันทึก?", confirmText: "ทิ้งการแก้ไข", danger: true,
});
const action = "grid size-11 place-items-center rounded-xl hover:bg-yellow-muted disabled:opacity-30";

export default function StoreLinkEditor({ origin, copy }: { origin: string; copy: (value: string) => Promise<void> }) {
  const [saved, setSaved] = useState<readonly StoreLink[]>([]);
  const [draft, setDraft] = useState<readonly StoreLink[]>([]);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);

  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { signal: controller.signal, timeout: 10000 }).then(({ data }) => {
      const items = publishedLinks(data);
      setDraft(items);
      setSaved(items);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!dirty) return;
    setUnsaved(true, discard);
    function warn(event: BeforeUnloadEvent) {
      if (hasUnsavedWork()) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      setUnsaved(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  function edit(index: number, patch: Partial<StoreLink>) {
    setDraft(draft.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  function move(index: number, to: number) {
    const next = [...draft];
    next.splice(to, 0, ...next.splice(index, 1));
    setDraft(next);
  }

  async function save() {
    const items = draft.map(({ id, name, href }) => ({ id, name: name.trim(), href: href.trim() }));
    const invalid = items.findIndex(item => !item.name || !validStoreLink(item.href));
    if (invalid >= 0) {
      toast.error("ตรวจสอบชื่อและ URL รายการที่ " + (invalid + 1));
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put(endpoint, items, { timeout: 15000 });
      const result = publishedLinks(data);
      setDraft(result);
      setSaved(result);
      toast.success("เผยแพร่รายการลิงก์แล้ว");
    } catch (error) {
      toast.error(getApiError(error, "บันทึกไม่ได้ โปรดลองอีกครั้ง"));
    } finally {
      setSaving(false);
    }
  }

  if (failed) return <p role="alert">โหลดรายการลิงก์ไม่สำเร็จ <button className="underline" onClick={() => {
    setFailed(false);
    setAttempt(attempt + 1);
  }}>ลองใหม่</button></p>;
  if (!draft.length) return <p role="status">กำลังโหลดรายการลิงก์…</p>;

  return (
    <section className="rounded-3xl border border-border-default bg-white p-4 sm:p-6">
      <h3 className="text-lg">จัดการลิงก์ ({draft.length}/20)</h3>
      <p className="mt-1 text-sm text-text-muted">ใช้ https:// สำหรับเว็บภายนอก หรือ /products สำหรับหน้าในร้าน และ tel: ตามด้วยเบอร์โทร</p>
      <fieldset disabled={saving} className="mt-4 grid min-w-0 gap-3">
        {draft.map(({ id, name, href }, i) => {
          const valid = validStoreLink(href.trim());
          return (
            <div key={i} className="min-w-0 rounded-2xl border border-border-default p-3 focus-within:border-yellow">
              <div className="flex items-center justify-between">
                <strong className="text-sm">#{i + 1}</strong>
                <div className="flex">
                  <button className={action} aria-label="เลื่อนขึ้น" disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp size={18} /></button>
                  <button className={action} aria-label="เลื่อนลง" disabled={i === draft.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={18} /></button>
                  <button className={action} aria-label="คัดลอกลิงก์" disabled={!valid} onClick={() => copy(href.trim().startsWith("tel:") ? href.trim().slice(4) : storeLinkUrl(origin, href.trim()))}><Copy size={17} /></button>
                  {valid && <a className={action} href={href.trim()} aria-label="เปิดลิงก์" target="_blank" rel="noopener noreferrer"><ExternalLink size={17} /></a>}
                  <button className={action + " text-red-600"} aria-label="ลบรายการ" disabled={draft.length === 1} onClick={async () => {
                    if (await confirmDialog({ title: "ลบรายการนี้?", message: name, confirmText: "ลบ", danger: true })) {
                      setDraft(draft.filter((_, index) => i !== index));
                    }
                  }}><Trash2 size={17} /></button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
                <label className="text-sm">ชื่อปุ่ม<input className="input-dd" maxLength={60} value={name} onChange={e => edit(i, { name: e.target.value })} /></label>
                <label className="text-sm">ไอคอน<select className="input-dd" value={id} onChange={e => edit(i, { id: e.target.value as StoreLink["id"] })}>
                  {Object.entries(linkIcons).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                </select></label>
                <label className="text-sm sm:col-span-2">URL<input className="input-dd" inputMode="url" autoCapitalize="none" placeholder="https://" maxLength={420} value={href} onChange={e => edit(i, { href: e.target.value })} />
                  {href && !valid && <span className="text-red-600">ตรวจสอบรูปแบบ URL</span>}
                </label>
              </div>
            </div>
          );
        })}
        <button disabled={draft.length >= 20} className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 py-3 hover:bg-yellow-muted"
          onClick={() => setDraft([...draft, { id: "web", name: "", href: "" }])}><Plus size={18} /> เพิ่มลิงก์</button>
      </fieldset>
      <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 bg-white/95 py-3">
        <button disabled={!dirty || saving} onClick={async () => { if (await discard()) setDraft(saved); }}>ยกเลิก</button>
        <button disabled={!dirty || saving} onClick={save} className="flex items-center gap-2 rounded-xl bg-yellow px-4 py-3 font-bold hover:bg-yellow-hover">
          <Save size={18} />{saving ? "กำลังบันทึก…" : "บันทึกและเผยแพร่"}
        </button>
      </div>
    </section>
  );
}
