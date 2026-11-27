# Sales order Excel import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upload a customer "ใบแจ้งยอดส่งสินค้า" Excel and get one draft sales order with PO/Home/LINE/TIME kept per line.

**Architecture:** cps-api parses the workbook (exceljs, already used by production-plan import) in a pure parser, matches PartNo to active product codes, and either previews (`dryRun`) or creates through the existing `createOrder`. Lines gain four nullable columns. Dashboard adds an import dialog (customer + file → preview → create) on `/sales/orders` and `/sales/process`.

**Tech Stack:** NestJS + raw SQL + exceljs (cps-api), Next.js Server Actions + FormData (dashboard).

**Spec:** `docs/superpowers/specs/2026-11-27-sales-order-excel-import-design.md`

## Global Constraints
- One file → one DRAFT order; all rows must match an active product code (case-insensitive) or nothing is created.
- Header row searched in rows 1–10; required headers `PartNo`, `Qty`; optional `PO NO`, `TIME`, `Home`, `LINE`, `LOT No.`.
- Order date from the title `: YYYY-MM-DD`, else Bangkok today.
- Max 500 lines per order; file ≤ 5 MB (Server Action body limit is 6 MB).
- New line columns: `customer_po` varchar(100), `delivery_time` varchar(20), `delivery_point` varchar(50), `customer_line` varchar(50).

## Review Focus
- Same product on several lines: confirm must not reserve the same box twice (test in Task 2).
- Numeric cells like PO `100010` or Home `07331` stored as numbers/text: keep leading zeros as written in text cells; numbers become plain strings.
- Qty not a positive integer → reject with the Excel row number.
- File with no header row found → clear Thai 400.
- Editing an imported order in the form must not drop the per-line PO fields.

---

### Task 1: Parser (cps-api)
**Files:** Create `src/modules/sales/sales-order-import.ts`, test `src/modules/sales/sales-order-import.spec.ts`
**Produces:** `parseDeliveryStatement(rows: unknown[][]): { orderDate: string | null; lot: string | null; lines: ImportedLine[] }` with `ImportedLine = { row: number; partNo: string; quantity: number; customerPo: string|null; deliveryTime: string|null; deliveryPoint: string|null; customerLine: string|null }`; throws `BadRequestException` with Thai message.
- [ ] Tests: HONDA-shaped rows → 2 lines with PO/Home/LINE/TIME; title date parsed; missing header → throws; bad qty → message has row number.
- [ ] Implement, run `pnpm jest sales-order-import`, pass.

### Task 2: Schema + service (cps-api)
**Files:** Create migration `1790600000065-AddSalesOrderLineDeliveryFields.ts`; modify `dto/sales.dto.ts` (line fields, max 500, `ImportSalesOrderDto { customerId; dryRun? }`), `sales.service.ts` (insertLines/findOrder carry fields; drop duplicate-product check; confirm tracks in-memory planned qty per package; `importOrder(file, dto, userId)`), `sales.controller.ts` (`POST /sales-orders/import`, `SALES_ORDER_CREATE`, FileInterceptor 5 MB).
- [ ] Unit test for confirm planned-qty helper `allocateFifo(boxes, reserved, planned, need)`.
- [ ] Apply migration, restart API, curl import with the HONDA file dryRun → 200 with unmatched list.

### Task 3: Dashboard
**Files:** `lib/api/sales.ts` (line fields, `importSalesOrder`), `sales/actions.ts` (`importSalesOrderAction(formData)`), new `components/sales/sales-order-import-dialog.tsx`, button in `sales-order-client.tsx` and `sales/process/page.tsx`, show fields in `sales-order-dialogs.tsx` details, keep fields in `sales-order-form-dialog.tsx` save payload.
- [ ] tsc, lint, `pnpm test`; browser: dialog preview with real file.
- [ ] Update AGENTS.md.
