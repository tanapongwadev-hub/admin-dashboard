"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { ProductsAdvancedFilters } from "@/components/products/products-advanced-filters";
import type { ProductLookups } from "@/lib/api/products";
import {
  PRODUCTS_ALL_FILTER_KEYS,
  buildProductsChips,
  readProductsFilters,
  type ProductsFilterState,
} from "@/lib/filters/products-filters";

// Same filter architecture as /materials/pc and /materials/materials-receiving
// (see AGENTS.md § Materials PC advanced filter redesign, and R4's rule that
// every data table with filters follows this shape): one canonical state read
// (readProductsFilters), a quick bar whose dropdowns push to the URL
// immediately, a staged Advanced Filters drawer that commits everything in
// one navigation on "ใช้ตัวกรอง", and a removable-chip row +
// "ล้างตัวกรองทั้งหมด" derived from that same canonical state — nothing here
// re-derives its own slice of `searchParams`.
export function ProductsFilters({ lookups, totalItems }: { lookups: ProductLookups; totalItems: number }) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readProductsFilters(searchParams);
  const [search, setSearch] = React.useState(filters.search);

  function updateParams(next: Partial<Record<keyof ProductsFilterState, string | null>>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    navigate(`${pathname}?${params.toString()}`);
  }

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (search !== filters.search) updateParams({ search: search || null });
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function applyAdvanced(next: ProductsFilterState) {
    const patch: Partial<Record<keyof ProductsFilterState, string | null>> = {};
    for (const key of PRODUCTS_ALL_FILTER_KEYS) {
      const value = next[key];
      patch[key] = value === "all" || !value ? null : value;
    }
    updateParams(patch);
  }

  function clearAll() {
    setSearch("");
    const params = new URLSearchParams(searchParams.toString());
    PRODUCTS_ALL_FILTER_KEYS.forEach((key) => params.delete(key));
    navigate(`${pathname}?${params.toString()}`);
  }

  function removeChip(key: keyof ProductsFilterState) {
    updateParams({ [key]: null });
  }

  const chips = buildProductsChips(filters, lookups);
  const hasAnyFilter = chips.length > 0 || !!filters.search;

  return (
    <DataTableToolbar
      borderTop={false}
      className="min-w-0 flex-1 px-0 py-0"
      right={
        <ProductsAdvancedFilters
          filters={filters}
          lookups={lookups}
          onApply={applyAdvanced}
        />
      }
      chips={
        hasAnyFilter ? (
        <div className="flex flex-wrap items-center gap-2">
          {filters.search && (
            <FilterChip
              label={`ค้นหา: "${filters.search}"`}
              onRemove={() => {
                setSearch("");
                updateParams({ search: null });
              }}
            />
          )}
          {chips.map((chip) => (
            <FilterChip key={chip.key} label={chip.label} onRemove={() => removeChip(chip.key)} />
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={clearAll} className="h-7 gap-1 px-2 text-xs text-fg-muted">
            <X className="size-3.5" /> ล้างตัวกรองทั้งหมด
          </Button>
        </div>
        ) : null
      }
    >
      <SearchInput
        id="product-search"
        value={search}
        onChange={setSearch}
        placeholder="ค้นหารหัสหรือชื่อสินค้า..."
        srLabel="ค้นหาสินค้าด้วยรหัสหรือชื่อ"
        className="w-full sm:w-80"
      />
      <DataTableStatusFilter
        value={filters.status === "all" ? "" : filters.status}
        onChange={(value) => updateParams({ status: value || null })}
        options={[
          { value: "active", label: "ใช้งาน" },
          { value: "inactive", label: "ไม่ใช้งาน" },
        ]}
      />
      <span className="hidden shrink-0 whitespace-nowrap text-xs text-fg-muted sm:inline">
        พบ {totalItems.toLocaleString("th-TH")} รายการ
      </span>
    </DataTableToolbar>
  );
}
