/** Format processing history from either the legacy UTC API or the explicit-offset API. */
export function formatMaterialProcessingTime(value: string): string {
  // The current API's UTC process serializes Bangkok wall time with a Z suffix.
  // The corrected API emits an explicit +07:00 offset instead.
  const timestamp = new Date(value.endsWith("Z") ? `${value.slice(0, -1)}+07:00` : value);
  return Number.isNaN(timestamp.getTime())
    ? "ไม่สามารถโหลดวันที่"
    : timestamp.toLocaleString("th-TH", { timeZone: "Asia/Bangkok" });
}
