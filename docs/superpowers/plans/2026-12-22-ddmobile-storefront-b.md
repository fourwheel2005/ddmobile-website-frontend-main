# DD Mobile Storefront B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ย้ายหน้าร้าน Next.js ไปใช้แบบ B เพื่อให้ลูกค้าเลือกบริการ ค้นหาเครื่อง เทียบราคาและเงินดาวน์ อ่านรีวิว และส่งต่อข้อมูลไปยังขั้นตอนเดิมได้ครบ

**Architecture:** ใช้ App Router และคอมโพเนนต์ที่รับข้อมูลจริงอยู่แล้ว ปรับการจัดวางด้วย Tailwind และ CSS Modules ที่จำกัดขอบเขต แยกเฉพาะสถานะการแสดงผลใหม่ออกจากการค้นหา การคำนวณ การยืนยัน และการส่งข้อมูลเดิม

**Tech Stack:** Next.js 16.1.6, React 19.2.3, TypeScript, Tailwind CSS 4, Framer Motion 12, Lucide, Vitest 2.1.9 และ Playwright สำหรับชุดทดสอบแยกในเครื่อง

**Spec:** [ข้อกำหนดและภาพแบบ B ครบ 20 ภาพ](../specs/2026-12-22-storefront-b.md) · Branch `codex/ddmobile-storefront-b` · ฐาน `main` ที่ `3a3c01433ec27e222b6272597e4c54933b2cc7f4`

## Global Constraints

- ใช้สีเหลือง #FFD400 ดำ #191919 ขาว #FFFFFF และพื้นเทา #F5F6F7 เฉพาะหน้าร้าน เก็บสีราคา สถานะ และข้อผิดพลาดให้มีความหมายเดิม
- แยกเส้นทางหน้าเดิม ใช้ข้อมูลจริงผ่านตัวเชื่อมเดิม ห้ามนำ home.js, assets/catalog.js, assets/services.js หรือข้อมูลจำลองของ HTML ไปใช้ใน Next.js
- คงเงื่อนไขสมาชิก สิทธิ์พนักงาน การขายผ่าน LINE หรือตะกร้า ตัวเลือกสินค้า ราคา โปรโมชั่น สต็อก สูตรผ่อน เอกสาร ความยินยอม และข้อมูลที่ส่งให้ API
- ทดสอบโดยใช้ข้อมูลสมมติในเครื่อง ปิดการเชื่อมต่อภายนอก ไม่ส่งแบบฟอร์ม ไม่อัปโหลด ไม่เปิดปลายทาง LINE จริง และไม่แตะ Supabase
- ตรวจที่ความกว้าง 320, 360, 390, 430, 740, 741, 767, 768, 970, 971, 1024, 1151, 1366 และ 1440 พิกเซล รวมการเปิดคีย์บอร์ด การขยายตัวอักษร และการลดการเคลื่อนไหว

---

## ลำดับส่งมอบและขอบเขตการตรวจ

| Session | เส้นทาง | สิ่งที่ต้องเห็นเมื่อจบรอบ |
|---|---|---|
| 01 | ส่วนหัว ท้ายหน้า และหน้าต่างบริการ | เมนูขาว–ดำ ทางเข้าบัญชี ค้นหา ถูกใจ และ 5 บริการ |
| 02 | `/` | ภาพหลัก 4 รุ่น ทางลัด และสินค้าแนะนำพร้อมรีวิว |
| 03 | `/products`, `/compare` | ค้นหา ตัวกรอง เรียง เทียบ และหาเครื่องตามงบ |
| 04 | `/products/[id]`, `/installments` | เงินดาวน์แก้ได้ ยอดรวมตรง และส่งต่อแผนถูกเครื่อง |
| 05 | `/sell`, `/trade-in`, `/services` | แบบฟอร์มครบ แยกการคัดกรอง LINE และการส่งคำขอ |
| 06 | `/reviews`, `/contact` และทุกเส้นทางก่อนหน้า | รีวิวทุกแหล่ง ช่องทางติดต่อ และผลทดสอบข้ามหน้า |

**ขอบเขตของ Session 01** เริ่มด้วยการทดสอบพฤติกรรมเดิมก่อนเปลี่ยนหน้าตา เพื่อแยกความผิดพลาดที่มีอยู่ก่อนออกจากผลของงาน UI แต่ละช่วงส่งมอบแยกบน Branch เดียวกัน ไม่ต้องเปิดหรือย้ายฐานข้อมูล

### หลักฐานก่อนเริ่ม

- [x] ตรวจฐาน Git และเก็บภาพแบบ B ของหน้าร้านทั้งสองขนาดไว้กับแผน แยกจากโฟลเดอร์ต้นแบบที่ยังไม่ได้ติดตามใน Git
- [x] รันชุดทดสอบเดิมเฉพาะ 13 ไฟล์ที่ตรวจการทำงานในเครื่องแล้ว ผ่าน 163 ข้อ คำสั่งด้านล่างใช้จากราก frontend ด้วย zsh หรือ bash
- [ ] ตรวจเทียบหน้าจอ Next.js หลังเปลี่ยนจริงทุกช่วง ตัวเลขจากต้นแบบ HTML ใช้ระบุเป้าหมายการทดสอบเท่านั้น

```bash
node_modules/.bin/vitest run lib/{chromeless,contact,commerce,services,productSearch,useCompare,installment,tradeIn,serviceRequest,reviews,socialReviews,reviewPhotos}.test.ts components/InstallmentBox.promo.test.ts
```

**วิธีตรวจ UI ในแผน** ตัวอย่าง `page` ใช้ Playwright กับหน้า Next.js ที่เชื่อมเฉพาะ API จำลองในเครื่อง ทั้ง client และ server ต้องไม่เข้าถึงปลายทางจริง ให้จำลองคำตอบของแคตตาล็อก แผนผ่อน รีวิว สมาชิก การแจ้งเตือน และเหตุการณ์ที่เกิดเมื่อกดยืนยัน บล็อกคำขอที่ไม่รู้จัก ตรวจค่าปลายทางจาก `href` หรือ mock โดยไม่คลิกลิงก์ภายนอก หากแยก server ไม่ได้ให้ใช้การ render คอมโพเนนต์แยกพร้อม mock แทน ตรวจภาวะโหลด ข้อมูลว่าง ข้อผิดพลาด และการลองใหม่ทุกส่วนที่เรียก API

## Session 01 · เมนู บัญชี และการเลือกบริการ

**ไฟล์** สร้าง `components/Navbar.test.tsx`, `components/store/StorefrontNav.module.css`, `components/store/ProductPicker.tsx`, `lib/useSavedProducts.ts` และ `lib/useSavedProducts.test.ts` แก้ `components/Navbar.tsx`, `components/IntentGate.tsx`, `components/Footer.tsx` และ `app/products/page.tsx` เฉพาะจุดโฟกัส ปรับระยะด้านบนใน `app/globals.css` โดยจำกัดเฉพาะหน้าที่มีเมนู

**ข้อมูลเข้าและออก** ใช้ `useCart()`, `WEB_CHECKOUT`, `hasAdminAccess`, `isChromelessPath`, `SERVICES` และ `LINE_URL` เดิม ส่งต่อ `dd:intent-seen` หลังปิดหน้าต่าง เสนอ `useSavedProducts(): { ids: string[], toggle: (id: string) => void }` เก็บเฉพาะรหัสใน sessionStorage คนละ key กับ `dd-compare` รองรับกรณี storage ใช้ไม่ได้โดยใช้หน่วยความจำในแท็บ

- [x] 01.1 ล็อกพฤติกรรมส่วนหัวเดิมด้วยการ render ผู้เยี่ยมชม ตะกร้าว่าง/มีของ เปิด/ปิด checkout และหน้าที่ต้องซ่อนเมนู ใช้ mock แทน API และสถานะผู้ใช้ ตรวจด้วย `node_modules/.bin/vitest run components/Navbar.test.tsx`
  - ผลตรวจ 22 ธ.ค. 2569 ผ่าน 11 ข้อใน Vitest และผ่าน ESLint ใช้การ render HTML ฝั่งเซิร์ฟเวอร์ร่วมกับ mock ของตะกร้า การตั้งค่า checkout และจุดเชื่อมต่อภายนอก ตรวจการวางตำแหน่ง IntentGate เท่านั้น พฤติกรรมของตัวหน้าต่างและบัญชีหลังเข้าสู่ระบบอยู่ในข้อ 01.4–01.7
- [x] 01.2 เพิ่มการตรวจต่อไปนี้ก่อนแก้หน้าตา คาดว่าไม่พบเมนูรีวิวและปุ่มค้นหาในส่วนหัวเดิม บันทึกผลก่อนเปลี่ยน

```ts
const nav = page.getByRole("navigation", { name: "หมวดหมู่หลัก" })
await expect(nav.getByRole("link", { name: "รีวิวลูกค้า" })).toHaveAttribute("href", "/reviews")
await expect(page.getByRole("button", { name: "ค้นหาสินค้า" }).first()).toBeVisible()
```

- [x] 01.3 แบ่ง Navbar เป็นแถวขาวและแถบเมนูดำ 7 หมวด ใช้ `aria-current="page"` และเส้นล่างเหลือง ตรึงส่วนหัวแล้วชดเชยความสูงให้ sticky filter, anchor และแถบล่าง ไม่ให้บังเนื้อหา หน้าจอเล็กใช้ปุ่มค้นหา ถูกใจ และเมนูรวมพร้อมแถบล่าง 5 ปุ่ม นำขายเครื่อง บอลลูน และบัญชีที่เหลือไปไว้ในเมนูรวม
- [x] 01.4 รักษาเงื่อนไขเดิมของเมนูพนักงาน แอดมิน โปรไฟล์ ออเดอร์ แจ้งเตือน ออกจากระบบ และตะกร้า ตรวจด้วยผู้ใช้จำลองทุกบทบาท ให้ปุ่มค้นหาบน `/products` โฟกัสช่องค้นหาเดิม หน้าอื่นให้เปิด ProductPicker ใช้ `getCatalog` จาก `lib/catalog.ts` ตอนเปิดเท่านั้น เลือกผลลัพธ์ด้วย ID เดิม ห้ามสร้างช่องค้นหาที่มีสถานะซ้ำบนหน้าเดียวกัน

```tsx
<Link href="/reviews" aria-current={pathname === "/reviews" ? "page" : undefined}>รีวิวลูกค้า</Link>
```

- [x] 01.5 ทดสอบถูกใจเครื่องเดียวกันจากส่วนหัว การ์ด และรายละเอียด เมื่อเอาออกทั้งสามที่ต้องอัปเดตตรงกัน ปิดแท็บแล้วล้างได้ การกดหัวใจต้องไม่เปิดหน้าสินค้า ทดสอบ storage เสียและ ID ที่หาไม่พบโดยไม่เพิ่มสินค้าปลอม
- [x] 01.6 คง `OPTIONS`, `dd_intent_v1`, `markIntentSeen` และ `confirm` ใน IntentGate เพิ่มปุ่มเปิดซ้ำจาก Footer โดยใช้ state แสดงผลแยกจากประวัติ คงการยกเว้นหน้าแอดมิน `/review/[token]` และหน้าไร้เมนู ตรวจปิดด้วย Escape คลิกพื้นหลัง ย้ายโฟกัสเข้าและคืนให้ปุ่มเดิม
- [x] 01.7 ตรวจ 5 เส้นทางตามตารางด้วย router และ API mock ยืนยันยังปิดใช้จนเลือกแล้ว ส่งเหตุการณ์เฉพาะการยืนยันครั้งละหนึ่งครั้ง ปิดหรือข้ามต้องไม่ส่ง

| ตัวเลือก | ปลายทาง | service ในเหตุการณ์เดิม |
|---|---|---|
| ผ่อนมือหนึ่ง | `/products?condition=NEW` | `NEW` |
| ผ่อนมือสอง | `/products?condition=SECOND_HAND` | `USED` |
| ขายเครื่อง | `SERVICES.SELL.href` | `SELL` |
| ผ่อนบอลลูน | `SERVICES.BALLOON.href` | `CASH` |
| เทิร์นเครื่อง | `LINE_URL` | `TRADE` |

- [x] 01.8 รัน `node_modules/.bin/vitest run components/Navbar.test.tsx lib/useSavedProducts.test.ts lib/chromeless.test.ts lib/services.test.ts lib/commerce.test.ts` ตรวจ Header บนจอ 320 และ 1366 เทียบภาพ กำหนด commit `feat(storefront): apply B navigation and preserve service entry points`

### ผลตรวจ Session 01 บน Next.js

ก่อนแก้ ส่วนหัวเดิมผ่าน 11 ข้อ เมื่อเพิ่มข้อกำหนด B การทดสอบรายการเมนูหลักล้มเหลวและยังไม่มีโมดูลเก็บรหัสสินค้าที่ถูกใจ หลังแก้ตรวจดังนี้

- [ส่วนหัว 1366](session-01/nav.png) · [จอ 320](session-01/small.png) · [เมนูมือถือ](session-01/menu.png) · [เลือกบริการ](session-01/intent.png) · [ค้นหาจากส่วนหัว](session-01/search.png)
- เพิ่ม `StoreDialog` และ `SaveProductButton` ใน `components/store` ใช้ปุ่มถูกใจที่ `app/page.tsx`, `app/products/page.tsx` และ `app/products/[id]/page.tsx` รายการที่ถูกใจเก็บเฉพาะรหัสในแท็บเดิม แก้รูปย่อคำแนะนำให้ใช้ `stockImageLoader` และยกเลิกเวลาซ่อนคำแนะนำเมื่อกลับมาโฟกัสช่องเดิม
- ปรับ `components/NotificationBell.tsx` ให้กล่องแจ้งเตือนอยู่ในจอ และปิดตราลอยของ Next ใน `next.config.ts` เพราะบังปุ่มหน้าหลักบนมือถือ
- Playwright ใน Chrome และ WebKit ตรวจส่วนหัว 14 ความกว้างตามแผนกับผู้เยี่ยมชม ลูกค้า พนักงานและแอดมินจำลอง ตรวจตะกร้ามีของ ทางเข้าบัญชี แจ้งเตือน เมนูตามสิทธิ์ แถบล่าง 5 ปุ่มและเมนูหลัก 7 หมวด ใช้ reduced motion ทดลองเพิ่มขนาดตัวอักษรฐานเป็น 125% ใน 5 ขนาดและย่อพื้นที่แสดงผลเหลือ 320 × 330 เพื่อจำลองพื้นที่เมื่อเปิดคีย์บอร์ด
- ตรวจยืนยันทั้ง 5 บริการกับเราเตอร์จริง ดัก `POST /intent` และ `window.open` ในเบราว์เซอร์ ได้รหัสตามตารางครั้งเดียวต่อการยืนยัน ตรวจปิดด้วย Escape คลิกภายนอก ปุ่มปิดและข้าม ไม่พบการส่งสถิติจากการปิด เปิดซ้ำได้จากท้ายหน้าและคืนโฟกัสให้ปุ่มเดิม
- ตรวจปุ่มค้นหาและปุ่มลัด `/` บนหน้าสินค้าและหน้าอื่น คำค้นภาษาไทย รายการว่าง การลองโหลดใหม่หลังจำลองข้อผิดพลาด 500 การถูกใจจากการ์ด รายละเอียดและหน้าต่างรายการ การลบสินค้าที่หาไม่พบ และการเปิดแท็บใหม่
- ใช้ Next.js dev และ Spring Boot จริงในเครื่องกับ PostgreSQL แยกและ Stock จำลอง 7 รายการ ไม่มีการติดต่อ Supabase หรือส่งข้อความ LINE จริง บัญชีและการแจ้งเตือนเป็นข้อมูลจำลอง ไม่ได้ทดสอบธุรกรรมจริงหรืออุปกรณ์จริง ภาพหลักและการออกแบบหน้าอื่นอยู่ใน Session 02–06
- Vitest ผ่าน 203 ข้อใน 19 ไฟล์ ผ่าน ESLint เฉพาะไฟล์ TypeScript ที่แก้และผ่านการตรวจชนิดข้อมูลทั้งโครงการ

```bash
node_modules/.bin/vitest run lib/{chromeless,contact,commerce,services,productSearch,useCompare,installment,tradeIn,serviceRequest,reviews,socialReviews,reviewPhotos,useSavedProducts,imageLoader,roles,session}.test.ts components/InstallmentBox.promo.test.ts components/Navbar.test.tsx context/CartContext.test.ts
node_modules/.bin/eslint app/page.tsx app/products/page.tsx 'app/products/[id]/page.tsx' components/{Footer,IntentGate,Navbar,Navbar.test,NotificationBell}.tsx components/store/{ProductPicker,SaveProductButton,StoreDialog}.tsx lib/useSavedProducts{,.test}.ts next.config.ts
node_modules/.bin/tsc --noEmit --incremental false
```

## Session 02 · หน้าแรกและภาพสินค้า

**ไฟล์** แก้ `app/page.tsx` สร้าง `components/store/FeaturedPhones.tsx`, `components/store/FeaturedPhones.test.tsx` และ `components/store/FeaturedPhones.module.css` ใช้ `components/HeroPhone.tsx`, `components/PromoCarousel.tsx`, `components/clips/ProductClipsSection.tsx`, `components/store/StoreTeaser.tsx`, `components/reviews/SocialReviewsSection.tsx` และ `components/ReviewsSection.tsx` เดิม

**ข้อมูลเข้าและออก** แยกสินค้าที่แนะนำ 4 ชิ้นแรกจากข้อมูลทั้งหมดที่ใช้หาเครื่องตามงบ ไม่เปลี่ยนลำดับสินค้า ใช้ `buildInstLookup` กับราคาและสต็อกเดิม สไลด์จำลองไม่มีรหัสสินค้า

- [x] 02.1 สร้างกรณีทดสอบค่าเวลาเทียม ก่อนปิด IntentGate ต้องไม่เลื่อน สลับทุก 6,500 ms หลังปิดครบ 4 ตำแหน่งกลับที่เดิม หยุดได้เมื่อกดพัก ออกจากจอ หรือซ่อนแท็บ ภาพ Duo กดแล้วเปิดตัวดูภาพ ไม่มีปุ่มซื้อ
- [x] 02.2 ใช้กริดด้านล่างที่ความกว้างตั้งแต่ 971 px ทางลัดขนาด 210 px ห่างภาพหลัก 16 px ภาพสีเหลืองพร้อมวงสีอ่อนและเครื่องสีส้ม บนจอเล็กให้ภาพมาก่อนทางลัด กำหนดชื่อปุ่ม “เลือกรุ่นตามงบ” และ “ดูสินค้าทั้งหมด” ให้มีหน้าที่ต่างกัน

```css
.market { display: grid; gap: 16px; width: min(1280px, 94%); margin: 24px auto 0 }
@media (min-width: 971px) {
  .market { grid-template-columns: 210px minmax(0, 1fr) }
}
@media (max-width: 970px) {
  .hero { grid-row: 1 }
}
```

- [x] 02.3 ให้ FeaturedPhones ใช้ `type Slide = { kind: "product"; id: string; name: string } | { kind: "duo" }` กับรุ่น 17 Pro Max, Duo, Air, 16 ตามลำดับ ข้ามรุ่นที่จับคู่แคตตาล็อกไม่ได้ แสดงลิงก์ชื่อรุ่นจาก ID ที่เลือกจริง หลีกเลี่ยงการผูกเฉพาะชื่อเมื่อมีหลายความจุหรือสภาพ ใช้ภาพที่ตรงรุ่นและสี
- [x] 02.4 คงการหมุน/กาง 90 เฟรมของ HeroPhone แยกการลากมุมเครื่องในตัวดูจากการปัดเปลี่ยนรุ่นด้านนอก เลือกเฟรมตามจอและโหมดประหยัดข้อมูล เคารพ reduced motion รองรับปุ่มลูกศรและเล่น/พัก
- [x] 02.5 คงสินค้าแนะนำ โปรโมชัน ขั้นตอนผ่อน คลิป ข้อมูลร้าน แกลเลอรี รีวิวเพจ รีวิวผู้ซื้อ และ LINE ตรวจทั้งเมื่อมีและไม่มีข้อมูล แสดงสินค้าแนะนำ 4 คอลัมน์บนจอกว้าง ลิงก์ภาพลูกค้าต้องไป `/reviews#photos`
- [x] 02.6 ตรวจ `node_modules/.bin/vitest run components/store/FeaturedPhones.test.tsx components/HeroPhone.test.ts lib/reviewPhotos.test.ts` ตรวจการเลื่อนอัตโนมัติใน Chromium และ WebKit ก่อน commit `feat(storefront): build B home with accessible phone carousel`


### ผลตรวจ Session 02 บน Next.js

ก่อนแก้ หน้าแรกมี HeroPhone รุ่นเดียว ปุ่มหลักทั้งคู่พาไป `/products` และตัดแคตตาล็อกเหลือ 4 เครื่องตั้งแต่รับข้อมูล รีวิวอยู่หลังข้อมูลร้าน ชุดทดสอบใหม่ตรวจไม่พบโมดูล FeaturedPhones จนเพิ่มส่วนนี้

- [หน้าแรก 1366](session-02/b1366.png) · [มือถือ 390](session-02/b390.png) · [สไลด์ Duo](session-02/cycleDuo.png) · [ตัวดู 90 เฟรม](session-02/viewer.png) · [รีวิวบนมือถือ](session-02/reviews390.png)
- แก้ `app/page.tsx` เพิ่ม `components/store/FeaturedPhones.tsx`, `FeaturedPhones.module.css` และ `FeaturedPhones.test.tsx` ใช้รูปเครื่องสีส้มในโปรเจกต์เมื่อสีตรง เลือกเครื่องจากแคตตาล็อกที่มีของและส่ง variant ไปหน้ารายละเอียดเมื่อมีรหัส ใช้ภาพจาก Stock สำหรับรุ่นอื่น ข้ามรุ่นที่ขายแล้ว จองแล้ว หมดหรือไม่มีภาพ
- ปรับ `components/HeroPhone.tsx` ให้ตัวดูพอดีหน้าจอและมีปุ่มเลือกท่า นอกจากการลากและใช้แป้นพิมพ์ โหลดชุดเฟรมเมื่อเปิดตัวดู Duo เท่านั้น ภาพนิ่งบนหน้าแรกใช้เฟรมกางขนาด 640
- ย้าย `SocialReviewsSection` กับ `ReviewsSection` มาต่อจากสินค้าแนะนำ ปรับหัวเรื่องใน `components/reviews/SocialReviewsSection.tsx` และเพิ่มทางเข้า `/reviews#photos` โดยคงแหล่งข้อมูลและการแยกคะแนนเดิม
- เริ่ม `components/store/BudgetPicker.tsx` และ `BudgetPicker.test.tsx` จากข้อ 03.5 เฉพาะการใช้งานหน้าแรก แผนที่ตรงทั้งสองเพดานมาจาก `buildInstLookup` บนแคตตาล็อกเต็ม ทดสอบเลื่อนงบจาก 6 เป็น 7 รายการ ลดเหลือศูนย์และล้างกลับเป็น 6 งานหน้าเลือกสินค้าและเปรียบเทียบยังอยู่ใน Session 03
- Chrome และ WebKit ตรวจ 14 ขนาดตามแผน ไม่พบหน้าล้นแนวนอน ตรวจหยุดรอ IntentGate วนสี่รุ่นรุ่นละ 6.5 วินาที กดพัก เล่นต่อ ออกนอกจอ กลับเข้าจอ และโหมดลดการเคลื่อนไหว ตรวจการปัดด้านนอก ลากด้านใน เลือกมุม กดลูกศร เปิดรูปรีวิว และลิงก์ variant ทดสอบกรณีซ่อนแท็บด้วยเวลาจำลอง
- ทดสอบแบบมีข้อมูล ไม่มีข้อมูลและจำลอง HTTP 500 โดยใช้ API ในเครื่องและดักคำขอใน Playwright ตรวจแถบรูป 32 รูปและกรณีมีรูปเพิ่ม รีวิวจากเพจและผู้ซื้อ คลิปและรูปหน้าร้าน ไม่ส่งข้อความหรือทำธุรกรรมจริง ไม่ติดต่อ Supabase ใช้ขนาดจอจำลองบนเดสก์ท็อป
- Vitest ผ่าน 244 ข้อใน 26 ไฟล์ ผ่าน ESLint ในไฟล์ที่แก้และ TypeScript ทั้งโครงการ

```bash
node_modules/.bin/vitest run lib/{chromeless,contact,commerce,services,productSearch,useCompare,installment,tradeIn,serviceRequest,reviews,socialReviews,reviewPhotos,useSavedProducts,imageLoader,roles,session,storeGallery,productOption,productClips,promo}.test.ts components/InstallmentBox.promo.test.ts components/Navbar.test.tsx context/CartContext.test.ts components/store/{FeaturedPhones,BudgetPicker}.test.tsx components/HeroPhone.test.ts
node_modules/.bin/eslint app/page.tsx components/store/{FeaturedPhones,FeaturedPhones.test,BudgetPicker,BudgetPicker.test}.tsx components/reviews/SocialReviewsSection.tsx components/HeroPhone.tsx
node_modules/.bin/tsc --noEmit --incremental false
```

## Session 03 · ค้นหา กรอง เทียบ และเลือกตามงบ

**ไฟล์** แก้ `app/products/page.tsx`, `components/ProductFilterPanel.tsx`, `components/CompareBar.tsx`, `app/compare/page.tsx` และ `app/page.tsx` สร้าง `components/store/BudgetPicker.tsx` และ `components/store/BudgetPicker.test.tsx` ตรวจ `lib/productSearch.test.ts` และ `lib/useCompare.test.ts`

**ข้อมูลเข้าและออก** คง `searchProducts(items, filters, cond, sortBy)`, `deriveFacets`, `ProductFilters`, `useCompare()`, `detailHref(id)` และ `returnTo` เดิม ตัวเลือกงบใช้ `InstInfo` จาก `buildInstLookup` เปิดตัวช่วยเดียวกันจากหน้าแรกและหน้าเลือกสินค้า

- [x] 03.1 ใช้แคตตาล็อกจำลองที่มีมือสองรุ่นเดียวกัน 2 เครื่อง ราคา 21,900 เกรด A แบต 94% ความจุ 128GB และราคา 20,900 เกรด B แบต 79% ความจุ 256GB ทดสอบช่องค้นหา เมนูแนะนำสูงสุด 6 ผลลัพธ์ และปุ่มล้าง
- [x] 03.2 ใช้ตัวกรองจริงและลองค่าขอบเขตในเทสต์ที่โหลดข้อมูลดังกล่าว ตรวจว่าได้เครื่องเกรด A หนึ่งเครื่องและหายไปเมื่อลดงบเพียงบาทเดียว

```ts
const filters = {
  ...emptyFilters(), query: "iPhone 16", model: "iPhone 16", grade: "A",
  storages: ["128GB", "256GB"], battery: "gte90" as const, maxPrice: 21900
}
expect(searchProducts(items, filters, "SECOND_HAND", "model-asc")).toHaveLength(1)
expect(searchProducts(items, { ...filters, maxPrice: 21899 }, "SECOND_HAND", "model-asc")).toHaveLength(0)
```

- [x] 03.3 จัดหน้าคอมเป็นแผงตัวกรองด้านซ้ายและการ์ดแนวนอนสองคอลัมน์ หน้าจอเล็กใช้ปุ่มเปิดตัวกรองและแถวเดียวต่อสินค้า ปุ่ม “ดูผลลัพธ์” ปิดแผงแล้วคืนโฟกัส แสดงเงื่อนไขที่ใช้อยู่พร้อมล้างแยกรายการ ไม่ให้เมนูแนะนำบังปุ่มกรองเมื่อยืนยันหรือกด Escape
- [x] 03.4 ตรวจการเลือกหลายความจุแบบ OR สลับมือหนึ่ง มือสอง อุปกรณ์เสริม และเปลี่ยนการเรียงตามตัวเลือกเดิมในหมวดนั้น คงเงื่อนไขสต็อก จองแล้ว ขายแล้ว ราคาโปร และการจับคู่รีวิวด้วย variantId ก่อนชื่อ ตรวจย้อนกลับจากรายละเอียดแล้วหมวดและลำดับยังถูกต้อง
- [x] 03.5 เพิ่ม BudgetPicker โดยรับคู่ `{ down, monthly }` ของรายการที่แสดงแผนได้จากข้อมูลเดิม หน้าแรกเก็บแคตตาล็อกเต็มแยกจากการแสดง 4 รายการ ไม่ดึงข้อมูลใหม่ทุกครั้งที่เลื่อนงบ คงการใช้งานค้นหาปกติได้หากโหลดตารางผ่อนไม่สำเร็จ

```ts
const withinBudget = (plan: InstInfo | null | undefined, deposit: number, month: number) =>
  plan?.down != null && plan.monthly != null && plan.down <= deposit && plan.monthly <= month
```

- [x] 03.6 ทดสอบเกณฑ์ทั้งสองพร้อมกัน ราคาไม่เกินรวมค่าเท่ากัน ไม่มีแผนไม่เข้าเกณฑ์ ปุ่มรีเซ็ตต้องคืนค่าตั้งต้น ตรวจเพิ่ม 2 และ 3 เครื่อง เปิดเปรียบเทียบ ลองเพิ่มเครื่องที่ 4 ต้องปฏิเสธและคงรายการเดิม ถอดและล้างได้
- [x] 03.7 รัน `node_modules/.bin/vitest run lib/productSearch.test.ts lib/useCompare.test.ts components/store/BudgetPicker.test.tsx` บันทึกภาพเมื่อเปิดตัวกรองและเมื่อไม่พบผลลัพธ์ก่อน commit `feat(storefront): adapt catalog and budget picker for B`

### ผลตรวจ Session 03 บน Next.js วันที่ 22 ธ.ค. 2569

[ก่อนปรับ](session-03/before.png) · [หน้าจอคอม](session-03/desktop.png) · [มือถือ](session-03/mobile.png) · [คำแนะนำ](session-03/search.png) · [ตัวกรอง](session-03/filters.png) · [จอเตี้ย](session-03/short.png) · [ไม่พบสินค้า](session-03/empty.png) · [เลือกตามงบ](session-03/budget.png) · [แถบเทียบ](session-03/tray.png) · [ตารางคอม](session-03/compare.png) · [ตารางมือถือ](session-03/compare-mobile.png)

- ก่อนปรับ กด Escape แล้วยังแสดงคำแนะนำ 6 รายการ กรณีทดสอบราคา 21,900 และ 21,899 บาทได้ 1 และ 0 เครื่องตามลำดับ เก็บกรณีนี้ใน `lib/productSearch.test.ts` การทดสอบคำแนะนำล้มเหลวก่อนเพิ่ม `catalogSuggestions` ใน `lib/productSearch.ts`
- ปรับ `app/products/page.tsx`, `components/ProductFilterPanel.tsx` เพิ่ม `components/store/CatalogSearch.tsx` และ `Catalog.module.css` ใช้ตัวกรองเดิม ค้นหาไอโฟน16 และ iPhone16 ได้ ยืนยันหรือปิดคำแนะนำด้วยคีย์บอร์ดได้ เลือกความจุพร้อมกัน ล้างแยกเงื่อนไข และคืนโฟกัสเมื่อปิดแผงได้ ทดสอบครบ 3 หมวดและการเรียงทุกค่า ใช้ replaceState เพื่อซิงก์ URL ทันทีเมื่อสลับเร็ว ลิงก์กลับจากรายละเอียดคืนหมวดและการเรียงตามเดิม
- ปรับ `components/Navbar.tsx` และ `components/store/StorefrontNav.module.css` ให้ปุ่มค้นหาพาไปช่องเดียวในหน้าสินค้า แยกปุ่มถูกใจ เทียบ และรีวิวจากลิงก์รายละเอียด เพิ่มจุดเลื่อนใน `components/ProductReviews.tsx` ตรวจการจับคู่รหัสตัวเลือกรุ่นก่อนใช้ชื่อ และเปิดรีวิวเมื่อโหลดข้อมูลเสร็จ
- ใช้ `components/store/BudgetPicker.tsx` ร่วมกับหน้าแรกที่เชื่อมไว้ใน Session 02 เลื่อนหรือพิมพ์จำนวนบาทได้ จากทั้งหมด 7 รายการ ค่าเริ่มต้นพบ 6 ปรับเพดานพบ 7 ลดเหลือ 0 และรีเซ็ตกลับเป็น 6 โดยไม่ขอข้อมูลซ้ำ ทดสอบคู่ 9,900 และ 3,590 บาท พบ iPhone 17 Pro Max เมื่อลดเพดานด้านใดด้านหนึ่งลง 1 บาทรุ่นนี้หายไป ใช้แผนเริ่มต้นจาก `buildInstLookup` เดิม
- ปรับ `components/CompareBar.tsx`, `app/compare/page.tsx`, `components/store/Compare.module.css`, `app/globals.css` และ `components/FloatingActions.tsx` ทดสอบเลือก 1 เครื่องยังเปิดไม่ได้ เลือก 2–3 เครื่องได้ ปฏิเสธเครื่องที่ 4 โดยไม่เปลี่ยนรหัสเดิม ถอดทีละรายการ รีโหลดในแท็บเดิมและล้างทั้งหมดได้ ผู้เยี่ยมชมไปหน้าเข้าสู่ระบบพร้อมปลายทาง /compare
- Vitest ผ่าน 45 ข้อตามชุดที่กำหนด รวมอยู่ใน 261 ข้อจาก 27 ไฟล์ที่ผ่านในการตรวจซ้ำ ESLint ไฟล์ที่เปลี่ยนและ TypeScript ผ่าน ตรวจหน้าสินค้าด้วย Playwright บน Chrome และ WebKit ครบ 14 ความกว้างตามแผน ไม่พบหน้าล้นแนวนอน ตรวจจอ 320 × 460 กับขนาดตัวอักษรราก 125% เพิ่มเติม ใช้คีย์บอร์ดและลดการเคลื่อนไหวในเบราว์เซอร์จำลอง ยังไม่ได้ตรวจบนโทรศัพท์จริง
- ใช้ Next.js และ Spring Boot ในเครื่องกับข้อมูลสมมติ ทดสอบตารางสมาชิกด้วยสถานะสมาชิกจำลองในเบราว์เซอร์และข้อมูลจาก API ทดสอบ จำลองอุปกรณ์เสริม โปรโมชั่น การจอง มัดจำ ขายแล้ว รีวิว และแผนผ่อนที่ตอบ HTTP 503 แยกใน Playwright ยังค้นหาและกรองได้ ไม่ได้ยืนยันตัวตนด้วยบัญชีจริง เปิดระบบชำระเงิน ส่งแบบฟอร์ม ทำธุรกรรม หรือเชื่อม Supabase

## Session 04 · รายละเอียดเครื่องและ Auto Calculate

**ไฟล์** แก้ `app/products/[id]/page.tsx`, `components/InstallmentBox.tsx`, `components/service/InstallmentRequestDialog.tsx` และ `app/installments/page.tsx` สร้าง `components/store/PlanPreview.tsx` และ `components/InstallmentBox.storefront.test.tsx` ตรวจ `lib/installment.test.ts` กับ `components/InstallmentBox.promo.test.ts`

**ข้อมูลเข้าและออก** ยังคงใช้ `InstallmentInfo`, `price={effPrice}`, `onConfirm(selection: InstallmentSelection)` และ `installmentSnapshot` ของรายละเอียดเดิม ข้อมูลชื่อแผน ดาวน์ เดือน และค่างวดต้องมาจากการเลือกครั้งสุดท้าย

- [x] 04.1 เพิ่มกรณีทดสอบแผนตัวอย่างใน `lib/installment.test.ts` เพื่อกำหนดค่าคาดหวังก่อนปรับหน้าจอ และเพิ่มการตรวจว่าช่องแก้ไขแสดงตั้งแต่แรกเมื่อ `range` ใช้งานได้

```ts
it.each([[9900, 3590, 52980], [10000, 3582, 52984], [21900, 2590, 52980]])(
  "ดาวน์ %i ได้ค่างวด %i และรวม %i", (down, monthly, total) => {
    const range = downRange(48900, 9900, { months: 12, monthly: 3590 })
    expect(range).toEqual({ min: 9900, max: 34230 })
    const used = effectiveDown(down, range, 9900)
    const quote = monthlyForDown(3590, 12, 9900, used)
    expect(quote).toBe(monthly)
    expect(contractTotal(used, quote, 12)).toBe(total)
  }
)
```

- [x] 04.2 จัดรายละเอียดให้เห็นราคาสด รีวิวรุ่น ความจุ สี เกรด สภาพ สต็อก การรับประกัน และแผนผ่อน แสดงช่องแก้ไขตั้งแต่แรกด้วย `const [editing, setEditing] = useState(true)` ใน InstallmentBox โดยยังคง `editing && range` และปุ่มย่อ ใช้ `total` ที่คอมโพเนนต์คำนวณแล้วใน `<output aria-live="polite">{baht(total)}</output>` เมื่อยอดครบ
- [x] 04.3 คงดาวน์เฉพาะงวดก่อนดาวน์แผน คงเพดาน 70% ปัดลงหลักสิบพร้อมเพดานตามงวด ค่างวดอย่างต่ำ 1 บาท ช่วงเพิ่มต่ำกว่า 500 บาทไม่เปิดแก้ คง `stepDown` ตามกฎการขยับเดิมและ `quickDowns` อย่าแทนที่ด้วยการบวก 500 ตรง ๆ
- [x] 04.4 ตรวจกรอกว่าง 0 ต่ำกว่าขั้นต่ำ สูงกว่าเพดาน ค่าไม่ลงตัว Enter และ blur สลับงวด/แผน/ความจุ/รุ่นและโปรโมชั่น ตรวจสรุปราคาเดิมเทียบโปร ตัวอย่างดาวน์ 10,000 ต้องอธิบายส่วนต่าง 4 บาท แยกคำว่า “ผ่อนเริ่ม” ออกจาก “ยอดที่คุณเลือก” ในแถบล่าง
- [x] 04.5 แยกการแสดง PlanPreview ในหน้าวิธีผ่อนโดยใช้ InstallmentBox ชุดเดียวกัน ถ้าต้องส่งต่อให้เก็บเฉพาะรหัสรายการ รหัสตัวเลือก แผน จำนวนเดือน และดาวน์ที่ต้องการในแท็บ ตรวจซ้ำกับแผนที่โหลดใหม่ก่อนใช้ ล้างตัวเลือกที่หมดอายุหรือคนละเครื่อง ห้ามเชื่อราคาและค่างวดจาก URL ห้ามเก็บ IMEI บัตร หรือข้อมูลผู้ใช้ในการคืนสถานะ
- [x] 04.6 ตรวจเส้นทางกดยืนยัน รับ `planLabel`, `downPayment`, `months`, `monthly` ใน dialog และไม่แก้รุ่นที่ล็อกไว้ ตรวจแผนไม่มีข้อมูล/ไม่มีงวด, อุปกรณ์เสริม และ `installmentSnapshot(null)` เฉพาะกรณีที่เว็บจริงอนุญาต คงทางเลือกซื้อสด LINE และ checkout ตามสวิตช์เดิม
- [x] 04.7 รัน `node_modules/.bin/vitest run lib/installment.test.ts components/InstallmentBox.promo.test.ts components/InstallmentBox.storefront.test.tsx lib/serviceRequest.test.ts` บันทึกคู่ค่าหน้าเครื่องกับหน้ายืนยัน ตรวจ 7 เครื่อง × 7 ค่า ได้แก่ ว่าง, 0, ฐาน + 1, ฐาน + 101, ฐาน + 1,200, 21,900 และ 999,999 ในข้อมูลจำลองของ Next.js แล้ว commit `feat(storefront): show editable down payment and retain selected quote`

### ผลตรวจ Session 04 บน Next.js วันที่ 22 ธ.ค. 2569

[ก่อนปรับ](session-04/before.png) · [หน้าจอคอม](session-04/desktop.png) · [มือถือ](session-04/mobile.png) · [กรอกดาวน์](session-04/quote.png) · [หน้าต่างยืนยัน](session-04/confirm.png) · [หน้าวิธีผ่อน](session-04/preview.png) · [กลับมาเลือกเครื่อง](session-04/return.png) · [จอเตี้ย](session-04/short.png)

- ก่อนแก้ ช่องกรอกไม่ปรากฏจนกดเพิ่มดาวน์ ยอดรวมของแผนตั้งต้นยังไม่มีช่องแสดงเฉพาะ ทดสอบก่อนปรับแล้วพบ 2 ข้อไม่ผ่าน เมื่อเปิดแก้เองแล้วใส่ 10,000 บาท สูตรเดิมได้ค่างวด 3,582 และยอดรวม 52,984 บาท
- ปรับ `app/products/[id]/page.tsx`, `components/ProductReviews.tsx`, `components/store/Detail.module.css` และ `app/globals.css` ให้เลือกตัวเลือกจากรหัสจริง เปลี่ยนรูปและราคาตามตัวเลือก เก็บลิงก์กลับหมวดและลำดับเดิม แสดงรีวิวรุ่นเมื่อมีข้อมูลและลิงก์รีวิวร้านเมื่อไม่มี แยกยอดที่เลือกกับผ่อนเริ่มในแถบมือถือ
- ปรับ `components/InstallmentBox.tsx` และ `components/service/InstallmentRequestDialog.tsx` เพิ่ม `components/store/Plan.module.css`, `lib/planChoice.ts` และ `lib/useProductPlan.ts` ใช้ฟังก์ชันเดิมใน `lib/installment.ts` คงดาวน์รายงวดก่อนดาวน์แผน เพดานปัดลงหลักสิบและช่วงขั้นต่ำ 500 บาท ใช้หน้าต่างยืนยันที่ล็อกเครื่องและส่ง snapshot เดิมเข้าฟอร์ม
- เชื่อม `app/installments/page.tsx` กับ `components/store/PlanPreview.tsx` และตัวคำนวณเดียวกับรายละเอียด ใช้ sessionStorage ในแท็บเดิม กำหนดอายุ 30 นาทีสำหรับรหัสเครื่อง ตัวเลือก แผน งวด และดาวน์ที่กรอก ตรวจซ้ำกับแผนที่โหลดใหม่ ไม่บันทึกราคา ค่างวด IMEI บัตร หรือข้อมูลบุคคลในการคืนแผน เปลี่ยนเครื่องหรือเจอแผนไม่ตรงจะกลับค่าเริ่มต้น
- ตัวอย่างจากข้อมูลจำลอง iPhone 17 Pro Max 256GB ราคา 48,900 บาท งวด 12 เดือน ช่วงดาวน์ 9,900–34,230 บาท ตรวจยอดทั้งหน้าสินค้าและหน้าต่างยืนยัน

| ดาวน์ | ค่างวดต่อเดือน | ยอดรวม | ผลต่างจากแผนตั้งต้น |
|---:|---:|---:|---:|
| 9,900 | 3,590 | 52,980 | 0 |
| 10,000 | 3,582 | 52,984 | 4 บาทจากการปัดค่างวดขึ้น |
| 21,900 | 2,590 | 52,980 | 0 |

- ตรวจ 512GB เปลี่ยนสี แผน และงวด 10 เดือน ปรับดาวน์ในหน้าวิธีผ่อนเป็น 17,500 บาท กลับหน้าสินค้าได้ 4,360 บาท × 10 เดือน รวม 61,100 บาท ทดสอบปุ่มบวก ลบ ย่อ เปิดซ้ำ Enter ออกจากช่อง และการย้อนกลับไปหน้าสินค้า
- เพิ่ม `lib/installment.test.ts` และ `components/InstallmentBox.storefront.test.tsx` ชุด Session 04 ผ่าน 67 ข้อ รวมอยู่ในชุดตรวจซ้ำที่ผ่าน 278 ข้อจาก 28 ไฟล์ TypeScript และ ESLint ผ่าน ตรวจ 7 เครื่อง × 7 ค่าเทียบหน้าต่างยืนยัน ผ่าน 49 กรณีต่อเบราว์เซอร์ ทั้ง Chrome และ WebKit ตรวจ 14 ความกว้างทั้งสองหน้า ไม่พบหน้าล้นแนวนอน ตรวจเพิ่มจอจำลอง 320 × 450 ขยายขนาดอักษรราก 125% และลดการเคลื่อนไหว
- ใช้ Next.js และ Spring Boot ในเครื่องกับ Stock จำลอง 7 รายการ เพิ่มตัวเลือกในชุดทดสอบชั่วคราวสำหรับ 17 Pro Max สองสี สองความจุ สี Silver ไม่มีรูปจึงแสดงข้อความกำกับ ไม่มีข้อมูลจำลองฝังในหน้าร้าน จำลองโปรเฉพาะสี การตอบช้า ราคาที่เปลี่ยน แผนหมดอายุ HTTP 503 ไม่มีแผน มีเฉพาะดาวน์ เครื่องขายแล้ว และอุปกรณ์เสริมใน Playwright ทดสอบสมาชิกผ่านสถานะจำลอง ตรวจข้อความและฟอร์มล็อกรุ่น ไม่ทดสอบการส่งคำขอ การอัปโหลด การชำระเงินหรือเปิด LINE จริง ไม่เปลี่ยนสวิตช์ checkout ไม่เชื่อม Supabase และยังไม่ได้ตรวจบนโทรศัพท์จริง

## Session 05 · ขายเครื่อง ผ่อนบอลลูน และคำขอผ่อน

**ไฟล์** แก้ `app/sell/page.tsx`, `app/trade-in/page.tsx`, `app/services/page.tsx`, `components/service/ServiceHero.tsx`, `components/service/ServiceRequestForm.tsx`, `components/service/PhotoUploader.tsx` และ `components/service/IdCardUpload.tsx` เฉพาะการแสดงผล ตรวจ `lib/services.test.ts`, `lib/tradeIn.test.ts` และ `lib/serviceRequest.test.ts`

**ข้อมูลเข้าและออก** ใช้ `ServicesFromQuery`, `parseServices`, `toggleService`, `validateServiceRequest`, `buildSubmitData` และ `buildSubmitFormData` เดิม ไม่แก้ `components/service/useServiceSubmit.ts` หรือเปลี่ยนหมายเลขบัญชี LINE

- [x] 05.1 ตรวจเงื่อนไขก่อนเปลี่ยน UI และบันทึกหัวข้อ ข้อความ ชื่อช่อง และชนิด input ของทุกสถานะด้วยข้อมูลสมมติ

```ts
expect(parseServices("SELL,BALLOON,INSTALLMENT")).toEqual(["SELL", "INSTALLMENT"])
expect(toggleService(["SELL"], "BALLOON")).toEqual(["BALLOON"])
expect(toggleService(["BALLOON"], "SELL")).toEqual(["SELL"])
```

- [x] 05.2 หน้า `/sell` ใช้ `<ServiceRequestForm initialServices={["SELL"]} />` คงรุ่น ความจุ สี สุขภาพแบต สภาพตัวเครื่อง หน้าจอ ปัญหา ราคาประเมิน ช่องติดต่อและที่อยู่ ตรวจผลเมื่อราคาไม่พร้อม และให้ข้อผิดพลาดอยู่ใกล้ข้อมูลที่ขาด
- [x] 05.3 แสดงจำนวนรูปและมุมที่ขาดจาก `PHOTO_SLOTS` กับ `missingRequiredSlots` เท่านั้น ขายเครื่องต้องมีหน้า หลัง ขอบ หน้าจอ และอย่างน้อยอีกหนึ่งภาพ รวม 5–10 รูป JPEG, PNG หรือ WebP ตรวจ 10 MiB ต่อไฟล์หลังบีบและรวมไม่เกิน 25 MiB ตามตัวตรวจเดิม ห้ามนำกฎ 5 รูปไปบังคับบอลลูน
- [x] 05.4 หน้า `/trade-in` คง `SCREEN_VIA_LINE` และเงื่อนไข `{SCREEN_VIA_LINE ? <LineScreening /> : <ServiceRequestForm initialServices={["BALLOON"]} />}` คงข้อความ 3 ขั้นตอน เพิ่มเพื่อนและข้อความเริ่มต้นจาก `EXCHANGE_SCREENING_URL`, `EXCHANGE_LINE_ADD_FRIEND_URL`, `EXCHANGE_START_MESSAGE` ทดสอบเส้นทางแบบฟอร์มด้วย `/services?s=BALLOON` และจำลองโหมดปิดคัดกรองแยกต่างหาก
- [x] 05.5 ตรวจผู้เยี่ยมชม สมาชิกโปรไฟล์ไม่ครบ และสมาชิกครบ การผ่อนต้องมีรุ่น บัตร และความยินยอม รักษาการรวมบริการตามเดิม ทดสอบขายพร้อมผ่อน บอลลูนพร้อมผ่อน และการสลับบริการโดยไม่ส่งข้อมูลของบริการที่ยกเลิก ใช้ไฟล์จำลองในหน่วยความจำเท่านั้น
- [x] 05.6 ตรวจ FormData ใน mock ทั้งก่อนและหลัง รวมลำดับช่องรูป ค่าแผน ป้องกันส่งซ้ำ สถานะสำเร็จและล้มเหลว ใช้ผลตอบกลับจำลอง `MATCHED`, `ADJUSTED`, `UNVERIFIED`, `NONE` ตรวจสรุปด้วย `savedInstallment` รัน `node_modules/.bin/vitest run lib/services.test.ts lib/tradeIn.test.ts lib/serviceRequest.test.ts` แล้ว commit `feat(storefront): align service pages and forms with B`


### ผลตรวจ Session 05 บน Next.js วันที่ 22 ธ.ค. 2569

| จุดตรวจ | ก่อนปรับ | ผลหลังปรับ |
|---|---|---|
| วิธีผ่อน | [การคำนวณ](session-05/before-plans.png) | [เลือกแผนหรือพิมพ์รุ่นเอง](session-05/plans1366.png) · [ขั้นตอนและเอกสาร](session-05/guide1366.png) |
| คำขอ | [บริการเดิม](session-05/before.png) | [สมาชิก](session-05/form1366.png) · [มือถือ](session-05/form390.png) · [ผู้เยี่ยมชม](session-05/guest.png) |
| กรอกข้อมูล | แจ้งด้วย toast | [ระบุช่องที่ขาด](session-05/invalid.png) · [บัตร ความยินยอม และข้อมูลติดต่อ](session-05/id390.png) |
| แผนจากหน้าสินค้า | ใช้ยอดที่เลือกก่อนส่ง | [ข้อมูลก่อนส่ง](session-05/chain.png) · [เมื่อร้านปรับยอดในผลจำลอง](session-05/adjusted.png) |
| บริการร่วม | ฟอร์มเดียวกัน | [ขายเครื่อง](session-05/sell1366.png) · [คัดกรองผ่อนบอลลูน](session-05/line1366.png) |

- แก้หน้าใน `app/installments`, `app/services`, `app/sell`, `app/trade-in` และส่วนแสดงผลใน `components/store/PlanPreview.tsx`, `Plan.module.css`, `components/service` ใช้ภาพที่อยู่ใน public ของร้าน คงการคัดกรอง LINE แยกจากแบบฟอร์มบอลลูน ทดสอบปิดสวิตช์ด้วยการ render สำเนาในหน่วยความจำ
- `lib/serviceRequest.ts` และ `lib/tradeIn.ts` คืนตำแหน่งช่องที่ตรวจไม่ผ่านควบคู่กับข้อความเดิม ฟังก์ชัน validate เดิมยังคืนข้อความหรือ null ตามเดิม ไม่เปลี่ยนสูตรผ่อน การประเมินราคา ตัวสร้าง multipart, `useServiceSubmit` หรือปลายทาง LINE
- กรอก 21,900 บาทใน /installments ผ่านหน้าสินค้าไปถึงกล่องยื่นผ่อน iPhone 17 Pro Max 256GB ได้ 2,590 บาท × 12 รวม 52,980 บาท ปุ่มยื่นผ่อนโดยระบุรุ่นเองเข้า /services?s=INSTALLMENT ไม่มีราคาแผนติดไปด้วย
- ทดสอบเทียบ JSON ใน multipart ชื่อส่วนไฟล์ และข้อความ LINE ก่อนและหลังด้วยข้อมูลสมมติ ตัดเฉพาะ UUID ที่สุ่มแต่ละครั้ง ตรวจ 503 แล้วลองซ้ำใช้รหัสเดิม การกดสองครั้งส่งครั้งเดียว ผลจำลอง MATCHED, ADJUSTED, UNVERIFIED และ NONE ตรงกัน เมื่อร้านปรับเป็น 2,610 บาท × 12 แสดงยอดรวม 53,220 บาทแทนยอดเก่า
- ตรวจผู้เยี่ยมชมและสมาชิกโปรไฟล์ไม่ครบ เห็นทางไปเข้าสู่ระบบหรือเติมข้อมูลพร้อม redirect สมาชิกจำลองกรอกข้อมูล แก้เบอร์ เลือกที่อยู่ ลบและแนบรูปใหม่ ตรวจรุ่นและยินยอม สลับขายเครื่องกับบอลลูนขณะเลือกผ่อน ทดสอบการไม่ส่งไฟล์บริการที่ยกเลิก รวมถึงลำดับรูปและบัตรแยกใน `lib/serviceRequest.test.ts`
- เพิ่ม `components/service/Request.test.tsx` รวมชุดทดสอบอัตโนมัติผ่าน 416 ข้อใน 48 ไฟล์ ตรวจ TypeScript และ ESLint ไฟล์ที่แก้ผ่าน ตรวจ Chrome และ WebKit ตาม 14 ความกว้างของสเปกทั้งหน้าผ่อน ฟอร์มเดี่ยว ฟอร์มร่วม ขายเครื่อง คัดกรองบอลลูน ฟอร์มบอลลูน และกล่องยื่นจากหน้าสินค้า ไม่พบหน้าล้นแนวนอน ตรวจจอจำลอง 320 × 450 ตัวอักษรราก 125% พร้อมโหมดลดการเคลื่อนไหว
- ใช้ Next.js dev และ Spring Boot ในเครื่อง ต่อ PostgreSQL แยกกับ Stock จำลอง การทดสอบคำขอดัก multipart ในเบราว์เซอร์ ใช้ไฟล์จำลองและผล API จำลอง ไม่บันทึกคำขอจริง ไม่ส่งรูปหรือข้อความไป LINE ไม่เชื่อม Supabase และยังไม่ได้ทดสอบด้วยบัญชีหรือโทรศัพท์จริง

## Session 06 · รีวิว ติดต่อ และตรวจรับข้ามหน้า

**ไฟล์** แก้ `app/reviews/page.tsx`, `components/reviews/ReviewPhotos.tsx`, `components/reviews/SocialReviewsSection.tsx`, `components/reviews/SocialReviewsWall.tsx`, `components/reviews/StoreReviews.tsx`, `components/ProductReviews.tsx`, `app/contact/page.tsx` และ `components/Footer.tsx` ตามความจำเป็น บันทึกผลใน `docs/superpowers/plans/2026-12-22-ddmobile-storefront-b.md`

**ข้อมูลเข้าและออก** แยก `chatReviews`, ข้อมูล Facebook และคะแนนผู้ซื้อจากระบบเดิม คง anchor `#photos`, `#facebook`, `#verified` และพฤติกรรมข้อมูลจาก API ของแต่ละส่วน

- [x] 06.1 ตรวจลิงก์หน้ารีวิวก่อนแก้ รวมกรณี URL ที่เปิดตรงจากหน้าแรก

```ts
for (const id of ["photos", "facebook", "verified"]) {
  await expect(page.locator('a[href="#' + id + '"]').first()).toBeVisible()
  await expect(page.locator("#" + id)).toHaveCount(1)
}
```

- [x] 06.2 แสดงภาพลูกค้าครบ 32 ภาพที่ปิดข้อมูลแล้ว คงตัวดูภาพและการปิดด้วย Escape ตัวกรองเดิม การโหลดเพิ่ม รูปขยาย คะแนนและแหล่งที่มา ห้ามนำยอดตัวอย่างมาเติมเมื่อข้อมูลว่าง หากไม่มีข้อมูลจับคู่รุ่นให้ลิงก์ไปยังรีวิวร้านโดยไม่แสดงว่าเป็นรีวิวรุ่นนั้น
- [x] 06.3 ตรวจ `/contact` ข้อมูลร้าน แผนที่ สาขา ช่องทางสังคม LINE และเบอร์โทรกับ `lib/contact.ts` ตรวจ footer ปุ่มตั้งค่าคุกกี้ นโยบาย และหน้าแจ้งชำระเงินตามต้นฉบับ ดู href โดยไม่ติดต่อจริง
- [x] 06.4 รัน `node_modules/.bin/vitest run lib/reviews.test.ts lib/reviewPhotos.test.ts lib/socialReviews.test.ts lib/contact.test.ts` และชุดเดิม 13 ไฟล์ด้านบน ตามด้วยเทสต์ใหม่ทุก Session ตรวจ TypeScript กับ ESLint เฉพาะไฟล์ที่แก้ แยกผลเดิมออกจากข้อผิดพลาดใหม่
- [x] 06.5 ตรวจความกว้างทั้งหมดตามข้อกำหนดใน Chromium และ WebKit เลื่อนถึงท้ายแบบฟอร์ม แป้นพิมพ์ต้องไม่ปิดช่องที่โฟกัส เมนูล่าง ปุ่มลอยและแถบเทียบต้องไม่ทับปุ่มยืนยัน ตรวจ Tab, Escape, การคืนโฟกัส และ reduced motion
- [x] 06.6 ตรวจเส้นทางรับงานในตาราง บันทึกสถานะจริงกับข้อจำกัด เก็บภาพหลักฐานโดยไม่มีข้อมูลส่วนบุคคล ตรวจ `git diff --check` และรายชื่อไฟล์ใน `git diff --name-only 3a3c014...HEAD` แล้ว commit `feat(storefront): finish B reviews and contact with regression evidence`

| เส้นทางทดสอบ | ผลที่ต้องได้ |
|---|---|
| หน้าแรก → เลือกบริการมือสอง → กรอง → รายละเอียด → กลับ | หมวดและการเรียงเดิมไม่หาย สินค้าตรงกับ ID ที่เลือก |
| หน้าแรก → งบ → เครื่อง → ดาวน์ 21,900 → ยืนยัน | ข้อมูลจำลอง iPhone 17 Pro Max ราคา 48,900 แผน 12 เดือน แสดง 2,590 ต่อเดือน รวม 52,980 ในทุกจุดที่แสดงยอดเลือก |
| มือหนึ่ง → เปลี่ยนสีหรือความจุ → สลับแผน | ไม่ใช้แผนจากเครื่องก่อน คำขอตรงรุ่นและยอดล่าสุด |
| สินค้าจองแล้วหรือขายแล้ว → รายละเอียด | ไม่เปิดปุ่มสั่งที่เงื่อนไขเดิมปิดไว้ |
| ขายเครื่อง → เพิ่มภาพ 4 รูป → เพิ่มเป็น 5 → ลบมุมบังคับ | แจ้งจำนวนขั้นต่ำและมุมที่ขาดแยกกันตาม validation |
| บอลลูน → คัดกรอง และบริการรวม → แบบฟอร์ม | OA และข้อความถูกชุด แบบฟอร์มไม่ตัดช่องหรือบังคับรูปตามกฎขายเครื่อง |
| ภาพรีวิว → Facebook → ผู้ซื้อ → ติดต่อ | ลิงก์ตรงส่วน รูปและคะแนนแยกแหล่ง เปิดและปิดตัวดูได้ |
| /admin, /p/[slug], /links, /payment-notice, /review/[token] | ไม่มีแถบร้านบนหน้าที่เดิมซ่อนไว้ และลิงก์ขอรีวิวไม่มีหน้าต่างเลือกบริการ |

**เกณฑ์การรวมงาน** หากสูตร ยอดที่ส่งต่อ เงื่อนไขสมาชิก การเปิดขาย ปลายทาง หรือช่องบังคับต่างจากฐาน ให้หยุดรวมเฉพาะส่วนที่พบปัญหาและแก้ก่อน ตรวจย้อนกลับทีละ commit บนสาขาทดสอบ หลีกเลี่ยงการรีเซ็ตงานอื่น ไม่ push, merge หรือ deploy อัตโนมัติ

### ผลตรวจ Session 06 บน Next.js วันที่ 22 ธ.ค. 2569

| หน้า | ก่อนแก้ | แบบ B บนคอมพิวเตอร์ | แบบ B บนมือถือ |
|---|---|---|---|
| รีวิวลูกค้า | [ภาพเดิม](session-06/before-reviews.png) | [อัลบั้มและทางลัด](session-06/reviews1366.png) | [อัลบั้ม](session-06/reviews390.png) · [คะแนนจากข้อมูลจำลอง](session-06/verified-sample.png) |
| ติดต่อเรา | [ภาพเดิม](session-06/before-contact.png) | [ช่องทางติดต่อและหน้าร้าน](session-06/contact1366.png) | [ทางลัดติดต่อ](session-06/contact390.png) |

**รีวิวลูกค้า**

- ภาพแชทที่ปิดข้อมูลแล้ว 32 ภาพเปิดได้ก่อน API ตอบ และต่อท้ายด้วยรูปที่เปิดแสดงจากระบบ คงแถบเลื่อนหน้าแรกและลิงก์จากหน้าสินค้า กรณีไม่มีรีวิวที่จับคู่รุ่นให้ไปดูภาพรีวิวร้าน
- ตรวจลิงก์ตรงและการกดสลับ #photos, #facebook, #verified รูปที่ 32 การขยายทั้งชุด ปุ่มเลื่อน ปุ่มลูกศร Tab, Escape และการคืนโฟกัส ตรวจสถานะโหลด ล้มเหลว ลองใหม่ และข้อมูลว่าง
- ระบบในเครื่องมีรีวิวโซเชียล 15 รายการและยังไม่มีคะแนนผู้ซื้อ ไม่ใช้ยอดโซเชียลคำนวณดาว ตรวจข้อมูลผู้ซื้อจำลองแยกจากรูปจริง รวมการกรองดาว รูป ช่องทาง เรียงล่าสุด เปลี่ยนตัวกรองเร็ว โหลดหน้าถัดไปครั้งละ 10 รายการ ลองใหม่หลัง 503 และสถานะกดมีประโยชน์ก่อนและหลังเข้าสู่ระบบ การกดโหวตใช้ผลจำลองเท่านั้น

**ติดต่อเรา**

- ตรวจปลายทางโทรศัพท์ลูกค้าแยกจากเบอร์บริษัท LINE, Facebook, TikTok, Instagram, นโยบายความเป็นส่วนตัว ประกาศชำระเงิน และปุ่มจัดการคุกกี้ ใช้ส่วนท้ายเดิม คงประวัติ ข้อมูลนิติบุคคลและบริการ รูปประกอบหน้าร้านใช้ SVG จากต้นแบบแบบ B
- ในเครื่องยังไม่มีข้อมูลนำทางหรือรูปจากร้าน จึงให้โทรหรือขอพิกัดทาง LINE ตรวจการแสดงแผนที่ เวลาเปิด จุดสังเกต ที่จอดรถ รูปหน้าร้าน ทีมงาน ช่าง และเส้นทางด้วยข้อมูลจำลองฝั่งเซิร์ฟเวอร์ ไม่ใช้ที่อยู่จดทะเบียนแทนพิกัดหน้าร้าน

**การตรวจข้ามหน้าและขอบเขตการทดสอบ**

- ใช้ Chromium (Chrome) และ WebKit เปิดทั้งสองหน้าที่ความกว้าง 320, 360, 390, 430, 740, 741, 767, 768, 970, 971, 1024, 1151, 1366 และ 1440 พิกเซล เปิดโหมดลดการเคลื่อนไหว ไม่พบหน้าล้นแนวนอน ใช้ผลตรวจฟอร์มและหน้าจอเตี้ยของ Session 05 ร่วมด้วย ยังไม่ได้ทดสอบแป้นพิมพ์บนโทรศัพท์จริง
- ตรวจมือสองไปหน้ารายละเอียดและกลับโดยคงการเรียง ตรวจเลือกตามงบถึงกล่องยืนยันของ iPhone 17 Pro Max ดาวน์ 21,900 บาท ผ่อน 2,590 บาท × 12 รวม 52,980 บาท ตรวจสลับรุ่นย่อย สี ความจุ แผน โปรโมชัน ผลคำนวณเก่าที่ตอบช้า และสินค้าขายแล้วที่ต้องไม่มีปุ่มยื่นผ่อน
- ตรวจซ้ำฟอร์มรวมด้วยรูปจำลอง เมื่อมี 4 รูปเตือนขั้นต่ำ 5 รูป ครบ 5 แล้วลบด้านหน้าระบุมุมที่ขาด สลับขายเครื่องไปบอลลูนขณะเลือกผ่อนได้ คงผลตรวจข้อความและ OA จาก Session 05 ตรวจเมนู /admin, /p/[slug], /links และ /payment-notice ผ่าน Navbar.test.tsx เปิดลิงก์ขอรีวิวด้วย token ทดสอบที่ไม่ถูกต้อง ไม่พบหน้าต่างเลือกบริการ
- Vitest ผ่าน 427 ข้อใน 50 ไฟล์ รวม 11 ข้อใหม่ ตรวจ TypeScript, ESLint เฉพาะไฟล์ที่แก้ และ git diff --check ผ่าน ตรวจรายชื่อไฟล์เทียบฐาน 3a3c014 รวมงานเดิม Session 01–05 ไม่มีการเปลี่ยน API สูตรผ่อน หรือ backend ใน Session 06
- ใช้ Next.js และ Spring Boot ในเครื่องกับ PostgreSQL แยกและ Stock จำลอง ไม่ใช้ Supabase ไม่ส่งคำขอหรือรูปจริง ไม่โทรหรือส่งข้อความออกภายนอก ไม่ push, merge หรือ deploy
