# Handoff: มาตรฐานตาราง/ตัวกรอง, คลังคอมโพเนนต์ และช่องกรอกข้อมูล

วันที่ 12 ธันวาคม 2026 — จาก Claude ถึง Codex

## สถานะ

- งานทั้งหมดในหัวข้อนี้ **ยังไม่ได้ commit** อยู่ใน working tree ของ `D:\project-cps\New\admin-dashboard` สาขา `development` ต่อจาก `fd04ff9` (commit นั้น push แล้ว) ห้าม reset, clean หรือ checkout ทับ
- ผลตรวจล่าสุดกับ working tree ปัจจุบัน: `npx tsc --noEmit -p tsconfig.json` ผ่าน, `pnpm lint` ผ่าน, `pnpm test` 469/469 และ pretest 2/2 ผ่าน
- **ยังไม่ได้รัน** `pnpm build` และ test ของ `cps-api`
- ผลตรวจข้างต้นรันซ้ำหลังเพิ่มและแยกตัวเลือกวันที่ (ข้อ 5) แล้ว ผ่านเหมือนเดิม
- ผู้ใช้สั่ง "commit + push all" ครั้งเดียวสำหรับงานก่อนหน้า (`fd04ff9`) คำสั่งนั้นไม่ครอบคลุมงานในหัวข้อนี้ ให้ถามก่อน commit หรือ push

## กฎที่ต้องทำตาม

อ่าน `AGENTS.md` ก่อนเริ่ม โดยเฉพาะ R0 (ห้ามรัน lint/test/build/typecheck ถ้าผู้ใช้ไม่สั่ง), R2 (อัปเดต AGENTS.md และ `vault/`), R5 (ห้ามเปลี่ยนโครงสร้าง), R6 (ตารางและตัวกรองแบบเดียวกันทั้งระบบ พร้อมหัวข้อคลังคอมโพเนนต์และช่องกรอกข้อมูลที่อยู่ท้าย R6) **ตอบผู้ใช้เป็นภาษาไทยทุกข้อความ**

## ที่ทำ (ยังไม่ commit)

1. **ตัวกรองและ performance:** แถบตัวกรองตารางทุกหน้าเป็นรูปแบบเดียวกันตาม R6 (ค้นหา + ปุ่มสถานะ, ตัวกรองอื่นในลิ้นชัก) และตัด QR data URL ออกจาก payload ของหน้า `/materials` และ `/materials/receiving` รายละเอียดอยู่ใน Recent Changes ของ `AGENTS.md`
2. **คลังคอมโพเนนต์** `/developer/components` (เฉพาะ SUPER_ADMIN): โค้ดอยู่ใน `src/app/(dashboard)/developer/`, `src/components/component-library/`, `src/lib/component-library/` และไอคอนใน `src/lib/menu-icons.ts`
3. **ช่องกรอกข้อมูล:** `src/components/ui/form-field.tsx` (ใหม่), `Input suffix` ใน `ui/input.tsx`, prop `icon` ของ `ui/field-error.tsx`, ตัวอย่าง 10 ไฟล์ในคลังหมวด "ช่องกรอกข้อมูล", เพิ่ม variant `focus-within` ใน `scripts/gen-legacy-color-fallbacks.mjs` แล้วสร้าง `src/app/legacy-color-fallbacks.css` ใหม่
4. **ฐานข้อมูล:** `D:\project-cps\New\cps-api\src\database\migrations\1790600000069-AddComponentLibraryMenu.ts` เพิ่มเมนู "สำหรับนักพัฒนา › คลังคอมโพเนนต์" **รันกับ `cps_db` แล้วเท่านั้น** ยังไม่ได้รันกับ `cps_db_test` หรือที่อื่น

5. **ตัวเลือกวันที่:** `ui/date-picker.tsx`, `ui/date-range-picker.tsx`, `ui/date-time-picker.tsx` (ส่วนร่วม `ui/date-picker-base.tsx`), `ui/calendar.tsx`, `lib/calendar-date.ts`, ตัวอย่างในคลัง และเปลี่ยน `@radix-ui/react-popover` เป็น `^1.1.23` (`package.json`, `pnpm-lock.yaml`) อ่านเหตุผลใน `AGENTS.md` ห้ามอัปเกรด popover ตัวเดียว ช่องวันที่เดิมยังเป็น `input type=date` ยังไม่ได้เปิดตัวเลือกไอคอนเมนู (`menu-icon-picker.tsx` ใช้ Popover เหมือนกัน)

## ตรวจในเบราว์เซอร์แล้ว (localhost:3000, บัญชี SUPER_ADMIN)

- คลังคอมโพเนนต์: ทุกรายการชุดแรก 13 รายการแสดงได้ คัดลอกโค้ด เมนูสถานะ หน้าต่างยืนยัน และช่องสแกนทำงาน
- ช่องกรอก: ฟอร์มตัวอย่างขึ้นข้อความผิดพลาดและโฟกัสช่องแรกที่ผิด, รายการเลือก ช่องติ๊ก ตัวเลือก สวิตช์ ใช้ได้, จอ 375px หน้าไม่ล้น

## ค้าง / ยังไม่ได้ตรวจ

ไม่มีข้อไหนที่ผู้ใช้สั่งให้ทำต่อแล้ว ให้ถามก่อนเริ่มงานใหม่

- **date range แบบใหม่ ลงโค้ดแล้ว:** `ui/date-range-picker.tsx`, `ui/calendar.tsx`, `hooks/use-media-query.ts`, `lib/calendar-date.test.ts` ตรวจในเบราว์เซอร์แล้ว typecheck, lint, test ผ่าน (473 + pretest 2) **ยังไม่ได้รัน build**
- **ตัวกรองขั้นสูงแบบกางลง และเลือก/ล็อกคอลัมน์ตาราง:** ลงโค้ดแล้ว (`ui/filter-panel.tsx`, `ui/column-settings.tsx`, `ui/table.tsx`) tsc, eslint, test (473 + 2) และ build ผ่าน ยังไม่ได้ดูหน้าจริงหลังเข้าระบบ
- ฟอร์มเดิมยังประกอบ Label, ดอกจัน และ FieldError เอง ยังไม่ได้ย้ายมาใช้ `FormField`
- ยังไม่ได้ลองคลังคอมโพเนนต์ด้วยบัญชีที่ไม่ใช่ SUPER_ADMIN และยังไม่ได้ลองปุ่มคัดลอกโค้ดของรายการหมวดช่องกรอก
- ตาราง "ทุกสถานะของช่อง" กว้างกว่ากรอบแสดง ต้องเลื่อนแนวนอน
- เส้นขอบช่องกรอก (#CBD5E1 บนพื้นขาว ราว 1.5:1) ต่ำกว่าเกณฑ์ 3:1 ยังไม่ได้แก้เพราะมีผลทุกช่องในระบบ
- performance: `/material-processing` ดึงประวัติทีละแถว (N+1), `/materials/catalog` โหลดวัสดุทั้งหมดมาฝั่ง client
- `cps-api`: `tsc --noEmit -p tsconfig.json` มี error 140 รายการ ทั้งหมดอยู่ในไฟล์ test (ไม่ได้ตรวจว่ามีมาก่อนหรือไม่) ส่วน `tsc -p tsconfig.build.json` ผ่าน
- รายการค้างจาก handoff ก่อนหน้าด้านล่างยังไม่ได้ทำเพิ่ม

## ระวังใน `cps-api`

- สาขา `develoment` นำ origin อยู่ 2 commit และมีไฟล์แก้ค้างจำนวนมากจากงานก่อน (production defect holds และอื่น ๆ) ที่ไม่ใช่ของรอบนี้ ไฟล์เดียวที่รอบนี้เพิ่มคือ migration 069
- มีโฟลเดอร์ `D/project-cps/New/image/` (รูปที่อัปโหลด) และ `uploads/materials-disbursement/` เป็น untracked อยู่ใน repo **ห้ามใช้ `git add .` หรือ `git add -A`** และห้ามลบโดยไม่ถามผู้ใช้
- API รันใน container `cps-api-api-1` พอร์ต 3001 การแก้ไฟล์ใน `cps-api` ทำให้ watcher รีสตาร์ต หน้าเว็บอาจขึ้น "fetch failed" ชั่วคราว

## สภาพแวดล้อม

- เซสชัน Claude เปิด Next dev ไว้ที่พอร์ต 3000 ตรวจก่อนว่ายังรันอยู่ไหมก่อนเปิดใหม่ (`pnpm dev`)
- แบบบนแคนวาส Claude (ส่วนตัวของผู้ใช้) ถูกลงโค้ดครบแล้ว ไม่จำเป็นต้องเปิดเพื่อทำต่อ

## Skills ที่แนะนำ

`modern-web-guidance` และ `impeccable` สำหรับงาน frontend, `verification-before-completion` ก่อนรายงานว่าเสร็จ

---

# Handoff ก่อนหน้า: ปรับทั้งโปรเจกต์ใช้ shadcn/ui, UX โมดูลคลังวัสดุ และ DataTable กลาง

วันที่ 12 ธันวาคม 2026 — สำหรับ Antigravity และ Claude

## สถานะ

- การปรับทั้งโปรเจกต์ใช้ `shadcn/ui`, หน้า `/materials` และ `/materials/catalog` แบบใหม่ และรูปแบบตารางใหม่ (2026-12-12) commit และ push ขึ้น `origin/development` แล้ว ยังไม่ได้เปิด pull request เข้า `main`; typecheck, lint, test ผ่าน ยังไม่ได้รัน build
## ที่ทำในรอบนี้

- **ปรับทั้งโปรเจกต์ใช้ `shadcn/ui`** (โดยคงธีม Navy Enterprise และฟีเจอร์เฉพาะโรงงานเดิม): เพิ่ม `components.json`, ติดตั้ง `class-variance-authority` + `@radix-ui/react-alert-dialog` + `@radix-ui/react-popover` + `@radix-ui/react-radio-group`, เชื่อม CSS tokens ของ shadcn เข้ากับ Navy Enterprise ใน `src/app/globals.css` (รวม `.on-navy`), อัปเกรด `src/components/ui/*` ทั้งชุดเป็น `cva` + `data-slot` พร้อมเพิ่ม `alert-dialog.tsx`, `popover.tsx`, `radio-group.tsx`, `command.tsx`, `sonner.tsx`, และย้าย native HTML controls (`<input>`, `<table>`, `<button>`, `cmdk`, `sonner`) ทั้งโปรเจกต์มาใช้ `@/components/ui/*`
- ปรับ UX โมดูลคลังวัสดุต่อจาก Antigravity (บทสนทนา `ad70775d…`): ยืนยันก่อนทำรายการสำคัญ, สถานะระหว่างรอ, แท็บในหน้า dashboard วัสดุ และออกแบบหน้า catalog ใหม่
- ตารางที่แบ่งหน้าใช้ `DataTableFooter` จาก `src/components/ui/data-table.tsx` ตัวเดียวกัน (callback หรือ link, เลือกขนาดหน้า, `showPageNumbers`, `note`) อย่าเขียนปุ่ม ก่อนหน้า/ถัดไป เอง
- เก็บรายละเอียดเพิ่มเติมหลังตรวจรีวิว: เพิ่ม `as="h1"` ใน `DataTableHeader` สำหรับ `/materials/catalog`, เพิ่ม keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End` + roving `tabIndex`) ใน `DataTableLineTabs`, แก้แนวหัวคอลัมน์สต็อกใน `material-pc-table.tsx`, ย้ายตาราง raw `<table>` และ `ProductsTable` มาใช้ `<Table>` / `DataTableShell` / `DataTableFooter` กลาง
- รายละเอียดอยู่ใน `vault/การพัฒนาและสถานะการตรวจสอบ.md` (ส่วนวันที่ 12 ธ.ค. 2026)

## ผลตรวจก่อน commit

- `npx tsc --noEmit` ผ่าน, eslint บน `src` ผ่าน, `pnpm test` 469/469 และ pretest 2 รายการผ่าน
- `pnpm build` ผ่าน แต่ล้มหนึ่งครั้งก่อนหน้าโดยไม่ได้เก็บ log สาเหตุไว้ รันซ้ำผ่านโดยไม่แก้โค้ด
- ดูในเบราว์เซอร์ (localhost:3000): footer แสดงที่ทะเบียนวัสดุ, รับเข้า, แปรรูป, หน่วย, รายงานวัสดุ, audit logs, เซสชัน และใบสั่งผลิตสินค้า; console ไม่มี error

## ค้าง / ยังไม่ได้ตรวจ

- ยังไม่ได้ดู footer ของ: dialog ความเคลื่อนไหวสินค้า, หน้า dashboard สินค้า, แผนผลิต, ยอดขาย, รายการแจ้งปัญหา, product lot report, setup wizard (BOM), จ่ายออก, ใบจัดงาน และผู้ใช้ (บางหน้าข้อมูลไม่พอให้แสดง footer)
- ยังไม่ได้เทียบทีละข้อว่าปัญหาใน `.impeccable/critique/2026-12-12T03-27-37Z__src-app-dashboard-materials.md` แก้ครบแล้วหรือไม่
- ยังไม่ได้ตรวจหน้าที่แก้บนมือถือ/แท็บเล็ตในรอบนี้

---

# Handoff ก่อนหน้า: ตรวจและปรับ UI บนมือถือและแท็บเล็ต

วันที่ 10 ธันวาคม 2026 — สำหรับ Antigravity และ Claude

สถานะ git และบริการทดสอบที่ระบุด้านล่างเป็นของวันที่ 10 ธันวาคม ตรวจใหม่ก่อนใช้

## เป้าหมาย

ผู้ใช้ต้องการให้ตรวจและปรับปรุงทุก wizard ทุกหน้า ฟอร์ม และทุกสถานะบนมือถือและแท็บเล็ตจนเสร็จ โดยใช้ฐานข้อมูลทดสอบแยกจากระบบจริง ผู้ใช้สั่งให้รักษาโครงสร้างโปรเจกต์ ห้ามบิดหรือเปลี่ยนโครงสร้าง และอัปเดต vault ทุกครั้งที่เปลี่ยนโปรเจกต์

## เริ่มงาน

1. ทำงานใน `D:\project-cps\New\admin-dashboard` อ่าน `AGENTS.md`, `vault/ภาพรวมโปรเจกต์.md`, `vault/Welcome.md` และบันทึกที่เกี่ยวข้องก่อนแก้ไข รวมทั้งเอกสาร Next.js ใน `node_modules/next/dist/docs/` ตามกฎโปรเจกต์ ใช้ pnpm
2. อ่านและปฏิบัติตาม skills `modern-web-guidance` และ `impeccable` สำหรับงาน frontend ปฏิบัติตาม R0 เรื่องการตรวจและ R2 เรื่องเอกสารใน AGENTS.md
3. Working tree มีการแก้ไขที่ยังไม่ได้ commit หลายไฟล์ และมี `scripts/` ที่กู้คืนมาเป็น untracked: เป็นงานที่มีอยู่แล้ว ห้าม reset, clean หรือทิ้งโดยไม่ตรวจ

## สิ่งที่ตรวจและแก้แล้ว

- ปรับ Dashboard, ตัวกรอง, มุมมองตารางและการ์ด, ฟอร์มรับเข้า, หน้าสิทธิ์, ตัวกรองขาย และฟอร์มอื่นบางส่วน ดู `git diff` และ `vault/การพัฒนาและสถานะการตรวจสอบ.md` เพื่อดูรายละเอียดตามจริง
- Wizard สินค้า: ทดลองกรอกครบ 5 ขั้นบนหน้าจอ 390px และสร้างสินค้าทดสอบ `UX-ISOLATED-001` สำเร็จในฐานแยก เปิดขั้น BOM หลังบันทึกบนมือถือและแท็บเล็ต; ปรับ label ให้สัมพันธ์กับช่องวัตถุดิบ จำนวน การสูญเสีย และหมายเหตุ แต่ยังต้องตรวจผลหลังแก้และทดสอบบันทึก BOM จริง
- ทะเบียนวัสดุ: หลังใช้ source API ปัจจุบัน หน้าเปิดได้ ตรวจ wizard PIPE ขั้น 1–2 บนมือถือ รวม validation ช่องบังคับ บันทึกร่าง และเปิดร่างต่อสำเร็จ ขั้น 3 และการบันทึกจริงยังไม่ได้ตรวจ
- หน้ารับเข้าวัตถุดิบเปิดรายการได้ การตรวจทุกสถานะและทุกขนาดยังไม่ครบ
- `git diff --check` ผ่านโดยมีคำเตือน line ending; อย่าอ้างว่าตรวจทุกหน้าหรือทุกสถานะเสร็จแล้ว

## สภาพแวดล้อมแยก

- PostgreSQL Docker container `cps-ux-isolated-db`, ฐาน `cps_ux_test`, พอร์ต `127.0.0.1:55439`; สร้างจากสำเนาฐานทดสอบ `cps_db_test` ไม่ใช่ฐานจริง ข้อมูลการทดสอบอยู่ใน Docker volume ของ container ตรวจการเชื่อมต่อก่อนเขียนทุกครั้ง
- API container `cps-ux-isolated-api` พอร์ต `127.0.0.1:3301` อยู่บน network แยก `cps-ux-isolated-net`; ขณะส่งต่องาน container หยุดอยู่ เริ่มด้วย `docker start cps-ux-isolated-api` โดยไม่เปลี่ยน database target
- API image เดิมเก่ากว่า backend ปัจจุบัน เคยทำให้ inventory ปฏิเสธ `sortBy=createdAt`; ได้คัดลอก `D:\project-cps\New\cps-api\src` เข้า `/app/src` เฉพาะ container ทดสอบแล้วและหน้านั้นเปิดได้ อย่าสันนิษฐานว่า image เดิมตรง source ปัจจุบันหากสร้าง container ใหม่
- สำเนา frontend ชั่วคราวอยู่ที่ `C:\Users\USER\AppData\Local\Temp\cps-isolated-ux-20261210\frontend` มี node_modules ของตัวเอง รัน Next dev ที่ 127.0.0.1:3300 โดยตั้ง `API_BASE_URL=http://127.0.0.1:3301/api/v1` และตรวจให้แน่ใจว่าชี้ API แยกก่อนใช้ สำเนานี้ต้อง sync เฉพาะไฟล์ source ที่แก้ใหม่จาก workspace ก่อนตรวจด้วยเบราว์เซอร์
- Temporary directory เดียวกันมีข้อมูลที่อาจอ่อนไหวและไฟล์ตั้งค่าทดสอบ อย่าเผยแพร่ค่ารหัสผ่านหรือ dump ให้ผู้ใช้หรือส่งออกภายนอก ข้อมูลตัวอย่างและบัญชีในฐานแยกมาจากฐานทดสอบเดิม; credentials ของบัญชี superadmin ถูกเปลี่ยนเฉพาะสำเนาฐานแยก
- เวลาส่งต่องาน frontend และ API หยุดแล้ว ส่วน DB ยังทำงาน ตรวจสถานะ Docker ก่อนเริ่มใหม่ อย่าใช้ localhost:3000 หรือ API/DB ระบบจริงทำ mutation

## งานที่ต้องทำต่อ

1. ยืนยัน isolation และเริ่ม API/frontend ทดสอบ เปิดบัญชีทดสอบโดยใช้ข้อมูลที่มีอยู่ในสภาพแวดล้อมทดสอบอย่างปลอดภัย
2. ทดสอบ wizard วัสดุ PIPE/SHEET/COIL และ PCS ให้ครบทุกขั้น รวมรูปภาพ สถานะ error/draft/resume และการบันทึก รวมทั้ง BOM หลังสร้างสินค้า และ workflow อื่นที่มีจริงใน source
3. สำรวจ route และฟอร์มที่เหลือทุกกลุ่ม ทดสอบมือถือและแท็บเล็ตทั้งข้อมูลจริงในฐานทดสอบ สถานะว่าง loading error validation disabled และปุ่มสำคัญ บันทึกขอบเขตและผลจริงอย่างชัดเจน
4. แก้เฉพาะปัญหาที่พบโดยไม่เปลี่ยนโครงสร้าง รักษา uncommitted changes เดิม ซิงก์โค้ดที่แก้เข้าสำเนาทดสอบและตรวจซ้ำ อัปเดต AGENTS.md/vault ตามกฎ
5. รายงานสิ่งที่ผ่าน สิ่งที่ยังทำไม่ได้ และข้อจำกัดตามหลักฐาน ห้ามสรุปว่าทุกหน้าครบหากยังไม่ได้ตรวจจริง

## ความคืบหน้าล่าสุด — 10 ธันวาคม 2026 (Claude, ระบบทดสอบแยก)

ทดสอบบนระบบทดสอบแยกเท่านั้น (frontend 127.0.0.1:3300, API 3301, DB `cps_ux_test` พอร์ต 55439; เข้าสู่ระบบ `cps-admin` ตามที่ผู้ใช้ให้) ไม่แก้ซอร์สนอกจาก `products-wizard-dialog.tsx` (label/id ของ workflow step/description). รายละเอียดทั้งหมดอยู่ใน `vault/การพัฒนาและสถานะการตรวจสอบ.md` (ส่วนวันที่ 10 ธ.ค. 2026).

ผ่านแล้ว: wizard วัสดุทุกชนิดบนมือถือ, แก้ไข/ปิด/เปิดวัสดุ, wizard สินค้า+BOM+workflow (มือถือและแท็บเล็ต), สำรวจ 49 route + 5 detail ที่ 375/768, ตรวจ dialog สร้างข้อมูลหลายสิบหน้า, บันทึกจริงด้วย SQL (หน่วย แผนก ผู้ใช้ role เมนู รับเข้า จ่ายออก ออเดอร์ขาย แผน อนุมัติ ใบจัดงาน หยิบ/ตัดสต็อก ใบสั่งผลิต box/Lot ส่งต่อ QR บันทึก แก้ไข/ยกเลิก Lot แพ็ก FG+ยกเลิกแพ็ก แปรรูปวัตถุดิบ), นำเข้า Excel ออเดอร์ขายและแผนผลิต (ไฟล์ผิด/ถูก).

อัปเดตรอบสุดท้าย: แพ็ก FG + ยกเลิกแพ็ก, ยกเลิกการบันทึก Lot, แก้ไขวัสดุ PCS + เปลี่ยนรูป, "ลบถาวร" (ถูกปฏิเสธเมื่อมีอ้างอิง / ลบได้เมื่อพิมพ์รหัสตรง), ฟอร์มแท็บเล็ต (ผู้ใช้ รับเข้า ออเดอร์ขาย wizard สินค้า แผน ใบจัดงาน ใบสั่งผลิต) ผ่านแล้ว.

แก้ไขวัสดุ PIPE (3 ขั้น) บนแท็บเล็ตผ่านแล้ว (SQL ยืนยัน); COIL เฉพาะชนิดไม่ได้ทดสอบเพราะ UXM-COIL-001 ถูกลบถาวรในการทดสอบลบ.

ยังไม่ได้ทดสอบ / ค้าง: Firefox 115/Chrome 109 จริง, lint/tsc/test (R0 ห้ามรันเอง — แนะนำ `npx tsc --noEmit -p tsconfig.json` เพราะแก้ products-wizard-dialog.tsx). ข้อสังเกตที่ยังไม่แก้ (ไม่ใช่บั๊กที่ยืนยัน): toast นำเข้าแผน Excel ที่ Product Code ไม่พบมีข้อความอังกฤษปนไทย; ช่องเหตุผลยกเลิกใช้ปุ่ม disabled แทนข้อความ error; stepper wizard สินค้าที่ 768px ตัดชื่อขั้นด้วย "…"; แก้ไขวัสดุเก่าที่ไม่มีรูปบังคับรูปโดยแจ้งเฉพาะที่ช่องรูป.

ข้อมูลทดสอบ (UX*, UXT768, UXD768, uxtab1, UXTAB-P1, SO-…, PP-…, PO-…) ค้างอยู่ในฐานทดสอบแยกเท่านั้น. เซิร์ฟเวอร์ frontend 3300 / API 3301 ยังรันอยู่; ไฟล์เซิร์ฟเวอร์ชั่วคราวพอร์ต 3399 หยุดแล้ว. อย่าเผยแพร่ `secret.txt`/dump ในโฟลเดอร์ temp.

## ผลตรวจอัตโนมัติ — 10 ธันวาคม 2026

รันตามคำสั่งผู้ใช้: tsc ผ่าน, `pnpm lint` ผ่าน (ไม่มี warning), `pnpm test` 467/467 ผ่าน, `pnpm build` ผ่าน. Build รันในสำเนา frontend ชั่วคราว (ซิงก์จากโปรเจกต์จริงและเทียบ src แล้ว) เพื่อไม่เขียนทับ `.next` ของ dev server พอร์ต 3000 ดังนั้นยังไม่เคย build ในโฟลเดอร์จริงในรอบนี้.
