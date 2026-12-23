import { PAYMENT_LINE_ID } from "@/lib/contact";

/**
 * ประกาศการชำระค่างวด / ฝากยอดค่างวด — หน้าเดี่ยวสาธารณะที่แอดมินคัดลอกลิงก์ส่งให้ลูกค้าผ่อน
 * ลูกค้าอ่าน → ติ๊กยอมรับ → ปุ่มเปิดแชท LINE OA {@link PAYMENT_LINE_ID} พร้อมข้อความยืนยันในช่องพิมพ์ (ลูกค้ากดส่งเอง)
 */
export const PAYMENT_NOTICE_PATH = "/payment-notice";

/**
 * ภาพตัวอย่างลิงก์ในแชท (LINE / Messenger / Facebook) — ต้นแบบ design/payment-notice/og-image.html
 * แชทจำภาพเดิมตาม URL → เปลี่ยนภาพต้องเปลี่ยนชื่อไฟล์ (v2, v3, …)
 */
export const PAYMENT_NOTICE_OG_IMAGE = {
  path: "/images/og/payment-notice-v1.jpg",
  width: 1200,
  height: 630,
  alt: "ประกาศทางการจาก DDMOBILE: การชำระค่างวดและเงื่อนไขการผ่อน ชื่อผู้ทำสัญญาและชื่อบัญชีผู้โอนต้องเป็นชื่อเดียวกันเท่านั้น",
} as const;

/** บัญชีรับชำระค่างวดที่ถูกต้อง — แหล่งเดียวของหน้าประกาศ, ข้อความ LINE และการ์ดหลังบ้าน */
export const PAYMENT_ACCOUNT = {
  bank: "ธนาคารกสิกรไทย",
  bankShort: "กสิกรไทย",
  number: "236-8-29626-3",
  name: "บจก.บัดดี้ดี ดิเทล",
} as const;

/** เลขบัญชีไม่มีขีด — สำหรับปุ่มคัดลอก (วางในแอปธนาคารได้ทันที) */
export const accountDigits = (n: string = PAYMENT_ACCOUNT.number) => n.replace(/\D/g, "");

/** ชื่อลูกค้าที่พิมพ์มา: ตัดช่องว่างซ้ำ/ขึ้นบรรทัด และยาวไม่เกิน 80 ตัว (กันข้อความในแชทเพี้ยน) */
export const cleanContractName = (raw: string) => raw.replace(/\s+/g, " ").trim().slice(0, 80);

/** ข้อความยินยอม — ใช้ทั้งช่องติ๊กบนหน้าและบรรทัดแรกของข้อความ LINE (ร้านกำหนดถ้อยคำเอง) */
export const AGREEMENT_TEXT = "ยินยอมและยอมรับกฎ พร้อมทำตามเงื่อนไขของร้านดีดีโมบายทั้งหมด";

/**
 * ข้อความที่รอในช่องพิมพ์ LINE หลังกด "ยืนยันรับทราบ" — เป็นหลักฐานในแชทว่าลูกค้ายินยอมตามเงื่อนไขแล้ว
 * ปิดท้ายด้วยขึ้นบรรทัดใหม่เหมือน lineChatUrl: เบราว์เซอร์ในแอป Facebook แปะ `fbclid=…` ต่อท้ายลิงก์ที่ออกนอกแอป
 * → ให้ส่วนเกินไปอยู่บรรทัดของมันเอง ไม่ต่อติดชื่อลูกค้า
 */
export function paymentAckMessage(contractName = ""): string {
  const name = cleanContractName(contractName);
  return [
    `✅ ${AGREEMENT_TEXT}`,
    "• อ่านประกาศการชำระค่างวดและระเบียบของร้านครบแล้ว",
    "• จะโอนจากบัญชีชื่อเดียวกับผู้ทำสัญญาเท่านั้น",
    `• บัญชีร้าน: ${PAYMENT_ACCOUNT.bankShort} ${PAYMENT_ACCOUNT.number} (${PAYMENT_ACCOUNT.name})`,
    "• แนบรูปบัตรประชาชนผู้ทำสัญญามาพร้อมข้อความนี้",
    "",
    `ชื่อผู้ทำสัญญา: ${name}`,
  ].join("\n") + "\n";
}

/** ลิงก์เปิดแชท OA ประกาศค่างวด พร้อมข้อความยืนยัน (oaMessage = รูปแบบเดียวที่พาข้อความไปได้) */
export const paymentAckLineUrl = (contractName = "") =>
  `https://line.me/R/oaMessage/${encodeURIComponent(PAYMENT_LINE_ID)}/?${encodeURIComponent(paymentAckMessage(contractName))}`;

/** ลิงก์เต็มของหน้าประกาศ — origin มาจากหน้าที่แอดมินเปิดอยู่ (www.ddmobileshop.com / preview / localhost) */
export const paymentNoticeUrl = (origin: string) => `${origin.replace(/\/+$/, "")}${PAYMENT_NOTICE_PATH}`;

/** ข้อความพร้อมลิงก์ที่แอดมินวางในแชทลูกค้า */
export function paymentNoticeShareMessage(url: string): string {
  return [
    "📌 ประกาศสำคัญจากดีดีโมบาย",
    "เรื่องการชำระค่างวด และระเบียบการผ่อนชำระของร้าน",
    "",
    "ชื่อผู้ทำสัญญา และชื่อบัญชีผู้โอน ต้องเป็นชื่อเดียวกันเท่านั้น",
    "กรุณาอ่านรายละเอียดและกดยืนยันรับทราบที่ลิงก์นี้ครับ 👇",
    url,
  ].join("\n");
}

/** รูปบัตรประชาชน: รับเฉพาะไฟล์รูป ไม่เกิน 20 MB (รูปจากกล้องมือถือปกติ 2-8 MB) */
export const ID_CARD_MAX_BYTES = 20 * 1024 * 1024;
export function idCardFileError(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "กรุณาเลือกไฟล์รูปภาพบัตรประชาชน";
  if (file.size > ID_CARD_MAX_BYTES) return "รูปใหญ่เกินไป (เกิน 20 MB) กรุณาถ่ายใหม่หรือเลือกรูปอื่น";
  return null;
}

/**
 * ส่งรูปผ่านแผ่นแชร์ของมือถือได้ไหม (Web Share API แบบแนบไฟล์)
 * LINE ไม่มีลิงก์ที่แนบรูปเข้าแชทได้ — ทางเดียวที่ "ส่งรูปเข้าไลน์" จากเว็บได้คือแผ่นแชร์ของระบบ (iOS Safari / Android Chrome)
 */
export function canShareFile(nav: Pick<Navigator, "canShare" | "share"> | undefined, file: File): boolean {
  try {
    return !!nav && typeof nav.share === "function" && typeof nav.canShare === "function" && nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}
