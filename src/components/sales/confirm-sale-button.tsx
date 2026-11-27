"use client";

import { Loader2, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { confirmSalesOrderAction } from "@/app/(dashboard)/sales/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { SalesShortfall } from "@/lib/api/sales";
import { SalesShortfallDialog } from "./sales-order-dialogs";

/**
 * "ยืนยันขาย" for one draft sales order — the sales counterpart of
 * "สั่งผลิต". Confirming reserves FG boxes FIFO (all-or-nothing) and creates
 * the sales job order, then opens its step page.
 */
export function ConfirmSaleButton({
  orderId,
  orderCode,
  version,
}: {
  orderId: string;
  orderCode: string;
  version: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [shortfalls, setShortfalls] = useState<SalesShortfall[] | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await confirmSalesOrderAction(orderId, version);
      setOpen(false);
      if (result.status === "error") {
        if (result.shortfalls?.length) setShortfalls(result.shortfalls);
        else toast.error(result.message);
        return;
      }
      const jobOrder = result.order.jobOrder;
      toast.success(`ยืนยันขาย ${orderCode} แล้ว — ใบจัดงาน ${jobOrder?.code ?? ""}`);
      if (jobOrder) router.push(`/sales/process/${jobOrder.id}`);
      else router.refresh();
    });
  }

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)} disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <ShoppingCart className="size-4" />}
        ยืนยันขาย
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        variant="default"
        title={`ยืนยันขาย ${orderCode}?`}
        description="ระบบจะจองกล่อง FG ตามลำดับ FIFO ให้ครบทุกรายการ และสร้างใบจัดงานขาย หลังยืนยันแล้วแก้ไขออเดอร์ไม่ได้"
        confirmLabel="ยืนยันขาย"
        onConfirm={confirm}
      />
      <SalesShortfallDialog shortfalls={shortfalls} onOpenChange={(o) => !o && setShortfalls(null)} />
    </>
  );
}
