import { FACEBOOK_URL, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";

/**
 * ข้อมูลผู้ประกอบการ (นิติบุคคล) — แหล่งเดียว ใช้แสดงท้ายทุกหน้า + หน้าเกี่ยวกับเรา + structured data
 * Meta ใช้ยืนยันเพจธุรกิจ: ชื่อบริษัท เลขทะเบียน ที่อยู่ เบอร์โทร ต้องตรงกับที่กรอกใน Meta Business และหนังสือรับรองบริษัท
 * ⚠️ แก้ตัวอักษรที่นี่ = เปลี่ยนทุกจุดบนเว็บ (ต้องตรงกับเอกสารจริงทุกตัวอักษร)
 */
export const COMPANY = {
  brand: "DDMOBILE (ดีดีโมบาย)",
  legalName: "บริษัท บัดดี้ดี ดิเทล จำกัด",
  registrationNo: "0755569000465",
  address: {
    street: "555/133 หมู่ที่ 1",
    subdistrict: "ตำบลบางแก้ว",
    district: "อำเภอเมืองสมุทรสงคราม",
    province: "จังหวัดสมุทรสงคราม",
    postalCode: "75000",
  },
  tel: "083-935-8181",
  telHref: "tel:0839358181",
  website: "https://www.ddmobileshop.com",
} as const;

export const COMPANY_ADDRESS = (() => {
  const a = COMPANY.address;
  return `${a.street} ${a.subdistrict} ${a.district} ${a.province} ${a.postalCode}`;
})();

/** 4 บรรทัดตามที่ร้านให้มา (ใช้ทั้งบนหน้าเว็บและทดสอบว่าข้อความตรงทุกตัวอักษร) */
export const COMPANY_LINES = [
  `${COMPANY.brand} ดำเนินการโดย ${COMPANY.legalName}`,
  `เลขทะเบียนนิติบุคคล ${COMPANY.registrationNo}`,
  COMPANY_ADDRESS,
  `โทร. ${COMPANY.tel}`,
] as const;

/** schema.org Organization (JSON-LD) — ให้ Meta / Google อ่านข้อมูลบริษัทจาก HTML ได้ตรง ๆ */
export function organizationJsonLd() {
  const a = COMPANY.address;
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "DDMOBILE (ดีดีโมบาย)",
    alternateName: ["DD Mobile", "ดีดีโมบาย"],
    legalName: COMPANY.legalName,
    taxID: COMPANY.registrationNo,
    url: COMPANY.website,
    logo: `${COMPANY.website}/images/logo.png`,
    telephone: "+66-83-935-8181",
    address: {
      "@type": "PostalAddress",
      streetAddress: a.street,
      addressLocality: `${a.subdistrict} ${a.district}`,
      addressRegion: a.province,
      postalCode: a.postalCode,
      addressCountry: "TH",
    },
    sameAs: [FACEBOOK_URL, INSTAGRAM_URL, TIKTOK_URL],
  };
}
