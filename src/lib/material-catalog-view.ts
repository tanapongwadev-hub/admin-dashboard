// Client-side view model of the materials catalog (/materials/catalog).
//
// Classifies every material into one of three non-overlapping operational
// flows so each archetype can be browsed, filtered, and rendered according
// to how it physically moves through the factory:
//   1. `normal`   — รายการปกติ: ready-to-use PCS items, sub-classified into
//                   `purchased` (รับเข้าตรงจากซัพพลายเออร์) and `processed`
//                   (ชิ้นงานหลังแปรรูปจาก Pipe/Sheet/Coil).
//   2. `raw`      — Pipe / Sheet / Coil: raw source materials paired with
//                   their processed PCS output (`processingMaterial`).
//   3. `internal` — วัสดุภายใน: in-house manufactured materials
//                   (`locationType === "internal"` or owning a Material BOM).
// Plus `all` (ทั้งหมด) so cross-catalog search and stock triage never hide a
// matching item behind another tab.

import type { Material, MaterialStockStatus, StockBalance } from "@/lib/api/materials";

export type CatalogTab = "all" | "normal" | "raw" | "internal";
export type MaterialFlowKind = "normal" | "raw" | "internal";
export type NormalOriginFilter = "all" | "purchased" | "processed";
export type RawShapeFilter = "all" | "PIPE" | "SHEET" | "COIL";
export type InternalBomFilter = "all" | "with_bom" | "without_bom";

export const CATALOG_PAGE_SIZES = [20, 40, 60] as const;
const DEFAULT_PAGE_SIZE = 20;

const RAW_SHAPES = new Set(["PIPE", "SHEET", "COIL"]);
const STOCK_STATUSES = new Set<MaterialStockStatus>(["NORMAL", "LOW_STOCK", "OUT_OF_STOCK"]);

export interface MaterialFlowMeta {
  flow: MaterialFlowKind;
  /** For `normal` items: whether stock comes from direct purchase or raw processing. */
  origin: "purchased" | "processed" | "raw_source" | "in_house";
  hasBom: boolean;
  isProcessedOutput: boolean;
  /** Parent raw material (PIPE/SHEET/COIL) when this item is a processed output. */
  sourceRawMaterial: Material | null;
  /** Destination PCS material from the full catalog when this item is a raw source. */
  outputMaterial: Material | null;
}

export interface CatalogViewParams {
  tab: CatalogTab;
  page: number;
  limit: number;
  stockStatus: MaterialStockStatus | undefined;
  /** Sub-filter within `normal` tab */
  origin: NormalOriginFilter;
  /** Sub-filter within `raw` tab */
  shape: RawShapeFilter;
  /** Sub-filter within `internal` tab */
  bomState: InternalBomFilter;
}

/** Reads the client-only view params from the URL (supports legacy `tab=bom` alias). */
export function readCatalogViewParams(searchParams: URLSearchParams): CatalogViewParams {
  const tabParam = searchParams.get("tab");
  const tab: CatalogTab =
    tabParam === "normal"
      ? "normal"
      : tabParam === "raw"
        ? "raw"
        : tabParam === "internal" || tabParam === "bom"
          ? "internal"
          : "all";

  const requestedLimit = Number(searchParams.get("limit"));
  const limit = (CATALOG_PAGE_SIZES as readonly number[]).includes(requestedLimit)
    ? requestedLimit
    : DEFAULT_PAGE_SIZE;
  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  const status = searchParams.get("stockStatus") as MaterialStockStatus | null;
  const stockStatus = status && STOCK_STATUSES.has(status) ? status : undefined;

  const originParam = searchParams.get("origin");
  const origin: NormalOriginFilter =
    originParam === "purchased" || originParam === "processed" ? originParam : "all";

  const shapeParam = searchParams.get("shape");
  const shape: RawShapeFilter =
    shapeParam === "PIPE" || shapeParam === "SHEET" || shapeParam === "COIL" ? shapeParam : "all";

  const bomParam = searchParams.get("bomState");
  const bomState: InternalBomFilter =
    bomParam === "with_bom" || bomParam === "without_bom" ? bomParam : "all";

  return { tab, page, limit, stockStatus, origin, shape, bomState };
}

/** Same rule as cps-api's inventory stock status: ≤ 0 out, below minimum low. */
export function catalogStockStatus(
  material: Material,
  stockByMaterialId: Record<string, StockBalance>,
): MaterialStockStatus {
  const quantity = Number(stockByMaterialId[material.id]?.quantity ?? 0);
  if (quantity <= 0) return "OUT_OF_STOCK";
  return quantity < Number(material.minimumStock ?? 0) ? "LOW_STOCK" : "NORMAL";
}

export function classifyMaterialFlow(
  material: Material,
  bomMaterialIds: ReadonlySet<string>,
): MaterialFlowKind {
  if (RAW_SHAPES.has(material.materialType)) return "raw";
  if (bomMaterialIds.has(material.id) || material.locationType === "internal") return "internal";
  return "normal";
}

export function buildMaterialFlowMap({
  materials,
  bomMaterialIds,
  processedOutputIds = new Set<string>(),
}: {
  materials: Material[];
  bomMaterialIds: ReadonlySet<string>;
  processedOutputIds?: ReadonlySet<string>;
}): Map<string, MaterialFlowMeta> {
  const byId = new Map(materials.map((m) => [m.id, m]));
  const sourceByOutputId = new Map<string, Material>();
  for (const material of materials) {
    if (material.processingMaterialId) {
      sourceByOutputId.set(material.processingMaterialId, material);
    } else if (material.processingMaterial?.id) {
      sourceByOutputId.set(material.processingMaterial.id, material);
    }
  }

  const map = new Map<string, MaterialFlowMeta>();
  for (const material of materials) {
    const flow = classifyMaterialFlow(material, bomMaterialIds);
    const hasBom = bomMaterialIds.has(material.id);
    const sourceRawMaterial = sourceByOutputId.get(material.id) ?? null;
    const isProcessedOutput =
      processedOutputIds.has(material.id) || sourceRawMaterial !== null;
    const outputId = material.processingMaterialId ?? material.processingMaterial?.id ?? null;
    const outputMaterial = outputId ? (byId.get(outputId) ?? null) : null;

    const origin: MaterialFlowMeta["origin"] =
      flow === "raw"
        ? "raw_source"
        : flow === "internal"
          ? "in_house"
          : isProcessedOutput
            ? "processed"
            : "purchased";

    map.set(material.id, {
      flow,
      origin,
      hasBom,
      isProcessedOutput,
      sourceRawMaterial,
      outputMaterial,
    });
  }
  return map;
}

export interface CatalogView {
  tabCounts: Record<CatalogTab, number>;
  normalCounts: Record<NormalOriginFilter, number>;
  rawShapeCounts: Record<RawShapeFilter, number>;
  internalBomCounts: Record<InternalBomFilter, number>;
  /** Counts per stock status for the current tab + sub-filter; null without stock permission. */
  stockCounts: { all: number; NORMAL: number; LOW_STOCK: number; OUT_OF_STOCK: number } | null;
  flowById: Map<string, MaterialFlowMeta>;
  rows: Material[];
  meta: { page: number; limit: number; totalItems: number; totalPages: number };
}

export function deriveCatalogView({
  materials,
  bomMaterialIds,
  processedOutputIds = new Set<string>(),
  stockByMaterialId,
  params,
}: {
  materials: Material[];
  bomMaterialIds: ReadonlySet<string>;
  processedOutputIds?: ReadonlySet<string>;
  stockByMaterialId: Record<string, StockBalance> | null;
  params: Partial<CatalogViewParams> & Pick<CatalogViewParams, "tab" | "page" | "limit" | "stockStatus">;
}): CatalogView {
  const originFilter = params.origin ?? "all";
  const shapeFilter = params.shape ?? "all";
  const bomFilter = params.bomState ?? "all";

  const flowById = buildMaterialFlowMap({ materials, bomMaterialIds, processedOutputIds });

  const byTab: Record<CatalogTab, Material[]> = {
    all: materials,
    normal: [],
    raw: [],
    internal: [],
  };

  const normalCounts: Record<NormalOriginFilter, number> = { all: 0, purchased: 0, processed: 0 };
  const rawShapeCounts: Record<RawShapeFilter, number> = { all: 0, PIPE: 0, SHEET: 0, COIL: 0 };
  const internalBomCounts: Record<InternalBomFilter, number> = { all: 0, with_bom: 0, without_bom: 0 };

  for (const material of materials) {
    const info = flowById.get(material.id)!;
    if (info.flow === "raw") {
      byTab.raw.push(material);
      rawShapeCounts.all += 1;
      if (material.materialType === "PIPE" || material.materialType === "SHEET" || material.materialType === "COIL") {
        rawShapeCounts[material.materialType] += 1;
      }
    } else if (info.flow === "internal") {
      byTab.internal.push(material);
      internalBomCounts.all += 1;
      if (info.hasBom) internalBomCounts.with_bom += 1;
      else internalBomCounts.without_bom += 1;
    } else {
      byTab.normal.push(material);
      normalCounts.all += 1;
      if (info.origin === "processed") normalCounts.processed += 1;
      else normalCounts.purchased += 1;
    }
  }

  // Also include raw materials whose paired processed output matched a search,
  // or normal items filtering by sub-facet:
  let tabScoped = byTab[params.tab];
  if (params.tab === "normal" && originFilter !== "all") {
    tabScoped = tabScoped.filter((m) => flowById.get(m.id)?.origin === originFilter);
  } else if (params.tab === "raw" && shapeFilter !== "all") {
    tabScoped = tabScoped.filter((m) => m.materialType === shapeFilter);
  } else if (params.tab === "internal" && bomFilter !== "all") {
    tabScoped = tabScoped.filter((m) =>
      bomFilter === "with_bom" ? flowById.get(m.id)?.hasBom : !flowById.get(m.id)?.hasBom,
    );
  }

  let stockCounts: CatalogView["stockCounts"] = null;
  let filteredRows = tabScoped;
  if (stockByMaterialId) {
    stockCounts = { all: tabScoped.length, NORMAL: 0, LOW_STOCK: 0, OUT_OF_STOCK: 0 };
    const statuses = tabScoped.map((material) => catalogStockStatus(material, stockByMaterialId));
    for (const status of statuses) stockCounts[status] += 1;
    if (params.stockStatus) {
      filteredRows = tabScoped.filter((_, index) => statuses[index] === params.stockStatus);
    }
  }

  const totalItems = filteredRows.length;
  const totalPages = Math.ceil(totalItems / params.limit);
  const page = Math.min(params.page, Math.max(1, totalPages));
  return {
    tabCounts: {
      all: byTab.all.length,
      normal: byTab.normal.length,
      raw: byTab.raw.length,
      internal: byTab.internal.length,
    },
    normalCounts,
    rawShapeCounts,
    internalBomCounts,
    stockCounts,
    flowById,
    rows: filteredRows.slice((page - 1) * params.limit, page * params.limit),
    meta: { page, limit: params.limit, totalItems, totalPages },
  };
}
