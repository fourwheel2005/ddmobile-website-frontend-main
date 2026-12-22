import { COMPANY } from "./company";

export const leadEndpoint = (process.env.NEXT_PUBLIC_API_URL || "https://ddmobilewebsite.fourwheel.in.th/api/v1").replace(/\/+$/, "") + "/meta-leads";
export const META_URL = COMPANY.website + "/meta";
export type Lead = { id: number; reference?: string; model?: string; capacity?: string; screeningStatus?: string; name: string; phone: string; createdAt: string; contactedAt: string | null };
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

export const exchangeModels = [
  "18 Pro Max", "18 Pro", "18", "Duo", "17 Pro Max", "17 Pro", "17 Air", "17", "17e",
  "16 Pro Max", "16 Pro", "16 Plus", "16", "16e", "15 Pro Max", "15 Pro", "15 Plus", "15",
  "14 Pro Max", "14 Pro", "14 Plus", "14", "13 Pro Max", "13 Pro", "13", "13 mini",
];

export function capacities(model: string) {
  if (!exchangeModels.includes(model)) return [];
  const values = ["256GB", "512GB"];
  if (!/^(17|18|Duo|1[56] Pro Max)/.test(model)) values.unshift("128GB");
  if (model.includes("Pro") || model === "17 Air" || model === "Duo") values.push("1TB");
  if (["17 Pro Max", "18 Pro Max", "Duo"].includes(model)) values.push("2TB");
  return values;
}

export const stages: Record<string, string> = {
  WAITING: "รอส่งข้อความใน LINE", SCREENING: "กำลังคัดกรอง", STAFF: "ส่งต่อเจ้าหน้าที่",
  PHOTOS: "รอรูปเครื่อง", REVIEW: "รอตรวจรูป", APPROVED: "ผ่านการตรวจรูป",
  REJECTED: "ไม่ผ่านการตรวจรูป", CANCELLED: "ยกเลิกแล้ว",
};

export function exchangeMessage(reference: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(reference)) {
    throw new Error("Invalid reference");
  }
  return "คำขอไอโฟนแลกเงิน DD Mobile\nDD-" + reference + "\n";
}
