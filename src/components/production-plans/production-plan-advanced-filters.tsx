"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { ProductionPlansFilterState } from "@/lib/filters/production-plans-filters";
export function ProductionPlanAdvancedFilters({
  filters,
  onApply,
}: {
  filters: ProductionPlansFilterState;
  onApply: (next: ProductionPlansFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองแผนการผลิต"
      fields={[
        {
          key: "status",
          label: "สถานะ",
          type: "select",
          options: [
            { value: "DRAFT", label: "ร่าง" },
            { value: "APPROVED", label: "อนุมัติแล้ว" },
            { value: "ISSUED", label: "เบิกแล้ว" },
            { value: "CANCELLED", label: "ยกเลิก" },
            { value: "EXPIRED", label: "หมดอายุ" },
          ],
        },
        { key: "needByDateFrom", label: "วันที่ต้องการใช้ — ตั้งแต่", type: "date", maxKey: "needByDateTo" },
        { key: "needByDateTo", label: "วันที่ต้องการใช้ — ถึง", type: "date", minKey: "needByDateFrom" },
      ]}
      values={{
        status: filters.status === "all" ? "" : filters.status,
        needByDateFrom: filters.needByDateFrom,
        needByDateTo: filters.needByDateTo,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          status: (next.status ?? "all") as ProductionPlansFilterState["status"],
          needByDateFrom: next.needByDateFrom ?? "",
          needByDateTo: next.needByDateTo ?? "",
        })
      }
    />
  );
}
