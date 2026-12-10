"use client";
import { PageTitle } from "@/components/ui/page-title";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ClipboardCheck, ListChecks, PackageMinus, Printer } from "lucide-react";
import { toast } from "sonner";
import {
  issueMaterialJobOrderAction,
  pickMaterialJobOrderAction,
  printMaterialJobOrderAction,
} from "@/app/(dashboard)/job-orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ScanInput, type ScanResult } from "@/components/ui/scan-input";
import type {
  MaterialJobOrderDetail,
  MaterialJobOrderPickLine,
} from "@/lib/api/material-job-orders";
import { groupPickLinesByMaterial } from "@/lib/group-pick-lines";
import {
  buildAllOutstandingIssueItems,
  getIssueEligiblePickLines,
} from "@/lib/material-job-order-issue";
import { formatNumber } from "@/lib/utils";
import { MaterialJobOrderIssueDialog } from "./job-order-issue-dialog";
import { MaterialJobOrderPrintSheet } from "./job-order-print-sheet";
import { STATUS } from "./job-order-table";

const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(
        new Date(value),
      )
    : "—";

function pickStatusBadge(status: string) {
  if (status === "cancelled" || status === "damaged")
    return { label: "ใช้งานไม่ได้", variant: "danger" as const };
  if (status === "partial") return { label: "เหลือบางส่วน", variant: "warning" as const };
  if (status === "issued") return { label: "จ่ายออกแล้ว", variant: "success" as const };
  return { label: "พร้อมหยิบ", variant: "info" as const };
}

export function MaterialJobOrderDetailView({
  jobOrder: initial,
  canPick,
  canIssue,
  canPrint,
  autoPrint,
}: {
  jobOrder: MaterialJobOrderDetail;
  canPick: boolean;
  canIssue: boolean;
  canPrint: boolean;
  autoPrint: boolean;
}) {
  const router = useRouter();
  const [jobOrder, setJobOrderState] = React.useState(initial);
  // Latest job order, updated synchronously: queued scans run back to back
  // and each must send the version the previous pick returned.
  const jobOrderRef = React.useRef(initial);
  function setJobOrder(next: MaterialJobOrderDetail) {
    jobOrderRef.current = next;
    setJobOrderState(next);
  }
  const [issueOpen, setIssueOpen] = React.useState(false);
  const [issueAllOpen, setIssueAllOpen] = React.useState(false);
  const [issueAllPending, setIssueAllPending] = React.useState(false);
  const [manualPickPending, setManualPickPending] = React.useState(false);
  const [pickAllOpen, setPickAllOpen] = React.useState(false);
  const [pickAllPending, setPickAllPending] = React.useState(false);
  // Progress of a bulk pick ("หยิบทั้งหมด" or the pick step of "ตัดสต็อกทั้งหมด").
  const [bulkProgress, setBulkProgress] = React.useState<{ done: number; total: number } | null>(null);
  const [printRequest, setPrintRequest] = React.useState(0);
  const printedOnceRef = React.useRef(false);

  React.useEffect(() => {
    if (!autoPrint || printedOnceRef.current) return;
    printedOnceRef.current = true;
    void handlePrint();
    // Strip ?print=1 so a later router.refresh() doesn't re-trigger it.
    router.replace(`/job-orders/${jobOrder.id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint]);

  async function handlePrint() {
    const result = await printMaterialJobOrderAction(jobOrder.id);
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    setJobOrder(result.jobOrder);
    setPrintRequest((n) => n + 1);
  }

  async function handleScanPick(code: string): Promise<ScanResult> {
    const current = jobOrderRef.current;
    const matches = current.pickLines.filter(
      (l) => l.qrCode?.toUpperCase() === code.toUpperCase() && !l.releasedAt,
    );
    if (matches.length === 0) {
      return { ok: false, message: "QR นี้ไม่ได้อยู่ในรายการที่ต้องหยิบของใบจัดงานนี้" };
    }
    const line = matches.find((l) => !l.pickedAt);
    if (!line) {
      return { ok: false, message: `กล่อง ${matches[0].packageNo} หยิบไปแล้ว` };
    }
    const result = await pickMaterialJobOrderAction(current.id, {
      version: current.version,
      reservationId: line.reservationId,
      scannedCode: line.qrCode ?? code,
    });
    if (result.status === "error") return { ok: false, message: result.message };
    setJobOrder(result.jobOrder);
    return { ok: true, message: `หยิบแล้ว: ${line.materialCode} · กล่อง ${line.packageNo}` };
  }

  async function handleManualPick(line: MaterialJobOrderPickLine) {
    if (manualPickPending) return;
    setManualPickPending(true);
    try {
      const current = jobOrderRef.current;
      const result = await pickMaterialJobOrderAction(current.id, { version: current.version, reservationId: line.reservationId });
      if (result.status === "error") toast.error(result.message);
      else { setJobOrder(result.jobOrder); toast.success(`ตรวจแล้ว: ${line.materialCode} · กล่อง ${line.packageNo}`); }
    } finally { setManualPickPending(false); }
  }

  const activeLines = jobOrder.pickLines.filter((line) => !line.releasedAt);
  const outstandingUnpicked = activeLines.filter((line) => !line.pickedAt).length;
  const pickedCount = jobOrder.pickLines.filter((line) => line.pickedAt).length;
  const issuedSignature = jobOrder.pickLines.map((line) => line.issuedQuantity).join("|");
  const eligibleIssueLines = getIssueEligiblePickLines(jobOrder.pickLines);
  // Box counts, not quantities: materials use different units, so summing
  // their quantities would mean nothing.
  const releasedCount = jobOrder.pickLines.length - activeLines.length;
  // "ตัดสต็อกทั้งหมด" first checks the unchecked boxes, but only when the
  // user may pick; otherwise it cuts just the boxes already checked.
  const unpickedToCheck = canPick ? outstandingUnpicked : 0;
  const issueAllBoxes = eligibleIssueLines.length + unpickedToCheck;
  const bulkBusy = pickAllPending || issueAllPending || manualPickPending;
  const issueAllDescription =
    unpickedToCheck > 0
      ? `ระบบจะบันทึกว่าตรวจกล่องที่ยังไม่ได้สแกน ${unpickedToCheck} กล่องด้วยมือ แล้วตัดสต็อกยอดคงค้างทั้งหมด ${issueAllBoxes} กล่อง ตัดแล้วย้อนกลับจากหน้าใบจ่ายออกไม่ได้`
      : `ระบบจะตัดสต็อกยอดคงค้างของกล่องที่ตรวจแล้วทั้งหมด ${eligibleIssueLines.length} กล่อง ตัดแล้วย้อนกลับจากหน้าใบจ่ายออกไม่ได้`;

  /**
   * Marks boxes as checked one at a time (there is no bulk pick endpoint).
   * Sequential on purpose: each pick bumps the job order version and the next
   * call must send the new one. Stops at the first failure; boxes checked
   * before it stay checked.
   */
  async function pickSequentially(lines: MaterialJobOrderPickLine[]) {
    setBulkProgress({ done: 0, total: lines.length });
    for (const [index, line] of lines.entries()) {
      const current = jobOrderRef.current;
      const result = await pickMaterialJobOrderAction(current.id, { version: current.version, reservationId: line.reservationId });
      if (result.status === "error") {
        return { ok: false as const, done: index, failed: `${line.materialCode} · กล่อง ${line.packageNo}: ${result.message}` };
      }
      setJobOrder(result.jobOrder);
      setBulkProgress({ done: index + 1, total: lines.length });
    }
    return { ok: true as const, done: lines.length };
  }

  function uncheckedLines() {
    return jobOrderRef.current.pickLines.filter((line) => !line.releasedAt && !line.pickedAt);
  }

  async function handlePickAll() {
    const lines = uncheckedLines();
    if (lines.length === 0 || bulkBusy) return;
    setPickAllPending(true);
    try {
      const result = await pickSequentially(lines);
      if (!result.ok) {
        toast.error(`หยิบได้ ${result.done} จาก ${lines.length} กล่อง แล้วหยุด`, { description: result.failed });
      } else {
        toast.success(`หยิบครบ ${result.done} กล่องแล้ว`, { description: jobOrderRef.current.code });
      }
    } finally {
      setPickAllPending(false);
      setBulkProgress(null);
      router.refresh();
    }
  }

  async function handleIssueAll() {
    if (bulkBusy) return;
    setIssueAllPending(true);
    try {
      const toCheck = canPick ? uncheckedLines() : [];
      if (toCheck.length > 0) {
        const picked = await pickSequentially(toCheck);
        if (!picked.ok) {
          toast.error("ตรวจกล่องไม่ครบ จึงยังไม่ได้ตัดสต็อก", { description: picked.failed });
          return;
        }
      }
      const current = jobOrderRef.current;
      const items = buildAllOutstandingIssueItems(current.pickLines);
      if (items.length === 0) return;
      const result = await issueMaterialJobOrderAction(current.id, { version: current.version, items });
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      setJobOrder(result.jobOrder);
      toast.success(`ตัดสต็อกทั้งหมดแล้ว ${items.length} กล่อง`, { description: current.code });
    } finally {
      setIssueAllPending(false);
      setBulkProgress(null);
      router.refresh();
    }
  }

  const canOpenIssue =
    canIssue &&
    (jobOrder.status === "WAITING_PICKING" ||
      jobOrder.status === "READY_TO_ISSUE" ||
      jobOrder.status === "PARTIALLY_ISSUED");
  const canPickNow = canPick && jobOrder.status !== "CANCELLED" && jobOrder.status !== "ISSUED";
  const materialGroups = groupPickLinesByMaterial(jobOrder.pickLines);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <PageTitle className="font-mono">
              {jobOrder.code}
            </PageTitle>
            <Badge variant={STATUS[jobOrder.status].variant} dot>
              {STATUS[jobOrder.status].label}
            </Badge>
          </div>
          {jobOrder.productionPlan ? <p className="mt-1 text-sm text-fg-muted">
            แผนการผลิต{" "}
            <Link
              href={`${jobOrder.productionPlan.lines.some((line) => !!line.materialId) ? "/production/internal-materials/plans" : "/production/products/plans"}?search=${encodeURIComponent(jobOrder.productionPlan.code)}`}
              className="font-mono text-primary hover:underline"
            >
              {jobOrder.productionPlan.code}
            </Link>{" "}
            · อนุมัติเมื่อ {date(jobOrder.productionPlan.approvedAt)}
          </p> : <p className="mt-1 text-sm text-fg-muted">ใบเบิกอะไหล่ทดแทน · ใบสั่งผลิต {jobOrder.replacement?.productionOrderCode ?? "—"}</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {canPrint && jobOrder.status !== "CANCELLED" && (
            <Button type="button" variant="outline" onClick={() => void handlePrint()}>
              <Printer className="size-4" />
              พิมพ์ใบจัดงาน
              {jobOrder.printCount > 0 && (
                <span className="text-xs text-fg-muted">
                  (พิมพ์แล้ว {jobOrder.printCount} ครั้ง)
                </span>
              )}
            </Button>
          )}
          {canPickNow && outstandingUnpicked > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => setPickAllOpen(true)}
            >
              <ListChecks className="size-4" />
              {pickAllPending && bulkProgress
                ? `กำลังหยิบ ${bulkProgress.done}/${bulkProgress.total}`
                : `หยิบทั้งหมด (${outstandingUnpicked} กล่อง)`}
            </Button>
          )}
          {canOpenIssue && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={bulkBusy || eligibleIssueLines.length === 0}
                onClick={() => setIssueOpen(true)}
              >
                <ClipboardCheck className="size-4" />
                จ่ายออกบางส่วน
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={bulkBusy || issueAllBoxes === 0}
                onClick={() => setIssueAllOpen(true)}
              >
                <PackageMinus className="size-4" />
                {issueAllPending
                  ? bulkProgress
                    ? `กำลังตรวจ ${bulkProgress.done}/${bulkProgress.total}`
                    : "กำลังตัดสต็อก..."
                  : "ตัดสต็อกทั้งหมด"}
              </Button>
            </>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["หยิบแล้ว", `${pickedCount} / ${jobOrder.pickLines.length} กล่อง`],
          ["ยังไม่หยิบ", `${outstandingUnpicked} กล่อง`],
          ["จ่ายออกครบแล้ว", `${releasedCount} กล่อง`],
          ["วัสดุ", `${jobOrder.materials.length} รายการ`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-surface px-4 py-3">
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-fg">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-fg">
          รายการที่ผลิต
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(jobOrder.productionPlan?.lines ?? []).map((line) => (
            <div key={line.id} className="rounded-lg border border-border p-3">
              <p className="font-medium text-fg">
                {line.productCode} · {line.productName}
              </p>
              <p className="mt-1 text-sm text-fg-muted">
                ผลิต {formatNumber(line.quantity)} · ต้องการใช้ {date(line.needByDate)}
              </p>
              {line.bomVersion && (
                <p className="text-xs text-fg-muted">BOM {line.bomVersion}</p>
              )}
            </div>
          ))}
          {jobOrder.replacement && <div className="rounded-lg border border-border p-3 text-sm">
            <p className="font-medium">{jobOrder.replacement.lineTarget.code} · {jobOrder.replacement.lineTarget.name}</p>
            <p>ผู้เบิก: {jobOrder.replacement.requestedBy ?? "—"}</p>
            {jobOrder.replacement.holds.map((hold) => <p key={hold.code}>{hold.code} · {hold.stepName} · {hold.qty} ชิ้น · {hold.reasonName} · Lot {hold.lotNos.join(", ") || "—"}</p>)}
            {jobOrder.replacement.issueReportNo && <Link className="text-primary hover:underline" href={`/reports/issues?search=${encodeURIComponent(jobOrder.replacement.issueReportNo)}`}>รายการแจ้งปัญหา {jobOrder.replacement.issueReportNo}</Link>}
          </div>}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-fg">วัสดุที่ต้องใช้</h2>
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-fg-muted">
              <tr>
                <th className="px-3 py-2">วัสดุ</th>
                <th className="px-3 py-2">กันไว้</th>
                <th className="px-3 py-2">จ่ายออกแล้ว</th>
                <th className="px-3 py-2">คงค้าง</th>
              </tr>
            </thead>
            <tbody>
              {jobOrder.materials.map((material) => (
                <tr key={material.materialCode} className="border-t border-border">
                  <td className="px-3 py-2">
                    {material.materialCode} · {material.materialName}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {formatNumber(Number(material.reserved))}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {formatNumber(Number(material.issued))}
                  </td>
                  <td className="px-3 py-2 tabular-nums font-medium">
                    {formatNumber(Number(material.outstanding))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canPick && jobOrder.status !== "CANCELLED" && jobOrder.status !== "ISSUED" && (
        <section className="rounded-lg border border-primary/25 bg-primary-soft/40 p-4">
          <ScanInput
            // Remount after each issue: a partial issue clears the box's check,
            // so the last "หยิบแล้ว" result would otherwise stay on screen.
            key={`job-order-scan-${issuedSignature}`}
            id="job-order-scan"
            label="สแกน QR กล่องเพื่อยืนยันการหยิบ"
            submitLabel="ยืนยันหยิบ"
            className="max-w-xl"
            disabled={bulkBusy || outstandingUnpicked === 0}
            onScan={handleScanPick}
          />
          {outstandingUnpicked === 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" />
              หยิบครบทุกรายการแล้ว พร้อมจ่ายออก
            </p>
          )}
        </section>
      )}

      <section className="rounded-lg border border-border bg-surface">
        <h2 className="border-b border-border px-4 py-3 text-lg font-semibold text-fg">
          รายการที่ต้องหยิบ ({jobOrder.pickLines.length} กล่อง ·{" "}
          {materialGroups.length} วัสดุ)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-fg-muted">
              <tr>
                <th className="px-3 py-2">QR</th>
                <th className="px-3 py-2">Lot ภายใน</th>
                <th className="px-3 py-2">Lot ผู้ผลิต</th>
                <th className="px-3 py-2">กล่อง</th>
                <th className="px-3 py-2">คงเหลือในกล่อง</th>
                <th className="px-3 py-2">กันไว้</th>
                <th className="px-3 py-2">จ่ายออกแล้ว</th>
                <th className="px-3 py-2">สถานะกล่อง</th>
                <th className="px-3 py-2">หยิบแล้ว</th>
              </tr>
            </thead>
            <tbody>
              {materialGroups.map((group) => (
                <React.Fragment key={group.materialCode}>
                  <tr className="border-t border-border bg-surface-2">
                    <td colSpan={9} className="px-3 py-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-fg">
                          {group.materialCode} · {group.materialName}
                        </span>
                        <span className="text-xs text-fg-muted">
                          {group.lines.length} กล่อง · กันไว้{" "}
                          {formatNumber(group.reserved)} · จ่ายออกแล้ว{" "}
                          {formatNumber(group.issued)} · คงเหลือ{" "}
                          {formatNumber(group.outstanding)}
                        </span>
                      </div>
                    </td>
                  </tr>
                  {group.lines.map((line: MaterialJobOrderPickLine) => {
                    const badge = pickStatusBadge(line.status);
                    return (
                      <tr key={line.reservationId} className="border-t border-border">
                        <td className="px-3 py-2 font-mono text-xs">
                          {line.qrCode ?? "—"}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{line.internalLotNo}</td>
                        <td className="px-3 py-2 font-mono text-xs">{line.supplierLotNo}</td>
                        <td className="px-3 py-2">{line.packageNo}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatNumber(Number(line.currentQuantity))}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatNumber(Number(line.reservedQuantity))}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatNumber(Number(line.issuedQuantity))}
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant={badge.variant} dot>
                            {badge.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">
                          {line.releasedAt ? (
                            <span className="text-fg-muted">จ่ายออกแล้ว</span>
                          ) : line.pickedAt ? (
                            <span className="flex items-center gap-1 text-success">
                              <CheckCircle2 className="size-4" />
                              หยิบแล้ว
                            </span>
                          ) : (
                            canPick && !["CANCELLED", "ISSUED"].includes(jobOrder.status) ? <Button type="button" variant="secondary" size="sm" disabled={bulkBusy} onClick={() => void handleManualPick(line)}>ยืนยันตรวจด้วยมือ</Button> : <span className="text-fg-muted">ยังไม่หยิบ</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {jobOrder.disbursements.length > 0 && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h2 className="mb-3 text-lg font-semibold text-fg">
            ใบจ่ายออกที่สร้างจากใบจัดงานนี้
          </h2>
          <ul className="space-y-1 text-sm">
            {jobOrder.disbursements.map((d) => (
              <li key={d.id} className="flex items-center gap-2">
                <Link
                  href={`/materials/disbursements?search=${encodeURIComponent(d.disbursementNo)}`}
                  className="font-mono text-primary hover:underline"
                >
                  {d.disbursementNo}
                </Link>
                <span className="text-fg-muted">
                  ยืนยันเมื่อ {date(d.confirmedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <MaterialJobOrderIssueDialog
        key={`issue-${jobOrder.id}-${jobOrder.version}`}
        open={issueOpen}
        jobOrder={jobOrder}
        onOpenChange={setIssueOpen}
        onIssued={(updated) => {
          setJobOrder(updated);
          setIssueOpen(false);
          router.refresh();
        }}
      />
      <ConfirmDialog
        open={issueAllOpen}
        onOpenChange={setIssueAllOpen}
        title="ตัดสต็อกทั้งหมดหรือไม่?"
        description={issueAllDescription}
        confirmLabel="ตัดสต็อกทั้งหมด"
        variant="danger"
        onConfirm={() => void handleIssueAll()}
      />
      <ConfirmDialog
        open={pickAllOpen}
        onOpenChange={setPickAllOpen}
        title="หยิบทั้งหมดหรือไม่?"
        description={`ระบบจะบันทึกว่าตรวจกล่องที่ยังไม่ได้สแกน ${outstandingUnpicked} กล่องด้วยมือ ใช้เมื่อหยิบของครบจริงแล้วเท่านั้น ยังไม่ตัดสต็อกจนกว่าจะกดตัดสต็อก`}
        confirmLabel="หยิบทั้งหมด"
        variant="default"
        onConfirm={() => void handlePickAll()}
      />
      <MaterialJobOrderPrintSheet jobOrder={jobOrder} trigger={printRequest} />
    </div>
  );
}
