# Handoff: Production defect holds — ส่งต่อให้ Codex (30 พ.ย. 2026)

## แยก patch 12 งานและ dependencies — 1 ธ.ค. 2026

- คัดแยกบน checkout `D:/project-cps/New/.codex-twelve-dashboard` และ `.codex-twelve-api` จาก HEAD เดิม ไม่แก้ index/source ของ repo จริง; แยก stock preview, การหยิบด้วยมือ/บังคับหยิบก่อนจ่าย และ tag/timezone ออกจากชุดนี้ คงกติกา PLAN เดิมตามแผน; คง pg-save fix และการแสดง decimal material trace ที่เกี่ยวกับความถูกต้อง
- Patch `docs/handoffs/delivery-snapshots/dashboard-twelve-tasks.patch` และ `api-twelve-tasks.patch`; ฐาน HEAD, tree, dependencies และข้อแตกต่างจาก dev บันทึกใน `docs/handoffs/delivery-snapshots/twelve-tasks-notes.md`; ตรวจ apply ใน index ชั่วคราวแล้ว tree ตรง checkout ที่ทดสอบ ไม่มี staging/commit ใน repo จริง
- API unit ผ่าน 104 suites / 646 tests ข้าม 1; production integration บนฐานสำเนา `cps_twelve_20261201_test` ผ่าน 47 ข้าม 1 และ opt-in concurrency รันแยกผ่าน 1/1; API TypeScript ผ่าน Dashboard 466 tests + pretest 2, ESLint และ typecheck ผ่าน; ยังไม่ได้ตรวจ browser ของชุดที่แยก (ผล browser ก่อนหน้าเป็น dev working tree)
- ไม่ลบข้อมูลทดสอบเดิมหรือ commit; ฐานทดสอบสำเนาใหม่นี้ยังอยู่ และไม่ได้ run migration บน dev รอบนี้

## ตรวจ diff ราย hunk และเตรียม snapshot — 1 ธ.ค. 2026

- ตรวจ diff working tree เทียบ dashboard HEAD `8ba383ba2ee7084ebb627a9519c3c35793a01ed0` และ API HEAD `ad39d7bc9dbc30c556048a83c7bcf31269a8d07a` แยกด้าน spec และมาตรฐาน; ขอบเขต hunk และ dependency ของไฟล์ผสมบันทึกใน `docs/handoffs/2026-12-01-delivery-review.md` ไม่ stage ลง index จริงและไม่ commit
- พบและแก้ commercial trace แสดงจำนวนวัตถุดิบทศนิยมเป็นจำนวนเต็ม เช่น 0.25 เป็น 0 โดยแสดงได้ถึง 4 ตำแหน่ง; พบการเปิดแก้ใบจ่ายแปลง decimal string ผ่าน Number ซึ่งอาจปัดค่า numeric(18,4) จึงเปลี่ยนให้ตัด trailing zero แบบ string โดยไม่ปัด เพิ่ม regression ทั้งสองกรณี
- Dashboard `pnpm test` ผ่าน 467 tests และ pretest 2; `pnpm lint` และ `pnpm exec tsc --noEmit -p tsconfig.json` ผ่าน Backend ไม่เปลี่ยนในรอบนี้ ผล unit 657 และ production integration 47 ข้าม 1 จากรอบก่อนยังเป็นหลักฐานล่าสุด
- เตรียม patch snapshot ทั้งสอง repo เพื่อเก็บ source/test ตาม working tree รวมงานอื่นที่ปะปนตาม review; **ไม่ใช่ patch เฉพาะ 12 งาน** ห้ามเลือกบาง hunk โดยไม่รวม dependencies และทดสอบใหม่ ไม่รวมภาพ/ไฟล์ uploads และไม่ได้ลบข้อมูลทดสอบ
- Snapshot อยู่ใน `docs/handoffs/delivery-snapshots/dashboard-complete-snapshot.patch` และ `api-complete-snapshot.patch`; สร้าง/ตรวจด้วย Git index ชั่วคราวโดยเทียบ tree หลัง apply กับ tree ต้นทาง ไม่แตะ staging index ของผู้ใช้; อ่าน hunk map ก่อนส่งมอบเพราะ snapshot รวมงานอื่นด้วย

## ตรวจฐาน dev และจัดรายการส่งมอบ — 1 ธ.ค. 2026

- ตรวจผ่าน transaction แบบ READ ONLY ยืนยันฐาน `cps_db`, session timezone `Asia/Bangkok`, migration 066/067/068, ตาราง holds/origins, คอลัมน์ qty_held/released_from_hold_id, ชนิดใบจัดงานและรูปแท็ก รวมทั้ง unique index 068 ครบ; องค์กร CPS active, BOM สินค้าและวัตถุดิบ non-scrap ที่หน่วยต่าง stock unit เท่ากับ 0 ณ เวลาตรวจ
- ตาราง material_processings ยังเป็น timestamp without time zone มี 1 แถว ค่า 2026-12-01 07:27:44.463825; ตรวจ schema และค่าจริงได้ แต่หลักฐานแถวเดียวไม่ยืนยัน timezone ในฐานอื่น รายการทดสอบ SHEET/COIL บน dev ยัง active และไม่ได้ลบหรือแก้
- จัดรายการไฟล์ snapshot ทั้งสอง repo ตามกลุ่มงานพัก/ผลิต, รับเข้า/แปรรูป, งานอื่น/ไฟล์ร่วม, เอกสาร และไฟล์อัปโหลดใน `docs/handoffs/2026-12-01-delivery-file-inventory.md` ไม่ stage ย้าย ลบ หรือ commit; การจัดกลุ่มอิงชื่อไฟล์ ต้องตรวจ diff ราย hunk ก่อนเลือกส่งมอบ โดยเฉพาะไฟล์ร่วมและ uploads
- Backend unit `pnpm test -- --runInBand` ผ่าน 105 suites / 657 tests ข้าม 1 suite / 1 test; production integration ทุก suite บน `cps_pg_release_20261201_test` ผ่าน 3 suites / 47 tests ข้าม 1 opt-in ที่เคยรันแยก ทั้งชุดเปิด trace deprecation และไม่มี warning; test concurrency ล้าง/ยกเลิกเฉพาะ fixture ใหม่ของตัวเองในฐานทดสอบแยก
- Dashboard `pnpm test` ผ่าน 465 และ pretest 2; `pnpm lint` และ `pnpm exec tsc --noEmit -p tsconfig.json` ผ่าน; ไม่รัน migration, ไม่ลบข้อมูลทดสอบเดิม และไม่ commit

## แก้ pg deprecation warning — 1 ธ.ค. 2026

- trace เดิมชี้ `ProductionPlansService.releaseReservations` ส่ง reservation หลายรายการเข้า TypeORM `save` ครั้งเดียว จน SubjectExecutor ส่ง update ซ้อนกันบน client เดียว เปลี่ยนเป็น await บันทึกทีละรายการภายใน transaction เดิม โดยคงเวลา release เดียวกันและเหตุผล/ผู้ดำเนินการ เพิ่ม unit regression 3 reservations; ทดสอบก่อนแก้ล้มตามที่คาดและหลังแก้ `production-plans.service.spec.ts` ผ่าน 17/17
- ระหว่างทดสอบพบ warning ชนิดเดียวกันอีกที่ `ReversalService.reversePacking` จาก `packageRepo.save(packages)` จึงเปลี่ยนให้บันทึก package ทีละรายการใน transaction เดิมด้วย production lot integration ครอบคลุมการย้อนบรรจุ
- สร้างฐานสำเนาใหม่ `cps_pg_release_20261201_test` จาก `cps_db_test` ทดสอบด้วย `NODE_OPTIONS=--trace-deprecation`: production lot และ plan concurrency ผ่าน 2 suites / 21 tests โดยไม่มี deprecation warning; production holds ผ่าน 26 tests ข้าม 1 opt-in และไม่มี warning ข้อมูลเก่าไม่ได้ลบ ฐานสำเนาใหม่นี้ยังอยู่ ชุด concurrency ล้างเฉพาะแผนที่ตัวเองสร้างในฐานสำเนา
- `git diff --check` ผ่านทั้งสอง repo; API dev watcher โหลดการแก้ใหม่อัตโนมัติและเริ่มทำงานสำเร็จตามสิทธิ์ restart เดิม ไม่ได้รัน migration หรือ commit

## ตรวจไฟล์ค้างและ production integration สองชุด — 1 ธ.ค. 2026

- ตรวจ `git status --short --untracked-files=all` และ `git diff --check` ทั้งสอง repo: dashboard มีไฟล์ tracked ที่แก้ 61, source/test untracked 4, เอกสาร/แผน/handoff untracked 8; cps-api มี tracked ที่แก้ 40, source/test/migration untracked 17 และไฟล์อัปโหลด untracked 46 (นับไฟล์ ไม่ใช่ไดเรกทอรี) ตัวเลขเป็น snapshot รอบนี้ ไม่ได้ stage หรือ commit
- ไฟล์ untracked ที่เป็นส่วนของงานและต้องพิจารณารวมเมื่อจัดชุดส่งมอบ: dashboard `src/components/production-lots/hold-list.tsx`, `src/lib/production-holds.ts`, `src/lib/production-holds.test.ts`, `src/lib/material-processing-time.ts`, แผน/spec/handoff ใน `docs/` และ `handoff.md`; API `src/common/package-availability*`, migration 066/068, `src/modules/production/production-holds/*`, hold/trace specs และ `test/production/production-plan-concurrency.e2e-spec.ts` ไฟล์ tracked มีทั้ง production, receiving, engineering และ sales ที่ต้องแยกตามงานจริง ไม่ควรเหมารวมทั้งหมด
- API ยังมีรูป untracked ใต้ชื่อโฟลเดอร์ที่ Git แสดง `D/project-cps/New/image/` และไฟล์ใต้ `uploads/materials-disbursement/`; อาจเป็นไฟล์ใช้งาน/ข้อมูลทดสอบ ตรวจการอ้างอิงและนโยบายจัดเก็บก่อนจัดชุดส่งมอบ ห้ามลบหรือเพิ่มเข้า commit โดยเหมารวม แพตช์ `docs/handoffs/material-processing-timezone.patch` เป็นบันทึกแพตช์ที่ apply ไปแล้ว ไม่ควร apply ซ้ำ
- สร้างฐานสำเนาใหม่ `cps_review_20261201_1609_test` จาก `cps_db_test` โดยไม่แก้ฐานเดิม ปรับ guard ใน `production-plan-concurrency.e2e-spec.ts` ให้ยอมรับเฉพาะ `PRODUCTION_TEST_DB` ที่ตรง current_database และลงท้าย `_test` จากเดิมบังคับชื่อ `cps_db_test` จากนั้นรัน `production-lot.e2e-spec.ts` และ `production-plan-concurrency.e2e-spec.ts` ผ่าน 2 suites / 21 tests; concurrency รันซ้ำแบบ trace ผ่าน 1/1 ด้วย ตัวทดสอบล้าง/ยกเลิกเฉพาะแผนที่สร้างใหม่ภายในฐานสำเนานี้ ฐานเดิมไม่ถูกแตะ
- มี pg 8 deprecation warning: trace ชี้ TypeORM `SubjectExecutor.executeUpdateOperations` จาก `ProductionPlansService.releaseReservations` ขณะยกเลิกแผน ทดสอบยังผ่าน แต่ต้องทบทวนการ save reservations หลายรายการก่อนอัปเกรด pg 9; รอบนี้ไม่ได้แก้ production code จาก warning นี้
- ตรวจแล้วฐาน `cps_db`, `cps_db_test`, `cps_ui_1796083136328_test` และฐานสำเนาใหม่ยังอยู่ ไม่ลบข้อมูลทดสอบเดิม ไม่รัน migration ไม่ restart API และไม่ commit

## ตรวจโค้ดและไฟล์รอบสุดท้าย — 1 ธ.ค. 2026

- ตรวจ working tree เทียบ HEAD ของ dashboard และ cps-api แยกด้าน spec และมาตรฐาน โดยเน้นงานพัก/เบิกทดแทน/การแปรรูป; ไม่พบประเด็นอื่นที่ยืนยันได้จากการตรวจเฉพาะจุดนี้ การเปลี่ยนแปลงมีขนาดใหญ่และรวมงานอื่น จึงไม่ใช่การรับรองทุก hunk
- พบว่า Product BOM อาจระบุหน่วยต่างจากหน่วยสต็อก แต่ replacement BOM รวมจำนวนแล้วแสดงเป็นหน่วยสต็อกโดยไม่แปลง ตรวจข้อมูล dev แบบอ่านอย่างเดียวพบกรณีนี้ 0 แถว ณ เวลาตรวจ แก้ `replacement-bom.ts` ให้ตรวจทั้ง product/material BOM และตอบ 409 ก่อนสร้างงานพักหรือจองเมื่อหน่วยไม่ตรง โดยไม่ได้สร้างกติกาแปลงหน่วยเอง
- regression unit ครอบคลุม BOM สองชนิด; PostgreSQL integration บน `cps_db_test` เพิ่มกรณีหน่วยไม่ตรงและยืนยันไม่มี hold โดยใช้ transaction rollback ชุด `production-holds.e2e-spec.ts` ผ่าน 26 tests ข้าม 1 กรณีแข่งจองแบบ commit ซึ่งเคยทดสอบแยกแล้ว
- หลังแก้ รัน backend unit ทั้งชุด `pnpm test -- --runInBand`: ผ่าน 105 suites / 656 tests ข้าม 1 suite / 1 test; ไม่ได้รัน production integration อีกสอง suite รอบนี้เพราะบางกรณี commit และลบ fixture ของตนเอง ขัดกับข้อกำหนดรอบนี้ที่จะไม่ลบข้อมูลทดสอบ
- สถานะไฟล์: ทั้งสอง repo มี tracked/untracked จำนวนมาก รวมงานอื่น, migration/source/spec ที่ยังไม่ track และภาพกับ uploads ใน cps-api ต้องแยกตรวจตามรายการจริงก่อน commit; `git diff --check` ผ่านทั้งสอง repo ไม่ลบข้อมูลทดสอบหรือ commit
- API dev watcher โหลดโค้ดใหม่อัตโนมัติตามสิทธิ์ restart ที่ผู้ใช้ให้ไว้ก่อนหน้า; ไม่มี migration ในรอบนี้ ผล dashboard tests รอบก่อน 465 + pretest 2 ไม่ได้รันซ้ำหลังแก้ backend

## อัปเดตล่าสุด — 1 ธ.ค. 2026: ติดตั้ง timezone API แล้ว

- ผู้ใช้อณุญาต restart API dev; apply `docs/handoffs/material-processing-timezone.patch` กับ cps-api แล้ว watcher คอมไพล์ 0 errors และโหลด process ใหม่ PID 3457; ตรวจไฟล์ dist มี SQL offset ใหม่ และ HTTP dev ตอบ 401 เมื่อไม่ส่ง credentials แสดงว่า API ตอบสนองตาม guard ไม่ได้รัน migration
- ตรวจ response HTTP จริงกับฐานทดสอบแยก `cps_ui_1796083136328_test` ด้วย Nest test application ที่โหลด AppModule และ service จริง ใช้ Supertest และ override guards เฉพาะ test harness (ไม่ใช่การทดสอบ authentication): สร้างรายการ 201, ส่ง requestKey เดิมซ้ำ 201, history 200; ทั้งสาม `createdAt` เท่ากับค่าในฐาน `2026-12-01T15:53:29.347+07:00` รายการทดสอบ processing id 2 ถูกบันทึกในฐานทดสอบนี้ ไม่ได้สร้างรายการบน dev และไม่ได้ลบฐานทดสอบ
- `pnpm exec jest material-processing.service.spec.ts --runInBand` บน source ที่ติดตั้งแล้วผ่าน 15/15; dashboard `pnpm test` ผ่าน 465 tests และ pretest 2 tests. ไม่ได้รัน backend ทั้งชุดซ้ำในรอบนี้ (ผลสำเนาแพตช์รอบก่อน 654 ผ่าน 1 ข้าม)
- แพตช์สมมติ historical `inventory.material_processings.created_at` เป็น Bangkok wall time ตามหลักฐาน dev; history และ response การสร้าง/ส่งซ้ำเท่านั้นที่ปรับ ไม่ได้อ้างว่าแก้ timezone ทุกตารางหรือทุก API ควรตรวจข้อมูลย้อนหลังของฐานอื่นก่อน rollout

## อัปเดตล่าสุด — 1 ธ.ค. 2026: เตรียมติดตั้ง timezone API

- ผู้ใช้ขอติดตั้งแพตช์และตรวจ response จากการสร้างกับ history พร้อมทดสอบ backend/dashboard; ก่อนหน้ายังมีข้อห้าม restart API และ Nest watcher จะตรวจ source ที่ bind mount จึงถามผู้ใช้ว่าอนุญาตให้ API restart หรือไม่ ขณะบันทึกนี้ยังไม่ได้รับคำตอบ และยังไม่ได้ apply แพตช์ลง API dev
- เตรียมสำเนาแยก `D:/project-cps/New/.codex-timezone-stage` และปรับแพตช์ `docs/handoffs/material-processing-timezone.patch` ให้ history และ response จากการสร้างใหม่/การส่ง requestKey ซ้ำคืน `createdAt` พร้อม `+07:00` จากค่าจริงในฐาน รวมทั้งกำหนด transaction timezone; `git apply --check` กับ cps-api ผ่าน ข้อมูลเก่าสมมติว่าเก็บ Bangkok wall time ตามหลักฐานที่ตรวจใน dev ต้องยืนยันก่อนใช้กับฐานอื่น
- ทดสอบสำเนาแพตช์เฉพาะ `material-processing.service.spec.ts` ผ่าน 15 กรณี รวม response สร้าง/ส่งซ้ำ/history โดยใช้ mock; ชุด backend ทั้งหมดในสำเนาผ่าน 105 suites / 654 tests ข้าม 1 suite / 1 test หลังจัดไฟล์ environment สำหรับสำเนา (รอบแรกขาด environment ทำให้ 1 test ล้ม จากนั้นแก้และรันทั้งชุดใหม่ผ่าน; ลบไฟล์ environment ที่คัดลอกแล้ว) ยังไม่ใช่การตรวจ HTTP response จริงกับฐานข้อมูล และยังต้องตรวจหลังติดตั้ง
- ทดสอบ source เดิม: backend unit 105 suites ผ่าน 653 tests, ข้าม 1 suite/1 test; dashboard ผ่าน 465 tests และ pretest 2 tests ผลเหล่านี้ไม่ยืนยันแพตช์ที่ยังไม่ได้ติดตั้ง ไม่ได้ restart API หรือรัน migration

## อัปเดตล่าสุด — 1 ธ.ค. 2026: ภาพแท็กและ timezone แปรรูป

- ตรวจหน้า dev `/material-processing` ในเบราว์เซอร์ที่ล็อกอินแล้ว: กดภาพย่อแท็กของ CCI-26M01-003 เปิด dialog ภาพเต็มจริง มีลิงก์ดาวน์โหลด และกด Escape ปิดได้ เปลี่ยนจากลิงก์เปิดแท็บใหม่มาใช้ `MaterialPcImagePreview` ร่วมกัน
- ฐาน dev เก็บ `inventory.material_processings.created_at` เป็น `timestamp without time zone` โดยข้อมูลที่ตรวจเป็นเวลา Bangkok แต่ API container ใช้ timezone UTC ทำให้ `pg` ส่งค่า wall time เดิมพร้อม `Z` ผิดความหมาย; หน้าจอใช้ `src/lib/material-processing-time.ts` รองรับรูปแบบ legacy และ ISO ที่ระบุ offset โดยแสดง Asia/Bangkok ทั้งตารางและประวัติ ตรวจหน้าจอแล้วเวลา 07:27:44 แสดงตรงกับข้อมูลที่ตรวจ
- แพตช์ API อยู่ที่ `docs/handoffs/material-processing-timezone.patch` และ `git apply --check` ผ่าน **ยังไม่ได้ apply และ API ที่ทำงานยังเป็นพฤติกรรมเดิม**: source cps-api เป็น bind mount และ Nest watch เปิด polling การแก้ source อาจทำให้ API รีสตาร์ตอัตโนมัติ ซึ่งผู้ใช้ห้าม แพตช์กำหนด transaction timezone สำหรับการสร้างรายการและให้ history ส่ง timestamp พร้อม `+07:00` โดยสมมติข้อมูลเก่าเป็น Bangkok wall time ตามหลักฐาน dev; ไม่ใช่การแก้ timezone ทุก endpoint และ response จากการสร้างรายการยังต้องตรวจแยก
- ตรวจนิพจน์ SQL แบบอ่านอย่างเดียวบนฐานทดสอบแยกภายใต้ session UTC และ Asia/Bangkok ได้ค่า offset เดียวกัน ยังไม่ได้ compile หรือรันทดสอบ backend กับแพตช์ หลังอนุญาตให้เปลี่ยน API ต้องตรวจข้อมูลย้อนหลังและ response อื่น ๆ, apply แพตช์, ทดสอบ backend/dashboard และตรวจผล API จริงก่อนถือว่าแก้ครบ ระวัง helper legacy ตั้งสมมติฐานเฉพาะ API เดิมที่ process timezone เป็น UTC
- รอบนี้ไม่ restart API, ไม่รัน migration, lint, typecheck หรือ tests; PID API เดิม 77 ยังทำงาน ตรวจเฉพาะเบราว์เซอร์และ SQL ตามข้างต้น

งานนี้คือฟีเจอร์ "งานพักจากของเสีย" ของใบสั่งผลิตแบบ LOT ในหน้าต่าง "บันทึกผลิต" ของเสียแต่ละแถวเลือกได้ 3 แบบ:

- **เสียทิ้ง** (SCRAP): ทำงานเหมือนเดิม
- **ต้องเบิกใหม่** (REPLACEMENT): สร้างใบเบิกอะไหล่ทดแทนและรายการแจ้งปัญหา ชิ้นงานกลับไปรอผลิตที่ขั้นตอนเดิมเมื่อจ่ายอะไหล่ครบ
- **รอซ่อม** (REPAIR): ระบุผู้รับไปซ่อมและกำหนดเสร็จ ชิ้นงานกลับไปรอผลิตเมื่อกด "ซ่อมเสร็จ"

## อัปเดตล่าสุดจาก Codex — 30 พ.ย. 2026

คำสั่งผู้ใช้ล่าสุด: ทำงานต่อโดยยังไม่รันทดสอบหรือ restart API; ไม่รัน typecheck/lint/build/migration ตามข้อจำกัดเดิม และไม่ commit/push ผลทดสอบ 20/20 และ compile ด้านล่างเป็นผลที่ Claude รายงานก่อนการแก้ไขล่าสุด

- เพิ่ม optional EntityManager ให้ production plan approve/findOne, job order summary และ commercial trace เพื่อใช้ transaction เดียวในกรณีตรวจแบบ rollback โดย controller ใช้รูปแบบเดิม
- เพิ่ม e2e แบบ rollback สำหรับ approve แผน → pick → partial issue → full issue และ commercial trace ของ replacement พร้อมตรวจสิทธิ์ materials ทั้งสองกรณียังไม่ได้รัน ต้องตรวจ compilation, fixtures และผลจริงเมื่อผู้ใช้อนุญาต โดย fixture ต้องมี material ที่มี available stock อย่างน้อย 2
- ในรอบก่อน Codex แจ้งว่าเพิ่ม commercial trace และอัปเดต handoff แล้ว แต่ตรวจพบภายหลังว่าคำสั่ง Python ไม่ได้เขียนไฟล์จริง; รอบนี้เขียนซ้ำด้วย Node และตรวจเนื้อหาไฟล์แล้ว
- unit tests, dashboard typecheck/lint/tests, UI และ final review ยังไม่ได้ทำ อย่าอ้างว่าครบ 12 งาน

### ข้อสังเกตจาก source review เพิ่มเติม

- FIFO lock package ตาม id ก่อน แล้วจัดลำดับจ่ายตามวันที่รับและ id; migration ใช้ unique (job order, plan line, package) จึงยังแยก reservation ของหลาย plan line ใน package เดียวกันได้
- กรณี concurrency ที่ Claude รันก่อนหน้าใช้ lock timeout อาจติด lock ของ counter หรือ package; ต่อมาเพิ่มกรณี winner/loser แบบ opt-in แล้ว แต่ยังไม่ได้รัน
- การตรวจรอบนี้เป็นการอ่านโค้ดเฉพาะจุด ไม่ใช่ final review ทั้ง 12 งาน

### ผลตรวจโค้ดล่าสุด — ต้องทำต่อ

- **พบก่อนหน้า / แก้แล้วแต่ยังไม่ทดสอบ:** SCRAP สองแถวเหตุผลเดียวกันใน request เดียวกันที่ใช้ WIP เดียวกัน ชน unique index ของ ledger ใน process.service.ts และ migration 067 ทำให้ transaction ล้ม ต้องออกแบบรวม ledger โดยคงลำดับการจัดสรรและ box/origin ให้ถูกต้อง พร้อมเพิ่ม regression; อย่าแก้ migration 067 ที่รันแล้วโดยตรง
- **พบก่อนหน้า / แก้แล้วแต่ยังไม่ทดสอบ:** reconciliation ยังไม่มี conservation check ของจำนวนทั้ง order line รวม OPEN holds ตาม spec §7 ต้องกำหนดสมการให้ไม่ซ้ำระหว่าง lot/WIP/received/short-close และเขียนกรณีตรวจ
- **แก้แล้วแต่ยังไม่ตรวจ:** replacement BOM เลือก plan line ตาม lineNo ของ order ซึ่งสร้างจาก plan lines เรียง id แทนการเลือก target แรก พร้อม unit spec สองกรณีที่ยังไม่ได้รัน; ตรวจความเข้ากันได้ของ order เดิมและ fixture ก่อน deploy
- **แก้แล้วแต่ยังไม่ตรวจ:** produce/release repair action แยกกรณี mutation สำเร็จแต่ refresh board ล้ม และแจ้งให้รีเฟรชหน้า
- Review ด้าน spec และมาตรฐานดำเนินการโดยผู้ตรวจแยกสองราย; ไม่ได้รัน test/typecheck/lint/build/migration หรือ restart API; ต้องตรวจการทำงานจริงและแก้ประเด็นข้างต้นก่อนสรุปว่าทั้ง 12 งานเสร็จ

### แก้สองประเด็นจาก code review — 30 พ.ย. 2026

- แก้ SCRAP เหตุผลซ้ำโดยรวมจำนวนเป็น draw เดียวก่อนจัดสรร FIFO ตามตำแหน่งแถวแรกของเหตุผลนั้น ส่วน REPAIR/REPLACEMENT ยังคงแยกแต่ละ hold; เพิ่ม e2e แบบ rollback ที่มี SCRAP ซ้ำคั่นด้วย REPAIR และตรวจ reversal (ยังไม่ได้รัน) การรวมนี้อาจทำให้ชิ้นงานจากกล่องถูกแบ่งระหว่าง hold กับ scrap ต่างจากลำดับแถวดั้งเดิม ให้ทบทวน trade-off หากต้องรักษาลำดับแถวอย่างเคร่งครัด
- เพิ่ม reconciliation check line.quantity = accounted pieces: WIP remaining + intermediate ORIGIN/PROCESS lot remaining + OPEN holds + received + rejected + short closed; ไม่บวก FG/STORE lot เพราะ counted ใน received แล้ว เพิ่ม e2e ตรวจยอดก่อน/หลังกลับรายการและตรวจ hold ที่ถูกยกเลิกโดยไม่มีการคืนชิ้นงาน (ยังไม่ได้รัน) ต้องตรวจ workflow และ fixture จริงรวมทั้ง lot ที่ถูก reverse ก่อนใช้งาน
- ยังไม่รัน test/typecheck/lint/build/migration หรือ restart API ตามคำสั่งผู้ใช้; code review ที่ผ่านมาพบสองประเด็นนี้และการแก้ยังไม่ผ่าน verification จึงยังไม่ยืนยันครบ 12 งาน

### แก้การจัดสรรเมื่อแถวพักคั่น — ล่าสุด

- ยกเลิกการรวม SCRAP ที่ทำให้ลำดับเปลี่ยน: process.service.ts ประมวลผลแต่ละแถวตามลำดับเดิม และกำหนด correlationId เฉพาะ draw ของ SCRAP
- เพิ่ม migration 1790600000068-PreserveProductionDefectOrder.ts ปรับ unique index ให้แยก SCRAP ด้วย correlation_id และ REVERSAL ด้วย reverses_transaction_id โดยไม่มีคอลัมน์ใหม่ migration ยังไม่ได้รันทั้งสองฐาน และยังไม่ได้ตรวจความถูกต้องด้วยฐานข้อมูลจริง; down จะล้มอย่างปลอดภัยหากข้อมูลใหม่ชนคีย์เดิม (ต้องใช้ migration transaction)
- ก่อน migration 068 ถูกใช้ request ที่มี SCRAP เหตุผลซ้ำจะได้ 409 พร้อมข้อความภาษาไทยก่อนเขียนข้อมูล ไม่จัดเรียงแถวใหม่ ส่วน request อื่นใช้โค้ดเดิมได้; watcher อาจ reload โค้ดเองแม้ไม่มีการ restart
- เพิ่ม e2e (ยังไม่รัน) สำหรับ SCRAP 4 → REPAIR 2 → SCRAP 2 ในสองกล่องและสอง origins; คาดว่างานพักได้ origin อย่างละ 1 และกลับรายการคืนกล่องและ revision ทั้งสอง อัปเดต regression เดิมให้คาด ledger สองแถว
- ต้องรัน migration 068 เฉพาะเมื่อผู้ใช้อนุญาต แล้วตรวจ test, typecheck, lint, UI, concurrency และ code review อีกครั้ง ยังไม่ยืนยันครบ 12 งาน

### งานล่าสุด — ตรวจ migration และ rollback

- ปรับนิพจน์ unique index ของ migration 068 ให้แยก correlation_id (SCRAP) กับ reverses_transaction_id (REVERSAL) เป็นสอง expression ตามชนิดข้อมูลเดิม โดยไม่ cast bigint เป็น text; ยังไม่ได้รัน migration หรือยืนยันบน PostgreSQL
- เพิ่ม assertion ใน e2e กรณีสต็อกไม่พอว่าหลัง rollback ถึง savepoint ไม่มี hold, transaction หรือ job order ค้าง, WIP เท่าเดิม และ stock availability ไม่เปลี่ยน; ยังไม่ได้รัน และ savepoint ที่ fixture rollback เองไม่ได้พิสูจน์ boundary transaction ของ controller
- กรณี concurrent requests แข่งจนมี winner/loser จริงเขียนแล้วแบบ opt-in แต่ยังไม่ได้รัน และ migration 068, unit/e2e/dashboard checks และ browser ยังไม่ตรวจ; ผลทดสอบเก่าก่อนแก้ไม่ครอบคลุมโค้ดล่าสุด
- รอบนี้ไม่รันทดสอบ migration หรือ restart API; git diff --check ไม่ใช่การทดสอบพฤติกรรม

### เพิ่มกรณีแข่งจองสองคำขอ — ล่าสุด

- เพิ่มกรณี concurrent replacement requests ใน test/production/production-holds.e2e-spec.ts: สองคำขอใช้สต็อกว่างทั้งหมดพร้อมกัน ตรวจหนึ่งคำขอสำเร็จ อีกคำขอได้ 409 พร้อม shortfalls และไม่มี hold, ledger หรือ job order ของผู้แพ้; finally กลับรายการทุกคำขอที่สำเร็จเพื่อคืน reservation
- **ยังไม่ได้รัน และปิดไว้เป็นค่าเริ่มต้น**: ต้องกำหนด CPS_RUN_COMMITTING_HOLD_RACE=1 เมื่อผู้ใช้อนุญาตและใช้เฉพาะฐาน _test ที่ใช้ทิ้งได้ เพราะต้อง commit fixture เพื่อให้ธุรกรรมแยกกันมองเห็น และจะเหลือ fixture กับ append-only audit/ledger แม้กลับรายการแล้ว หาก process ถูกขัดจังหวะ cleanup อาจไม่ทำงาน
- กรณี opt-in นี้รันผ่านบนฐานสำเนาใช้ทิ้งได้และลบฐานสำเนาแล้ว; ดูผลล่าสุดข้างต้น

### งานล่าสุด — ป้องกัน reason ID รูปแบบต่างกัน

- ก่อน migration 068 ตัวตรวจ SCRAP เหตุผลซ้ำแปลง reason ID ที่เป็นตัวเลขเป็นรูปแบบมาตรฐานก่อนเทียบ เพื่อให้ค่าเช่น 01 และ 1 ถูกมองเป็น ID เดียวกันเหมือน PostgreSQL และตอบ 409 ก่อนเริ่มเขียน แทนที่จะหลุดไปชน index เดิม
- การแก้นี้ยังไม่ได้รันทดสอบ; ไม่ได้รัน migration หรือ restart API

### ผลตรวจล่าสุด — 30 พ.ย. 2026

- ผู้ใช้ออกคำสั่งให้รัน migration 068 เฉพาะ cps_db_test และรันทดสอบ backend/dashboard โดยห้ามรัน migration ฐาน dev หรือ restart API
- ตรวจ current_database() ได้ cps_db_test, migration:show พบค้างเฉพาะ 068; รัน PreserveProductionDefectOrder1790600000068 สำเร็จและ COMMIT บน cps_db_test เท่านั้น; cps_db ยังค้าง 068
- production integration: 3 suites ผ่าน, 46 ผ่าน 1 ข้าม; กรณีแข่งจองที่ commit fixture ข้ามไว้เพราะต้องใช้ฐานทดสอบแบบใช้ทิ้งได้และทิ้ง append-only history; มี pg deprecation warning
- backend unit รอบแรก 100 suites ผ่าน 4 ล้ม 1 ข้าม: mock/controller tests เก่า 4 ไฟล์; ปรับ fixture/mocks แล้วรันเฉพาะจุด 5 suites / 90 tests ผ่าน และรันทั้งชุดซ้ำผ่าน 104 suites, 650 tests, ข้าม 1 suite / 1 test
- dashboard: pnpm test ผ่าน 465 tests (+ pretest 2), pnpm exec tsc --noEmit -p tsconfig.json ผ่าน, pnpm lint ผ่าน
- ยังไม่ทดสอบ browser, ยังไม่รัน opt-in concurrency ที่ commit ข้อมูล และยังไม่ restart API หรือรัน migration บน dev; ผลทดสอบทั้งหมดอ้างตามรอบที่ระบุข้างต้น

### ผลทดสอบแข่งจองและเบราว์เซอร์ — ล่าสุด

- สร้างฐานสำเนาใช้ทิ้งได้ cps_hold_race_1796020684025_test จาก cps_db_test แล้วรัน test แบบ opt-in โดย PRODUCTION_TEST_DB ชี้ฐานสำเนา: concurrent replacement requests have one winner ผ่าน 1/1 (อีก 46 กรณีถูกกรองออก) จากนั้นตรวจว่าไม่มี connection และลบเฉพาะฐานสำเนาที่สร้างขึ้นแล้ว
- บน Chrome session ที่ล็อกอินอยู่ซึ่งต่อฐาน dev: เปิดบอร์ดใบสั่งผลิตและฟอร์ม พบการเตือนกำหนดเสร็จย้อนหลังถูกต้อง; เลือกประเภทเบิกทดแทนพบ BOM สองรายการ ค่าเริ่มต้น 1 และเลือก checkbox ได้; ตัวกรองประเภทเบิกทดแทนเปลี่ยน URL และแสดงผลว่าง/ชิปถูกต้อง ไม่มีการบันทึกธุรกรรมใน dev
- ยังตรวจ UI แบบบันทึก/ปล่อยซ่อม การสร้างใบเบิกจริง badge งานพัก รายละเอียดและใบพิมพ์ทดแทนไม่ได้: session นี้ชี้ฐาน dev ที่ยังไม่ได้รัน migration 068 และไม่มีใบเบิกทดแทน ต้องเตรียม dashboard/API แยกให้ชี้ฐานทดสอบที่ใช้ทิ้งได้โดยไม่ restart API เดิม แล้วให้ผู้ใช้ล็อกอินเอง ห้ามใช้ seed credentials
- ไม่ได้รัน migration บน dev หรือ restart API; ผล backend/dashboard อัตโนมัติรอบก่อนยังคงเดิม

### สภาพแวดล้อมตรวจหน้าจอแยก — 1 ธ.ค. 2026

- สร้างฐานสำเนาทิ้งได้ cps_ui_1796081219060_test จาก cps_db_test (รวม migration 068) และ API แยก container cps-ui-test-1796081219060 ที่ 127.0.0.1:3301; API dev เดิมไม่ได้ restart และฐาน dev ไม่ได้ migrate
- Dashboard สำเนาเฉพาะกิจอยู่ที่ C:/Users/USER/AppData/Local/Temp/cps-ui-test-1796081219060 รัน webpack dev 127.0.0.1:3300 ชี้ API ทดสอบโดยตรง; เป็นสำเนาไม่ใช่ source of truth
- ให้ผู้ใช้ล็อกอินเองบน dashboard ทดสอบ ห้ามใช้ seed credentials จากนั้นตรวจสร้างงานพักซ่อม, badge, ปล่อยซ่อม, เบิกทดแทน, badge/filter/detail/print และ toast บนฐานสำเนา หลังจบให้หยุดเฉพาะ container และ process ทดสอบ และลบเฉพาะฐานสำเนาหลังตรวจ connection; ห้ามแตะ API หรือฐาน dev
- หากผู้ใช้ล็อกอินไม่ได้เพราะรหัสผ่านในฐานสำเนาไม่ตรง ต้องประเมินวิธีทดสอบที่ผู้ใช้ควบคุมเอง ห้ามดึงหรือสร้าง credentials โดยพลการ

### Dashboard ทดสอบแยกพร้อมล็อกอิน — 1 ธ.ค. 2026

- ใช้ dashboard สำเนาที่ D:/project-cps/New/.codex-ui-test-1796081219060 เปิด http://127.0.0.1:3302 (HTTP /login 200) ชี้ API เฉพาะกิจ 127.0.0.1:3301 และฐาน cps_ui_1796081219060_test; Next สำเนาเปิด turbopack.root ที่ D:/project-cps/New เพื่ออ่าน dependencies ผ่าน junction
- สำเนาชั่วคราวที่ C:/Users/USER/AppData/Local/Temp/cps-ui-test-1796081219060 บน 3300 มีปัญหา webpack ข้ามไดรฟ์และไม่ใช้สำหรับตรวจ; เก็บ process 48701 ไว้หยุดหลังจบ ส่วน dashboard ที่ใช้จริง process 28996
- ต้องให้ผู้ใช้ล็อกอินเองในเบราว์เซอร์ 127.0.0.1:3302 ห้ามใช้ seed credentials; หลังตรวจให้หยุด process ทั้งสอง เฉพาะ container cps-ui-test-1796081219060 แล้วลบฐานสำเนาอย่างปลอดภัย

### ผลตรวจ UI บนฐานสำเนา — 1 ธ.ค. 2026

- ผู้ใช้ล็อกอินด้วยตนเองบน in-app browser พอร์ต 3302 ซึ่งเชื่อม API แยกและฐาน cps_ui_1796081219060_test
- สร้างใบสั่งผลิต PO-20261130-0001 บนฐานสำเนา; บันทึก REPAIR 1 ชิ้น เห็น badge รอซ่อม 1 และรอผลิตลด 10 → 9; กดซ่อมเสร็จแล้วรอผลิตกลับเป็น 10
- บันทึก REPLACEMENT 1 ชิ้น เลือก MAT-001 สร้าง JO-20261130-0003 และ issue report เห็น toast/link, badge รออะไหล่ 1, รายละเอียดและใบจัดงานในรายการพร้อม badge; กรองประเภทเบิกทดแทนแล้วเหลือ 1 รายการ; หยิบและจ่ายครบแล้ว กลับบอร์ดพบรอผลิต 10 และไม่มี hold เปิด
- กดพิมพ์เปิด print preview 1 หน้า เห็นสี่ช่องลงนาม แล้วกดยกเลิก ไม่ได้ส่งเครื่องพิมพ์; ตัวอย่างเล็กจึงไม่ได้ยืนยันชื่อช่องทุกช่องด้วยสายตา
- หยุดและลบเฉพาะ container cps-ui-test-1796081219060 และลบฐานสำเนา cps_ui_1796081219060_test หลังตรวจว่าไม่มี connection แล้ว; ไม่ restart API เดิมและไม่รัน migration บน dev
- Dashboard ทดสอบสอง process หยุดแล้ว แต่ auto-review ปฏิเสธการลบโฟลเดอร์สำเนา D:/project-cps/New/.codex-ui-test-1796081219060 และ C:/Users/USER/AppData/Local/Temp/cps-ui-test-1796081219060 จึงยังค้างทั้งคู่; node_modules ภายในเป็น junction ไปยัง workspace ห้ามลบแบบตาม junction

### สถานะล่าสุดของ 12 งานและชื่อช่องลงนาม — 1 ธ.ค. 2026

- ชื่อที่กำหนดใน job-order-print-sheet.tsx เรียงซ้ายไปขวา: ผู้เบิก, ผู้จัดการโรงงาน, QC, ผู้จ่าย (PC) ตรงแผน Task 12; print preview จริงรอบก่อนเปิดได้ 1 หน้าและเห็น 4 ช่อง แต่ภาพเล็กจนยังอ่านชื่อแต่ละช่องจากภาพไม่ได้ จึงยืนยันข้อความจาก source ไม่ใช่จากภาพพิมพ์ที่ขยายแล้ว
- งาน 1–2: schema และ FIFO/job-order reservation มีโค้ดและผลทดสอบ; 067 อยู่ทั้ง test/dev, 068 อยู่เฉพาะ test และยังไม่รันบน dev ตามคำสั่ง
- งาน 3–8: โค้ด hold, release, reversal, reconciliation/trace และ integration ผ่านตามผลด้านล่าง; concurrency สองคำขอผ่าน 1/1 บนฐานสำเนาที่ลบแล้ว; fixture ร่วม test/production/fixtures.ts ตามแผนยังไม่ได้แยก
- งาน 9–12: dashboard API/actions/helpers, produce form, board และ job-order list/detail/print มีโค้ด; test 465 (+ pretest 2), typecheck และ lint ผ่านตามผลก่อนหน้า; UI ฐานสำเนาตรวจ repair hold/release และ replacement สร้าง/หยิบ/จ่ายครบ, list/filter/detail และ print preview แล้ว
- ยังไม่ได้ยืนยันด้วย browser: งานพักในขั้นหลังจากสแกน QR จนปล่อยแล้วพิมพ์ QR ใหม่ และอ่านชื่อทั้งสี่จากภาพพิมพ์ที่ขยายชัด; การจ่ายบางส่วนแล้วจ่ายครบมี integration test ผ่าน แต่ยังไม่ได้ตรวจผ่าน UI ใน flow ดังกล่าว
- ผล automated tests ผ่าน ณ รอบ 30 พ.ย. ก่อนงานอื่นที่อาจแก้ไฟล์ภายหลัง; ตรวจ git diff/status และรันชุดตรวจที่เกี่ยวข้องอีกครั้งหลังมีการเปลี่ยนแปลงก่อนปล่อยใช้
- โค้ดหลายส่วนยัง uncommitted ทั้งสอง repo; commit/push เฉพาะเมื่อผู้ใช้สั่ง จัดแยกจากงานอื่นและไฟล์ upload; dashboard สำเนาสองโฟลเดอร์ยังค้างเพราะระบบปฏิเสธคำสั่ง cleanup (ดูผล UI ด้านล่าง)
- ไม่รัน migration บน dev และไม่ restart API ตามคำสั่งปัจจุบัน

### รอบทดสอบ QR / จ่ายบางส่วน / ใบพิมพ์ — 1 ธ.ค. 2026

- สร้างฐานใช้ทิ้งได้ cps_ui_1796083136328_test จาก cps_db_test และ API test container cps-ui-test-1796083136328 พอร์ต 3301; dashboard สำเนา D:/project-cps/New/.codex-ui-test-1796081219060 พอร์ต 3302 process session 81636 โดยคัดลอก src ล่าสุดแล้ว
- รอผู้ใช้ล็อกอินเองใน in-app browser http://127.0.0.1:3302/login; จากนั้นตรวจ QR กล่อง→hold→release→QR reprint, replacement partial/full issue และ print preview ขยายให้อ่านได้
- เสร็จแล้วหยุด dashboard process และลบเฉพาะ test container/ฐานสำเนาหลังตรวจ connection; โฟลเดอร์ dashboard สำเนาค้างจากคำสั่งลบที่ auto-review ปฏิเสธก่อนหน้า ห้ามลบโดยตาม junction
- ไม่รัน migration บน dev หรือ restart API เดิม

## อ่านก่อนเริ่ม

1. `docs/superpowers/specs/2026-11-29-production-defect-holds-design.md`: spec
2. `docs/superpowers/plans/2026-11-29-production-defect-holds.md`: แผน 12 งาน
3. `docs/handoffs/2026-11-29-defect-holds-codex-handoff.md`: ประวัติการทำงานทุกรอบ
4. `.superpowers/sdd/2026-11-29-production-defect-holds/progress.md`: ledger และการตัดสินใจ
5. `AGENTS.md` หัวข้อ "2026-11-29 — Production defect holds (work in progress)" และ "Production defect holds — unfinished convention"

## Repo และ branch

| Repo | Path | Branch |
| --- | --- | --- |
| cps-api | `D:/project-cps/New/cps-api` | `develoment` |
| admin-dashboard | `D:/project-cps/New/admin-dashboard` | `development` |

- งาน 1 (schema) commit แล้วใน cps-api: `af10f5c`, `ad39d7b`
- งานอื่นทั้งหมด**ยังไม่ commit** และปนอยู่กับ uncommitted changes ของงานอื่นในทั้งสอง repo เช่น รูปแท็กผู้ผลิต (migration 066), การหยิบ/จ่ายใบจัดงาน และหน้าวัสดุ ห้ามทิ้งหรือเขียนทับ
- cps-api มีไฟล์ untracked ใต้ `D/project-cps/New/image/...` และ `uploads/materials-disbursement/` ซึ่งเป็นไฟล์อัปโหลดที่เก็บผิด path **ห้าม commit**

## สถานะตอนนี้

### Database
- migration 067 อยู่ทั้ง cps_db และ cps_db_test; migration 068 รันแล้วเฉพาะ cps_db_test และยังไม่รันบน cps_db
- Claude เคยรายงานว่า API dev compile ผ่าน 0 errors ก่อนการแก้ล่าสุด; ยังไม่ได้ตรวจสถานะหรือ compile ของโค้ดล่าสุด

### สิ่งที่ตรวจแล้ว (ผลจริง)
- `pnpm test:production` บน `cps_db_test`:
  - `production-holds.e2e-spec.ts` ผ่าน **20/20**
  - `production-lot.e2e-spec.ts` และ `production-plan-concurrency.e2e-spec.ts` ผ่าน
- ชุด holds ใช้ transaction แล้ว rollback ทุกกรณี จึงไม่ทิ้งข้อมูลไว้ ส่วนสองชุดหลัง commit ข้อมูลทดสอบลง `cps_db_test` จริง (ทำแบบนี้มาตั้งแต่เดิม)
- กรณีที่ครอบคลุมแล้ว:
  - schema
  - REPAIR: สร้าง / ปล่อย / กลับรายการ
  - hold จากกล่องที่สแกน (ยอดคงเหลือ, revision ของ QR, origins)
  - ปล่อย hold ที่มาจากสอง source lot
  - ปฏิเสธการกลับรายการเมื่อหยิบอะไหล่แล้ว
  - REPLACEMENT สองแถวใช้ใบจัดงานและรายการแจ้งปัญหาเดียวกัน
  - อะไหล่นอก BOM ได้ 400
  - สต็อกไม่พอได้ 409 พร้อม `shortfalls`
  - ใบแรกได้สต็อกที่เหลือ ใบถัดไปได้ 409
  - ธุรกรรมที่สองรอ lock ของธุรกรรมแรก (`lock_timeout` ได้ `55P03`)
  - reservation ทดแทนลด available ของการอนุมัติแผน
  - ปล่อย REPLACEMENT ด้วยมือได้ 409
  - จ่ายบางส่วนแล้วจ่ายครบ: hold ถูกปล่อยตอนครบเท่านั้น และ reconcile ไม่มี issue
  - hold เปิดอยู่แสดงบน board และกันไม่ให้ order เสร็จ
  - amend ถูกปฏิเสธเมื่อ request มี hold

### การแก้ล่าสุดของ Claude (30 พ.ย.)
- `ProductionHoldOrigin.sourceLotId`: เอา `nullable: true` ออกจาก `@PrimaryColumn` เพราะ TypeORM ไม่ยอมรับ ส่วนคอลัมน์ใน DB ยังเป็น NULL ได้ (synchronize ปิดอยู่)
- เพิ่มพารามิเตอร์ transaction ภายนอก (ใช้ใน test เท่านั้น) ให้ `MaterialJobOrdersService.pick` / `issue`, `AmendService.amend`, `HoldService.releaseRepair`, `BoardService.board` และ `ReconciliationService.reconcile` ส่วน controller ยังเรียกแบบเดิม
- `hold-list.tsx` แสดงสถานะใบจัดงานเป็นภาษาไทย

### สิ่งที่ยังไม่ได้ตรวจ
- unit test ของ cps-api (`pnpm test`) ยังไม่ได้รัน มี spec ที่เขียนแต่ยังไม่เคยรัน: `src/common/package-availability.spec.ts`, `production-holds/hold.service.spec.ts`, `production-holds/repair-validation.spec.ts`, `production-process/completion-holds.spec.ts`, `production-process/wip-boxes-hold.spec.ts`, `production-wip/wip-hold.spec.ts` รวมถึงกรณีใหม่ใน `material-job-orders.service.spec.ts` และ `production-plans.service.spec.ts`
- dashboard ยังไม่เคยผ่าน typecheck, lint, test หรือเปิดดูในเบราว์เซอร์ ได้แก่ produce dialog, hold list, ใบจัดงานทดแทน (รายการ / ตัวกรอง / รายละเอียด / ใบพิมพ์) และ trace

## งานที่เหลือ (เรียงตามลำดับความสำคัญ)

1. **รัน unit test ของ cps-api** แล้วแก้ที่ล้ม ถ้าล้มเพราะ test ผิด ให้แก้ test พร้อมเขียนเหตุผลไว้ ถ้าล้มเพราะโค้ดผิด ให้แก้โค้ด
2. **e2e ที่เพิ่มแล้วแต่ยังไม่รัน**: regression แผน approve → pick → partial/full issue และ commercial trace ของ replacement; ตรวจ fixture, compile และผลจริงเมื่อผู้ใช้อนุญาต

3. **ฝั่ง dashboard**: `pnpm test` (มี `src/lib/production-holds.test.ts` และ `src/lib/material-job-orders.test.tsx`), `npx tsc --noEmit -p tsconfig.json` และ `pnpm lint` แล้วแก้ error
4. **ตรวจในเบราว์เซอร์** (ให้ผู้ใช้ล็อกอินเอง ห้ามใช้ seed credentials):
   - บันทึกผลิตแบบ "รอซ่อม" ที่วันที่ย้อนหลัง ต้องแสดง error
   - บันทึกผลิตแบบ "ต้องเบิกใหม่" ต้องแสดงรายการอะไหล่พร้อมค่าเริ่มต้น บันทึกแล้วต้องมี toast พร้อมลิงก์ไปใบจัดงาน
   - badge "รออะไหล่" / "รอซ่อม" บน board ต้องตรงกับรายการงานพัก
   - "ซ่อมเสร็จ" ต้องคืนชิ้นงานไปรอผลิต
   - ใบจัดงานทดแทน: badge "เบิกทดแทน", ตัวกรอง, รายละเอียด และใบพิมพ์ที่มีลายเซ็น 4 ช่อง
5. (ทำหรือไม่ก็ได้) แยก fixture ไปไว้ที่ `test/production/fixtures.ts` ตามแผนงาน 3
6. review รอบสุดท้ายตาม "Review Focus" 5 ข้อในแผน
7. อัปเดต `AGENTS.md` ให้หัวข้อ convention เป็นฉบับสมบูรณ์ แล้วเพิ่ม Recent Changes ตามผลจริง
8. **commit เฉพาะเมื่อผู้ใช้สั่ง** และอย่ารวมไฟล์ของงานอื่นหรือไฟล์อัปโหลด

## คำสั่ง

```bash
# e2e (ใน container, บังคับใช้ cps_db_test เอง)
MSYS_NO_PATHCONV=1 docker exec -w /app cps-api-api-1 pnpm test:production
MSYS_NO_PATHCONV=1 docker exec -w /app cps-api-api-1 pnpm test:production -- production-holds

# unit test cps-api
MSYS_NO_PATHCONV=1 docker exec -w /app cps-api-api-1 pnpm test

# ดูผล compile ของ watcher (Windows bind mount บางทีไม่เห็นไฟล์ใหม่ → docker restart cps-api-api-1)
docker logs --tail 50 cps-api-api-1 2>&1 | grep -E "Found [0-9]+ error|error TS"

# dashboard (รันได้เมื่อผู้ใช้อนุญาตเท่านั้น ตาม AGENTS.md R0)
cd D:/project-cps/New/admin-dashboard && pnpm test && npx tsc --noEmit -p tsconfig.json && pnpm lint
```

## ข้อควรระวัง

- **โค้ด defect holds ทำงานกับข้อมูล dev (`cps_db`) แล้ว** เพราะ migration รันไปแล้วและ API compile ผ่าน ถ้าเจอปัญหาในการอนุมัติแผน การจอง FIFO หรือการจ่ายใบจัดงาน ให้สงสัยโค้ดชุดนี้ก่อน
- ลำดับ lock: order line → WIP / hold / job order → reservation → package (เรียงตาม id) → stock balance ห้ามสลับลำดับ
- ตาราง ledger, lineage, box rows และ hold origins เป็นแบบ append-only (มี trigger ห้าม UPDATE/DELETE) การกลับรายการทำได้ด้วยการเพิ่มแถวติดลบเท่านั้น
- ข้อความที่ผู้ใช้เห็นต้องเป็นภาษาไทยทั้งหมด field error ใช้ `FieldError` ช่องเลือกใช้ `Select` กลาง ช่องสแกนใช้ `ScanInput`
- การแจ้ง shortfall ใช้รูปแบบ `{ status: 'error', shortfalls }` (ตัดสินใจไว้แล้ว ไม่ใช้ `status: 'shortage'` ตามแผนเดิม)
- ห้ามบอกว่าทดสอบผ่าน ถ้ายังไม่ได้รันจริง

---

## Prompt สำหรับ Codex

```text
รับช่วงงาน "Production defect holds" ต่อ อ่าน D:/project-cps/New/admin-dashboard/handoff.md ให้ครบก่อน แล้วอ่านเอกสารในหัวข้อ "อ่านก่อนเริ่ม" ทุกไฟล์

สถานะ: migration 067 รันแล้วทั้ง cps_db และ cps_db_test, API compile ผ่าน, pnpm test:production ผ่านทั้ง 3 ชุด (holds 20/20) แต่ unit test ของ cps-api และ dashboard ทั้งหมด (typecheck/lint/test/browser) ยังไม่เคยรัน

ทำงานตามหัวข้อ "งานที่เหลือ" ข้อ 1–7 ตามลำดับ:
1. งดรัน unit test ตามคำสั่งล่าสุด; ทำ source review และเตรียมรายการตรวจไว้
2. e2e regression แผนและ commercial trace เขียนแล้วแต่ยังไม่รัน ให้ตรวจ fixture และผลจริงเมื่อผู้ใช้อนุญาต
3. ฝั่ง dashboard: ยังไม่รัน pnpm test, typecheck หรือ lint ตามข้อจำกัดล่าสุด
4. รายการตรวจในเบราว์เซอร์: ขอให้ผู้ใช้ล็อกอินเอง ห้ามใช้ seed credentials ถ้าไม่มี session ให้รายงานว่ายังไม่ได้ตรวจ
5–7. ตามที่เขียนใน handoff

กติกา:
- รักษา uncommitted changes ทั้งหมดในทั้งสอง repo ห้าม reset/checkout/stash ทิ้ง
- ห้าม commit หรือ push จนกว่าผู้ใช้จะสั่ง ห้าม commit ไฟล์ใต้ cps-api/D/... และ cps-api/uploads/...
- รัน e2e ได้เฉพาะ cps_db_test ห้ามรัน migration หรือเขียนข้อมูลทดสอบลง cps_db
- หลังแก้ backend ห้าม restart API ตามคำสั่งล่าสุด; หาก watcher ยังไม่เห็นไฟล์ให้บันทึกว่า compile ของโค้ดล่าสุดยังไม่ตรวจ
- รายงานผลตามจริง: บอกคำสั่งที่รัน ผลผ่าน/ล้ม และสิ่งที่ยังไม่ได้ตรวจ ห้ามบอกว่าผ่านถ้ายังไม่ได้รัน
- เมื่อจบแต่ละรอบ ให้อัปเดต handoff.md, docs/handoffs/2026-11-29-defect-holds-codex-handoff.md, ledger progress.md และ AGENTS.md (R2)
- ตอบผู้ใช้เป็นภาษาไทย
```

---

## ส่งต่องานสอบกลับการผลิตให้ Claude — 2026-11-30

ส่วนนี้สรุปงานสอบกลับล่าสุดแยกจากงาน Production defect holds ด้านบน ใช้ฐานทดสอบแยก `cps_products_uat_20261130` สำหรับการตรวจสองล็อตนี้ ข้อมูลทั้งสองชุดเป็นของสินค้า `UAT-MX2YLWS9` (ID `4`)

### การเปลี่ยนแปลง

- Backend `../cps-api/src/modules/production/traceability/traceability.service.ts` ส่ง `bomVersion` และ `workflowVersion` ในผลสอบกลับแต่ละรายการ เช่น `GET /api/v1/production/traceability/scan?q=<lot>`
- Workflow อ่านจาก FK ของ `inventory.production_order_lines` ส่วน BOM อ่านจาก FK ของ `inventory.production_plan_lines` รายการที่ใช้สร้างใบสั่งผลิต ใช้ `line_no` เทียบกับลำดับ `production_plan_lines.id` ภายในแผนเดียวกัน แล้วตรวจ `product_id` และ `material_id` ให้ตรง ลำดับนี้มาจาก `ProductionOrdersService.create` และรองรับกรณีสินค้าเดียวกันปรากฏหลายบรรทัด การ join ใช้ ID ที่บันทึกไว้ จึงแสดงเวอร์ชันย้อนหลังได้แม้จะเป็น `INACTIVE`
- Dashboard `src/app/(dashboard)/reports/production/page.tsx` แสดงทั้งสองเวอร์ชันในส่วนข้อมูลล็อต `src/lib/api/production-lots.ts` ประกาศฟิลด์เป็น nullable และหน้าจอใช้ `—` เมื่อไม่มีเวอร์ชัน

### ผลตรวจที่รันแล้ว

เบราว์เซอร์บน `/reports/production?q=<lot>`, API และ PostgreSQL แสดงผลตรงกันทั้งสองกรณี

| ล็อต | ใบสั่งผลิต | แผนและรายการแผน | BOM | Workflow |
|---|---|---|---|---|
| `WE-691130-004` | `PO-20261130-0002` | `PP-202611-0009`, ID `49` | `v2`, ID `34`, `ACTIVE` | `v1`, ID `3` |
| `WE-691130-003` | `PO-20261130-0001` | `PP-202611-0008`, ID `48` | `v3`, ID `35`, `INACTIVE` | `v2`, ID `4` |

- Backend TypeScript compile ผ่านและรัน API จาก build แยกสำหรับ UAT
- `node node_modules/jest/bin/jest.js --runInBand traceability.service.spec.ts` จาก `cps-api` ผ่าน 16 เคส รวมกรณี API คืน `null` เมื่อไม่มีเวอร์ชัน
- รอบนี้ทดสอบหน้าจอเฉพาะสองล็อตดังกล่าว ยังไม่ได้ตรวจผ่านเบราว์เซอร์สำหรับ QR กล่อง, QR ส่งต่อ หรือรายการผลิตวัตถุดิบภายใน

### รับช่วงต่อ

อ่าน diff ของไฟล์ข้างต้นบน worktree ปัจจุบันก่อนแก้เพิ่ม เพราะมีงานที่ยังไม่ commit ซ้อนอยู่ หากต้องเพิ่ม regression ให้เริ่มจากแผนที่มีสินค้าเดียวกันสองบรรทัด แล้วตรวจว่าแต่ละล็อตอ่าน BOM ตาม `line_no` และกรณีข้อมูลเก่าที่จับคู่รายการแผนไม่ได้แสดง `—` บนหน้าจอ ใช้ฐาน UAT แยกเพื่อทดสอบต่อและรักษา ID อ้างอิงของสองล็อตเดิม งานสอบกลับรอบนี้ไม่ต้องใช้ migration

## ผลตรวจเบราว์เซอร์ล่าสุด 2026-12-01 — QR, จ่ายบางส่วน และใบพิมพ์

ผลส่วนนี้เป็นสถานะล่าสุด ให้ถือแทนรายการค้างเก่าเมื่อขัดกัน ตรวจบน frontend `127.0.0.1:3302` และ API ทดสอบแยก `127.0.0.1:3301` ซึ่งต่อฐานสำเนา `cps_ui_1796083136328_test` เท่านั้น ผู้ใช้ล็อกอินเอง

- สร้าง PO-20261201-0001 จากแผนทดสอบ ผลิต 6 ชิ้น ส่งเข้า PS สองกล่อง กล่องละ 3 สแกน QR กล่องแรก บันทึกดี 2 และรอซ่อม 1: แสดงงานพัก HD-20261201-0001 และ PS รอผลิต 3; ยืนยันซ่อมเสร็จแล้วรอผลิตเพิ่มเป็น 4 ตัวอย่างพิมพ์ QR งานค้างแสดง QR ใหม่ TQ-WE-691130-003-S2-02-B001 จำนวน 1 พร้อมกล่องเดิมที่เหลือ 3 รวม 4 ชิ้น
- สร้างงานพักรออะไหล่ HD-20261201-0002 และ JO-20261201-0001 จอง ENGINE MOUNT 2 ชิ้น หยิบและจ่าย 1 ชิ้น: ใบจัดงานแสดงจ่ายบางส่วน ค้าง 1 และงานพักยังเปิด; หยิบซ้ำและจ่ายอีก 1: ใบจัดงานจ่ายครบ 2 ค้าง 0 งานพักหายจากรายการเปิด และ WE รอผลิตกลับจาก 3 เป็น 4 มีใบจ่ายออกสองใบ
- ตรวจข้อความจาก PDF accessibility tree ของ print preview ใบเบิกทดแทนจริงหนึ่งหน้า: แสดงเลขใบจัดงาน ใบสั่งผลิต สาเหตุ วัสดุ จำนวน QR และช่องลงนามครบ 4 ช่อง ได้แก่ ผู้เบิก, ผู้จัดการโรงงาน, QC, ผู้จ่าย (PC) ตรวจ preview เท่านั้น ไม่ได้สั่งพิมพ์กระดาษ
- รอบนี้ไม่พบปัญหาที่ต้องแก้โค้ด ไม่รัน migration ฐาน dev และไม่ restart API เดิม สถานะผลทดสอบอัตโนมัติก่อนหน้าให้ดูหัวข้อล่าสุดก่อนหน้านี้ ข้อมูล PO/JO/QR ข้างต้นอยู่เฉพาะฐานสำเนา ไม่ใช่ข้อมูลใช้งานจริง
- ระบบทดสอบแยกยังทำงานอยู่: frontend copy `D:/project-cps/New/.codex-ui-test-1796081219060`, container `cps-ui-test-1796083136328`, ฐาน `cps_ui_1796083136328_test` ตรวจชื่อเป้าหมายให้แน่ชัดก่อนทำความสะอาด ห้ามกระทบ `cps-api-api-1` หรือ `cps_db`; โฟลเดอร์ frontend มี node_modules junction ห้ามลบตาม junction และการลบโฟลเดอร์ชั่วคราวก่อนหน้าเคยถูก automatic approval review ปฏิเสธ

## แก้ปัญหารับเข้าวัตถุดิบ: ไม่พบองค์กร CPS — 2026-12-01

ผู้ใช้พบ POST `/api/v1/materials-receiving/receive` ตอบ 400 `Default organization CPS does not exist` เมื่อรับ PIPE/SHEET/COIL ตรวจ read-only ผ่านการเชื่อมต่อของ `cps-api-api-1` แล้วพบฐาน `cps_db` มี `master.organizations` 0 แถว สาเหตุอยู่ในขั้น resolve organization ก่อนแยกชนิดวัสดุ จึงอาจกระทบรับเข้าชนิดอื่นด้วย โค้ดตั้งค่า default CPS และ seed เดิมกำหนด headquarters active ไว้แล้ว

แก้ข้อมูลเฉพาะจุดด้วย transaction: ยืนยัน current_database = `cps_db` และ default code = `CPS` แล้ว INSERT องค์กร CPS ตาม seed เดิมแบบ ON CONFLICT DO NOTHING ตรวจผล id 1, code CPS, is_active true ก่อน COMMIT ไม่ได้รัน seed ทั้งชุด ไม่รัน migration และไม่ได้ restart API ไม่เปลี่ยนโค้ด รอบนี้ยังไม่ได้ทำรายการรับเข้าจริงเพื่อยืนยัน end-to-end ให้ผู้ใช้ลองรับเข้าอีกครั้ง และเก็บข้อความ error ใหม่หากยังไม่ผ่าน

## ตรวจรับเข้า PIPE / SHEET / COIL หลังเพิ่ม CPS — 2026-12-01

ทดสอบผ่านหน้ารับเข้า `127.0.0.1:3302` ซึ่งเรียก API ทดสอบ `127.0.0.1:3301` และฐานสำเนา `cps_ui_1796083136328_test` (องค์กร CPS active id 1) สร้าง fixture วัสดุภายนอกสามรายการและผูก supplier ในฐานสำเนาเท่านั้น รับเข้าครั้งละ 3 ผ่านปุ่มยืนยันจริง ทั้งสามแสดง toast สำเร็จและสถานะรอแปรรูป:

| รูปทรง | วัสดุทดสอบ | Internal Lot | ผลตรวจฐาน |
| --- | --- | --- | --- |
| PIPE | TEST-RECEIVE-PIPE | CCI-26M01-001 | confirmed, 3, organization 1, package 1, QR 1 |
| SHEET | TEST-RECEIVE-SHEET | CCI-26M01-003 | confirmed, 3, organization 1, package 1, QR 1 |
| COIL | TEST-RECEIVE-COIL | CCI-26M01-005 | confirmed, 3, organization 1, package 1, QR 1 |

ฐานสำเนาสร้างก่อนเพิ่มองค์กรใน dev แต่มี CPS active อยู่แล้ว จึงยืนยันการรับเข้าภายใต้สภาพองค์กรที่แก้แล้ว ไม่ใช่การยิงรายการทดสอบบน `cps_db` หรือยืนยันทุกความต่างของข้อมูล dev ไม่พบ error ในสามกรณีและไม่ได้แก้โค้ด ไม่รัน migration บน dev ไม่ restart API เดิม fixture ใช้หน่วยจากวัสดุทดสอบเดิม (แผ่น) ทั้งสามรายการ จึงไม่ได้ตรวจความถูกต้องของหน่วยจริงแต่ละสินค้า

## ตรวจรับเข้าบน dev หลังแก้องค์กร — 2026-12-01

ตรวจ `cps_db` พบ CPS active และตรวจหน้ารับเข้า dev พบรายการ PIPE `MAT-PIPE-01` เลขล็อต `CCI-26M01-003` ปรากฏพร้อมข้อความรับเข้าสำเร็จ จำนวน 4; ตรวจฐาน read-only ยืนยัน `confirmed`, organization CPS, 1 package, 1 QR การรับเข้านี้ปรากฏระหว่างตรวจ ไม่ได้สร้างรายการนี้เอง

ใน `master.materials` ของ dev พบรูปทรง PIPE เพียง `MAT-PIPE-01` และยังไม่มี SHEET หรือ COIL จึงยังตรวจรับเข้าจริงบน dev สองชนิดนั้นไม่ได้ รอข้อมูลวัสดุและ supplier ที่เหมาะสมก่อนทดสอบ ส่วนสามชนิดเคยทดสอบผ่านฐานสำเนาตามหัวข้อก่อนหน้า ไม่รัน migration หรือ restart API และรอบนี้ไม่มีการเขียนข้อมูลทดสอบลง dev

## รับเข้าทดสอบบน dev และแสดงแท็ก/วันที่แปรรูป — 2026-12-01

ผู้ใช้สั่งให้สร้างข้อมูลทดสอบบน dev โดยตรง: เพิ่มวัสดุ `TEST-RECEIVE-20261201-SHEET` (id 4, หน่วยแผ่น) และ `TEST-RECEIVE-20261201-COIL` (id 5, หน่วยม้วนคอยล์), external, active, ผูก supplier HT id 1 บน `cps_db` รายการและสต็อกเป็นข้อมูลทดสอบที่ยังคงอยู่ใน dev

รับเข้าผ่าน UI dev สำเร็จอย่างละ 3: SHEET `CCI-26M01-007`, COIL `CCI-26M01-009`; ตรวจฐานทั้งสอง `confirmed`, organization CPS, package 1 และ QR 1 รวมกับ PIPE `CCI-26M01-003` ที่ตรวจไว้ก่อนหน้า จึงครบทุกรูปทรงบน dev

หน้า `/material-processing` แสดงคอลัมน์ลิงก์รูปแท็กผู้ผลิตและวันเวลาแปรรูปล่าสุด โดย server page อ่าน history ที่มีอยู่แล้วเฉพาะล็อตที่แปรรูปและแสดง fallback เมื่อโหลดไม่ได้ ใช้เวลา Asia/Bangkok; กรณีไม่เคยแปรรูปแสดงข้อความชัดเจน UI ตรวจบน dev พบ PIPE มีลิงก์แท็กและวันที่ 1/12/2569 14:27:44 ส่วนรายการทดสอบ SHEET/COIL แสดงไม่มีรูปแท็กและยังไม่แปรรูป ไม่ได้รันชุด lint/test/typecheck ตาม AGENTS R0 ไม่รัน migration หรือ restart API ข้อแลกเปลี่ยน: หน้าเรียก history เพิ่มหนึ่งครั้งต่อรายการที่แปรรูปในหน้าปัจจุบัน (สูงสุด 20)

## ตรวจแท็กและเวลาแปรรูปซ้ำ — 2026-12-01

ตรวจไฟล์แท็กจริงของล็อต `CCI-26M01-003`: URL `/uploads/materials/61ec3870-6a5b-48fe-bda3-9435596decf5.jpg` เปิดเป็นรูปขนาด 1503×485 ได้ ผ่าน rewrite ของ dashboard ก่อนแก้หน้ารายการแสดงเป็นลิงก์ข้อความ จึงเปลี่ยนเป็นภาพย่อที่กดเปิดภาพเต็มได้

ตรวจฐาน `inventory.material_processings.created_at`: ชนิด `timestamp without time zone`, ค่าล็อตตัวอย่าง `2026-12-01 07:27:44.463825`; database timezone Asia/Bangkok แต่ API container ใช้ UTC ทำให้ pg แปลงเวลาที่ไม่มี zone เป็น `2026-12-01T07:27:44.463Z`; หน้าจอเดิมแปลงเป็น Bangkok อีกครั้งและแสดง 14:27:44 ซึ่งคลาดเคลื่อน 7 ชั่วโมง ปรับตารางและประวัติให้ format ด้วย UTC เพื่อรักษาค่าเวลาหน้าปัด 07:27:44 ตามฐานสำหรับ API/container ปัจจุบัน ต้องทบทวนหาก server timezone หรือ contract ของ API เปลี่ยน การแก้ถาวรควรกำหนด timezone ของ timestamp ให้ชัดใน API โดยครอบคลุมข้อมูลเดิม

ไม่รัน migration ไม่ restart API และไม่ได้รัน lint/test/typecheck ตาม AGENTS R0 ครั้งนี้ session Chrome dev หมดอายุระหว่างตรวจ จึงยังไม่ได้ยืนยันหน้าจอหลังแก้โดยใช้ session ที่ล็อกอิน ต้องล็อกอินแล้วเปิด `/material-processing` เพื่อตรวจรูปย่อ วันที่ล่าสุด และประวัติ โดยเปรียบเทียบล็อตตัวอย่างกับฐาน

## สถานะตรวจซ้ำหลังผู้ใช้แจ้งล็อกอิน — 2026-12-01

แท็บ Chrome ที่ `http://localhost:3000/login` ยังแสดงหน้าล็อกอิน ขณะที่เบราว์เซอร์ในแอปอยู่ `http://127.0.0.1:3302/dashboard` ซึ่งเป็น frontend ของฐานทดสอบแยก ไม่ใช่ dev จึงยังยืนยันภาพย่อและเวลาในหน้าจอ dev หลังแก้ล่าสุดไม่ได้ ต้องให้ผู้ใช้ล็อกอินที่แท็บ Chrome `localhost:3000` แล้วตรวจ `/material-processing` ต่อ ไม่ได้รัน migration หรือ restart API

## สถานะเซสชันสำหรับตรวจหน้า dev — 2026-12-01 (ล่าสุด)

หลังผู้ใช้แจ้งว่าล็อกอิน dev แล้ว ตรวจ Chrome `localhost:3000/material-processing` ถูกส่งไป `api/auth/clear-cookies?next=/login` และแสดง Forbidden; เปิด localhost:3000 ใน in-app browser พบหน้าล็อกอิน จึงยังตรวจภาพย่อและเวลาในหน้า dev หลังแก้ไม่ได้ อาจเป็นคนละเบราว์เซอร์หรือเซสชัน ต้องให้ผู้ใช้ล็อกอินบนแท็บ in-app `http://localhost:3000/login` ที่ส่งมอบแล้วกลับมาให้ตรวจต่อ ไม่รัน migration หรือ restart API

## ตรวจเซสชัน dev อีกครั้ง — 2026-12-01

ผู้ใช้แจ้งล็อกอิน `localhost:3000` แต่แท็บ IAB ที่ส่งให้ยังแสดงหน้า login และเมื่อลองเปิด `/material-processing` ถูกส่งกลับ login; แท็บ Chrome ที่เห็นก็เป็นหน้า login จึงยังตรวจ UI หลังแก้ด้วยเซสชัน dev ไม่ได้ อาจล็อกอินคนละ browser/profile หรือยังไม่ได้เลือกแผนก รอเซสชันที่เปิดหน้า dashboard ของ dev ได้ก่อนตรวจต่อ ไม่รัน migration หรือ restart API

## ผลตรวจหน้าจอ dev หลังล็อกอิน — 2026-12-01

ตรวจ `/material-processing` บน `localhost:3000` จากเซสชัน dev: ล็อต PIPE `CCI-26M01-003` แสดงภาพย่อแท็กจริงในตาราง ลิงก์ชี้ไฟล์ที่เปิดตรงได้เป็นภาพ 1503×485 วันเวลาในตารางและในประวัติ `MP-CCI-26M01-005` แสดงตรงกัน 1/12/2569 07:27:44 ตรงกับเวลา `created_at` ที่ตรวจไว้ในฐาน ส่วน SHEET `CCI-26M01-007` และ COIL `CCI-26M01-009` แสดงไม่มีรูปแท็กและยังไม่แปรรูปตามข้อมูลจริง ไม่พบปัญหาเพิ่มเติม ไม่แก้โค้ดรอบนี้; การกดลิงก์เปิดแท็บใหม่ใน in-app browser ไม่ปรากฏแท็บใหม่ในการตรวจ จึงตรวจ URL ปลายทางโดยเปิดตรงและยืนยันว่าเป็นไฟล์รูป ไม่ยืนยันพฤติกรรมเปิดแท็บใหม่ของ in-app browser ไม่รัน migration หรือ restart API

## Migration 068 บน dev และผลทดสอบล่าสุด — 2026-12-01

ตามคำสั่งผู้ใช้ ตรวจ `current_database()` เป็น `cps_db`, พบ 067 อยู่แล้วและ 068 ยังไม่มี, index `inventory.uq_production_tx_idempotency` เป็นแบบเดิม และตาราง production_transactions มี 0 แถวก่อนรัน จากนั้นใช้ migration class `PreserveProductionDefectOrder1790600000068.up()` เฉพาะตัวนี้บน query runner ที่ใช้ PostgreSQL transaction เดียวกับการเพิ่มบันทึกใน `iam.migrations`; lock ตาราง migration และตรวจฐาน/สถานะ/index ก่อนเปลี่ยน ตรวจ index ใหม่ก่อน COMMIT หลัง COMMIT ตรวจซ้ำพบ migration 068 และ index expression สำหรับ REJECT correlation_id / REVERSAL reverses_transaction_id ครบ ไม่ได้รัน migration อื่น ไม่ restart API

ผลตรวจตามลำดับ:
- Backend `docker exec -w /app cps-api-api-1 pnpm test --runInBand`: ผ่าน 105 suites, 653 tests; ข้าม 1 suite / 1 test
- Backend `docker exec -w /app cps-api-api-1 pnpm test:production`: ผ่าน 3 suites, 46 tests; ข้าม 1 test แบบ opt-in (concurrent replacement requests ซึ่งเคยตรวจแยกบนฐานสำเนา) โดย setup ชี้ `cps_db_test` มีคำเตือน pg deprecation เรื่อง concurrent client.query ไม่ทำให้ test ล้ม
- Dashboard `pnpm test`: ผ่าน pretest 2 และชุดหลัก 465 tests, 0 ล้ม

ไม่ได้รัน dashboard lint หรือ typecheck รอบนี้ เนื่องจากผู้ใช้ขอรันทดสอบและ AGENTS R0 ให้รัน lint/typecheck ต่อเมื่อสั่งชัดเจน API process เดิมไม่ได้ restart ข้อมูลทดสอบ SHEET/COIL บน dev และระบบทดสอบแยกยังคงอยู่ตามหัวข้อก่อนหน้า

## Dashboard lint / typecheck และตรวจงานค้าง — 2026-12-01

ผู้ใช้สั่งให้รัน lint/typecheck: `pnpm exec tsc --noEmit -p tsconfig.json` ผ่าน; `pnpm lint` รอบแรก exit 0 แต่เตือน `@next/next/no-img-element` ที่ภาพย่อแท็ก จึงเปลี่ยนเป็น `next/image` ขนาด 96×56 แบบ lazy รักษาลิงก์ภาพเต็ม แล้วรันซ้ำ `pnpm lint` และ `pnpm exec tsc --noEmit -p tsconfig.json` ผ่านไม่มี warning/error ตรวจภาพย่อใน `/material-processing` บน dev ผ่านเบราว์เซอร์หลังแก้ พบภาพแท็กและวันที่ 1/12/2569 07:27:44 ยังแสดงถูกต้อง ไม่ restart API

ตรวจรายการค้าง: migration 068 บน dev และ backend/dashboard tests ผ่านตามหัวข้อก่อนหน้า; การเปิดภาพเต็มด้วย URL ตรงเคยผ่าน แต่ in-app browser ไม่แสดงแท็บใหม่จากการคลิกจึงยังยืนยันพฤติกรรมแท็บใหม่ไม่ได้; เวลาแปรรูปยังใช้ workaround ที่ขึ้นกับ API container เป็น UTC และ timestamp ในฐานไม่มี timezone ควรกำหนด contract timezone ให้ชัดก่อนเปลี่ยน environment; ข้อมูลทดสอบ SHEET/COIL ยังอยู่ใน dev และระบบทดสอบแยก/โฟลเดอร์ชั่วคราวยังอยู่ตามบันทึกเดิม; งานทั้งสอง repo ยัง uncommitted และห้ามรวม uploads โดยไม่ตรวจแยก งานเหล่านี้ไม่ได้ลบหรือ commit ในรอบนี้
