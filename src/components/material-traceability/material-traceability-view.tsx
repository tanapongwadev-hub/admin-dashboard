"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { List as ListIcon, PackageMinus, PackagePlus } from "lucide-react";
import { DataTableFooter } from "@/components/ui/data-table";
import type { FilterDropdownOption } from "@/components/ui/filter-dropdown";
import { MaterialTraceabilityFilters } from "@/components/material-traceability/material-traceability-filters";
import { MaterialTraceabilitySummaryCards } from "@/components/material-traceability/material-traceability-summary";
import { MaterialTraceabilityTable } from "@/components/material-traceability/material-traceability-table";
import { MaterialTraceabilityQrSearch } from "@/components/material-traceability/material-traceability-qr-search";
import { MaterialTraceabilityExports } from "@/components/material-traceability/material-traceability-exports";
import { MaterialTraceabilityDetailsDialog, type DrillTarget } from "@/components/material-traceability/material-traceability-details";
import { filtersToParams, readMaterialTraceabilityFilters } from "@/lib/filters/material-traceability-filters";
import { MaterialTraceabilityLotFlow } from "@/components/material-traceability/material-traceability-lot-flow";
import type { LotFlow, MaterialTraceabilityReport } from "@/lib/api/material-traceability";

// Orchestrator: the Server Component page (page.tsx) does the permission
// gate + initial fetch; this client component owns only UI state (which
// drill-down dialog is open, the QR search box) and renders the
// summary/table/exports from the `report` prop it's given — a filter
// change pushes to the URL, which re-renders page.tsx with fresh
// searchParams and hands this component a fresh `report`, same
// Server-Component-fetch/Server-Action-mutate pattern as every other list
// page in this app (see AGENTS.md ADR-006).
export function MaterialTraceabilityView({
  report,
  materialOptions,
  lotFlow,
}: {
  lotFlow: LotFlow | null;
  report: MaterialTraceabilityReport;
  materialOptions: FilterDropdownOption[];
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readMaterialTraceabilityFilters(searchParams);
  const [drillTarget, setDrillTarget] = React.useState<DrillTarget | null>(null);

  const page = report.meta.page;
  const totalPages = report.meta.totalPages;
  const limit = report.meta.limit;

  function goToPage(next: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(next));
    navigate(`${pathname}?${params.toString()}`);
  }

  // Receiving / disbursement tabs are the same `transactionType` URL filter the
  // quick-bar dropdown and chips use, so the three controls always agree.
  function setTransactionType(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("transactionType", value);
    else params.delete("transactionType");
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  // Same page-size selector shape as material-pc-table.tsx (see AGENTS.md §
  // Materials PC) — capped at 200, matching cps-api's own
  // QueryMaterialTraceabilityDto Max(200) limit.
  function changePageSize(nextLimit: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", nextLimit);
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="w-full max-w-sm">
          <MaterialTraceabilityQrSearch onFound={setDrillTarget} />
        </div>
        <MaterialTraceabilityExports params={filtersToParams(filters)} />
      </div>

      <MaterialTraceabilitySummaryCards summary={report.summary} />

      <MaterialTraceabilityFilters totalItems={report.meta.totalItems} materialOptions={materialOptions} />

      {lotFlow && filters.materialCode && (
        <MaterialTraceabilityLotFlow
          materialCode={filters.materialCode}
          flow={lotFlow}
          onOpenReceiving={(id) => setDrillTarget({ type: "receiving", id })}
          onOpenDisbursement={(id) => setDrillTarget({ type: "disbursement", id })}
        />
      )}

      <div
        role="group"
        aria-label="มุมมองรายการ"
        className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-2 p-1"
      >
        {(
          [
            { value: "", label: "รายการทั้งหมด", icon: ListIcon, count: null },
            { value: "RECEIVE", label: "รายการรับเข้า", icon: PackagePlus, count: report.summary.receivingCount },
            { value: "ISSUE", label: "รายการจ่ายออก", icon: PackageMinus, count: report.summary.disbursementCount },
          ] as const
        ).map((tab) => {
          const active = filters.transactionType === tab.value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => setTransactionType(tab.value)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                active ? "bg-surface font-semibold text-primary shadow-sm" : "text-fg-secondary hover:text-fg"
              }`}
            >
              <Icon className="size-4" />
              {tab.label}
              {tab.count !== null && (
                <span className="rounded-full bg-surface-2 px-1.5 text-xs tabular-nums text-fg-muted">
                  {tab.count.toLocaleString("th-TH")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <MaterialTraceabilityTable
        items={report.items}
        onOpenMainQr={(id) => setDrillTarget({ type: "main-qr", id })}
        onOpenSubQr={(id) => setDrillTarget({ type: "sub-qr", id })}
        onOpenReceiving={(id) => setDrillTarget({ type: "receiving", id })}
        onOpenDisbursement={(id) => setDrillTarget({ type: "disbursement", id })}
      />

      <DataTableFooter
        page={page}
        totalPages={totalPages}
        totalItems={report.meta.totalItems}
        itemLabel="รายการ"
        pageSize={limit}
        pageSizeOptions={[20, 50, 100, 200]}
        onPageSizeChange={changePageSize}
        onPageChange={goToPage}
        showPageNumbers
        className="rounded-lg border border-border"
        borderTop={false}
      />

      <MaterialTraceabilityDetailsDialog target={drillTarget} onOpenChange={setDrillTarget} />
    </div>
  );
}
