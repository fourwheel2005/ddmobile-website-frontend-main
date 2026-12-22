"use client";
import { useState } from "react";
import ImageViewer, { type ViewerImage } from "@/components/store/ImageViewer";

export function useReviewViewer(album: ViewerImage[] = []) {
  const [view, setView] = useState<{ images: ViewerImage[]; start: number } | null>(null);
  const open = (url: string, caption?: string | null, group = album) => {
    const start = group.findIndex(item => item.url === url);
    setView(start < 0 ? { images: [{ url, caption }], start: 0 } : { images: group, start });
  };
  const lightbox = view && <ImageViewer {...view} close={() => setView(null)} />;
  return { open, lightbox };
}
