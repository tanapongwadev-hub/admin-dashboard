# Production defect holds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the "บันทึกผลิต" dialog of a LOT process order put defective pieces on hold, either waiting for replacement parts (a REPLACEMENT job order that reserves, picks and issues stock like a plan job order) or waiting for repair. Released pieces return to the step they came from.

**Architecture:** Holds are a new kind of WIP consumption (`process_wip.qty_held`, ledger `HOLD` and `HOLD_RELEASE`) with their own table and origin rows. Replacement requisitions reuse `material_job_orders` (new `kind`) and `production_plan_reservations` (now scoped by `material_job_order_id`), so every existing stock-availability formula counts them without change. Releasing a hold creates new WIP rows through the existing transfer-in path (`WipService.receiveTransfer`), so released pieces get transfer QR boxes and the scan-only steps work unchanged.

**Tech Stack:** cps-api: NestJS 11, TypeORM, PostgreSQL, jest (`pnpm test`, `pnpm test:production` on `cps_db_test`). admin-dashboard: Next.js 16 App Router, Server Actions, RHF+zod, Node test runner via `tsx` (`pnpm test`, explicit file list in `package.json`).

**Spec:** `docs/superpowers/specs/2026-11-29-production-defect-holds-design.md` (admin-dashboard repo). Read it with `cps-api/AGENTS.md`-equivalent docs, `admin-dashboard/AGENTS.md` and `docs/plans/2026-10-05-production-lot-traceability-plan.md`.

## Global Constraints

- Repos: `D:/project-cps/New/cps-api` (branch `develoment`) and `D:/project-cps/New/admin-dashboard` (branch `development`). Do not commit, push or switch branches unless the user says so; the "Commit" step of each task means "stage nothing, list the files in the task report" until the user approves committing.
- admin-dashboard AGENTS.md R0: do not run lint, tests, build or type checks unless the user explicitly asks. Before the first verification step, ask the user once whether to run the plan's test commands; if they decline, skip every "Run" step and report the command instead.
- After every backend edit, restart the API with `docker restart cps-api-api-1` (Windows bind mounts do not hot-reload). Migrations run inside the container: `docker exec cps-api-api-1 npx ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js migration:run -d src/database/data-source.ts`. Run them on `cps_db_test` first (`-e DB_DATABASE=cps_db_test`), on `cps_db` only after the user agrees.
- New migration number: `1790600000067`.
- LOT orders only. PACKET orders are untouched.
- The ledger, lineage and box rows are append-only; reversals append negative rows.
- Every user-facing message is Thai. Field validation uses `FieldError`; selects use the shared searchable `Select`; scan fields use `ScanInput`.
- Plan-based job orders must behave exactly as today (pick, partial issue, issue-all, cancel with plan, 3-day expiry).
- AGENTS.md (admin-dashboard) gets a Recent Changes entry and a Conventions section for this feature in the last frontend task.

## Review Focus

1. Two produce requests (or a produce request and a plan approval) compete for the same package: only one may reserve it; the other fails with shortfalls and writes nothing. Test: Task 5 "concurrency".
2. A hold created from a scanned partial box must take pieces out of exactly that box and put them back on reversal; the box QR revision must follow. Test: Task 4 "hold from scanned box".
3. Held pieces never count twice: step waiting excludes them, reconciliation sums them, the order cannot complete while one is open. Tests: Task 4 "board and completion", Task 8 "reconciliation".
4. Releasing a hold whose pieces came from two source lots keeps each source lot's lineage and origins apart. Test: Task 6 "release splits by source lot".
5. A replacement job order partially issued, then fully issued in a second call, releases the hold only on the second call. Test: Task 6 "release on full issue".

---

## File structure

cps-api (`src/`):
- `database/migrations/1790600000067-AddProductionHolds.ts` — schema (Task 1).
- `modules/production/entities/production-hold.entity.ts` — `ProductionHold`, `ProductionHoldOrigin` (Task 1).
- `modules/production/production-holds/hold.service.ts` — create, list, repair release (Tasks 3, 6).
- `modules/production/production-holds/release-hold.ts` — pure-manager `releaseHold()` used by repair release and job-order issue (Task 6).
- `modules/production/production-holds/replacement-bom.ts` — BOM component lookup for an order line (Task 5).
- `modules/production/production-holds/holds.controller.ts` — routes (Tasks 3, 5, 6).
- `common/package-availability.ts` — `lockPackageAvailability`, `stockShortfalls`, `reserveFifo` moved out of `production-plans.service.ts` (Task 2).
- Modified: `production-process/{process.service,reversal.service,amend.service,completion,reconciliation.service,board.service,history.service}.ts`, `production-process/dto/produce.dto.ts`, `production-wip/wip.service.ts`, `entities/{process-wip,production-transaction}.entity.ts`, `material-job-orders/{material-job-order.entity,material-job-orders.service,dto/list-material-job-orders-query.dto}.ts`, `production-plans/{production-plan-reservation.entity,production-plans.service}.ts`, `issue-reports/issue-reports.service.ts`, `production/traceability/traceability.service.ts`, `production/production.module.ts`.
- Tests: `test/production/fixtures.ts` (extracted), `test/production/production-holds.e2e-spec.ts`, plus existing `material-job-orders.service.spec.ts` and `production-plans.service.spec.ts`.

admin-dashboard (`src/`):
- `lib/production-holds.ts` + `lib/production-holds.test.ts` — pure helpers (Task 9).
- `lib/api/production-lots.ts`, `lib/api/material-job-orders.ts` — types and calls (Task 9).
- `app/(dashboard)/production/products/orders/actions.ts` (the file that holds the produce/reverse actions today) — new actions (Task 9).
- `components/production-lots/{produce-dialog,lot-order-board}.tsx`, new `components/production-lots/{hold-list,release-repair-dialog,replacement-parts-field}.tsx` (Tasks 10, 11).
- `components/material-job-orders/{job-order-table,job-order-filters,job-order-detail,job-order-print-sheet}.tsx`, `lib/filters/material-job-orders-filters.ts`, `components/production-lots/commercial-trace.tsx` (Task 12).

---

### Task 1: Schema, entities and ledger types

**Files:**
- Create: `cps-api/src/database/migrations/1790600000067-AddProductionHolds.ts`
- Create: `cps-api/src/modules/production/entities/production-hold.entity.ts`
- Modify: `cps-api/src/modules/production/entities/process-wip.entity.ts`, `production-transaction.entity.ts`, `cps-api/src/modules/material-job-orders/material-job-order.entity.ts`, `cps-api/src/modules/production-plans/production-plan-reservation.entity.ts`, `cps-api/src/modules/production/production.module.ts` (register entities)
- Test: `cps-api/test/production/production-holds.e2e-spec.ts` (new, first `describe` block "schema")

**Interfaces:**
- Produces (DB, all in schema `inventory`):
  - `production_holds(id bigserial, code varchar(20) unique, production_order_id, production_order_line_id, step_index int, process_step_id, hold_type varchar(20) CHECK IN ('REPLACEMENT','REPAIR'), qty int CHECK > 0, reject_reason_id bigint, request_id uuid, status varchar(20) DEFAULT 'OPEN' CHECK IN ('OPEN','RELEASED','CANCELLED'), repairer_name varchar(120), due_date date, material_job_order_id bigint FK, issue_report_id bigint, remark varchar(500), released_at timestamptz, released_by bigint, created_at, created_by)`; CHECK `hold_type <> 'REPAIR' OR (repairer_name IS NOT NULL AND due_date IS NOT NULL)`; index (production_order_line_id, status), index (material_job_order_id).
  - `production_hold_origins(hold_id, source_lot_id bigint NULL, origin_lot_id bigint, qty int CHECK > 0)`, unique (hold_id, source_lot_id, origin_lot_id) with `NULLS NOT DISTINCT`. Empty for holds at step 0 (first-step pieces have no origin).
  - `process_wip.qty_held int NOT NULL DEFAULT 0`; replace the balance CHECK with `qty_remaining = qty_in - qty_used - qty_rejected - qty_closed - qty_held`; add `released_from_hold_id bigint NULL` (FK production_holds). This replaces the spec's single `production_holds.release_wip_id`: a hold drawn from several source lots is released as one WIP row per source lot (Task 6), so the link lives on the WIP rows. `qty_held` on the source rows stays after release, like `qty_rejected`; the pieces come back as new rows.
  - `production_transactions.hold_id bigint NULL`; widen the type CHECK with `HOLD` and `HOLD_RELEASE`; sign rule: `HOLD` and `HOLD_RELEASE` qty > 0 (like REJECT). Append-only triggers unchanged.
  - `material_job_orders`: `kind varchar(20) NOT NULL DEFAULT 'PLAN' CHECK IN ('PLAN','REPLACEMENT')`; `production_plan_id` nullable (keep the unique index); `production_order_line_id bigint NULL`; CHECK `(kind = 'PLAN' AND production_plan_id IS NOT NULL) OR (kind = 'REPLACEMENT' AND production_order_line_id IS NOT NULL)`. Holds point to the job order (`production_holds.material_job_order_id`); the job order does not point to one hold (several holds of one request share it).
  - `production_plan_reservations`: `production_plan_line_id` nullable; add `material_job_order_id bigint NOT NULL` (backfill: `UPDATE … SET material_job_order_id = jo.id FROM production_plan_lines l JOIN material_job_orders jo ON jo.production_plan_id = l.production_plan_id WHERE l.id = r.production_plan_line_id`, then `SET NOT NULL`) and `material_id bigint NOT NULL` (backfill from package → receiving.material_id); drop unique (production_plan_line_id, material_receiving_package_id), add unique (material_job_order_id, material_id, material_receiving_package_id); index (material_job_order_id).
  - Reservations that belong to a plan approved before any job order existed: the backfill must find none without a job order (migration 1790400000000 backfilled all approved plans); the migration throws if any row is left null.
- Produces (TypeScript): `ProductionHold`, `ProductionHoldOrigin`, `HoldType = 'REPLACEMENT' | 'REPAIR'`, `HoldStatus = 'OPEN' | 'RELEASED' | 'CANCELLED'`; `ProcessWip.qtyHeld`, `ProcessWip.releasedFromHoldId`; `ProductionTransaction.holdId`; `'HOLD' | 'HOLD_RELEASE'` in `PRODUCTION_TRANSACTION_TYPES`; `MaterialJobOrder.kind: 'PLAN' | 'REPLACEMENT'`, `productionPlanId: string | null`, `productionOrderLineId: string | null`; `ProductionPlanReservation.productionPlanLineId: string | null`, `materialJobOrderId: string`, `materialId: string`.
- Hold code: `HD-YYYYMMDD-NNNN`, allocated like `allocateCode` in `material-job-orders.service.ts` (counter by Bangkok business date, `getBangkokDate`).

- [ ] **Step 1: Write the failing test** in `production-holds.e2e-spec.ts`, describe `schema`:
  - `it('process_wip refuses a balance that ignores qty_held')`: insert a WIP row with `qty_in 10, qty_held 2, qty_remaining 10` → expect the query to reject with a CHECK violation; with `qty_remaining 8` it succeeds (inside a transaction that is rolled back).
  - `it('every reservation has a job order and a material')`: `SELECT count(*) FROM inventory.production_plan_reservations WHERE material_job_order_id IS NULL OR material_id IS NULL` → `0`.
  - `it('a REPLACEMENT job order needs an order line')`: inserting `kind='REPLACEMENT'` with null line → CHECK violation.
- [ ] **Step 2: Run** `cd D:/project-cps/New/cps-api && pnpm test:production -t "schema"` → FAIL (column `qty_held` does not exist).
- [ ] **Step 3: Implement** the migration (`up` and a `down` that restores the old checks/indexes and refuses if any REPLACEMENT job order or hold exists) and the entities/columns above.
- [ ] **Step 4: Run** the migration on `cps_db_test`, then the test again → PASS. Also `pnpm test -- material-job-orders production-plans` → existing unit specs still pass (they may need the new required fields in fixtures; add them, do not change assertions).
- [ ] **Step 5: Commit** (see Global Constraints) `feat(production): schema for defect holds`.

### Task 2: Job orders scoped by job order, shared FIFO reservation

**Files:**
- Create: `cps-api/src/common/package-availability.ts`
- Modify: `cps-api/src/modules/production-plans/production-plans.service.ts` (approve, previewStock, releaseReservations), `cps-api/src/modules/material-job-orders/material-job-orders.service.ts` (createForPlan, pick, issue, findAll, buildDetail, loadReservationCounts, isExpirable, assertCancellable, cancelForPlan)
- Test: `material-job-orders.service.spec.ts`, `production-plans.service.spec.ts`, `test/production/production-plan-concurrency.e2e-spec.ts` (existing, must still pass)

**Interfaces:**
- Produces, in `common/package-availability.ts` (moved from `production-plans.service.ts`, same behaviour):
  - `lockPackageAvailability(manager, materialIds: string[]): Promise<PackageAvailability[]>`
  - `stockShortfalls(manager, demands: MaterialDemand[], packages: PackageAvailability[]): Promise<StockShortfall[]>` where `StockShortfall = { materialId, materialCode, materialName, required, available, shortage }` (strings).
  - `reserveFifo(manager, demands: Array<{ materialId: string; required: bigint; productionPlanLineId: string | null }>, packages: PackageAvailability[], materialJobOrderId: string): Promise<void>` — inserts reservations (with `materialJobOrderId`, `materialId`) oldest package first.
- Produces in `MaterialJobOrdersService`: every reservation query uses `reservation.materialJobOrderId = :jobOrderId` instead of joining plan lines. `createForPlan(manager, plan, userId)` is called by `approve()` **before** reserving (approve creates the job order first, then calls `reserveFifo` with its id).
- Plan-specific behaviour in `issue()` (plan lock, plan status → ISSUED, disbursement `productionPlanId`) runs only when `kind === 'PLAN'`. The REPLACEMENT branch is added in Task 6.
- `isExpirable`, `assertCancellable`, `cancelForPlan` and `expireApprovedPlans` keep finding the job order by `productionPlanId`, so REPLACEMENT job orders never expire and are never cancelled with a plan (spec §3).

- [ ] **Step 1: Write the failing test** in `material-job-orders.service.spec.ts`: `it('pick and issue find reservations by job order id, not by plan')` — mock the reservation query builder and assert the `where` received `materialJobOrderId`; and in `production-plans.service.spec.ts`: `it('approve creates the job order before reserving and stamps its id on every reservation')`.
- [ ] **Step 2: Run** `pnpm test -- material-job-orders production-plans` → FAIL.
- [ ] **Step 3: Implement** the move and the re-scoping. Keep messages and status rules identical.
- [ ] **Step 4: Run** `pnpm test -- material-job-orders production-plans` and `pnpm test:production -t "concurrency"` (existing plan concurrency e2e) → PASS. Restart the API.
- [ ] **Step 5: Commit** `refactor(job-orders): scope reservations by job order`.

### Task 3: Repair holds from the produce request

**Files:**
- Create: `cps-api/src/modules/production/production-holds/hold.service.ts`, `holds.controller.ts`
- Modify: `production-process/dto/produce.dto.ts`, `production-process/process.service.ts`, `production-wip/wip.service.ts`, `production/production.module.ts`
- Create: `cps-api/test/production/fixtures.ts` — move the order/workflow/reason setup of `production-lot.e2e-spec.ts` (`beforeAll`, lines ~60–218, plus the `produce`/`transfer`/`steps` helpers) into `createLotOrderFixture(ds, app, opts?: { bom?: Array<{ materialCode: string; qtyPerPiece: string; stock: string }> }): Promise<LotFixture>`; `production-lot.e2e-spec.ts` uses it with no behaviour change.
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- Consumes: Task 1 entities.
- Produces in `produce.dto.ts`:
  - `RejectLineDto.type?: 'SCRAP' | 'REPLACEMENT' | 'REPAIR'` (default `'SCRAP'`), `repairerName?: string` (required, trimmed, 1–120, when REPAIR), `dueDate?: string` (ISO date, required when REPAIR, must be ≥ today's Bangkok business date → 400 `กำหนดเสร็จต้องไม่ก่อนวันนี้`).
  - `ProduceDto.replacementParts?: ReplacementPartDto[]` (`{ materialId: string; quantity: string }`, decimal string > 0, max 50) — used in Task 5.
- Produces in `WipService`: `consumeForHold(row: ProcessWip, qty: number): void` (qtyHeld += qty, qtyRemaining -= qty, DONE at 0).
- Produces in `ProcessService.produce`: draws of kind `HOLD` (one per REPLACEMENT/REPAIR row) go through the same allocation loop as REJECT (FIFO / scanned boxes, `consumeFromBoxes`, `takeOrigins`, `recordBoxRows`), call `consumeForHold`, and write ledger `transactionType: 'HOLD'`, `rejectReasonId`, `holdId`. They do not change `line.rejectedQty`. `ProduceResult` gains `holds: Array<{ id: string; code: string; holdType: HoldType; qty: number }>` and (Task 5) `jobOrder: { id: string; code: string } | null`.
- Produces in `HoldService`:
  - `createHold(manager, input: { order; line; step; holdType; qty; rejectReasonId; requestId; repairerName?; dueDate?; remark?; userId }): Promise<ProductionHold>` — called before the hold's draw so the ledger rows can carry `holdId`; origins are added with `addOrigins(manager, holdId, sourceLotId: string | null, origins: OriginQty[])` after each allocation.
  - `listForLine(lineId): Promise<HoldView[]>`, `HoldView = { id, code, stepIndex, stepCode, stepName, holdType, qty, reasonName, status, repairerName, dueDate, overdue: boolean, jobOrder: { id, code, status } | null, issueReportNo: string | null, createdAt, releasedAt }`. `overdue` = OPEN and `dueDate < getBangkokDate()`.
- Route: `GET /production/lines/:lineId/holds` (`PRODUCTION_ORDER_VIEW`).
- Audit event `production.hold.created` per hold (add to `docs/activity-logging/event-catalog.md` in the admin-dashboard repo).

- [ ] **Step 1: Write the failing tests** in `production-holds.e2e-spec.ts` (fixture with 300 pcs, 4-step workflow, 100/box):
  - `it('repair hold: 100 produced as 98 good + 2 held, waiting excludes the held pieces')` — produce at step 0 `{ goodQty: 98, rejects: [{ reasonId, qty: 2, type: 'REPAIR', repairerName: 'ช่างเอ', dueDate: today }] }`; assert one OPEN hold `qty 2`, `HD-` code, WIP `qty_held 2`, `line.rejected_qty` unchanged, board step 0 waiting = 300 − 100.
  - `it('repair hold needs a repairer and a due date not in the past')` — missing repairer → 400; `dueDate` yesterday → 400; nothing written (ledger count unchanged).
  - `it('hold from scanned box')` — at step 1 scan the first box, hold 3 as REPAIR; the box keeps `left = 100 − 3 − good`, gets the next `-R` revision, and `production_hold_origins` sum = 3 with the box's source lot.
- [ ] **Step 2: Run** `pnpm test:production -t "repair hold|hold from scanned box"` → FAIL.
- [ ] **Step 3: Implement** DTO, `consumeForHold`, the HOLD draw in `produce`, `HoldService.createHold/addOrigins/listForLine`, controller route, module wiring, and the fixture extraction.
- [ ] **Step 4: Run** the same command and the full `pnpm test:production -t "Production lot traceability"` (existing suite on the extracted fixture) → PASS.
- [ ] **Step 5: Commit** `feat(production): repair holds when recording production`.

### Task 4: Holds in the board, completion and amend

**Files:**
- Modify: `production-process/board.service.ts`, `production-process/completion.ts`, `production-process/amend.service.ts`, `production-process/history.service.ts`
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- Produces: board step objects gain `heldReplacementQty: number` and `heldRepairQty: number` (OPEN holds at that step); line objects gain `openHoldCount: number`, `overdueHoldCount: number`.
- `completeLotOrderIfDone` adds `open_holds = 0` (count of OPEN holds on the line) to the `done` condition.
- `AmendService.amend`: if the original request has any `HOLD` transaction → 409 `รายการนี้มีงานพักอยู่ แก้ไขไม่ได้ กรุณากลับรายการแล้วบันทึกใหม่`.
- History entries gain `heldQty: number` (sum of HOLD rows of the request).

- [ ] **Step 1: Write the failing tests**:
  - `it('board and completion: an open hold blocks completion')` — wind a small fixture (20 pcs, 2 steps, receiving last) down with 1 piece REPAIR-held; every other piece received; assert order status `IN_PROGRESS`, board `heldRepairQty 1`, `openHoldCount 1`.
  - `it('amend is refused for a request with holds')`.
- [ ] **Step 2: Run** `pnpm test:production -t "board and completion|amend is refused"` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(production): holds on the board and in completion`.

### Task 5: Replacement holds, job order and issue report

**Files:**
- Create: `cps-api/src/modules/production/production-holds/replacement-bom.ts`
- Modify: `hold.service.ts`, `holds.controller.ts`, `process.service.ts`, `material-job-orders/material-job-orders.service.ts`, `issue-reports/issue-reports.service.ts`, `production/production.module.ts` (import `MaterialJobOrdersModule`, `IssueReportsModule`)
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- Produces in `replacement-bom.ts`: `replacementBomFor(manager, line: ProductionOrderLine, order: ProductionOrder): Promise<Array<{ materialId: string; code: string; name: string; unitName: string | null; qtyPerPiece: string }>>` — finds the plan line of `order.productionPlanId` with the same `product_id` (or `material_id`), lowest id; reads `ProductBomItem` of `bom_id` or `MaterialBomItem` of `material_bom_id`, `isScrap = false`, merged per material.
- Route: `GET /production/lines/:lineId/replacement-parts` (`PRODUCTION_ORDER_VIEW`) → that list.
- Produces in `MaterialJobOrdersService`: `createReplacement(manager, input: { lineId: string; orderCode: string; parts: Array<{ materialId: string; quantity: string }>; userId: string }): Promise<MaterialJobOrder>` — kind REPLACEMENT, `productionOrderLineId`, status WAITING_PICKING, code from the shared JO sequence, then `lockPackageAvailability` + `stockShortfalls` + `reserveFifo` (Task 2); on shortage throw `ConflictException({ message: 'สต็อกไม่พอสำหรับเบิกอะไหล่ทดแทน', shortfalls })`.
- Produces in `IssueReportsService`: `createWithManager(manager, dto: CreateIssueReportDto, userId): Promise<IssueReportRow>`; `create()` delegates to it inside its own transaction.
- `ProcessService.produce`, when any row is REPLACEMENT:
  1. `replacementParts` required and non-empty → else 400 `กรุณาเลือกอะไหล่ที่ต้องเบิก`; each `materialId` in `replacementBomFor` → else 400 `อะไหล่ต้องอยู่ใน BOM ของรายการนี้`; no duplicates; quantity > 0.
  2. After the draws: `createReplacement(...)`, set `materialJobOrderId` on every REPLACEMENT hold of the request.
  3. `createWithManager` with `documentType: 'MATERIAL_JOB_ORDER'`, `documentNo` = JO code, `title: 'ของเสียต้องเบิกอะไหล่ทดแทน'`, `severity: 'MEDIUM'`, description lines: `ใบสั่งผลิต {order}`, `ขั้นตอน {step}`, `Lot ต้นทาง {lotNos}`, `สาเหตุ {reasons with qty}`, `อะไหล่ {code × qty unit}`, `ผู้เบิก {user name}`; store `issue_report_id` on the holds.
  4. Audit events `production.hold.created` (per hold) and the job order create event (same shape as `createForPlan`).
  All in the produce transaction: a shortage leaves nothing behind.
- `ProduceResult.jobOrder` filled; `issueReportNo` added.

- [ ] **Step 1: Write the failing tests** (fixture with a BOM of two materials, `qtyPerPiece` 2 and 1, stock 10 each):
  - `it('replacement: two rows share one job order and one issue report')` — two REPLACEMENT rows (different reasons, 1 + 2 pcs), parts `[A × 6, B × 3]`; assert 2 holds with the same `material_job_order_id`, job order kind REPLACEMENT with reservations 6 and 3 FIFO, issue report `document_no` = JO code.
  - `it('replacement: a part outside the BOM is refused and nothing is written')`.
  - `it('replacement: shortage fails with shortfalls and leaves no hold, no job order, no WIP change')` — parts `A × 50`.
  - `it('concurrency: two requisitions compete for the last package, one wins')` — two `produce` calls in parallel each needing the whole remaining stock; exactly one fulfilled, the other 409 with shortfalls; reservations sum ≤ stock.
  - `it('replacement reservations count against plan approval availability')` — after a replacement reserves A × 6, `previewStock` of a new plan needing A × 5 shows available 4.
- [ ] **Step 2: Run** `pnpm test:production -t "replacement|concurrency"` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; `pnpm test -- issue-reports material-job-orders` → PASS.
- [ ] **Step 5: Commit** `feat(production): replacement requisitions as job orders`.

### Task 6: Releasing holds

**Files:**
- Create: `cps-api/src/modules/production/production-holds/release-hold.ts`
- Modify: `hold.service.ts`, `holds.controller.ts`, `material-job-orders/material-job-orders.service.ts` (issue REPLACEMENT branch, buildDetail, findAll)
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- Produces: `releaseHold(manager: EntityManager, holdId: string, userId: string, remark?: string): Promise<ProcessWip[]>` — locks the order line (`lockLotModelLine`), then the hold (`FOR UPDATE`, must be OPEN → else 409 `งานพักนี้ปล่อยไปแล้ว`); groups `production_hold_origins` by `source_lot_id`; for each group with a source lot calls `new WipService().receiveTransfer(manager, { …, sourceLotId, sourceLotNo, packSize: line.packingQuantity, qty: sum, origins, receivedAt: now })`; for a step-0 hold (no origins) creates one plain WIP row like `releasePlan` (no QR, `sourceLotId` null, `qtyIn` = hold qty); sets `released_from_hold_id` on each new row; writes one `HOLD_RELEASE` ledger row per new WIP row (`targetWipId`, `holdId`, `qty`, origins); sets the hold RELEASED, `released_at/_by`; audit `production.hold.released`. No DI needed (manager-only), so the job order service can import it without a module cycle.
- Route: `POST /production/holds/:holdId/release-repair` body `{ requestId: uuid; remark?: string }` (`PRODUCTION_ORDER_ADVANCE`); only REPAIR holds (REPLACEMENT → 409 `งานพักรออะไหล่จะปล่อยเมื่อจ่ายอะไหล่ครบ`); idempotent on `requestId` (store it as the HOLD_RELEASE rows' `requestId`; replay returns the hold).
- `MaterialJobOrdersService.issue()` REPLACEMENT branch: no plan lock; disbursement `productionPlanId: null`, `productionOrder` = production order code, `remark: 'เบิกอะไหล่ทดแทน'`; stock movement remark `Issued from Job Order {code} (replacement for {order code})`; when no outstanding reservation remains: status ISSUED and `releaseHold` for every OPEN hold with this job order id.
- `buildDetail` for REPLACEMENT returns `kind`, `replacement: { productionOrderCode, lineTarget: { code, name, targetType }, holds: Array<{ code, stepCode, stepName, qty, reasonName, lotNos }>, requestedBy, issueReportNo }` and `productionPlan: null`. `findAll` accepts `kind?: 'PLAN' | 'REPLACEMENT'`; REPLACEMENT rows filtered by `targetType` through the order line's product/material id; list rows gain `kind` and `productionOrderCode`.

- [ ] **Step 1: Write the failing tests**:
  - `it('repair release returns the pieces to the same step with transfer QR boxes')` — release the Task 3 hold at step 1; assert a new OPEN WIP row at step 1 with `TQ-` QR, `qty_in 3`, origins as held, HOLD_RELEASE row, hold RELEASED; a replay with the same requestId writes nothing.
  - `it('release splits by source lot')` — hold 4 pieces drawn across two WIP rows of different source lots; release → two WIP rows, each with its own source lot and origins.
  - `it('release on full issue')` — replacement job order: pick all, issue half → hold still OPEN, status PARTIALLY_ISSUED; pick the rest, issue the rest → status ISSUED, hold RELEASED, waiting at the step grows by the held qty.
  - `it('a replacement hold cannot be released by hand')` → 409.
  - `it('plan job orders are unchanged')` — run the existing plan pick → partial issue → issue-all path on the fixture's plan and assert plan status ISSUED (regression).
- [ ] **Step 2: Run** `pnpm test:production -t "release|plan job orders are unchanged"` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; restart the API; `curl -i http://localhost:3001/api/v1/production/lines/1/holds` → 401 (route mapped).
- [ ] **Step 5: Commit** `feat(production): release holds by repair or full issue`.

### Task 7: Reversing a produce request with holds

**Files:**
- Modify: `production-process/reversal.service.ts`, `material-job-orders/material-job-orders.service.ts` (`cancelReplacement`), `issue-reports/issue-reports.service.ts` (`closeWithManager`)
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- `REVERSIBLE` gains `'HOLD'`. `undoProduce` handles HOLD like REJECT but on `qtyHeld`. Before undoing: every hold with this `request_id` must be OPEN, and its job order (if any) must be WAITING_PICKING with every reservation `picked_at IS NULL AND issued_quantity = 0` → else 409 `กลับรายการไม่ได้ เพราะงานพักถูกปล่อยแล้วหรือเริ่มหยิบอะไหล่แล้ว`.
- Then: holds → CANCELLED; `MaterialJobOrdersService.cancelReplacement(manager, jobOrderId, userId, reason)` → status CANCELLED, reservations released (`releaseType 'CANCELLED'`); `IssueReportsService.closeWithManager(manager, id, resolution: 'ยกเลิก: กลับรายการบันทึกผลิต — {reason}', userId)` → status CLOSED.

- [ ] **Step 1: Write the failing tests**:
  - `it('reversal cancels holds, the job order and the issue report, pieces back in their boxes')` — box QR returns to its previous revision; WIP `qty_held` back to 0; reservations released; issue report CLOSED.
  - `it('reversal is refused once a part was picked')` → 409, nothing changed.
- [ ] **Step 2: Run** `pnpm test:production -t "reversal cancels holds|reversal is refused once"` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(production): reverse produce requests with holds`.

### Task 8: Reconciliation and traceability

**Files:**
- Modify: `production-process/reconciliation.service.ts`, `production/traceability/traceability.service.ts`
- Test: `production-holds.e2e-spec.ts`

**Interfaces:**
- New reconciliation checks (same row shape `{ ref, expected, actual }`):
  - `wip.held = ledger holds` — `qty_held` vs `netSum('t.source_wip_id = w.id', "'HOLD'")`.
  - `hold.qty = SUM(hold_origins.qty)` — holds with `step_index > 0`.
  - `hold.qty = ledger HOLD` — per hold, net HOLD rows with `hold_id`.
  - `released hold = released WIP` — RELEASED holds: `SUM(process_wip.qty_in WHERE released_from_hold_id = hold.id)` = qty.
- `commercialTrace` `materialLots`: add the reservations of REPLACEMENT job orders whose `production_order_line_id` is in the traced scope's lines; each row gains `source: 'PLAN' | 'REPLACEMENT'` (plan rows keep today's query, joined on `material_job_order_id` now).

- [ ] **Step 1: Write the failing tests**:
  - `it('reconciliation agrees after hold, partial issue, release and reversal')` — run on the line used by Tasks 3–7 → `ok: true`, `checks` count = old count + 4.
  - `it('trace lists replacement material lots as เบิกทดแทน')` — after Task 6's full issue, `commercialTrace(lot no)` returns a `materialLots` row with `source 'REPLACEMENT'`.
- [ ] **Step 2: Run** `pnpm test:production -t "reconciliation agrees|trace lists replacement"` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the whole `pnpm test:production` → PASS (both e2e files).
- [ ] **Step 5: Commit** `feat(production): reconcile and trace holds`.

### Task 9: Dashboard API types, actions and pure helpers

**Files:**
- Create: `admin-dashboard/src/lib/production-holds.ts`, `src/lib/production-holds.test.ts` (add to `package.json` `test` list)
- Modify: `src/lib/api/production-lots.ts`, `src/lib/api/material-job-orders.ts`, the production order actions file (`src/app/(dashboard)/production/products/orders/actions.ts` or wherever `produceLotAction` lives — find it with `grep -rn "produceLotAction" src/app`)

**Interfaces:**
- Consumes: routes and result shapes from Tasks 3–8.
- `production-lots.ts`: `RejectInput = { reasonId: string; qty: number; type?: 'SCRAP' | 'REPLACEMENT' | 'REPAIR'; repairerName?: string; dueDate?: string }`; `ProducePayload.replacementParts?: Array<{ materialId: string; quantity: string }>`; result `holds`, `jobOrder`, `issueReportNo`; `StockShortfall`; `HoldView`; board step `heldReplacementQty`, `heldRepairQty`; line `openHoldCount`, `overdueHoldCount`; `listHolds(token, lineId)`, `getReplacementParts(token, lineId)`, `releaseRepairHold(token, holdId, { requestId, remark? })`; `commercialTrace` material lot `source`.
- Actions: `listHoldsAction(lineId)`, `getReplacementPartsAction(lineId)`, `releaseRepairHoldAction(holdId, input)`; the produce action returns `{ status: 'shortage'; shortfalls: StockShortfall[] }` when the API 409 body has `shortfalls` (same pattern as the plan approve action).
- `material-job-orders.ts`: `kind: 'PLAN' | 'REPLACEMENT'` on list and detail, `productionOrderCode`, detail `replacement` block (Task 6 shape), `productionPlan` nullable, list param `kind`.
- `lib/production-holds.ts`:
  - `defaultPartQuantity(qtyPerPiece: string, pieces: number): string` — exact decimal multiply, trailing zeros trimmed.
  - `isOverdue(dueDate: string, today: string): boolean`.
  - `validateDefectRows(rows: DefectRowDraft[], today: string): Record<string, string>` — keyed `"{index}.repairerName"`/`"{index}.dueDate"`/`"{index}.reasonId"`; messages `กรุณาระบุผู้รับไปซ่อม`, `กรุณาระบุกำหนดเสร็จ`, `กำหนดเสร็จต้องไม่ก่อนวันนี้`, `กรุณาเลือกสาเหตุ`.
  - `HOLD_TYPE_LABELS = { SCRAP: 'เสียทิ้ง', REPLACEMENT: 'ต้องเบิกใหม่', REPAIR: 'รอซ่อม' }`.

- [ ] **Step 1: Write the failing tests** in `production-holds.test.ts`: `defaultPartQuantity('1.5', 3) === '4.5'`, `defaultPartQuantity('2.0000', 2) === '4'`; `isOverdue('2026-11-28', '2026-11-29') === true`, same day `false`; `validateDefectRows` returns the three repair messages for a REPAIR row missing fields / with yesterday's date, and `{}` for a SCRAP row.
- [ ] **Step 2: Run** `pnpm exec tsx --test src/lib/production-holds.test.ts` → FAIL.
- [ ] **Step 3: Implement** helpers, types, API calls and actions.
- [ ] **Step 4: Run** the test → PASS.
- [ ] **Step 5: Commit** `feat(production): dashboard API for defect holds`.

### Task 10: Produce dialog defect types and replacement parts

**Files:**
- Create: `admin-dashboard/src/components/production-lots/replacement-parts-field.tsx`
- Modify: `src/components/production-lots/produce-dialog.tsx` (rejects state ~line 162, payload ~273, defect UI ~579–625)

**Interfaces:**
- Consumes: Task 9 helpers, `getReplacementPartsAction`, produce action `shortage` result.
- Each defect row: reason select, qty, segmented type control (เสียทิ้ง / ต้องเบิกใหม่ / รอซ่อม, `role="radiogroup"`); REPAIR shows "ผู้รับไปซ่อม" (`Input`, max 120) and "กำหนดเสร็จ" (`type="date"`, `min` = Bangkok today).
- When any row is ต้องเบิกใหม่: `ReplacementPartsField({ lineId, pieces: number, value, onChange, errors })` loads the parts once per dialog open, lists each BOM component with a checkbox and a quantity input defaulted by `defaultPartQuantity(qtyPerPiece, pieces)` (recomputed only while the user has not edited that row), unit shown; at least one checked → else `FieldError` `กรุณาเลือกอะไหล่ที่ต้องเบิก`. Empty BOM → notice `รายการนี้ไม่มี BOM จึงเบิกอะไหล่ไม่ได้ เลือกเสียทิ้งหรือรอซ่อมแทน` and submit disabled for replacement rows.
- Errors from `validateDefectRows` shown with `FieldError` under each field, after the first submit attempt.
- Success: toast `บันทึกผลิตแล้ว`, plus when `jobOrder` is present description `ออกใบเบิกอะไหล่ {code}` and an action `ไปที่ใบจัดงาน` → `/job-orders/{id}`; when holds exist, `พักงาน N ชิ้น`. Shortage: an inline danger box listing `{code} ต้องการ {required} มี {available} ขาด {shortage}`, dialog stays open with input kept.
- The dialog totals (`good + defects ≤ waiting / boxes`) count all defect types.

- [ ] **Step 1: Implement** per the interface (UI only; behaviour of the pure parts is covered by Task 9's tests).
- [ ] **Step 2: Verify in the browser** (needs a signed-in session the user opens; do not use seed credentials): on a LOT order at step 2, one REPAIR row with yesterday's date shows the date error; a REPLACEMENT row shows the parts list with defaults; a successful save shows the job order toast and link. If no session is available, say so in the report.
- [ ] **Step 3: Commit** `feat(production): defect types in the produce dialog`.

### Task 11: Held work on the order board

**Files:**
- Create: `admin-dashboard/src/components/production-lots/hold-list.tsx`, `release-repair-dialog.tsx`
- Modify: `src/components/production-lots/lot-order-board.tsx`

**Interfaces:**
- Step cards: next to "รอผลิต", badges `รออะไหล่ N` (warning) and `รอซ่อม N` (info) when > 0.
- Per line, under the step list: `HoldList({ lineId, canRelease })` — loads `listHoldsAction` on mount and after any board update (the board already re-renders on `applyBoard`; pass a `refreshKey` that increments there). Table: รหัส, ขั้นตอน, ประเภท, จำนวน, สาเหตุ, ผู้ซ่อม/กำหนดเสร็จ (overdue in `text-danger-fg` with `เลยกำหนด`), ใบจัดงาน (link, status badge), สถานะ. Default filter OPEN with a toggle "แสดงที่ปิดแล้ว". Hidden when the line never had a hold.
- Line header: `งานพัก N` badge and `เลยกำหนด N` danger badge from `openHoldCount`/`overdueHoldCount`.
- REPAIR + OPEN rows (with `canAdvance`): button `ซ่อมเสร็จ` → `ReleaseRepairDialog` (optional remark, confirm text `ชิ้นงาน N ชิ้นจะกลับไปรอผลิตที่ขั้นตอน {step}`), remounted per open with a fresh `requestId`; on success toast and refresh the board (`router.refresh()` is acceptable here because the board page is per order).
- The step "พิมพ์ QR งานค้าง" already prints the released boxes; no change.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify in the browser** (same session rule as Task 10): held badges match the hold list; `ซ่อมเสร็จ` moves the pieces back to waiting and the QR reprint lists the new boxes.
- [ ] **Step 3: Commit** `feat(production): held work on the order board`.

### Task 12: Job order pages, print sheet, trace label, docs

**Files:**
- Modify: `src/lib/filters/material-job-orders-filters.ts` (+ its test), `src/components/material-job-orders/{job-order-filters,job-order-table,job-order-detail,job-order-print-sheet}.tsx`, `src/components/material-job-orders/job-orders-page.tsx` (pass `kind`), `src/components/production-lots/commercial-trace.tsx`, `admin-dashboard/AGENTS.md`, `docs/activity-logging/event-catalog.md`

**Interfaces:**
- Filters: URL key `kind` (`PLAN` | `REPLACEMENT` | empty), chip label `ประเภท: ใบจัดงานแผน / เบิกทดแทน`, quick-bar dropdown "ประเภทใบจัดงาน"; `readMaterialJobOrderFilters` returns `kind`.
- Table: badge `เบิกทดแทน` (warning) next to the code for REPLACEMENT; the plan column shows the production order code instead.
- Detail: for REPLACEMENT, the info card shows ใบสั่งผลิต, สินค้า/วัสดุ, holds (code, ขั้นตอน, จำนวน, สาเหตุ, Lot), ผู้เบิก, รายการแจ้งปัญหา link (`/reports/issues?search={reportNo}`) instead of plan info; pick, bulk pick, partial issue and issue-all are unchanged.
- Print sheet: when REPLACEMENT, title `ใบเบิกอะไหล่ทดแทน`, header rows ใบสั่งผลิต, Lot, ขั้นตอน, สาเหตุ, วันที่, ผู้เบิก; the material/box table as today; signature lines `ผู้เบิก`, `ผู้จัดการโรงงาน`, `QC`, `ผู้จ่าย (PC)`.
- Commercial trace: material lot rows with `source === 'REPLACEMENT'` show a `เบิกทดแทน` badge.
- AGENTS.md: Conventions section "Production defect holds" (what a hold is, the three types, release rules, reversal rule, permission, files) and a Recent Changes entry listing what was and was not verified. Event catalog: `production.hold.created`, `production.hold.released`, `production.hold.cancelled`.

- [ ] **Step 1: Write the failing test** in the existing filters test: `readMaterialJobOrderFilters(new URLSearchParams('kind=REPLACEMENT')).kind === 'REPLACEMENT'`, unknown value → `''`, and the chip list contains `ประเภท: เบิกทดแทน`.
- [ ] **Step 2: Run** `pnpm exec tsx --test src/lib/material-job-orders.test.tsx` → FAIL.
- [ ] **Step 3: Implement** filters, table, detail, print sheet, trace badge, docs.
- [ ] **Step 4: Run** the test → PASS. If the user approved validation: `pnpm test`, `npx tsc --noEmit -p tsconfig.json`, `pnpm lint`.
- [ ] **Step 5: Verify in the browser**: a REPLACEMENT job order shows in the list with the badge and filter, its detail shows the hold info, print preview shows the title and four signature lines.
- [ ] **Step 6: Commit** `feat(job-orders): replacement requisitions in job order pages`.
