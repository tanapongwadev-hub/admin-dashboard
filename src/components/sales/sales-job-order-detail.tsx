"use client";
import { PageTitle } from "@/components/ui/page-title";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ListChecks,
  Loader2,
  PackageMinus,
  Printer,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import {
  issueSalesJobOrderAction,
  pickSalesJobOrderAction,
  printSalesJobOrderAction,
} from "@/app/(dashboard)/sales/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ScanInput, type ScanResult } from "@/components/ui/scan-input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SalesJobOrderDetail, SalesPickLine } from "@/lib/api/sales";
import { formatThaiDate, formatThaiDateTime } from "@/lib/filters/sales-filters";
import { SalesJobOrderStatusBadge, SalesOrderStatusBadge } from "./sales-badges";
import { SalesProcessTimeline } from "./sales-process-timeline";

/** Pick lines grouped by product, first-seen order (backend sorts by code). */
export function groupSalesPickLines(lines: SalesPickLine[]) {
  const groups = new Map<string, { product: SalesPickLine["product"]; lines: SalesPickLine[] }>();
  for (const line of lines) {
    const group = groups.get(line.product.id) ?? { product: line.product, lines: [] };
    group.lines.push(line);
    groups.set(line.product.id, group);
  }
  return [...groups.values()].map((g) => ({
    ...g,
    reserved: g.lines.reduce((s, l) => s + l.reservedQty, 0),
    issued: g.lines.reduce((s, l) => s + l.issuedQty, 0),
  }));
}

/** Every picked, still-open box at its full outstanding quantity. */
export function buildSalesIssueAllItems(lines: SalesPickLine[]) {
  return lines
    .filter((l) => l.pickedAt && !l.releasedAt && l.outstandingQty > 0)
    .map((l) => ({ reservationId: l.id, quantity: l.outstandingQty }));
}

function lineState(line: SalesPickLine) {
  if (line.releaseType === "CANCELLED") return { label: "ปล่อยคืน", variant: "neutral" as const };
  if (line.releaseType === "ISSUED") return { label: "ตัดสต็อกแล้ว", variant: "success" as const };
  if (line.issuedQty > 0) return { label: "ตัดบางส่วน", variant: "warning" as const };
  if (line.pickedAt) return { label: "หยิบแล้ว", variant: "info" as const };
  return { label: "รอหยิบ", variant: "neutral" as const };
}

export function SalesJobOrderDetailView({
  jobOrder: initial,
  canPick,
  canIssue,
  canPrint,
  backHref = "/sales/job-orders",
  backLabel = "ใบจัดงานขายทั้งหมด",
  showTimeline = false,
}: {
  jobOrder: SalesJobOrderDetail;
  canPick: boolean;
  canIssue: boolean;
  canPrint: boolean;
  backHref?: string;
  backLabel?: string;
  /** Step timeline, used by /sales/process. */
  showTimeline?: boolean;
}) {
  const router = useRouter();
  const [jobOrder, setJobOrderState] = React.useState(initial);
  // Latest job order, updated synchronously: queued scans run back to back
  // and each must send the version the previous pick returned.
  const jobOrderRef = React.useRef(initial);
  function setJobOrder(next: SalesJobOrderDetail) {
    jobOrderRef.current = next;
    setJobOrderState(next);
  }
  const [pending, setPending] = React.useState(false);
  const [issueOpen, setIssueOpen] = React.useState(false);
  const [printTrigger, setPrintTrigger] = React.useState(0);
  // One idempotency key per issue attempt; a retry after a network error
  // reuses it so the server never cuts twice.
  const issueRequestId = React.useRef<string | null>(null);

  const open = jobOrder.status !== "ISSUED" && jobOrder.status !== "CANCELLED";
  const activeLines = jobOrder.pickLines.filter((l) => !l.releasedAt);
  const unpicked = activeLines.filter((l) => !l.pickedAt);
  const issueItems = buildSalesIssueAllItems(jobOrder.pickLines);
  const issueQty = issueItems.reduce((s, i) => s + i.quantity, 0);
  const reservedQty = jobOrder.pickLines.reduce((s, l) => s + l.reservedQty, 0);
  const issuedQty = jobOrder.pickLines.reduce((s, l) => s + l.issuedQty, 0);
  const pickedCount = jobOrder.pickLines.filter((l) => l.pickedAt).length;

  async function pick(code: string, current = jobOrder) {
    return pickSalesJobOrderAction(current.id, { version: current.version, qrCode: code });
  }

  async function handleScan(code: string): Promise<ScanResult> {
    const current = jobOrderRef.current;
    const line = current.pickLines.find(
      (l) => !l.releasedAt && l.package.qrCode.toUpperCase() === code.toUpperCase(),
    );
    if (!line) return { ok: false, message: "กล่องนี้ไม่ได้อยู่ในใบจัดงานนี้" };
    if (line.pickedAt) return { ok: false, message: `กล่อง ${line.package.boxNo} หยิบไปแล้ว` };
    const result = await pick(line.package.qrCode, current);
    if (result.status === "error") return { ok: false, message: result.message };
    setJobOrder(result.jobOrder);
    return { ok: true, message: `หยิบแล้ว: ${line.product.code} · กล่อง ${line.package.boxNo}` };
  }

  // No bulk endpoint: loop the single pick sequentially, threading the
  // version returned by each call into the next (a stale version 409s).
  async function handlePickAll() {
    setPending(true);
    let current = jobOrderRef.current;
    let count = 0;
    for (const line of unpicked) {
      const result = await pick(line.package.qrCode, current);
      if (result.status === "error") {
        toast.error(`${line.package.qrCode}: ${result.message}`);
        break;
      }
      current = result.jobOrder;
      count += 1;
    }
    setPending(false);
    setJobOrder(current);
    if (count) toast.success(`หยิบแล้ว ${count} กล่อง`);
  }

  async function handleIssueAll() {
    if (!issueItems.length) return;
    issueRequestId.current ??= crypto.randomUUID();
    setPending(true);
    const result = await issueSalesJobOrderAction(jobOrder.id, {
      version: jobOrder.version,
      requestId: issueRequestId.current,
      items: issueItems,
    });
    setPending(false);
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    issueRequestId.current = null;
    setJobOrder(result.jobOrder);
    toast.success(`ตัดสต็อกขายแล้ว ${Number(issueQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น`, {
      description: result.jobOrder.shipments[0]?.issueNo,
    });
    router.refresh();
  }

  async function handlePrint() {
    const result = await printSalesJobOrderAction(jobOrder.id);
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    setJobOrder(result.jobOrder);
    setPrintTrigger((n) => n + 1);
  }

  const groups = groupSalesPickLines(jobOrder.pickLines);
  const order = jobOrder.salesOrder;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={backHref}
        className="inline-flex min-h-6 w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg pointer-coarse:min-h-11"
      >
        <ArrowLeft className="size-4" />
        {backLabel}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <PageTitle className="font-mono">{jobOrder.code}</PageTitle>
            <SalesJobOrderStatusBadge status={jobOrder.status} />
          </div>
          <p className="mt-1 text-sm text-fg-secondary">
            {jobOrder.customer.code} · {jobOrder.customer.nameTh}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
            ออเดอร์ <span className="font-mono text-fg">{order.code}</span>
            <SalesOrderStatusBadge status={order.status} />· กำหนดส่ง {formatThaiDate(order.dueDate)}
            {order.customerPo && <>· PO {order.customerPo}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canPrint && (
            <Button type="button" variant="outline" onClick={handlePrint} disabled={pending}>
              <Printer className="size-4" />
              พิมพ์ใบจัดงาน{jobOrder.printCount ? ` (${jobOrder.printCount})` : ""}
            </Button>
          )}
          {canIssue && open && (
            <Button
              type="button"
              onClick={() => setIssueOpen(true)}
              disabled={pending || unpicked.length > 0 || issueItems.length === 0}
              title={unpicked.length ? "ต้องหยิบสินค้าให้ครบก่อน" : undefined}
            >
              <PackageMinus className="size-4" />
              ตัดสต็อกขาย
            </Button>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["กล่องที่จอง", `${jobOrder.pickLines.length} กล่อง`],
          ["หยิบแล้ว", `${pickedCount} / ${jobOrder.pickLines.length} กล่อง`],
          ["ตัดสต็อกแล้ว", `${Number(issuedQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น`],
          ["คงค้าง", `${Number(reservedQty - issuedQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-surface px-4 py-3">
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-fg">{value}</dd>
          </div>
        ))}
      </dl>

      {showTimeline && <SalesProcessTimeline jobOrder={jobOrder} />}

      {open && canPick && unpicked.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-primary/25 bg-primary-soft/40 p-4 sm:flex-row sm:items-start">
          <ScanInput
            id="sales-scan"
            label="สแกน QR กล่อง FG เพื่อหยิบสินค้า"
            submitLabel="หยิบ"
            className="min-w-0 flex-1"
            disabled={pending}
            onScan={handleScan}
          />
          <Button
            type="button"
            variant="outline"
            className="sm:mt-7"
            onClick={handlePickAll}
            disabled={pending}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <ListChecks className="size-4" />}
            หยิบทั้งหมด ({unpicked.length})
          </Button>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-fg">กล่องที่จองไว้ (FIFO)</h2>
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table reorderable className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>QR กล่อง</TableHead>
                <TableHead>Lot ผลิต</TableHead>
                <TableHead className="text-right">ในกล่อง</TableHead>
                <TableHead className="text-right">จอง</TableHead>
                <TableHead className="text-right">ตัดแล้ว</TableHead>
                <TableHead>สถานะ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((group) => (
                <React.Fragment key={group.product.id}>
                  <TableRow className="bg-surface-2/60 hover:bg-surface-2/60">
                    <TableCell colSpan={6} className="py-2">
                      <span className="font-mono text-xs text-fg-muted">{group.product.code}</span>{" "}
                      <span className="font-medium text-fg">{group.product.name}</span>
                      <span className="ml-2 text-xs text-fg-secondary">
                        ตัดแล้ว {Number(group.issued).toLocaleString("th-TH", { maximumFractionDigits: 0 })} / จอง{" "}
                        {Number(group.reserved).toLocaleString("th-TH", { maximumFractionDigits: 0 })} {group.product.unitName ?? ""}
                      </span>
                    </TableCell>
                  </TableRow>
                  {group.lines.map((line) => {
                    const state = lineState(line);
                    return (
                      <TableRow key={line.id}>
                        <TableCell className="py-2">
                          <span className="font-mono text-xs text-fg">{line.package.qrCode}</span>
                          <span className="block text-xs text-fg-muted">กล่อง {line.package.boxNo}</span>
                        </TableCell>
                        <TableCell className="py-2 text-xs text-fg-secondary">
                          {line.package.lotNo}
                          <span className="block text-fg-muted">
                            ผลิต {formatThaiDate(line.package.productionDate)}
                          </span>
                        </TableCell>
                        <TableCell className="py-2 text-right tabular-nums">{line.package.currentQty}</TableCell>
                        <TableCell className="py-2 text-right font-semibold tabular-nums">{line.reservedQty}</TableCell>
                        <TableCell className="py-2 text-right tabular-nums">{line.issuedQty}</TableCell>
                        <TableCell className="py-2">
                          <Badge variant={state.variant}>{state.label}</Badge>
                          {line.pickedAt && (
                            <span className="mt-0.5 block text-xs text-fg-muted">
                              {line.pickedByName || "—"} · {formatThaiDateTime(line.pickedAt)}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-fg">
          <Truck className="size-4 text-primary" />
          ประวัติการตัดสต็อกขาย
        </h2>
        {jobOrder.shipments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-fg-muted">
            ยังไม่มีการตัดสต็อก
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {jobOrder.shipments.map((s) => (
              <li key={s.issueNo} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>
                  <span className="font-mono font-medium text-fg">{s.issueNo}</span>
                  <span className="ml-2 text-fg-muted">
                    {formatThaiDateTime(s.issuedAt)} · {s.issuedByName || "—"}
                  </span>
                </span>
                <span className="tabular-nums font-semibold text-fg">
                  {Number(s.qty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น · {s.boxCount} กล่อง
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={issueOpen}
        onOpenChange={setIssueOpen}
        variant="default"
        title="ยืนยันตัดสต็อกขาย?"
        description={`ตัดสต็อก ${issueItems.length} กล่อง รวม ${Number(issueQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น ส่งให้ ${jobOrder.customer.nameTh} — สร้างเลขที่ใบส่งของ (DO) และลดยอดสต็อกสินค้าสำเร็จรูปทันที`}
        confirmLabel="ตัดสต็อก"
        onConfirm={handleIssueAll}
      />
      <SalesJobOrderPrintSheet jobOrder={jobOrder} trigger={printTrigger} />
    </div>
  );
}

// Same "print the current document" pattern as the material job order sheet.
function SalesJobOrderPrintSheet({
  jobOrder,
  trigger,
}: {
  jobOrder: SalesJobOrderDetail;
  trigger: number;
}) {
  React.useEffect(() => {
    if (trigger === 0) return;
    const raf = requestAnimationFrame(() => window.print());
    return () => cancelAnimationFrame(raf);
  }, [trigger]);
  if (trigger === 0) return null;
  const groups = groupSalesPickLines(jobOrder.pickLines.filter((l) => !l.releasedAt));
  return createPortal(
    <div data-qr-print-sheet className="hidden p-4 text-black print:block">
      <PageTitle>ใบจัดงานขาย {jobOrder.code}</PageTitle>
      <p className="text-sm">
        ออเดอร์ {jobOrder.salesOrder.code} · ลูกค้า {jobOrder.customer.code} {jobOrder.customer.nameTh}
      </p>
      <p className="text-sm">
        กำหนดส่ง {formatThaiDate(jobOrder.salesOrder.dueDate)}
        {jobOrder.salesOrder.customerPo ? ` · PO ${jobOrder.salesOrder.customerPo}` : ""}
      </p>
      {groups.map((group) => (
        <div key={group.product.id} className="mt-3">
          <p className="text-sm font-semibold">
            {group.product.code} · {group.product.name} — {group.reserved - group.issued}{" "}
            {group.product.unitName ?? ""}
          </p>
          <table className="mt-1 w-full border-collapse text-xs">
            <thead>
              <tr>
                {["☐", "QR กล่อง", "Lot", "กล่อง", "จำนวน"].map((h) => (
                  <th key={h} className="border border-black px-2 py-1 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.lines.map((line) => (
                <tr key={line.id}>
                  <td className="border border-black px-2 py-1">☐</td>
                  <td className="border border-black px-2 py-1 font-mono">{line.package.qrCode}</td>
                  <td className="border border-black px-2 py-1">{line.package.lotNo}</td>
                  <td className="border border-black px-2 py-1">{line.package.boxNo}</td>
                  <td className="border border-black px-2 py-1">{line.reservedQty - line.issuedQty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <div className="mt-8 grid grid-cols-3 gap-6 text-xs">
        {["ผู้จัดเตรียม", "ผู้หยิบสินค้า", "ผู้ตรวจปล่อย / ผู้รับ"].map((label) => (
          <p key={label} className="border-t border-black pt-1 text-center">{label}</p>
        ))}
      </div>
    </div>,
    document.body,
  );
}
