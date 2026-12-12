"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";
import type { MasterDataResourceConfig, BaseMasterEntity } from "@/lib/master-data/types";

// Generic search + status filter bar (R6), shared by every
// simple-master resource — see AGENTS.md § Master-data generic CRUD page.
// Byte-identical in behavior to the per-resource `*-filters.tsx` files it
// replaces (debounced search, URL-driven state); only the search input's
// `id`/label text are resource-specific, derived from `resource.entityLabel`.

const statusOptions = [
  { value: "active", label: "ใช้งาน" },
  { value: "inactive", label: "ไม่ใช้งาน" },
];

export function GenericMasterDataFilters<TEntity extends BaseMasterEntity>({
  resource,
}: {
  resource: MasterDataResourceConfig<TEntity>;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const status = searchParams.get("status") ?? "all";

  function updateParams(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (search !== (searchParams.get("search") ?? "")) {
        updateParams({ search: search || null });
      }
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const chips: Array<{ key: string; label: string }> = [];
  if (searchParams.get("search")) chips.push({ key: "search", label: `ค้นหา: "${searchParams.get("search")}"` });
  const statusLabel = statusOptions.find((option) => option.value === status)?.label;
  if (statusLabel) chips.push({ key: "status", label: `สถานะ: ${statusLabel}` });

  return (
    <DataTableToolbar
      borderTop={false}
      className="min-w-0 px-0 py-0 sm:flex-1"
      chips={
        chips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <FilterChip
                key={chip.key}
                label={chip.label}
                onRemove={() => {
                  if (chip.key === "search") setSearch("");
                  updateParams({ [chip.key]: null });
                }}
              />
            ))}
            <Button type="button" variant="ghost" size="sm" onClick={() => {
                setSearch("");
                updateParams({ search: null, status: null });
              }} className="h-7 gap-1 px-2 text-xs text-fg-muted">
              <X className="size-3.5" aria-hidden="true" /> ล้างตัวกรองทั้งหมด
            </Button>
          </div>
        ) : null
      }
    >
      <SearchInput
        id={`${resource.key}-search`}
        value={search}
        onChange={setSearch}
        placeholder="ค้นหารหัสหรือชื่อ..."
        srLabel={`ค้นหา${resource.entityLabel}ด้วยรหัสหรือชื่อ`}
        className="w-full sm:w-64"
      />
      <DataTableStatusFilter
        value={status === "all" ? "" : status}
        onChange={(value) => updateParams({ status: value || null })}
        options={statusOptions}
      />
    </DataTableToolbar>
  );
}
