"use client";

import * as React from "react";
import { ChevronDown, ChevronRight, Waypoints, Workflow } from "lucide-react";
import { CENTER_SIZE, DiagramNode, NODE_SIZE, useRadialPositions } from "@/components/products/products-bom-diagram";
import { Badge } from "@/components/ui/badge";
import {
  DataTableEmpty,
  DataTableFooter,
  DataTableLineTabs,
  DataTableShell,
  DataTableStatusFilter,
  DataTableToolbar,
} from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BomOverview, BomOverviewOwner } from "@/lib/api/bom-overview";
import { cn } from "@/lib/utils";

type Scope = "products" | "materials";
type Status = "DRAFT" | "ACTIVE" | "INACTIVE";

const STATUS_LABEL: Record<Status, string> = { ACTIVE: "ใช้งาน", DRAFT: "ร่าง", INACTIVE: "ปิดใช้งาน" };
const statusVariant = (s: Status) => (s === "ACTIVE" ? "success" : s === "DRAFT" ? "warning" : "neutral");

/** The version that is in use (ACTIVE) if any, otherwise the newest one. */
function headline<T extends { status: Status }>(versions: T[]): T | undefined {
  return versions.find((v) => v.status === "ACTIVE") ?? versions[0];
}

function StatusChip({ label, versions }: { label: string; versions: Array<{ status: Status; version: string }> }) {
  const main = headline(versions);
  if (!main) return <Badge variant="neutral">{label} — ไม่มี</Badge>;
  return (
    <Badge variant={statusVariant(main.status)}>
      {label} {main.version} · {STATUS_LABEL[main.status]}
      {versions.length > 1 ? ` (+${versions.length - 1})` : ""}
    </Badge>
  );
}

function VersionTabs<T extends { id: string; version: string; status: Status }>({
  versions,
  value,
  onChange,
}: {
  versions: T[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex max-w-full flex-nowrap overflow-x-auto rounded-md border border-border bg-surface-2" role="tablist" aria-label="เวอร์ชัน">
      {versions.map((v) => (
        <button
          key={v.id}
          type="button"
          role="tab"
          aria-selected={value === v.id}
          onClick={() => onChange(v.id)}
          className={cn(
            "flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 border-r border-r-border px-3 text-xs font-medium last:border-r-0 focus-visible:outline-2 focus-visible:outline-ring",
            value === v.id ? "border-b-primary bg-primary-soft text-primary" : "border-b-transparent text-fg-secondary hover:bg-surface"
          )}
        >
          {v.version}
          <Badge variant={statusVariant(v.status)}>{STATUS_LABEL[v.status]}</Badge>
        </button>
      ))}
    </div>
  );
}

function BomDiagram({ owner, bom }: { owner: BomOverviewOwner; bom: BomOverviewOwner["boms"][number] }) {
  const positions = useRadialPositions(bom.items.length);
  if (bom.items.length === 0) return <p className="py-10 text-center text-sm text-fg-muted">ยังไม่มีรายการวัตถุดิบใน BOM นี้</p>;
  // Phones are too narrow for a square: use a taller box there so the fixed-size nodes and labels do not collide (lines stretch with it, percentages still line up).
  return (
    <div className="relative mx-auto h-[24rem] w-full max-w-md sm:aspect-square sm:h-auto">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {positions.map((pos, i) => (
          <line key={i} x1={50} y1={50} x2={pos.x} y2={pos.y} stroke="var(--border-strong)" strokeWidth={0.6} />
        ))}
      </svg>
      <DiagramNode
        center
        imagePath={owner.imagePath?.trim() || null}
        alt={owner.name}
        label={owner.name}
        sublabel={owner.code}
        size={CENTER_SIZE}
        x={50}
        y={50}
      />
      {bom.items.map((item, i) => (
        <DiagramNode
          key={`${item.code}-${i}`}
          imagePath={item.imagePath?.trim() || null}
          alt={item.name}
          label={item.name}
          sublabel={`${Number(item.quantity)} ${item.unit ?? ""}${item.isScrap ? " · เศษ" : ""}`}
          size={NODE_SIZE}
          x={positions[i].x}
          y={positions[i].y}
        />
      ))}
    </div>
  );
}

function WorkflowChain({ wf }: { wf: BomOverviewOwner["workflows"][number] }) {
  if (wf.steps.length === 0) return <p className="py-10 text-center text-sm text-fg-muted">ยังไม่มีขั้นตอนใน Workflow นี้</p>;
  return (
    <ol className="mx-auto flex max-w-sm flex-col">
      {wf.steps.map((s, idx) => (
        <li key={`${s.code}-${idx}`} className="relative flex items-center gap-3 pb-4 last:pb-0">
          {idx < wf.steps.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-border-strong" aria-hidden="true" />}
          <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-success bg-success-soft text-xs font-semibold text-success-fg">
            {idx + 1}
          </span>
          <div className="min-w-0 rounded-md border border-border bg-surface px-3 py-1.5">
            <p className="truncate text-sm font-medium text-fg">{s.name}</p>
            <p className="truncate text-xs text-fg-muted">{s.code}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function OwnerDetail({ owner }: { owner: BomOverviewOwner }) {
  const [bomId, setBomId] = React.useState(headline(owner.boms)?.id ?? "");
  const [wfId, setWfId] = React.useState(headline(owner.workflows)?.id ?? "");
  const bom = owner.boms.find((b) => b.id === bomId);
  const wf = owner.workflows.find((w) => w.id === wfId);
  return (
    <div className="grid gap-6 bg-surface-2/50 px-4 py-4 lg:grid-cols-2">
      <section aria-label="แผนภาพองค์ประกอบ" className="min-w-0 rounded-lg border border-border bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
            <Waypoints className="size-4 text-primary" aria-hidden="true" /> แผนภาพองค์ประกอบ — {owner.name}
          </h4>
          {owner.boms.length > 0 && <VersionTabs versions={owner.boms} value={bomId} onChange={setBomId} />}
        </div>
        {bom ? <BomDiagram owner={owner} bom={bom} /> : <p className="py-10 text-center text-sm text-fg-muted">ยังไม่มี BOM</p>}
      </section>
      <section aria-label="กระบวนการผลิต" className="min-w-0 rounded-lg border border-border bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
            <Workflow className="size-4 text-success" aria-hidden="true" /> กระบวนการผลิต
          </h4>
          {owner.workflows.length > 0 && <VersionTabs versions={owner.workflows} value={wfId} onChange={setWfId} />}
        </div>
        {wf ? <WorkflowChain wf={wf} /> : <p className="py-10 text-center text-sm text-fg-muted">ยังไม่มี Workflow</p>}
      </section>
    </div>
  );
}

export function BomOverviewClient({ overview }: { overview: BomOverview }) {
  const [scope, setScope] = React.useState<Scope>("products");
  const [query, setQuery] = React.useState("");
  const [only, setOnly] = React.useState<"all" | "both" | "missing">("all");
  const [openId, setOpenId] = React.useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const rows = overview[scope].filter((o) => {
    if (q && !o.code.toLowerCase().includes(q) && !o.name.toLowerCase().includes(q)) return false;
    const both = o.boms.length > 0 && o.workflows.length > 0;
    return only === "all" || (only === "both" ? both : !both);
  });

  const bothCount = overview[scope].filter((o) => o.boms.length > 0 && o.workflows.length > 0).length;
  const statusOptions = [
    { value: "both", label: "มีครบทั้งคู่", count: bothCount },
    { value: "missing", label: "ยังไม่ครบ", count: overview[scope].length - bothCount },
  ];
  const statusLabel = statusOptions.find((option) => option.value === only)?.label;
  const clearFilters = () => {
    setQuery("");
    setOnly("all");
  };

  return (
    <DataTableShell aria-label="รายการ BOM และ Workflow">
      <DataTableLineTabs<Scope>
        ariaLabel="ประเภท"
        borderTop={false}
        value={scope}
        onValueChange={(next) => {
          setScope(next);
          setOpenId(null);
        }}
        tabs={[
          { value: "products", label: "สินค้า", count: overview.products.length },
          { value: "materials", label: "วัสดุ", count: overview.materials.length },
        ]}
      />

      <DataTableToolbar
        chips={
          q || statusLabel ? (
            <div className="flex flex-wrap items-center gap-2">
              {q && <FilterChip label={`ค้นหา: "${query.trim()}"`} onRemove={() => setQuery("")} />}
              {statusLabel && <FilterChip label={`สถานะ: ${statusLabel}`} onRemove={() => setOnly("all")} />}
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-7 px-2 text-xs text-fg-muted">
                ล้างตัวกรองทั้งหมด
              </Button>
            </div>
          ) : null
        }
      >
        <SearchInput
          id="bom-overview-search"
          srLabel="ค้นหารายการ"
          placeholder="ค้นหารหัสหรือชื่อ"
          className="w-full sm:w-64"
          value={query}
          onChange={setQuery}
        />
        <DataTableStatusFilter
          value={only === "all" ? "" : only}
          onChange={(value) => setOnly((value || "all") as typeof only)}
          options={statusOptions}
          allCount={overview[scope].length}
        />
      </DataTableToolbar>

      {rows.length === 0 ? (
        <DataTableEmpty title="ไม่พบรายการ" description="ลองปรับคำค้นหาหรือตัวกรองความครบถ้วน" />
      ) : (
        <Table reorderable>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" aria-label="ขยาย" />
              <TableHead>รหัส</TableHead>
              <TableHead>ชื่อ</TableHead>
              <TableHead>BOM</TableHead>
              <TableHead>Workflow</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((o) => {
              const open = openId === o.id;
              return (
                <React.Fragment key={o.id}>
                  <TableRow className={cn(open && "bg-surface-2/60")}>
                    <TableCell className="py-2">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label={`${open ? "ซ่อน" : "ดู"}รายละเอียด ${o.code}`}
                        onClick={() => setOpenId(open ? null : o.id)}
                        className="rounded p-1 text-fg-muted hover:bg-surface-2 hover:text-fg"
                      >
                        {open ? (
                          <ChevronDown className="size-4" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap py-2 font-medium text-fg">
                      {o.code}
                      {!o.isActive && (
                        <Badge variant="neutral" className="ml-2">
                          ปิดใช้งาน
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-2 text-fg-secondary">{o.name}</TableCell>
                    <TableCell className="py-2">
                      <StatusChip label="BOM" versions={o.boms} />
                    </TableCell>
                    <TableCell className="py-2">
                      <StatusChip label="Workflow" versions={o.workflows} />
                    </TableCell>
                  </TableRow>
                  {open && (
                    <TableRow>
                      <TableCell colSpan={5} className="p-0 first:pl-0 last:pr-0">
                        <OwnerDetail owner={o} />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      )}
      <DataTableFooter
        shownCount={rows.length}
        totalItems={overview[scope].length}
        itemLabel="รายการ"
      />
    </DataTableShell>
  );
}
