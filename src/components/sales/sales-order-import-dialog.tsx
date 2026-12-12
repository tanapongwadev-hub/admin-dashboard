"use client";

import { FormField } from "@/components/ui/form-field";
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { importSalesOrderAction } from "@/app/(dashboard)/sales/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SalesCustomerRef, SalesOrderImportPreview } from "@/lib/api/sales";
import { formatThaiDate } from "@/lib/filters/sales-filters";

/** Server Action body limit is 6 MB (next.config); cps-api allows 5 MB. */
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PREVIEW_ROWS = 50;

/**
 * "นำเข้า Excel": customer delivery statement → preview (dryRun) → one draft
 * order. Plain state, not RHF: a file + a two-step server round trip. The
 * dialog is mounted per open session, so state starts fresh every time.
 */
export function SalesOrderImportButton({
  customers,
  returnTo,
}: {
  customers: SalesCustomerRef[];
  /** Page to open after the draft is created, filtered to the new order. */
  returnTo: "orders" | "process";
}) {
  const [session, setSession] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setSession((n) => n + 1);
          setOpen(true);
        }}
      >
        <FileSpreadsheet className="size-4" aria-hidden />
        นำเข้า Excel
      </Button>
      {open && (
        <SalesOrderImportDialog
          key={session}
          customers={customers}
          returnTo={returnTo}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}

function SalesOrderImportDialog({
  customers,
  returnTo,
  onOpenChange,
}: {
  customers: SalesCustomerRef[];
  returnTo: "orders" | "process";
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<SalesOrderImportPreview | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<"check" | "create" | null>(null);

  function pickFile(next: File | null) {
    setPreview(null);
    setError(null);
    if (next && next.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("ไฟล์ใหญ่เกิน 5 MB");
      return;
    }
    setFile(next);
  }

  async function run(dryRun: boolean) {
    if (!file || !customerId) return;
    const body = new FormData();
    body.set("file", file);
    body.set("customerId", customerId);
    body.set("dryRun", dryRun ? "true" : "false");
    setPending(dryRun ? "check" : "create");
    setError(null);
    const result = await importSalesOrderAction(body);
    setPending(null);
    if (result.status === "error") {
      setError(result.message);
      if (dryRun) setPreview(null);
      return;
    }
    setPreview(result.preview);
    if (!dryRun && result.order) {
      toast.success(
        `สร้างออเดอร์ร่าง ${result.order.code} แล้ว (${result.preview.lineCount} รายการ)`,
      );
      onOpenChange(false);
      const code = encodeURIComponent(result.order.code);
      router.push(
        returnTo === "process"
          ? `/sales/process?tab=ready&search=${code}`
          : `/sales/orders?search=${code}`,
      );
      router.refresh();
    }
  }

  const unmatched = preview?.unmatched ?? [];
  const canCreate = !!preview && unmatched.length === 0 && !pending;

  return (
    <Dialog open onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent fullScreenOnMobile size="xl" className="flex flex-col p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5 text-primary" aria-hidden />
            นำเข้าออเดอร์จาก Excel
          </DialogTitle>
          <DialogDescription>
            ใบแจ้งยอดส่งสินค้าของลูกค้า (.xlsx) หนึ่งไฟล์ = ออเดอร์ร่างหนึ่งใบ ระบบจับคู่ PartNo
            กับรหัสสินค้า และเก็บ PO, Home, LINE, TIME ไว้ทุกรายการ
          </DialogDescription>
        </DialogHeader>

        <div className="scroll-cue-y flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="so-import-customer" label="ลูกค้า" required>
              {(control) => (
                <Select
                  value={customerId}
                  onValueChange={(v) => {
                    setCustomerId(v);
                    setPreview(null);
                  }}
                  disabled={!!pending}
                >
                  <SelectTrigger {...control}>
                    <SelectValue placeholder="เลือกลูกค้า" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} · {c.nameTh}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormField>
            <FormField label="ไฟล์ Excel" required>
              <Input
                id="so-import-file"
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                disabled={!!pending}
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                className="h-auto cursor-pointer p-0 file:mr-3 file:h-9 file:border-0 file:border-r file:border-border file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
              />
            </FormField>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-fit"
            disabled={!file || !customerId || !!pending}
            onClick={() => run(true)}
          >
            {pending === "check" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Upload className="size-4" aria-hidden />
            )}
            ตรวจไฟล์
          </Button>

          {error && <FieldError message={error} />}

          {preview && (
            <section aria-label="ผลการตรวจไฟล์" className="flex flex-col gap-4">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["วันที่สั่ง", formatThaiDate(preview.orderDate)],
                  ["รายการ", `${Number(preview.lineCount).toLocaleString("th-TH", { maximumFractionDigits: 0 })} แถว`],
                  ["จำนวนรวม", `${Number(preview.totalQuantity).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น`],
                  ["LOT", preview.lot ?? "—"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-border bg-surface px-3 py-2">
                    <dt className="text-xs text-fg-muted">{label}</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-fg">{value}</dd>
                  </div>
                ))}
              </dl>

              {unmatched.length > 0 ? (
                <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-danger-fg">
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="size-4" aria-hidden />
                    หา PartNo ไม่พบในรหัสสินค้า {Number(unmatched.length).toLocaleString("th-TH", { maximumFractionDigits: 0 })} แถว —
                    ยังสร้างออเดอร์ไม่ได้
                  </p>
                  <p className="mt-1">
                    เพิ่มสินค้าที่รหัสตรงกับ PartNo ที่หน้าทะเบียนสินค้า หรือแก้ไฟล์ แล้วตรวจอีกครั้ง
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {unmatched.slice(0, 30).map((u) => (
                      <li key={u.row} className="rounded-sm bg-surface px-1.5 py-0.5 font-mono text-xs">
                        แถว {u.row}: {u.partNo}
                      </li>
                    ))}
                    {unmatched.length > 30 && (
                      <li className="text-xs">และอีก {unmatched.length - 30} แถว</li>
                    )}
                  </ul>
                </div>
              ) : (
                <p className="rounded-md bg-success-soft px-4 py-2 text-sm text-success-fg">
                  จับคู่สินค้าได้ครบทุกแถว พร้อมสร้างออเดอร์ร่าง
                </p>
              )}

              <div className="overflow-hidden rounded-lg border border-border">
                <Table reorderable className="min-w-[720px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>แถว</TableHead>
                      <TableHead>PartNo / สินค้า</TableHead>
                      <TableHead className="text-right">จำนวน</TableHead>
                      <TableHead>PO</TableHead>
                      <TableHead>Home</TableHead>
                      <TableHead>LINE</TableHead>
                      <TableHead>TIME</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.lines.slice(0, PREVIEW_ROWS).map((line) => (
                      <TableRow key={line.row}>
                        <TableCell className="py-2 text-fg-muted tabular-nums">{line.row}</TableCell>
                        <TableCell className="py-2">
                          <span className="font-mono text-[13px] text-fg">{line.partNo}</span>
                          <span
                            className={`block text-xs ${line.product ? "text-fg-secondary" : "text-danger"}`}
                          >
                            {line.product ? line.product.name : "ไม่พบในรหัสสินค้า"}
                          </span>
                        </TableCell>
                        <TableCell className="py-2 text-right tabular-nums">
                          {Number(line.quantity).toLocaleString("th-TH", { maximumFractionDigits: 0 })}
                        </TableCell>
                        <TableCell className="py-2 font-mono text-[13px]">{line.customerPo ?? "—"}</TableCell>
                        <TableCell className="py-2">{line.deliveryPoint ?? "—"}</TableCell>
                        <TableCell className="py-2">{line.customerLine ?? "—"}</TableCell>
                        <TableCell className="py-2">{line.deliveryTime ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {preview.lines.length > PREVIEW_ROWS && (
                <p className="text-xs text-fg-muted">
                  แสดง {PREVIEW_ROWS} แถวแรกจาก {Number(preview.lines.length).toLocaleString("th-TH", { maximumFractionDigits: 0 })} แถว
                </p>
              )}
            </section>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            disabled={!!pending}
            onClick={() => onOpenChange(false)}
          >
            ยกเลิก
          </Button>
          <Button type="button" disabled={!canCreate} onClick={() => run(false)}>
            {pending === "create" && <Loader2 className="size-4 animate-spin" aria-hidden />}
            สร้างออเดอร์ร่าง
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
