import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CommercialTraceSections } from "./commercial-trace";
import type { CommercialTrace } from "@/lib/api/production-lots";

test("commercial trace preserves fractional material quantities", () => {
  const trace: CommercialTrace = {
    query: "test", scope: "BOX", production: null, boxes: [], sales: [],
    access: { sales: true, materials: true },
    materialLots: [{ source: "REPLACEMENT", materialCode: "M1", materialName: "Material", internalLotNo: "LOT1", supplierLotNo: null, receiveDate: "2026-12-01", supplierName: null, issuedQty: 0.25, unit: "kg", jobOrderCode: "JO1", pickedDate: null }],
  };
  assert.match(renderToStaticMarkup(<CommercialTraceSections trace={trace} />), /0\.25 kg/);
});
