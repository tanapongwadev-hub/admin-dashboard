# ส่งต่องาน Production defect holds

> สถานะล่าสุด 30 พฤศจิกายน: ข้อความในหัวข้อ “ความคืบหน้ารอบล่าสุด” และรายการที่ตามมาใหม่กว่ารายการประวัติด้านบนที่อาจกล่าวถึง guard ชั่วคราวซึ่งถูกแทนที่แล้ว. ทุกส่วนยังไม่ผ่านการทดสอบและห้ามนำไปใช้จริงจนกว่าจะตรวจครบ. **อัปเดตฐานข้อมูล:** Claude รายงานว่ารัน migration 067 บน `cps_db` และ `cps_db_test` สำเร็จตามคำสั่งแยกของผู้ใช้ แก้ compile error ของ entity แล้ว และ watcher backend compile 0 errors หลัง restart; ไม่มีการรัน test. ข้อมูลด้านล่างที่บอกว่า 067 ยังไม่รันเป็นข้อมูลเก่า; Codex ไม่ได้รัน migration หรือ restart เอง.

> Codex ส่งข้อความไปยังแชต Claude “Migration run” ให้ทราบว่า migration 067 และโค้ดที่เกี่ยวข้องยังไม่ผ่านการทดสอบ พร้อมชี้มายังไฟล์นี้; Claude อ่านและรายงานความเสี่ยงต่อผู้ใช้ก่อนรับคำสั่งให้รันบน `cps_db`. โปรดประสานก่อนแก้หรือรันสิ่งที่กระทบกัน.

ผู้ใช้ต้องการให้ทำงาน 2–12 ต่อจาก Claude โดยยังไม่รันทดสอบ migration หรือ restart API. คำสั่งเดิมใน ledger ยังระบุให้งด typecheck, lint และ build ด้วย

- แผน: `docs/superpowers/plans/2026-11-29-production-defect-holds.md`
- บันทึกเดิมและรายละเอียดการตัดสินใจ: `.superpowers/sdd/2026-11-29-production-defect-holds/progress.md`
- งาน 1 commit แล้ว (`cps-api` commits `af10f5c`, `ad39d7b`) แต่ยังไม่ได้รัน migration หรือทดสอบ อย่านำ migration ไปใช้ลำพังก่อนงาน 2 เสร็จ
- งาน 2 มี implementation หลักและ test ที่ Claude ทิ้งไว้ใน `cps-api` แต่ยังไม่ตรวจยืนยัน; ตรวจ diff และ regression โดยรักษาการแก้ไขเดิมทั้งหมด
- Codex เพิ่มตัวป้องกันชั่วคราวใน `MaterialJobOrdersService.issue` เพื่อไม่ให้จ่าย REPLACEMENT ก่อนมีการปล่อย hold แบบ atomic และเพิ่ม unit test ซึ่งยังไม่ได้รัน **งาน 6 ต้องแทนตัวป้องกันนี้ด้วยการจ่ายและปล่อย hold ใน transaction เดียวกัน**
- งาน 3–12 ยังไม่ได้ดำเนินการโดย Codex ไม่มีการ commit, รัน test, migration หรือ restart API ในรอบนี้
- ทั้งสอง repo มี uncommitted changes เดิมจำนวนมาก ห้ามทิ้งหรือเขียนทับโดยไม่ตรวจสอบ

## ความคืบหน้าเพิ่มเติมจาก Codex

- Task 2: `src/common/package-availability.ts` คืนผลว่างเมื่อไม่มี material/demand และยกเลิก transaction ด้วย ConflictException ถ้าจอง FIFO ไม่ครบ; เพิ่ม `package-availability.spec.ts` แต่ยังไม่รัน. ต้องทบทวน task 2 ทั้งหมดและตรวจ regression ก่อนถือว่าเสร็จ
- Task 3 เริ่มบางส่วน: เพิ่ม `HoldService.createHold/addOrigins`, `WipService.consumeForHold`, `LedgerEntry.holdId` และ `wip-hold.spec.ts` ที่ยังไม่รัน. `addOrigins` ต้องเรียกครั้งเดียวต่อ hold/source lot โดยรวม origin ทั้งหมดก่อน เพราะตาราง origin ห้าม UPDATE และมี unique key. ดูความคืบหน้าล่าสุดด้านล่างสำหรับ DTO, route และ produce
- Task 4 เริ่มบางส่วน: board ส่งยอดงานพักเปิดตามขั้นตอนและจำนวนงานพัก/เกินกำหนด, completion ตรวจ open holds, amend ปฏิเสธ HOLD, history แสดง `heldQty`; เพิ่ม completion unit test ที่ยังไม่รัน. History ตั้ง `reversible: false` ชั่วคราวเมื่อมี HOLD เพราะ reversal ยังไม่รองรับ: Task 7 ต้องแทนด้วยเงื่อนไขสถานะ hold/การหยิบที่ถูกต้อง. E2E ยังไม่ทำ. การ query ตาราง holds ต้องใช้ migration 067 ซึ่งยังไม่ได้รัน
- งาน 5–12 ยังไม่ครบ; ตัวป้องกัน REPLACEMENT issue ชั่วคราวต้องถูกแทนที่ใน Task 6. ห้ามถือว่างานใดที่กล่าวข้างต้นตรวจผ่านหรือพร้อมใช้งาน

## ความคืบหน้าต่อเนื่อง

- เพิ่ม `RejectLineDto.type` และตัวป้องกันชั่วคราวใน `ProcessService.produce`; ต่อมาเชื่อม REPAIR แล้ว ส่วน REPLACEMENT ยังถูกปฏิเสธแทนการเผลอบันทึกเป็นเสียทิ้ง. มี unit test ที่ยังไม่ได้รัน
- เพิ่มตัวป้องกันใน `ReversalService.reverse` ไม่ให้กลับรายการเพียงบางส่วนเมื่อ request มี HOLD; Task 7 ต้องแทนด้วยการกลับ HOLD และเอกสารที่เกี่ยวข้องแบบ atomic
- ลงทะเบียน `HoldService` และ `HoldsController` พร้อม GET `/production/lines/:lineId/holds`, permission VIEW และ `listForLine`; มี unit tests ที่ยังไม่ได้รัน. ยังไม่มีการเชื่อมการสร้าง hold เข้ากับ produce, การปล่อยหรือกลับ hold
- ยังไม่เสร็จงาน 2 หรือ 3–12 และยังไม่ได้ทดสอบ, รัน migration, typecheck, lint, build, restart API หรือ commit. ตรวจไฟล์และทบทวนความปลอดภัยก่อนทำต่อ

## ความคืบหน้าล่าสุด — ยังไม่ตรวจสอบ

- Task 3: เพิ่มข้อมูล/validation ผู้ซ่อมและกำหนดเสร็จตามวันที่กรุงเทพฯ; เชื่อม REPAIR ใน `ProcessService.produce` ให้สร้าง hold, ตัด WIP เป็น HOLD, เก็บต้นทางและคืน holds โดยไม่นับเป็น scrap. REPLACEMENT ยังถูกปฏิเสธ. ตรวจเป็นพิเศษเรื่อง replay, กล่องที่สแกน และการรวม origin ก่อนใช้งาน; fixture/e2e ยังขาด
- Task 6 บางส่วน: `release-hold.ts` สร้าง WIP แยกตาม source lot และบันทึก HOLD_RELEASE; เพิ่ม `releaseRepair` และ POST `/production/holds/:holdId/release-repair` พร้อม permission และ idempotency. ยังไม่ทดสอบ; ยังไม่มี replacement issue/release และ job-order detail. Reversal ของ HOLD ยังถูกบล็อกจน Task 7 เสร็จ
- Task 5 บางส่วน: เพิ่ม `replacement-bom.ts` อ่าน BOM ที่ pin ใน plan line และ route GET `/production/lines/:lineId/replacement-parts`; เพิ่ม `MaterialJobOrdersService.createReplacement` พร้อมตรวจ quantity/duplicate, lock stock, ตรวจ shortfall, สร้างใบและ FIFO reserve ใน transaction ของ caller; เพิ่ม `IssueReportsService.createWithManager` และ export service. **ยังไม่เชื่อมสอง service นี้กับ produce** และยังปฏิเสธ REPLACEMENT ใน produce; issue REPLACEMENT ยังถูกบล็อกจน Task 6 เสร็จ
- Task 8 บางส่วน: เพิ่ม 4 checks ใน reconciliation และ commercial trace ดึงรายการจ่ายทดแทนตาม line โดยระบุ source; Task 7 ต้องใส่ `holdId` บน REVERSAL เพื่อให้ ledger HOLD ของ hold ที่ CANCELLED net เป็นศูนย์. Tests ยังขาด
- Task 2 ยังไม่ได้ตรวจยืนยัน; Task 3–12 ไม่สมบูรณ์. ยังไม่ได้รันทดสอบ migration, typecheck, lint, build หรือ restart API และไม่ได้ commit. ห้ามนำ feature นี้ไปใช้จริงก่อนตรวจครบ

## ความคืบหน้ารอบล่าสุด — ยังไม่ตรวจสอบ

- เชื่อม REPLACEMENT ใน produce: ตรวจ BOM, สร้าง hold, ใบจัดงาน/reservation และ issue report ใน transaction เดียวกัน; return job order/report. นำ guard การสร้างออกแล้ว
- issue ใบจัดงาน REPLACEMENT ล็อกรายการผลิตก่อนใบจัดงาน และเมื่อจ่ายครบปล่อย hold ทั้งหมดใน transaction เดียวกัน. เพิ่ม kind filter, target filtering และ replacement detail ใน backend. ยังไม่ได้ทดสอบ โดยเฉพาะ lock ordering, partial issue, source-lot lineage และการส่งซ้ำ
- reversal รองรับ HOLD, ตรวจสถานะ hold/ใบจัดงาน/การหยิบก่อนคืน WIP และยกเลิกใบจัดงาน, reservation, issue report; history คำนวณ reversible. ตรวจ rollback, audit และ idempotency อย่างละเอียดก่อนใช้งาน
- Task 9–12 เริ่มแล้ว: helpers/tests (ยังไม่รัน), API types/actions, produce dialog เลือกชนิดของเสีย/อะไหล่และแสดง shortfall, hold list/ซ่อมเสร็จบน board, ตัวกรองและรายละเอียด/ใบพิมพ์ใบเบิกทดแทน, trace label. Shortfall ใช้ `{status:'error', shortfalls}` ตามรูปแบบเดิมของโปรเจกต์ (แทน `status:'shortage'` ในแผน). ทุกส่วนยังต้อง review, ตรวจ compile, UI/browser และ test; ห้ามถือว่าเสร็จ
- ไม่มีการรันทดสอบ migration, typecheck, lint, build หรือ restart API; อย่านำงานที่ยังไม่ได้ตรวจไปใช้จริง
- Task 2: ปรับ `lockPackageAvailability` ให้ล็อกกล่องเรียง id เหมือน issue แล้วเรียงผลตาม material/receive date/id ในหน่วยความจำเพื่อคง FIFO ลดวงจร deadlock; เพิ่ม unit test ที่ยังไม่รัน. ตรวจการแข่งขัน approval/replacement/issue และ ordering อีกครั้งใน integration tests
- เพิ่ม e2e case แบบ rollback สำหรับ produce → REPAIR hold → release กลับขั้นตอนแรกใน `production-holds.e2e-spec.ts`; ยังไม่ได้รันและยังต้องเพิ่มกรณี scan box, concurrency, REPLACEMENT, partial issue, reversal, trace และ reconciliation ตามแผน. `HistoryDialog` แสดง heldQty และปิดปุ่มแก้ไขสำหรับรายการที่มี hold
- 30 พฤศจิกายน: เพิ่ม e2e แบบ rollback สำหรับกลับ REPAIR hold และ unit case ตรวจสต็อกอะไหล่ไม่พอ; ปรับ issue ตรวจยอดรวมหลาย reservation ที่อ้างกล่องเดียวกันก่อนตัดสต็อก และเพิ่ม unit case. ทุก test ยังไม่ได้รัน
- ปรับ produce ให้ตรวจ replay ก่อนตรวจวันผลิตและอนุญาต replay หลังใบสั่งผลิตเสร็จ โดยยังปฏิเสธคำขอใหม่บนใบที่เสร็จแล้ว; release-repair อนุญาต replay หลังใบเสร็จเช่นกัน. ต้องเพิ่ม/รันทดสอบ idempotency ข้ามวันและหลังเสร็จ
- 30 พฤศจิกายน รอบต่อ: แก้ `wip-boxes.ts` ให้นับ HOLD และ reversal ของ HOLD ในยอด ledger เพื่อไม่ให้คำนวณกล่องผิดเมื่อมีรายการ legacy ที่ไม่มี box rows; เพิ่ม unit test ยังไม่รัน. Transfer-tag trace ส่งจำนวน open hold แยก batch/box และหน้า scan/รายงานแสดงงานพักแทนสถานะผ่านขั้นตอนเมื่อคงเหลือ 0; มี regression test ยังไม่รัน
- เพิ่ม e2e ที่ยังไม่รันสำหรับ HOLD จาก QR กล่องจริง (ตรวจยอดคงเหลือ/revision/origins) และ release hold ที่มีสอง source lots (ตรวจ WIP และ origin แยกกัน). Fixture เลือก ACTIVE workflow ที่มีอย่างน้อยสองขั้น; ต้องตรวจความพร้อมข้อมูล fixture ใน `cps_db_test` ก่อนรัน
- เพิ่มขั้นกลับรายการใน e2e กรณีสแกนกล่องเพื่อตรวจยอด/QR revision กลับเดิมและ hold ถูกยกเลิก; เพิ่ม audit ยกเลิกใบจัดงานทดแทนใน transaction เดียวกัน. ฟอร์ม produce ใช้ `noValidate` เพื่อให้แสดง FieldError วันที่ตามกฎภาษาไทย. ทั้งหมดยังไม่รัน test หรือดู UI
- เพิ่ม e2e ที่ยังไม่รันสำหรับการปฏิเสธ reversal เมื่อ reservation ของใบเบิกทดแทนถูกหยิบแล้ว โดยตรวจว่า hold และ WIP ไม่เปลี่ยน. กรณี concurrency, partial/full issue, shortage rollback ทั้ง transaction, reconciliation และ commercial trace ยังต้องเขียน/ตรวจตามแผน

## รับช่วงโดย Claude — 30 พฤศจิกายน (ยังไม่ได้รันทดสอบ)

- migration 067 รันแล้วทั้ง `cps_db` และ `cps_db_test` (ตามคำสั่งผู้ใช้). แก้ compile error `ProductionHoldOrigin.sourceLotId` (เอา `nullable` ออกจาก `@PrimaryColumn`) แล้ว restart API ครั้งเดียวในรอบนั้น; หลังจากนั้นไม่ได้ restart อีก. watcher ใน container รายงาน `Found 0 errors` หลังการแก้ backend รอบนี้ (เป็นการ compile อัตโนมัติ ไม่ใช่การรัน test)
- เพิ่ม parameter `outerManager`/`manager` (ใช้เฉพาะ test) ให้ `MaterialJobOrdersService.pick/issue`, `AmendService.amend`, `HoldService.releaseRepair`, `BoardService.board`, `ReconciliationService.reconcile` เพื่อให้ e2e แบบ rollback อ่าน/เขียนใน transaction เดียวกันได้; การเรียกจาก controller ไม่เปลี่ยน
- เพิ่ม e2e ใน `test/production/production-holds.e2e-spec.ts` (ยังไม่ได้รัน): สอง REPLACEMENT ใช้ใบจัดงาน/รายการแจ้งปัญหาเดียวกัน, อะไหล่นอก BOM → 400, สต็อกไม่พอ → 409 พร้อม shortfalls, ใบแรกได้สต็อกที่เหลือ ใบถัดไป → 409, ธุรกรรมที่สองรอ lock ของธุรกรรมแรก (`lock_timeout` → 55P03), reservation ทดแทนลด available ของการอนุมัติแผน, ปล่อย REPLACEMENT ด้วยมือ → 409, จ่ายบางส่วนแล้วจ่ายครบ → ปล่อย hold เฉพาะตอนครบ + board/reconcile, board แสดง hold และ hold เปิดกันไม่ให้ order เสร็จ, amend ถูกปฏิเสธเมื่อ request มี hold. fixture ใช้ BOM แบบ DRAFT ที่สร้างใน transaction และวัสดุที่มีสต็อกจริงใน `cps_db_test`; tag ของ fixture มีส่วนสุ่มกันชนกันข้าม transaction
- frontend: `hold-list.tsx` แสดงสถานะใบจัดงานเป็นภาษาไทยจาก `STATUS` ของ `job-order-table.tsx`
- ยังไม่ได้ทำ/ยังไม่ตรวจ: e2e ของ commercial trace (`commercialTrace` อ่านผ่าน dataSource จึงต้องเพิ่ม manager ก่อน), regression plan job order (plan pick → partial → issue-all), การแยก fixture ไป `test/production/fixtures.ts` ตามแผน, typecheck/lint/test ฝั่ง dashboard, ทดสอบในเบราว์เซอร์, review รอบสุดท้าย. ห้ามถือว่าผ่านจนกว่าจะรัน `pnpm test:production` และ `pnpm test` ทั้งสอง repo
- 30 พฤศจิกายน (ต่อ): รัน `pnpm test:production` ใน container บน `cps_db_test` ตามคำสั่งผู้ใช้. รอบแรก 40/41 ผ่าน: ที่ล้มคือค่าที่ test คาดผิด (รอผลิตหลังปล่อย hold = 7 ที่ไม่ได้ใช้ + 3 ที่ปล่อย = 10) แก้ test แล้วรันชุด holds ใหม่ 20/20 ผ่าน; `production-lot` และ `production-plan-concurrency` ผ่านในรอบแรก (ชุดเหล่านี้ commit ข้อมูลทดสอบจริงลง `cps_db_test` ตามเดิม). ยังไม่ได้รัน unit test (`pnpm test`) ของ cps-api, ฝั่ง dashboard ยังไม่ได้ typecheck/test/browser และยังไม่มี e2e ของ commercial trace กับ regression ใบจัดงานจากแผน


## Codex 30 พ.ย. — transaction regression

เพิ่ม transaction manager injection และ e2e plan partial/full issue และ commercial replacement trace ยังไม่ได้รัน ดูข้อจำกัดล่าสุดที่ root handoff.md; รอบก่อนคำสั่ง Python ไม่ได้เขียนไฟล์จริง จึงแก้ในรอบนี้


## Code review — 30 พ.ย.

ดู root handoff.md: แก้การระบุ BOM ตาม plan line และข้อความเมื่อ mutation สำเร็จแต่ refresh ล้ม (ยังไม่ทดสอบ); พบ SCRAP เหตุผลซ้ำอาจชน ledger และยังขาด order-wide conservation check ทั้งสองยังต้องแก้


## สองประเด็นจาก review — แก้แต่ยังไม่ทดสอบ

รวม SCRAP เหตุผลซ้ำก่อน FIFO และเพิ่ม reconciliation ตรวจยอดรวมรวม OPEN holds พร้อม e2e ที่ยังไม่รัน ดู trade-off ลำดับและสมการใน root handoff.md


## FIFO draw order and migration 068

SCRAP rows now preserve their original order and use correlationId in the prepared index migration 068; REVERSAL keys use the original transaction id. Migration has not been run; duplicate reasons return 409 until applied. Ordering/origin/reversal e2e has not been run. See root handoff.md.


## ผลทดสอบล่าสุด 30 พ.ย.

Migration 068 รันบน cps_db_test เท่านั้น; backend production 46 ผ่าน 1 ข้าม, backend unit 650 ผ่าน 1 ข้าม, dashboard 465 + pretest 2 ผ่าน, typecheck และ lint ผ่าน; opt-in race และ browser ยังไม่ตรวจ ไม่มี migration dev หรือ restart API ดู root handoff.md
