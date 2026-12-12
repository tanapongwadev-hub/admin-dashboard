"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { MaterialReceivingLookups } from "@/lib/api/materials-receiving";
import type { MaterialsReceivingFilterState } from "@/lib/filters/materials-receiving-filters";
export function MaterialsReceivingAdvancedFilters({
  filters,
  lookups,
  onApply,
}: {
  filters: MaterialsReceivingFilterState;
  lookups: MaterialReceivingLookups;
  onApply: (next: MaterialsReceivingFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองการรับเข้าวัตถุดิบ"
      fields={[
        { key: "status", label: "สถานะ", type: "select", options: [
  { value: "draft", label: "ร่าง" },
  { value: "confirmed", label: "ยืนยันแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
] },
        {
          key: "materialId",
          label: "วัสดุ",
          type: "select",
          searchable: true,
          options: lookups.materials.map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
        },
        { key: "supplierId", label: "ซัพพลายเออร์", type: "select", searchable: true, options: lookups.suppliers.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "receiveDateFrom", label: "วันที่รับเข้า — ตั้งแต่", type: "date", maxKey: "receiveDateTo" },
        { key: "receiveDateTo", label: "วันที่รับเข้า — ถึง", type: "date", minKey: "receiveDateFrom" },
      ]}
      values={{
        status: filters.status === "all" ? "" : filters.status,
        materialId: filters.materialId,
        supplierId: filters.supplierId,
        receiveDateFrom: filters.receiveDateFrom,
        receiveDateTo: filters.receiveDateTo,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          status: (next.status ?? "all") as MaterialsReceivingFilterState["status"],
          materialId: next.materialId ?? "",
          supplierId: next.supplierId ?? "",
          receiveDateFrom: next.receiveDateFrom ?? "",
          receiveDateTo: next.receiveDateTo ?? "",
        })
      }
    />
  );
}
