"use client";

import { FormField } from "@/components/ui/form-field";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { listHoldsAction, releaseRepairHoldAction } from "@/app/(dashboard)/production/products/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { HoldView, LineBoard } from "@/lib/api/production-lots";
import type { MaterialJobOrderStatus } from "@/lib/api/production-plans";
import { STATUS as JOB_ORDER_STATUS } from "@/components/material-job-orders/job-order-table";

const jobOrderStatusLabel = (status: string) =>
  JOB_ORDER_STATUS[status as MaterialJobOrderStatus]?.label ?? status;

function ReleaseDialog({ hold, lineId, onClose, onDone }: { hold: HoldView; lineId: string; onClose: () => void; onDone: (board: LineBoard) => void }) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [remark, setRemark] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    const result = await releaseRepairHoldAction(lineId, hold.id, { requestId, remark: remark.trim() || undefined });
    setBusy(false);
    if (result.status === "error") { toast.error(result.message); return; }
    toast.success("ปล่อยงานซ่อมกลับไปรอผลิตแล้ว");
    onDone(result.board);
    onClose();
  }
  return <Dialog open onOpenChange={(open) => !open && !busy && onClose()}><DialogContent className="max-w-sm">
    <DialogHeader><DialogTitle>ยืนยันซ่อมเสร็จ</DialogTitle><DialogDescription>ชิ้นงาน {hold.qty} ชิ้นจะกลับไปรอผลิตที่ขั้นตอน {hold.stepCode} {hold.stepName}</DialogDescription></DialogHeader>
    <FormField label="หมายเหตุ (ไม่บังคับ)" className="px-6">
      <Input id="release-remark" maxLength={500} value={remark} onChange={(e) => setRemark(e.target.value)} />
    </FormField>
    <DialogFooter><Button type="button" variant="ghost" disabled={busy} onClick={onClose}>ยกเลิก</Button><Button type="button" disabled={busy} onClick={() => void submit()}>{busy ? "กำลังบันทึก…" : "ยืนยันซ่อมเสร็จ"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

export function HoldList({ lineId, canRelease, refreshKey, visibleStepCode, onBoard }: { lineId: string; canRelease: boolean; refreshKey: number; visibleStepCode: string | null; onBoard: (board: LineBoard) => void }) {
  const [holds, setHolds] = useState<HoldView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);
  const [selected, setSelected] = useState<HoldView | null>(null);
  useEffect(() => {
    let active = true;
    listHoldsAction(lineId).then((result) => {
      if (!active) return;
      if (result.status === "success") { setHolds(result.holds); setError(null); }
      else setError(result.message);
    });
    return () => { active = false; };
  }, [lineId, refreshKey]);
  const visible = holds.filter((hold) => (!visibleStepCode || hold.stepCode === visibleStepCode) && (showClosed || hold.status === "OPEN"));
  if (!holds.length && !error) return null;
  return <section className="mt-4 rounded-md border border-border p-3"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">งานพัก</h3><Label htmlFor={`hold-closed-${lineId}`} className="flex cursor-pointer items-center gap-2 text-sm font-normal"><Checkbox id={`hold-closed-${lineId}`} checked={showClosed} onCheckedChange={(val) => setShowClosed(val === true)} />แสดงที่ปิดแล้ว</Label></div>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <div className="mt-2 rounded-md border border-border">
      <Table reorderable>
        <TableHeader>
          <TableRow>
            <TableHead>รหัส</TableHead>
            <TableHead>ขั้นตอน</TableHead>
            <TableHead>ประเภท</TableHead>
            <TableHead>จำนวน</TableHead>
            <TableHead>สาเหตุ</TableHead>
            <TableHead>ผู้ซ่อม / กำหนดเสร็จ</TableHead>
            <TableHead>ใบจัดงาน</TableHead>
            <TableHead>สถานะ</TableHead>
            <TableHead pinned><span className="sr-only">การทำงาน</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((hold) => (
            <TableRow key={hold.id}>
              <TableCell>{hold.code}</TableCell>
              <TableCell>{hold.stepCode} {hold.stepName}</TableCell>
              <TableCell>{hold.holdType === "REPAIR" ? "รอซ่อม" : "รออะไหล่"}</TableCell>
              <TableCell className="tabular-nums">{hold.qty}</TableCell>
              <TableCell>{hold.reasonName}</TableCell>
              <TableCell className={hold.overdue ? "text-danger-fg" : ""}>{hold.repairerName ?? "—"} {hold.dueDate ?? ""} {hold.overdue && "เลยกำหนด"}</TableCell>
              <TableCell>{hold.jobOrder ? <Link className="text-primary hover:underline" href={`/job-orders/${hold.jobOrder.id}`}>{hold.jobOrder.code} · {jobOrderStatusLabel(hold.jobOrder.status)}</Link> : "—"}</TableCell>
              <TableCell><Badge variant={hold.status === "OPEN" ? "warning" : "neutral"}>{hold.status === "OPEN" ? "เปิด" : hold.status === "RELEASED" ? "ปล่อยแล้ว" : "ยกเลิก"}</Badge></TableCell>
              <TableCell pinned>{canRelease && hold.status === "OPEN" && hold.holdType === "REPAIR" && <Button type="button" size="sm" variant="outline" onClick={() => setSelected(hold)}>ซ่อมเสร็จ</Button>}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {visible.length === 0 && <p className="px-4 py-3 text-sm text-fg-muted">ไม่มีงานพักที่ตรงกับตัวกรอง</p>}
    </div>
    {selected && <ReleaseDialog key={selected.id} hold={selected} lineId={lineId} onClose={() => setSelected(null)} onDone={onBoard} />}
  </section>;
}
