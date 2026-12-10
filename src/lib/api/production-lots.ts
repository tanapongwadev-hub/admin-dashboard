import { apiFetch } from "./client";

// Lot-model production (cps-api modules/production). Plan:
// docs/plans/2026-10-05-production-lot-traceability-plan.md

export type Shift = "A" | "B";

export interface BoardLot {
  id: string;
  lotNo: string;
  lotType: "ORIGIN" | "PROCESS" | "FG" | "STORE";
  producedQty: number;
  remainingQty: number;
  /** YYYY-MM-DD */
  productionDate: string;
  shift: string;
  status: "OPEN" | "CONSUMED" | "REVERSED";
}

export interface BoardStep {
  stepIndex: number;
  code: string;
  name: string;
  receivingType: "NONE" | "FG" | "STORE";
  inputQty: number;
  producedQty: number;
  /** Arrived, waiting to be produced. */
  waitingQty: number;
  /** Produced, not yet transferred (at a receiving step: not yet packed). */
  readyQty: number;
  transferredQty: number;
  rejectedQty: number;
  heldReplacementQty: number;
  heldRepairQty: number;
  closedQty: number;
  lots: BoardLot[];
}

export interface LineBoard {
  line: {
    targetType?: "product" | "material";
    id: string;
    lineNo: number;
    orderId: string;
    orderCode: string | null;
    /** IN_PROGRESS | COMPLETED — a completed order takes no new movement. */
    orderStatus: string | null;
    product: { id: string; code: string; name: string } | null;
    plannedQty: number;
    /** Default pieces per box (order line packing quantity). */
    packingQty: number;
    producedQty: number;
    receivedQty: number;
    rejectedQty: number;
    shortClosedQty: number;
    openHoldCount: number;
    overdueHoldCount: number;
  };
  steps: BoardStep[];
}

export interface ProducePayload {
  requestId: string;
  goodQty: number;
  rejects?: Array<{ reasonId: string; qty: number; type?: "SCRAP" | "REPLACEMENT" | "REPAIR"; repairerName?: string; dueDate?: string }>;
  replacementParts?: Array<{ materialId: string; quantity: string }>;
  /** Box QR codes scanned at this step: pieces come from exactly these boxes. */
  boxes?: string[];
  /** MANUAL: good pieces drawn from the named source lots (prev. step). */
  allocationMode?: "FIFO" | "MANUAL";
  allocations?: Array<{ lotId: string; qty: number }>;
  productionDate?: string;
  shift?: Shift;
  remark?: string;
}

export interface ProduceResult {
  replayed: boolean;
  holds: Array<{ id: string; code: string; holdType: "REPAIR" | "REPLACEMENT"; qty: number }>;
  jobOrder: { id: string; code: string } | null;
  issueReportNo: string | null;
  lot: {
    id: string;
    lotNo: string;
    lotType: string;
    producedQty: number;
    remainingQty: number;
    productionDate: string;
    shift: string;
    isNew: boolean;
    origins: Array<{ lotNo: string; qty: number; qtyRemaining: number }>;
  } | null;
  step: { stepIndex: number; code: string; name: string; waitingQty: number };
  /** Boxes this record split: pieces left, new QR to print. */
  splits?: StepTag[];
}

export interface TransferPayload {
  requestId: string;
  qty: number;
  /** Pieces per box (default: the line packing quantity). */
  packSize?: number;
  allocationMode?: "FIFO" | "MANUAL";
  allocations?: Array<{ lotId: string; qty: number }>;
  transferDate?: string;
  shift?: Shift;
  remark?: string;
}

export interface TransferResult {
  replayed: boolean;
  fromStep: { stepIndex: number; code: string; readyQty: number };
  toStep: { stepIndex: number; code: string; waitingQty: number };
  transfers: Array<{
    lotNo: string;
    qty: number;
    /** Batch QR of the work received at the next step. */
    qrCode: string | null;
    /** One box (one QR each) per pack of the batch. */
    boxes: StepTag[];
    origins: Array<{ lotNo: string; qty: number }>;
  }>;
}

export interface OriginShare {
  lotNo: string;
  productionDate: string;
  shift: string;
  qty: number;
}

export interface PackageView {
  id: string;
  qrCode: string;
  /** data: URL (SVG) */
  qrImage: string;
  boxNo: number;
  unitType: "FULL" | "PARTIAL";
  initialQty: number;
  currentQty: number;
  status: string;
  packedBy?: string | null;
  packedByCode?: string | null;
  origins: OriginShare[];
}

export interface GeneratePackagesResult {
  replayed: boolean;
  fgLot: {
    id: string;
    lotNo: string;
    producedQty: number;
    remainingQty: number;
  };
  packages: PackageView[];
}

export interface TraceNode {
  lotId: string;
  lotNo: string;
  lotType: string;
  stepIndex: number;
  processCode: string;
  productionDate: string;
  shift: string;
  producedQty: number;
  remainingQty: number;
  /** Pieces that flowed along the lot-to-lot edge (null at the root). */
  edgeQty: number | null;
  origins: Array<OriginShare & { qtyRemaining: number }>;
  links: TraceNode[];
  packages?: Array<{
    qrCode: string;
    boxNo: number;
    qty: number;
    status: string;
    origins: OriginShare[];
  }>;
}

interface TraceContext {
  product: { id: string; code: string; name: string };
  productionOrder: { id: string; code: string };
  productionPlan: string | null;
  bomVersion: string | null;
  workflowVersion: string | null;
  lineNo: number;
  plannedQty: number;
}

/** One box of a batch sent into a step — its own QR, to check each box. */
export interface StepTag {
  /** Current QR: {batch QR}-B{nnn}, plus -R{n} after the box was split. */
  qrCode: string;
  /** {batch QR}-B{nnn} — as first labelled. */
  baseCode: string;
  revision: number;
  /** Pieces still in the box. */
  left: number;
  /** data: URL (SVG) */
  qrImage: string;
  batchQr: string;
  sourceLotNo: string;
  boxNo: number;
  boxCount: number;
  qty: number;
  /** Pieces of this box already produced/scrapped/closed at the step. */
  doneQty: number;
  status: "WAITING" | "PARTIAL" | "DONE" | "CLOSED";
  origins: Array<{ lotNo: string; qty: number }>;
}

export interface TransferTagTrace extends TraceContext {
  kind: "TRANSFER";
  qrCode: string;
  fromStep: { stepIndex: number; code: string };
  toStep: { stepIndex: number; code: string; name: string };
  sourceLotNo: string;
  sentAt: string;
  /** Set when a box QR was scanned. */
  box: {
    qrCode: string;
    boxNo: number;
    boxCount: number;
    revision: number;
    /** Set when the scanned label is an old one of a split box. */
    supersededBy: string | null;
    qty: number;
    doneQty: number;
    left: number;
    heldQty?: number;
    status: "WAITING" | "PARTIAL" | "DONE" | "CLOSED";
    origins: OriginShare[];
  } | null;
  boxes: Array<{
    qrCode: string;
    boxNo: number;
    qty: number;
    doneQty: number;
    status: "WAITING" | "PARTIAL" | "DONE" | "CLOSED";
  }>;
  qty: number;
  waitingQty: number;
  heldQty?: number;
  producedQty: number;
  rejectedQty: number;
  closedQty: number;
  producedInto: Array<{
    lotNo: string;
    lotType: string;
    stepCode: string;
    qty: number;
    lotRemainingQty: number;
  }>;
  origins: OriginShare[];
  lineage: TraceNode;
}

export type ScanResult =
  | TransferTagTrace
  | (TraceContext & {
      kind: "PACKAGE";
      qrCode: string;
      boxNo: number;
      unitType: "FULL" | "PARTIAL";
      qty: number;
      currentQty: number;
      status: string;
      packedAt: string;
      receivedDate: string;
      origins: OriginShare[];
      lineage: TraceNode;
    })
  | (TraceContext & {
      kind: "LOT";
      direction: "backward" | "forward";
      lineage: TraceNode;
    });

export type LotTrace = TraceContext & {
  direction: "backward" | "forward";
  lineage: TraceNode;
};

/** Source lots waiting at a step (oldest first) + FIFO split of `qty`. */
export interface AllocationPreview {
  stepIndex: number;
  waitingQty: number;
  /** Pieces released from the plan (first step) — no source lot. */
  planQty: number;
  sources: Array<{
    lotId: string;
    lotNo: string;
    productionDate: string;
    shift: string;
    waitingQty: number;
    origins: Array<{
      lotNo: string;
      productionDate: string;
      shift: string;
      qty: number;
    }>;
  }>;
  fifo: Array<{ lotId: string; qty: number }> | null;
  fifoError: string | null;
}

const auth = (accessToken: string) => ({
  Authorization: `Bearer ${accessToken}`,
});

export interface HoldView {
  id: string; code: string; stepIndex: number; stepCode: string; stepName: string;
  holdType: "REPAIR" | "REPLACEMENT"; qty: number; reasonName: string;
  status: "OPEN" | "RELEASED" | "CANCELLED"; repairerName: string | null;
  dueDate: string | null; overdue: boolean;
  jobOrder: { id: string; code: string; status: string } | null;
  issueReportNo: string | null; createdAt: string; releasedAt: string | null;
}
export interface ReplacementPart {
  materialId: string; code: string; name: string; unitName: string | null; qtyPerPiece: string;
}
export interface StockShortfall {
  materialId: string; materialCode: string; materialName: string;
  required: string; available: string; shortage: string;
}
export function listHolds(token: string, lineId: string) {
  return apiFetch<HoldView[]>(`/production/lines/${lineId}/holds`, { headers: auth(token) });
}
export function getReplacementParts(token: string, lineId: string) {
  return apiFetch<ReplacementPart[]>(`/production/lines/${lineId}/replacement-parts`, { headers: auth(token) });
}
export function releaseRepairHold(token: string, holdId: string, input: { requestId: string; remark?: string }) {
  return apiFetch<{ id: string; status: string }>(`/production/holds/${holdId}/release-repair`, {
    method: "POST", headers: auth(token), body: JSON.stringify(input),
  });
}

export interface ReverseResult {
  replayed: boolean;
  reversedRequestId: string;
  movements: Array<{
    type: string;
    stepIndex: number;
    qty: number;
    lotNo: string | null;
  }>;
}

export interface HistoryEntry {
  requestId: string;
  kind: "PRODUCE" | "RECEIVE" | "TRANSFER" | "CLOSE" | "PACK";
  stepIndex: number;
  stepCode: string;
  goodQty: number;
  rejectQty: number;
  heldQty: number;
  closedQty: number;
  transferredQty: number;
  packedQty: number;
  boxCount: number;
  lotNos: string[];
  productionDate: string;
  shift: string;
  remark: string | null;
  operatorName: string | null;
  createdAt: string;
  reversed: boolean;
  /** Best-effort; the server re-checks when it is reversed. */
  reversible: boolean;
  /** PRODUCE/RECEIVE: rejects per reason, to prefill an edit. */
  rejects: Array<{ reasonId: string; qty: number }>;
  /** PRODUCE/RECEIVE: current QR of the boxes it drew from (an edit reuses them). */
  boxes: string[];
  /** PRODUCE/RECEIVE: most pieces (good + rejects) an edit can record. */
  maxQty: number;
}

export function getLineHistory(accessToken: string, lineId: string) {
  return apiFetch<HistoryEntry[]>(`/production/lines/${lineId}/history`, {
    headers: auth(accessToken),
  });
}

export interface LineReconciliation {
  lineId: string;
  checkedAt: string;
  checks: number;
  ok: boolean;
  issues: Array<{
    check: string;
    ref: string;
    expected: number;
    actual: number;
  }>;
}

/** Take back a produce/transfer request (V10) — `requestId` is the reversal's own key. */
export function reverseLotRequest(
  accessToken: string,
  lineId: string,
  targetRequestId: string,
  payload: { requestId: string; reason: string },
) {
  return apiFetch<ReverseResult>(
    `/production/lines/${lineId}/requests/${targetRequestId}/reverse`,
    {
      method: "POST",
      headers: auth(accessToken),
      body: JSON.stringify(payload),
    },
  );
}

export interface AmendPayload {
  /** Key of the new record. */
  requestId: string;
  /** Key of the reversal of the old one. */
  reverseRequestId: string;
  reason: string;
  goodQty: number;
  rejects?: Array<{ reasonId: string; qty: number }>;
  productionDate?: string;
  shift?: string;
  remark?: string;
}

/** Edit a produce/receive record before its pieces move on: reverse + record again, one transaction. */
export function amendLotRequest(
  accessToken: string,
  lineId: string,
  targetRequestId: string,
  payload: AmendPayload,
) {
  return apiFetch<{ reversal: ReverseResult; produce: ProduceResult }>(
    `/production/lines/${lineId}/requests/${targetRequestId}/amend`,
    {
      method: "POST",
      headers: auth(accessToken),
      body: JSON.stringify(payload),
    },
  );
}

export interface CloseRemainingResult {
  replayed: boolean;
  closedQty: number;
  step: { stepIndex: number; code: string; waitingQty: number };
  orderCompleted: boolean;
}

/** Close pieces waiting at a step that will not be produced (qty default: all). */
export function closeRemainingAtStep(
  accessToken: string,
  lineId: string,
  stepIndex: number,
  payload: { requestId: string; qty?: number; reason: string },
) {
  return apiFetch<CloseRemainingResult>(
    `/production/lines/${lineId}/steps/${stepIndex}/close-remaining`,
    {
      method: "POST",
      headers: auth(accessToken),
      body: JSON.stringify(payload),
    },
  );
}

export function getLineReconciliation(accessToken: string, lineId: string) {
  return apiFetch<LineReconciliation>(
    `/production/lines/${lineId}/reconciliation`,
    {
      headers: auth(accessToken),
    },
  );
}

export function getAllocationPreview(
  accessToken: string,
  lineId: string,
  stepIndex: number,
) {
  return apiFetch<AllocationPreview>(
    `/production/lines/${lineId}/steps/${stepIndex}/allocation-preview`,
    {
      headers: auth(accessToken),
    },
  );
}

/** A scanned box at a step: checked, with the pieces it still holds. */
export interface BoxCheck {
  qrCode: string;
  boxNo: number;
  boxCount: number;
  qty: number;
  left: number;
  revision: number;
  sourceLotNo: string;
  origins: Array<{ lotNo: string; qty: number }>;
}

export function checkStepBox(
  accessToken: string,
  lineId: string,
  stepIndex: number,
  code: string,
  scanned: string[] = [],
) {
  return apiFetch<BoxCheck>(
    `/production/lines/${lineId}/steps/${stepIndex}/boxes?code=${encodeURIComponent(code)}&scanned=${encodeURIComponent(scanned.join(","))}`,
    { headers: auth(accessToken) },
  );
}

export function nextStepBox(accessToken: string, lineId: string, stepIndex: number, scanned: string[] = []) {
  return apiFetch<BoxCheck | null>(
    `/production/lines/${lineId}/steps/${stepIndex}/boxes/next?scanned=${encodeURIComponent(scanned.join(","))}`,
    { headers: auth(accessToken) },
  );
}

/** One box QR at a step, in FIFO order (see getStepBoxes). */
export interface StepBoxRow {
  qrCode: string;
  baseCode: string;
  revision: number;
  sourceLotNo: string;
  boxNo: number;
  boxCount: number;
  qty: number;
  doneQty: number;
  left: number;
  status: "WAITING" | "PARTIAL" | "DONE" | "CLOSED";
  origins: Array<{ lotNo: string; qty: number }>;
  /** Still to be worked here; taken in list order they pass the FIFO scan check. */
  pending: boolean;
}

/** Every box QR sent into a step, oldest first (FIFO), including finished ones. */
export function getStepBoxes(accessToken: string, lineId: string, stepIndex: number) {
  return apiFetch<StepBoxRow[]>(`/production/lines/${lineId}/steps/${stepIndex}/boxes/queue`, {
    headers: auth(accessToken),
  });
}

export function getStepTags(accessToken: string, lineId: string, stepIndex: number) {
  return apiFetch<StepTag[]>(`/production/lines/${lineId}/steps/${stepIndex}/tags`, {
    headers: auth(accessToken),
  });
}

export function getLineBoard(accessToken: string, lineId: string) {
  return apiFetch<LineBoard>(`/production/lines/${lineId}/board`, {
    headers: auth(accessToken),
  });
}

export function produceAtStep(
  accessToken: string,
  lineId: string,
  stepIndex: number,
  payload: ProducePayload,
) {
  return apiFetch<ProduceResult>(
    `/production/lines/${lineId}/steps/${stepIndex}/produce`,
    {
      method: "POST",
      headers: auth(accessToken),
      body: JSON.stringify(payload),
    },
  );
}

export function transferFromStep(
  accessToken: string,
  lineId: string,
  stepIndex: number,
  payload: TransferPayload,
) {
  return apiFetch<TransferResult>(
    `/production/lines/${lineId}/steps/${stepIndex}/transfer`,
    {
      method: "POST",
      headers: auth(accessToken),
      body: JSON.stringify(payload),
    },
  );
}

export function generatePackages(
  accessToken: string,
  payload: {
    requestId: string;
    fgLotId: string;
    qty?: number;
    packSize?: number;
  },
) {
  return apiFetch<GeneratePackagesResult>("/production/packages/generate", {
    method: "POST",
    headers: auth(accessToken),
    body: JSON.stringify(payload),
  });
}

export function listLotPackages(accessToken: string, lotId: string) {
  return apiFetch<PackageView[]>(`/production/lots/${lotId}/packages`, {
    headers: auth(accessToken),
  });
}

export function scanTrace(accessToken: string, code: string) {
  return apiFetch<ScanResult>(
    `/production/traceability/scan?q=${encodeURIComponent(code)}`,
    {
      headers: auth(accessToken),
    },
  );
}

// GET /production/traceability/commercial — production dates, sales and material lots.
export interface CommercialTrace {
  query: string;
  /** BOX = scanned box, FG_LOT = every box of that FG lot, ORDER_LINE = every box of the order line. */
  scope: "BOX" | "FG_LOT" | "ORDER_LINE";
  production: {
    orderCode: string;
    planCode: string;
    planId: string;
    productCode: string | null;
    productName: string | null;
    orderedDate: string;
  } | null;
  boxes: Array<{
    qrCode: string;
    boxNo: number;
    qty: number | string;
    status: string;
    fgLotNo: string | null;
    productionDate: string | null;
    shift: string | null;
  }>;
  sales: Array<{
    issueNo: string;
    issueDate: string;
    qty: number | string;
    salesOrderCode: string | null;
    customerName: string | null;
    qrCode: string;
    boxNo: number;
  }>;
  materialLots: Array<{
    source: "PLAN" | "REPLACEMENT";
    materialCode: string;
    materialName: string;
    internalLotNo: string;
    supplierLotNo: string | null;
    receiveDate: string;
    supplierName: string | null;
    issuedQty: number;
    unit: string | null;
    jobOrderCode: string | null;
    pickedDate: string | null;
  }>;
  /** false when the caller lacks the permission for that section (its rows are empty). */
  access: { sales: boolean; materials: boolean };
}

export function commercialTrace(accessToken: string, code: string) {
  return apiFetch<CommercialTrace>(
    `/production/traceability/commercial?q=${encodeURIComponent(code)}`,
    { headers: auth(accessToken) },
  );
}

export function traceLot(
  accessToken: string,
  lotId: string,
  direction: "backward" | "forward",
) {
  return apiFetch<LotTrace>(
    `/production/lots/${lotId}/traceability?direction=${direction}`,
    {
      headers: auth(accessToken),
    },
  );
}

// GET /production/traceability/product-lots — finished-product lot report.
export interface ProductLotRow {
  lotId: string;
  lotNo: string;
  productionDate: string;
  shift: string | null;
  orderCode: string;
  productCode: string | null;
  productName: string | null;
  packedQty: number;
  boxCount: number;
  /** null when the caller cannot see sales. */
  soldQty: number | null;
  firstSaleDate: string | null;
  lastSaleDate: string | null;
}

export interface ProductLotReport {
  items: ProductLotRow[];
  summary: { lots: number; boxes: number; packedQty: number; soldQty: number | null };
  meta: { page: number; limit: number; totalItems: number; totalPages: number };
  access: { sales: boolean };
}

export function listProductLots(accessToken: string, params: Record<string, string>) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "")).toString();
  return apiFetch<ProductLotReport>(`/production/traceability/product-lots${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}
