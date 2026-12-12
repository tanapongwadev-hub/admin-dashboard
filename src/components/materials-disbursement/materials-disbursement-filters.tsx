"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { MaterialsDisbursementAdvancedFilters } from "@/components/materials-disbursement/materials-disbursement-advanced-filters";
import type { MaterialsDisbursementLookups } from "@/lib/api/materials-disbursement";
import {
  MATERIALS_DISBURSEMENT_FILTER_KEYS,
  buildMaterialsDisbursementChips,
  readMaterialsDisbursementFilters,
  type MaterialsDisbursementFilterState,
} from "@/lib/filters/materials-disbursement-filters";

// Same filter architecture as /materials/materials-receiving (see AGENTS.md
// § Material Disbursement filter redesign / § Materials PC advanced filter
// redesign): one canonical state read (readMaterialsDisbursementFilters), a
// quick bar whose dropdowns push to the URL immediately, a staged Advanced
// Filters drawer that commits everything in one navigation on "ใช้ตัวกรอง",
// and a removable-chip row + "ล้างตัวกรองทั้งหมด" derived from that same
// canonical state — nothing here re-derives its own slice of `searchParams`.
export function MaterialsDisbursementFilters({
  lookups,
  totalItems,
}: {
  lookups: MaterialsDisbursementLookups;
  totalItems: number;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readMaterialsDisbursementFilters(searchParams, lookups);
  const [search, setSearch] = React.useState(filters.search);

  function updateParams(next: Partial<Record<keyof MaterialsDisbursementFilterState, string | null>>) {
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

  function applyAdvanced(next: MaterialsDisbursementFilterState) {
    const patch: Partial<Record<keyof MaterialsDisbursementFilterState, string | null>> = {};
    for (const key of MATERIALS_DISBURSEMENT_FILTER_KEYS) {
      const value = next[key];
      patch[key] = value === "all" || !value ? null : value;
    }
    updateParams(patch);
  }

  function clearAll() {
    setSearch("");
    const params = new URLSearchParams(searchParams.toString());
    [...MATERIALS_DISBURSEMENT_FILTER_KEYS, "materialCode", "page"].forEach((key) => params.delete(key));
    navigate(`${pathname}?${params.toString()}`);
  }

  function removeChip(key: keyof MaterialsDisbursementFilterState) {
    // Removing the material chip must also drop ?materialCode= (the URL
    // param that resolved it) or the filter would silently reappear on the
    // next navigation — see lib/filters/materials-disbursement-filters.ts.
    if (key === "materialId") {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("materialId");
      params.delete("materialCode");
      params.delete("page");
      navigate(`${pathname}?${params.toString()}`);
      return;
    }
    // Removing the combined date-range chip clears both ends at once (same
    // as Materials Receiving's own receiveDateFrom chip) — a single-key
    // clear would leave a dangling one-sided range.
    if (key === "disbursementDateFrom") {
      updateParams({ disbursementDateFrom: null, disbursementDateTo: null });
      return;
    }
    updateParams({ [key]: null });
  }

  const chips = buildMaterialsDisbursementChips(filters, lookups);
  const hasAnyFilter = chips.length > 0 || !!filters.search;

  return (
    <DataTableToolbar
      borderTop={false}
      className="px-0 py-0"
      right={
        <MaterialsDisbursementAdvancedFilters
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
        id="materials-disbursement-search"
        value={search}
        onChange={setSearch}
        placeholder="ค้นหาเลขที่ใบจ่ายออก..."
        srLabel="ค้นหาด้วยเลขที่ใบจ่ายออก"
        className="w-full sm:w-80"
      />
      <DataTableStatusFilter
        value={filters.status === "all" ? "" : filters.status}
        onChange={(value) => updateParams({ status: value || null })}
        options={[
          { value: "draft", label: "ร่าง" },
          { value: "confirmed", label: "ยืนยันแล้ว" },
          { value: "cancelled", label: "ยกเลิก" },
        ]}
      />
      <span className="hidden shrink-0 whitespace-nowrap text-xs text-fg-muted sm:inline">
        พบ {totalItems.toLocaleString("th-TH")} รายการ
      </span>
    </DataTableToolbar>
  );
}
