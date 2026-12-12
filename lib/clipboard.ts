/**
 * คัดลอกข้อความ — Clipboard API ก่อน · เบราว์เซอร์ในแอป (LINE/Facebook) บางรุ่นไม่มี/ปฏิเสธ → ใช้ textarea + execCommand
 * คืน false เมื่อคัดลอกไม่ได้ (ให้ผู้เรียกบอกลูกค้าให้กดค้างคัดลอกเอง)
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* ตกไปใช้วิธีเก่า */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
