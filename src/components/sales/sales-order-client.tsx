"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Eye,
  PackageCheck,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  cancelSalesOrderAction,
  confirmSalesOrderAction,
  deleteSalesOrderAction,
  getSalesOrderAction,
} from "@/app/(dashboard)/sales/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DataTableEmpty,
  DataTableProgressBar,
  DataTableShell,
} from "@/components/ui/data-table";
import { RowActionsMenu, type RowAction } from "@/components/ui/row-actions-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  PageMeta,
  SalesLookups,
  SalesOrderDetail,
  SalesOrderListRow,
  SalesShortfall,
} from "@/lib/api/sales";
import { formatThaiDate, SALES_ORDER_STATUS_LABELS } from "@/lib/filters/sales-filters";
import { SalesJobOrderStatusBadge, SalesOrderStatusBadge } from "./sales-badges";
import { SalesFilterBar, SalesPagination } from "./sales-filter-bar";
import {
  SalesOrderCancelDialog,
  SalesOrderDetailsDialog,
  SalesShortfallDialog,
} from "./sales-order-dialogs";
import { SalesOrderFormDialog } from "./sales-order-form-dialog";
import { SalesOrderImportButton } from "./sales-order-import-dialog";

export interface SalesOrderPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
  confirm: boolean;
  cancel: boolean;
}

/**
 * Pure row-action builder (exported for tests). Mirrors the backend state
 * machine: edit/confirm/delete only on DRAFT; cancel until SHIPPED/CANCELLED.
 */
export function getSalesOrderRowActions(
  order: Pick<SalesOrderListRow, "status" | "jobOrder">,
  permissions: SalesOrderPermissions,
  handlers: {
    onView: () => void;
    onEdit: () => void;
    onConfirm: () => void;
    onCancel: () => void;
    onDelete: () => void;
    onOpenJobOrder: () => void;
  },
): RowAction[] {
  const actions: RowAction[] = [
    { label: "ดูรายละเอียด", icon: Eye, onSelect: handlers.onView },
  ];
  if (order.jobOrder) {
    actions.push({ label: "เปิดใบจัดงานขาย", icon: PackageCheck, onSelect: handlers.onOpenJobOrder });
  }
  if (order.status === "DRAFT") {
    if (permissions.update) actions.push({ label: "แก้ไข", icon: Pencil, onSelect: handlers.onEdit });
    if (permissions.confirm) {
      actions.push({ label: "ยืนยันออเดอร์ / จองสินค้า", icon: CheckCircle2, onSelect: handlers.onConfirm });
    }
  }
  if (permissions.cancel && order.status !== "SHIPPED" && order.status !== "CANCELLED") {
    actions.push({ label: "ยกเลิกออเดอร์", icon: Ban, onSelect: handlers.onCancel, variant: "danger" });
  }
  if (permissions.delete && order.status === "DRAFT") {
    actions.push({ label: "ลบร่าง", icon: Trash2, onSelect: handlers.onDelete, variant: "danger" });
  }
  return actions;
}

export function SalesOrderClient({
  orders,
  meta,
  lookups,
  permissions,
}: {
  orders: SalesOrderListRow[];
  meta: PageMeta;
  lookups: SalesLookups;
  permissions: SalesOrderPermissions;
}) {
  const router = useRouter();
  // undefined = closed, null = create, value = edit (remounted per session).
  const [formTarget, setFormTarget] = React.useState<SalesOrderDetail | null | undefined>();
  const [formSession, setFormSession] = React.useState(0);
  const [details, setDetails] = React.useState<SalesOrderDetail | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<SalesOrderDetail | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<SalesOrderListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<SalesOrderListRow | null>(null);
  const [shortfalls, setShortfalls] = React.useState<SalesShortfall[] | null>(null);

  async function load(id: string) {
    const result = await getSalesOrderAction(id);
    if (result.status === "error") {
      toast.error(result.message);
      return null;
    }
    return result.order;
  }

  function openForm(order: SalesOrderDetail | null) {
    setFormSession((n) => n + 1);
    setFormTarget(order);
  }

  async function handleConfirm(order: SalesOrderListRow) {
    const result = await confirmSalesOrderAction(order.id, order.version);
    setConfirmTarget(null);
    if (result.status === "error") {
      if (result.shortfalls?.length) setShortfalls(result.shortfalls);
      else toast.error(result.message);
      return;
    }
    toast.success(`ยืนยันออเดอร์แล้ว — สร้างใบจัดงาน ${result.order.jobOrder?.code ?? ""}`);
    router.refresh();
  }

  async function handleDelete(order: SalesOrderListRow) {
    const result = await deleteSalesOrderAction(order.id, order.version);
    setDeleteTarget(null);
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    toast.success(`ลบร่าง ${order.code} แล้ว`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {permissions.create && (
        <div className="flex flex-wrap justify-end gap-2">
          <SalesOrderImportButton customers={lookups.customers} returnTo="orders" />
          <Button type="button" onClick={() => openForm(null)}>
            <Plus className="size-4" />
            สร้างออเดอร์ขาย
          </Button>
        </div>
      )}
      <SalesFilterBar
        idPrefix="sales-orders"
        statusLabels={SALES_ORDER_STATUS_LABELS}
        searchPlaceholder="ค้นหาเลขออเดอร์ PO ลูกค้า หรือรหัสสินค้า..."
        dateLabel="วันที่สั่ง"
        totalItems={meta.totalItems}
        customers={lookups.customers}
      />

      <DataTableShell>
        {orders.length === 0 ? (
          <DataTableEmpty
            icon={ShoppingCart}
            title="ยังไม่มีออเดอร์ขาย"
            description="สร้างออเดอร์ หรือปรับตัวกรองเพื่อดูรายการอื่น"
            borderTop={false}
          />
        ) : (
          <Table reorderable className="min-w-[880px]">
            <TableHeader>
              <TableRow>
                <TableHead>เลขที่ออเดอร์</TableHead>
                <TableHead>ลูกค้า</TableHead>
                <TableHead>วันที่สั่ง / กำหนดส่ง</TableHead>
                <TableHead>จำนวน (ส่งแล้ว / สั่ง)</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>ใบจัดงานขาย</TableHead>
                <TableHead pinned className="text-right">การจัดการ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const pct = order.totalQuantity
                  ? Math.round((order.shippedQuantity / order.totalQuantity) * 100)
                  : 0;
                return (
                  <TableRow key={order.id} className="align-top">
                    <TableCell>
                      <button
                        type="button"
                        className="font-mono font-medium text-primary hover:underline"
                        onClick={async () => setDetails(await load(order.id))}
                      >
                        {order.code}
                      </button>
                      {order.customerPo && (
                        <span className="block text-xs text-fg-muted">PO {order.customerPo}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="block font-medium text-fg">{order.customer.nameTh}</span>
                      <span className="text-xs text-fg-muted">
                        {order.customer.code} · {order.lineCount} รายการ
                      </span>
                    </TableCell>
                    <TableCell className="text-fg-secondary">
                      {formatThaiDate(order.orderDate)}
                      <span className="block text-xs text-fg-muted">
                        ส่ง {formatThaiDate(order.dueDate)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <DataTableProgressBar
                        tone={pct >= 100 ? "success" : pct > 0 ? "info" : "neutral"}
                        percent={pct}
                        label={`${Number(order.shippedQuantity).toLocaleString("th-TH", { maximumFractionDigits: 0 })} / ${Number(order.totalQuantity).toLocaleString("th-TH", { maximumFractionDigits: 0 })}`}
                        className="min-w-36"
                      />
                    </TableCell>
                    <TableCell>
                      <SalesOrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell>
                      {order.jobOrder ? (
                        <div className="flex flex-col items-start gap-1">
                          <Link
                            href={`/sales/job-orders/${order.jobOrder.id}`}
                            className="inline-flex min-h-6 items-center font-mono text-xs font-medium text-primary hover:underline pointer-coarse:min-h-11"
                          >
                            {order.jobOrder.code}
                          </Link>
                          <SalesJobOrderStatusBadge status={order.jobOrder.status} />
                        </div>
                      ) : (
                        <span className="text-fg-muted">—</span>
                      )}
                    </TableCell>
                    <TableCell pinned className="text-right">
                      <RowActionsMenu
                        itemLabel={order.code}
                        actions={getSalesOrderRowActions(order, permissions, {
                          onView: async () => setDetails(await load(order.id)),
                          onEdit: async () => {
                            const detail = await load(order.id);
                            if (detail) openForm(detail);
                          },
                          onConfirm: () => setConfirmTarget(order),
                          onCancel: async () => setCancelTarget(await load(order.id)),
                          onDelete: () => setDeleteTarget(order),
                          onOpenJobOrder: () =>
                            order.jobOrder && router.push(`/sales/job-orders/${order.jobOrder.id}`),
                        })}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        <SalesPagination meta={meta} embedded />
      </DataTableShell>

      {formTarget !== undefined && (
        <SalesOrderFormDialog
          key={formSession}
          open
          onOpenChange={(open) => !open && setFormTarget(undefined)}
          order={formTarget}
          lookups={lookups}
          onSaved={() => router.refresh()}
        />
      )}
      <SalesOrderDetailsDialog order={details} onOpenChange={(open) => !open && setDetails(null)} />
      <SalesOrderCancelDialog
        key={cancelTarget?.id ?? "none"}
        order={cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        onConfirm={async (reason) => {
          if (!cancelTarget) return;
          const result = await cancelSalesOrderAction(cancelTarget.id, {
            version: cancelTarget.version,
            reason,
          });
          if (result.status === "error") {
            toast.error(result.message);
            return;
          }
          toast.success(`ยกเลิกออเดอร์ ${cancelTarget.code} แล้ว`);
          setCancelTarget(null);
          router.refresh();
        }}
      />
      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        variant="default"
        title={`ยืนยันออเดอร์ ${confirmTarget?.code ?? ""}?`}
        description="ระบบจะสร้างใบจัดงานขายและจองกล่อง FG ตามลำดับ FIFO หลังยืนยันจะแก้ไขรายการไม่ได้"
        confirmLabel="ยืนยันออเดอร์"
        onConfirm={() => confirmTarget && handleConfirm(confirmTarget)}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`ลบร่าง ${deleteTarget?.code ?? ""}?`}
        description="ร่างออเดอร์จะถูกลบถาวร"
        confirmLabel="ลบร่าง"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
      <SalesShortfallDialog shortfalls={shortfalls} onOpenChange={(open) => !open && setShortfalls(null)} />
    </div>
  );
}
