"use client";

import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { amendLotRequestAction } from "@/app/(dashboard)/production/products/orders/actions";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { HistoryEntry, LineBoard } from "@/lib/api/production-lots";
import type { Shift } from "@/lib/production-day";
import { DayShiftFields } from "./day-shift-fields";
import type { RejectReasonOption } from "./produce-dialog";

/**
 * "แก้ไข" one produce/receive record before its pieces move on: the server
 * reverses the old record and records these values from the same boxes, in
 * one transaction (nothing is written if either part fails). Remounted per
 * open (key), so both idempotency keys are fresh each time.
 */
export function EditProduceDialog({
  lineId,
  entry,
  rejectReasons,
  onClose,
  onDone,
}: {
  lineId: string;
  entry: HistoryEntry;
  rejectReasons: RejectReasonOption[];
  onClose: () => void;
  onDone: (board: LineBoard) => void;
}) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [reverseRequestId] = useState(() => crypto.randomUUID());
  const [good, setGood] = useState(String(entry.goodQty));
  const [rejects, setRejects] = useState(() =>
    entry.rejects.map((r, i) => ({ key: i, reasonId: r.reasonId, qty: String(r.qty) })),
  );
  const [date, setDate] = useState(entry.productionDate);
  const [shift, setShift] = useState<Shift>(entry.shift as Shift);
  const [remark, setRemark] = useState(entry.remark ?? "");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const isReceive = entry.kind === "RECEIVE";
  const goodQty = Number(good);
  const rejectRows = rejects.map((r) => ({ reasonId: r.reasonId, qty: Number(r.qty) || 0 }));
  const rejectTotal = rejectRows.reduce((sum, r) => sum + r.qty, 0);
  const total = (Number.isFinite(goodQty) ? goodQty : 0) + rejectTotal;
  const over = total > entry.maxQty;
  const rejectsValid = rejectRows.every((r) => r.reasonId && Number.isInteger(r.qty) && r.qty > 0);
  const unchanged =
    goodQty === entry.goodQty &&
    JSON.stringify(rejectRows) === JSON.stringify(entry.rejects) &&
    date === entry.productionDate &&
    shift === entry.shift &&
    remark.trim() === (entry.remark ?? "");
  const valid =
    Number.isInteger(goodQty) && goodQty >= 0 && total >= 1 && !over && rejectsValid && !!reason.trim() && !unchanged;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    const result = await amendLotRequestAction(lineId, entry.requestId, {
      requestId,
      reverseRequestId,
      reason: reason.trim(),
      goodQty,
      rejects: rejectRows.length ? rejectRows : undefined,
      productionDate: date,
      shift,
      remark: remark.trim() || undefined,
    });
    setSaving(false);
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    const lot = result.result.produce.lot;
    toast.success(
      `แก้ไขแล้ว: ดี ${goodQty} ชิ้น${rejectTotal ? ` · เสีย ${rejectTotal} ชิ้น` : ""}${lot ? ` → ${lot.lotNo}` : ""}`,
    );
    onDone(result.board);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="size-5" aria-hidden /> แก้ไขการ{isReceive ? "รับเข้า" : "บันทึกผลิต"} · {entry.stepCode}
            </DialogTitle>
            <DialogDescription>
              ระบบยกเลิกรายการเดิมแล้วบันทึกค่าใหม่ในครั้งเดียว ประวัติเดิมยังเก็บไว้ แก้ไขได้เฉพาะเมื่อชิ้นงานชุดนี้ยังไม่ถูกส่งต่อหรือแพ็ก
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[60vh] flex-col gap-3 scroll-cue-y overflow-y-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="rounded-md border border-border bg-surface-2/50 p-3 text-xs text-fg-secondary">
              <p>
                เดิม: ดี <span className="font-semibold text-fg">{entry.goodQty}</span> ชิ้น
                {entry.rejectQty ? ` · เสีย ${entry.rejectQty} ชิ้น` : ""}
                {entry.lotNos.length > 0 && <span className="font-mono"> · {entry.lotNos.join(", ")}</span>}
              </p>
              {entry.boxes.length > 0 && (
                <p className="mt-1 break-all">
                  กล่องเดิม {entry.boxes.length} กล่อง: <span className="font-mono">{entry.boxes.join(", ")}</span>
                </p>
              )}
              <p className="mt-1">
                บันทึกได้สูงสุด {Number(entry.maxQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} ชิ้น (ดี + เสีย)
                {entry.boxes.length > 0 ? " จากกล่องเดิม" : ""}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-good">จำนวนดี (ชิ้น)</Label>
              <Input
                id="ep-good"
                type="number"
                inputMode="numeric"
                min={0}
                max={entry.maxQty}
                value={good}
                onChange={(e) => setGood(e.target.value)}
                aria-describedby="ep-hint"
                autoFocus
              />
            </div>

            <DayShiftFields idPrefix="ep" date={date} shift={shift} onDate={setDate} onShift={setShift} />

            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-fg">ของเสีย</span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!rejectReasons.length}
                  onClick={() =>
                    setRejects((rows) => [...rows, { key: Date.now(), reasonId: rejectReasons[0]?.id ?? "", qty: "" }])
                  }
                >
                  <Plus className="size-4" /> เพิ่มของเสีย
                </Button>
              </div>
              {rejects.map((row, i) => (
                <div key={row.key} className="flex items-end gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Label htmlFor={`ep-rr-${row.key}`} className="sr-only">
                      เหตุผลของเสีย {i + 1}
                    </Label>
                    <Select
                      value={row.reasonId}
                      onValueChange={(value) =>
                        setRejects((rows) => rows.map((r) => (r.key === row.key ? { ...r, reasonId: value } : r)))
                      }
                    >
                      <SelectTrigger id={`ep-rr-${row.key}`}><SelectValue placeholder="เลือกเหตุผลของเสีย" /></SelectTrigger>
                      <SelectContent>
                        {rejectReasons.map((r) => (
                          <SelectItem key={r.id} value={r.id}>{r.code} · {r.nameTh}</SelectItem>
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
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-remark">หมายเหตุ (ไม่บังคับ)</Label>
              <Input id="ep-remark" value={remark} maxLength={500} onChange={(e) => setRemark(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-reason">เหตุผลที่แก้ไข</Label>
              <Textarea
                id="ep-reason"
                value={reason}
                maxLength={500}
                rows={2}
                onChange={(e) => setReason(e.target.value)}
                placeholder="เช่น บันทึกจำนวนผิด"
              />
            </div>
            {over ? (
              <FieldError id="ep-hint" message={`รวม ${total} ชิ้น เกินที่บันทึกได้ (${entry.maxQty} ชิ้น)`} />
            ) : (
              <p id="ep-hint" className="text-xs text-fg-secondary">
                {unchanged ? "ยังไม่ได้เปลี่ยนค่าใด" : `ค่าใหม่รวม ${total} ชิ้น`}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              ปิด
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              บันทึกการแก้ไข
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
