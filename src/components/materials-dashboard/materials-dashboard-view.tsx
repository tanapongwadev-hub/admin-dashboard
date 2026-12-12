"use client";

import * as React from "react";
import { PageTitle } from "@/components/ui/page-title";
import Link from "next/link";
import {
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  Warehouse,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  MaterialInventoryItem,
  MaterialInventorySummary,
  MaterialStockStatus,
} from "@/lib/api/materials";
import type { MaterialReceiving, MaterialReceivingStatus } from "@/lib/api/materials-receiving";
import type { MaterialsOverview } from "@/lib/api/materials-dashboard";
import { cn } from "@/lib/utils";
import { MaterialsMovementOverview } from "./materials-movement-overview";

function formatCount(value: number) {
  return new Intl.NumberFormat("th-TH").format(value);
}

function formatQuantity(value: string) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(Number(value));
}

function formatThaiDate(value: string) {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}

function formatUpdatedDate(today: string) {
  return new Intl.DateTimeFormat("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).format(new Date(`${today}T00:00:00+07:00`));
}

// Bento tiles share one surface; list panels also keep the render-skipping class.
const TILE = "min-w-0 rounded-xl shadow-sm";
const LIST_TILE = `materials-dashboard-panel ${TILE} overflow-hidden`;

type QueueFilter = "all" | "out" | "low";

const stockStatusMeta: Record<MaterialStockStatus, { label: string; variant: "success" | "warning" | "danger" }> = {
  NORMAL: { label: "ปกติ", variant: "success" },
  LOW_STOCK: { label: "สต็อกต่ำ", variant: "warning" },
  OUT_OF_STOCK: { label: "หมดสต็อก", variant: "danger" },
};

const receivingStatusMeta: Record<MaterialReceivingStatus, { label: string; variant: "neutral" | "success" }> = {
  draft: { label: "ร่าง", variant: "neutral" },
  confirmed: { label: "ยืนยันแล้ว", variant: "success" },
  cancelled: { label: "ยกเลิก", variant: "neutral" },
};

function StockHealth({
  summary,
  materialTotal,
  canViewMaterials,
  className,
}: {
  summary: MaterialInventorySummary;
  materialTotal: number;
  canViewMaterials: boolean;
  className?: string;
}) {
  const actionable = summary.lowStock + summary.outOfStock;
  const share = (value: number) => (summary.total > 0 ? (value / summary.total) * 100 : 0);
  const healthyPercent = Math.round(share(summary.normal));
  const normalEnd = share(summary.normal);
  const lowEnd = normalEnd + share(summary.lowStock);
  const outEnd = lowEnd + share(summary.outOfStock);

  return (
    <Card className={cn(TILE, "flex flex-wrap items-center gap-6 p-6", className)}>
      <div
        className="flex size-44 shrink-0 items-center justify-center rounded-full"
        style={{
          background: `conic-gradient(var(--success) 0 ${normalEnd}%, var(--warning) ${normalEnd}% ${lowEnd}%, var(--danger) ${lowEnd}% ${outEnd}%, var(--surface-2) ${outEnd}% 100%)`,
        }}
        role="img"
        aria-label={`สต็อกปกติ ${summary.normal} รายการ สต็อกต่ำ ${summary.lowStock} รายการ หมดสต็อก ${summary.outOfStock} รายการ`}
      >
        <div className="flex size-36 flex-col items-center justify-center rounded-full bg-surface">
          <span className="text-4xl font-semibold tabular-nums text-fg">{healthyPercent}%</span>
          <span className="text-xs text-fg-muted">อยู่ในระดับปกติ</span>
        </div>
      </div>

      <div className="flex min-w-52 flex-1 flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold text-fg">ความพร้อมของวัตถุดิบ</h2>
          <p className="mt-1 text-sm text-fg-muted">
            วัดจากวัสดุเปิดใช้งาน {formatCount(materialTotal)} รายการ เทียบกับจุดสต็อกขั้นต่ำ
          </p>
        </div>
        <div className="divide-y divide-border">
          <HealthLegend
            label="ปกติ"
            value={summary.normal}
            dotClassName="bg-success"
            href={canViewMaterials ? "/materials/catalog?stockStatus=NORMAL" : undefined}
          />
          <HealthLegend
            label="สต็อกต่ำ"
            value={summary.lowStock}
            dotClassName="bg-warning"
            href={canViewMaterials ? "/materials/catalog?stockStatus=LOW_STOCK" : undefined}
          />
          <HealthLegend
            label="หมดสต็อก"
            value={summary.outOfStock}
            dotClassName="bg-danger"
            href={canViewMaterials ? "/materials/catalog?stockStatus=OUT_OF_STOCK" : undefined}
          />
        </div>
        <p className="text-sm font-medium text-fg-secondary">
          {actionable > 0 ? `${formatCount(actionable)} รายการต้องตรวจสอบ` : "สต็อกพร้อมสำหรับการผลิต"}
        </p>
      </div>
    </Card>
  );
}

function StatusTile({
  label,
  value,
  tone,
  pressed,
  onToggle,
  className,
}: {
  label: string;
  value: number;
  tone: string;
  pressed: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={cn(
        "flex min-h-32 flex-col justify-between gap-2 rounded-xl border-2 p-4 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        tone,
        pressed ? "border-current" : "border-transparent",
        className
      )}
    >
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-4xl font-semibold tabular-nums">{formatCount(value)}</span>
      <span className="text-xs">{pressed ? "กดอีกครั้งเพื่อแสดงทั้งหมด" : "กดเพื่อกรองคิวงาน"}</span>
    </button>
  );
}

// Confirmed documents for today; falls back to the whole range when the chosen
// range does not include today.
function MovementTile({
  kind,
  overview,
  today,
  className,
}: {
  kind: "receiving" | "disbursement";
  overview: MaterialsOverview | null;
  today: string;
  className?: string;
}) {
  const label = kind === "receiving" ? "รับเข้า" : "จ่ายออก";
  const allowed = !!overview?.access[kind];
  const day = overview?.daily.find((d) => d.date === today);
  const source = day ?? overview?.totals;
  const docs = kind === "receiving" ? source?.receivedDocs : source?.disbursedDocs;
  const qty = kind === "receiving" ? source?.receivedQty : source?.disbursedQty;

  return (
    <Card className={cn(TILE, "flex min-h-32 flex-col justify-between gap-2 p-4", className)}>
      <h2 className="text-sm font-semibold text-fg">{day || !overview ? `${label}วันนี้` : `${label}ในช่วงที่เลือก`}</h2>
      <p className={cn("text-4xl font-semibold tabular-nums", kind === "receiving" ? "text-success-fg" : "text-warning-fg")}>
        {allowed ? formatCount(docs ?? 0) : "—"}
        {allowed && <span className="ml-1.5 text-sm font-normal text-fg-muted">ใบ</span>}
      </p>
      <p className="text-xs text-fg-muted">
        {allowed ? `ยืนยันแล้ว · ปริมาณรวม ${formatCount(qty ?? 0)}` : "ไม่มีข้อมูลหรือไม่มีสิทธิ์ดู"}
      </p>
    </Card>
  );
}

function DraftTile({ totals, className }: { totals: MaterialsOverview["totals"]; className?: string }) {
  const count = totals.receivingDraft + totals.disbursementDraft;
  return (
    <Card className={cn(TILE, "flex flex-wrap items-center justify-between gap-3 bg-primary-soft p-5", className)}>
      <div>
        <h2 className="text-lg font-semibold text-fg">
          {count > 0 ? `เอกสารร่างรอยืนยัน ${formatCount(count)} ใบ` : "ไม่มีเอกสารร่างรอยืนยัน"}
        </h2>
        <p className="text-xs text-fg-secondary">ในช่วงเวลาที่เลือก · ยังไม่นับในยอดคงคลัง</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {totals.receivingDraft > 0 && (
          <Button asChild variant="outline">
            <Link href="/materials/receiving?status=draft">ร่างรับเข้า {formatCount(totals.receivingDraft)}</Link>
          </Button>
        )}
        {totals.disbursementDraft > 0 && (
          <Button asChild variant="outline">
            <Link href="/materials/disbursements?status=draft">ร่างจ่ายออก {formatCount(totals.disbursementDraft)}</Link>
          </Button>
        )}
      </div>
    </Card>
  );
}

function HealthLegend({
  label,
  value,
  dotClassName,
  href,
}: {
  label: string;
  value: number;
  dotClassName: string;
  href?: string;
}) {
  const inner = (
    <>
      <span className="flex items-center gap-2 text-sm text-fg-secondary">
        <span className={cn("size-2 shrink-0 rounded-full", dotClassName)} aria-hidden="true" />
        {label}
      </span>
      <span className="text-sm font-semibold tabular-nums text-fg">{formatCount(value)}</span>
    </>
  );
  const rowClassName = "flex min-h-9 items-center justify-between gap-3";

  if (!href) return <div className={rowClassName}>{inner}</div>;

  return (
    <Link
      href={href}
      className={cn(rowClassName, "transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11")}
    >
      {inner}
    </Link>
  );
}

function CriticalMaterialRow({ material, canOpen }: { material: MaterialInventoryItem; canOpen: boolean }) {
  const meta = stockStatusMeta[material.stockStatus];
  const content = (
    <>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate font-mono text-xs font-semibold text-primary">{material.code}</span>
          <Badge variant={meta.variant} dot>{meta.label}</Badge>
        </div>
        <p className="mt-1 truncate text-sm font-medium text-fg">{material.name}</p>
        <p className="mt-0.5 truncate text-xs text-fg-muted">
          {material.loadingPoint?.nameTh ?? "ยังไม่ระบุจุดจัดเก็บ"}
        </p>
      </div>
      <div className="flex items-end justify-between gap-4 sm:block sm:text-right">
        <p className="text-lg font-semibold tabular-nums text-fg">
          {formatQuantity(material.currentStock)}
          <span className="ml-1 text-xs font-normal text-fg-muted">{material.unit?.symbol ?? material.unit?.code ?? "หน่วย"}</span>
        </p>
        <p className="text-xs text-fg-muted">ขั้นต่ำ {formatQuantity(material.minimumStock)}</p>
      </div>
    </>
  );
  const rowClassName = "grid gap-3 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center";

  if (!canOpen) return <div className={rowClassName}>{content}</div>;

  return (
    <Link
      href={`/materials/catalog?search=${encodeURIComponent(material.code)}`}
      className={cn(
        rowClassName,
        "group transition-colors hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
      )}
    >
      {content}
    </Link>
  );
}

function CriticalMaterials({
  items,
  filter,
  total,
  onShowAll,
  canViewStock,
  canViewMaterials,
  className,
}: {
  items: MaterialInventoryItem[];
  filter: QueueFilter;
  total: number | null;
  onShowAll: () => void;
  canViewStock: boolean;
  canViewMaterials: boolean;
  className?: string;
}) {
  const hint =
    filter === "out"
      ? "เฉพาะรายการหมดสต็อก"
      : filter === "low"
        ? "เฉพาะรายการต่ำกว่าจุดขั้นต่ำ"
        : "หมดสต็อกก่อน แล้วตามด้วยรายการต่ำกว่าจุดขั้นต่ำ";

  return (
    <Card className={cn(LIST_TILE, className)}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-fg">คิววัตถุดิบที่ต้องดูแล</h2>
          <p className="mt-1 text-xs text-fg-muted" aria-live="polite">
            {hint}
            {total !== null && total > items.length && ` · แสดง ${formatCount(items.length)} จาก ${formatCount(total)} รายการ`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {filter !== "all" && (
            <Button type="button" variant="outline" size="sm" className="pointer-coarse:min-h-11" onClick={onShowAll}>
              แสดงทั้งหมด
            </Button>
          )}
          {canViewMaterials && (
            <Button asChild variant="link" size="sm" className="min-h-6 pointer-coarse:min-h-11">
              <Link href="/materials/catalog">ดูในทะเบียน</Link>
            </Button>
          )}
        </div>
      </header>

      {!canViewStock ? (
        <EmptyPanel icon={Warehouse} title="ไม่มีสิทธิ์ดูยอดคงเหลือ" description="ยังเปิดดูข้อมูลพื้นฐานวัตถุดิบได้จาก Material Master" />
      ) : items.length === 0 ? (
        <EmptyPanel
          icon={CheckCircle2}
          title={filter === "out" ? "ไม่มีรายการหมดสต็อก" : filter === "low" ? "ไม่มีรายการต่ำกว่าจุดขั้นต่ำ" : "ไม่มีรายการที่ต้องติดตาม"}
          description="วัสดุที่เปิดใช้งานอยู่ในเกณฑ์ที่กำหนด"
        />
      ) : (
        <div className="divide-y divide-border">
          {items.map((material) => (
            <CriticalMaterialRow key={material.id} material={material} canOpen={canViewMaterials} />
          ))}
        </div>
      )}
    </Card>
  );
}

function RecentReceiving({ items, total, className }: { items: MaterialReceiving[]; total: number | null; className?: string }) {
  return (
    <Card className={cn(LIST_TILE, className)}>
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-fg">รับเข้าล่าสุด</h2>
          <p className="mt-1 text-xs text-fg-muted">เอกสารและล็อตที่เคลื่อนไหวล่าสุด</p>
        </div>
        <Button asChild variant="link" size="sm" className="min-h-6 pointer-coarse:min-h-11">
          <Link href="/materials/receiving">ดูทั้งหมด</Link>
        </Button>
      </header>

      {items.length === 0 ? (
        <EmptyPanel icon={ClipboardList} title="ยังไม่มีรายการรับเข้า" description="รายการใหม่จะปรากฏที่นี่หลังเริ่มรับวัตถุดิบ" />
      ) : (
        <div className="divide-y divide-border">
          {items.map((receiving) => {
            const meta = receivingStatusMeta[receiving.status];
            return (
              <Link
                key={receiving.id}
                href={`/materials/receiving?search=${encodeURIComponent(receiving.internalLotNo)}`}
                className="group flex gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary" aria-hidden="true">
                  <PackageCheck className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-fg">{receiving.internalLotNo}</span>
                    <Badge variant={meta.variant} dot>{meta.label}</Badge>
                  </div>
                  <p className="mt-1 truncate text-sm text-fg">{receiving.material?.name ?? "ไม่พบข้อมูลวัสดุ"}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                    <span>รับเข้า {formatQuantity(receiving.receiveQuantity)} · {formatCount(receiving.packageCount)} กล่อง</span>
                    <span className="flex items-center gap-1"><Clock3 className="size-3" />{formatThaiDate(receiving.receiveDate)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {total !== null && (
        <footer className="border-t border-border bg-surface-2/45 px-5 py-3 text-xs text-fg-muted">
          เอกสารรับเข้าทั้งหมด <span className="font-semibold tabular-nums text-fg">{formatCount(total)}</span> รายการ
        </footer>
      )}
    </Card>
  );
}

function EmptyPanel({ icon: Icon, title, description }: { icon: typeof Warehouse; title: string; description: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-fg-muted" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <p className="mt-3 text-sm font-medium text-fg">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-fg-muted">{description}</p>
    </div>
  );
}

export function MaterialsDashboardView({
  inventorySummary,
  materialTotal,
  outOfStockMaterials,
  lowStockMaterials,
  recentReceivings,
  receivingTotal,
  overview,
  today,
  canViewMaterials,
  canViewStock,
  canViewReceiving,
  canViewDisbursement,
  canCreateReceiving,
}: {
  inventorySummary: MaterialInventorySummary | null;
  materialTotal: number;
  outOfStockMaterials: MaterialInventoryItem[];
  lowStockMaterials: MaterialInventoryItem[];
  recentReceivings: MaterialReceiving[];
  receivingTotal: number | null;
  overview: MaterialsOverview | null;
  today: string;
  canViewMaterials: boolean;
  canViewStock: boolean;
  canViewReceiving: boolean;
  canViewDisbursement: boolean;
  canCreateReceiving: boolean;
}) {
  const [filter, setFilter] = React.useState<QueueFilter>("all");
  const queue =
    filter === "out"
      ? outOfStockMaterials
      : filter === "low"
        ? lowStockMaterials
        : [...outOfStockMaterials, ...lowStockMaterials].slice(0, 6);
  const queueTotal = inventorySummary
    ? filter === "out"
      ? inventorySummary.outOfStock
      : filter === "low"
        ? inventorySummary.lowStock
        : inventorySummary.outOfStock + inventorySummary.lowStock
    : null;
  const toggle = (next: QueueFilter) => setFilter((current) => (current === next ? "all" : next));

  return (
    <div className="@container mx-auto flex w-full max-w-[1120px] flex-col gap-4">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <PageTitle>ภาพรวมวัตถุดิบ</PageTitle>
          <p className="mt-1.5 text-sm text-fg-muted">สถานะคลังและคิวงาน ณ {formatUpdatedDate(today)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canViewMaterials && (
            <Button asChild variant="outline">
              <Link href="/materials/catalog">
                <Boxes className="size-4" aria-hidden="true" />
                ทะเบียนวัสดุ
              </Link>
            </Button>
          )}
          {canViewDisbursement && (
            <Button asChild variant="outline">
              <Link href="/materials/disbursements">
                <PackageMinus className="size-4" aria-hidden="true" />
                จ่ายออกวัสดุ
              </Link>
            </Button>
          )}
          {canCreateReceiving && (
            <Button asChild>
              <Link href="/materials/receiving">
                <PackagePlus className="size-4" aria-hidden="true" />
                รับเข้าวัตถุดิบ
              </Link>
            </Button>
          )}
        </div>
      </header>

      <div className="grid min-w-0 grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-12">
        {inventorySummary ? (
          <>
            <StockHealth
              summary={inventorySummary}
              materialTotal={materialTotal}
              canViewMaterials={canViewMaterials}
              className="@xl:col-span-2 @4xl:col-span-6 @4xl:row-span-2"
            />
            <StatusTile
              label="หมดสต็อก"
              value={inventorySummary.outOfStock}
              tone="bg-danger-soft text-danger-fg"
              pressed={filter === "out"}
              onToggle={() => toggle("out")}
              className="@4xl:col-span-3"
            />
            <StatusTile
              label="ต่ำกว่าจุดขั้นต่ำ"
              value={inventorySummary.lowStock}
              tone="bg-warning-soft text-warning-fg"
              pressed={filter === "low"}
              onToggle={() => toggle("low")}
              className="@4xl:col-span-3"
            />
          </>
        ) : (
          <Card className={cn(TILE, "border-dashed p-6 @xl:col-span-2 @4xl:col-span-6")}>
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-info-soft text-info-fg" aria-hidden="true">
                <Warehouse className="size-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-fg">ภาพรวมสต็อกถูกจำกัดตามสิทธิ์</h2>
                <p className="mt-1 text-sm leading-6 text-fg-muted">
                  คุณยังดูและจัดการข้อมูลทะเบียนวัสดุได้ (ทั้งหมด {formatCount(materialTotal)} รายการ) แต่ยอดคงเหลือและรายการรับเข้าต้องได้รับสิทธิ์ดูงานรับเข้าวัสดุจากผู้ดูแลระบบ
                </p>
              </div>
            </div>
          </Card>
        )}
        <MovementTile kind="receiving" overview={overview} today={today} className="@4xl:col-span-3" />
        <MovementTile kind="disbursement" overview={overview} today={today} className="@4xl:col-span-3" />

        <CriticalMaterials
          items={queue}
          filter={filter}
          total={queueTotal}
          onShowAll={() => setFilter("all")}
          canViewStock={canViewStock}
          canViewMaterials={canViewMaterials}
          className={cn("@xl:col-span-2 @4xl:col-span-7", overview && "@4xl:row-span-2")}
        />
        {canViewReceiving ? (
          <RecentReceiving items={recentReceivings} total={receivingTotal} className="@xl:col-span-2 @4xl:col-span-5" />
        ) : (
          <Card className={cn(LIST_TILE, "@xl:col-span-2 @4xl:col-span-5")}>
            <header className="border-b border-border px-5 py-4">
              <h2 className="text-lg font-semibold text-fg">รับเข้าล่าสุด</h2>
              <p className="mt-1 text-xs text-fg-muted">เอกสารและล็อตที่เคลื่อนไหวล่าสุด</p>
            </header>
            <EmptyPanel
              icon={ClipboardList}
              title="ไม่มีสิทธิ์ดูรายการรับเข้า"
              description="ติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์ดูงานรับเข้าวัสดุและสถานะเอกสาร"
            />
          </Card>
        )}
        {overview && <DraftTile totals={overview.totals} className="self-start @xl:col-span-2 @4xl:col-span-5" />}
      </div>

      {overview && <MaterialsMovementOverview overview={overview} today={today} />}
    </div>
  );
}
