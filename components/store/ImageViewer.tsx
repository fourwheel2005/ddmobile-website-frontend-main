"use client";
/* eslint-disable @next/next/no-img-element -- Full size store uploads and local album images */
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import styles from "./ImageViewer.module.css";

export type ViewerImage = { url: string; caption?: string | null; subtitle?: string | null };

export default function ImageViewer({ images, start, close, label = "รูปรีวิวขยาย" }: {
  images: ViewerImage[]; start: number; close: () => void; label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(start);
  const [failed, setFailed] = useState(false);
  const photo = images[index];
  const move = (delta: number) => {
    if (images.length < 2) return;
    setFailed(false);
    setIndex(i => (i + delta + images.length) % images.length);
  };

  useLayoutEffect(() => {
    const el = dialog.current!;
    const opener = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    el.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      el.close();
      document.body.style.overflow = previous;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className={styles.viewer} aria-label={label}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => {
        // Some WebKit configurations skip buttons in the default tab order.
        if (event.key === "Tab") {
          event.preventDefault();
          const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
          const current = buttons.findIndex(button => button === document.activeElement);
          buttons[(current + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <header>
        <span aria-live="polite">{index + 1} / {images.length}</span>
        <button type="button" aria-label={label === "รูปรีวิวขยาย" ? "ปิดรูป" : "ปิด"} onClick={close}><X /></button>
      </header>
      <figure
        onTouchStart={e => {
          const point = e.touches[0];
          touch.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={e => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > Math.max(50, Math.abs(dy))) move(dx < 0 ? 1 : -1);
        }}>
        {failed ? <p role="alert">โหลดรูปไม่สำเร็จ</p> :
          <img key={photo.url} src={photo.url} alt={photo.caption || label} onError={() => setFailed(true)} />}
        {(photo.caption || photo.subtitle) && (
          <figcaption>{photo.caption}{photo.subtitle && <p>{photo.subtitle}</p>}</figcaption>
        )}
      </figure>
      {images.length > 1 && <div>
        <button type="button" aria-label="รูปก่อนหน้า" onClick={() => move(-1)}><ChevronLeft /></button>
        <button type="button" aria-label="รูปถัดไป" onClick={() => move(1)}><ChevronRight /></button>
      </div>}
    </dialog>
  );
}
