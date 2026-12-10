# ตรวจ diff และชุดส่งมอบ — 1 ธ.ค. 2026

ฐานสำหรับเปรียบเทียบ: dashboard `8ba383ba2ee7084ebb627a9519c3c35793a01ed0`, API `ad39d7bc9dbc30c556048a83c7bcf31269a8d07a`. ชุด snapshot สอง repo เป็นภาพรวม source ที่ทดสอบ มีงานอื่นปะปนตามรายการด้านล่าง ไม่ควรนำไปใช้โดยคิดว่าเป็น patch เฉพาะ 12 งาน การแยก hunk ต้องทดสอบผลผสมใหม่ ห้ามลบหรือนำ uploads เข้าชุดโดยเหมารวม

## ชุดงานและ dependencies

1. **งานพัก/เบิกทดแทน 12 งาน:** API `package-availability`, `material-job-orders`, `production-plans`, `production/production-holds`, process/WIP/trace/issue-reports, migration 068 และ tests; dashboard material-job-orders, production-lots, actions/types/helpers และ tests. Migration 067 อยู่ใน API HEAD แล้ว ส่วน 068 เป็น untracked ต้องรวม
2. **แท็กและเวลาแปรรูป:** API material-processing, materials-receiving, material-receiving entity, migration 066 และ tests; dashboard material-processing, receiving actions/client/details, API types และ `material-processing-time.ts`. ต้องส่ง tag upload + tag field + migration/API/UI ร่วมกัน; timezone API explicit offset และ dashboard compatibility ต้องใช้ร่วมกัน
3. **การหยิบ/จ่ายและ stock preview:** manual pick, บังคับหยิบก่อนจ่าย, reset การหยิบหลังจ่ายบางส่วน และ stock-preview เป็นพฤติกรรมที่กระทบใบจัดงาน PLAN เดิมด้วย ต้องส่ง API, dashboard และ tests ที่เกี่ยวข้องร่วมกัน ไม่ควรอ้างว่าเป็นเฉพาะใบเบิกทดแทน
4. **ชื่อผู้รับเข้าใน QR:** receiving service/controller DTO และ QR print UI ต้องส่งร่วมกัน; แยกจาก tag ได้ในเชิง feature แต่บาง hunk อยู่ติดกัน
5. **pg warning:** releaseReservations ใน production-plans และ reversePacking ใน reversal พร้อม regression และ integration; transaction เดิมต้องคงไว้
6. **งานอื่น:** engineering workflow picker, material PC wizard, sales UI/formatting และ setup wizard เป็นงานอื่นใน working tree; commercial-trace decimal และ disbursement edit decimal เป็น bugfix ที่พบระหว่างตรวจครั้งนี้ แยกจาก 12 งานได้ แต่ snapshot รวมไว้เพื่อรักษาสภาพที่ทดสอบ
7. **ไฟล์ร่วมและข้อมูล:** dashboard `AGENTS.md`, `package.json` (test script อยู่บรรทัดเดียว) และ event catalog มีหลายงานปะปน; API `main.spec.ts`, material-traceability/materials specs เป็น fixture ซ่อมชุด unit tests. รูปใต้ `D/project-cps/New/image/` และ `uploads/materials-disbursement/` เป็นข้อมูล ไม่รวมใน patch; อย่าลบ/commit โดยไม่ตรวจ

## Hunk ที่ต้องตรวจด้วยมือเมื่อแยกชุด

ตำแหน่งอ้างอิง `git diff --unified=0` จาก HEAD ข้างต้น เลขอาจเปลี่ยนเมื่อแก้ไฟล์:

- Dashboard `reports/production/page.tsx` +20 format และ +145..148 BOM/workflow เป็นงานอื่น; +251..253 heldQty เป็นงานพัก และพึ่ง `lib/api/production-lots.ts`.
- Dashboard `production-lots/commercial-trace.tsx` ส่วน format ชิ้นงาน/วัตถุดิบและป้าย REPLACEMENT อยู่ไฟล์เดียวกัน; จำนวน material ต้องคงทศนิยมสูงสุด 4 ตำแหน่ง
- Dashboard `lib/api/production-lots.ts` +185..186 BOM/workflow เป็นงานสอบกลับ; ส่วน heldQty, hold actions และ replacement เป็นงานพัก
- Dashboard `material-job-orders/job-order-detail.tsx` +241/+250/+325/+338..343 replacement ผสม manual/bulk pick +72..76/+121..131/+140..216/+264..296/+391/+474/+526/+530..538 และ reset หลัง partial +135/+384..386; shared state/imports ไม่ควรแยกโดยไม่ทดสอบ
- Dashboard `production-lots/produce-dialog.tsx` งานพักผสม label รับ FG, numeric formatting และ noValidate ใน imports/JSX ร่วม; `material-job-orders.test.tsx` ผสม kind filter กับ picked-only issue tests
- Dashboard `materials-receiving.ts` tag field และ receivedBy field เป็นคนละ feature; `materials-receiving-qr-print-sheet.tsx` เป็นชื่อผู้รับ QR ต้องพึ่ง receivedBy จาก API; `production-plans` approve dialog/client/actions/API มี stock-preview นอก 12 งาน
- API `material-job-orders.service.ts` manual pick ประมาณ +271, picked-before-issue +393 และ re-pick หลัง partial +589 ผสม Task 2/6; `pick-material-job-order.dto.ts` optional scannedCode เป็น dependency ร่วม
- API `production-plans.service.ts` stock preview +253..274 ติด signature approve ที่ใช้ shared FIFO; releaseReservations ประมาณ +741..748 เป็น pg fix. `production-plans.controller.ts` และ tests มี preview hunk ร่วม
- API `materials-receiving.service.ts` receivedBy/QR อยู่บริเวณ +74,+920,+1230,+1257,+1901..1934; tag อยู่ +1277 และ +1966; บาง hunk และ tests ร่วมกัน
- API `material-processing.service.ts` tag ที่ list/guard ประมาณ +53/+137 ผสม timezone imports/helper/history/transaction/response ประมาณ +3,+40,+96,+115,+129,+222; service spec ผสมทั้งคู่
- API `reversal.service.ts` reverse hold อยู่หลาย hunk ส่วน sequential package save ประมาณ +443 เป็น pg fix; snapshot เก็บทั้งคู่

## การนำส่ง

Patch ที่เตรียมเป็น snapshot รวม source ทั้งหมดในแต่ละ repo ณ รอบตรวจ ไม่ใช่การ stage ใน repository ของผู้ใช้ และไม่รวม uploads; ต้องอ่าน patch/ฐาน HEAD และรายการด้านบนก่อนเลือกนำไปใช้ ถ้าต้องการปล่อยเฉพาะบางงาน ให้คัด hunk พร้อม dependencies ลง branch แยก แล้วรัน backend unit/integration และ dashboard test/lint/typecheck ใหม่
