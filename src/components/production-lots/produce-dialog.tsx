"use client";

import { FieldError } from "@/components/ui/field-error";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ENABLED_PRODUCE_MODES, type ProduceMode } from "@/lib/production-flags";
import { toast } from "sonner";
import { checkStepBoxAction, getAllocationPreviewAction, getReplacementPartsAction, listStepBoxesAction, nextStepBoxAction, produceLotAction } from "@/app/(dashboard)/production/products/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScanInput, type ScanResult } from "@/components/ui/scan-input";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AllocationPreview, BoardStep, BoxCheck, LineBoard, ReplacementPart, StepBoxRow, StepTag, StockShortfall } from "@/lib/api/production-lots";
import { defaultPartQuantity, HOLD_TYPE_LABELS, validateDefectRows, type DefectType } from "@/lib/production-holds";
import { currentProductionDay, formatThaiDate, type Shift } from "@/lib/production-day";
import { cn } from "@/lib/utils";
import { DayShiftFields } from "./day-shift-fields";
import type { ReverseTarget } from "./reverse-dialog";

/** FIFO split of `qty` across source lots (already oldest first). */
function splitFifo(sources: AllocationPreview["sources"], qty: number): number[] {
  let left = qty;
  return sources.map((s) => {
    const take = Math.max(0, Math.min(left, s.waitingQty));
    left -= take;
    return take;
  });
}

export interface RejectReasonOption {
  id: string;
  code: string;
  nameTh: string;
}

function toBoxCheck(box: StepBoxRow): BoxCheck {
  return {
    qrCode: box.qrCode,
    boxNo: box.boxNo,
    boxCount: box.boxCount,
    qty: box.qty,
    left: box.left,
    revision: box.revision,
    sourceLotNo: box.sourceLotNo,
    origins: box.origins,
  };
}

const BOX_STATUS: Record<StepBoxRow["status"], { label: string; variant: "info" | "warning" | "success" | "neutral" }> = {
  WAITING: { label: "รอผลิต", variant: "info" },
  PARTIAL: { label: "ผลิตบางส่วน", variant: "warning" },
  DONE: { label: "เสร็จแล้ว", variant: "success" },
  CLOSED: { label: "ปิดยอดแล้ว", variant: "neutral" },
};

/**
 * "บันทึกผลิต" at one step: good pieces + optional rejects (reason each),
 * drawn FIFO from the step's waiting WIP. Plain controlled state (dynamic
 * reject rows), like the job-order issue dialog. The parent remounts it per
 * open (key) so the requestId — the idempotency key — is fresh each time.
 */
export function ProduceDialog({
  lineId,
  step,
  isFinishedProduct,
  rejectReasons,
  onClose,
  onDone,
  onUndo,
  showBoxList = false,
}: {
  lineId: string;
  step: BoardStep;
  isFinishedProduct: boolean;
  rejectReasons: RejectReasonOption[];
  onClose: () => void;
  /** `splits`: boxes this record split — their new QR labels to print. */
  onDone: (board: LineBoard, splits: StepTag[]) => void;
  /** Omitted when the user may not reverse: the toast then has no undo. */
  onUndo?: (target: ReverseTarget) => void;
  /**
   * Lists every box QR at the step (FIFO) so boxes can be picked from the
   * list or all closed at once, besides scanning.
   */
  showBoxList?: boolean;
}) {
  const router = useRouter();
  const [requestId] = useState(() => crypto.randomUUID());
  const initialDay = currentProductionDay();
  const canPick = step.stepIndex > 0;
  // After the first step only the enabled ways are offered (see production-flags).
  const modes = canPick ? ENABLED_PRODUCE_MODES : (["FIFO"] as ProduceMode[]);
  const [mode, setMode] = useState<ProduceMode>(modes[0]);
  const [scanned, setScannedState] = useState<BoxCheck[]>([]);
  // Latest scanned list, updated synchronously: queued scans run back to back
  // and each must check against the boxes the previous scan added.
  const scannedRef = useRef<BoxCheck[]>([]);
  function setScanned(next: BoxCheck[]) {
    scannedRef.current = next;
    setScannedState(next);
  }
  // Not recording the whole box: good pieces become editable, the rest stays in the box.
  const [partial, setPartial] = useState(false);
  const [expected, setExpected] = useState<BoxCheck | null | undefined>(undefined);
  const [picks, setPicks] = useState<Record<string, string>>({});
  // null = loading; fetched once per open (the dialog remounts per open).
  const [preview, setPreview] = useState<AllocationPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  // Scan-only: show the first box to take (FIFO) as soon as the dialog opens.
  useEffect(() => {
    if (mode !== "BOXES") return;
    let alive = true;
    nextStepBoxAction(lineId, step.stepIndex, []).then((r) => {
      if (alive) setExpected(r.status === "success" ? r.box : undefined);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open
  }, []);
  useEffect(() => {
    if (!canPick) return;
    let alive = true;
    getAllocationPreviewAction(lineId, step.stepIndex).then((r) => {
      if (!alive) return;
      if (r.status === "success") setPreview(r.preview);
      else setPreviewError(r.message);
    });
    return () => {
      alive = false;
    };
  }, [canPick, lineId, step.stepIndex]);
  // Every box QR at the step, fetched once per open (the dialog remounts per open).
  const listBoxes = showBoxList && mode === "BOXES";
  const [boxList, setBoxList] = useState<StepBoxRow[] | null>(null);
  const [boxListError, setBoxListError] = useState<string | null>(null);
  useEffect(() => {
    if (!listBoxes) return;
    let alive = true;
    listStepBoxesAction(lineId, step.stepIndex).then((r) => {
      if (!alive) return;
      if (r.status === "success") setBoxList(r.boxes);
      else setBoxListError(r.message);
    });
    return () => {
      alive = false;
    };
  }, [listBoxes, lineId, step.stepIndex]);
  const pendingBoxes = boxList?.filter((b) => b.pending) ?? [];
  const pendingLeft = pendingBoxes.reduce((sum, b) => sum + b.left, 0);
  const [good, setGood] = useState("");
  const [date, setDate] = useState(initialDay.productionDate);
  const [shift, setShift] = useState<Shift>(initialDay.shift);
  const [rejects, setRejects] = useState<Array<{ key: number; reasonId: string; qty: string; type: DefectType; repairerName: string; dueDate: string }>>([]);
  const [parts, setParts] = useState<ReplacementPart[] | null>(null);
  const [partError, setPartError] = useState<string | null>(null);
  const [selectedParts, setSelectedParts] = useState<Record<string, { checked: boolean; quantity: string; edited: boolean }>>({});
  const [attempted, setAttempted] = useState(false);
  const [shortfalls, setShortfalls] = useState<StockShortfall[]>([]);
  const [remark, setRemark] = useState("");
  const [saving, setSaving] = useState(false);

  const sources = preview?.sources ?? [];
  const pickRows = sources.map((s) => ({ source: s, qty: Number(picks[s.lotId] ?? 0) || 0 }));
  const pickOver = pickRows.some((r) => r.qty < 0 || r.qty > r.source.waitingQty || !Number.isInteger(r.qty));
  const manual = mode === "MANUAL";
  const byBoxes = mode === "BOXES";
  const boxesLeft = scanned.reduce((sum, b) => sum + b.left, 0);
  const byBoxesFull = byBoxes && !partial;
  const rejectSum = rejects.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  const goodQty = manual
    ? pickRows.reduce((sum, r) => sum + r.qty, 0)
    : byBoxesFull
      ? Math.max(0, boxesLeft - rejectSum)
      : Number(good) || 0;
  // FIFO split of the good pieces across source lots, for display only — the
  // server draws the real split (rejects come after good pieces).
  const fifoSplit = splitFifo(sources, goodQty);
  const rejectRows = rejects.map((r) => ({ reasonId: r.reasonId, qty: Number(r.qty) || 0, type: r.type, ...(r.type === "REPAIR" ? { repairerName: r.repairerName.trim(), dueDate: r.dueDate } : {}) }));
  const replacementCount = rejects.filter((r) => r.type === "REPLACEMENT").reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  const hasReplacement = rejects.some((r) => r.type === "REPLACEMENT");
  useEffect(() => {
    if (!hasReplacement || parts !== null || partError) return;
    let active = true;
    getReplacementPartsAction(lineId).then((result) => {
      if (!active) return;
      if (result.status === "success") setParts(result.parts);
      else setPartError(result.message);
    });
    return () => { active = false; };
  }, [hasReplacement, lineId, parts, partError]);
  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = ["year", "month", "day"].map((key) => todayParts.find((part) => part.type === key)?.value ?? "").join("-");
  const defectErrors = validateDefectRows(rejects, today);
  const selected = (parts ?? []).filter((part) => selectedParts[part.materialId]?.checked).map((part) => ({
    materialId: part.materialId,
    quantity: selectedParts[part.materialId]?.edited ? selectedParts[part.materialId].quantity : defaultPartQuantity(part.qtyPerPiece, replacementCount),
  }));
  const rejectTotal = rejectRows.reduce((sum, r) => sum + r.qty, 0);
  const total = goodQty + rejectTotal;
  const over = total > (byBoxes ? boxesLeft : step.waitingQty);
  const rejectsValid = rejectRows.every((r) => r.reasonId && Number.isInteger(r.qty) && r.qty > 0);
  const valid =
    Number.isInteger(goodQty) &&
    goodQty >= 0 &&
    total >= 1 &&
    !over &&
    rejectsValid &&
    (!manual || (goodQty >= 1 && !pickOver)) &&
    (!byBoxes || (scanned.length > 0 && (partial || total === boxesLeft)));
  const isFirst = step.stepIndex === 0;
  const isReceiving = step.receivingType !== "NONE";
  const actionLabel = isReceiving ? (isFinishedProduct ? "Receive FG" : "รับเข้า") : "บันทึกผลิต";

  function focusScan() {
    // After React re-rendered, so the field is ready for the next scan.
    setTimeout(() => document.getElementById("pd-scan")?.focus(), 0);
  }

  function setGoodFor(boxes: BoxCheck[]) {
    // Default: produce everything in the scanned boxes, minus the scrap.
    const left = boxes.reduce((sum, b) => sum + b.left, 0);
    setGood(String(Math.max(0, left - rejectTotal)));
  }

  async function addBox(code: string): Promise<ScanResult> {
    const current = scannedRef.current;
    if (current.some((b) => b.qrCode === code.toUpperCase())) {
      return { ok: false, message: "สแกนกล่องนี้แล้ว" };
    }
    const r = await checkStepBoxAction(
      lineId,
      step.stepIndex,
      code,
      current.map((b) => b.qrCode),
    );
    if (r.status === "error") return { ok: false, message: r.message };
    const next = [...scannedRef.current, r.box];
    setScanned(next);
    setGoodFor(next);
    void loadExpected(next);
    return { ok: true, message: `เพิ่มกล่อง ${r.box.boxNo}/${r.box.boxCount} แล้ว · เหลือ ${r.box.left} ชิ้น` };
  }

  async function loadExpected(boxes: BoxCheck[]) {
    const r = await nextStepBoxAction(
      lineId,
      step.stepIndex,
      boxes.map((b) => b.qrCode),
    );
    setExpected(r.status === "success" ? r.box : undefined);
  }

  function removeBox(qrCode: string) {
    // FIFO has no gaps: taking a box back also takes back the ones scanned after it.
    const at = scanned.findIndex((b) => b.qrCode === qrCode);
    const next = at < 0 ? scanned : scanned.slice(0, at);
    setScanned(next);
    setGoodFor(next);
    void loadExpected(next);
    focusScan();
  }

  // Picking a box from the list takes every pending box before it too (FIFO has no gaps).
  function selectUpTo(qrCode: string) {
    const at = pendingBoxes.findIndex((b) => b.qrCode === qrCode);
    if (at < 0) return;
    const next = pendingBoxes.slice(0, at + 1).map(toBoxCheck);
    setScanned(next);
    setGoodFor(next);
    void loadExpected(next);
  }

  // "ปิดงานทั้งหมด": every pending box, in full — the user still confirms below.
  function selectAllPending() {
    const last = pendingBoxes[pendingBoxes.length - 1];
    if (!last) return;
    setPartial(false);
    selectUpTo(last.qrCode);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(defectErrors).length || (hasReplacement && (!selected.length || selected.some((part) => !/^\d+(?:\.\d{1,4})?$/.test(part.quantity) || Number(part.quantity) <= 0)))) return;
    if (!valid || saving) return;
    setSaving(true);
    const result = await produceLotAction(lineId, step.stepIndex, {
      requestId,
      goodQty,
      rejects: rejectRows.length ? rejectRows : undefined,
      ...(hasReplacement ? { replacementParts: selected } : {}),
      ...(byBoxes ? { boxes: scanned.map((b) => b.qrCode) } : {}),
      ...(manual
        ? {
            allocationMode: "MANUAL" as const,
            allocations: pickRows.filter((r) => r.qty > 0).map((r) => ({ lotId: r.source.lotId, qty: r.qty })),
          }
        : {}),
      productionDate: date,
      shift,
      remark: remark.trim() || undefined,
    });
    setSaving(false);
    if (result.status === "error") {
      setShortfalls(result.shortfalls ?? []);
      toast.error(result.message);
      return;
    }
    const lot = result.result.lot;
    const scrapQty = rejects.filter((row) => row.type === "SCRAP").reduce((sum, row) => sum + (Number(row.qty) || 0), 0);
    const heldQty = result.result.holds.reduce((sum, hold) => sum + hold.qty, 0);
    const message = lot
      ? `${actionLabel} ${goodQty} ชิ้น → ${lot.lotNo}${lot.isNew ? " (Lot ใหม่)" : ""}${scrapQty ? ` · เสียทิ้ง ${scrapQty}` : ""}${heldQty ? ` · พักงาน ${heldQty}` : ""}`
      : `บันทึก${scrapQty ? `เสียทิ้ง ${scrapQty} ชิ้น` : ""}${scrapQty && heldQty ? " · " : ""}${heldQty ? `พักงาน ${heldQty} ชิ้น` : ""}`;
    toast.success(message, {
      duration: 10000,
      description: result.result.jobOrder ? `ออกใบเบิกอะไหล่ ${result.result.jobOrder.code}` : undefined,
      action: result.result.jobOrder
        ? { label: "ไปที่ใบจัดงาน", onClick: () => router.push(`/job-orders/${result.result.jobOrder!.id}`) }
        : onUndo
        ? { label: "กลับรายการ", onClick: () => onUndo({ lineId, requestId, label: message }) }
        : undefined,
    });
    onDone(result.board, result.result.splits ?? []);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-w-lg">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>
              {actionLabel} · {step.code} {step.name}
            </DialogTitle>
            <DialogDescription>
              รอ{isReceiving ? "รับเข้า" : "ผลิต"} {Number(step.waitingQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น · ดึงงานที่รอนานสุดก่อน (FIFO) ·
              บันทึกหลายครั้งในกะเดียวรวมเข้า Lot เดียวกัน
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[60vh] flex-col gap-3 scroll-cue-y overflow-y-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {canPick && modes.length > 1 && (
              <div role="group" aria-label="วิธีเลือก Lot ต้นทาง" className="inline-flex w-fit rounded-md border border-border-strong p-0.5">
                {modes.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => {
                      setMode(m);
                      if (m === "BOXES") void loadExpected(scanned);
                    }}
                    className={cn(
                      "rounded px-3 py-1 text-sm font-medium",
                      mode === m ? "bg-primary-soft text-primary" : "text-fg-secondary hover:bg-surface-2",
                    )}
                  >
                    {m === "FIFO" ? "Lot เก่าก่อน (FIFO)" : m === "MANUAL" ? "เลือก Lot ต้นทางเอง" : "สแกนกล่อง"}
                  </button>
                ))}
              </div>
            )}
            {byBoxes && (
              <div className="flex flex-col gap-2 rounded-md border border-border p-3">
                <ScanInput
                  id="pd-scan"
                  label="สแกน QR กล่องที่จะผลิต"
                  placeholder="TQ-…-B001"
                  submitLabel="เพิ่ม"
                  disabled={saving}
                  onScan={addBox}
                />
                {listBoxes ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-fg">
                        QR ทั้งหมดในขั้นตอนนี้
                        {boxList && (
                          <span className="ml-1 text-xs font-normal text-fg-secondary">
                            {Number(boxList.length).toLocaleString("th-TH", { maximumFractionDigits: 0 })} กล่อง · รอผลิต{" "}
                            {Number(pendingBoxes.length).toLocaleString("th-TH", { maximumFractionDigits: 0 })} กล่อง ({Number(pendingLeft).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น)
                          </span>
                        )}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={saving || pendingBoxes.length === 0 || (scanned.length === pendingBoxes.length && !partial)}
                        onClick={selectAllPending}
                      >
                        ปิดงานทั้งหมด
                      </Button>
                    </div>
                    {boxListError ? (
                      <FieldError message={boxListError} />
                    ) : !boxList ? (
                      <p className="text-xs text-fg-muted">
                        <Loader2 className="mr-1 inline size-3.5 animate-spin" /> กำลังโหลดรายการ QR…
                      </p>
                    ) : boxList.length === 0 ? (
                      <p className="text-xs text-fg-muted">ยังไม่มีกล่องที่ส่งเข้าขั้นตอนนี้</p>
                    ) : (
                      <ul aria-label="QR กล่องในขั้นตอนนี้ เรียงตาม FIFO" className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                        {boxList.map((b) => {
                          const picked = scanned.some((s) => s.qrCode === b.qrCode);
                          const status = BOX_STATUS[b.status];
                          return (
                            <li
                              key={b.qrCode}
                              className={cn(
                                "flex items-center gap-2 rounded border px-2 py-1 text-xs",
                                picked ? "border-primary/40 bg-primary-soft" : "border-border",
                                !b.pending && "opacity-60",
                              )}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-mono" title={b.qrCode}>{b.qrCode}</span>
                                <span className="text-fg-secondary">
                                  กล่อง {b.boxNo}/{b.boxCount} · เหลือ {b.left}/{b.qty} · {b.sourceLotNo}
                                </span>
                              </span>
                              {picked ? <Badge variant="primary">เลือกแล้ว</Badge> : <Badge variant={status.variant}>{status.label}</Badge>}
                              {b.pending &&
                                (picked ? (
                                  <Button type="button" size="sm" variant="ghost" className="h-6 px-1.5" onClick={() => removeBox(b.qrCode)}>
                                    เอาออก
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-1.5"
                                    aria-label={`เลือกถึงกล่อง ${b.qrCode}`}
                                    onClick={() => selectUpTo(b.qrCode)}
                                  >
                                    เลือก
                                  </Button>
                                ))}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <p className="text-xs text-fg-muted">
                      สแกน หรือกด “เลือก” ที่กล่อง (เลือกกล่องก่อนหน้าตาม FIFO ให้ด้วย) หรือกด “ปิดงานทั้งหมด” แล้วยืนยันด้านล่าง
                    </p>
                  </div>
                ) : scanned.length === 0 ? (
                  <p className="text-xs text-fg-muted">ยังไม่ได้สแกนกล่อง — ใช้เครื่องสแกนยิงที่ช่องนี้ หรือพิมพ์รหัสแล้วกด Enter</p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {scanned.map((b) => (
                      <li key={b.qrCode} className="flex items-center gap-2 rounded border border-border px-2 py-1 text-xs">
                        <span className="min-w-0 flex-1 truncate font-mono">{b.qrCode}</span>
                        <span className="text-fg-secondary">
                          กล่อง {b.boxNo}/{b.boxCount} · เหลือ {b.left}/{b.qty}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-1.5"
                          onClick={() => removeBox(b.qrCode)}
                        >
                          เอาออก
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <label htmlFor="pd-partial" className="flex cursor-pointer items-start gap-2 text-sm">
                  <Checkbox
                    id="pd-partial"
                    className="mt-0.5"
                    checked={partial}
                    disabled={scanned.length === 0}
                    onCheckedChange={(val) => {
                      const next = val === true;
                      setPartial(next);
                      // Start from the full amount; the user lowers it.
                      if (next) setGood(String(goodQty));
                    }}
                  />
                  <span>
                    บันทึกไม่เต็มกล่อง (แบ่งกล่อง)
                    <span className="block text-xs text-fg-muted">
                      กรอกจำนวนดีเอง — ชิ้นที่เหลืออยู่ในกล่องเดิมและจะได้ QR ใหม่ให้พิมพ์ติดกล่อง
                    </span>
                  </span>
                </label>
                {expected === null ? (
                  <p className="text-xs text-fg-muted">ไม่มีกล่องถัดไปที่รอผลิต</p>
                ) : expected ? (
                  <p className="text-xs text-primary">
                    กล่องถัดไป (FIFO): <span className="font-mono font-semibold">{expected.qrCode}</span> · เหลือ {expected.left} ชิ้น
                  </p>
                ) : null}
                <p className="text-xs text-fg-secondary">
                  ชิ้นงานในกล่องที่สแกน {boxesLeft} ชิ้น — จำนวนดี + ของเสียต้องไม่เกินนี้
                </p>
              </div>
            )}
            {manual ? (
              <p className="text-sm text-fg-secondary">
                จำนวนดี <span className="font-semibold tabular-nums text-fg">{goodQty}</span> ชิ้น (รวมจากที่เลือกด้านล่าง)
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pd-good">จำนวนดี (ชิ้น)</Label>
                <Input
                  id="pd-good"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={step.waitingQty}
                  value={byBoxesFull ? String(goodQty) : good}
                  onChange={(e) => setGood(e.target.value)}
                  readOnly={byBoxesFull}
                  className={byBoxesFull ? "bg-surface-2" : undefined}
                  aria-describedby="pd-hint"
                  autoFocus={!byBoxes}
                />
                {byBoxesFull && (
                  <p className="text-xs text-fg-muted">
                    เต็มจำนวนกล่องที่สแกน (หักของเสียแล้ว) — ถ้าไม่ผลิตเต็มกล่อง ให้ติ๊ก “บันทึกไม่เต็มกล่อง”
                  </p>
                )}
              </div>
            )}
            {canPick && !byBoxes && (
              <div className="overflow-hidden rounded-md border border-border">
                <Table reorderable>
                  <TableCaption className="sr-only">Lot ต้นทางที่รอผลิตที่ {step.code}</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lot ต้นทาง</TableHead>
                      <TableHead className="text-right">รอผลิต</TableHead>
                      <TableHead className="text-right">{manual ? "ใช้ครั้งนี้" : "ใช้ (ประมาณ)"}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!preview && !previewError && (
                      <TableRow>
                        <TableCell colSpan={3} className="py-3 text-center text-xs text-fg-muted">
                          <Loader2 className="mr-1 inline size-3.5 animate-spin" /> กำลังโหลด Lot ต้นทาง…
                        </TableCell>
                      </TableRow>
                    )}
                    {previewError && (
                      <TableRow>
                        <TableCell colSpan={3} className="py-3 text-xs text-danger">
                          {previewError}
                        </TableCell>
                      </TableRow>
                    )}
                    {pickRows.map(({ source }, i) => (
                      <TableRow key={source.lotId} className="align-top">
                        <TableCell className="py-2">
                          <span className="font-mono text-xs font-medium">{source.lotNo}</span>
                          <span className="ml-2 text-xs text-fg-muted">
                            {formatThaiDate(source.productionDate)} กะ {source.shift}
                          </span>
                          {source.origins.some((o) => o.lotNo !== source.lotNo) && (
                            <p className="text-xs text-fg-muted">
                              ต้นทาง {source.origins.map((o) => `${o.lotNo} ${o.qty}`).join(", ")}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="py-2 text-right tabular-nums">{source.waitingQty}</TableCell>
                        <TableCell className="py-2 text-right tabular-nums">
                          {manual ? (
                            <Input
                              aria-label={`จำนวนที่ใช้จาก ${source.lotNo}`}
                              type="number"
                              min={0}
                              max={source.waitingQty}
                              className="ml-auto h-8 w-20 text-right"
                              value={picks[source.lotId] ?? ""}
                              onChange={(e) => setPicks((p) => ({ ...p, [source.lotId]: e.target.value }))}
                            />
                          ) : (
                            <span className={fifoSplit[i] ? "font-semibold text-fg" : "text-fg-muted"}>{fifoSplit[i]}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {manual && pickOver && (
              <FieldError message="บาง Lot ใส่จำนวนเกินที่รอผลิตของ Lot นั้น" />
            )}
            <DayShiftFields idPrefix="pd" date={date} shift={shift} onDate={setDate} onShift={setShift} />

            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-fg">ของเสีย</span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!rejectReasons.length}
                  onClick={() =>
                    setRejects((rows) => [...rows, { key: Date.now(), reasonId: rejectReasons[0]?.id ?? "", qty: "", type: "SCRAP", repairerName: "", dueDate: "" }])
                  }
                >
                  <Plus className="size-4" /> เพิ่มของเสีย
                </Button>
              </div>
              {!rejectReasons.length && (
                <p className="text-xs text-fg-muted">ยังไม่มีเหตุผลของเสียในข้อมูลหลัก — เพิ่มได้ที่ ข้อมูลหลัก › เหตุผลการปฏิเสธ</p>
              )}
              {rejects.map((row, i) => (
                <div key={row.key} className="flex flex-col gap-2 rounded-md border border-border p-2">
                <div className="flex items-end gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Label htmlFor={`pd-rr-${row.key}`} className="sr-only">
                      เหตุผลของเสีย {i + 1}
                    </Label>
                    <Select
                      value={row.reasonId}
                      onValueChange={(value) =>
                        setRejects((rows) => rows.map((r) => (r.key === row.key ? { ...r, reasonId: value } : r)))
                      }
                    >
                      <SelectTrigger id={`pd-rr-${row.key}`}><SelectValue placeholder="เลือกเหตุผลของเสีย" /></SelectTrigger>
                      <SelectContent>
                        {rejectReasons.map((reason) => (
                          <SelectItem key={reason.id} value={reason.id}>{reason.code} · {reason.nameTh}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    aria-label={`จำนวนของเสีย ${i + 1}`}
                    type="number"
                    min={1}
                    className="w-24"
                    value={row.qty}
                    onChange={(e) =>
                      setRejects((rows) => rows.map((r) => (r.key === row.key ? { ...r, qty: e.target.value } : r)))
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`ลบของเสีย ${i + 1}`}
                    onClick={() => setRejects((rows) => rows.filter((r) => r.key !== row.key))}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <RadioGroup
                  aria-label={`ประเภทของเสีย ${i + 1}`}
                  value={row.type}
                  onValueChange={(val) =>
                    setRejects((rows) =>
                      rows.map((r) => (r.key === row.key ? { ...r, type: val as DefectType } : r)),
                    )
                  }
                  className="flex flex-wrap gap-3 text-sm"
                >
                  {(["SCRAP", "REPLACEMENT", "REPAIR"] as const).map((type) => (
                    <Label
                      key={type}
                      htmlFor={`defect-${row.key}-${type}`}
                      className="flex cursor-pointer items-center gap-1.5 font-normal"
                    >
                      <RadioGroupItem id={`defect-${row.key}-${type}`} value={type} />
                      {HOLD_TYPE_LABELS[type]}
                    </Label>
                  ))}
                </RadioGroup>
                {row.type === "REPAIR" && <div className="grid gap-2 sm:grid-cols-2">
                  <div><Label htmlFor={`repairer-${row.key}`}>ผู้รับไปซ่อม</Label><Input id={`repairer-${row.key}`} value={row.repairerName} maxLength={120} aria-invalid={!!(attempted && defectErrors[`${i}.repairerName`])} aria-describedby={attempted && defectErrors[`${i}.repairerName`] ? `repairer-error-${row.key}` : undefined} onChange={(e) => setRejects((rows) => rows.map((r) => r.key === row.key ? { ...r, repairerName: e.target.value } : r))} /><FieldError id={`repairer-error-${row.key}`} message={attempted ? defectErrors[`${i}.repairerName`] : undefined} /></div>
                  <div><Label htmlFor={`due-${row.key}`}>กำหนดเสร็จ</Label><Input id={`due-${row.key}`} type="date" min={today} value={row.dueDate} aria-invalid={!!(attempted && defectErrors[`${i}.dueDate`])} aria-describedby={attempted && defectErrors[`${i}.dueDate`] ? `due-error-${row.key}` : undefined} onChange={(e) => setRejects((rows) => rows.map((r) => r.key === row.key ? { ...r, dueDate: e.target.value } : r))} /><FieldError id={`due-error-${row.key}`} message={attempted ? defectErrors[`${i}.dueDate`] : undefined} /></div>
                </div>}
                </div>
              ))}
            </div>

            {hasReplacement && <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <p className="text-sm font-medium">อะไหล่ที่ต้องเบิก</p>
              {parts === null && !partError && <p className="text-sm text-fg-muted">กำลังโหลดรายการอะไหล่…</p>}
              {partError && <FieldError message={partError} />}
              {parts?.length === 0 && <p className="text-sm text-fg-muted">รายการนี้ไม่มี BOM จึงเบิกอะไหล่ไม่ได้ เลือกเสียทิ้งหรือรอซ่อมแทน</p>}
              {parts?.map((part) => {
                const selection = selectedParts[part.materialId];
                const quantity = selection?.edited ? selection.quantity : defaultPartQuantity(part.qtyPerPiece, replacementCount);
                return <div key={part.materialId} className="flex items-center gap-2"><Checkbox id={`part-${part.materialId}`} checked={!!selection?.checked} onCheckedChange={(checked) => setSelectedParts((old) => ({ ...old, [part.materialId]: { checked: checked === true, quantity, edited: !!selection?.edited } }))} /><Label htmlFor={`part-${part.materialId}`} className="flex-1">{part.code} · {part.name}</Label><Input aria-label={`จำนวน ${part.name}`} inputMode="decimal" className="w-24" disabled={!selection?.checked} value={quantity} onChange={(e) => setSelectedParts((old) => ({ ...old, [part.materialId]: { checked: true, quantity: e.target.value, edited: true } }))} /><span className="text-sm">{part.unitName}</span></div>;
              })}
              {attempted && !selected.length && <FieldError message="กรุณาเลือกอะไหล่ที่ต้องเบิก" />}
              {attempted && selected.some((part) => !/^\d+(?:\.\d{1,4})?$/.test(part.quantity) || Number(part.quantity) <= 0) && <FieldError message="จำนวนอะไหล่ต้องมากกว่า 0 และมีทศนิยมไม่เกิน 4 ตำแหน่ง" />}
            </div>}
            {shortfalls.length > 0 && <div role="alert" className="rounded-md border border-danger p-3 text-sm text-danger">สต็อกไม่เพียงพอ{shortfalls.map((row) => <p key={row.materialId}>{row.materialCode} ต้องการ {row.required} มี {row.available} ขาด {row.shortage}</p>)}</div>}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pd-remark">หมายเหตุ (ไม่บังคับ)</Label>
              <Input id="pd-remark" value={remark} maxLength={500} onChange={(e) => setRemark(e.target.value)} />
            </div>
            <p id="pd-hint" role={over ? "alert" : undefined} className={over ? "text-xs text-danger" : "text-xs text-fg-secondary"}>
              {over
                ? `รวม ${total} ชิ้น เกินงานที่รอ (${step.waitingQty} ชิ้น)`
                : total
                  ? `ใช้งานที่รอ ${total} ชิ้น · เหลือรอ ${step.waitingQty - total} ชิ้น${isFirst ? " · ได้ Lot ต้นทาง (Origin)" : ""}`
                  : "ใส่จำนวนดี และ/หรือ ของเสีย อย่างน้อย 1 ชิ้น"}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={!valid || saving || (hasReplacement && (parts === null || parts.length === 0))}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {byBoxes && !partial && scanned.length > 0
                ? `ยืนยันปิดงาน ${Number(scanned.length).toLocaleString("th-TH", { maximumFractionDigits: 0 })} กล่อง`
                : "ยืนยันบันทึก"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
