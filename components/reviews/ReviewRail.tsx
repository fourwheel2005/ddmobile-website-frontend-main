"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Grid2X2, Rows3 } from "lucide-react";
import styles from "./Reviews.module.css";

/** Keep every review reachable by Tab and touch, with a full gallery for browsing all at once. */
export default function ReviewRail({ title, description, photos = false, children }: {
  title: ReactNode; description: ReactNode; photos?: boolean; children: ReactNode[];
}) {
  const id = useId();
  const rail = useRef<HTMLUListElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ page: 1, pages: 1 });
  const length = children.length;

  useEffect(() => {
    const el = rail.current!;
    if (expanded) return;
    const read = () => {
      const { clientWidth, scrollWidth, scrollLeft } = el;
      if (!clientWidth) return;
      const stride = clientWidth + parseFloat(getComputedStyle(el).columnGap);
      const pages = Math.ceil((scrollWidth - clientWidth - 1) / stride) + 1;
      const atEnd = scrollLeft + clientWidth >= scrollWidth - 2;
      const page = atEnd ? pages : Math.max(1, Math.round(scrollLeft / stride) + 1);
      setPosition(previous => previous.page === page && previous.pages === pages ? previous : { page, pages });
    };
    const observer = new ResizeObserver(read);
    observer.observe(el);
    el.addEventListener("scroll", read);
    read();
    return () => { observer.disconnect(); el.removeEventListener("scroll", read); };
  }, [expanded, length]);

  const move = (delta: number) => {
    const el = rail.current!;
    const stride = el.clientWidth + parseFloat(getComputedStyle(el).columnGap);
    el.scrollTo({ left: (position.page - 1 + delta) * stride });
  };
  return (
    <>
      <div className={styles.head}>
        <div>{title}<div className={styles.description}>{description}</div></div>
        {(expanded || position.pages > 1) && (
          <div className={styles.controls}>
            <button type="button" aria-controls={id} aria-expanded={expanded}
              onClick={() => setExpanded(v => !v)}>
              {expanded ? <Rows3 size={16} /> : <Grid2X2 size={16} />}
              {expanded ? "ย่อรายการ" : photos ? "ดูภาพทั้งหมด" : "ดูทั้งหมด"}
            </button>
            {!expanded && <>
              <button type="button" aria-controls={id} aria-label="ชุดก่อนหน้า" disabled={position.page === 1}
                onClick={() => move(-1)}><ChevronLeft size={19} /></button>
              <span aria-live="polite">{position.page} / {position.pages}</span>
              <button type="button" aria-controls={id} aria-label="ชุดถัดไป" disabled={position.page === position.pages}
                onClick={() => move(1)}><ChevronRight size={19} /></button>
            </>}
          </div>
        )}
      </div>
      <ul id={id} ref={rail} className={photos ? styles.photos : styles.social} data-expanded={expanded}>
        {children}
      </ul>
    </>
  );
}
