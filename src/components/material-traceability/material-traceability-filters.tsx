"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type FilterDropdownOption } from "@/components/ui/filter-dropdown";
import { DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { MaterialTraceabilityAdvancedFilters } from "@/components/material-traceability/material-traceability-advanced-filters";
import {
  MATERIAL_TRACEABILITY_ALL_FILTER_KEYS,
  buildMaterialTraceabilityChips,
  readMaterialTraceabilityFilters,
  type MaterialTraceabilityFilterState,
} from "@/lib/filters/material-traceability-filters";

// Same canonical filter architecture as every other filtered table in this
// app (R4 in AGENTS.md): one canonical state read
// (readMaterialTraceabilityFilters), a quick bar whose controls push to the
// URL immediately, a staged Advanced Filters drawer that commits everything
// in one navigation, and a removable-chip row + "ล้างตัวกรองทั้งหมด" derived
// from that same canonical state.
export function MaterialTraceabilityFilters({
  totalItems,
  materialOptions,
}: {
  totalItems: number;
  materialOptions: FilterDropdownOption[];
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readMaterialTraceabilityFilters(searchParams);

  function updateParams(next: Partial<Record<keyof MaterialTraceabilityFilterState, string | null>>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  function applyAdvanced(next: MaterialTraceabilityFilterState) {
    const patch: Partial<Record<keyof MaterialTraceabilityFilterState, string | null>> = {};
    for (const key of MATERIAL_TRACEABILITY_ALL_FILTER_KEYS) {
      patch[key] = next[key] || null;
    }
    updateParams(patch);
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams.toString());
    [...MATERIAL_TRACEABILITY_ALL_FILTER_KEYS, "page"].forEach((key) => params.delete(key));
    navigate(`${pathname}?${params.toString()}`);
  }

  function removeChip(key: keyof MaterialTraceabilityFilterState) {
    if (key === "dateFrom") {
      updateParams({ dateFrom: null, dateTo: null });
      return;
    }
    updateParams({ [key]: null });
  }

  const chips = buildMaterialTraceabilityChips(filters);
  const hasAnyFilter = chips.length > 0;

  return (
    <DataTableToolbar
      borderTop={false}
      className="px-0 py-0"
      right={
        <MaterialTraceabilityAdvancedFilters
          filters={filters}
          materialOptions={materialOptions}
          onApply={applyAdvanced}
        />
      }
      chips={
        hasAnyFilter ? (
        <div className="flex flex-wrap items-center gap-2">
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
      <DataTableStatusFilter
        value={filters.status}
        onChange={(value) => updateParams({ status: value || null })}
        options={[
          { value: "draft", label: "ร่าง" },
          { value: "confirmed", label: "ยืนยันแล้ว" },
          { value: "cancelled", label: "ยกเลิก" },
        ]}
      />
      <span className="shrink-0 whitespace-nowrap text-xs text-fg-muted">
        พบ {totalItems.toLocaleString("th-TH")} รายการ
      </span>
    </DataTableToolbar>
  );
}
