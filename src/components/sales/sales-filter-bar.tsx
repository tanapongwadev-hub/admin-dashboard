"use client";

import { DataTableFilterDrawer, DataTableFooter, DataTableStatusFilter, DataTableToolbar, type DataTableFilterField } from "@/components/ui/data-table";
import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";
import type { PageMeta } from "@/lib/api/sales";
import {
  buildSalesChips,
  readSalesFilters,
  type SalesFilterState,
} from "@/lib/filters/sales-filters";

// Filter toolbar shared by the sales pages (R6): search + status button, with
// customer / product / date range staged in the advanced drawer.

const FILTER_KEYS: (keyof SalesFilterState)[] = [
  "search",
  "status",
  "dateFrom",
  "dateTo",
  "customerId",
  "productId",
];

export function SalesFilterBar({
  idPrefix,
  statusLabels,
  searchPlaceholder,
  dateLabel,
  totalItems,
  customers,
  products,
}: {
  idPrefix: string;
  statusLabels?: Record<string, string>;
  searchPlaceholder: string;
  dateLabel: string;
  totalItems: number;
  customers?: Array<{ id: string; code: string; nameTh: string }>;
  products?: Array<{ id: string; code: string; name: string }>;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readSalesFilters(params, Object.keys(statusLabels ?? {}));
  const [search, setSearch] = React.useState(filters.search);

  function update(next: Partial<Record<keyof SalesFilterState, string | null>>) {
    const target = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([key, value]) =>
      value ? target.set(key, value) : target.delete(key),
    );
    target.delete("page");
    navigate(`${pathname}?${target}`);
  }

  React.useEffect(() => {
    const id = setTimeout(() => {
      if (search.trim() === filters.search) return;
      const target = new URLSearchParams(params.toString());
      if (search.trim()) target.set("search", search.trim());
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

  const chips = buildSalesChips(filters, { statusLabels, customers, products, dateLabel });
  const hasFilters = !!filters.search || chips.length > 0;

  const drawerFields: DataTableFilterField[] = [
    ...(customers?.length
      ? [{ key: "customerId", label: "ลูกค้า", type: "select" as const, searchable: true, options: customers.map((c) => ({ value: c.id, label: `${c.code} · ${c.nameTh}` })) }]
      : []),
    ...(products?.length
      ? [{ key: "productId", label: "สินค้า", type: "select" as const, searchable: true, options: products.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` })) }]
      : []),
    { key: "dateFrom", label: `${dateLabel} ตั้งแต่`, type: "date", maxKey: "dateTo" },
    { key: "dateTo", label: `${dateLabel} ถึง`, type: "date", minKey: "dateFrom" },
  ];

  return (
    <DataTableToolbar
      borderTop={false}
      className="px-0 py-0"
      right={
        <DataTableFilterDrawer
          title="ตัวกรองรายการขาย"
          fields={drawerFields}
          values={{
            customerId: filters.customerId,
            productId: filters.productId,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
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
                  update(
                    Object.fromEntries(
                      [chip.key, ...(chip.alsoClear ?? [])].map((key) => [key, null]),
                    ),
                  )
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
        id={`${idPrefix}-search`}
        value={search}
        onChange={setSearch}
        placeholder={searchPlaceholder}
        srLabel={searchPlaceholder}
        className="w-full sm:w-80"
      />
      {statusLabels && (
        <DataTableStatusFilter
          value={filters.status}
          onChange={(value) => update({ status: value || null })}
          options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
        />
      )}
      <span className="hidden shrink-0 text-xs text-fg-muted sm:inline">
        พบ {totalItems.toLocaleString("th-TH")} รายการ
      </span>
    </DataTableToolbar>
  );
}

export function SalesPagination({
  meta,
  embedded = false,
}: {
  meta: PageMeta;
  embedded?: boolean;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  function go(page: number) {
    const target = new URLSearchParams(params.toString());
    target.set("page", String(page));
    navigate(`${pathname}?${target}`);
  }
  if (meta.totalItems === 0) return null;
  return (
    <DataTableFooter
      page={meta.page}
      totalPages={meta.totalPages}
      totalItems={meta.totalItems}
      itemLabel="รายการ"
      onPageChange={go}
      className={embedded ? undefined : "rounded-lg border border-border"}
      borderTop={embedded}
    />
  );
}
