"use client";

import * as React from "react";
import { Download, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, DataTableFilterDrawer, DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getOrderColumns } from "@/components/orders/columns";
import { OrderDetailsDialog } from "@/components/orders/order-details-dialog";
import { orders as initialOrders } from "@/lib/data";
import type { Order } from "@/lib/types";

const STATUS_OPTIONS = [
  { value: "Pending", label: "รอดำเนินการ" },
  { value: "Processing", label: "กำลังดำเนินการ" },
  { value: "Shipped", label: "จัดส่งแล้ว" },
  { value: "Delivered", label: "ส่งถึงแล้ว" },
  { value: "Cancelled", label: "ยกเลิกแล้ว" },
];
const PAYMENT_OPTIONS = [
  { value: "Paid", label: "ชำระแล้ว" },
  { value: "Refunded", label: "คืนเงินแล้ว" },
  { value: "Failed", label: "ล้มเหลว" },
];

export function OrdersTable() {
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [paymentFilter, setPaymentFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<Order[]>([]);

  const [viewingOrder, setViewingOrder] = React.useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<Order | null>(null);

  const columns = React.useMemo(
    () =>
      getOrderColumns({
        onView: (o) => setViewingOrder(o),
        onMarkShipped: (o) => {
          setOrders((prev) => prev.map((ord) => (ord.id === o.id ? { ...ord, status: "Shipped" } : ord)));
          toast.success(`ทำเครื่องหมาย ${o.id} ว่าจัดส่งแล้ว`);
        },
        onCancel: (o) => setCancelTarget(o),
      }),
    []
  );

  const filteredData = React.useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (paymentFilter !== "all" && o.payment !== paymentFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.email.toLowerCase().includes(q);
      }
      return true;
    });
  }, [orders, statusFilter, paymentFilter, search]);

  const chips: Array<{ key: string; label: string; remove: () => void }> = [];
  if (search) chips.push({ key: "search", label: `ค้นหา: "${search}"`, remove: () => setSearch("") });
  const statusLabel = STATUS_OPTIONS.find((o) => o.value === statusFilter)?.label;
  if (statusLabel) chips.push({ key: "status", label: `สถานะ: ${statusLabel}`, remove: () => setStatusFilter("all") });
  const paymentLabel = PAYMENT_OPTIONS.find((o) => o.value === paymentFilter)?.label;
  if (paymentLabel) chips.push({ key: "payment", label: `การชำระเงิน: ${paymentLabel}`, remove: () => setPaymentFilter("all") });

  function handleCancel(order: Order) {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: "Cancelled" } : o)));
    toast.success(`ยกเลิก ${order.id} แล้ว`, { description: "ระบบจะแจ้งเตือนลูกค้าโดยอัตโนมัติ" });
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTableToolbar
        borderTop={false}
        className="px-0 py-0"
        right={
          <>
            {selected.length > 0 && <span className="text-sm text-fg-muted">เลือกแล้ว {selected.length} รายการ</span>}
            <DataTableFilterDrawer
              title="ตัวกรองคำสั่งซื้อ"
              fields={[{ key: "payment", label: "การชำระเงิน", type: "select", options: PAYMENT_OPTIONS }]}
              values={{ payment: paymentFilter === "all" ? "" : paymentFilter }}
              onApply={(next) => setPaymentFilter(next.payment ?? "all")}
            />
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> ส่งออก
            </Button>
          </>
        }
        chips={
          chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <FilterChip key={chip.key} label={chip.label} onRemove={chip.remove} />
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => chips.forEach((chip) => chip.remove())} className="h-7 gap-1 px-2 text-xs text-fg-muted">
                <X className="size-3.5" aria-hidden="true" /> ล้างตัวกรองทั้งหมด
              </Button>
            </div>
          ) : null
        }
      >
        <SearchInput
          id="order-search"
          srLabel="ค้นหาคำสั่งซื้อ"
          placeholder="ค้นหาด้วยคำสั่งซื้อ ลูกค้า หรืออีเมล"
          value={search}
          onChange={setSearch}
          className="w-full sm:w-80"
        />
        <DataTableStatusFilter
          value={statusFilter === "all" ? "" : statusFilter}
          onChange={(value) => setStatusFilter(value || "all")}
          options={STATUS_OPTIONS}
        />
      </DataTableToolbar>

      <div className="rounded-lg border border-border bg-surface">
        <DataTable columns={columns} data={filteredData} onRowSelectionChange={setSelected} emptyMessage="ไม่พบคำสั่งซื้อที่ตรงกับตัวกรองของคุณ" />
      </div>

      <OrderDetailsDialog order={viewingOrder} onOpenChange={(v) => !v && setViewingOrder(null)} />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(v) => !v && setCancelTarget(null)}
        title="ยกเลิกคำสั่งซื้อนี้หรือไม่?"
        description={`${cancelTarget?.id ?? "คำสั่งซื้อนี้"} จะถูกทำเครื่องหมายว่ายกเลิก และระบบจะแจ้งเตือนลูกค้าโดยอัตโนมัติ`}
        confirmLabel="ยกเลิกคำสั่งซื้อ"
        onConfirm={() => cancelTarget && handleCancel(cancelTarget)}
      />
    </div>
  );
}
