"use client";

import Image from "next/image";
import { ArrowUpRight, ClipboardList, Copy, Facebook, Globe, Instagram, MessageCircle, Phone, Share2, Star } from "lucide-react";
import toast from "react-hot-toast";
import { copyText } from "@/lib/clipboard";
import { LINE_ID } from "@/lib/contact";
import { type StoreLink, storeDestination, storeLinkUrl } from "@/lib/storeLinks";
import TikTokIcon from "./TikTokIcon";
import styles from "./StoreLinks.module.css";

const icons = {
  line: MessageCircle, plan: ClipboardList, reviews: Star, facebook: Facebook,
  tiktok: TikTokIcon, instagram: Instagram, phone: Phone, web: Globe,
};

async function copyLineId() {
  if (await copyText(LINE_ID)) toast.success("คัดลอก LINE ID แล้ว");
  else window.prompt("คัดลอก LINE ID แล้วค้นหาใน LINE", LINE_ID);
}

async function share() {
  const url = storeLinkUrl(window.location.origin);
  if (navigator.share) {
    try {
      await navigator.share({ title: "DD Mobile", url });
      return;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
  }
  if (await copyText(url)) toast.success("คัดลอกลิงก์ร้านแล้ว");
  else window.prompt("คัดลอกลิงก์ร้าน", url);
}

export default function StoreLinks({ links }: { links: readonly StoreLink[] }) {
  const social = links.filter(({ id }, index) =>
    ["facebook", "instagram", "tiktok", "line"].includes(id) && links.findIndex(link => link.id === id) === index);
  return (
    <div className={styles.page}>
      <div className="relative mx-auto max-w-[480px] px-4 pt-8 pb-10 text-center">
        <button onClick={share} aria-label="แชร์หน้ารวมลิงก์" className="absolute right-4 top-6 grid size-11 place-items-center rounded-full bg-white/90 shadow-sm hover:bg-white">
          <Share2 size={19} />
        </button>
        <Image src="/images/logo.png" width={88} height={88} priority alt="" className="mx-auto rounded-full ring-4 ring-white shadow-lg" />
        <h1 className="mt-4 text-[32px] font-extrabold tracking-tight">DD Mobile</h1>
        <p className="mt-1 text-[15px] text-stone-700">ผ่อนง่ายนะ มาดีดีโมบาย</p>
        {social.length > 0 && <nav aria-label="โซเชียลของร้าน" className="my-4 flex justify-center gap-3">
          {social.map(({ id, name, href }) => {
            if (id !== "facebook" && id !== "instagram" && id !== "tiktok" && id !== "line") return null;
            const Icon = icons[id];
            return <a key={id} href={storeDestination({ id, href })} aria-label={name} className="grid size-11 place-items-center rounded-full bg-white shadow-sm motion-safe:hover:-translate-y-1"><Icon className="size-[22px]" /></a>;
          })}
        </nav>}
        <ul className="mt-4 grid gap-3">
          {links.map(({ id, name, href }, index) => {
            const destination = storeDestination({ id, href });
            const directChat = destination !== href;
            const Icon = id === "shop" ? null : icons[id];
            return (
              <li key={index} className={styles.item} style={{ animationDelay: index * 45 + "ms" }}>
                {directChat ? (
                  <div className="rounded-[20px] bg-white shadow-sm">
                    <a href={destination} className={styles.chat}>
                      <MessageCircle className="size-6 shrink-0" />
                      <span className="min-w-0 px-2 wrap-anywhere">{name}</span>
                      <ArrowUpRight className="size-5 shrink-0" />
                    </a>
                    <div className="flex flex-wrap items-center justify-center gap-x-4 px-2 py-1 text-sm">
                      <a href={href} className="inline-flex min-h-11 items-center font-semibold text-green-800 underline underline-offset-4">เพิ่มเพื่อน</a>
                      <button onClick={copyLineId} className="inline-flex min-h-11 items-center gap-1.5 font-medium">
                        <Copy size={15} /> คัดลอก {LINE_ID}
                      </button>
                    </div>
                  </div>
                ) : Icon ? (
                  <a href={href} className={styles.card}>
                    <Icon className="size-6" />
                    <span className="min-w-0 px-2 wrap-anywhere">{name}</span>
                    <ArrowUpRight size={18} className="text-stone-400" />
                  </a>
                ) : (
                  <a href={href} className={styles.feature}>
                    <span className="relative z-10 max-w-[62%] wrap-anywhere">
                      <span className="block text-xs font-bold tracking-widest text-yellow">DD MOBILE</span>
                      <span className="mt-1 block text-2xl font-bold">{name}</span>
                      <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-yellow px-4 py-2 text-sm font-bold text-black">เข้าร้าน <ArrowUpRight size={16} /></span>
                    </span>
                    <Image src="/images/iphone-17-promax-orange-back.webp" width={200} height={260} priority alt="" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        <a href="/privacy" className="mt-7 inline-block text-sm text-stone-600 underline underline-offset-4">นโยบายความเป็นส่วนตัว</a>
      </div>
    </div>
  );
}
