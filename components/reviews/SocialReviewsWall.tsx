"use client";
import { useEffect } from "react";
import { ExternalLink, Facebook, Loader2 } from "lucide-react";
import SocialReviewCard, { useSocialReviews } from "./SocialReviewCard";
import { ReviewPhotoGallery, useReviewPhotos } from "./ReviewPhotos";
import { useReviewViewer } from "./useReviewViewer";
import ReviewRail from "./ReviewRail";
import { sectionSourceUrl } from "@/lib/socialReviews";
import styles from "./Reviews.module.css";

export default function SocialReviewsWall() {
  const { data, state, retry } = useSocialReviews();
  const photos = useReviewPhotos();
  const { open, lightbox } = useReviewViewer(photos);
  const reviews = data?.reviews ?? [];

  // Re-align direct links while the content above them is loading, but never fight manual scrolling.
  useEffect(() => {
    const align = () => {
      const id = window.location.hash.slice(1);
      if (["photos", "facebook", "verified"].includes(id)) {
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      }
    };
    const observer = new ResizeObserver(align);
    const stop = () => observer.disconnect();
    for (const id of ["photos", "facebook"]) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("keydown", stop);
    };
  }, []);

  const source = (
    <a href={sectionSourceUrl(reviews)} target="_blank" rel="noopener noreferrer">
      ดูต้นฉบับบน Facebook <ExternalLink size={14} aria-hidden />
    </a>
  );
  const title = <h2 id="facebook-reviews-title"><Facebook size={23} color="#1877f2" aria-hidden /> รีวิวจากเพจ Facebook</h2>;

  return (
    <>
      <ReviewPhotoGallery photos={photos} onOpen={open} />
      <section id="facebook" aria-labelledby="facebook-reviews-title">
        {data && data.count > 0 && reviews.length > 0 ? (
          <ReviewRail title={title}
            description={<>{data.count.toLocaleString("th-TH")} รีวิวบนโซเชียล · ย่อชื่อเพื่อความเป็นส่วนตัว {source}</>}>
            {reviews.map(review => (
              <li key={review.id}>
                <SocialReviewCard review={review} onImage={url => open(url, null, review.images)} />
              </li>
            ))}
          </ReviewRail>
        ) : (
          <>
            {title}
            <div className={styles.empty} role="status">
              {state === "loading" ? <><Loader2 size={18} className="animate-spin" /> กำลังโหลดรีวิวจาก Facebook…</> :
                <>
                  {state === "error" ? <>
                    โหลดรีวิวจากเพจไม่สำเร็จ
                    <button type="button" className="min-h-11 font-bold underline" onClick={retry}>ลองอีกครั้ง</button>
                  </> : "ยังไม่มีรีวิวจากเพจที่เปิดแสดง"}
                </>}
              {source}
            </div>
          </>
        )}
      </section>
      {lightbox}
    </>
  );
}
