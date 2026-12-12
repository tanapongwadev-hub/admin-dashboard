"use client";

import * as React from "react";
import { useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import {
  ArrowUpDown,
  Boxes,
  ClipboardList,
  Clock3,
  Eye,
  Factory,
  GripVertical,
  ImageOff,
  Network,
  PackagePlus,
  Plus,
  Scissors,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DataTableEmpty,
  DataTableFooter,
  DataTableProgressBar,
  type DataTableTone,
} from "@/components/ui/data-table";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { MaterialPcBulkDeleteDialog } from "@/components/materials-pc/material-pc-bulk-delete-dialog";
import { MaterialPcImagePreview } from "@/components/materials-pc/material-pc-image-preview";
import type { ViewMode } from "@/hooks/use-view-mode";
import type {
  Material,
  PaginatedResult,
  StockBalance,
} from "@/lib/api/materials";
import type { CatalogTab, MaterialFlowMeta } from "@/lib/material-catalog-view";
import { cn, formatNumber } from "@/lib/utils";
import { groupMaterials, type MaterialGroup } from "@/lib/material-groups";
import {
  MaterialStatus,
  MaterialTypeTag,
  locationTypeLabel,
  getStockTone,
  getStockHealthLabel,
  supplierNames,
  shapeLabel,
  unitLabel,
  modelLabel,
  loadingPointLabel,
  processLineLabel,
  rawShapeMeta,
  MaterialThumbnail,
  getMaterialRowActions,
  MaterialActions,
  type MaterialCollectionProps,
  type MaterialRowProps,
} from "./material-pc-parts";
export {
  getStockTone,
  getStockHealthLabel,
  supplierNames,
  shapeLabel,
  unitLabel,
  modelLabel,
  deliveryLabel,
  materialTypeLabel,
  loadingPointLabel,
  processLineLabel,
  specificationLabel,
  descriptionLabel,
  getMaterialRowActions,
} from "./material-pc-parts";
export type { StockTone } from "./material-pc-parts";

function MaterialGroupHeading({ group }: { group: MaterialGroup }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
      <Network className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="break-all text-sm font-semibold text-fg">
        {group.main.code}
      </span>
      <span className="text-xs text-fg-secondary">
        {group.members.length > 1
          ? `Material main + sub · ${group.members.length} รายการ`
          : "Material"}
      </span>
    </div>
  );
}

// =====================================================================
// PHOTO HELPERS
// =====================================================================
function MaterialEditorialPhoto({
  material,
  onPreview,
}: {
  material: Pick<Material, "code" | "name" | "imagePath">;
  onPreview: (material: Material) => void;
}) {
  const imagePath = material.imagePath?.trim() || null;
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const canShowImage = imagePath !== null && failedPath !== imagePath;

  if (!canShowImage) {
    return (
      <span
        className="flex h-full w-full items-center justify-center rounded-[10px] bg-surface-2 text-fg-muted"
        role="img"
        aria-label={`ไม่มีรูปภาพสำหรับ ${material.name}`}
      >
        <ImageOff className="size-7" aria-hidden="true" />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onPreview(material as Material)}
      aria-label={`ดูรูปภาพเต็มของ ${material.name}`}
      className="relative block h-full w-full cursor-zoom-in overflow-hidden rounded-[10px] bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <Image
        src={imagePath}
        alt={`Material image: ${material.name}`}
        fill
        sizes="(min-width: 640px) 50vw, 100vw"
        className="object-contain p-3"
        onError={() => setFailedPath(imagePath)}
      />
    </button>
  );
}

function CardMeta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-r border-border px-3 py-2.5 last:border-r-0">
      <p className="mb-1 text-xs text-fg-muted">{label}</p>
      <p className="truncate font-medium text-fg-secondary" title={value}>
        {value}
      </p>
    </div>
  );
}

// =====================================================================
// CARD 1: NORMAL / GENERAL MATERIAL CARD
// =====================================================================
function MaterialEditorialCard({
  material,
  flowMeta,
  canViewBom,
  stockByMaterialId,
  canEdit,
  canDelete,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPreview,
}: MaterialRowProps) {
  const balance = stockByMaterialId?.[material.id];
  const quantity = balance ? Number(balance.quantity) : 0;
  const unit = material.unit?.nameTh || material.unit?.nameEn || material.unit?.code || "";
  const tone = getStockTone(quantity, Number(material.minimumStock));
  const health = getStockHealthLabel(tone);
  const receivable = isReceivable?.(material) !== false;
  const isInternal =
    flowMeta?.flow === "internal" || material.locationType === "internal";
  const isProcessed = flowMeta?.origin === "processed";

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-strong"
      role="group"
      aria-label={`บัตรแสดงวัสดุ ${material.name}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        <div className="absolute inset-2.5">
          <MaterialEditorialPhoto material={material} onPreview={onPreview} />
        </div>
        {flowMeta && (
          <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5">
            {flowMeta.flow === "raw" ? (
              <Badge variant="info">{rawShapeMeta(material.materialType).label}</Badge>
            ) : isInternal ? (
              <Badge variant="primary">ผลิตภายใน</Badge>
            ) : isProcessed ? (
              <Badge variant="info">หลังแปรรูป</Badge>
            ) : (
              <Badge variant="neutral">ซื้อเข้าตรง</Badge>
            )}
          </div>
        )}
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          {material.type && material.type !== "PC" && (
            <MaterialTypeTag material={material} />
          )}
          <MaterialStatus material={material} />
          <RowActionsMenu
            itemLabel={material.name}
            actions={getMaterialRowActions(material, canEdit, canDelete, {
              onEdit,
              onToggleStatus,
              onProcess,
              flowMeta,
              isReceivable,
              onViewReceivingHistory,
              onViewDisbursementHistory,
              onViewBomUsage,
              onDeletePermanent,
              onPrintQr,
            })}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-2 pt-3.5">
        <p className="mb-1 font-mono text-[13px] font-semibold leading-none tracking-[0.04em] text-primary">
          {material.code}
        </p>
        <h2
          className="mb-1 truncate text-base font-semibold leading-snug text-fg"
          title={material.name}
        >
          {material.name}
        </h2>
        <p className="truncate text-xs text-fg-secondary">
          {isProcessed && flowMeta?.sourceRawMaterial
            ? `แปรรูปจาก ${flowMeta.sourceRawMaterial.code}${flowMeta.sourceRawMaterial.ratio ? ` (1 → ${formatNumber(flowMeta.sourceRawMaterial.ratio)})` : ""}`
            : isInternal
              ? `ที่ตั้ง: ภายใน${canViewBom ? (flowMeta?.hasBom ? " · ผูก BOM แล้ว" : " · รอผูก BOM") : ""}`
              : `${material.materialType}${material.packingQuantity ? ` · บรรจุ ${formatNumber(material.packingQuantity)}/กล่อง` : ""}`}
        </p>
        {!flowMeta && (
          <p className="mt-1 text-xs text-fg-secondary">
            ที่ตั้งวัสดุ: {locationTypeLabel(material)}
          </p>
        )}
      </div>

      {stockByMaterialId && (
        <div className="flex items-end justify-between gap-3 px-4 pb-3">
          <div className="min-w-0">
            <span
              className={cn(
                "text-xs font-semibold uppercase leading-none tracking-[0.08em]",
                tone === "warning"
                  ? "text-warning-fg"
                  : tone === "muted"
                    ? "text-danger-fg"
                    : "text-primary",
              )}
            >
              คงเหลือ
            </span>
            <div className="mt-1.5">
              <span
                className={cn(
                  "text-2xl font-bold leading-none tracking-tight tabular-nums",
                  tone === "warning"
                    ? "text-warning-fg"
                    : tone === "muted"
                      ? "text-danger-fg"
                      : "text-fg",
                )}
              >
                {formatNumber(quantity)}
              </span>
              {unit && (
                <span className="ml-1.5 text-sm font-medium text-fg-secondary">
                  {unit}
                </span>
              )}
            </div>
          </div>
          <Badge variant={health.variant} dot>
            {health.label}
          </Badge>
        </div>
      )}

      {(() => {
        const meta = [
          {
            label: "ขั้นต่ำ",
            value: `${formatNumber(Number(material.minimumStock))} ${unitLabel(material)}`,
          },
          { label: "จุดขึ้นสินค้า", value: loadingPointLabel(material) },
          { label: "สายการผลิต", value: processLineLabel(material) },
        ].filter((item, index) => index === 0 || item.value !== "—");
        return (
          <div
            className={cn(
              "grid border-t border-border bg-surface-2/40 text-xs",
              meta.length === 3
                ? "grid-cols-3"
                : meta.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-1",
            )}
          >
            {meta.map((item) => (
              <CardMeta key={item.label} label={item.label} value={item.value} />
            ))}
          </div>
        );
      })()}

      <div className="flex gap-2 border-t border-border px-4 py-3">
        {receivable ? (
          <Button
            variant="secondary"
            size="sm"
            className="min-w-0 flex-1 px-2"
            onClick={() => onReceive(material)}
          >
            <PackagePlus className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 truncate">รับเข้า</span>
          </Button>
        ) : isProcessed && onProcess ? (
          <Button
            variant="secondary"
            size="sm"
            className="min-w-0 flex-1 px-2"
            onClick={() => onProcess(material)}
          >
            <Scissors className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 truncate">แปรรูป</span>
          </Button>
        ) : isInternal ? (
          <Button
            variant="secondary"
            size="sm"
            className="min-w-0 flex-1 px-2"
            onClick={() => onReceive(material)}
          >
            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 truncate">แผนผลิต</span>
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          className="min-w-0 flex-1 px-2"
          onClick={() => onViewDetails(material)}
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 truncate">รายละเอียด</span>
        </Button>
      </div>
    </article>
  );
}

// =====================================================================
// CARD 2: PIPE / SHEET / COIL TRANSFORMATION PIPELINE CARD
// Shows Raw Source -> Conversion Ratio -> Destination PCS Output in one
// cohesive dual-stage card so operators see both stocks side-by-side.
// =====================================================================
function MaterialRawPipelineCard({
  material,
  flowMeta,
  stockByMaterialId,
  canEdit,
  canDelete,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPreview,
}: MaterialRowProps) {
  const shape = rawShapeMeta(material.materialType);
  const rawBalance = stockByMaterialId?.[material.id];
  const rawQty = rawBalance ? Number(rawBalance.quantity) : 0;
  const rawHealth = getStockHealthLabel(
    getStockTone(rawQty, Number(material.minimumStock)),
  );

  const output = flowMeta?.outputMaterial ?? null;
  const outputRef = output ?? material.processingMaterial ?? null;
  const outBalance =
    outputRef && stockByMaterialId ? stockByMaterialId[outputRef.id] : undefined;
  const outQty = outBalance ? Number(outBalance.quantity) : 0;
  const outMin = output ? Number(output.minimumStock) : 0;
  const outHealth = getStockHealthLabel(getStockTone(outQty, outMin));
  const packing = outputRef?.packingQuantity ?? null;

  return (
    <article
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-strong"
      role="group"
      aria-label={`คู่แปรรูปวัตถุดิบ ${material.code}`}
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Badge variant="info">{shape.label}</Badge>
          {material.type && material.type !== "PC" && (
            <MaterialTypeTag material={material} />
          )}
          <MaterialStatus material={material} />
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
            <Scissors className="size-3" aria-hidden="true" />
            {material.ratio
              ? `1 ${shape.unitTh} → ${formatNumber(material.ratio)} ชิ้น`
              : "ยังไม่ตั้งอัตราตัด"}
            {packing ? ` · ${formatNumber(packing)}/กล่อง` : ""}
          </span>
          <RowActionsMenu
            itemLabel={material.name}
            actions={getMaterialRowActions(material, canEdit, canDelete, {
              onEdit,
              onToggleStatus,
              onViewDetails,
              onReceive,
              onProcess,
              flowMeta,
              isReceivable,
              onViewReceivingHistory,
              onViewDisbursementHistory,
              onViewBomUsage,
              onDeletePermanent,
              onPrintQr,
            })}
          />
        </div>
      </div>

      {/* Two-Stage Body: Source -> Output */}
      <div className="grid flex-1 grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {/* Stage 1: Raw Source */}
        <div className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-start gap-3">
            <MaterialThumbnail material={material} onPreview={onPreview} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                1. วัตถุดิบต้นทาง ({shape.shortTh})
              </p>
              <button
                type="button"
                onClick={() => onViewDetails(material)}
                className="mt-0.5 block truncate font-mono text-xs font-semibold text-primary hover:underline"
              >
                {material.code}
              </button>
              <p className="truncate text-sm font-semibold text-fg" title={material.name}>
                {material.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-fg-muted" title={supplierNames(material)}>
                ซัพฯ: {supplierNames(material)}
              </p>
            </div>
          </div>

          {stockByMaterialId && (
            <div className="flex items-end justify-between rounded-lg border border-border bg-surface-2/40 px-3 py-2">
              <div>
                <p className="text-xs text-fg-muted">สต็อกต้นทาง</p>
                <p className="text-lg font-bold tabular-nums text-fg">
                  {formatNumber(rawQty)}{" "}
                  <span className="text-xs font-normal text-fg-secondary">
                    {shape.unitTh}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <Badge variant={rawHealth.variant} dot>
                  {rawHealth.label}
                </Badge>
                <p className="mt-0.5 text-xs text-fg-muted">
                  ขั้นต่ำ {formatNumber(Number(material.minimumStock))}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Stage 2: Processed PCS Output */}
        <div className="flex flex-col justify-between gap-3 bg-surface-2/20 p-4">
          {outputRef ? (
            <>
              <div className="flex items-start gap-3">
                <MaterialThumbnail
                  material={{
                    code: outputRef.code,
                    name: outputRef.name,
                    imagePath: outputRef.imagePath ?? null,
                  }}
                  onPreview={onPreview}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    2. ชิ้นงานหลังแปรรูป (PCS)
                  </p>
                  {output ? (
                    <button
                      type="button"
                      onClick={() => onViewDetails(output)}
                      className="mt-0.5 block truncate font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {outputRef.code}
                    </button>
                  ) : (
                    <p className="mt-0.5 truncate font-mono text-xs font-semibold text-primary">
                      {outputRef.code}
                    </p>
                  )}
                  <p
                    className="truncate text-sm font-semibold text-fg"
                    title={outputRef.name}
                  >
                    {outputRef.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-fg-muted">
                    {outputRef.processLineName
                      ? `สายผลิต: ${outputRef.processLineName}`
                      : packing
                        ? `บรรจุ ${formatNumber(packing)} ชิ้น/กล่อง`
                        : "ชิ้นงานพร้อมเข้าผลิต"}
                  </p>
                </div>
              </div>

              {stockByMaterialId && (
                <div className="flex items-end justify-between rounded-lg border border-border bg-surface px-3 py-2">
                  <div>
                    <p className="text-xs text-fg-muted">สต็อกชิ้นงาน</p>
                    <p className="text-lg font-bold tabular-nums text-fg">
                      {formatNumber(outQty)}{" "}
                      <span className="text-xs font-normal text-fg-secondary">
                        {output ? unitLabel(output) : "ชิ้น"}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={outHealth.variant} dot>
                      {outHealth.label}
                    </Badge>
                    {output && (
                      <p className="mt-0.5 text-xs text-fg-muted">
                        ขั้นต่ำ {formatNumber(outMin)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
              <Scissors className="size-5 text-fg-muted" aria-hidden="true" />
              <p className="mt-1.5 text-xs font-medium text-fg">
                ยังไม่ผูกชิ้นงานหลังแปรรูป
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(material)}
                  className="mt-1 text-xs font-medium text-primary hover:underline"
                >
                  แก้ไขเพื่อผูกชิ้นงานปลายทาง →
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-2.5">
        {isReceivable?.(material) !== false && (
          <Button
            variant="secondary"
            size="sm"
            className="min-w-0 flex-1 px-2"
            onClick={() => onReceive(material)}
          >
            <PackagePlus className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">รับเข้าต้นทาง</span>
          </Button>
        )}
        {onProcess && (
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 flex-1 px-2 text-primary"
            onClick={() => onProcess(material)}
          >
            <Scissors className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">ไปแปรรูป</span>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="min-w-0 px-2.5"
          onClick={() => onViewDetails(material)}
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">รายละเอียดคู่</span>
        </Button>
      </div>
    </article>
  );
}

// =====================================================================
// CARD 3: INTERNAL / IN-HOUSE BOM MATERIAL CARD
// =====================================================================
function MaterialInternalCard({
  material,
  flowMeta,
  canViewBom,
  stockByMaterialId,
  canEdit,
  canDelete,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPreview,
}: MaterialRowProps) {
  const balance = stockByMaterialId?.[material.id];
  const quantity = balance ? Number(balance.quantity) : 0;
  const unit = unitLabel(material);
  const tone = getStockTone(quantity, Number(material.minimumStock));
  const health = getStockHealthLabel(tone);
  const hasBom = flowMeta?.hasBom ?? false;

  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-strong"
      role="group"
      aria-label={`บัตรวัสดุภายใน ${material.name}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-border bg-surface-2/50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="primary">
            <Factory className="mr-1 size-3" aria-hidden="true" />
            วัสดุภายใน
          </Badge>
          {canViewBom && (
            <Badge variant={hasBom ? "success" : "warning"}>
              {hasBom ? "ผูก BOM แล้ว" : "ยังไม่ผูก BOM"}
            </Badge>
          )}
          {material.type && material.type !== "PC" && (
            <MaterialTypeTag material={material} />
          )}
        </div>
        <div className="flex items-center gap-1">
          <MaterialStatus material={material} />
          <RowActionsMenu
            itemLabel={material.name}
            actions={getMaterialRowActions(material, canEdit, canDelete, {
              onEdit,
              onToggleStatus,
              flowMeta,
              isReceivable,
              onViewReceivingHistory,
              onViewDisbursementHistory,
              onViewBomUsage,
              onDeletePermanent,
              onPrintQr,
            })}
          />
        </div>
      </div>

      <div className="flex flex-1 items-start gap-3.5 p-4">
        <MaterialThumbnail material={material} onPreview={onPreview} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold text-primary">
            {material.code}
          </p>
          <h2
            className="mt-0.5 truncate text-base font-semibold text-fg"
            title={material.name}
          >
            {material.name}
          </h2>
          <p className="mt-1 text-xs text-fg-muted">
            {material.packingQuantity
              ? `บรรจุ ${formatNumber(material.packingQuantity)} ${unit !== "—" ? unit : ""}/กล่อง`
              : "ยังไม่ระบุจำนวนต่อกล่อง"}
          </p>
        </div>
      </div>

      {stockByMaterialId && (
        <div className="mx-4 mb-3 flex items-end justify-between rounded-lg border border-border bg-surface-2/40 px-3.5 py-2.5">
          <div>
            <p className="text-xs text-fg-muted">คงเหลือพร้อมเบิกผลิต</p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-fg">
              {formatNumber(quantity)}{" "}
              <span className="text-xs font-medium text-fg-secondary">
                {unit !== "—" ? unit : ""}
              </span>
            </p>
          </div>
          <div className="text-right">
            <Badge variant={health.variant} dot>
              {health.label}
            </Badge>
            <p className="mt-1 text-xs text-fg-muted">
              ขั้นต่ำ {formatNumber(Number(material.minimumStock))}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 border-t border-border bg-surface-2/30 text-xs">
        <CardMeta label="สายการผลิต" value={processLineLabel(material)} />
        <CardMeta label="จุดจัดเก็บ" value={loadingPointLabel(material)} />
      </div>

      <div className="flex gap-2 border-t border-border px-4 py-2.5">
        <Button
          variant="secondary"
          size="sm"
          className="min-w-0 flex-1 px-2"
          onClick={() => onReceive(material)}
        >
          <ClipboardList className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">แผนผลิตภายใน</span>
        </Button>
        {canViewBom && (
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 px-2.5"
            onClick={() => onViewBomUsage(material)}
          >
            <Network className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">BOM</span>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="min-w-0 px-2.5"
          onClick={() => onViewDetails(material)}
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
        </Button>
      </div>
    </article>
  );
}

// =====================================================================
// COMPACT LIST ROW (view === "list")
// =====================================================================
function MaterialListPhoto({
  material,
  onPreview,
}: {
  material: Material;
  onPreview: (material: Material) => void;
}) {
  const imagePath = material.imagePath?.trim() || null;
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const canShowImage = imagePath !== null && failedPath !== imagePath;

  if (!canShowImage) {
    return (
      <span
        className="flex h-full w-full items-center justify-center bg-surface-2 text-fg-muted"
        role="img"
        aria-label={`ไม่มีรูปภาพสำหรับ ${material.name}`}
      >
        <ImageOff className="size-4" aria-hidden="true" />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onPreview(material)}
      aria-label={`ดูรูปภาพเต็มของ ${material.name}`}
      className="relative block h-full w-full cursor-zoom-in overflow-hidden bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
    >
      <Image
        src={imagePath}
        alt={`Material image: ${material.name}`}
        fill
        sizes="56px"
        className="object-cover"
        onError={() => setFailedPath(imagePath)}
      />
    </button>
  );
}

function MaterialListItem({
  material,
  flowMeta,
  stockByMaterialId,
  canEdit,
  canDelete,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPreview,
}: MaterialRowProps) {
  const balance = stockByMaterialId?.[material.id];
  const quantity = balance ? Number(balance.quantity) : 0;
  const unit = material.unit?.nameTh || material.unit?.nameEn || material.unit?.code || "";
  const tone = getStockTone(quantity, Number(material.minimumStock));
  const health = getStockHealthLabel(tone);

  return (
    <article
      className={cn(
        "group grid grid-cols-[44px_1fr_auto] items-center gap-3 rounded-lg border bg-surface px-3 py-2.5 transition-colors hover:border-border-strong sm:grid-cols-[56px_1fr_auto] sm:gap-4 sm:px-4 sm:py-3",
        material.isActive ? "border-border" : "border-border opacity-70",
        tone === "warning" && "border-warning/40",
      )}
      role="group"
      aria-label={`รายการวัสดุ ${material.name}`}
    >
      <div className="h-11 w-11 overflow-hidden rounded-md border border-border sm:h-14 sm:w-14 sm:rounded-lg">
        <MaterialListPhoto material={material} onPreview={onPreview} />
      </div>

      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[13px] leading-none text-fg-muted">
            {material.code}
          </span>
          {material.type && material.type !== "PC" && (
            <MaterialTypeTag material={material} />
          )}
          <MaterialStatus material={material} />
          {stockByMaterialId && quantity >= 0 && (
            <Badge variant={health.variant}>{health.label}</Badge>
          )}
        </div>
        <h2
          className="mb-1 truncate text-lg font-semibold leading-tight text-fg"
          title={material.name}
        >
          {material.name}
        </h2>
        <p className="mb-1 text-xs text-fg-secondary">
          ที่ตั้งวัสดุ: {locationTypeLabel(material)}
        </p>
        <div className="flex items-center gap-2 truncate text-xs leading-tight text-fg-secondary sm:gap-2.5">
          <span className="truncate">{shapeLabel(material)}</span>
          <span aria-hidden="true" className="text-border-strong">
            ·
          </span>
          <span className="truncate">{modelLabel(material)}</span>
          <span
            aria-hidden="true"
            className="hidden text-border-strong sm:inline"
          >
            ·
          </span>
          <span
            className="hidden truncate sm:inline"
            title={supplierNames(material)}
          >
            {supplierNames(material)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {stockByMaterialId && (
          <div className="min-w-[68px] text-right">
            <p className="mb-0.5 text-xs uppercase leading-none tracking-[0.08em] text-fg-muted">
              คงเหลือ
            </p>
            <p
              className={cn(
                "text-lg font-bold leading-none tracking-[-0.01em] tabular-nums sm:text-xl",
                tone === "muted"
                  ? "text-fg-muted"
                  : tone === "warning"
                    ? "text-warning"
                    : "text-fg",
              )}
            >
              {formatNumber(quantity)}
              {unit && (
                <span className="ml-1 text-xs font-medium text-fg-muted sm:text-xs">
                  {unit}
                </span>
              )}
            </p>
          </div>
        )}
        <RowActionsMenu
          itemLabel={material.name}
          actions={getMaterialRowActions(material, canEdit, canDelete, {
            onEdit,
            onToggleStatus,
            onViewDetails,
            onReceive,
            onProcess,
            flowMeta,
            isReceivable,
            onViewReceivingHistory,
            onViewDisbursementHistory,
            onViewBomUsage,
            onDeletePermanent,
            onPrintQr,
          })}
        />
      </div>
    </article>
  );
}

// =====================================================================
// ARCHETYPE-AWARE TABLE VIEW
// Customizes columns to match the physical reality of:
//  - `raw`      : Source Stock -> Cut Ratio -> Destination PCS Stock
//  - `internal` : BOM Status -> Process Line/Storage -> Stock -> Production Plan
//  - `normal` / `all` : Origin/Supplier -> Packing/Storage -> Stock -> Context Action
// =====================================================================
export interface CatalogFooterProps {
  page: number;
  totalPages: number;
  totalItems: number;
  limit: number;
  unitWord: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (limit: string) => void;
  note?: ReactNode;
}

function StockProgressCell({
  quantity,
  minimumStock,
  unit,
  className = "min-w-40",
}: {
  quantity: number;
  minimumStock: number;
  unit: string;
  className?: string;
}) {
  const tone = getStockTone(quantity, minimumStock);
  const barTone: DataTableTone =
    tone === "muted" ? "danger" : tone === "warning" ? "warning" : "success";
  const pct =
    quantity <= 0
      ? 0
      : minimumStock > 0
        ? Math.min(100, Math.round((quantity / minimumStock) * 100))
        : 100;
  const displayUnit = unit && unit !== "—" ? ` ${unit}` : "";
  return (
    <DataTableProgressBar
      tone={barTone}
      percent={pct}
      label={
        <>
          <span className="text-sm font-semibold text-fg">
            {formatNumber(quantity)}
          </span>
          <span className="font-normal text-fg-muted">
            {displayUnit}
            {minimumStock > 0 ? ` / ขั้นต่ำ ${formatNumber(minimumStock)}` : ""}
          </span>
        </>
      }
      className={className}
      showPercent={false}
    />
  );
}

export type MaterialColumnKey =
  | "material"
  | "flow"
  | "status"
  | "next"
  | "place"
  | "received"
  | "level";

export const DEFAULT_MATERIAL_COLUMNS: MaterialColumnKey[] = [
  "material",
  "flow",
  "status",
  "next",
  "place",
  "received",
  "level",
];

// Columns that only exist when the user may see stock balances.
const STOCK_ONLY_COLUMNS: MaterialColumnKey[] = ["status", "level"];

const COLUMN_CLASS: Record<MaterialColumnKey, string> = {
  material: "min-w-44",
  flow: "min-w-36",
  status: "w-24",
  next: "w-24",
  place: "min-w-28",
  received: "w-32",
  level: "min-w-28",
};

const NEXT_STEP_TONE: Record<"muted" | "warning" | "primary", string> = {
  muted: "text-danger-fg",
  warning: "text-warning-fg",
  primary: "text-primary",
};

const CODE_LINK =
  "rounded-sm font-mono font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function CellLines({
  top,
  bottom,
  width = "max-w-40",
  wrap = false,
}: {
  top: ReactNode;
  bottom?: ReactNode;
  width?: string;
  /** Wrap instead of truncating when every part of the text matters. */
  wrap?: boolean;
}) {
  // Truncated text keeps a tooltip so the full value stays reachable.
  const clip = wrap ? "break-words" : "truncate";
  return (
    <div className="min-w-0">
      <div className={cn(clip, "text-sm font-medium text-fg", width)} title={typeof top === "string" ? top : undefined}>
        {top}
      </div>
      {bottom && (
        <div className={cn(clip, "text-xs text-fg-muted", width)} title={typeof bottom === "string" ? bottom : undefined}>
          {bottom}
        </div>
      )}
    </div>
  );
}

function MaterialPcSelectableTable({
  materials,
  mode = "all",
  flowById,
  embedded = false,
  collectionHeader,
  stockByMaterialId,
  canEdit,
  canDelete,
  canViewBom,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPreview,
  footerProps,
  columnOrder = DEFAULT_MATERIAL_COLUMNS,
  onColumnOrderChange,
}: Omit<MaterialCollectionProps, "view"> & {
  onPreview: (material: Material) => void;
  footerProps?: CatalogFooterProps;
  columnOrder?: MaterialColumnKey[];
  onColumnOrderChange?: (next: MaterialColumnKey[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const draggedColumn = React.useRef<MaterialColumnKey | null>(null);
  const router = useRouter();
  const allSelected = materials.length > 0 && selected.size === materials.length;
  const someSelected = selected.size > 0 && !allSelected;
  const columns = columnOrder.filter(
    (key) => stockByMaterialId || !STOCK_ONLY_COLUMNS.includes(key),
  );

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(materials.map((m) => m.id)) : new Set());
  }
  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function moveColumn(from: MaterialColumnKey, to: MaterialColumnKey) {
    if (from === to || !onColumnOrderChange) return;
    const target = columnOrder.indexOf(to);
    const next = columnOrder.filter((key) => key !== from);
    next.splice(target, 0, from);
    onColumnOrderChange(next);
  }

  function handleGripKey(
    event: React.KeyboardEvent<HTMLButtonElement>,
    key: MaterialColumnKey,
  ) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const neighbour = columns[columns.indexOf(key) + (event.key === "ArrowLeft" ? -1 : 1)];
    if (!neighbour) return;
    const grip = event.currentTarget;
    moveColumn(key, neighbour);
    // Reordering moves the header in the DOM, which can drop keyboard focus.
    requestAnimationFrame(() => grip.focus());
  }

  const columnLabel: Record<MaterialColumnKey, string> = {
    material: "วัสดุ",
    flow: "การไหลของสต็อก",
    status: "สถานะ",
    next: "งานถัดไป",
    place: "จัดเก็บ",
    received: stockByMaterialId ? "รับเข้าล่าสุด" : "สร้าง / แก้ไข",
    level: "ระดับสต็อก",
  };

  function headerContent(key: MaterialColumnKey): ReactNode {
    if (key === "material") {
      return (
        <span className="flex items-center gap-2">
          <SortableButton label={mode === "raw" ? "รหัสต้นทาง" : "รหัส"} field="code" />
          <span className="text-border-strong" aria-hidden="true">
            /
          </span>
          <SortableButton label="ชื่อ" field="name" />
        </span>
      );
    }
    if (key === "level") return <SortableButton label={columnLabel.level} field="currentStock" />;
    if (key === "received") {
      return (
        <SortableButton
          label={columnLabel.received}
          field={stockByMaterialId ? "lastReceivedAt" : "createdAt"}
        />
      );
    }
    return <span className="whitespace-nowrap">{columnLabel[key]}</span>;
  }

  function cellContent(key: MaterialColumnKey, material: Material): ReactNode {
    const flowMeta = flowById?.get(material.id);
    const balance = stockByMaterialId?.[material.id];
    const quantity = balance ? Number(balance.quantity) : 0;
    const tone = stockByMaterialId
      ? getStockTone(quantity, Number(material.minimumStock))
      : "primary";
    const shape = rawShapeMeta(material.materialType);
    const isRaw = flowMeta?.flow === "raw";
    const isInternal =
      flowMeta?.flow === "internal" || material.locationType === "internal";

    switch (key) {
      case "material":
        return (
          <div className="flex items-center gap-3">
            <MaterialThumbnail material={material} onPreview={onPreview} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onViewDetails(material)}
                  className={cn(CODE_LINK, "break-all text-left text-[13px]")}
                  aria-label={`ดูรายละเอียดวัสดุ ${material.code}`}
                >
                  {material.code}
                </button>
                {isRaw && <Badge variant="info">{shape.label}</Badge>}
                {material.type && material.type !== "PC" && (
                  <MaterialTypeTag material={material} />
                )}
                {!material.isActive && <Badge variant="neutral">ไม่ใช้งาน</Badge>}
              </div>
              <p className="max-w-36 truncate text-xs text-fg-muted" title={material.name}>
                {material.name}
              </p>
            </div>
          </div>
        );

      case "flow": {
        if (isRaw) {
          const output = flowMeta?.outputMaterial ?? null;
          const outputRef = output ?? material.processingMaterial ?? null;
          if (!outputRef) return <Badge variant="warning">ยังไม่ผูกชิ้นงานปลายทาง</Badge>;
          const outputBalance = stockByMaterialId?.[outputRef.id];
          return (
            <CellLines
              wrap
              top={
                <>
                  แปรรูปเป็น{" "}
                  {output ? (
                    <button type="button" onClick={() => onViewDetails(output)} className={CODE_LINK}>
                      {outputRef.code}
                    </button>
                  ) : (
                    <span className="font-mono text-primary">{outputRef.code}</span>
                  )}
                </>
              }
              bottom={[
                material.ratio ? `1 ${shape.unitTh} → ${formatNumber(material.ratio)} ชิ้น` : null,
                stockByMaterialId
                  ? `ชิ้นงานคงเหลือ ${formatNumber(Number(outputBalance?.quantity ?? 0))}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          );
        }
        if (flowMeta?.flow === "internal") {
          return (
            <CellLines
              top="ผลิตภายใน"
              bottom={
                canViewBom
                  ? flowMeta.hasBom
                    ? "ผูก BOM แล้ว"
                    : "ยังไม่ผูก BOM"
                  : "เติมสต็อกจากใบสั่งผลิตภายใน"
              }
            />
          );
        }
        if (flowMeta?.origin === "processed") {
          const source = flowMeta.sourceRawMaterial;
          return (
            <CellLines
              top="หลังแปรรูป"
              bottom={
                source ? (
                  <>
                    จาก{" "}
                    <button type="button" onClick={() => onViewDetails(source)} className={CODE_LINK}>
                      {source.code}
                    </button>
                  </>
                ) : (
                  "สต็อกจากเมนูแปรรูปวัตถุดิบ"
                )
              }
            />
          );
        }
        return (
          <CellLines
            top="ซื้อเข้าตรง"
            bottom={
              material.packingQuantity
                ? `${formatNumber(material.packingQuantity)} / กล่อง`
                : undefined
            }
          />
        );
      }

      case "status": {
        const health = getStockHealthLabel(tone);
        return (
          <Badge variant={health.variant} dot className="whitespace-nowrap">
            {health.label}
          </Badge>
        );
      }

      case "next": {
        if (!material.isActive) return <span className="text-xs text-fg-muted">—</span>;
        const receivable = isReceivable ? isReceivable(material) : true;
        const processable = !!onProcess && (isRaw || flowMeta?.origin === "processed");
        // A raw source with enough stock is ready to cut; otherwise restock first.
        const step = isInternal && !receivable
          ? { label: "แผนผลิต", icon: ClipboardList, run: onReceive }
          : processable && (!receivable || (isRaw && tone === "primary"))
            ? { label: "แปรรูป", icon: Scissors, run: onProcess! }
            : receivable
              ? { label: "รับเข้า", icon: Plus, run: onReceive }
              : null;
        if (!step) return <span className="text-xs text-fg-muted">—</span>;
        const Icon = step.icon;
        return (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={cn("h-8 gap-1.5 whitespace-nowrap px-2 font-semibold", NEXT_STEP_TONE[tone])}
            onClick={() => step.run(material)}
            aria-label={`${step.label} ${material.code}`}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {step.label}
          </Button>
        );
      }

      case "place": {
        const point = loadingPointLabel(material);
        return (
          <CellLines
            width="max-w-28"
            top={point !== "—" ? point : locationTypeLabel(material)}
            bottom={isInternal ? processLineLabel(material) : supplierNames(material)}
          />
        );
      }

      case "received":
        if (!stockByMaterialId) {
          return (
            <CellLines
              top={formatDate(material.createdAt)}
              bottom={`แก้ไข ${formatDate(material.updatedAt)}`}
            />
          );
        }
        if (!balance?.lastReceivedAt) return <span className="text-xs text-fg-muted">ยังไม่เคยรับเข้า</span>;
        return (
          <div className="flex items-start gap-1.5">
            <Clock3 className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden="true" />
            <CellLines
              width="max-w-24"
              top={<span className="font-normal text-fg-secondary">{formatDate(balance.lastReceivedAt)}</span>}
              bottom={balance.lastReceivedBy ? `โดย ${balance.lastReceivedBy}` : undefined}
            />
          </div>
        );

      case "level":
        return (
          <StockProgressCell
            quantity={quantity}
            minimumStock={Number(material.minimumStock)}
            unit={isRaw ? shape.unitTh : unitLabel(material)}
            className="min-w-28"
          />
        );
    }
  }

  const bulkActionsNode =
    canDelete && onDeletePermanent ? (
      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={() => setBulkDeleteOpen(true)}
        className="h-8 gap-1.5 px-2.5"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        ลบที่เลือก
      </Button>
    ) : null;

  return (
    <div className="flex flex-col gap-2">
      {bulkDeleteOpen && (
        <MaterialPcBulkDeleteDialog
          materials={materials.filter((m) => selected.has(m.id))}
          onClose={() => setBulkDeleteOpen(false)}
          onDone={() => {
            setBulkDeleteOpen(false);
            setSelected(new Set());
            router.refresh();
          }}
        />
      )}
      {collectionHeader}
      <div
        className={cn(
          "overflow-hidden bg-surface [&>div:last-child]:max-h-[68vh] [&>div:last-child]:overflow-auto",
          embedded ? "border-t border-border" : "rounded-lg border border-border",
        )}
      >
        <Table className="min-w-[960px] [&_td]:px-2 [&_th]:px-2">
          <TableHeader className="sticky top-0 z-20 bg-surface shadow-[0_1px_0_0_var(--border)] [&_th]:h-11">
            <TableRow>
              <TableHead className="w-11 min-w-11 pl-4">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                  aria-label="เลือกวัสดุทั้งหมดในหน้านี้"
                />
              </TableHead>
              {columns.map((key) => (
                <TableHead
                  key={key}
                  className={COLUMN_CLASS[key]}
                  onDragOver={(event) => {
                    if (draggedColumn.current) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedColumn.current) moveColumn(draggedColumn.current, key);
                    draggedColumn.current = null;
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    {onColumnOrderChange && (
                      <button
                        type="button"
                        draggable
                        onDragStart={(event) => {
                          draggedColumn.current = key;
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", key);
                        }}
                        onDragEnd={() => {
                          draggedColumn.current = null;
                        }}
                        onKeyDown={(event) => handleGripKey(event, key)}
                        aria-label={`ย้ายคอลัมน์ ${columnLabel[key]} ลากหรือกดลูกศรซ้ายขวา`}
                        className="cursor-grab rounded-sm text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <GripVertical className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {headerContent(key)}
                  </div>
                </TableHead>
              ))}
              <TableHead className="sticky right-0 w-12 bg-surface text-right">
                <span className="sr-only">ตัวเลือก</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.map((material) => (
              <TableRow
                key={material.id}
                data-state={selected.has(material.id) ? "selected" : undefined}
                className="group hover:bg-surface-2 data-[state=selected]:bg-primary-soft"
              >
                <TableCell className="w-11 min-w-11 pl-4">
                  <Checkbox
                    checked={selected.has(material.id)}
                    onCheckedChange={(checked) => toggleOne(material.id, checked === true)}
                    aria-label={`เลือกวัสดุ ${material.name}`}
                  />
                </TableCell>
                {columns.map((key) => (
                  <TableCell key={key} className="py-2.5">
                    {cellContent(key, material)}
                  </TableCell>
                ))}
                <TableCell className="sticky right-0 bg-surface text-right shadow-[inset_0_-1px_0_var(--border)] group-hover:bg-surface-2 group-data-[state=selected]:bg-primary-soft">
                  <MaterialActions
                    material={material}
                    flowMeta={flowById?.get(material.id)}
                    canEdit={canEdit}
                    canDelete={canDelete}
                    onEdit={onEdit}
                    onToggleStatus={onToggleStatus}
                    onViewDetails={onViewDetails}
                    onReceive={onReceive}
                    onProcess={onProcess}
                    isReceivable={isReceivable}
                    onViewReceivingHistory={onViewReceivingHistory}
                    onViewDisbursementHistory={onViewDisbursementHistory}
                    onViewBomUsage={onViewBomUsage}
                    onDeletePermanent={onDeletePermanent}
                    onPrintQr={onPrintQr}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {footerProps && (
        <DataTableFooter
          page={footerProps.page}
          totalPages={footerProps.totalPages}
          totalItems={footerProps.totalItems}
          itemLabel={footerProps.unitWord}
          pageSize={footerProps.limit}
          onPageSizeChange={footerProps.onPageSizeChange}
          onPageChange={footerProps.onPageChange}
          showPageNumbers
          note={footerProps.note}
          selectedCount={selected.size}
          onClearSelection={() => setSelected(new Set())}
          bulkActions={bulkActionsNode}
        />
      )}
    </div>
  );
}

// =====================================================================
// COLLECTION — switches between table / card / list and dispatches
// archetype-specific cards when mode is "raw" or "internal".
// =====================================================================
export function MaterialPcCollection({
  materials,
  mode,
  flowById,
  groupRelated = true,
  embedded = false,
  footerProps,
  columnOrder,
  onColumnOrderChange,
  collectionHeader,
  view,
  canEdit,
  canDelete,
  canViewBom,
  stockByMaterialId,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
}: MaterialCollectionProps & {
  footerProps?: CatalogFooterProps;
  columnOrder?: MaterialColumnKey[];
  onColumnOrderChange?: (next: MaterialColumnKey[]) => void;
}) {
  const [previewTarget, setPreviewTarget] = useState<Material | null>(null);
  const groups = groupRelated
    ? groupMaterials(materials)
    : materials.map((main) => ({ id: main.id, main, members: [main] }));

  const commonProps = {
    canEdit,
    canDelete,
    canViewBom,
    stockByMaterialId,
    onEdit,
    onToggleStatus,
    onViewDetails,
    onReceive,
    onProcess,
    isReceivable,
    onViewReceivingHistory,
    onViewDisbursementHistory,
    onViewBomUsage,
    onDeletePermanent,
    onPrintQr,
    onPreview: setPreviewTarget,
  };

  return (
    <div className="@container">
      {view === "table" ? (
        <MaterialPcSelectableTable
          key={`${mode ?? "default"}:${materials.map((m) => m.id).join("|")}`}
          materials={materials}
          mode={mode}
          flowById={flowById}
          embedded={embedded}
          footerProps={footerProps}
          columnOrder={columnOrder}
          onColumnOrderChange={onColumnOrderChange}
          collectionHeader={collectionHeader}
          stockByMaterialId={stockByMaterialId}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewBom={canViewBom}
          onEdit={onEdit}
          onToggleStatus={onToggleStatus}
          onViewDetails={onViewDetails}
          onReceive={onReceive}
          onProcess={onProcess}
          isReceivable={isReceivable}
          onViewReceivingHistory={onViewReceivingHistory}
          onViewDisbursementHistory={onViewDisbursementHistory}
          onViewBomUsage={onViewBomUsage}
          onDeletePermanent={onDeletePermanent}
          onPrintQr={onPrintQr}
          onPreview={setPreviewTarget}
        />
      ) : view === "card" && mode === "raw" ? (
        <div
          aria-label="รายการคู่แปรรูปวัตถุดิบแบบการ์ด"
          className="grid grid-cols-1 items-start gap-3.5 @min-[54rem]:grid-cols-2"
        >
          {materials.map((material) => (
            <MaterialRawPipelineCard
              key={material.id}
              material={material}
              flowMeta={flowById?.get(material.id)}
              {...commonProps}
            />
          ))}
        </div>
      ) : view === "card" && mode === "internal" ? (
        <div
          aria-label="รายการวัสดุภายในแบบการ์ด"
          className="grid grid-cols-1 items-start gap-3 @min-[36rem]:grid-cols-2 @min-[64rem]:grid-cols-3"
        >
          {materials.map((material) => (
            <MaterialInternalCard
              key={material.id}
              material={material}
              flowMeta={flowById?.get(material.id)}
              {...commonProps}
            />
          ))}
        </div>
      ) : (
        <div
          aria-label={
            view === "list" ? "รายการวัสดุแบบแถว" : "รายการวัสดุแบบการ์ด"
          }
          className={
            view === "list"
              ? "space-y-3"
              : "grid grid-cols-1 items-start gap-3 @min-[36rem]:grid-cols-2 @min-[60rem]:grid-cols-3 @min-[82rem]:grid-cols-4"
          }
        >
          {groups.map((group) =>
            group.members.length === 1 ? (
              <div key={group.id} className="h-full min-w-0">
                {view === "list" ? (
                  <MaterialListItem
                    material={group.main}
                    flowMeta={flowById?.get(group.main.id)}
                    {...commonProps}
                  />
                ) : (
                  <MaterialEditorialCard
                    material={group.main}
                    flowMeta={flowById?.get(group.main.id)}
                    {...commonProps}
                  />
                )}
              </div>
            ) : (
              <section
                key={group.id}
                aria-label={`กลุ่มวัสดุ ${group.main.code}`}
                className={cn(
                  "min-w-0 overflow-hidden rounded-lg border border-border bg-surface-2/40",
                  view === "card" && "@min-[36rem]:col-span-2",
                )}
              >
                <div className="border-b border-border bg-primary-soft/40">
                  <MaterialGroupHeading group={group} />
                </div>
                <ul
                  className={
                    view === "list"
                      ? "space-y-3 p-3"
                      : "grid grid-cols-1 gap-3 p-3 @min-[36rem]:grid-cols-2"
                  }
                >
                  {group.members.map((material) => (
                    <li
                      key={material.id}
                      className="flex min-w-0 flex-col gap-2"
                    >
                      {group.members.length > 1 && (
                        <div className="flex items-center gap-2 px-1">
                          <Badge
                            variant={
                              material.id === group.main.id ? "primary" : "info"
                            }
                          >
                            {material.id === group.main.id
                              ? "Material main"
                              : "Material sub"}
                          </Badge>
                          <span className="text-xs text-fg-muted">
                            {material.id === group.main.id
                              ? "วัตถุดิบต้นทาง"
                              : "วัสดุหลังแปรรูป"}
                          </span>
                        </div>
                      )}
                      {view === "list" ? (
                        <MaterialListItem
                          material={material}
                          flowMeta={flowById?.get(material.id)}
                          {...commonProps}
                        />
                      ) : (
                        <MaterialEditorialCard
                          material={material}
                          flowMeta={flowById?.get(material.id)}
                          {...commonProps}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>
      )}

      <MaterialPcImagePreview
        material={previewTarget}
        onOpenChange={(open) => !open && setPreviewTarget(null)}
      />
    </div>
  );
}

type MaterialSortField =
  | "code"
  | "name"
  | "currentStock"
  | "lastReceivedAt"
  | "createdAt";

function SortableButton({
  label,
  field,
}: {
  label: string;
  field: MaterialSortField;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = (searchParams.get("sortBy") ?? "createdAt") === field;
  const direction =
    (searchParams.get("sortBy") ?? "createdAt") === "createdAt" &&
    !searchParams.get("sortOrder")
      ? "desc"
      : searchParams.get("sortOrder") === "asc"
        ? "asc"
        : "desc";
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm font-medium hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("sortBy", field);
        params.set("sortOrder", active && direction === "asc" ? "desc" : "asc");
        params.delete("page");
        navigate(`${pathname}?${params.toString()}`);
      }}
    >
      {label}
      <ArrowUpDown
        className={cn("size-3.5", active ? "text-primary" : "text-fg-muted")}
      />
    </button>
  );
}

function formatDate(value?: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("th-TH", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}

export function MaterialPcTable({
  materials,
  mode,
  flowById,
  groupRelated = true,
  collectionHeader,
  meta,
  view,
  canEdit,
  canDelete,
  canViewBom,
  stockByMaterialId,
  onEdit,
  onToggleStatus,
  onViewDetails,
  onReceive,
  onProcess,
  isReceivable,
  onViewReceivingHistory,
  onViewDisbursementHistory,
  onViewBomUsage,
  onDeletePermanent,
  onPrintQr,
  onPageChange,
  onPageSizeChange,
  embedded = false,
  columnOrder,
  onColumnOrderChange,
  footerNote,
}: {
  columnOrder?: MaterialColumnKey[];
  onColumnOrderChange?: (next: MaterialColumnKey[]) => void;
  footerNote?: ReactNode;
  embedded?: boolean;
  materials: Material[];
  mode?: CatalogTab;
  flowById?: ReadonlyMap<string, MaterialFlowMeta>;
  groupRelated?: boolean;
  collectionHeader?: ReactNode;
  meta: PaginatedResult<Material>["meta"];
  view: ViewMode;
  canEdit: boolean;
  canDelete: boolean;
  canViewBom?: boolean;
  stockByMaterialId: Record<string, StockBalance> | null;
  onEdit: (material: Material) => void;
  onToggleStatus: (material: Material) => void;
  onViewDetails: (material: Material) => void;
  onReceive: (material: Material) => void;
  onProcess?: (material: Material) => void;
  isReceivable?: (material: Material) => boolean;
  onViewReceivingHistory: (material: Material) => void;
  onViewDisbursementHistory: (material: Material) => void;
  onViewBomUsage: (material: Material) => void;
  onDeletePermanent?: (material: Material) => void;
  onPrintQr?: (material: Material) => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (limit: string) => void;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(page: number) {
    if (onPageChange) return onPageChange(page);
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    navigate(`${pathname}?${params.toString()}`);
  }

  function changePageSize(limit: string) {
    if (onPageSizeChange) return onPageSizeChange(limit);
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", limit);
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  const unitWord =
    mode === "raw" ? "คู่แปรรูป" : groupRelated ? "กลุ่ม" : "รายการ";

  if (materials.length === 0) {
    return (
      <div className="flex flex-col">
        {collectionHeader}
        <DataTableEmpty
          icon={Boxes}
          title="ไม่พบวัสดุในหมวดนี้"
          description="ลองเปลี่ยนหมวดด้านบน หรือล้างคำค้นหาและตัวกรองสถานะ"
        />
      </div>
    );
  }

  const footerProps: CatalogFooterProps = {
    page: meta.page,
    totalPages: meta.totalPages,
    totalItems: meta.totalItems,
    limit: meta.limit,
    unitWord,
    onPageChange: goToPage,
    onPageSizeChange: changePageSize,
    note: footerNote,
  };

  return (
    <div className="flex flex-col">
      {view !== "table" && collectionHeader}
      <div className={view === "table" ? undefined : embedded ? "border-t border-border p-4" : ""}>
        <MaterialPcCollection
          materials={materials}
          mode={mode}
          flowById={flowById}
          groupRelated={groupRelated}
          embedded={embedded}
          footerProps={view === "table" ? footerProps : undefined}
          columnOrder={columnOrder}
          onColumnOrderChange={onColumnOrderChange}
          collectionHeader={collectionHeader}
          view={view}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewBom={canViewBom}
          stockByMaterialId={stockByMaterialId}
          onEdit={onEdit}
          onToggleStatus={onToggleStatus}
          onViewDetails={onViewDetails}
          onReceive={onReceive}
          onProcess={onProcess}
          isReceivable={isReceivable}
          onViewReceivingHistory={onViewReceivingHistory}
          onViewDisbursementHistory={onViewDisbursementHistory}
          onViewBomUsage={onViewBomUsage}
          onDeletePermanent={onDeletePermanent}
          onPrintQr={onPrintQr}
        />
      </div>

      {view !== "table" && (
        <DataTableFooter
          page={footerProps.page}
          totalPages={footerProps.totalPages}
          totalItems={footerProps.totalItems}
          itemLabel={unitWord}
          pageSize={footerProps.limit}
          onPageSizeChange={changePageSize}
          onPageChange={goToPage}
          showPageNumbers
          note={footerNote}
        />
      )}
    </div>
  );
}
