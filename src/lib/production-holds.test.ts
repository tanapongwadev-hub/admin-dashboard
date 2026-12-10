import { strict as assert } from "node:assert";
import { test } from "node:test";
import { defaultPartQuantity, isOverdue, validateDefectRows } from "./production-holds";

test("replacement quantity uses exact decimal arithmetic", () => {
  assert.equal(defaultPartQuantity("1.5", 3), "4.5");
  assert.equal(defaultPartQuantity("2.0000", 2), "4");
});
test("repair details and due dates are validated", () => {
  assert.equal(isOverdue("2026-11-28", "2026-11-29"), true);
  assert.equal(isOverdue("2026-11-29", "2026-11-29"), false);
  assert.deepEqual(validateDefectRows([{ type: "REPAIR", reasonId: "", repairerName: "", dueDate: "2026-11-28" }], "2026-11-29"), {
    "0.reasonId": "กรุณาเลือกสาเหตุ", "0.repairerName": "กรุณาระบุผู้รับไปซ่อม", "0.dueDate": "กำหนดเสร็จต้องไม่ก่อนวันนี้",
  });
  assert.deepEqual(validateDefectRows([{ type: "SCRAP", reasonId: "1" }], "2026-11-29"), {});
});
