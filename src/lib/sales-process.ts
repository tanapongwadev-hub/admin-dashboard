import type { SalesJobOrderDetail } from "@/lib/api/sales";

// Steps of one sale, derived from a sales job order (and its sales order).
// Shown as a timeline on /sales/process/[id], like the production order board.

export type SalesStepState = "done" | "current" | "waiting" | "cancelled";

export interface SalesProcessStep {
  key: "order" | "reserve" | "print" | "pick" | "issue" | "complete";
  label: string;
  state: SalesStepState;
  detail: string;
  at: string | null;
}

const n = (value: number) => Number(value).toLocaleString("th-TH", { maximumFractionDigits: 0 });

export function buildSalesProcessSteps(jobOrder: SalesJobOrderDetail): SalesProcessStep[] {
  const order = jobOrder.salesOrder;
  // Boxes released by a cancellation no longer count toward picking.
  const active = jobOrder.pickLines.filter((l) => l.releaseType !== "CANCELLED");
  const picked = active.filter((l) => l.pickedAt).length;
  const reservedQty = jobOrder.pickLines.reduce((s, l) => s + l.reservedQty, 0);
  const issuedQty = jobOrder.pickLines.reduce((s, l) => s + l.issuedQty, 0);
  const issued = jobOrder.status === "ISSUED";
  const lastPickedAt = active
    .map((l) => l.pickedAt)
    .filter((v): v is string => !!v)
    .sort()
    .at(-1) ?? null;
  const lastShipment = jobOrder.shipments
    .map((s) => s.issuedAt)
    .sort()
    .at(-1) ?? null;

  const raw: Array<Omit<SalesProcessStep, "state"> & { done: boolean }> = [
    {
      key: "order",
      label: "สั่งขาย",
      done: true,
      detail: `${order.code}${order.customerPo ? ` · PO ${order.customerPo}` : ""}`,
      at: order.createdAt,
    },
    {
      key: "reserve",
      label: "ยืนยันและจองกล่อง FG",
      done: true,
      detail: `จอง ${n(jobOrder.pickLines.length)} กล่อง · ${n(reservedQty)} ชิ้น (FIFO)`,
      at: order.confirmedAt ?? jobOrder.createdAt,
    },
    {
      key: "print",
      label: "พิมพ์ใบจัดงาน",
      done: jobOrder.printCount > 0 || issued,
      detail: jobOrder.printCount > 0 ? `พิมพ์แล้ว ${n(jobOrder.printCount)} ครั้ง` : "ยังไม่ได้พิมพ์",
      at: jobOrder.printedAt,
    },
    {
      key: "pick",
      label: "หยิบสินค้า (สแกน QR)",
      done: issued || (active.length > 0 && picked === active.length),
      detail: `หยิบแล้ว ${n(picked)} / ${n(active.length)} กล่อง`,
      at: lastPickedAt,
    },
    {
      key: "issue",
      label: "ตัดสต็อกขาย / ออกใบส่งของ",
      done: issued,
      detail:
        jobOrder.shipments.length > 0
          ? `ตัดแล้ว ${n(issuedQty)} / ${n(reservedQty)} ชิ้น · ${jobOrder.shipments.map((s) => s.issueNo).join(", ")}`
          : `ตัดแล้ว ${n(issuedQty)} / ${n(reservedQty)} ชิ้น`,
      at: lastShipment,
    },
    {
      key: "complete",
      label: "ขายครบ",
      done: issued,
      detail: issued ? "ส่งสินค้าครบตามใบจัดงาน" : "รอตัดสต็อกให้ครบ",
      at: jobOrder.completedAt,
    },
  ];

  const cancelled = jobOrder.status === "CANCELLED";
  const firstOpen = raw.findIndex((s) => !s.done);
  return raw.map(({ done, ...step }, index) => ({
    ...step,
    state: done ? "done" : cancelled ? "cancelled" : index === firstOpen ? "current" : "waiting",
  }));
}
