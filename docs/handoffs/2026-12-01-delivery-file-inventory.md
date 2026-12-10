# รายการไฟล์สำหรับจัดชุดส่งมอบ

Snapshot 1 ธ.ค. 2026 จาก git status; M = tracked ที่แก้, ?? = untracked. จัดกลุ่มเบื้องต้น ไม่ได้ stage ย้าย หรือลบไฟล์ และไฟล์ที่มีหลายงานต้องตรวจ diff ก่อนเลือกส่งมอบ

ไฟล์รายการฉบับนี้เป็นเอกสาร untracked เพิ่มเติมจาก snapshot ด้านล่าง การจัดกลุ่มใช้ชื่อไฟล์เป็นหลัก ไม่ยืนยันว่าทุก hunk เป็นของงานเดียวกัน

## Dashboard

### งานพักและการผลิต (38)

~~~text
 M src/app/(dashboard)/job-orders/actions.ts
 M src/app/(dashboard)/production/products/orders/actions.ts
 M src/app/(dashboard)/production/products/plans/actions.ts
 M src/app/(dashboard)/reports/production/page.tsx
 M src/components/material-job-orders/job-order-detail.tsx
 M src/components/material-job-orders/job-order-filters.tsx
 M src/components/material-job-orders/job-order-issue-dialog.tsx
 M src/components/material-job-orders/job-order-print-sheet.tsx
 M src/components/material-job-orders/job-order-table.tsx
 M src/components/material-job-orders/job-orders-page.tsx
 M src/components/production-lots/close-remaining-dialog.tsx
 M src/components/production-lots/commercial-trace.tsx
 M src/components/production-lots/edit-produce-dialog.tsx
 M src/components/production-lots/history-dialog.tsx
 M src/components/production-lots/lot-order-board.tsx
 M src/components/production-lots/pack-dialog.tsx
 M src/components/production-lots/produce-dialog.tsx
 M src/components/production-lots/production-qr-print-layout.tsx
 M src/components/production-lots/transfer-dialog.tsx
 M src/components/production-orders/production-order-line-hold.tsx
 M src/components/production-plans/production-plan-approve-dialog.tsx
 M src/components/production-plans/production-plan-client.tsx
 M src/components/production-plans/production-plan-details-dialog.tsx
 M src/components/production-plans/production-plan-form-dialog.tsx
 M src/components/production-plans/production-plan-table.tsx
 M src/components/sales/sales-job-order-detail.tsx
 M src/components/sales/sales-job-order-list.tsx
 M src/lib/api/material-job-orders.ts
 M src/lib/api/production-lots.ts
 M src/lib/api/production-plans.ts
 M src/lib/filters/material-job-orders-filters.ts
 M src/lib/material-job-order-issue.ts
 M src/lib/material-job-orders.test.tsx
 M src/lib/scan-status.test.ts
 M src/lib/scan-status.ts
?? src/components/production-lots/hold-list.tsx
?? src/lib/production-holds.test.ts
?? src/lib/production-holds.ts
~~~

### รับเข้าและแปรรูป (13)

~~~text
 M src/app/(dashboard)/material-processing/actions.ts
 M src/app/(dashboard)/material-processing/page.tsx
 M src/app/(dashboard)/materials/receiving/actions.ts
 M src/app/(dashboard)/materials/receiving/page.tsx
 M src/components/material-processing/material-processing-client.tsx
 M src/components/material-processing/material-processing-form-dialog.tsx
 M src/components/material-processing/material-processing-history-dialog.tsx
 M src/components/materials-receiving/materials-receiving-client.tsx
 M src/components/materials-receiving/materials-receiving-details-dialog.tsx
 M src/components/materials-receiving/materials-receiving-qr-print-sheet.tsx
 M src/lib/api/material-processing.ts
 M src/lib/api/materials-receiving.ts
?? src/lib/material-processing-time.ts
~~~

### งานอื่นและไฟล์ร่วม (13)

~~~text
 M AGENTS.md
 M package.json
 M src/components/engineering/engineering-form-dialog.tsx
 M src/components/materials-disbursement/materials-disbursement-form-dialog.tsx
 M src/components/materials-pc/material-pc-form-dialog.tsx
 M src/components/product-lot-report/product-lot-report-view.tsx
 M src/components/sales/sales-order-client.tsx
 M src/components/sales/sales-order-dialogs.tsx
 M src/components/sales/sales-order-form-dialog.tsx
 M src/components/sales/sales-order-import-dialog.tsx
 M src/components/sales/sales-report-view.tsx
 M src/components/setup-wizard/bom-work-list.tsx
 M src/lib/sales-process.ts
~~~

### เอกสารและส่งต่อ (9)

~~~text
 M docs/activity-logging/event-catalog.md
?? docs/handoffs/2026-11-29-defect-holds-codex-handoff.md
?? docs/handoffs/2026-11-29-tag-picking-e2e.md
?? docs/handoffs/material-processing-timezone.patch
?? docs/plans/2026-11-29-cps-backend-assessment.md
?? docs/plans/2026-11-29-two-case-test-priorities.md
?? docs/superpowers/plans/2026-11-29-production-defect-holds.md
?? docs/superpowers/specs/2026-11-29-production-defect-holds-design.md
?? handoff.md
~~~


## API

### งานพักและการผลิต (42)

~~~text
 M src/modules/issue-reports/issue-reports.module.ts
 M src/modules/issue-reports/issue-reports.service.ts
 M src/modules/material-job-orders/dto/list-material-job-orders-query.dto.ts
 M src/modules/material-job-orders/dto/pick-material-job-order.dto.ts
 M src/modules/material-job-orders/material-job-order.entity.ts
 M src/modules/material-job-orders/material-job-orders.service.spec.ts
 M src/modules/material-job-orders/material-job-orders.service.ts
 M src/modules/production-plans/production-plan-reservation.entity.ts
 M src/modules/production-plans/production-plans.controller.ts
 M src/modules/production-plans/production-plans.service.spec.ts
 M src/modules/production-plans/production-plans.service.ts
 M src/modules/production/entities/production-hold.entity.ts
 M src/modules/production/production-process/amend.service.ts
 M src/modules/production/production-process/board.service.ts
 M src/modules/production/production-process/completion.ts
 M src/modules/production/production-process/dto/produce.dto.ts
 M src/modules/production/production-process/history.service.ts
 M src/modules/production/production-process/process.service.ts
 M src/modules/production/production-process/reconciliation.service.ts
 M src/modules/production/production-process/reversal.service.ts
 M src/modules/production/production-process/wip-boxes.ts
 M src/modules/production/production-transaction/ledger.service.ts
 M src/modules/production/production-wip/wip.service.ts
 M src/modules/production/production.module.ts
 M src/modules/production/traceability/traceability.service.ts
 M test/production/production-holds.e2e-spec.ts
?? src/common/package-availability.spec.ts
?? src/common/package-availability.ts
?? src/database/migrations/1790600000068-PreserveProductionDefectOrder.ts
?? src/modules/production/production-holds/hold.service.spec.ts
?? src/modules/production/production-holds/hold.service.ts
?? src/modules/production/production-holds/holds.controller.ts
?? src/modules/production/production-holds/release-hold.ts
?? src/modules/production/production-holds/repair-validation.spec.ts
?? src/modules/production/production-holds/repair-validation.ts
?? src/modules/production/production-holds/replacement-bom.spec.ts
?? src/modules/production/production-holds/replacement-bom.ts
?? src/modules/production/production-process/completion-holds.spec.ts
?? src/modules/production/production-process/wip-boxes-hold.spec.ts
?? src/modules/production/production-wip/wip-hold.spec.ts
?? src/modules/production/traceability/traceability.service.spec.ts
?? test/production/production-plan-concurrency.e2e-spec.ts
~~~

### รับเข้าและแปรรูป (11)

~~~text
 M src/entities/inventory/material-receiving.entity.ts
 M src/modules/material-processing/material-processing.controller.ts
 M src/modules/material-processing/material-processing.module.ts
 M src/modules/material-processing/material-processing.service.spec.ts
 M src/modules/material-processing/material-processing.service.ts
 M src/modules/materials-receiving/materials-receiving.controller.spec.ts
 M src/modules/materials-receiving/materials-receiving.controller.ts
 M src/modules/materials-receiving/materials-receiving.module.ts
 M src/modules/materials-receiving/materials-receiving.service.spec.ts
 M src/modules/materials-receiving/materials-receiving.service.ts
?? src/database/migrations/1790600000066-AddManufacturerTagImage.ts
~~~

### งานอื่นและไฟล์ร่วม (4)

~~~text
 M src/main.spec.ts
 M src/modules/material-traceability/material-traceability.service.spec.ts
 M src/modules/materials/materials.aggregate.spec.ts
 M src/modules/materials/materials.controller.spec.ts
~~~

### ไฟล์อัปโหลดและข้อมูล (46)

~~~text
?? D/project-cps/New/image/materials/029c8149-a8d0-4000-b24f-411a052e613e.png
?? D/project-cps/New/image/materials/05d26214-2631-4fae-8b16-e4fa085ddc36.png
?? D/project-cps/New/image/materials/0d27e0f3-b95f-40ac-9d3e-e12fe3638c6c.jpg
?? D/project-cps/New/image/materials/1dff0973-5a1c-420d-9273-4ce8b85179e3.jpg
?? D/project-cps/New/image/materials/4c82c4af-25b2-4f49-ac7d-af42b03c131d.jpg
?? D/project-cps/New/image/materials/4deca192-de26-4e87-994a-c64a14ffd31b.png
?? D/project-cps/New/image/materials/55abb06b-1a56-4e55-886c-219aced14bc0.png
?? D/project-cps/New/image/materials/5a6c3c5d-b181-441d-9c8a-3753c2459da1.webp
?? D/project-cps/New/image/materials/61ec3870-6a5b-48fe-bda3-9435596decf5.jpg
?? D/project-cps/New/image/materials/62d1c5d6-a731-4dec-aa1a-467ddbc95b90.jpg
?? D/project-cps/New/image/materials/686d7de8-91e9-4aff-bded-351bcfa53fc7.jpg
?? D/project-cps/New/image/materials/6e747af0-eb88-462b-a2b7-8b570ad1fbdc.jpg
?? D/project-cps/New/image/materials/7159aff8-93ff-4aa9-8cff-927b97522940.png
?? D/project-cps/New/image/materials/73527df1-94a4-4d50-a66d-529b5c5ffb5b.png
?? D/project-cps/New/image/materials/756099ff-f71d-4500-b667-681f22084a95.png
?? D/project-cps/New/image/materials/76621ea7-5922-4738-b00a-c30c640318ce.jpg
?? D/project-cps/New/image/materials/7d513c22-963f-4ce1-a9ea-cd1652d692cd.jpg
?? D/project-cps/New/image/materials/7fe1f6a3-55ac-4828-bc87-4a3c8adef8bc.png
?? D/project-cps/New/image/materials/84f0da1f-9a7f-4d96-bcd2-7dd20d0aa065.png
?? D/project-cps/New/image/materials/877fefc8-c13e-4a34-8128-8cfd3ca52bd7.jpg
?? D/project-cps/New/image/materials/8c1152b2-5ee8-4a49-9b51-95ed15f50d1c.png
?? D/project-cps/New/image/materials/8ff43cd6-fb33-40c3-8488-d8a02a5010e3.png
?? D/project-cps/New/image/materials/93456103-ac55-4637-b17e-1c6e68ec633e.jpg
?? D/project-cps/New/image/materials/949fd733-0e18-40ea-8f69-9882f20bd705.png
?? D/project-cps/New/image/materials/959f40e6-f5ef-4319-be20-7aba5b39fe21.png
?? D/project-cps/New/image/materials/96332271-be81-4620-94af-f406fb9ce0ae.jpg
?? D/project-cps/New/image/materials/a06c636f-9361-49d4-af50-49b019fb9636.png
?? D/project-cps/New/image/materials/a265e61b-589b-482d-aa99-a7f43873b2c3.png
?? D/project-cps/New/image/materials/a76e661c-65db-4e57-a302-ee751f8424f6.webp
?? D/project-cps/New/image/materials/b3156019-04c2-4ece-a0b9-aefd1a7f79ba.png
?? D/project-cps/New/image/materials/b6c21aa3-e8c1-45f7-8aaa-5ef023c374b6.png
?? D/project-cps/New/image/materials/c6c61279-985b-447d-a24a-f53f024d453d.png
?? D/project-cps/New/image/materials/ccef039d-9535-40e7-b742-a84b495c0c7b.png
?? D/project-cps/New/image/materials/cfa67ffd-c2d1-49d9-8f80-d71770854d9b.jpg
?? D/project-cps/New/image/materials/drafts/837c8059-0fdd-44f2-a3fb-c202ff7acbec.jpg
?? D/project-cps/New/image/materials/ec6efa9b-b4f4-4ddc-8f63-1a5bdb1298f4.png
?? D/project-cps/New/image/materials/eedd5e50-9be4-4f0d-960f-46c2484e57a9.png
?? D/project-cps/New/image/materials/f8b75273-2af5-4845-b925-f66e45622ca3.png
?? D/project-cps/New/image/products/0d2277d7-3e74-4d99-a38a-4184e37c6733.jpg
?? D/project-cps/New/image/products/9224bc06-67c4-4bdf-a791-0f4b4372d367.png
?? uploads/materials-disbursement/5f7aba85-471a-4016-a70a-6e46cd50f536.png
?? uploads/materials-disbursement/96f48c10-7e54-497c-82dd-b92d63042c8e.jpg
?? uploads/materials-disbursement/a3b78ae7-8a7a-4328-8299-57ce3bdee2e8.pdf
?? uploads/materials-disbursement/a81502b6-c1c5-4a3f-9974-f591306a02ac.pdf
?? uploads/materials-disbursement/eb790d25-4eb8-460d-b9cd-bade2c572b33.pdf
?? uploads/materials-disbursement/f75a87f3-f20a-464c-a9b6-40c429022dd5.pdf
~~~
