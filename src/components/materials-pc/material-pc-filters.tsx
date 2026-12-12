"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { Layers, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableToolbar } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChip } from "@/components/ui/filter-chip";
import { Switch } from "@/components/ui/switch";
import { MaterialPcAdvancedFilters } from "@/components/materials-pc/material-pc-advanced-filters";
import type { MaterialLookups, MaterialStockStatus } from "@/lib/api/materials";
import {
  MATERIAL_PC_ALL_FILTER_KEYS,
  buildMaterialPcChips,
  readMaterialPcFilters,
  type MaterialPcFilterState,
} from "@/lib/filters/material-pc-filters";

export type MaterialStockCounts = { all: number } & Record<MaterialStockStatus, number>;

export function MaterialPcFilters({
  lookups,
  canViewStock,
  subFilterSlot,
  viewControl,
  groupByStock,
  onGroupByStockChange,
}: {
  lookups: MaterialLookups;
  canViewStock: boolean;
  totalItems?: number;
  countUnit?: "รายการ" | "คู่แปรรูป";
  stockCounts?: MaterialStockCounts | null;
  activeStockStatus?: MaterialStockStatus | undefined;
  onStockStatusChange?: (status: MaterialStockStatus | null) => void;
  subFilterSlot?: React.ReactNode;
  viewControl?: React.ReactNode;
  groupByStock?: boolean;
  onGroupByStockChange?: (next: boolean) => void;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readMaterialPcFilters(searchParams);
  const [search, setSearch] = React.useState(filters.search);

  function updateParams(next: Partial<Record<keyof MaterialPcFilterState, string | null>>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (search !== filters.search) updateParams({ search: search || null });
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function applyAdvanced(next: MaterialPcFilterState) {
    const patch: Partial<Record<keyof MaterialPcFilterState, string | null>> = {};
    for (const key of MATERIAL_PC_ALL_FILTER_KEYS) {
      const value = next[key];
      patch[key] = key === "status" && value === "all" ? "all" : value === "all" || !value ? null : value;
    }
    updateParams(patch);
  }

  function clearAll() {
    setSearch("");
    const params = new URLSearchParams(searchParams.toString());
    [...MATERIAL_PC_ALL_FILTER_KEYS, "origin", "shape", "bomState", "page"].forEach((key) =>
      params.delete(key),
    );
    navigate(`${pathname}?${params.toString()}`);
  }

  const chips = buildMaterialPcChips(filters, lookups);
  const advancedActiveCount = chips.filter((chip) => chip.key !== "stockStatus").length;
  const hasAnyFilter = chips.length > 0 || !!filters.search;

  return (
    <DataTableToolbar
      right={
        <>
          {canViewStock && onGroupByStockChange && (
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-fg-secondary transition-colors hover:bg-surface-2/60">
              <Switch
                checked={!!groupByStock}
                onCheckedChange={onGroupByStockChange}
                aria-label="จัดกลุ่มแถวตามสถานะสต็อก"
              />
              <Layers className="size-3.5 text-fg-muted" aria-hidden="true" />
              <span>จัดกลุ่มสต็อก</span>
            </label>
          )}
          {viewControl}
          <MaterialPcAdvancedFilters
            filters={filters}
            lookups={lookups}
            canViewStock={canViewStock}
            advancedActiveCount={advancedActiveCount}
            onApply={applyAdvanced}
          />
        </>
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
              <FilterChip
                key={chip.key}
                label={chip.label}
                onRemove={() => updateParams({ [chip.key]: null })}
              />
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="h-7 gap-1 px-2 text-xs text-fg-muted"
            >
              <X className="size-3.5" /> ล้างตัวกรองทั้งหมด
            </Button>
          </div>
        ) : null
      }
    >
      <SearchInput
        id="material-search"
        value={search}
        onChange={setSearch}
        placeholder="ค้นหารหัสหรือชื่อวัสดุ..."
        srLabel="ค้นหาวัสดุด้วยรหัสหรือชื่อ"
        className="w-full sm:w-64"
      />
      {subFilterSlot}
    </DataTableToolbar>
  );
}
