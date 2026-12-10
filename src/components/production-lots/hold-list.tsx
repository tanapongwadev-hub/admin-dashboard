"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { listHoldsAction, releaseRepairHoldAction } from "@/app/(dashboard)/production/products/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="px-6"><Label htmlFor="release-remark">หมายเหตุ (ไม่บังคับ)</Label><Input id="release-remark" maxLength={500} value={remark} onChange={(e) => setRemark(e.target.value)} /></div>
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
  return <section className="mt-4 rounded-md border border-border p-3"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">งานพัก</h3><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />แสดงที่ปิดแล้ว</label></div>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <div className="overflow-x-auto"><table className="mt-2 w-full text-left text-sm"><thead><tr><th>รหัส</th><th>ขั้นตอน</th><th>ประเภท</th><th>จำนวน</th><th>สาเหตุ</th><th>ผู้ซ่อม / กำหนดเสร็จ</th><th>ใบจัดงาน</th><th>สถานะ</th><th><span className="sr-only">การทำงาน</span></th></tr></thead><tbody>
      {visible.map((hold) => <tr key={hold.id} className="border-t border-border"><td>{hold.code}</td><td>{hold.stepCode} {hold.stepName}</td><td>{hold.holdType === "REPAIR" ? "รอซ่อม" : "รออะไหล่"}</td><td>{hold.qty}</td><td>{hold.reasonName}</td><td className={hold.overdue ? "text-danger-fg" : ""}>{hold.repairerName ?? "—"} {hold.dueDate ?? ""} {hold.overdue && "เลยกำหนด"}</td><td>{hold.jobOrder ? <Link className="text-primary hover:underline" href={`/job-orders/${hold.jobOrder.id}`}>{hold.jobOrder.code} · {jobOrderStatusLabel(hold.jobOrder.status)}</Link> : "—"}</td><td><Badge variant={hold.status === "OPEN" ? "warning" : "neutral"}>{hold.status === "OPEN" ? "เปิด" : hold.status === "RELEASED" ? "ปล่อยแล้ว" : "ยกเลิก"}</Badge></td><td>{canRelease && hold.status === "OPEN" && hold.holdType === "REPAIR" && <Button type="button" size="sm" variant="outline" onClick={() => setSelected(hold)}>ซ่อมเสร็จ</Button>}</td></tr>)}
    </tbody></table>{visible.length === 0 && <p className="py-3 text-sm text-fg-muted">ไม่มีงานพักที่ตรงกับตัวกรอง</p>}</div>
    {selected && <ReleaseDialog key={selected.id} hold={selected} lineId={lineId} onClose={() => setSelected(null)} onDone={onBoard} />}
  </section>;
}
