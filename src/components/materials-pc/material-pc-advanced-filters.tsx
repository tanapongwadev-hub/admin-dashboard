"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { MaterialLookups } from "@/lib/api/materials";
import type { MaterialPcFilterState } from "@/lib/filters/material-pc-filters";
// "all" is the URL default; the panel treats it as not set.
const unset = (value: string) => (value === "all" ? "" : value);

export function MaterialPcAdvancedFilters({
  filters,
  lookups,
  canViewStock,
  onApply,
}: {
  filters: MaterialPcFilterState;
  lookups: MaterialLookups;
  canViewStock: boolean;
  onApply: (next: MaterialPcFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองวัสดุ"
      fields={[
        {
          key: "type",
          label: "ประเภทวัสดุ",
          type: "select",
          options: [
            { value: "PC", label: "PC" },
            { value: "OF", label: "OF" },
            { value: "OF_MAT", label: "OF-MAT" },
          ],
        },
        {
          key: "status",
          label: "สถานะการใช้งาน",
          type: "select",
          options: [
            { value: "active", label: "ใช้งาน" },
            { value: "inactive", label: "ไม่ใช้งาน" },
          ],
        },
        ...(canViewStock
          ? [
              {
                key: "stockStatus",
                label: "สถานะสต็อก",
                type: "select" as const,
                options: [
                  { value: "NORMAL", label: "สต็อกปกติ" },
                  { value: "LOW_STOCK", label: "สต็อกต่ำ" },
                  { value: "OUT_OF_STOCK", label: "หมดสต็อก" },
                ],
              },
            ]
          : []),
        { key: "loadingPointId", label: "ตำแหน่ง (จุดขึ้นสินค้า)", type: "select", searchable: true, options: lookups.loadingPoints.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "supplierId", label: "ซัพพลายเออร์", type: "select", searchable: true, options: lookups.suppliers.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "modelId", label: "รุ่น", type: "select", searchable: true, options: lookups.models.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        ...(canViewStock
          ? [{ key: "processLineName", label: "สายการผลิต", type: "text" as const, placeholder: "เช่น Cutting Line 1" }]
          : []),
      ]}
      values={{
        type: unset(filters.type),
        status: unset(filters.status),
        stockStatus: unset(filters.stockStatus),
        loadingPointId: filters.loadingPointId,
        supplierId: filters.supplierId,
        modelId: filters.modelId,
        processLineName: filters.processLineName,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          type: (next.type ?? "all") as MaterialPcFilterState["type"],
          status: (next.status ?? "all") as MaterialPcFilterState["status"],
          // A field hidden from this viewer keeps its current value.
          stockStatus: canViewStock
            ? ((next.stockStatus ?? "all") as MaterialPcFilterState["stockStatus"])
            : filters.stockStatus,
          loadingPointId: next.loadingPointId ?? "",
          supplierId: next.supplierId ?? "",
          modelId: next.modelId ?? "",
          processLineName: canViewStock ? (next.processLineName ?? "") : filters.processLineName,
        })
      }
    />
  );
}
