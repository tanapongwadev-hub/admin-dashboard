"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { ProductLookups } from "@/lib/api/products";
import type { ProductsFilterState } from "@/lib/filters/products-filters";
export function ProductsAdvancedFilters({
  filters,
  lookups,
  onApply,
}: {
  filters: ProductsFilterState;
  lookups: ProductLookups;
  onApply: (next: ProductsFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองสินค้า"
      fields={[
        { key: "productTypeId", label: "ประเภทสินค้า", type: "select", searchable: true, options: lookups.productTypes.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "customerId", label: "ลูกค้า", type: "select", searchable: true, options: lookups.customers.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "modelId", label: "รุ่น", type: "select", searchable: true, options: lookups.productModels.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "locationId", label: "สถานที่", type: "select", searchable: true, options: lookups.locations.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
        { key: "processLineId", label: "สายการผลิต", type: "select", searchable: true, options: lookups.processLines.map((item) => ({ value: item.id, label: item.nameEn ?? item.nameTh ?? item.code })) },
      ]}
      values={{
        productTypeId: filters.productTypeId,
        customerId: filters.customerId,
        modelId: filters.modelId,
        locationId: filters.locationId,
        processLineId: filters.processLineId,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          productTypeId: next.productTypeId ?? "",
          customerId: next.customerId ?? "",
          modelId: next.modelId ?? "",
          locationId: next.locationId ?? "",
          processLineId: next.processLineId ?? "",
        })
      }
    />
  );
}
