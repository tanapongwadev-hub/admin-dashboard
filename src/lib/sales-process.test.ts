import assert from "node:assert/strict";
import test from "node:test";
import type { SalesJobOrderDetail, SalesPickLine } from "./api/sales";
import { buildSalesProcessSteps } from "./sales-process";

function line(overrides: Partial<SalesPickLine> = {}): SalesPickLine {
  return {
    id: "1",
    salesOrderLineId: "1",
    reservedQty: 50,
    issuedQty: 0,
    outstandingQty: 50,
    pickedAt: null,
    pickedByName: null,
    releasedAt: null,
    releaseType: null,
    package: {
      id: "1",
      qrCode: "QR-1",
      boxNo: 1,
      currentQty: 50,
      initialQty: 50,
      status: "PACKED",
      lotNo: "FG-1",
      productionDate: null,
    },
    product: { id: "1", code: "P1", name: "Product", unitName: null },
    ...overrides,
  };
}

function jobOrder(overrides: Partial<SalesJobOrderDetail> = {}): SalesJobOrderDetail {
  return {
    id: "1",
    code: "SJ-1",
    status: "WAITING_PICKING",
    version: 1,
    printCount: 0,
    printedAt: null,
    completedAt: null,
    cancelledAt: null,
    cancelReason: null,
    createdAt: "2026-11-27T01:00:00Z",
    createdByName: null,
    customer: { id: "1", code: "C1", nameTh: "ลูกค้า" },
    salesOrder: {
      id: "1",
      code: "SO-1",
      status: "CONFIRMED",
      version: 2,
      customerPo: "PO-9",
      orderDate: "2026-11-27",
      dueDate: null,
      createdAt: "2026-11-27T00:00:00Z",
      customer: { id: "1", code: "C1", nameTh: "ลูกค้า" },
      totalQuantity: 100,
      shippedQuantity: 0,
      jobOrder: null,
      remark: null,
      confirmedAt: "2026-11-27T01:00:00Z",
      cancelledAt: null,
      cancelReason: null,
      updatedAt: "2026-11-27T01:00:00Z",
      lines: [],
    },
    pickLines: [line(), line({ id: "2" })],
    shipments: [],
    ...overrides,
  };
}

const states = (j: SalesJobOrderDetail) => buildSalesProcessSteps(j).map((s) => s.state);

test("a new job order waits at printing, with only one current step", () => {
  assert.deepEqual(states(jobOrder()), ["done", "done", "current", "waiting", "waiting", "waiting"]);
});

test("picking counts boxes and becomes current once printed", () => {
  const steps = buildSalesProcessSteps(
    jobOrder({ printCount: 1, printedAt: "2026-11-27T02:00:00Z", pickLines: [line({ pickedAt: "2026-11-27T03:00:00Z" }), line({ id: "2" })] }),
  );
  assert.equal(steps[3].state, "current");
  assert.equal(steps[3].detail, "หยิบแล้ว 1 / 2 กล่อง");
  assert.equal(steps[3].at, "2026-11-27T03:00:00Z");
});

test("a fully issued job order is done everywhere and lists DO numbers", () => {
  const steps = buildSalesProcessSteps(
    jobOrder({
      status: "ISSUED",
      completedAt: "2026-11-27T05:00:00Z",
      pickLines: [line({ issuedQty: 50, releaseType: "ISSUED", releasedAt: "x", pickedAt: "y" })],
      shipments: [{ issueNo: "DO-1", issueDate: "2026-11-27", issuedAt: "2026-11-27T05:00:00Z", qty: 50, boxCount: 1, issuedByName: null }],
    }),
  );
  assert.ok(steps.every((s) => s.state === "done"));
  assert.match(steps[4].detail, /DO-1/);
});

test("a cancelled job order marks unfinished steps cancelled", () => {
  assert.deepEqual(states(jobOrder({ status: "CANCELLED" })), [
    "done",
    "done",
    "cancelled",
    "cancelled",
    "cancelled",
    "cancelled",
  ]);
});
