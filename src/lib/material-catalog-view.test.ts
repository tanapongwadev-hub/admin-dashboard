import { test } from "node:test";
import assert from "node:assert/strict";
import type { Material, StockBalance } from "@/lib/api/materials";
import { deriveCatalogView, readCatalogViewParams } from "./material-catalog-view";

const material = (id: string, materialType: string, minimumStock = "0") =>
  ({ id, code: id, name: id, materialType, minimumStock }) as unknown as Material;
const stock = (materialId: string, quantity: string) => ({ materialId, quantity }) as StockBalance;

const materials = [
  material("pc-1", "PCS", "10"),
  material("pc-2", "PCS", "10"),
  material("pipe-1", "PIPE"),
  material("bom-1", "PCS"),
];
const stockByMaterialId = {
  "pc-1": stock("pc-1", "50"), // normal
  "pc-2": stock("pc-2", "5"), // low
  "pipe-1": stock("pipe-1", "0"), // out
};
const bomIds = new Set(["bom-1"]);

test("readCatalogViewParams falls back to defaults for missing or invalid values", () => {
  assert.deepEqual(readCatalogViewParams(new URLSearchParams("tab=x&page=-3&limit=7&stockStatus=BAD")), {
    tab: "all",
    page: 1,
    limit: 20,
    stockStatus: undefined,
  });
  assert.deepEqual(readCatalogViewParams(new URLSearchParams("tab=raw&page=2&limit=40&stockStatus=LOW_STOCK")), {
    tab: "raw",
    page: 2,
    limit: 40,
    stockStatus: "LOW_STOCK",
  });
});

test("tabs split raw shapes from normal materials; the BOM tab lists BOM owners", () => {
  const view = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "all", page: 1, limit: 20, stockStatus: undefined },
  });
  assert.deepEqual(view.tabCounts, { all: 3, raw: 1, bom: 1 });
  assert.deepEqual(view.rows.map((m) => m.id), ["pc-1", "pc-2", "bom-1"]);
  assert.deepEqual(view.stockCounts, { all: 3, NORMAL: 1, LOW_STOCK: 1, OUT_OF_STOCK: 1 });

  const raw = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "raw", page: 1, limit: 20, stockStatus: undefined },
  });
  assert.deepEqual(raw.rows.map((m) => m.id), ["pipe-1"]);
});

test("the stock-status chip filters rows but keeps counts for every status", () => {
  const view = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId,
    params: { tab: "all", page: 1, limit: 20, stockStatus: "LOW_STOCK" },
  });
  assert.deepEqual(view.rows.map((m) => m.id), ["pc-2"]);
  assert.equal(view.stockCounts?.all, 3);
  assert.equal(view.meta.totalItems, 1);
});

test("without stock permission there are no counts and no stock filtering", () => {
  const view = deriveCatalogView({
    materials,
    bomMaterialIds: bomIds,
    stockByMaterialId: null,
    params: { tab: "all", page: 1, limit: 20, stockStatus: "LOW_STOCK" },
  });
  assert.equal(view.stockCounts, null);
  assert.equal(view.rows.length, 3);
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
