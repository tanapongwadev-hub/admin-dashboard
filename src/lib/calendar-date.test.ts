import assert from "node:assert/strict";
import test from "node:test";
import { addMonths, countDays, isIsoDate, monthWeeks, presetRanges, visibleMonth } from "./calendar-date";

test("month arithmetic keeps a real day", () => {
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2026-01-15", -1), "2025-12-15");
  assert.equal(isIsoDate("2026-02-31"), false);
  assert.equal(isIsoDate("2026-12-12"), true);
});

test("month grid is six Sunday-first weeks", () => {
  const weeks = monthWeeks("2026-12-12");
  assert.equal(weeks.length, 6);
  assert.equal(weeks[0][0], "2026-11-29");
  assert.equal(weeks[0][2], "2026-12-01");
});

test("visible months move only as far as needed", () => {
  assert.equal(visibleMonth("2026-11-01", "2026-12-20", 2), "2026-11-01");
  assert.equal(visibleMonth("2026-11-01", "2027-01-02", 2), "2026-12-01");
  assert.equal(visibleMonth("2026-11-01", "2026-09-30", 2), "2026-09-01");
  assert.equal(visibleMonth("2026-11-01", "2026-12-20", 1), "2026-12-01");
});

test("preset ranges end today or cover whole months", () => {
  const ranges = Object.fromEntries(presetRanges("2026-01-05").map((item) => [item.label, [item.from, item.to]]));
  assert.deepEqual(ranges["7 วันล่าสุด"], ["2025-12-30", "2026-01-05"]);
  assert.deepEqual(ranges["30 วันล่าสุด"], ["2025-12-07", "2026-01-05"]);
  assert.deepEqual(ranges["เดือนนี้"], ["2026-01-01", "2026-01-05"]);
  assert.deepEqual(ranges["เดือนก่อน"], ["2025-12-01", "2025-12-31"]);
  assert.equal(countDays("2025-12-30", "2026-01-05"), 7);
  assert.equal(countDays("2026-12-12", "2026-12-12"), 1);
});
