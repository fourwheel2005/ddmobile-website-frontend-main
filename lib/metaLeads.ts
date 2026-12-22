import { COMPANY } from "./company";

export const META_URL = COMPANY.website + "/meta";
export type Lead = { id: number; name: string; phone: string; createdAt: string; contactedAt: string | null };
export type LeadPage = { items: Lead[]; more: boolean };

export function contactDetails(rawName: string, rawPhone: string) {
  const name = rawName.trim().replace(/ +/g, " ");
  const phone = rawPhone.replace(/[ ()-]/g, "").replace(/^\+66/, "0");
  if (name.length > 100 || !/\p{L}/u.test(name) || !/^[\p{L}\p{M} .’'-]+$/u.test(name))
    return { error: "กรุณากรอกชื่อที่ใช้ติดต่อ เช่น สมใจ" } as const;
  if (!/^0[689][0-9]{8}$/.test(phone))
    return { error: "กรุณากรอกเบอร์มือถือไทย 10 หลัก เช่น 0812345678" } as const;
  return { name, phone } as const;
}
