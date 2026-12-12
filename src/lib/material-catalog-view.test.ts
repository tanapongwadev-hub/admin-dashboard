import { test } from "node:test";
import assert from "node:assert/strict";
import type { Material, StockBalance } from "@/lib/api/materials";
import { deriveCatalogView, readCatalogViewParams } from "./material-catalog-view";

const material = (
  id: string,
  materialType: string,
  minimumStock = "0",
  extra: Partial<Material> = {},
) =>
  ({
    id,
    code: id,
    name: id,
    materialType,
    minimumStock,
    ...extra,
  }) as unknown as Material;

const stock = (materialId: string, quantity: string) =>
  ({ materialId, quantity }) as StockBalance;

const materials = [
  material("pc-buy", "PCS", "10"),
  material("pc-cut", "PCS", "10"),
  material("pipe-1", "PIPE", "0", { processingMaterialId: "pc-cut", ratio: 20 }),
  material("sheet-1", "SHEET", "5"),
  material("bom-1", "PCS", "0"),
  material("int-nobom", "PCS", "0", { locationType: "internal" }),
];

const stockByMaterialId = {
  "pc-buy": stock("pc-buy", "50"), // normal
  "pc-cut": stock("pc-cut", "5"), // low
  "pipe-1": stock("pipe-1", "0"), // out
  "sheet-1": stock("sheet-1", "10"), // normal
};
const bomIds = new Set(["bom-1"]);

test("readCatalogViewParams falls back to defaults and supports legacy tab=bom alias", () => {
  assert.deepEqual(
    readCatalogViewParams(new URLSearchParams("tab=x&page=-3&limit=7&stockStatus=BAD")),
    {
      tab: "all",
      page: 1,
      limit: 20,
      stockStatus: undefined,
      origin: "all",
      shape: "all",
      bomState: "all",
    },
  );
  assert.deepEqual(
    readCatalogViewParams(
      new URLSearchParams("tab=raw&page=2&limit=40&stockStatus=LOW_STOCK&shape=PIPE"),
    ),
    {
      tab: "raw",
      page: 2,
      limit: 40,
      stockStatus: "LOW_STOCK",
      origin: "all",
      shape: "PIPE",
      bomState: "all",
    },
  );
  assert.equal(readCatalogViewParams(new URLSearchParams("tab=bom")).tab, "internal");
  assert.equal(readCatalogViewParams(new URLSearchParams("tab=normal&origin=processed")).origin, "processed");
});

test("classifies all materials into non-overlapping normal, raw, and internal flows while keeping all complete", () => {
  const allView = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "all", page: 1, limit: 20, stockStatus: undefined },
  });
  assert.deepEqual(allView.tabCounts, {
    all: 6,
    normal: 2,
    raw: 2,
    internal: 2,
  });
  assert.equal(allView.rows.length, 6);

  // Normal tab distinguishes purchased vs processed outputs (linked from pipe-1)
  const normalView = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "normal", page: 1, limit: 20, stockStatus: undefined, origin: "processed" },
  });
  assert.deepEqual(normalView.normalCounts, { all: 2, purchased: 1, processed: 1 });
  assert.deepEqual(normalView.rows.map((m) => m.id), ["pc-cut"]);
  assert.equal(normalView.flowById.get("pc-cut")?.sourceRawMaterial?.id, "pipe-1");

  // Raw tab splits PIPE / SHEET / COIL and resolves outputMaterial
  const rawPipeView = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "raw", page: 1, limit: 20, stockStatus: undefined, shape: "PIPE" },
  });
  assert.deepEqual(rawPipeView.rawShapeCounts, { all: 2, PIPE: 1, SHEET: 1, COIL: 0 });
  assert.deepEqual(rawPipeView.rows.map((m) => m.id), ["pipe-1"]);
  assert.equal(rawPipeView.flowById.get("pipe-1")?.outputMaterial?.id, "pc-cut");

  // Internal tab combines BOM owners and locationType === "internal"
  const internalView = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "internal", page: 1, limit: 20, stockStatus: undefined, bomState: "with_bom" },
  });
  assert.deepEqual(internalView.internalBomCounts, { all: 2, with_bom: 1, without_bom: 1 });
  assert.deepEqual(internalView.rows.map((m) => m.id), ["bom-1"]);
});

test("the stock-status chip filters rows within the active tab and sub-filter while keeping counts for every status", () => {
  const view = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "normal", page: 1, limit: 20, stockStatus: "LOW_STOCK" },
  });
  assert.deepEqual(view.rows.map((m) => m.id), ["pc-cut"]);
  assert.deepEqual(view.stockCounts, { all: 2, NORMAL: 1, LOW_STOCK: 1, OUT_OF_STOCK: 0 });
  assert.equal(view.meta.totalItems, 1);
});

test("without stock permission there are no counts and no stock filtering", () => {
  const view = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId: null,
    params: { tab: "normal", page: 1, limit: 20, stockStatus: "LOW_STOCK" },
  });
  assert.equal(view.stockCounts, null);
  assert.equal(view.rows.length, 2);
});

test("pages are clamped to the last page", () => {
  const many = Array.from({ length: 45 }, (_, i) => material(`m-${i}`, "PCS"));
  const view = deriveCatalogView({
    materials: many,
    bomMaterialIds: new Set(),
    stockByMaterialId: null,
    params: { tab: "all", page: 9, limit: 20, stockStatus: undefined },
  });
  assert.deepEqual(view.meta, { page: 3, limit: 20, totalItems: 45, totalPages: 3 });
  assert.equal(view.rows.length, 5);
  assert.equal(view.rows[0].id, "m-40");
});
