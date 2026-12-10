import { test } from "node:test";
import assert from "node:assert/strict";
import type { QrTrace } from "@/lib/api/material-traceability";
import type { ScanResult } from "@/lib/api/production-lots";
import { looksLikeProductCode, materialScanStatus, productScanStatus } from "./scan-status";

const context = {
  product: { id: "1", code: "PROD-001", name: "Frame" },
  productionOrder: { id: "9", code: "PO-20261127-0001" },
  productionPlan: "PP-1",
  lineNo: 1,
  plannedQty: 500,
};
const lotNode = {
  lotId: "1", lotNo: "FG-691127-001", lotType: "FG", stepIndex: 3, processCode: "INCOME-FG",
  productionDate: "2026-11-27", shift: "A", producedQty: 100, remainingQty: 0, edgeQty: null, origins: [], links: [],
};

test("production prefixes are recognised regardless of case", () => {
  assert.equal(looksLikeProductCode("QR-FG-691127-001-BOX001"), true);
  assert.equal(looksLikeProductCode(" tq-WE-1-S2-01-B001 "), true);
  assert.equal(looksLikeProductCode("CCI-26J07-001-001"), false);
});

test("a material box shows its stock status and what is left in it", () => {
  const trace = {
    qrLevel: "SUB",
    package: { id: "5", packageNo: 2, lotDetailNo: "CCI-26J07-001-002", initialQuantity: "25", currentQuantity: "10", status: "partial" },
    parentMainQr: {
      id: "3", internalLotNo: "CCI-26J07-001", receiveDate: "2026-11-01",
      material: { id: "1", code: "MAT-001", name: "Steel" },
      supplier: { id: "2", nameTh: "KANE", nameEn: null },
    },
    movements: [], adjustmentHistory: [],
    issueHistory: [{ allocationId: "a", packageId: "5", disbursedQuantity: "15", fifoOrder: 1, disbursementId: "d", disbursementNo: "DIS-1", department: null, productionOrder: null, reversedAt: null, reversedBy: null }],
  } as unknown as QrTrace;
  const status = materialScanStatus(trace, "CCI-26J07-001-002");
  assert.equal(status.domain, "material");
  assert.equal(status.status.label, "ใช้ไปบางส่วน");
  assert.equal(status.headline?.value, "10");
  assert.equal(status.title, "MAT-001 · Steel");
  assert.ok(status.facts.some((f) => f.label === "จ่ายออกล่าสุด" && f.value.startsWith("DIS-1")));
  assert.equal(status.href, "/reports/materials?materialCode=MAT-001");
});

test("a fully used material lot reads as used up, a draft as not yet received", () => {
  const base = {
    qrLevel: "MAIN",
    receiving: {
      id: "3", traceId: "t", internalLotNo: "CCI-1", supplierLotNo: null, receiveDate: "2026-11-01",
      receiveQuantity: "50", convertedQuantity: "50", status: "confirmed",
      material: { id: "1", code: "MAT-001", name: "Steel" }, supplier: null, unitSymbol: "PCS",
      confirmedBy: null, confirmedAt: null, createdBy: null, createdAt: "2026-11-01",
    },
    packages: [], movements: [], issueHistory: [], currentRemaining: "0",
  };
  assert.equal(materialScanStatus(base as unknown as QrTrace, "CCI-1").status.label, "ใช้หมดแล้ว");
  const draft = { ...base, receiving: { ...base.receiving, status: "draft" }, currentRemaining: "50" };
  assert.equal(materialScanStatus(draft as unknown as QrTrace, "CCI-1").status.tone, "warning");
});

test("a finished box shows its stock state and links to the production trace", () => {
  const result = {
    ...context, kind: "PACKAGE", qrCode: "QR-FG-1-BOX001", boxNo: 1, unitType: "FULL", qty: 100, currentQty: 100,
    status: "SHIPPED", packedAt: "2026-11-27", receivedDate: "2026-11-27", origins: [], lineage: lotNode,
  } as unknown as ScanResult;
  const status = productScanStatus(result, "QR-FG-1-BOX001");
  assert.equal(status.status.label, "ส่งออกแล้ว");
  assert.equal(status.href, "/reports/production?q=QR-FG-1-BOX001");
});

test("an old split label warns and names the new label", () => {
  const result = {
    ...context, kind: "TRANSFER", qrCode: "TQ-1-S2-01-B001",
    fromStep: { stepIndex: 0, code: "WE" }, toStep: { stepIndex: 1, code: "PS", name: "Press" },
    sourceLotNo: "WE-1", sentAt: "2026-11-27",
    box: { qrCode: "TQ-1-S2-01-B001", boxNo: 1, boxCount: 4, revision: 0, supersededBy: "TQ-1-S2-01-B001-R1", qty: 100, doneQty: 40, left: 60, status: "PARTIAL", origins: [] },
    boxes: [], qty: 400, waitingQty: 300, producedQty: 100, rejectedQty: 0, closedQty: 0, producedInto: [], origins: [], lineage: lotNode,
  } as unknown as ScanResult;
  const status = productScanStatus(result, "TQ-1-S2-01-B001");
  assert.equal(status.status.label, "กำลังผลิตที่ PS Press (บางส่วน)");
  assert.equal(status.headline?.value, "60");
  assert.match(status.notice ?? "", /TQ-1-S2-01-B001-R1/);
});

test("a fully consumed transfer box with an open hold is not reported as finished", () => {
  const result = {
    ...context, kind: "TRANSFER", qrCode: "TQ-1-S2-01-B001",
    fromStep: { stepIndex: 0, code: "WE" }, toStep: { stepIndex: 1, code: "PS", name: "Press" },
    sourceLotNo: "WE-1", sentAt: "2026-11-27",
    box: { qrCode: "TQ-1-S2-01-B001", boxNo: 1, boxCount: 1, revision: 1, supersededBy: null, qty: 10, doneQty: 10, left: 0, heldQty: 2, status: "DONE", origins: [] },
    boxes: [], qty: 10, waitingQty: 0, heldQty: 2, producedQty: 8, rejectedQty: 0, closedQty: 0, producedInto: [], origins: [], lineage: lotNode,
  } as unknown as ScanResult;
  const status = productScanStatus(result, "TQ-1-S2-01-B001");
  assert.equal(status.status.label, "มีงานพักที่ PS Press");
  assert.ok(status.facts.some((fact) => fact.label === "งานพัก" && fact.value === "2 ชิ้น"));
});
