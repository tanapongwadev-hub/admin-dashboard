# Production defects: replacement requisitions and repair holds — design

Date: 2026-11-29. Status: draft for approval.
Repos: `cps-api` (NestJS + PostgreSQL) and `admin-dashboard` (Next.js 16). Read both
`AGENTS.md` files and `docs/plans/2026-10-05-production-lot-traceability-plan.md` first.

## Why

On the shop floor a defective piece is not always scrap. Today the "บันทึกผลิต"
dialog of a LOT process order can only record rejects (reason + qty), and a reject
is scrapped at once. Two real cases are lost:

| Case (user's words) | What should happen |
| --- | --- |
| ต้องเบิกอะไหล่ทดแทน — a part must be replaced | Issue a requisition from the production record to PC naming lot, step, parts, quantity, cause, date and requester. Record it as an issue report. The factory manager and QC sign the printed paper. |
| ซ่อมได้โดยไม่ต้องเบิก — repairable without parts | Hold only the problem pieces (QR or quantity), naming who repairs them and a due date used for alerts. The good pieces carry on; e.g. of 100, close 98, hold 2 until repaired. |

## Decisions already made by the user

1. Replacement requisitions **reserve and cut stock in the system, like a job order
   (ใบจัดงาน)**: FIFO package reservation, PC scans/confirms picks and issues.
2. After the parts are issued, the replaced pieces **return to the same step where
   they were defective** (option ก). The process order still finishes its full plan
   quantity.
3. Parts on the requisition can be chosen **only from the BOM** of the item being
   produced.
4. Build it by **extending the existing job order** (approach ก below), not a separate
   document.

## Goals

- In the produce dialog, each defect row has a type: เสียทิ้ง (scrap, today's behaviour),
  ต้องเบิกใหม่ (replacement), รอซ่อม (repair).
- Replacement and repair both **hold** the pieces at the step: they leave the waiting
  pool but are not scrapped, keep their origin (lot lineage) composition, and come
  back to the same step's waiting pool when released.
- Replacement creates one replacement job order per produce request (all its
  replacement rows together), reserves FIFO stock all-or-nothing, and creates one
  issue report. It is picked and issued on the existing `/job-orders/:id` page, and
  printed with signature lines.
- A replacement hold is released automatically when its job order is fully issued.
- A repair hold has a repairer and a due date, and is released by "ซ่อมเสร็จ".
  Overdue repairs are visible.
- A process order cannot complete while it has open holds.

## Non-goals

- PACKET (legacy) process orders. LOT orders only, which is the only model the
  produce dialog serves.
- Push, email or LINE notifications for overdue repairs (in-app visibility only).
- Choosing parts outside the BOM, or changing the plan/BOM.
- Partial release of a hold (a hold is released as a whole).
- Reworking the plan-based job order lifecycle (expiry, cancel with plan) beyond what
  sharing the tables requires.

## Anti-goals (would be a failure even if it "works")

- Any path where replacement reservations are not subtracted from available stock
  (double reservation against disbursement, plan approval, processing or other job
  orders).
- Held pieces disappearing from reconciliation or lineage, or being counted twice
  (waiting and held at once).
- Plan-based job orders behaving differently than today.

## Approaches considered

| | Approach | Trade-off |
| --- | --- | --- |
| **ก (chosen)** | Extend the job order: a job order has a kind `PLAN` or `REPLACEMENT`. Replacement job orders have no plan and point to a production hold. Their reservations live in the same `production_plan_reservations` table. | Every stock-availability formula already sums that table, so replacement reservations are counted everywhere for free. List, detail, scan-pick, issue and print UI are reused. Cost: the job order service must stop finding its reservations through the plan and use the job order itself; plan-based job orders must be regression-tested. |
| ข | A new "replacement requisition" document with its own lines and reservation table. | Leaves job orders untouched, but every availability formula (disbursement FIFO, plan approval/preview, material processing, job orders) must be changed to add the new table; one miss means double-booked stock. A second pick/issue/print UI is needed. |
| (dropped) | Auto-create and approve a hidden "replacement production plan". | Plans reserve the whole BOM for N pieces and pin it; cannot pick some parts or edit quantities. Pollutes plan and process-order lists. |

## Design

### 1. Data model (cps-api, one migration)

**New table `inventory.production_holds`** — pieces held at a step.

| Column | Notes |
| --- | --- |
| `id`, `code` | code `HD-YYYYMMDD-NNNN` |
| `production_order_line_id`, `step_index` | where the pieces are held and will return |
| `hold_type` | `REPLACEMENT` or `REPAIR` |
| `qty` | int > 0 |
| `reject_reason_id` | the defect reason (master reject reasons) |
| `request_id` | the produce request that created it |
| `status` | `OPEN`, `RELEASED`, `CANCELLED` |
| `repairer_name`, `due_date` | REPAIR only; repairer is free text (my call: the users API is SUPER_ADMIN-only, so a user picker would not work for production staff) |
| `material_job_order_id` | REPLACEMENT only |
| `issue_report_id` | REPLACEMENT only |
| `remark` | optional |
| `released_at/_by`, `release_wip_id`, `created_at/_by` | |

**New table `inventory.production_hold_origins`** (`hold_id`, `origin_lot_id`, `qty`):
the origin composition of the held pieces, exactly like `process_wip_origins`, so
lineage survives the hold.

**`process_wip`**: add `qty_held int NOT NULL DEFAULT 0` and extend the balance check
to `qty_remaining = qty_in - qty_used - qty_rejected - qty_closed - qty_held`.

**Ledger (`production_transactions`)**: two new movement types, `HOLD` (pieces leave a
WIP row into a hold; carries origin breakdown and per-box rows like REJECT) and
`HOLD_RELEASE` (pieces re-enter the step as a new WIP row). Widen the type CHECK and
the sign rules accordingly; append-only rules unchanged.

**Job orders**
- `material_job_orders`: add `kind varchar(20) NOT NULL DEFAULT 'PLAN'`
  (`PLAN`/`REPLACEMENT`), make `production_plan_id` nullable (keep it unique when not
  null), add `production_hold_id` (nullable, unique). CHECK: PLAN ⇒ plan id set,
  REPLACEMENT ⇒ hold id set.
- `production_plan_reservations`: make `production_plan_line_id` nullable, add
  `material_job_order_id` (not null after backfill) and `material_id`. For
  replacement rows `production_plan_line_id` is null. Backfill existing rows'
  `material_job_order_id` through plan → job order. Replace the unique index
  (plan line, package) with (job order, material, package).
- Job order code: same `JO-YYYYMMDD-NNNN` sequence.

### 2. Recording a defect (produce)

`ProduceDto.rejects[]` gains `type: 'SCRAP' | 'REPLACEMENT' | 'REPAIR'` (default
SCRAP), plus `repairerName` and `dueDate` for REPAIR, and a request-level
`replacementParts: [{ materialId, quantity }]` used when any row is REPLACEMENT.

All in the existing single produce transaction:
- SCRAP: unchanged.
- REPLACEMENT / REPAIR: draw the pieces from WIP exactly like a reject (same FIFO /
  scanned-box order, same origin take), but write a `HOLD` movement, increase
  `qty_held` instead of `qty_rejected`, and create a `production_holds` row with its
  origins. Does not count toward `line.rejected_qty`.
- REPLACEMENT additionally:
  1. Validates parts: each material must be a component of the BOM pinned on this
     order line's plan line (product BOM or material BOM), quantity > 0, no
     duplicates. Default quantity offered by the UI = BOM qty × held pieces.
  2. Creates a `REPLACEMENT` job order and reserves FIFO packages all-or-nothing using
     the same availability rule as plan approval (`remaining − outstanding
     reservations`, packages locked). On shortage the whole produce request fails
     with a Thai 409 listing shortfalls (same shape as plan approval `shortfalls[]`).
  3. Creates an issue report: document type material job order, document no = the
     JO code, title "ของเสียต้องเบิกอะไหล่ทดแทน", description with order, lot, step,
     reason, parts, quantity and requester.
  4. Audit events for the hold and the job order.
- One produce request may contain several REPLACEMENT rows (different reasons); they
  share one job order and one issue report, but each row is its own hold. (My call;
  the job order points to the first hold, or the builder adds a hold↔job-order link
  table — see "Left to the builder".)

### 3. Replacement job order lifecycle

- Starts `WAITING_PICKING`. Pick, partial issue and issue work as today, scoped by
  `material_job_order_id` instead of plan id. Issue creates a production-type
  disbursement linked to the job order (no plan id).
- When the job order reaches `ISSUED`, in the same transaction: release its hold(s)
  (see §5).
- No 3-day auto-expiry for REPLACEMENT job orders.
- Cancel: allowed while nothing is issued, by reversing the produce request that
  created it (§6). There is no separate cancel button in this scope.

### 4. Repair holds

- Released by "ซ่อมเสร็จ" on the hold (permission `PRODUCTION_ORDER_ADVANCE`), with
  an optional remark.
- Overdue = status OPEN and due date before today (Bangkok business date).

### 5. Releasing a hold

Creates a new `process_wip` row at the hold's step with `qty_in = hold.qty`, the hold's
origins, a new transfer-style QR batch with boxes (pack size = line packing qty) so
scan-only steps can record it, and a `HOLD_RELEASE` movement; sets hold `RELEASED`
and `release_wip_id`. The released pieces are then produced/transferred like any
waiting work. Labels for the new QR boxes can be printed from the step (existing
"พิมพ์ QR งานค้าง").

### 6. Reversal and amend

- Reversing a produce request that created holds is allowed only while every hold of
  that request is OPEN and its replacement job order (if any) has no picks or issues.
  It cancels the holds (`CANCELLED`, pieces back to the original WIP rows/boxes via
  the mirrored box rows), cancels the replacement job order and releases its
  reservations, and resolves the issue report as cancelled (status CLOSED with a
  resolution note). Otherwise 409.
- Amend (edit) of such a record: refused with a Thai message to reverse instead
  (my call, keeps the first version simple).

### 7. Order completion and reconciliation

- `completeLotOrderIfDone` also requires no OPEN holds on the order.
- Reconciliation gains: WIP `qty_held` = ledger HOLD − HOLD_RELEASE − cancelled; held
  origins = hold qty; open holds included when checking the order adds up to plan.
- Board: each step shows a held count (split replacement / repair) next to waiting.

### 7a. Traceability

Material lots issued by a replacement job order belong to the production order of
its hold. The commercial trace ("Lot วัตถุดิบที่ใช้ผลิต", `TraceabilityService`
`commercialTrace`) currently finds material lots through the plan's job order; it must
also include lots issued by REPLACEMENT job orders whose hold belongs to the traced
order line, marked as "เบิกทดแทน". The material traceability report needs no change
(it reads the stock ledger, which records the job order code).

### 8. UI (admin-dashboard)

- **Produce dialog** (`production-lots/produce-dialog.tsx`): the defect section keeps
  rows of reason + qty and adds a type selector per row (เสียทิ้ง / ต้องเบิกใหม่ /
  รอซ่อม). Repair rows show "ผู้รับไปซ่อม" (text) and "กำหนดเสร็จ" (date, ≥ today).
  When any row is ต้องเบิกใหม่, a "อะไหล่ที่ต้องเบิก" block lists the BOM components
  (from the order line's pinned BOM) with a checkbox and quantity each, quantity
  defaulted to BOM qty × total replacement pieces. Validation uses `FieldError`.
  On success: toast with the JO code and a link "ไปที่ใบจัดงาน"; on shortage show
  the shortfalls.
- **Lot order board**: held badges per step; a "งานพัก" list per line (code, type,
  qty, reason, repairer, due date with overdue in danger tone, JO link, status) with
  "ซ่อมเสร็จ" for repair holds.
- **Job orders**: list shows kind badge "เบิกทดแทน" and filter by kind; detail shows,
  for REPLACEMENT, order code, lot/step, hold code and reason instead of plan info;
  print sheet variant titled "ใบเบิกอะไหล่ทดแทน" with lot, step, parts, qty, cause,
  date, requester and signature lines: ผู้เบิก, ผู้จัดการโรงงาน, QC, ผู้จ่าย (PC).
  The product / internal-material job order lists include replacement orders by the
  held item's target type.

### 9. Permissions

- Creating holds: part of recording production (`PRODUCTION_ORDER_ADVANCE`).
- Creating the replacement job order + issue report happens server-side inside that
  request; no extra permission (my call: the operator does not need issue-report or
  job-order create rights).
- Pick/issue/print: existing `MATERIAL_JOB_ORDER_*` permissions.
- Release repair: `PRODUCTION_ORDER_ADVANCE`.

## Left to the builder

- Exact column names, migration ordering and index names.
- Whether several REPLACEMENT rows of one request link to one job order via a link
  table or via `production_holds.material_job_order_id` only (job order then has no
  single `production_hold_id`; adjust the CHECK accordingly).
- QR format for released batches (follow the transfer tag scheme).
- Where the "งานพัก" list sits on the order page, and loading strategy.
- Tests: backend e2e on `cps_db_test` for hold/release/reversal/reconciliation and a
  concurrency test (two requisitions competing for the same package); regression of
  plan-based job orders (pick, partial issue, issue-all, cancel with plan, expiry).

## Calls I made (please check)

- Repairer is free text, not a user picker.
- Shortage blocks the whole produce record (operator can switch the rows to รอซ่อม
  or เสียทิ้ง instead).
- One job order and one issue report per produce request, even with several reasons.
- Overdue alerts are in-app only (badges and the hold list).
- Editing a record with holds is refused; reverse it instead.
