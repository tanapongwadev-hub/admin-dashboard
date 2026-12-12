import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Eye, Plus, ShoppingCart } from "lucide-react";
import { ConfirmSaleButton } from "@/components/sales/confirm-sale-button";
import { SalesAccessDenied } from "@/components/sales/sales-access-denied";
import { SalesJobOrderStatusBadge } from "@/components/sales/sales-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle } from "@/components/ui/page-title";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSalesLookups, listSalesJobOrders, listSalesOrders } from "@/lib/api/sales";
import { SalesOrderImportButton } from "@/components/sales/sales-order-import-dialog";
import { formatThaiDate } from "@/lib/filters/sales-filters";
import { getCurrentSession } from "@/lib/session";
import { cn, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "การขายตามขั้นตอน" };

const LIMIT = 20;
const BASE = "/sales/process";
type Tab = "ready" | "orders";

/**
 * การขายตามขั้นตอน — same shape as การสั่งผลิตตามกระบวนการ:
 *  - tab "ready"  : draft sales orders waiting to be confirmed ("ยืนยันขาย"
 *                   reserves FG boxes FIFO and creates the sales job order)
 *  - tab "orders" : sales job orders, each opening a step timeline page.
 * Data comes from the existing /sales-orders and /sales-job-orders APIs.
 */
export default async function SalesProcessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await getCurrentSession();
  const can = (code: string) =>
    !!session && (session.user.isSuperAdmin || session.permissions.includes(code));
  const canOrders = can("SALES_ORDER_VIEW");
  const canJobs = can("SALES_JOB_ORDER_VIEW");
  if (!canOrders && !canJobs) return <SalesAccessDenied title="การขายตามขั้นตอน" />;

  const params = await searchParams;
  // Each tab needs its own view permission; fall back to the one the user has.
  const tab: Tab = !canOrders || (params.tab === "orders" && canJobs) ? "orders" : "ready";
  const page = Math.max(1, Number(params.page) || 1);
  const search = params.search?.trim() || undefined;
  const accessToken = (await cookies()).get("accessToken")!.value;
  // Customers only feed the Excel import; a lookup failure just hides it.
  const canCreate = can("SALES_ORDER_CREATE");
  const customers =
    canCreate && canOrders
      ? await getSalesLookups(accessToken)
          .then((l) => l.customers)
          .catch(() => [])
      : [];

  const href = (overrides: { tab?: Tab; page?: number }) => {
    const q = new URLSearchParams();
    q.set("tab", overrides.tab ?? tab);
    if (search && !overrides.tab) q.set("search", search);
    if (overrides.page && overrides.page > 1) q.set("page", String(overrides.page));
    return `${BASE}?${q}`;
  };

  let body: React.ReactNode;
  let meta = { totalPages: 1, totalItems: 0 };

  if (tab === "ready") {
    const list = await listSalesOrders(accessToken, { page, limit: LIMIT, search, status: "DRAFT" });
    meta = list.meta;
    body =
      list.items.length === 0 ? (
        <EmptyState
          title="ไม่มีออเดอร์ที่รอยืนยันขาย"
          hint="สร้างออเดอร์ขายเป็นร่างก่อน แล้วกลับมากด “ยืนยันขาย” ที่นี่เพื่อจองกล่อง FG และเริ่มขั้นตอนจัดส่ง"
        />
      ) : (
        <div className="scroll-cue-x overflow-x-auto rounded-lg border border-border bg-surface">
          <Table reorderable>
            <TableHeader>
              <TableRow>
                <TableHead>ออเดอร์ขาย</TableHead>
                <TableHead>ลูกค้า</TableHead>
                <TableHead className="text-right">จำนวน (ชิ้น)</TableHead>
                <TableHead>วันที่สั่ง</TableHead>
                <TableHead>กำหนดส่ง</TableHead>
                <TableHead pinned className="text-right">
                  <span className="sr-only">การจัดการ</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="whitespace-nowrap font-mono text-sm font-medium text-fg">{order.code}</p>
                    {order.customerPo && <p className="text-xs text-fg-muted">PO {order.customerPo}</p>}
                  </TableCell>
                  <TableCell className="min-w-[12rem] text-sm">
                    <span className="font-mono text-fg-secondary">{order.customer.code}</span>{" "}
                    {order.customer.nameTh}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    <span className="font-semibold text-fg">{formatNumber(order.totalQuantity)}</span>
                    <p className="text-xs text-fg-muted">{order.lineCount} รายการสินค้า</p>
                  </TableCell>
                  <TableCell className="text-sm text-fg-secondary">{formatThaiDate(order.orderDate)}</TableCell>
                  <TableCell className="text-sm text-fg-secondary">{formatThaiDate(order.dueDate)}</TableCell>
                  <TableCell pinned className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {can("SALES_ORDER_CONFIRM") && (
                        <ConfirmSaleButton orderId={order.id} orderCode={order.code} version={order.version} />
                      )}
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/sales/orders?search=${encodeURIComponent(order.code)}`}>
                          <Eye className="size-4" aria-hidden />
                          ออเดอร์
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );
  } else {
    const list = await listSalesJobOrders(accessToken, { page, limit: LIMIT, search });
    meta = list.meta;
    body =
      list.items.length === 0 ? (
        <EmptyState
          title="ยังไม่มีการขายที่ยืนยันแล้ว"
          hint="กด “ยืนยันขาย” ในแท็บ รอยืนยันขาย แล้วติดตามการหยิบสินค้าและตัดสต็อกได้ที่นี่"
        />
      ) : (
        <div className="scroll-cue-x overflow-x-auto rounded-lg border border-border bg-surface">
          <Table reorderable>
            <TableHeader>
              <TableRow>
                <TableHead>ใบจัดงานขาย</TableHead>
                <TableHead>ลูกค้า</TableHead>
                <TableHead className="text-right">ตัดสต็อก / จอง (ชิ้น)</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>กำหนดส่ง</TableHead>
                <TableHead pinned className="text-right">
                  <span className="sr-only">การจัดการ</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <p className="whitespace-nowrap font-mono text-sm font-medium text-fg">{job.code}</p>
                    <p className="text-xs text-fg-muted">ออเดอร์ {job.salesOrder.code}</p>
                  </TableCell>
                  <TableCell className="min-w-[12rem] text-sm">
                    <span className="font-mono text-fg-secondary">{job.customer.code}</span>{" "}
                    {job.customer.nameTh}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {formatNumber(job.issuedQty)}/{formatNumber(job.reservedQty)}
                    <p className="text-xs text-fg-muted">
                      หยิบแล้ว {job.pickedCount}/{job.boxCount} กล่อง
                    </p>
                  </TableCell>
                  <TableCell>
                    <SalesJobOrderStatusBadge status={job.status} />
                  </TableCell>
                  <TableCell className="text-sm text-fg-secondary">
                    {formatThaiDate(job.salesOrder.dueDate)}
                  </TableCell>
                  <TableCell pinned className="text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`${BASE}/${job.id}`} aria-label={`ดูรายละเอียด ${job.code}`}>
                        <Eye className="size-4" aria-hidden />
                        รายละเอียด
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      );
  }

  const tabClass = (active: boolean) =>
    cn(
      "-mb-px border-b-2 px-4 py-2 text-sm font-semibold",
      active ? "border-primary text-primary" : "border-transparent text-fg-secondary hover:text-fg",
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>การขายตามขั้นตอน</PageTitle>
          <p className="mt-1 text-sm text-fg-muted">
            ยืนยันออเดอร์เพื่อจองกล่อง FG แล้วติดตามแต่ละใบว่าอยู่ขั้นตอนไหน: พิมพ์ใบจัดงาน → สแกนหยิบ → ตัดสต็อกและออกใบส่งของ
          </p>
        </div>
        {canCreate && (
          <div className="flex flex-wrap gap-2">
            {customers.length > 0 && (
              <SalesOrderImportButton customers={customers} returnTo="process" />
            )}
            <Button asChild>
              <Link href="/sales/orders">
                <Plus className="size-4" aria-hidden />
                สร้างออเดอร์ขาย
              </Link>
            </Button>
          </div>
        )}
      </div>

      <nav className="flex border-b border-border" aria-label="แท็บการขาย">
        {canOrders && (
          <Link href={href({ tab: "ready" })} className={tabClass(tab === "ready")} aria-current={tab === "ready" ? "page" : undefined}>
            รอยืนยันขาย
          </Link>
        )}
        {canJobs && (
          <Link href={href({ tab: "orders" })} className={tabClass(tab === "orders")} aria-current={tab === "orders" ? "page" : undefined}>
            ยืนยันขายแล้ว
          </Link>
        )}
      </nav>

      <form className="flex gap-2" action={BASE}>
        <input type="hidden" name="tab" value={tab} />
        <Input
          name="search"
          defaultValue={search}
          placeholder={tab === "ready" ? "ค้นหาเลขออเดอร์ / ลูกค้า" : "ค้นหาเลขใบจัดงาน / ออเดอร์ / ลูกค้า"}
          aria-label="ค้นหา"
          className="w-full max-w-sm"
        />
        <Button type="submit">ค้นหา</Button>
      </form>

      {body}

      <div className="flex items-center justify-between text-sm text-fg-muted">
        <span>
          หน้า {page} จาก {Math.max(meta.totalPages, 1)} · ทั้งหมด {meta.totalItems} รายการ
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <Link className="rounded-md border border-border px-3 py-1.5" href={href({ page: page - 1 })}>
              ก่อนหน้า
            </Link>
          )}
          {page < meta.totalPages && (
            <Link className="rounded-md border border-border px-3 py-1.5" href={href({ page: page + 1 })}>
              ถัดไป
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-24 text-center">
      <ShoppingCart className="size-8 text-fg-muted" />
      <p className="text-lg font-semibold text-fg">{title}</p>
      <p className="max-w-sm text-sm text-fg-muted">{hint}</p>
    </div>
  );
}
