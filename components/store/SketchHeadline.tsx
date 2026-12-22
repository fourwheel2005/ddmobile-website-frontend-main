"use client";

import { useEffect, useRef } from "react";
import styles from "./SketchHeadline.module.css";

// A path is one pen movement. Separate pen lifts keep loops, dots, vowels and
// tone marks in writing order, independent of platform font shaping.
type Stroke = [path: string, milliseconds: number, width?: number];
type Letter = [x: number, y: number, ...strokes: Stroke[]];
const first: Letter[] = [
  // iPhone
  [4, 0, ["M6 4 Q1 26 3 38 Q4 48 16 39", 71, 9], ["M10 -12 l1 -3", 26, 10]],
  [30, 0, ["M8 -14 Q1 19 2 46", 82, 10],
    ["M-4 -10 C13 -29 51 -33 48 -9 C47 8 26 17 6 18", 138, 8]],
  [89, 0, ["M-6 15 C9 4 23 -23 15 -24 C6 -25 3 1 0 42 Q12 2 29 3 C46 3 17 62 46 35", 202, 8.6]],
  [140, 0, ["M22 2 C0 -1 -10 45 10 44 C33 43 43 -1 23 3 C10 6 24 25 45 9", 172, 8]],
  [188, 0, ["M4 4 L0 42 C7 21 21 0 31 3 C44 9 18 60 47 36", 142, 8.6]],
  [239, 0, ["M0 27 C23 24 43 3 24 2 C5 0 -12 46 13 44 Q28 44 43 28", 158, 8]],
  // ที่
  [317, 0, ["M11 10 C9 20 -5 16 0 6 Q3 -1 11 3 Q16 6 11 43 C18 18 28 -1 39 2 Q49 4 43 43", 153]],
  [317, 0, ["M41 -10 Q26 -13 6 -10 Q14 -29 41 -13 L42 -25", 78, 6.2], ["M44 -44 L43 -36", 42, 7]],
  // ใช่
  [378, 0, ["M-3 -25 C-10 -10 11 -9 7 -20 Q6 -25 -3 -25 C-3 -37 20 -40 18 -19 L12 32 C10 51 31 44 26 35 Q23 30 15 35", 154]],
  [420, 0, ["M0 11 C2 23 16 15 10 9 Q5 5 0 11 C2 -4 25 -4 21 12 C19 21 11 19 13 42 L33 42 Q43 42 43 33 L43 18 Q43 11 35 9 Q44 9 48 -5", 197],
    ["M40 -25 L39 -15", 42, 7]],
];
const second: Letter[] = [
  // ผ่อน
  [0, 0, ["M2 9 C3 -2 16 -2 15 8 C14 17 0 17 1 9 L0 44 Q12 27 19 21 L36 43 Q37 21 40 -2", 162],
    ["M33 -24 L32 -13", 40, 7]],
  [54, 1, ["M-1 9 C9 -6 39 -3 39 15 L37 36 Q36 43 29 43 L4 43 L5 23 C5 14 19 11 19 21 C19 30 7 30 5 25", 150]],
  [108, 0, ["M10 10 C8 19 -5 14 0 5 C4 -2 15 0 14 11 L12 43 Q18 31 38 26 Q43 24 42 0 L40 31 C56 39 43 51 36 42 Q32 37 40 31", 178]],
  // ใน
  [169, 0, ["M-4 -24 C-11 -10 10 -9 6 -20 Q5 -25 -4 -24 C-3 -37 21 -40 18 -17 L12 33 C10 51 31 43 25 35 Q22 30 15 35", 136]],
  [205, -1, ["M11 10 C9 18 -5 15 0 6 C3 0 15 -2 14 11 L12 44 Q19 32 37 27 Q42 25 43 0 L40 32 C56 40 41 51 36 42 Q32 37 40 32", 162]],
  // งบ
  [266, 0, ["M24 10 C22 18 9 15 13 5 C16 -2 28 -1 28 10 L27 43 Q15 23 -4 15", 110]],
  [309, 0, ["M11 10 C8 20 -5 14 -1 6 C3 -2 15 -1 14 10 L12 42 L32 42 Q42 42 42 32 L44 0", 132]],
  // คุณ
  [368, 0, ["M18 22 C31 29 31 10 21 14 Q12 16 9 43 C10 29 -2 20 6 8 C17 -8 49 -2 44 18 L42 42", 152],
    ["M38 58 C35 66 24 62 28 56 C32 51 42 54 41 61 L41 68", 67, 6.6]],
  [427, 0, ["M9 26 C23 23 20 46 7 43 Q1 41 2 30 L3 21 Q3 15 11 13 L-3 9 C8 -6 38 -3 36 14 L34 43 Q41 32 58 27 Q64 26 64 0 L62 32 C76 41 65 49 58 43 Q52 37 62 32", 221]],
];
const underline: Letter[] = [
  [262, 0, ["M-3 82 Q76 70 213 88 Q143 83 54 95", 240, 5.7]],
];
const rays: Letter[] = [[477, -4, ["M0 0 l9 -21", 47, 5], ["M13 6 l17 -13", 44, 5], ["M21 20 l14 -2", 36, 4]]];

function line(letters: Letter[], start: number) {
  let time = start;
  const paths = letters.flatMap(([x, y, ...strokes]) => strokes.map(([d, duration, width = 8.1]) => {
    const delay = time;
    time += duration + 12;
    return <path key={delay} transform={`translate(${x} ${y})`} d={d} pathLength={1} strokeWidth={width}
      style={{ animationDelay: `${delay}ms`, animationDuration: `${duration}ms` }} />;
  }));
  return { paths, end: time };
}
const topLine = line(first, 50);
const accents = line(rays, topLine.end);
const bottomLine = line(second, accents.end);
const flourish = line(underline, bottomLine.end + 60);
const key = "dd-sketch-headline-v1";

export default function SketchHeadline({ ready }: { ready: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = title.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { el.dataset.ink = "done"; };
    if (el.dataset.ink === "done") return;
    if (motion.matches) return stop();
    if (!el.dataset.ink) {
      try { if (sessionStorage.getItem(key)) return stop(); } catch { /* Storage may be disabled. */ }
      el.dataset.ink = "waiting";
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (el.dataset.ink === "done") return;
      if (ready && entry.isIntersecting) {
        if (el.dataset.ink === "waiting") {
          try { sessionStorage.setItem(key, "1"); } catch { /* Play in memory only. */ }
        }
        el.dataset.ink = "writing";
      } else if (el.dataset.ink === "writing") {
        el.dataset.ink = "paused";
      }
    });
    observer.observe(el);
    motion.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", stop);
    };
  }, [ready]);

  return (
    <h1 id="store-title" ref={title} className={styles.title}>
      <span className="sr-only">iPhone ที่ใช่ ผ่อนในงบคุณ</span>
      <svg viewBox="0 0 530 253" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <g transform="translate(13 54) skewX(-7)">{topLine.paths}</g>
        <g transform="translate(13 54) skewX(-7)" stroke="white">{accents.paths}</g>
        <g transform="translate(13 148) skewX(-7)">{bottomLine.paths}</g>
        <g transform="translate(13 148) skewX(-7)" stroke="white" onAnimationEnd={() => {
          if (title.current) title.current.dataset.ink = "done";
        }}>{flourish.paths}</g>
      </svg>
    </h1>
  );
}
