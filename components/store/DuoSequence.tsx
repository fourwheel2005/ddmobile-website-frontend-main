"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { DUO_FRAMES, frameSrc, VIEW_FRAME } from "@/components/HeroPhone";
import styles from "./FeaturedPhones.module.css";

// The same 90 rendered views as the B prototype. Keep only a short window
// decoded on the homepage. The full, draggable viewer loads on demand.
const LOOKAHEAD = 6;
const FRAME_MS = 34;

export default function DuoSequence({ running, loop }: { running: boolean; loop: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef(0);
  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!running || !surface || !ctx) return;

    const queue = new Map<number, HTMLImageElement>();
    let animation = 0;
    let nextTime = 0;
    const draw = (now: number) => {
      if (now < nextTime) {
        animation = requestAnimationFrame(draw);
        return;
      }
      const index = cursor.current;
      for (let i = index; i < Math.min(index + LOOKAHEAD, DUO_FRAMES); i++) {
        if (queue.has(i)) continue;
        const image = new window.Image();
        image.src = frameSrc(i, 640);
        queue.set(i, image);
      }
      const image = queue.get(index)!;
      if (image.complete) {
        if (image.naturalWidth) {
          ctx.clearRect(0, 0, surface.width, surface.height);
          ctx.drawImage(image, 0, 0, surface.width, surface.height);
          surface.dataset.frame = String(index);
        }
        queue.delete(index);
        cursor.current++;
        nextTime = Math.max(now, nextTime + FRAME_MS);
        if (cursor.current === DUO_FRAMES) {
          // Reveal the open poster, including when a frame failed to download.
          delete surface.dataset.frame;
          cursor.current = 0;
          if (!loop) return;
          nextTime = now + 3300;
        }
      }
      animation = requestAnimationFrame(draw);
    };
    animation = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animation);
  }, [running, loop]);

  return (
    <span className={styles.duo}>
      <Image unoptimized src={frameSrc(VIEW_FRAME.open, 640)} width={640} height={542}
        alt="iPhone Duo จอพับ สี Star White" draggable={false} />
      <canvas ref={canvas} width={640} height={542} aria-hidden="true" />
    </span>
  );
}
