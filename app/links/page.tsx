import { COMPANY } from "@/lib/company";
import { publishedLinks, storeLinks } from "@/lib/storeLinks";
import StoreLinks from "@/components/StoreLinks";

const title = "DD Mobile | รวมลิงก์ร้าน";
const description = "เลือกดูมือถือ เช็กขั้นตอนการผ่อน อ่านรีวิว และติดต่อดีดีโมบายได้ทุกช่องทาง";
export const metadata = {
  title, description,
  openGraph: { title, description, images: [COMPANY.website + "/images/logo.png"] },
};

export default async function LinksPage() {
  const api = (process.env.NEXT_PUBLIC_API_URL || "https://ddmobilewebsite.fourwheel.in.th/api/v1").replace(/\/+$/, "");
  let links = storeLinks as ReturnType<typeof publishedLinks>;
  try {
    const response = await fetch(api + "/store-links", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(String(response.status));
    links = publishedLinks(await response.json());
  } catch {
    console.warn("Store links unavailable, using shop defaults");
  }
  return <StoreLinks links={links} />;
}
