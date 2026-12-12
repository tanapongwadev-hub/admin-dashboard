"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import {
  Pencil,
  Ban,
  RotateCcw,
  ImageOff,
  Eye,
  PackagePlus,
  ClipboardList,
  ArrowDownToLine,
  ArrowUpFromLine,
  Network,
  Trash2,
  Printer,
  Scissors,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RowActionsMenu, type RowAction } from "@/components/ui/row-actions-menu";
import type { ViewMode } from "@/hooks/use-view-mode";
import type { Material, StockBalance } from "@/lib/api/materials";
import type { CatalogTab, MaterialFlowMeta } from "@/lib/material-catalog-view";

export interface MaterialCollectionProps {
  materials: Material[];
  /** Active catalog lens; customizes table columns and cards per material archetype. */
  mode?: CatalogTab;
  /** Precomputed flow metadata per material id. */
  flowById?: ReadonlyMap<string, MaterialFlowMeta>;
  groupRelated?: boolean;
  /** Group table rows into collapsible Stock Health bands (Datatable 16 pattern). */
  groupByStock?: boolean;
  /** When true, omits outer card border/padding so it sits seamlessly inside DataTableShell. */
  embedded?: boolean;
  collectionHeader?: ReactNode;
  view: ViewMode;
  canEdit: boolean;
  canDelete: boolean;
  canViewBom?: boolean;
  stockByMaterialId: Record<string, StockBalance> | null;
  onEdit: (material: Material) => void;
  onToggleStatus: (material: Material) => void;
  onViewDetails: (material: Material) => void;
  onReceive: (material: Material) => void;
  /** Navigates to /material-processing pre-filtered for raw or processed-output items. */
  onProcess?: (material: Material) => void;
  isReceivable?: (material: Material) => boolean;
  onViewReceivingHistory: (material: Material) => void;
  onViewDisbursementHistory: (material: Material) => void;
  onViewBomUsage: (material: Material) => void;
  onDeletePermanent?: (material: Material) => void;
  onPrintQr?: (material: Material) => void;
}

export type MaterialRowProps = Omit<MaterialCollectionProps, "materials" | "view"> & {
  material: Material;
  flowMeta?: MaterialFlowMeta;
  onPreview: (material: Material) => void;
};
export type StockTone = "muted" | "warning" | "primary";

export function MaterialStatus({ material }: { material: Material }) {
  return (
    <Badge variant={material.isActive ? "success" : "neutral"} dot>
      {material.isActive ? "ใช้งาน" : "ไม่ใช้งาน"}
    </Badge>
  );
}

const TYPE_BADGE_VARIANT: Record<string, "primary" | "info" | "warning"> = {
  PC: "primary",
  OF: "info",
  OF_MAT: "warning",
};
export function MaterialTypeTag({ material }: { material: Material }) {
  if (!material.type) return null;
  const label = material.type === "OF_MAT" ? "OF-MAT" : material.type;
  return (
    <Badge variant={TYPE_BADGE_VARIANT[material.type] ?? "neutral"} className="shrink-0">
      {label}
    </Badge>
  );
}

const RAW_SHAPE_META: Record<string, { label: string; shortTh: string; unitTh: string }> = {
  PIPE: { label: "PIPE · ท่อ/เส้น", shortTh: "ท่อ/เส้น", unitTh: "เส้น" },
  SHEET: { label: "SHEET · แผ่น", shortTh: "แผ่น", unitTh: "แผ่น" },
  COIL: { label: "COIL · ม้วน", shortTh: "ม้วน", unitTh: "ม้วน" },
};

export function rawShapeMeta(shape?: string | null) {
  if (shape && RAW_SHAPE_META[shape]) return RAW_SHAPE_META[shape];
  return { label: shape || "PCS", shortTh: "ชิ้น", unitTh: "หน่วย" };
}

export function locationTypeLabel(material: Material): string {
  if (material.locationType === "internal") return "ภายใน";
  if (material.locationType === "external") return "ภายนอก";
  return "—";
}

export function getStockTone(quantity: number, minimumStock = 0): StockTone {
  if (quantity <= 0) return "muted";
  if (quantity < minimumStock) return "warning";
  return "primary";
}

export function getStockHealthLabel(tone: StockTone): {
  label: string;
  variant: "success" | "warning" | "danger";
} {
  if (tone === "muted") return { label: "หมดสต็อก", variant: "danger" };
  if (tone === "warning") return { label: "สต็อกต่ำ", variant: "warning" };
  return { label: "สต็อกปกติ", variant: "success" };
}

export function supplierNames(material: Material): string {
  return material.suppliers.length > 0
    ? material.suppliers.map((s) => s.nameEn ?? s.nameTh ?? s.code).join(", ")
    : "—";
}

export function shapeLabel(material: Material): string {
  return material.ratio ? `${material.materialType} · ${material.ratio}` : material.materialType;
}

export function unitLabel(material: Material): string {
  return material.unit?.nameTh ?? material.unit?.nameEn ?? material.unit?.code ?? "—";
}

export function modelLabel(material: Material): string {
  return material.model?.nameEn ?? material.model?.nameTh ?? material.model?.code ?? "—";
}

export function deliveryLabel(material: Material): string {
  return material.deliveryType?.nameEn ?? material.deliveryType?.nameTh ?? material.deliveryType?.code ?? "—";
}

export function materialTypeLabel(material: Material): string {
  return material.materialTypeMaster?.nameTh || material.materialTypeMaster?.code || "—";
}

export function loadingPointLabel(material: Material): string {
  return material.loadingPoint?.nameTh ?? material.loadingPoint?.nameEn ?? material.loadingPoint?.code ?? "—";
}

export function processLineLabel(material: Material): string {
  return material.processLineName ?? "—";
}

export function specificationLabel(material: Material): string {
  return material.specification ?? "—";
}

export function descriptionLabel(material: Material): string {
  return material.description ?? "—";
}

export function MaterialThumbnail({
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
        className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-fg-muted"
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
      onClick={() => onPreview(material as Material)}
      aria-label={`ดูรูปภาพเต็มของ ${material.name}`}
      className="relative block size-10 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border bg-surface-2"
    >
      <Image
        src={imagePath}
        alt={`Material image: ${material.name}`}
        fill
        sizes="40px"
        className="object-cover"
        onError={() => setFailedPath(imagePath)}
      />
    </button>
  );
}

// Pure — exported for tests. Groups actions logically via `group` so
// RowActionsMenu renders clean visual dividers instead of a flat 9-item list.
export function getMaterialRowActions(
  material: Material,
  canEdit: boolean,
  canDelete: boolean,
  handlers: {
    onEdit: (material: Material) => void;
    onToggleStatus: (material: Material) => void;
    onViewDetails?: (material: Material) => void;
    onReceive?: (material: Material) => void;
    onProcess?: (material: Material) => void;
    flowMeta?: MaterialFlowMeta;
    isReceivable?: (material: Material) => boolean;
    onViewReceivingHistory?: (material: Material) => void;
    onViewDisbursementHistory?: (material: Material) => void;
    onViewBomUsage?: (material: Material) => void;
    onDeletePermanent?: (material: Material) => void;
    onPrintQr?: (material: Material) => void;
  },
): RowAction[] {
  const actions: RowAction[] = [];
  const receivable = handlers.isReceivable?.(material) !== false;
  const isInternal =
    material.locationType === "internal" || handlers.flowMeta?.flow === "internal";
  const canJumpToProcess =
    !!handlers.onProcess &&
    (handlers.flowMeta?.flow === "raw" || handlers.flowMeta?.isProcessedOutput);

  if (handlers.onViewDetails) {
    actions.push({
      label: "ดูรายละเอียด",
      icon: Eye,
      onSelect: () => handlers.onViewDetails!(material),
      variant: "default",
      group: "inspect",
    });
  }
  if (handlers.onReceive && receivable) {
    actions.push({
      label: "รับเข้า",
      icon: PackagePlus,
      onSelect: () => handlers.onReceive!(material),
      variant: "default",
      group: "operate",
    });
  }
  if (canJumpToProcess) {
    actions.push({
      label: "ไปหน้าแปรรูป",
      icon: Scissors,
      onSelect: () => handlers.onProcess!(material),
      variant: "default",
      group: "operate",
    });
  }
  if (handlers.onReceive && !receivable && isInternal) {
    actions.push({
      label: "สร้างแผนผลิต",
      icon: ClipboardList,
      onSelect: () => handlers.onReceive!(material),
      variant: "default",
      group: "operate",
    });
  }
  if (handlers.onViewReceivingHistory && receivable) {
    actions.push({
      label: "รายการรับเข้า",
      icon: ArrowDownToLine,
      onSelect: () => handlers.onViewReceivingHistory!(material),
      variant: "default",
      group: "history",
    });
  }
  if (handlers.onViewDisbursementHistory) {
    actions.push({
      label: "รายการจ่ายออก",
      icon: ArrowUpFromLine,
      onSelect: () => handlers.onViewDisbursementHistory!(material),
      variant: "default",
      group: "history",
    });
  }
  if (handlers.onPrintQr) {
    actions.push({
      label: "พิมพ์ QR กล่องที่คงเหลือ",
      icon: Printer,
      onSelect: () => handlers.onPrintQr!(material),
      variant: "default",
      group: "history",
    });
  }
  if (handlers.onViewBomUsage) {
    actions.push({
      label: "BOM / Products",
      icon: Network,
      onSelect: () => handlers.onViewBomUsage!(material),
      variant: "default",
      group: "history",
    });
  }
  if (canEdit) {
    actions.push({
      label: "แก้ไข",
      icon: Pencil,
      onSelect: () => handlers.onEdit(material),
      variant: "default",
      group: "manage",
    });
  }
  if (canDelete) {
    actions.push(
      material.isActive
        ? {
            label: "ปิดใช้งาน",
            icon: Ban,
            onSelect: () => handlers.onToggleStatus(material),
            variant: "danger",
          }
        : {
            label: "เปิดใช้งาน",
            icon: RotateCcw,
            onSelect: () => handlers.onToggleStatus(material),
            variant: "default",
            group: "manage",
          },
    );
  }
  if (canDelete && handlers.onDeletePermanent) {
    actions.push({
      label: "ลบถาวร",
      icon: Trash2,
      onSelect: () => handlers.onDeletePermanent?.(material),
      variant: "danger",
    });
  }
  return actions;
}

export function MaterialActions({
  material,
  flowMeta,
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
}: Omit<MaterialCollectionProps, "materials" | "view" | "stockByMaterialId" | "flowById" | "mode"> & {
  material: Material;
  flowMeta?: MaterialFlowMeta;
}) {
  return (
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
  );
}
