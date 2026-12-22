import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, ChevronRight } from "lucide-react";
import StoreReviews from "@/components/reviews/StoreReviews";
import SocialReviewsWall from "@/components/reviews/SocialReviewsWall";
import styles from "@/components/reviews/Reviews.module.css";

export const metadata: Metadata = {
  title: "รีวิวจากลูกค้าจริง | DD Mobile",
  description: "ภาพรีวิวจากแชทลูกค้า DD Mobile รีวิวบนเพจ Facebook และคะแนนจากผู้ซื้อจริง",
};

export default function ReviewsPage() {
  return (
    <div className={styles.page}>
      <nav className={styles.crumb} aria-label="เส้นทางหน้า">
        <Link href="/">หน้าหลัก</Link><ChevronRight size={14} /> รีวิวลูกค้า
      </nav>
      <div className={styles.content}>
        <header className={styles.heading}>
          <div>
            <h1>รีวิวลูกค้า DD Mobile</h1>
            <p>ดูภาพจากแชทลูกค้า รีวิวจากเพจ Facebook และคะแนนจากผู้ซื้อจริง</p>
          </div>
          <a href="#verified">อ่านรีวิวผู้ซื้อจริง <ArrowUpRight size={18} /></a>
        </header>
        <nav aria-label="ไปยังส่วนรีวิว" className={styles.links}>
          <a href="#photos">ภาพจากลูกค้า</a>
          <a href="#facebook">Facebook</a>
          <a href="#verified">รีวิวผู้ซื้อ</a>
        </nav>
        <SocialReviewsWall />
        <section id="verified" aria-labelledby="verified-title">
          <h2 id="verified-title"><BadgeCheck size={25} className="text-success-text" aria-hidden /> คะแนนจากผู้ซื้อจริง</h2>
          <p className={styles.description}>คะแนนเฉลี่ยคิดจากผู้ซื้อที่ยืนยันการซื้อแล้วเท่านั้น</p>
          <StoreReviews />
        </section>
        <div className={styles.bottom}>
          <Link href="/products">ดูสินค้าทั้งหมด <ArrowRight size={18} /></Link>
          <Link href="/contact">ติดต่อเรา <ArrowRight size={18} /></Link>
        </div>
      </div>
    </div>
  );
}
