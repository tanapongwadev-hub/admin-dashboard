// Client-side view of the materials catalog (/materials/catalog).
//
// The server already loads every material that matches the API filters
// (search, active status, type, supplier, model, loading point, process line,
// sort), because the tab counts need all of them. The tab, the stock-status
// chip and the page only narrow that list, so they are derived here in the
// browser: switching them does not call the server again.

import type { Material, MaterialStockStatus, StockBalance } from "@/lib/api/materials";

export type CatalogTab = "all" | "raw" | "bom";

export const CATALOG_PAGE_SIZES = [20, 40, 60] as const;
const DEFAULT_PAGE_SIZE = 20;

// PIPE/SHEET/COIL are raw source materials (Material main). They are listed only
// in the Pipe / Sheet / Coil tab; their processed outputs stay in the normal tab.
const RAW_SHAPES = new Set(["PIPE", "SHEET", "COIL"]);
const STOCK_STATUSES = new Set<MaterialStockStatus>(["NORMAL", "LOW_STOCK", "OUT_OF_STOCK"]);

export interface CatalogViewParams {
  tab: CatalogTab;
  page: number;
  limit: number;
  stockStatus: MaterialStockStatus | undefined;
}

/** Reads the client-only view params from the URL. */
export function readCatalogViewParams(searchParams: URLSearchParams): CatalogViewParams {
  const tabParam = searchParams.get("tab");
  const tab: CatalogTab = tabParam === "raw" ? "raw" : tabParam === "bom" ? "bom" : "all";
  const requestedLimit = Number(searchParams.get("limit"));
  const limit = (CATALOG_PAGE_SIZES as readonly number[]).includes(requestedLimit) ? requestedLimit : DEFAULT_PAGE_SIZE;
  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  const status = searchParams.get("stockStatus") as MaterialStockStatus | null;
  const stockStatus = status && STOCK_STATUSES.has(status) ? status : undefined;
  return { tab, page, limit, stockStatus };
}

/** Same rule as cps-api's inventory stock status: ≤ 0 out, below minimum low. */
export function catalogStockStatus(material: Material, stockByMaterialId: Record<string, StockBalance>): MaterialStockStatus {
  const quantity = Number(stockByMaterialId[material.id]?.quantity ?? 0);
  if (quantity <= 0) return "OUT_OF_STOCK";
  return quantity < Number(material.minimumStock ?? 0) ? "LOW_STOCK" : "NORMAL";
}

export interface CatalogView {
  tabCounts: Record<CatalogTab, number>;
  /** Counts per stock status for the current tab; null without stock permission. */
  stockCounts: { all: number; NORMAL: number; LOW_STOCK: number; OUT_OF_STOCK: number } | null;
  rows: Material[];
  meta: { page: number; limit: number; totalItems: number; totalPages: number };
}

export function deriveCatalogView({
  materials,
  bomMaterialIds,
  stockByMaterialId,
  params,
}: {
  materials: Material[];
  bomMaterialIds: ReadonlySet<string>;
  stockByMaterialId: Record<string, StockBalance> | null;
  params: CatalogViewParams;
}): CatalogView {
  const byTab: Record<CatalogTab, Material[]> = { all: [], raw: [], bom: [] };
  for (const material of materials) {
    if (RAW_SHAPES.has(material.materialType)) byTab.raw.push(material);
    else byTab.all.push(material);
    if (bomMaterialIds.has(material.id)) byTab.bom.push(material);
  }
  const tabAll = byTab[params.tab];

  let stockCounts: CatalogView["stockCounts"] = null;
  let tabRows = tabAll;
  if (stockByMaterialId) {
    stockCounts = { all: tabAll.length, NORMAL: 0, LOW_STOCK: 0, OUT_OF_STOCK: 0 };
    const statuses = tabAll.map((material) => catalogStockStatus(material, stockByMaterialId));
    for (const status of statuses) stockCounts[status] += 1;
    if (params.stockStatus) tabRows = tabAll.filter((_, index) => statuses[index] === params.stockStatus);
  }

  const totalItems = tabRows.length;
  const totalPages = Math.ceil(totalItems / params.limit);
  const page = Math.min(params.page, Math.max(1, totalPages));
  return {
    tabCounts: { all: byTab.all.length, raw: byTab.raw.length, bom: byTab.bom.length },
    stockCounts,
    rows: tabRows.slice((page - 1) * params.limit, page * params.limit),
    meta: { page, limit: params.limit, totalItems, totalPages },
  };
}
