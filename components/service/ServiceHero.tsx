import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react";
import { SERVICES } from "@/lib/services";
import styles from "./Service.module.css";

export default function ServiceHero({ badge, title, highlight, desc, points, service, screeningUrl }: {
  badge: string;
  title: string;
  highlight: string;
  desc: string;
  points: { icon: LucideIcon; t: string; d: string }[];
  service: "SELL" | "BALLOON";
  screeningUrl?: string;
}) {
  const sell = service === "SELL";
  return (
    <>
      <nav className={styles.crumb} aria-label="เส้นทางหน้า">
        <Link href="/">หน้าหลัก</Link><ChevronRight size={14} />{title}
      </nav>
      <section className={styles.hero}>
        <div>
          <strong>{badge}</strong>
          <h1>{title} <span>{highlight}</span></h1>
          <p>{desc}</p>
          <div>
            {screeningUrl ? <>
              <a href={screeningUrl} target="_blank" rel="noopener noreferrer">เริ่มคัดกรองทาง LINE <ArrowUpRight size={18} /></a>
              <a href="#service-request">ดู 3 ขั้นตอน <ArrowDown size={17} /></a>
            </> : <a href="#service-request">{sell ? "กรอกข้อมูลขายเครื่อง" : "กรอกข้อมูลผ่อนบอลลูน"} <ArrowDown size={18} /></a>}
            <Link href={sell ? SERVICES.BALLOON.href : SERVICES.SELL.href}>
              {sell ? "ดูบริการผ่อนบอลลูน" : "ดูบริการขายเครื่อง"} <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <figure>
          <Image src={sell ? "/images/hero-duo/800/f09.webp" : "/images/iphone-17-promax-orange-back.webp"}
            alt="" width={400} height={340} unoptimized />
          <figcaption>ภาพประกอบ</figcaption>
        </figure>
        <ul>
          {points.map(({ icon: Icon, t, d }) => (
            <li key={t}><Icon /><span><b>{t}</b>{d}</span></li>
          ))}
        </ul>
      </section>
    </>
  );
}
