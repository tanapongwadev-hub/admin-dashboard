"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChip } from "@/components/ui/filter-chip";
import { MaterialPcAdvancedFilters } from "@/components/materials-pc/material-pc-advanced-filters";
import type { MaterialLookups, MaterialStockStatus } from "@/lib/api/materials";
import { cn } from "@/lib/utils";
import {
  MATERIAL_PC_ALL_FILTER_KEYS,
  buildMaterialPcChips,
  readMaterialPcFilters,
  type MaterialPcFilterState,
} from "@/lib/filters/material-pc-filters";

export type MaterialStockCounts = { all: number } & Record<MaterialStockStatus, number>;

const STOCK_CHIPS: Array<{ value: MaterialStockStatus | ""; label: string; dot?: string }> = [
  { value: "", label: "ทั้งหมด" },
  { value: "OUT_OF_STOCK", label: "หมดสต็อก", dot: "bg-danger" },
  { value: "LOW_STOCK", label: "ต่ำกว่าขั้นต่ำ", dot: "bg-warning" },
  { value: "NORMAL", label: "ปกติ", dot: "bg-success" },
];

// Redesigned filter bar for /materials/pc — see AGENTS.md § Materials PC
// advanced filter redesign for the full writeup. Architecture:
//   1. `readMaterialPcFilters(searchParams)` is the ONE place the current
//      URL is parsed into a typed, canonical MaterialPcFilterState — every
//      piece below (quick dropdowns, chips, the drawer) reads from that same
//      object, never from `searchParams` directly, so there's no risk of two
//      controls disagreeing about what "the current filters" are.
//   2. Quick filters (Type/Location/Stock Status/Active Status) push to the
//      URL immediately on change, same as before this redesign.
//   3. The Advanced Filters drawer stages its own copy and only commits via
//      "Apply Filters" (one navigation for every field at once) — see
//      material-pc-advanced-filters.tsx.
//   4. Active filter chips + "Clear all" derive from the same canonical
//      state/lookups, so a chip's remove button is always "clear that one
//      key" (updateParams({ [key]: null })), nothing bespoke per chip.
export function MaterialPcFilters({
  lookups,
  canViewStock,
  totalItems,
  countUnit = "รายการ",
  stockCounts = null,
  onStockStatusChange,
  viewControl,
}: {
  lookups: MaterialLookups;
  canViewStock: boolean;
  totalItems: number;
  countUnit?: "รายการ" | "กลุ่ม";
  /** Counts per stock status for the current tab; null without stock permission. */
  stockCounts?: MaterialStockCounts | null;
  /** When set, the stock-status chips are handled by the caller instead of a server navigation. */
  onStockStatusChange?: (status: MaterialStockStatus | null) => void;
  viewControl?: React.ReactNode;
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

  // Debounced search — same 300ms pattern this page already used, kept
  // as-is, only moved behind the canonical-state read above.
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
      // Unlike the other facets, missing `status` means the default active
      // view. Preserve an explicit `status=all` when the user asks to remove
      // that default restriction.
      patch[key] = key === "status" && value === "all" ? "all" : value === "all" || !value ? null : value;
    }
    updateParams(patch);
  }

  function clearAll() {
    setSearch("");
    const params = new URLSearchParams(searchParams.toString());
    [...MATERIAL_PC_ALL_FILTER_KEYS, "page"].forEach((key) => params.delete(key));
    navigate(`${pathname}?${params.toString()}`);
  }

  // Stock status has its own chip row, so it is not repeated as a removable chip.
  const chips = buildMaterialPcChips(filters, lookups).filter((chip) => chip.key !== "stockStatus");
  // Everything except search and stock status now lives in the drawer.
  const advancedActiveCount = chips.length;
  const hasAnyFilter = chips.length > 0 || !!filters.search;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SearchInput
            id="material-search"
            value={search}
            onChange={setSearch}
            placeholder="ค้นหารหัสหรือชื่อวัสดุ..."
            srLabel="ค้นหาวัสดุด้วยรหัสหรือชื่อ"
            className="w-full sm:max-w-sm"
          />
          <span className="hidden shrink-0 whitespace-nowrap text-xs text-fg-muted sm:inline">
            พบ {totalItems.toLocaleString("th-TH")} {countUnit}
          </span>
        </div>

        {/* Type, active status, location and the rest live in the drawer;
            the quick bar keeps only what is used every day. */}
        <div className="flex flex-wrap items-center gap-2">
        {viewControl}
        <MaterialPcAdvancedFilters
          filters={filters}
          lookups={lookups}
          canViewStock={canViewStock}
          advancedActiveCount={advancedActiveCount}
          onApply={applyAdvanced}
        />
        </div>
      </div>

      {stockCounts && (
        <div role="group" aria-label="กรองตามสถานะสต็อก" className="flex flex-wrap gap-2">
          {STOCK_CHIPS.map((chip) => {
            const active = (filters.stockStatus === "all" ? "" : filters.stockStatus) === chip.value;
            const count = chip.value ? stockCounts[chip.value] : stockCounts.all;
            return (
              <button
                key={chip.label}
                type="button"
                aria-pressed={active}
                onClick={() => (onStockStatusChange ? onStockStatusChange(chip.value || null) : updateParams({ stockStatus: chip.value || null }))}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors pointer-coarse:min-h-11",
                  active ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-surface text-fg-secondary hover:bg-surface-2"
                )}
              >
                {chip.dot && <span className={cn("size-2 rounded-full", chip.dot)} aria-hidden="true" />}
                {chip.label}
                <span className={cn("tabular-nums", active ? "text-primary" : count > 0 && chip.value === "OUT_OF_STOCK" ? "font-semibold text-danger-fg" : "text-fg-muted")}>
                  {count.toLocaleString("th-TH")}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {hasAnyFilter && (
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
            <FilterChip key={chip.key} label={chip.label} onRemove={() => updateParams({ [chip.key]: null })} />
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={clearAll} className="h-7 gap-1 px-2 text-xs text-fg-muted">
            <X className="size-3.5" /> ล้างตัวกรองทั้งหมด
          </Button>
        </div>
      )}
    </div>
  );
}
