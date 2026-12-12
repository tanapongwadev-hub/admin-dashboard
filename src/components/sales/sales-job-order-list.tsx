"use client";

import Link from "next/link";
import { PackageCheck } from "lucide-react";
import { DataTableEmpty, DataTableShell } from "@/components/ui/data-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PageMeta, SalesJobOrderListRow } from "@/lib/api/sales";
import {
  formatThaiDate,
  formatThaiDateTime,
  SALES_JOB_ORDER_STATUS_LABELS,
} from "@/lib/filters/sales-filters";
import { SalesJobOrderStatusBadge } from "./sales-badges";
import { SalesFilterBar, SalesPagination } from "./sales-filter-bar";

export function SalesJobOrderList({
  jobOrders,
  meta,
}: {
  jobOrders: SalesJobOrderListRow[];
  meta: PageMeta;
}) {
  return (
    <div className="flex flex-col gap-4">
      <SalesFilterBar
        idPrefix="sales-job-orders"
        statusLabels={SALES_JOB_ORDER_STATUS_LABELS}
        searchPlaceholder="ค้นหาเลขใบจัดงาน เลขออเดอร์ หรือลูกค้า..."
        dateLabel="วันที่สร้าง"
        totalItems={meta.totalItems}
      />
      <DataTableShell>
        {jobOrders.length === 0 ? (
          <DataTableEmpty
            icon={PackageCheck}
            title="ยังไม่มีใบจัดงานขาย"
            description="ใบจัดงานถูกสร้างอัตโนมัติเมื่อยืนยันออเดอร์ขาย"
            borderTop={false}
          />
        ) : (
          <Table reorderable className="min-w-[860px]">
            <TableHeader>
              <TableRow>
                <TableHead>ใบจัดงาน</TableHead>
                <TableHead>ออเดอร์ / ลูกค้า</TableHead>
                <TableHead>กำหนดส่ง</TableHead>
                <TableHead className="text-right">หยิบแล้ว</TableHead>
                <TableHead className="text-right">ตัดสต็อก / จอง</TableHead>
                <TableHead>สถานะ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobOrders.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <Link
                      href={`/sales/job-orders/${job.id}`}
                      className="font-mono font-medium text-primary hover:underline"
                    >
                      {job.code}
                    </Link>
                    <span className="block text-xs text-fg-muted">
                      {formatThaiDateTime(job.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-fg-muted">{job.salesOrder.code}</span>
                    <span className="block text-fg">{job.customer.nameTh}</span>
                  </TableCell>
                  <TableCell className="text-fg-secondary">
                    {formatThaiDate(job.salesOrder.dueDate)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {job.pickedCount}/{job.boxCount} กล่อง
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {Number(job.issuedQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })} /{" "}
                    {Number(job.reservedQty).toLocaleString("th-TH", { maximumFractionDigits: 0 })}
                  </TableCell>
                  <TableCell>
                    <SalesJobOrderStatusBadge status={job.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <SalesPagination meta={meta} embedded />
      </DataTableShell>
    </div>
  );
}
