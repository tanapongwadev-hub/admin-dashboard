"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { Filter, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableToolbar } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChip } from "@/components/ui/filter-chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MaterialPcAdvancedFilters } from "@/components/materials-pc/material-pc-advanced-filters";
import type { MaterialLookups, MaterialStockStatus } from "@/lib/api/materials";
import {
  MATERIAL_PC_ALL_FILTER_KEYS,
  buildMaterialPcChips,
  readMaterialPcFilters,
  type MaterialPcFilterState,
} from "@/lib/filters/material-pc-filters";

export type MaterialStockCounts = { all: number } & Record<MaterialStockStatus, number>;

const STOCK_STATUS_OPTIONS: Array<{ value: MaterialStockStatus; label: string }> = [
  { value: "OUT_OF_STOCK", label: "หมดสต็อก" },
  { value: "LOW_STOCK", label: "ต่ำกว่าขั้นต่ำ" },
  { value: "NORMAL", label: "สต็อกปกติ" },
];

export function MaterialPcFilters({
  lookups,
  canViewStock,
  subFilterSlot,
  viewControl,
  stockCounts,
  activeStockStatus,
  onStockStatusChange,
  onResetColumns,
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
  /** Shown only for the table view. */
  onResetColumns?: () => void;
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
          {viewControl}
          <MaterialPcAdvancedFilters
            filters={filters}
            lookups={lookups}
            canViewStock={canViewStock}
            advancedActiveCount={advancedActiveCount}
            onApply={applyAdvanced}
          />
          {onResetColumns && (
            <Button type="button" variant="outline" size="sm" onClick={onResetColumns}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              รีเซ็ตคอลัมน์
            </Button>
          )}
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
      {stockCounts && onStockStatusChange && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              <Filter className="size-3.5" aria-hidden="true" />
              {STOCK_STATUS_OPTIONS.find((option) => option.value === activeStockStatus)?.label ?? "สถานะ"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuRadioGroup
              value={activeStockStatus ?? "all"}
              onValueChange={(value) =>
                onStockStatusChange(value === "all" ? null : (value as MaterialStockStatus))
              }
            >
              <DropdownMenuRadioItem value="all">
                <span className="flex-1">ทุกสถานะ</span>
                <span className="tabular-nums text-fg-muted">{stockCounts.all.toLocaleString("th-TH")}</span>
              </DropdownMenuRadioItem>
              {STOCK_STATUS_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  <span className="flex-1">{option.label}</span>
                  <span className="tabular-nums text-fg-muted">
                    {stockCounts[option.value].toLocaleString("th-TH")}
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {subFilterSlot}
    </DataTableToolbar>
  );
}
