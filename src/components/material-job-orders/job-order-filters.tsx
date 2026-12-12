"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/ui/filter-chip";
import { DataTableFilterDrawer, DataTableStatusFilter, DataTableToolbar } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import {
  buildMaterialJobOrdersChips,
  readMaterialJobOrdersFilters,
  type MaterialJobOrdersFilterState,
} from "@/lib/filters/material-job-orders-filters";

const STATUS_OPTIONS = [
  { value: "WAITING_PICKING", label: "รอหยิบสินค้า" },
  { value: "READY_TO_ISSUE", label: "พร้อมจ่ายออก" },
  { value: "PARTIALLY_ISSUED", label: "จ่ายออกบางส่วน" },
  { value: "ISSUED", label: "จ่ายออกครบแล้ว" },
  { value: "CANCELLED", label: "ยกเลิก" },
];

const FILTER_KEYS: (keyof MaterialJobOrdersFilterState)[] = [
  "search",
  "kind",
  "status",
  "approvedDateFrom",
  "approvedDateTo",
];

export function MaterialJobOrderFilters({ totalItems }: { totalItems: number }) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readMaterialJobOrdersFilters(params);
  const [search, setSearch] = React.useState(filters.search);

  function update(
    next: Partial<Record<keyof MaterialJobOrdersFilterState, string | null>>,
  ) {
    const target = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([key, value]) =>
      value ? target.set(key, value) : target.delete(key),
    );
    target.delete("page");
    navigate(`${pathname}?${target}`);
  }

  React.useEffect(() => {
    const id = setTimeout(() => {
      if (search === filters.search) return;
      const target = new URLSearchParams(params.toString());
      if (search) target.set("search", search);
      else target.delete("search");
      target.delete("page");
      navigate(`${pathname}?${target}`);
    }, 300);
    return () => clearTimeout(id);
  }, [filters.search, params, pathname, navigate, search]);

  function clearAll() {
    setSearch("");
    const target = new URLSearchParams(params.toString());
    [...FILTER_KEYS, "page"].forEach((key) => target.delete(key));
    navigate(`${pathname}?${target}`);
  }

  const chips = buildMaterialJobOrdersChips(filters);
  const hasFilters = filters.search || chips.length > 0;

  return (
    <DataTableToolbar
      borderTop={false}
      className="px-0 py-0"
      right={
        <DataTableFilterDrawer
          title="ตัวกรองใบจัดงาน"
          fields={[
            {
              key: "kind",
              label: "ประเภทใบจัดงาน",
              type: "select",
              options: [
                { value: "PLAN", label: "ใบจัดงานแผน" },
                { value: "REPLACEMENT", label: "เบิกทดแทน" },
              ],
            },
            { key: "approvedDateFrom", label: "อนุมัติตั้งแต่", type: "date", maxKey: "approvedDateTo" },
            { key: "approvedDateTo", label: "อนุมัติถึง", type: "date", minKey: "approvedDateFrom" },
          ]}
          values={{
            kind: filters.kind,
            approvedDateFrom: filters.approvedDateFrom,
            approvedDateTo: filters.approvedDateTo,
          }}
          onApply={update}
        />
      }
      chips={
        hasFilters ? (
          <div className="flex flex-wrap items-center gap-2">
            {filters.search && (
              <FilterChip
                label={`ค้นหา: "${filters.search}"`}
                onRemove={() => {
                  setSearch("");
                  update({ search: null });
                }}
              />
            )}
            {chips.map((chip) => (
              <FilterChip
                key={chip.key}
                label={chip.label}
                onRemove={() =>
                  chip.key === "approvedDateFrom"
                    ? update({ approvedDateFrom: null, approvedDateTo: null })
                    : update({ [chip.key]: null })
                }
              />
            ))}
            <Button type="button" variant="ghost" size="sm" onClick={clearAll} className="h-7 gap-1 px-2 text-xs text-fg-muted">
              <X className="size-3.5" />
              ล้างตัวกรองทั้งหมด
            </Button>
          </div>
        ) : null
      }
    >
      <SearchInput
        id="job-order-search"
        value={search}
        onChange={setSearch}
        placeholder="ค้นหาเลขใบจัดงาน เลขแผน หรือรหัสสินค้า/วัสดุ..."
        srLabel="ค้นหาใบจัดงาน"
        className="w-full sm:w-80"
      />
      <DataTableStatusFilter
        value={filters.status === "all" ? "" : filters.status}
        onChange={(value) => update({ status: value || null })}
        options={STATUS_OPTIONS}
      />
      <span className="hidden shrink-0 text-xs text-fg-muted sm:inline">
        พบ {totalItems.toLocaleString("th-TH")} รายการ
      </span>
    </DataTableToolbar>
  );
}
