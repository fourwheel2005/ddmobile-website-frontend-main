import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Building2, CheckCircle2, ChevronRight, Facebook, Instagram,
  MapPin, MessageCircle, Phone, Target, Users, RefreshCw, Lightbulb, Heart, Clock, TrendingUp,
} from "lucide-react";
import { LINE_URL, LINE_ID, LINE_OA_NAME, FACEBOOK_URL, TEL, TEL_HREF, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { PAYMENT_NOTICE_PATH } from "@/lib/paymentNotice";
import TikTokIcon from "@/components/TikTokIcon";
import styles from "./Contact.module.css";
import { SERVICES } from "@/lib/services";
import { CATEGORY_META, hasProfile, loadStoreGallery } from "@/lib/storeGallery";
import StoreSections from "@/components/store/StoreSections";
import CompanyInfo from "@/components/CompanyInfo";

export const metadata: Metadata = {
  title: "ติดต่อเรา · หน้าร้าน ทีมงาน และการเดินทาง | DD Mobile",
  description: "รู้จัก ดีดี โมบาย — หน้าร้านจริง ทีมงานและช่างประจำร้าน พร้อมเส้นทางการเดินทางมาร้านและช่องทางติดต่อ",
};

export default async function ContactPage() {
  const gallery = await loadStoreGallery();
  const hasDirections = hasProfile(gallery.profile) || gallery.photos.DIRECTIONS.length > 0;
  const sections = (["STORE", "TEAM", "TECHNICIAN"] as const).filter(key => gallery.photos[key].length > 0);
  const channels = [
    { icon: MessageCircle, title: "LINE ร้าน", value: LINE_ID, href: LINE_URL },
    { icon: Phone, title: "โทรศัพท์", value: TEL, href: TEL_HREF },
    { icon: MapPin, title: "เดินทางมาร้าน", value: hasDirections ? "เปิดดูเส้นทาง" : "สอบถามเส้นทาง", href: "#directions" },
  ];
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.wrap}>
          <nav aria-label="เส้นทางหน้า"><Link href="/">หน้าหลัก</Link><ChevronRight size={14} /> ติดต่อเรา</nav>
          <h1>ติดต่อเรา</h1>
          <p>สอบถามสต๊อก นัดดูเครื่อง หรือขอเส้นทางมาที่ร้าน DD Mobile</p>
          <div className={styles.channels}>
            {channels.map(({ icon: Icon, title, value, href }) => (
              <a key={title} href={href} target={href === LINE_URL ? "_blank" : undefined} rel="noopener noreferrer">
                <Icon aria-hidden />
                <span>{title}<b>{value}</b></span>
                <ArrowUpRight size={19} aria-hidden />
              </a>
            ))}
          </div>
          <section className={styles.visit}>
            <Image src="/images/storefront.svg" width={600} height={340} alt="ภาพประกอบหน้าร้านดีดีโมบาย" unoptimized />
            <div>
              <strong>หน้าร้าน DD MOBILE</strong>
              <h2>อยากลองเครื่องก่อน?</h2>
              <p>แวะมาดูสีจริง ลองจับเครื่อง และสอบถามแผนผ่อนกับทีมงานได้ที่ร้าน ทักมาถามรุ่นที่มีและเวลาทำการก่อนเดินทาง</p>
              <div className={styles.actions}>
                {gallery.profile.mapsUrl ? (
                  <a href={gallery.profile.mapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={19} /> ดูเส้นทาง</a>
                ) : (
                  <a href={LINE_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} /> ขอพิกัดทาง LINE</a>
                )}
                {sections.length > 0
                  ? <a href={`#${CATEGORY_META[sections[0]].anchor}`}>ดูรูป{sections.map(key => CATEGORY_META[key].label).join(" · ")} <ArrowRight size={16} /></a>
                  : <Link href="/reviews#photos">ดูภาพรีวิวลูกค้า <ArrowRight size={16} /></Link>}
              </div>
              <Link href="/products" className={styles.products}>
                <Image src="/images/iphone-17-promax-orange.png" width={50} height={50} alt="" unoptimized />
                <span>เลือกรุ่นก่อนมาร้าน<small>ดูสินค้าและแผนผ่อน</small></span>
                <ArrowRight size={18} />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {hasDirections ? <StoreSections gallery={gallery} sections={["DIRECTIONS"]} /> : (
        <section className={styles.directions} id="directions">
          <div>
            <h2>เดินทางมาร้านอย่างไร</h2>
            <p>ติดต่อทีมงานเพื่อขอพิกัดร้านและเช็กเวลาเปิดก่อนเดินทาง</p>
          </div>
          <div className={styles.actions}>
            <a href={TEL_HREF}><Phone size={18} /> โทรถามทาง</a>
            <a href={LINE_URL} target="_blank" rel="noopener noreferrer">ทัก LINE <ArrowUpRight size={17} /></a>
          </div>
        </section>
      )}
      <StoreSections gallery={gallery} sections={sections} />

      <section className={styles.social}>
        <div>
          <h2>ติดตามและติดต่อเรา</h2>
          <p>ไวเลย ง่าย ไว ชัวร์ จบที่ ดีดี โมบาย!</p>
        </div>
        <div>
          <a href={LINE_URL} target="_blank" rel="noopener noreferrer"><MessageCircle /> <span>LINE Official · {LINE_OA_NAME}<b>ทักแชทแอดมินทันที</b></span></a>
          <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer"><Facebook /> <span>Facebook Page<b>ผ่อนง่ายนะ มาดีดีโมบาย</b></span></a>
          <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer"><TikTokIcon /> <span>TikTok<b>ddmobile_</b></span></a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"><Instagram /> <span>Instagram<b>ddmobileplus</b></span></a>
        </div>
      </section>

      <section className={styles.story}>
        <div>
          <strong>เกี่ยวกับเรา</strong>
          <h2>จุดเริ่มต้นของ ดีดี โมบาย</h2>
          <p>“เพื่อนที่คอยช่วยเหลือคุณ ให้มีชีวิตที่ดีขึ้น”</p>
        </div>
        <div>
          <p>ใครหลายๆ คนอยากมีไอโฟนสักเครื่อง เป็นเหมือนมือถือในฝัน ที่จะมาคอยจัดการเรื่องต่างๆ ให้ง่ายขึ้น ใช้ชีวิตง่ายขึ้น มีคุณภาพชีวิตที่ดีขึ้น แต่เวลาที่เราอยากได้ไอโฟน การซื้อด้วยเงินสดนั้นไม่ง่ายเลย การผ่อนเองก็เป็นเรื่องยุ่งยากหากเราไม่มีบัตรเครดิต ทำให้คนที่ไม่มีบัตรหรือติดบูโรไม่สามารถผ่อนไอโฟนได้ง่าย เราเข้าใจเรื่องนี้ดี</p>
          <blockquote>“เพราะเราเห็นโอกาสว่า เราสามารถช่วยให้คนทุกคนจับต้องสิ่งที่ฝันได้”</blockquote>
        </div>
      </section>

      <section className={styles.services}>
        <h2>ดีดี โมบาย ทำอะไร?</h2>
        <div>
          {[
            { title: SERVICES.BALLOON.label, href: SERVICES.BALLOON.href, points: ["ได้เงินไว วงเงินสูง ภายใน 1 วัน", "ได้เครื่องกลับไปใช้ ไม่ต้องมีคนค้ำ", "ไม่ใช่การจำนำ"] },
            { title: "ผ่อนไอโฟน ไอแพด", href: "/installments", points: ["ผ่อนง่าย ไม่ต้องมีบัตรเครดิต", "ใช้แค่บัตรประชาชนใบเดียว", "อนุมัติไวภายใน 1 วัน"] },
          ].map(({ title, href, points }) => (
            <Link href={href} key={href}>
              <h3>{title} <ArrowRight /></h3>
              <ul>{points.map(text => <li key={text}><CheckCircle2 size={18} /> {text}</li>)}</ul>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.values}>
        <strong>ค่านิยมองค์กร (U-FRIEND)</strong>
        <h2>“มุ่งมั่นที่จะพัฒนาคุณภาพชีวิตของผู้คนให้ได้มากที่สุด”</h2>
        <ul>{coreValues.map(value => (
          <li key={value.letter}>
            {value.icon}
            <div>
              <h3>{value.letter}{value.title}</h3>
              <p>{value.desc}</p>
            </div>
          </li>
        ))}</ul>
      </section>

      <section className={styles.company} aria-labelledby="company-heading">
        <div>
          <h2 id="company-heading"><Building2 size={26} aria-hidden /> ข้อมูลบริษัท</h2>
          <CompanyInfo />
        </div>
        <Link href={PAYMENT_NOTICE_PATH}>ประกาศการชำระค่างวด <ArrowRight size={17} /></Link>
      </section>
    </div>
  );
}

const coreValues = [
  { letter: "U", title: "nique", desc: "สนับสนุนความพิเศษของแต่ละคน", icon: <Users size={24} /> },
  { letter: "F", title: "lexibility", desc: "พร้อมรับความเปลี่ยนแปลง", icon: <RefreshCw size={24} /> },
  { letter: "R", title: "esult Oriented", desc: "มุ่งเน้นผลลัพธ์เพื่อความสำเร็จ", icon: <Target size={24} /> },
  { letter: "I", title: "nnovative", desc: "มีความริเริ่มปรับปรุงเปลี่ยนแปลงใหม่", icon: <Lightbulb size={24} /> },
  { letter: "E", title: "nergetic & Ethic", desc: "กระตือรือร้นและมีคุณธรรม", icon: <Heart size={24} /> },
  { letter: "N", title: "ow", desc: "ลงมือทำทันที", icon: <Clock size={24} /> },
  { letter: "D", title: "evelop Yourself", desc: "พัฒนาตัวเองอย่างต่อเนื่อง", icon: <TrendingUp size={24} /> }
];
