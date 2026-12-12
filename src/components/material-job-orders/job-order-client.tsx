"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { DataTableFooter } from "@/components/ui/data-table";
import type { PaginatedMaterialJobOrders } from "@/lib/api/material-job-orders";
import { MaterialJobOrderFilters } from "./job-order-filters";
import { MaterialJobOrderTable } from "./job-order-table";

export function MaterialJobOrderClient({
  jobOrders,
  meta,
  canPrint,
}: {
  jobOrders: PaginatedMaterialJobOrders["items"];
  meta: PaginatedMaterialJobOrders["meta"];
  canPrint: boolean;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  function page(value: number) {
    const target = new URLSearchParams(params.toString());
    target.set("page", String(value));
    navigate(`${pathname}?${target}`);
  }
  return (
    <div className="flex flex-col gap-4">
      <MaterialJobOrderFilters totalItems={meta.totalItems} />
      <MaterialJobOrderTable jobOrders={jobOrders} canPrint={canPrint} />
      {jobOrders.length > 0 && (
        <DataTableFooter
          page={meta.page}
          totalPages={meta.totalPages}
          totalItems={meta.totalItems}
          itemLabel="รายการ"
          onPageChange={page}
          className="rounded-lg border border-border"
          borderTop={false}
        />
      )}
    </div>
  );
}
