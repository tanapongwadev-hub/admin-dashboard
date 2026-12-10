export type DefectType = "SCRAP" | "REPLACEMENT" | "REPAIR";
export interface DefectRowDraft {
  type: DefectType;
  reasonId: string;
  repairerName?: string;
  dueDate?: string;
}
export const HOLD_TYPE_LABELS: Record<DefectType, string> = {
  SCRAP: "เสียทิ้ง", REPLACEMENT: "ต้องเบิกใหม่", REPAIR: "รอซ่อม",
};

export function defaultPartQuantity(qtyPerPiece: string, pieces: number): string {
  if (!/^\d+(?:\.\d+)?$/.test(qtyPerPiece) || !Number.isSafeInteger(pieces) || pieces < 0) return "0";
  const [whole, fraction = ""] = qtyPerPiece.split(".");
  const value = BigInt(whole + fraction) * BigInt(pieces);
  if (!fraction.length) return value.toString();
  const digits = value.toString().padStart(fraction.length + 1, "0");
  const decimal = digits.slice(-fraction.length).replace(/0+$/, "");
  return decimal ? `${digits.slice(0, -fraction.length)}.${decimal}` : digits.slice(0, -fraction.length);
}

export const isOverdue = (dueDate: string, today: string) => dueDate < today;

export function validateDefectRows(rows: DefectRowDraft[], today: string): Record<string, string> {
  const errors: Record<string, string> = {};
  rows.forEach((row, index) => {
    if (!row.reasonId) errors[`${index}.reasonId`] = "กรุณาเลือกสาเหตุ";
    if (row.type !== "REPAIR") return;
    if (!row.repairerName?.trim()) errors[`${index}.repairerName`] = "กรุณาระบุผู้รับไปซ่อม";
    if (!row.dueDate) errors[`${index}.dueDate`] = "กรุณาระบุกำหนดเสร็จ";
    else if (isOverdue(row.dueDate, today)) errors[`${index}.dueDate`] = "กำหนดเสร็จต้องไม่ก่อนวันนี้";
  });
  return errors;
}
