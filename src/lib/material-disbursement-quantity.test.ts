import { test } from "node:test";
import assert from "node:assert/strict";
import { editableDisbursementQuantity } from "./material-disbursement-quantity";

test("editable quantities retain database decimal precision", () => {
  assert.equal(editableDisbursementQuantity("99999999999999.1234"), "99999999999999.1234");
  assert.equal(editableDisbursementQuantity("10.0000"), "10");
  assert.equal(editableDisbursementQuantity("0.2500"), "0.25");
});
