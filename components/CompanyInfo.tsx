import { COMPANY, COMPANY_ADDRESS } from "@/lib/company";

/**
 * ข้อมูลผู้ประกอบการ 4 บรรทัด (<address>) — ไม่มี hook จึงใช้ได้ทั้ง server/client component
 * แสดงเป็นข้อความจริงใน HTML (ไม่ใช่รูป) ให้ Meta / Google อ่านได้
 */
export default function CompanyInfo({ className = "" }: { className?: string }) {
  return (
    <address className={`not-italic leading-relaxed ${className}`}>
      <span className="block">
        <b className="font-semibold">{COMPANY.brand}</b> ดำเนินการโดย <b className="font-semibold">{COMPANY.legalName}</b>
      </span>
      <span className="block">เลขทะเบียนนิติบุคคล <span className="tabular-nums">{COMPANY.registrationNo}</span></span>
      <span className="block">{COMPANY_ADDRESS}</span>
      <span className="block">
        โทร. <a href={COMPANY.telHref} className="inline-block py-1 font-semibold tabular-nums underline-offset-2 hover:underline">{COMPANY.tel}</a>
      </span>
    </address>
  );
}
