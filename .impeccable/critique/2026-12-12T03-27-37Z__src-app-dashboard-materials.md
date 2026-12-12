---
target: module คลังวัสดุ (src/app/(dashboard)/materials)
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
target_identity: "file:D:\\project-cps\\New\\admin-dashboard\\src\\app\\(dashboard)\\materials"
timestamp: 2026-12-12T03-27-37Z
slug: src-app-dashboard-materials
---
Method: dual-agent (A: 6da12054-8fe4-467b-a4c2-235e7a4d750b · B: 22d6c025-742c-4df9-9866-b5c05e871198)

# UX/UI Critique: โมดูลคลังวัสดุ (`src/app/(dashboard)/materials`)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | มี `LotTicket` และ summary preview ที่ดี แต่ปุ่ม `ยืนยัน`/`ลบร่าง` บน Receiving & Disbursements ไม่มี per-row pending/disabled state และ `materials/loading.tsx` ไม่ตรงกับ layout ปัจจุบัน |
| 2 | Match System / Real World | 2 | แสดง raw enum (`IN_STOCK`, `PARTIAL`, `ISSUED`, `DAMAGED`, `RETURNED`) บนกล่องใน Receiving Details; ฟอร์มรับเข้า hardcode `(แผ่น)` ให้ `PIPE`/`COIL`; การ์ดและกราฟรวมจำนวนหลายหน่วยเข้าด้วยกันโดยไม่แยกหน่วย |
| 3 | User Control and Freedom | 2 | กด `ยืนยัน` / `ลบร่าง` บน Receiving & Disbursements ทำงานทันทีโดยไม่มี dialog ยืนยันหรือ undo; ฟอร์มจ่ายออกปิดทันทีเมื่อบันทึกแล้ว confirm ไม่สำเร็จ |
| 4 | Consistency and Standards | 2 | Default view ขัดกัน (`card` ใน Receiving vs `table` ใน Catalog/Disbursements); badge `cancelled` สีแดงบน `/materials` แต่สีเทาใน Receiving/Disbursements; ตาราง Receiving แสดงวันที่ ISO ดิบ (`2026-10-14`) |
| 5 | Error Prevention | 2 | ไม่มี confirmation guardrail ก่อนตัด/รับสต็อกจริงหรือลบร่าง; เตือน `anyOverAvailable` ในฟอร์มจ่ายออกถูกซ่อนบนจอเล็ก (`hidden md:block`); `todayIso()` ใช้ UTC ทำให้เวลา 00:00–07:00 น. วันที่เพี้ยน 1 วัน |
| 6 | Recognition Rather Than Recall | 3 | Select ค้นหาได้ในตัว, แสดง `Lot ภายใน / Lot ผู้ผลิต` ชัด, แสดง `คงเหลือ` รายแถว แต่เมนู `⋮` ใน Catalog ยัด 9 รายการไม่แบ่งกลุ่ม และรายการล่าสุดบน `/materials` กดเข้าไปดูไม่ได้ |
| 7 | Flexibility and Efficiency | 2 | มีทางลัด `?materialCode=&open=create` จาก Catalog ไปรับเข้า แต่หลังยืนยันรับเข้าแล้วปิด dialog เลย ไม่มีปุ่ม "พิมพ์ QR ทันที" และทั้ง Receiving/Disbursements ยังไม่รองรับการสแกน QR แบบ `ScanInput` |
| 8 | Aesthetic and Minimalist Design | 2 | โทน Navy Enterprise และ `tabular-nums` สะอาดตา แต่ `/materials` อัด KPI 8 ใบ + toolbar 9 ปุ่มซ้อนกัน และ Catalog แสดงแถบสรุปสต็อก 4 ช่องซ้ำกับปุ่มกรอง 4 ชิปที่อยู่ติดกัน |
| 9 | Error Recovery | 3 | `FieldError`, `MasterDataEmptyLink`, ลิงก์ไปตั้งค่าผู้ขาย, และปุ่ม "ปิดใช้งานแทน" ในหน้าลบทำได้ดี แต่หน้าไม่มีสิทธิ์ยังโชว์ชื่อสิทธิ์ภาษาอังกฤษดิบ (`Materials Receiving View`) |
| 10 | Help and Documentation | 2 | มีคำอธิบายข้อจำกัดวัสดุภายใน/BOM แต่พนักงานใหม่ไม่มีคำอธิบายป้าย `PC / OF / OF-MAT`, ความต่างระหว่าง `ตัดสต็อก` กับ `เบิกเพื่อผลิต`, และศัพท์อังกฤษปนไทย (`Material Master`, `Minimum Stock`, `Packing Quantity`) |
| **Total** | | **23/40** | **Acceptable (แกนโดเมนแข็งแรง แต่มีแรงเสียดทานหน้างานและความรกเชิงข้อมูลสูง)** |

## Design Specificity Verdict

**LLM Assessment**: ตัวโมดูลออกแบบได้ **ตรงบริบทโรงงานจริงในระดับชิ้นส่วน (atomic artifacts)** เช่น `LotTicket` ทรงตั๋วเจาะรูที่โชว์ `CCI-YYMDD-XXX`, แผ่นพิมพ์สติกเกอร์ QR ขนาด A4 2×4 (`93.5 × 62 mm`) แบบไม่ติด popup blocker, การคำนวณแปรรูป `PIPE/SHEET/COIL → PCS`, และ `IssueReportPicker` ที่บังคับแจ้งปัญหาเมื่อตัดสต็อก — แต่ในระดับ **โครงหน้าและ flow ข้ามหน้า** ยังติดความรู้สึกแบบ generic BI/CRUD dashboard โดยเฉพาะ `/materials` ที่วางกราฟ BI ไว้เหนือคิวของหมดสต็อก และหน้า รับเข้า/จ่ายออก ที่ยังขาด flow สแกน QR หน้างาน (ต่างจาก `job-order-detail.tsx`)

**Deterministic Scan**: รัน `impeccable detect --json` ครอบคลุม 51 ไฟล์ (`.ts`, `.tsx`) ได้ **0 findings** (exit code 0) ทั้งแบบปกติและ `--no-config` อย่างไรก็ตาม CLI ระบุชัดว่าเป็นการสแกนแบบ static regex เท่านั้น กฎที่ต้องใช้ DOM/computed style (`tiny-text`, `low-contrast`, `cramped-padding`, `text-overflow`) **ไม่ได้ทำงาน** จึงไม่ใช่ใบรับรองว่าสะอาด 100%

**Visual Overlays**: ไม่ได้รัน (skipped) เนื่องจากไม่มี dev server เปิดอยู่ที่ `localhost:3000` และ route `/materials` อยู่หลังระบบ login ของ `cps-api`

## Overall Impression

แกนธุรกิจคลังวัสดุทำได้ลึกและเข้าใจหน้างานโรงงานจริง (FIFO, Lot ภายใน/ผู้ผลิต, สติกเกอร์ QR, ระบบกันลบวัสดุที่มี BOM) แต่ UX เสียคะแนนหนักใน 3 จุดใหญ่คือ: (1) ปุ่มที่มีผลต่อสต็อกจริงอย่าง `ยืนยัน` / `ลบร่าง` กดพลาดครั้งเดียวทำงานทันที ไม่มี guardrail, (2) หน้าหลัก `/materials` เอา BI analytics มาบังคิวของหมด/ของใกล้หมดที่ต้องรีบจัดการ, และ (3) จังหวะจบงานรับเข้า (Peak-End) ปิดหน้าต่างหนีแทนที่จะให้กดพิมพ์สติกเกอร์ QR ต่อได้ทันที

## What's Working

1. **Physical-to-digital Receiving Preview & Print Pipeline**: `LotTicket` (`materials-receiving-form-dialog.tsx`) + การคำนวณจำนวนกล่องสด + `MaterialsReceivingQrBatchPrintSheet` (A4 2×4 `@media print` portal) ตอบโจทย์หน้างานคลังสินค้าจริงและแก้ปัญหา popup blocker ได้ขาด
2. **Defense-in-depth Deletion & Stock-cut Governance**: `MaterialPcDeleteDialog` ตรวจสอบ BOM/สต็อก/ประวัติที่ผูกอยู่และเสนอทางเลือก "ปิดใช้งานแทน" พร้อมพิมพ์รหัสยืนยัน ส่วน `IssueReportPicker` ให้สร้างใบแจ้งปัญหาแบบ inline ได้โดยไม่เสียข้อมูลร่างการจ่ายออก
3. **URL-backed Filters + Searchable Select + Touch Foundation**: ทั้ง 3 หน้าหลักใช้ URL filter, `FilterChip`, `AdvancedFilters`, Select แบบค้นหาได้ในตัว และมี `pointer-coarse:min-h-11` ใน `globals.css` รองรับแท็บเล็ต

## Priority Issues

1. **[P0] ปุ่มที่มีผลต่อสต็อกจริง (`ยืนยัน` / `ลบร่าง`) ไม่มี Confirmation Guardrail + เตือนสต็อกเกินถูกซ่อนบนจอเล็ก**
   - **Files**: `materials-receiving-client.tsx`, `materials-receiving-table.tsx`, `materials-disbursement-client.tsx`, `materials-disbursement-table.tsx`, `materials-disbursement-form-dialog.tsx`
   - **Why it matters**: บนแท็บเล็ตหน้างาน การแตะพลาดเพียงครั้งเดียวจะยืนยันรับเข้า/ตัดสต็อก FIFO หรือลบร่างหลายรายการทิ้งทันทีโดยไม่ทันตรวจสอบ และหน้าต่างยกเลิก (`CancelDialog`) ปิดตัวก่อน Server Action เสร็จ ส่วนคำเตือน `anyOverAvailable` ถูกซ่อนด้วย `hidden md:block`
   - **Fix**: ครอบ `ยืนยันการรับเข้า`, `ยืนยันการจ่ายออก`, และ `ลบร่าง` ด้วย `ConfirmDialog` ที่สรุปเลขเอกสาร/Lot/จำนวนรายการ; ค้าง `CancelDialog` พร้อม spinner จน action สำเร็จ; แสดงคำเตือน `anyOverAvailable` เหนือ footer ทุกขนาดหน้าจอ
   - **Suggested command**: `$impeccable harden`

2. **[P1] หน้าหลัก `/materials` ถูก BI Analytics บังคิวของหมด/สต็อกต่ำ และรวมตัวเลขข้ามหน่วย**
   - **Files**: `materials-dashboard-view.tsx`, `materials-movement-overview.tsx`, `src/app/(dashboard)/materials/loading.tsx`
   - **Why it matters**: หัวหน้าคลังเปิด `/materials` เพื่อดูว่าวันนี้วัสดุอะไรหมดหรือต่ำกว่าขั้นต่ำ แต่ต้องเลื่อนผ่าน KPI 8 ใบ, แถบช่วงวันที่ 9 ปุ่ม, แถบกราฟ 9 ปุ่ม, และ breakdown 4 การ์ด (แถมยอดรวมบวก `kg + pcs + ม้วน` รวมกัน)
   - **Fix**: ย้าย `StockHealth` + `CriticalMaterials` ขึ้นบนสุด; ยุบ `MaterialsMovementOverview` เป็นแท็บหรือส่วนพับเก็บ; ลดตัวเลือกช่วงวันที่เหลือ 4 ปุ่มและโหมดกราฟเหลือ 2 โหมด; ทำให้รายการรับเข้า/จ่ายออกล่าสุดกดคลิกเข้าไปดูได้; ปรับ `loading.tsx` ให้ตรงกับ layout จริง
   - **Suggested command**: `$impeccable distill`

3. **[P1] จบงานรับเข้าแล้วปิด Dialog เลย (ต้องไล่หาเพื่อพิมพ์ QR) + บั๊กวันที่ UTC และหน่วย `(แผ่น)` ผิด**
   - **Files**: `materials-receiving-form-dialog.tsx`, `materials-disbursement-form-dialog.tsx`
   - **Why it matters**: หน้างานต้องพิมพ์สติกเกอร์ QR แปะกล่องทันทีหลังรับเข้า แต่ dialog ปิดหนีทำให้ต้องกลับไปหาล็อตใหม่และกด `⋮ → พิมพ์ QR Code` ทุกรอบ; `todayIso()` ใช้ UTC ทำให้ช่วง 00:00–07:00 น. วันที่ย้อนหลัง 1 วัน; วัสดุม้วน/ท่อ (`COIL`/`PIPE`) ถูก label ว่า `(แผ่น)`
   - **Fix**: เปลี่ยนหลังยืนยันรับเข้าเป็นหน้าสรุปพร้อมเลข `Internal Lot` + ปุ่มหลัก "พิมพ์ QR Code (N กล่อง)" + ปุ่ม "รับเข้ารายการถัดไป"; เปลี่ยน `todayIso()` เป็น `Asia/Bangkok`; map หน่วยตามประเภทวัสดุ (`PIPE → เส้น`, `SHEET → แผ่น`, `COIL → ม้วน` หรือใช้ `selectedMaterial.unit`)
   - **Suggested command**: `$impeccable polish`

4. **[P2] Pattern ข้ามหน้าไม่สม่ำเสมอ + สรุปสต็อกซ้ำซ้อนใน Catalog + เมนูแถว 9 รายการไม่จัดกลุ่ม**
   - **Files**: `material-pc-client.tsx`, `material-pc-filters.tsx`, `material-pc-parts.tsx`, `materials-receiving-client.tsx`, `materials-receiving-table.tsx`
   - **Why it matters**: Receiving เปิดเริ่มต้นเป็น `card` แต่ Catalog/Disbursements เป็น `table`; Catalog แสดงแถบตัวเลขสต็อก 4 ช่องที่กดไม่ได้ซ้ำกับปุ่มกรอง 4 ชิปที่อยู่ติดกันแบบเรียงลำดับสลับกัน; เมนู `⋮` ใน Catalog ยาว 9 รายการไม่มีเส้นคั่น; ตาราง Receiving แสดงวันที่ `2026-10-14` แทนวันที่ไทย
   - **Fix**: ลบแถบสรุปซ้ำซ้อนใน Catalog (เหลือเฉพาะ `STOCK_CHIPS`); ปรับ default view ให้เหมือนกันทั้ง 3 หน้า (`table` บนเดสก์ท็อป / `card` บนมือถือ); แบ่งกลุ่ม `RowActionsMenu` เป็น 3 กลุ่มพร้อมเส้นคั่น; format วันที่ไทยให้เหมือนกันทุกตาราง
   - **Suggested command**: `$impeccable layout`

5. **[P2] มี Raw Enum ภาษาอังกฤษ, ข้อความเตือนซ้ำ, และชื่อสิทธิ์แบบ Developer ใน UI ภาษาไทย**
   - **Files**: `materials-receiving-details-dialog.tsx`, `material-pc-delete-dialog.tsx`, `src/app/(dashboard)/materials/{page,catalog/page,receiving/page,disbursements/page}.tsx`
   - **Why it matters**: พนักงานหน้างานเห็น `IN_STOCK`, `PARTIAL`, `DAMAGED` ปนกับภาษาไทย, เห็น `(ถาวร กู้คืนไม่ได้)` ซ้ำ 2 รอบใน dialog ลบวัสดุ, และเห็น `Materials Receiving View` เมื่อไม่มีสิทธิ์
   - **Fix**: แปล `PACKAGE_STATUS_DISPLAY` เป็นภาษาไทยให้ตรงกับ `job-order-detail.tsx`; ลบข้อความซ้ำใน `MaterialPcDeleteDialog`; เขียนคำอธิบายหน้าไม่มีสิทธิ์เป็นภาษาไทยธรรมดา
   - **Suggested command**: `$impeccable clarify`

## Persona Red Flags

- **Alex (พนักงานคลังหน้างาน — แท็บเล็ต + เครื่องสแกน QR)**: ไม่มี `ScanInput` ในหน้ารับเข้า/จ่ายออก; หลังยืนยันรับเข้าต้องปิดแล้วไปไล่หาปุ่มพิมพ์ QR เองทุกรอบ; ปุ่ม `ยืนยัน` 1-tap อยู่ติดปุ่ม `ดูรายละเอียด` เสี่ยงกดพลาด; รับเข้าก่อน 07:00 น. วันที่เพี้ยนเพราะ UTC
- **Jordan (พนักงานใหม่สัปดาห์แรก)**: เจอ enum อังกฤษ (`IN_STOCK`, `DAMAGED`) และรหัส `OF / OF-MAT` โดยไม่มีคำอธิบาย; งงแถบตัวเลข 4 ช่องใน Catalog ที่กดไม่ได้แต่หน้าตาเหมือนปุ่มกรองด้านล่าง; เจอเมนู `⋮` ยาว 9 รายการเรียงแบนๆ
- **Suda (หัวหน้าคลัง — ดูหน้า `/materials`)**: ต้องเลื่อนผ่านกราฟ 30 วันเพื่อดูของหมดสต็อกวันนี้; รายการรับเข้า/จ่ายออกล่าสุดคลิกไม่ได้; Header ไม่มีทางลัดไป `จ่ายออกวัสดุ` และ `ใบจัดงาน`

## Minor Observations

1. `material-pc-inventory-summary.tsx` ถูกสร้างไว้ (และคลิกได้ด้วย) แต่ไม่ได้ถูก import ใช้งานจริง
2. ตารางกว้างและ dialog ซ่อน scrollbar (`[scrollbar-width:none]`) ทำให้ผู้ใช้เมาส์ธรรมดาบนเดสก์ท็อปไม่เห็นแถบเลื่อนแนวนอน
3. Badge สถานะ `cancelled` ไม่ตรงกัน (`danger` สีแดงบน `/materials` vs `neutral` สีเทาใน Receiving/Disbursements)
4. ตาราง Disbursements แสดงจำนวนหลายรายการแบบคั่นลูกน้ำ (`100, 250, 50`) ไม่มีหน่วยและไม่ตรงบรรทัดกับชื่อวัสดุ
5. `formatDate` ใน `materials-disbursement-table.tsx` และ `materials-disbursement-details-dialog.tsx` ไม่ได้ระบุ `timeZone: "Asia/Bangkok"`
6. ปุ่ม `สร้างแผนผลิตวัสดุภายใน` บนหัวหน้า Receiving ไม่ได้เช็กสิทธิ์ฝั่งแผนผลิต

## Questions to Consider

1. การบวกจำนวนวัสดุหลายหน่วย (`kg + pcs + ม้วน + แผ่น`) บน KPI และกราฟของ `/materials` ช่วยหัวหน้าคลังจริง หรือควรเปลี่ยนค่าเริ่มต้นเป็น **จำนวนเอกสาร / จำนวนกล่อง** จนกว่าจะกรองเฉพาะวัสดุหรือหน่วยเดียวกัน?
2. หน้า `/materials` ควรเป็น **Control Tower หน้างาน** (ของหมด, ร่างค้างยืนยัน, ล็อตรอแปรรูป, ใบจัดงานค้างจ่าย) แล้วย้ายกราฟวิเคราะห์ย้อนหลังไป `/reports/materials` แทนหรือไม่?
3. ในเมื่อทุกกล่องที่รับเข้าต้องแปะสติกเกอร์ QR ก่อนเก็บเข้าชั้น ทำไมการพิมพ์ QR ถึงซ่อนอยู่ในเมนูแถว แทนที่จะเป็นขั้นตอนต่ออัตโนมัติ **"รับเข้า → พิมพ์สติกเกอร์"**?
