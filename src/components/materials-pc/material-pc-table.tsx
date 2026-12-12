"use client";

import * as React from "react";
import { useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import {
  ArrowRight,
  ArrowUpDown,
  Boxes,
  ClipboardList,
  CornerDownRight,
  Eye,
  Factory,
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
  DataTableGroupHeaderRow,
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
// SUPPLY ORIGIN PILL — tells warehouse/planning staff immediately where
// an item's stock comes from without hunting or guessing why "รับเข้า"
// is present or absent.
// =====================================================================
function FlowOriginSummary({
  material,
  flowMeta,
  canViewBom,
  onSelectMaterial,
}: {
  material: Material;
  flowMeta?: MaterialFlowMeta;
  canViewBom?: boolean;
  onSelectMaterial?: (m: Material) => void;
}) {
  if (!flowMeta) {
    const sup = supplierNames(material);
    return (
      <div className="min-w-0">
        <Badge variant="neutral">ซื้อเข้าตรง</Badge>
        {sup !== "—" && (
          <p className="mt-1 max-w-48 truncate text-xs text-fg-muted" title={sup}>
            {sup}
          </p>
        )}
      </div>
    );
  }

  if (flowMeta.flow === "raw") {
    const shape = rawShapeMeta(material.materialType);
    const out = flowMeta.outputMaterial ?? material.processingMaterial;
    return (
      <div className="min-w-0">
        <Badge variant="info">{shape.label}</Badge>
        {out ? (
          <p className="mt-1 truncate text-xs text-fg-muted">
            แปรรูปเป็น{" "}
            <span className="font-mono font-medium text-primary">{out.code}</span>
          </p>
        ) : (
          <p className="mt-1 text-xs text-warning-fg">ยังไม่ผูกชิ้นงานปลายทาง</p>
        )}
      </div>
    );
  }

  if (flowMeta.flow === "internal") {
    return (
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="primary">ผลิตภายใน</Badge>
          {canViewBom && (
            <Badge variant={flowMeta.hasBom ? "success" : "warning"}>
              {flowMeta.hasBom ? "มี BOM" : "รอ BOM"}
            </Badge>
          )}
        </div>
        <p className="mt-1 truncate text-xs text-fg-muted">
          เติมสต็อกจากใบสั่งผลิตภายใน
        </p>
      </div>
    );
  }

  if (flowMeta.origin === "processed") {
    const src = flowMeta.sourceRawMaterial;
    return (
      <div className="min-w-0">
        <Badge variant="info">ชิ้นงานหลังแปรรูป</Badge>
        {src ? (
          <p className="mt-1 truncate text-xs text-fg-muted">
            จาก{" "}
            {onSelectMaterial ? (
              <button
                type="button"
                onClick={() => onSelectMaterial(src)}
                className="font-mono font-medium text-primary underline-offset-2 hover:underline"
              >
                {src.code}
              </button>
            ) : (
              <span className="font-mono font-medium text-primary">{src.code}</span>
            )}
            {src.ratio ? ` (1 → ${formatNumber(src.ratio)})` : ""}
          </p>
        ) : (
          <p className="mt-1 text-xs text-fg-muted">สต็อกจากเมนูแปรรูปวัตถุดิบ</p>
        )}
      </div>
    );
  }

  const sup = supplierNames(material);
  return (
    <div className="min-w-0">
      <Badge variant="neutral">ซื้อเข้าตรง</Badge>
      <p className="mt-1 max-w-48 truncate text-xs text-fg-muted" title={sup}>
        {sup !== "—" ? sup : "ยังไม่ได้ผูกซัพพลายเออร์"}
      </p>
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
}

function StockProgressCell({
  quantity,
  minimumStock,
  unit,
}: {
  quantity: number;
  minimumStock: number;
  unit: string;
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
      className="min-w-40"
    />
  );
}

const STOCK_GROUPS = [
  { key: "muted" as const, label: "หมดสต็อก", badgeVariant: "danger" as const, hint: "ต้องรับเข้าหรือสั่งแปรรูปด่วน" },
  { key: "warning" as const, label: "ต่ำกว่าขั้นต่ำ", badgeVariant: "warning" as const, hint: "ต่ำกว่าเกณฑ์ Minimum Stock" },
  { key: "primary" as const, label: "สต็อกปกติ", badgeVariant: "success" as const, hint: "พร้อมเบิกใช้งาน" },
];

function MaterialPcSelectableTable({
  materials,
  mode = "all",
  flowById,
  groupRelated = true,
  groupByStock = false,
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
}: Omit<MaterialCollectionProps, "view"> & {
  onPreview: (material: Material) => void;
  footerProps?: CatalogFooterProps;
}) {
  const groups = groupRelated
    ? groupMaterials(materials)
    : materials.map((main) => ({ id: main.id, main, members: [main] }));
  const groupByMemberId = new Map(
    groups.flatMap((group) =>
      group.members.map((member) => [member.id, group] as const),
    ),
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const router = useRouter();
  const allSelected =
    materials.length > 0 && selected.size === materials.length;
  const someSelected = selected.size > 0 && !allSelected;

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
  const [collapsedBands, setCollapsedBands] = useState<Set<string>>(new Set());
  function toggleBand(key: string) {
    setCollapsedBands((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }
  function toggleBandSelection(items: Material[], checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const m of items) {
        if (checked) next.add(m.id);
        else next.delete(m.id);
      }
      return next;
    });
  }
  const useStockBands = Boolean(groupByStock && stockByMaterialId && !groupRelated);

  function wrapRowsWithBands(
    items: Material[],
    colSpan: number,
    renderRow: (material: Material) => ReactNode,
  ): ReactNode {
    if (!useStockBands || !stockByMaterialId) return items.map(renderRow);
    return STOCK_GROUPS.map((band) => {
      const bandItems = items.filter((m) => {
        const qty = Number(stockByMaterialId[m.id]?.quantity ?? 0);
        return getStockTone(qty, Number(m.minimumStock)) === band.key;
      });
      if (bandItems.length === 0) return null;
      const expanded = !collapsedBands.has(band.key);
      const allBand = bandItems.every((m) => selected.has(m.id));
      const someBand = !allBand && bandItems.some((m) => selected.has(m.id));
      return (
        <React.Fragment key={band.key}>
          <DataTableGroupHeaderRow
            colSpan={colSpan}
            label={band.label}
            badgeVariant={band.badgeVariant}
            count={bandItems.length}
            unitLabel={mode === "raw" ? "คู่แปรรูป" : "รายการ"}
            expanded={expanded}
            onToggle={() => toggleBand(band.key)}
            selectable
            checked={allBand ? true : someBand ? "indeterminate" : false}
            onCheckedChange={(checked) => toggleBandSelection(bandItems, checked)}
            meta={<span className="text-fg-muted">{band.hint}</span>}
          />
          {expanded && bandItems.map(renderRow)}
        </React.Fragment>
      );
    });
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
      {!footerProps && selected.size > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary-soft px-3 py-2 text-sm text-primary">
          <span>เลือกแล้ว {selected.size} รายการ</span>
          <div className="flex items-center gap-1">
            {canDelete && onDeletePermanent && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setBulkDeleteOpen(true)}
                className="h-7 gap-1 px-2 text-danger hover:text-danger"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                ลบที่เลือก
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelected(new Set())}
              className="h-7 px-2 text-primary hover:text-primary"
            >
              ล้างการเลือก
            </Button>
          </div>
        </div>
      )}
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
        {mode === "raw" ? (
          <Table className="min-w-[940px]">
            <TableHeader className="sticky top-0 z-20 bg-surface-2 shadow-[0_1px_0_0_var(--border)] [&_th]:h-10">
              <TableRow>
                <TableHead className="w-11 min-w-11 bg-surface-2 sm:sticky sm:left-0 sm:z-30">
                  <Checkbox
                    checked={
                      allSelected ? true : someSelected ? "indeterminate" : false
                    }
                    onCheckedChange={(checked) => toggleAll(checked === true)}
                    aria-label="เลือกวัสดุทั้งหมดในหน้านี้"
                  />
                </TableHead>
                <TableHead className="min-w-64 bg-surface-2 sm:sticky sm:left-11 sm:z-30">
                  <div className="flex items-center gap-2">
                    <SortableButton label="รหัสต้นทาง" field="code" />
                    <span className="text-border-strong" aria-hidden="true">
                      /
                    </span>
                    <SortableButton label="ชื่อวัตถุดิบ" field="name" />
                  </div>
                </TableHead>
                {stockByMaterialId && (
                  <TableHead className="text-right">
                    <SortableButton label="สต็อกต้นทาง" field="currentStock" />
                  </TableHead>
                )}
                <TableHead>อัตราแปรรูป → ชิ้นงานปลายทาง</TableHead>
                {stockByMaterialId && (
                  <TableHead className="text-right">สต็อกชิ้นงาน (PCS)</TableHead>
                )}
                <TableHead className="text-right">
                  <span className="sr-only">การจัดการ</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wrapRowsWithBands(materials, stockByMaterialId ? 6 : 4, (material) => {
                const flowMeta = flowById?.get(material.id);
                const shape = rawShapeMeta(material.materialType);
                const balance = stockByMaterialId?.[material.id];
                const rawQty = balance ? Number(balance.quantity) : 0;
                const output = flowMeta?.outputMaterial ?? null;
                const outputRef = output ?? material.processingMaterial ?? null;
                const outBalance =
                  outputRef && stockByMaterialId
                    ? stockByMaterialId[outputRef.id]
                    : undefined;
                const outQty = outBalance ? Number(outBalance.quantity) : 0;
                const outMin = output ? Number(output.minimumStock) : 0;
                const isSelected = selected.has(material.id);
                const rowSurface = isSelected
                  ? "bg-primary-soft"
                  : "bg-surface group-hover:bg-surface-2";

                return (
                  <TableRow
                    key={material.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="group hover:bg-surface-2/70"
                  >
                    <TableCell
                      className={cn(
                        "w-11 min-w-11 sm:sticky sm:left-0 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleOne(material.id, checked === true)
                        }
                        aria-label={`เลือกวัสดุ ${material.name}`}
                      />
                    </TableCell>
                    <TableCell
                      className={cn(
                        "min-w-64 max-w-96 py-2.5 sm:sticky sm:left-11 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <MaterialThumbnail
                          material={material}
                          onPreview={onPreview}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetails(material)}
                              className="break-all text-left font-mono text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={`ดูรายละเอียดวัสดุ ${material.code}`}
                            >
                              {material.code}
                            </button>
                            <Badge variant="info">{shape.label}</Badge>
                            {material.type && material.type !== "PC" && (
                              <MaterialTypeTag material={material} />
                            )}
                            {!material.isActive && (
                              <Badge variant="neutral">ไม่ใช้งาน</Badge>
                            )}
                          </div>
                          <p
                            className="max-w-72 truncate text-sm font-medium text-fg"
                            title={material.name}
                          >
                            {material.name}
                          </p>
                          <p
                            className="max-w-72 truncate text-xs text-fg-muted"
                            title={supplierNames(material)}
                          >
                            ซัพฯ: {supplierNames(material)}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        <StockProgressCell
                          quantity={rawQty}
                          minimumStock={Number(material.minimumStock)}
                          unit={shape.unitTh}
                        />
                      </TableCell>
                    )}

                    <TableCell className="min-w-64 py-2.5">
                      {outputRef ? (
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 font-medium text-primary">
                              <Scissors className="size-3" aria-hidden="true" />
                              {material.ratio
                                ? `1 ${shape.unitTh} → ${formatNumber(material.ratio)} ชิ้น`
                                : "แปรรูป"}
                            </span>
                            {outputRef.packingQuantity && (
                              <span className="text-fg-muted">
                                · บรรจุ {formatNumber(outputRef.packingQuantity)}/กล่อง
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <ArrowRight
                              className="size-3.5 shrink-0 text-fg-muted"
                              aria-hidden="true"
                            />
                            {output ? (
                              <button
                                type="button"
                                onClick={() => onViewDetails(output)}
                                className="font-mono text-xs font-semibold text-primary underline-offset-4 hover:underline"
                              >
                                {outputRef.code}
                              </button>
                            ) : (
                              <span className="font-mono text-xs font-semibold text-primary">
                                {outputRef.code}
                              </span>
                            )}
                            <span
                              className="max-w-48 truncate text-xs text-fg-secondary"
                              title={outputRef.name}
                            >
                              {outputRef.name}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <Badge variant="warning">ยังไม่ผูกชิ้นงานปลายทาง</Badge>
                      )}
                    </TableCell>

                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        {outputRef ? (
                          <StockProgressCell
                            quantity={outQty}
                            minimumStock={outMin}
                            unit={output ? unitLabel(output) : "ชิ้น"}
                          />
                        ) : (
                          <span className="text-xs text-fg-muted">—</span>
                        )}
                      </TableCell>
                    )}

                    <TableCell className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {material.isActive &&
                          (isReceivable ? isReceivable(material) : true) && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2.5 text-primary"
                              onClick={() => onReceive(material)}
                              aria-label={`รับเข้า ${material.code}`}
                            >
                              <Plus className="size-4" aria-hidden="true" />
                              รับเข้า
                            </Button>
                          )}
                        {material.isActive && onProcess && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5"
                            onClick={() => onProcess(material)}
                            aria-label={`แปรรูป ${material.code}`}
                          >
                            <Scissors className="size-3.5" aria-hidden="true" />
                            แปรรูป
                          </Button>
                        )}
                        <MaterialActions
                          material={material}
                          flowMeta={flowMeta}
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
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : mode === "internal" ? (
          <Table className="min-w-[880px]">
            <TableHeader className="sticky top-0 z-20 bg-surface-2 shadow-[0_1px_0_0_var(--border)] [&_th]:h-10">
              <TableRow>
                <TableHead className="w-11 min-w-11 bg-surface-2 sm:sticky sm:left-0 sm:z-30">
                  <Checkbox
                    checked={
                      allSelected ? true : someSelected ? "indeterminate" : false
                    }
                    onCheckedChange={(checked) => toggleAll(checked === true)}
                    aria-label="เลือกวัสดุทั้งหมดในหน้านี้"
                  />
                </TableHead>
                <TableHead className="min-w-64 bg-surface-2 sm:sticky sm:left-11 sm:z-30">
                  <div className="flex items-center gap-2">
                    <SortableButton label="รหัส" field="code" />
                    <span className="text-border-strong" aria-hidden="true">
                      /
                    </span>
                    <SortableButton label="ชื่อวัสดุภายใน" field="name" />
                  </div>
                </TableHead>
                <TableHead>สูตรผลิต (BOM)</TableHead>
                <TableHead>สายการผลิต / การจัดเก็บ</TableHead>
                {stockByMaterialId && (
                  <TableHead className="text-right">
                    <SortableButton label="คงเหลือ" field="currentStock" />
                  </TableHead>
                )}
                {stockByMaterialId && <TableHead>สถานะสต็อก</TableHead>}
                <SortableHead label="อัปเดตล่าสุด" field="createdAt" />
                <TableHead className="text-right">
                  <span className="sr-only">การจัดการ</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wrapRowsWithBands(materials, stockByMaterialId ? 8 : 6, (material) => {
                const flowMeta = flowById?.get(material.id);
                const balance = stockByMaterialId?.[material.id];
                const quantity = balance ? Number(balance.quantity) : 0;
                const stockHealth = getStockHealthLabel(
                  getStockTone(quantity, Number(material.minimumStock)),
                );
                const isSelected = selected.has(material.id);
                const rowSurface = isSelected
                  ? "bg-primary-soft"
                  : "bg-surface group-hover:bg-surface-2";

                return (
                  <TableRow
                    key={material.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="group hover:bg-surface-2/70"
                  >
                    <TableCell
                      className={cn(
                        "w-11 min-w-11 sm:sticky sm:left-0 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleOne(material.id, checked === true)
                        }
                        aria-label={`เลือกวัสดุ ${material.name}`}
                      />
                    </TableCell>
                    <TableCell
                      className={cn(
                        "min-w-64 max-w-96 py-2.5 sm:sticky sm:left-11 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <MaterialThumbnail
                          material={material}
                          onPreview={onPreview}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetails(material)}
                              className="break-all text-left font-mono text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {material.code}
                            </button>
                            {material.type && material.type !== "PC" && (
                              <MaterialTypeTag material={material} />
                            )}
                            {!material.isActive && (
                              <Badge variant="neutral">ไม่ใช้งาน</Badge>
                            )}
                          </div>
                          <p
                            className="max-w-72 truncate text-sm font-medium text-fg"
                            title={material.name}
                          >
                            {material.name}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {canViewBom ? (
                        <button
                          type="button"
                          onClick={() => onViewBomUsage(material)}
                          className="inline-flex items-center gap-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Badge variant={flowMeta?.hasBom ? "success" : "warning"}>
                            {flowMeta?.hasBom ? "ผูก BOM แล้ว" : "ยังไม่ผูก BOM"}
                          </Badge>
                        </button>
                      ) : (
                        <Badge variant="primary">ผลิตภายใน</Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      <p className="text-fg-secondary">
                        {processLineLabel(material) !== "—"
                          ? processLineLabel(material)
                          : "ยังไม่ระบุสายผลิต"}
                      </p>
                      <p className="text-xs text-fg-muted">
                        {loadingPointLabel(material) !== "—"
                          ? `จุดเก็บ: ${loadingPointLabel(material)}`
                          : "ยังไม่ระบุจุดเก็บ"}
                        {material.packingQuantity
                          ? ` · ${formatNumber(material.packingQuantity)}/กล่อง`
                          : ""}
                      </p>
                    </TableCell>
                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        <StockProgressCell
                          quantity={quantity}
                          minimumStock={Number(material.minimumStock)}
                          unit={unitLabel(material)}
                        />
                      </TableCell>
                    )}
                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={stockHealth.variant} dot>
                          {stockHealth.label}
                        </Badge>
                      </TableCell>
                    )}
                    <TableCell className="whitespace-nowrap text-sm">
                      <span
                        className="text-fg-secondary"
                        title={`แก้ไขล่าสุด ${formatDateTime(material.updatedAt)}`}
                      >
                        {formatDate(material.updatedAt)}
                      </span>
                      <p className="text-xs text-fg-muted">
                        สร้าง {formatDate(material.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {material.isActive && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2.5 text-primary"
                            onClick={() => onReceive(material)}
                          >
                            <ClipboardList className="size-3.5" aria-hidden="true" />
                            แผนผลิต
                          </Button>
                        )}
                        <MaterialActions
                          material={material}
                          flowMeta={flowMeta}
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
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          /* Mode C: `normal` & `all` — Supply-Aware Catalog Table */
          <Table className="min-w-[900px]">
            <TableHeader className="sticky top-0 z-20 bg-surface-2 shadow-[0_1px_0_0_var(--border)] [&_th]:h-10">
              <TableRow>
                <TableHead className="w-11 min-w-11 bg-surface-2 sm:sticky sm:left-0 sm:z-30">
                  <Checkbox
                    checked={
                      allSelected ? true : someSelected ? "indeterminate" : false
                    }
                    onCheckedChange={(checked) => toggleAll(checked === true)}
                    aria-label="เลือกวัสดุทั้งหมดในหน้านี้"
                  />
                </TableHead>
                <TableHead className="min-w-64 bg-surface-2 sm:sticky sm:left-11 sm:z-30">
                  <div className="flex items-center gap-3">
                    <SortableButton label="รหัส" field="code" />
                    <span className="text-border-strong" aria-hidden="true">
                      /
                    </span>
                    <SortableButton label="ชื่อวัสดุ" field="name" />
                  </div>
                </TableHead>
                <TableHead>ที่มาสต็อก / ซัพพลายเออร์</TableHead>
                <TableHead>การบรรจุ / จัดเก็บ</TableHead>
                {stockByMaterialId && (
                  <TableHead className="text-right">
                    <SortableButton label="คงเหลือ" field="currentStock" />
                  </TableHead>
                )}
                {stockByMaterialId && <TableHead>สถานะสต็อก</TableHead>}
                {stockByMaterialId ? (
                  <SortableHead
                    label="รับเข้าล่าสุด"
                    field="lastReceivedAt"
                  />
                ) : (
                  <SortableHead label="สร้าง / แก้ไขล่าสุด" field="createdAt" />
                )}
                <TableHead className="text-right">
                  <span className="sr-only">การจัดการ</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wrapRowsWithBands(groups.flatMap((group) => group.members), stockByMaterialId ? 8 : 6, (material) => {
                const group = groupByMemberId.get(material.id)!;
                const flowMeta = flowById?.get(material.id);
                const balance = stockByMaterialId?.[material.id];
                const quantity = balance ? Number(balance.quantity) : 0;
                const stockHealth = getStockHealthLabel(
                  getStockTone(quantity, Number(material.minimumStock)),
                );
                const isSelected = selected.has(material.id);
                const isMain =
                  group.members.length > 1 && material.id === group.main.id;
                const isSub =
                  group.members.length > 1 && material.id !== group.main.id;
                const rowSurface = isSelected
                  ? "bg-primary-soft"
                  : isMain
                    ? "bg-primary-soft/40 group-hover:bg-primary-soft"
                    : "bg-surface group-hover:bg-surface-2";
                const receivable = isReceivable ? isReceivable(material) : true;
                const isInternal =
                  flowMeta?.flow === "internal" ||
                  material.locationType === "internal";
                const isProcessed =
                  flowMeta?.origin === "processed" ||
                  flowMeta?.flow === "raw";

                return (
                  <TableRow
                    key={material.id}
                    data-state={isSelected ? "selected" : undefined}
                    className={cn(
                      "group hover:bg-surface-2/70",
                      isMain && "bg-primary-soft/40 hover:bg-primary-soft",
                    )}
                  >
                    <TableCell
                      className={cn(
                        "w-11 min-w-11 sm:sticky sm:left-0 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleOne(material.id, checked === true)
                        }
                        aria-label={`เลือกวัสดุ ${material.name}`}
                      />
                    </TableCell>
                    <TableCell
                      className={cn(
                        "min-w-64 max-w-96 py-2.5 sm:sticky sm:left-11 sm:z-10",
                        rowSurface,
                      )}
                    >
                      <div className={cn("flex items-center gap-3", isSub && "pl-6")}>
                        {isSub && (
                          <CornerDownRight
                            className="size-4 shrink-0 text-primary/60"
                            aria-hidden="true"
                          />
                        )}
                        <MaterialThumbnail
                          material={material}
                          onPreview={onPreview}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetails(material)}
                              className="break-all text-left font-mono text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={`ดูรายละเอียดวัสดุ ${material.code}`}
                            >
                              {material.code}
                            </button>
                            {material.type && material.type !== "PC" && (
                              <MaterialTypeTag material={material} />
                            )}
                            {group.members.length > 1 && (
                              <Badge
                                variant={
                                  material.id === group.main.id
                                    ? "primary"
                                    : "info"
                                }
                              >
                                {material.id === group.main.id ? "Main" : "Sub"}
                              </Badge>
                            )}
                            {!material.isActive && (
                              <Badge variant="neutral">ไม่ใช้งาน</Badge>
                            )}
                          </div>
                          <p
                            className="max-w-72 truncate text-sm text-fg"
                            title={material.name}
                          >
                            {material.name}
                          </p>
                          {isSub && (
                            <span className="sr-only">
                              Material sub ของ {group.main.code}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="py-2.5">
                      <FlowOriginSummary
                        material={material}
                        flowMeta={flowMeta}
                        canViewBom={canViewBom}
                        onSelectMaterial={onViewDetails}
                      />
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-sm">
                      <p className="text-fg-secondary">
                        {material.packingQuantity
                          ? `${formatNumber(material.packingQuantity)} / กล่อง`
                          : flowMeta?.flow === "raw" && material.ratio
                            ? `1 ${rawShapeMeta(material.materialType).unitTh} → ${formatNumber(material.ratio)} ชิ้น`
                            : "—"}
                      </p>
                      <p className="max-w-44 truncate text-xs text-fg-muted">
                        {loadingPointLabel(material) !== "—"
                          ? loadingPointLabel(material)
                          : locationTypeLabel(material)}
                      </p>
                    </TableCell>

                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        <StockProgressCell
                          quantity={quantity}
                          minimumStock={Number(material.minimumStock)}
                          unit={unitLabel(material)}
                        />
                      </TableCell>
                    )}

                    {stockByMaterialId && (
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={stockHealth.variant} dot>
                          {stockHealth.label}
                        </Badge>
                      </TableCell>
                    )}

                    {stockByMaterialId ? (
                      <TableCell className="whitespace-nowrap text-sm">
                        <span className="text-fg-secondary">
                          {balance?.lastReceivedAt
                            ? formatDate(balance.lastReceivedAt)
                            : formatDate(material.updatedAt)}
                        </span>
                        {balance?.lastReceivedBy ? (
                          <p
                            className="max-w-36 truncate text-xs text-fg-muted"
                            title={`ผู้รับเข้า ${balance.lastReceivedBy}`}
                          >
                            โดย {balance.lastReceivedBy}
                          </p>
                        ) : (
                          <p className="text-xs text-fg-muted">อัปเดต</p>
                        )}
                      </TableCell>
                    ) : (
                      <TableCell className="whitespace-nowrap text-sm">
                        <span
                          className="text-fg-secondary"
                          title={`สร้างเมื่อ ${formatDateTime(material.createdAt)}`}
                        >
                          {formatDate(material.createdAt)}
                        </span>
                        <p
                          className="text-xs text-fg-muted"
                          title={`แก้ไขล่าสุด ${formatDateTime(material.updatedAt)}`}
                        >
                          แก้ไข {formatDate(material.updatedAt)}
                        </p>
                      </TableCell>
                    )}

                    <TableCell className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        {material.isActive && receivable && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2.5 text-primary"
                            onClick={() => onReceive(material)}
                            aria-label={`รับเข้า ${material.code}`}
                          >
                            <Plus className="size-4" aria-hidden="true" />
                            รับเข้า
                          </Button>
                        )}
                        {material.isActive &&
                          !receivable &&
                          isProcessed &&
                          onProcess && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2.5 text-primary"
                              onClick={() => onProcess(material)}
                              aria-label={`แปรรูป ${material.code}`}
                            >
                              <Scissors className="size-3.5" aria-hidden="true" />
                              แปรรูป
                            </Button>
                          )}
                        {material.isActive && !receivable && isInternal && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2.5 text-primary"
                            onClick={() => onReceive(material)}
                            aria-label={`แผนผลิต ${material.code}`}
                          >
                            <ClipboardList
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            แผนผลิต
                          </Button>
                        )}
                        <MaterialActions
                          material={material}
                          flowMeta={flowMeta}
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
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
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
  groupByStock = false,
  embedded = false,
  footerProps,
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
}: MaterialCollectionProps & { footerProps?: CatalogFooterProps }) {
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
          groupRelated={groupRelated}
          groupByStock={groupByStock}
          embedded={embedded}
          footerProps={footerProps}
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

function SortableHead({
  label,
  field,
}: {
  label: string;
  field: MaterialSortField;
}) {
  return (
    <TableHead>
      <SortableButton label={label} field={field} />
    </TableHead>
  );
}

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

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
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
  groupByStock = false,
  embedded = false,
}: {
  groupByStock?: boolean;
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
          groupByStock={groupByStock}
          embedded={embedded}
          footerProps={view === "table" ? footerProps : undefined}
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
        />
      )}
    </div>
  );
}
