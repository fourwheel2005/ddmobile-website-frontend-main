"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import styles from "./StorefrontNav.module.css";

// Native modal keeps Tab inside, makes the page inert and restores focus on close.
export default function StoreDialog({ titleId, onDismiss, children }: {
  titleId: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return (
    <dialog data-store-dialog ref={ref} aria-labelledby={titleId} className={styles.modal}
      onCancel={e => { e.preventDefault(); onDismiss(); }}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onDismiss();
      }}>
      {children}
    </dialog>
  );
}
