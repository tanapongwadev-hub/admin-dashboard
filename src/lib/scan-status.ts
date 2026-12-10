// Turns the two existing QR trace results (materials: MAIN/SUB QR, production:
// box / transfer tag / lot) into one shape for the /scan page, so a shop-floor
// user sees "what is this and where is it now" the same way for any code.
import type { MainQrTrace, QrTrace, SubQrTrace } from "@/lib/api/material-traceability";
import type { ScanResult, TransferTagTrace } from "@/lib/api/production-lots";

export type ScanTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface ScanStatus {
  domain: "material" | "product";
  /** What the scanned code is, in Thai (e.g. "กล่องวัสดุ"). */
  kindLabel: string;
  code: string;
  /** Item code · name. */
  title: string;
  status: { label: string; tone: ScanTone };
  /** The one number that matters most, e.g. pieces left in the box. */
  headline: { label: string; value: string; unit: string } | null;
  facts: Array<{ label: string; value: string }>;
  /** Set when the scanned label is outdated or otherwise needs attention. */
  notice: string | null;
  /** Full history page for this code. */
  href: string;
}

const num = (value: number | string | null | undefined) =>
  Number(value ?? 0).toLocaleString("th-TH", { maximumFractionDigits: 0 });

export function thaiDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }).format(date);
}

const itemTitle = (item: { code: string; name: string } | null | undefined) =>
  item ? `${item.code} · ${item.name}` : "ไม่ทราบรายการ";

const MATERIAL_BOX_STATUS: Record<string, { label: string; tone: ScanTone }> = {
  pending: { label: "รอยืนยันรับเข้า", tone: "warning" },
  in_stock: { label: "อยู่ในคลัง พร้อมใช้", tone: "success" },
  partial: { label: "ใช้ไปบางส่วน", tone: "info" },
  issued: { label: "จ่ายออกหมดแล้ว", tone: "neutral" },
  damaged: { label: "ชำรุด", tone: "danger" },
  returned: { label: "คืนแล้ว", tone: "neutral" },
  cancelled: { label: "ยกเลิก", tone: "danger" },
};

const PRODUCT_BOX_STATUS: Record<string, { label: string; tone: ScanTone }> = {
  PACKED: { label: "แพ็กแล้ว อยู่ในคลัง", tone: "success" },
  STORED: { label: "เก็บเข้าคลังแล้ว", tone: "success" },
  SHIPPED: { label: "ส่งออกแล้ว", tone: "neutral" },
  VOID: { label: "ยกเลิกแล้ว", tone: "danger" },
};

function materialSub(trace: SubQrTrace, code: string): ScanStatus {
  const pkg = trace.package;
  const parent = trace.parentMainQr;
  const lastIssue = [...trace.issueHistory].reverse().find((entry) => !entry.reversedAt);
  return {
    domain: "material",
    kindLabel: "กล่องวัสดุ (SUB QR)",
    code,
    title: itemTitle(parent?.material),
    status: MATERIAL_BOX_STATUS[pkg.status] ?? { label: pkg.status, tone: "neutral" },
    headline: { label: "คงเหลือในกล่อง", value: num(pkg.currentQuantity), unit: `จาก ${num(pkg.initialQuantity)}` },
    facts: [
      { label: "Lot ภายใน", value: parent?.internalLotNo ?? "—" },
      { label: "กล่องที่", value: String(pkg.packageNo) },
      { label: "ซัพพลายเออร์", value: parent?.supplier?.nameTh ?? "—" },
      { label: "วันที่รับเข้า", value: thaiDate(parent?.receiveDate) },
      ...(lastIssue ? [{ label: "จ่ายออกล่าสุด", value: `${lastIssue.disbursementNo ?? "—"} · ${num(lastIssue.disbursedQuantity)}` }] : []),
    ],
    notice: null,
    href: parent?.material ? `/reports/materials?materialCode=${encodeURIComponent(parent.material.code)}` : "/reports/materials",
  };
}

function materialMain(trace: MainQrTrace, code: string): ScanStatus {
  const receiving = trace.receiving;
  const remaining = Number(trace.currentRemaining ?? 0);
  const status: { label: string; tone: ScanTone } =
    receiving.status === "cancelled" ? { label: "ยกเลิก", tone: "danger" }
    : receiving.status === "draft" ? { label: "ยังไม่ยืนยันรับเข้า", tone: "warning" }
    : remaining <= 0 ? { label: "ใช้หมดแล้ว", tone: "neutral" }
    : { label: "รับเข้าแล้ว มีของคงเหลือ", tone: "success" };
  const boxesLeft = trace.packages.filter((p) => Number(p.currentQuantity) > 0).length;
  return {
    domain: "material",
    kindLabel: "ล็อตวัสดุ (MAIN QR)",
    code,
    title: itemTitle(receiving.material),
    status,
    headline: { label: "คงเหลือทั้งล็อต", value: num(remaining), unit: `${receiving.unitSymbol ?? ""} จาก ${num(receiving.receiveQuantity)}`.trim() },
    facts: [
      { label: "Lot ภายใน", value: receiving.internalLotNo },
      { label: "Lot ผู้ผลิต", value: receiving.supplierLotNo ?? "—" },
      { label: "ซัพพลายเออร์", value: receiving.supplier?.nameTh ?? "—" },
      { label: "วันที่รับเข้า", value: thaiDate(receiving.receiveDate) },
      { label: "กล่องที่ยังมีของ", value: `${boxesLeft} / ${trace.packages.length}` },
    ],
    notice: null,
    href: receiving.material ? `/reports/materials?materialCode=${encodeURIComponent(receiving.material.code)}` : "/reports/materials",
  };
}

const TRANSFER_BOX_STATUS: Record<string, (step: string) => { label: string; tone: ScanTone }> = {
  WAITING: (step) => ({ label: `รอผลิตที่ ${step}`, tone: "warning" }),
  PARTIAL: (step) => ({ label: `กำลังผลิตที่ ${step} (บางส่วน)`, tone: "info" }),
  DONE: (step) => ({ label: `ผลิตที่ ${step} เสร็จแล้ว`, tone: "success" }),
  CLOSED: () => ({ label: "ปิดยอดแล้ว", tone: "neutral" }),
};

function transfer(trace: TransferTagTrace, code: string): ScanStatus {
  const step = `${trace.toStep.code} ${trace.toStep.name}`.trim();
  const box = trace.box;
  const status = box
    ? (box.heldQty && box.left === 0
      ? { label: `มีงานพักที่ ${step}`, tone: "warning" as ScanTone }
      : (TRANSFER_BOX_STATUS[box.status]?.(step) ?? { label: box.status, tone: "neutral" as ScanTone }))
    : trace.waitingQty > 0
      ? { label: `รอผลิตที่ ${step}`, tone: "warning" as ScanTone }
      : trace.heldQty
        ? { label: `มีงานพักที่ ${step}`, tone: "warning" as ScanTone }
      : { label: `ผ่าน ${step} แล้ว`, tone: "success" as ScanTone };
  return {
    domain: "product",
    kindLabel: box ? "กล่องงานระหว่างผลิต" : "ชุดงานส่งต่อ",
    code,
    title: itemTitle(trace.product),
    status,
    headline: box
      ? { label: "ชิ้นที่ยังรอผลิตในกล่อง", value: num(box.left), unit: `จาก ${num(box.qty)} ชิ้น` }
      : { label: "ชิ้นที่ยังรอผลิต", value: num(trace.waitingQty), unit: `จาก ${num(trace.qty)} ชิ้น` },
    facts: [
      { label: "ส่งจากขั้นตอน", value: trace.fromStep.code },
      { label: "ไปขั้นตอน", value: step },
      { label: "ใบสั่งผลิต", value: trace.productionOrder.code },
      { label: "Lot ต้นทาง", value: trace.sourceLotNo },
      ...((box ? box.heldQty : trace.heldQty) ? [{ label: "งานพัก", value: `${num((box ? box.heldQty : trace.heldQty) ?? 0)} ชิ้น` }] : []),
      ...(box ? [{ label: "กล่องที่", value: `${box.boxNo} / ${box.boxCount}` }] : []),
      { label: "ส่งต่อเมื่อ", value: thaiDate(trace.sentAt) },
    ],
    notice: box?.supersededBy ? `ป้ายนี้เป็นป้ายเก่า กล่องถูกแบ่งแล้ว ให้ใช้ป้าย ${box.supersededBy}` : null,
    href: `/reports/production?q=${encodeURIComponent(code)}`,
  };
}

/** Material QR trace (MAIN lot or SUB box) → scan status. */
export function materialScanStatus(trace: QrTrace, code: string): ScanStatus {
  return trace.qrLevel === "SUB" ? materialSub(trace, code) : materialMain(trace, code);
}

/** Production scan (finished box, transfer tag or lot number) → scan status. */
export function productScanStatus(result: ScanResult, code: string): ScanStatus {
  if (result.kind === "TRANSFER") return transfer(result, code);
  if (result.kind === "PACKAGE") {
    return {
      domain: "product",
      kindLabel: "กล่องสินค้าสำเร็จรูป",
      code,
      title: itemTitle(result.product),
      status: PRODUCT_BOX_STATUS[result.status] ?? { label: result.status, tone: "neutral" },
      headline: { label: "ชิ้นในกล่อง", value: num(result.currentQty), unit: `จาก ${num(result.qty)} ชิ้น` },
      facts: [
        { label: "Lot สินค้า", value: result.lineage.lotNo },
        { label: "กล่องที่", value: String(result.boxNo) },
        { label: "ใบสั่งผลิต", value: result.productionOrder.code },
        { label: "วันที่ผลิต", value: `${thaiDate(result.lineage.productionDate)} · กะ ${result.lineage.shift}` },
        { label: "วันที่แพ็ก", value: thaiDate(result.packedAt) },
      ],
      notice: null,
      href: `/reports/production?q=${encodeURIComponent(code)}`,
    };
  }
  const lot = result.lineage;
  return {
    domain: "product",
    kindLabel: "Lot การผลิต",
    code,
    title: itemTitle(result.product),
    status: lot.remainingQty > 0
      ? { label: `มีของรอที่ขั้นตอน ${lot.processCode}`, tone: "info" }
      : { label: "ส่งต่อ/ใช้หมดแล้ว", tone: "neutral" },
    headline: { label: "คงเหลือใน Lot", value: num(lot.remainingQty), unit: `จาก ${num(lot.producedQty)} ชิ้น` },
    facts: [
      { label: "ขั้นตอน", value: lot.processCode },
      { label: "วันที่ผลิต", value: `${thaiDate(lot.productionDate)} · กะ ${lot.shift}` },
      { label: "ใบสั่งผลิต", value: result.productionOrder.code },
    ],
    notice: null,
    href: `/reports/production?q=${encodeURIComponent(code)}`,
  };
}

/** Production codes are printed with these prefixes; anything else is tried as a material QR first. */
export function looksLikeProductCode(code: string): boolean {
  return /^(QR|TQ)-/i.test(code.trim());
}
