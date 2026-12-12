/** ช่องทางติดต่อร้าน — แหล่งเดียว (เดิม hardcode ซ้ำ ~7 ไฟล์) */

/**
 * LINE OA ID ของร้าน
 * ลิงก์ย่อทั้งสองอันชี้ OA เดียวกันนี้ (ตรวจแล้วด้วย HTTP 301):
 *   https://lin.ee/xzwMleE → https://line.me/R/ti/p/@770judgg
 *   https://lin.ee/rewiz9b → https://line.me/R/ti/p/@770judgg
 */
export const LINE_ID = "@770judgg";

/** ชื่อที่ลูกค้าเห็นในรายชื่อแชท LINE — ใช้บอกลูกค้าว่าต้องเลือกแชทไหนตอนแชร์รูปเข้า LINE */
export const LINE_OA_NAME = "ไอโฟนผ่อนง่าย";

/**
 * OA ต่อ webhook ของ backend แล้ว (POST /api/v1/line/webhook) → ตอบรูปเครื่องเข้าแชทให้อัตโนมัติ
 * เมื่อลูกค้าส่งข้อความจากเว็บ · เปิด (true) หลังตั้ง webhook ใน LINE Developers Console เสร็จ
 * ไม่งั้นลูกค้าที่กดแชร์รูปเองด้วยจะทำให้รูปซ้ำในแชท
 */
export const LINE_AUTO_PHOTOS = process.env.NEXT_PUBLIC_LINE_AUTO_PHOTOS === "true";

/**
 * ลิงก์ย่อ add-friend — ใช้ตอนต้องแปะ/แชร์ลิงก์ให้คนกดเพิ่มเพื่อน
 * ข้อจำกัด: lin.ee เด้งไปหน้า `ti/p/` ซึ่ง "พาข้อความติดไปด้วยไม่ได้" → เวลาต้องส่งรายละเอียดให้ใช้ lineChatUrl()
 */
export const LINE_ADD_FRIEND_URL = "https://lin.ee/xzwMleE";

/**
 * ปุ่ม "ทักไลน์" ที่ไม่มีข้อความเตรียมไว้ — ลิงก์เปิดบัญชีร้าน (ti/p) ในแอป LINE (ลูกค้าใหม่ = หน้าเพิ่มเพื่อน · เพื่อนแล้ว = กด "แชท")
 *
 * ⚠️ ห้ามใช้ลิงก์ oaMessage เปล่า ๆ (`line.me/R/oaMessage/@id/`) กับปุ่มแบบนี้:
 * เบราว์เซอร์ในแอป Facebook แปะ `?fbclid=…` ต่อท้ายลิงก์ที่ออกนอกแอป และ oaMessage เอา "ทุกอย่างหลัง ?" ใส่ช่องแชท
 * → ลูกค้าเห็นข้อความ `fbclid=IwSU9…` รอส่ง (เคยเกิดจริง) · ti/p ไม่สนสิ่งที่ต่อท้าย จึงไม่มีอะไรหลุดเข้าแชท
 */
export const LINE_URL = `https://line.me/R/ti/p/${LINE_ID}`;

/**
 * ลิงก์เข้าแชท LINE OA ตรง ๆ (deep link) — รูปแบบเดียวที่พาข้อความ (prefill) ไปลงช่องแชทได้ ใช้ผ่าน lineChatUrl() เท่านั้น
 * หมายเหตุ: บนเดสก์ท็อปที่ "ไม่ได้ติดตั้งแอป LINE" LINE จะ fallback เป็นหน้า QR และข้อความจะหาย
 *          → ฝั่งเรียกใช้ต้องมีทางสำรองให้คัดลอกข้อความเสมอ
 */
const LINE_MESSAGE_URL = `https://line.me/R/oaMessage/${encodeURIComponent(LINE_ID)}/`;

/**
 * ลิงก์เข้าแชท LINE OA พร้อมข้อความที่พิมพ์รอไว้ในช่องแชทให้เลย · ไม่มีข้อความ = {@link LINE_URL}
 * LINE เอา "ทุกอย่างหลัง ?" เป็นข้อความ — เบราว์เซอร์ในแอป Facebook แปะ `&fbclid=…` ต่อท้ายลิงก์ที่เปิดออกนอกแอป
 * → ปิดท้ายด้วยขึ้นบรรทัดใหม่ ให้ข้อความแปะท้ายไปอยู่บรรทัดของมันเอง ไม่ต่อติดบรรทัดสุดท้าย (เช่น รหัสไปรษณีย์)
 */
export const lineChatUrl = (message?: string) =>
  message?.trim() ? `${LINE_MESSAGE_URL}?${encodeURIComponent(message.trimEnd() + "\n")}` : LINE_URL;

/**
 * LINE OA "ไอโฟนแลกเงิน" — บอทคัดกรองผ่อนบอลลูน (repo linechatbotddmobile, BOT_PROFILE=exchange) แยกจาก OA ร้าน
 * ลิงก์ย่อ https://lin.ee/X9bUn6n → https://line.me/R/ti/p/@666uohul (ตรวจแล้วด้วย HTTP 301)
 */
export const EXCHANGE_LINE_ID = "@666uohul";
export const EXCHANGE_LINE_ADD_FRIEND_URL = "https://lin.ee/X9bUn6n";
/** ข้อความที่ทำให้บอทตอบการ์ด "📱 ไอโฟนแลกเงิน" (ปุ่มบนการ์ด → เริ่มคัดกรอง) — ต้องตรงกับ BotProfile ฝั่งบอท */
export const EXCHANGE_START_MESSAGE = "ไอโฟนแลกเงิน";
/**
 * ปุ่ม "เริ่มคัดกรองทาง LINE" — เปิดแชท OA ไอโฟนแลกเงินพร้อมข้อความเริ่มต้นในช่องแชท (ลูกค้ากดส่งเอง)
 * ยังไม่เป็นเพื่อน: LINE ให้เพิ่มเพื่อนก่อน (บอทส่งการ์ดต้อนรับให้เองตอนเพิ่มเพื่อน)
 * ปิดท้ายด้วยขึ้นบรรทัดใหม่ เหตุผลเดียวกับ lineChatUrl (fbclid จากแอป Facebook ไปอยู่บรรทัดของมันเอง — บอทตัดทิ้งให้)
 */
export const EXCHANGE_SCREENING_URL =
  `https://line.me/R/oaMessage/${encodeURIComponent(EXCHANGE_LINE_ID)}/?${encodeURIComponent(EXCHANGE_START_MESSAGE + "\n")}`;

export const TEL = "088-818-8385";
export const TEL_HREF = "tel:0888188385";
export const FACEBOOK_URL = "https://www.facebook.com/dfindd58dd";
export const TIKTOK_URL = "https://www.tiktok.com/@ddmobile_";
export const INSTAGRAM_URL = "https://www.instagram.com/ddmobileplus/";

/**
 * LINE OA รับ "ยืนยันรับทราบประกาศการชำระค่างวด" (หน้า /payment-notice) — แยกจาก OA ร้านและ OA ไอโฟนแลกเงิน
 * ลิงก์ย่อ https://lin.ee/NAZO2sC → https://line.me/R/ti/p/@051dzabd (ตรวจแล้วด้วย HTTP 301)
 */
export const PAYMENT_LINE_ID = "@051dzabd";
