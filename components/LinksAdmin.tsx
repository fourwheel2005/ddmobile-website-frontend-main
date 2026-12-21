"use client";

import { useRef, useSyncExternalStore } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import StoreLinkEditor from "./StoreLinkEditor";
import { storeLinkUrl } from "@/lib/storeLinks";

const noopSubscribe = () => () => {};

export default function LinksAdmin() {
  const qr = useRef<HTMLCanvasElement>(null);
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  if (!origin) return null;
  const url = storeLinkUrl(origin);

  async function copy(value: string) {
    if (await copyText(value)) toast.success("คัดลอกแล้ว นำไปวางได้เลย");
    else window.prompt("เลือกและคัดลอกข้อความ", value);
  }

  function download() {
    if (!qr.current) return;
    const link = document.createElement("a");
    link.href = qr.current.toDataURL("image/png");
    link.download = "dd-mobile-links.png";
    link.click();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="flex flex-col items-center gap-6 rounded-3xl border border-yellow/40 bg-gradient-to-br from-yellow-muted to-white p-5 sm:flex-row sm:p-8">
        <div className="w-full min-w-0 flex-1">
          <h2 className="text-2xl">รวมลิงก์ร้าน</h2>
          <p className="mt-2 text-sm text-text-body">คัดลอกไปวางในโปรไฟล์โซเชียลหรือส่งให้ลูกค้าทางแชท</p>
          <input aria-label="ลิงก์รวมของร้าน" readOnly value={url} onFocus={e => e.target.select()} className="my-4 w-full rounded-xl border border-border-default bg-white p-3" />
          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-2 rounded-xl bg-yellow px-4 py-3 font-bold hover:bg-yellow-hover" onClick={() => copy(url)}><Copy size={18} /> คัดลอกลิงก์รวม</button>
            <a className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 font-semibold shadow-sm" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} /> ดูหน้าจริง</a>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-2 shadow-sm">
          <QRCodeCanvas ref={qr} value={url} size={768} marginSize={4} style={{ width: 164, height: 164 }} title="QR Code หน้ารวมลิงก์" />
          <button onClick={download} className="flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold"><Download size={16} /> บันทึก QR Code</button>
        </div>
      </section>
      <StoreLinkEditor origin={origin} copy={copy} />
    </div>
  );
}
