"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { MaterialsDisbursementLookups } from "@/lib/api/materials-disbursement";
import type { MaterialsDisbursementFilterState } from "@/lib/filters/materials-disbursement-filters";
export function MaterialsDisbursementAdvancedFilters({
  filters,
  lookups,
  onApply,
}: {
  filters: MaterialsDisbursementFilterState;
  lookups: MaterialsDisbursementLookups;
  onApply: (next: MaterialsDisbursementFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองการจ่ายออกวัสดุ"
      fields={[
        { key: "status", label: "สถานะ", type: "select", options: [
  { value: "draft", label: "ร่าง" },
  { value: "confirmed", label: "ยืนยันแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
] },
        {
          key: "disbursementType",
          label: "ประเภท",
          type: "select",
          options: [
            { value: "stock_cut", label: "ตัดสต็อก" },
            { value: "production", label: "เบิกเพื่อผลิต" },
          ],
        },
        {
          key: "materialId",
          label: "วัสดุ",
          type: "select",
          searchable: true,
          options: lookups.materials.map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
        },
        { key: "disbursementDateFrom", label: "วันที่จ่ายออก — ตั้งแต่", type: "date", maxKey: "disbursementDateTo" },
        { key: "disbursementDateTo", label: "วันที่จ่ายออก — ถึง", type: "date", minKey: "disbursementDateFrom" },
      ]}
      values={{
        status: filters.status === "all" ? "" : filters.status,
        disbursementType: filters.disbursementType === "all" ? "" : filters.disbursementType,
        materialId: filters.materialId,
        disbursementDateFrom: filters.disbursementDateFrom,
        disbursementDateTo: filters.disbursementDateTo,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          status: (next.status ?? "all") as MaterialsDisbursementFilterState["status"],
          disbursementType: (next.disbursementType ?? "all") as MaterialsDisbursementFilterState["disbursementType"],
          materialId: next.materialId ?? "",
          disbursementDateFrom: next.disbursementDateFrom ?? "",
          disbursementDateTo: next.disbursementDateTo ?? "",
        })
      }
    />
  );
}
