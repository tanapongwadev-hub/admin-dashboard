"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PackageCheck, Boxes, CheckCircle2, Loader2, Plus, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { MasterDataEmptyLink } from "@/components/ui/master-data-empty-link";
import {
  receiveMaterialsReceivingAction,
  getSuppliersByMaterialAction,
} from "@/app/(dashboard)/materials/receiving/actions";
import type {
  MaterialReceiving,
  MaterialReceivingLookups,
  MaterialReceivingLookup,
} from "@/lib/api/materials-receiving";
import { calculateReceivingPreview } from "@/lib/materials-receiving-calculation";
import { formatNumber, cn } from "@/lib/utils";

// Custom month-letter mapping — MUST mirror cps-api's lot-code.util.ts
// exactly (Jan-Dec = A,B,C,D,F,G,H,I,J,K,L,M, deliberately skipping "E").
// Only used here for a client-side PREVIEW of the non-sequence part of the
// lot codes; the real Internal Lot's running number is only known after the
// backend actually allocates it (see AGENTS.md § Material Receiving — the
// backend generates lots to stay concurrency-safe, the frontend never does).
const MONTH_CODES = ["A", "B", "C", "D", "F", "G", "H", "I", "J", "K", "L", "M"] as const;

function buildLotDatePart(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  const monthIndex = Number(month) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11 || !day) return "";
  return `${year.slice(2)}${MONTH_CODES[monthIndex]}${day}`;
}

function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const SHEET_RECEIVING_TYPES = new Set(["PIPE", "SHEET", "COIL"]);

const RAW_SHAPE_UNITS: Record<string, string> = {
  PIPE: "เส้น",
  SHEET: "แผ่น",
  COIL: "ม้วน",
};

function receivingUnitLabel(materialType?: string | null, fallbackUnit?: string | null): string {
  if (materialType && RAW_SHAPE_UNITS[materialType]) return RAW_SHAPE_UNITS[materialType];
  return fallbackUnit || "หน่วย";
}

// The "receiving ticket" — styled after the physical lot label this data
// becomes once printed and stuck on a box. Punch-hole circles use bg-surface
// (the dialog's own background, see ui/dialog.tsx) sitting on a bg-surface-2
// card, so they read as cutouts rather than decoration.
function LotTicket({
  internalLotPreview,
  supplierLotPreview,
  isAllocated = false,
}: {
  internalLotPreview: string;
  supplierLotPreview: string;
  isAllocated?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-dashed border-border-strong bg-surface-2">
      <span className="absolute -left-2 top-6 size-4 rounded-full bg-surface" aria-hidden="true" />
      <span className="absolute -left-2 bottom-6 size-4 rounded-full bg-surface" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2 px-5 pb-1 pt-4">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-fg-muted">MAIN QR · ป้ายรับเข้า</span>
        <Boxes className="size-3.5 text-fg-muted" aria-hidden="true" />
      </div>
      <div className="px-5 pb-2">
        <p className="text-xs uppercase tracking-[0.12em] text-fg-muted">Internal Lot</p>
        <p className="break-all font-mono text-lg font-semibold uppercase tracking-wide text-fg">
          {internalLotPreview}
        </p>
        {!isAllocated && <p className="text-xs text-fg-muted">เลขลำดับ (XXX) ระบบจะกำหนดจริงตอนบันทึก</p>}
      </div>
      <div className="border-t border-dashed border-border-strong px-5 py-3">
        <p className="text-xs uppercase tracking-[0.12em] text-fg-muted">Supplier Lot</p>
        <p className="font-mono text-base font-semibold uppercase tracking-wide text-fg-secondary">
          {supplierLotPreview || "—"}
        </p>
      </div>
    </div>
  );
}

export function MaterialsReceivingFormDialog({
  open,
  onOpenChange,
  lookups,
  onSaved,
  onPrint,
  initialMaterialId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lookups: MaterialReceivingLookups;
  onSaved: () => void;
  /** Triggered from the post-receive success state to print QR stickers right away. */
  onPrint?: (receiving: MaterialReceiving) => void;
  // Pre-selects a material — set when arriving from /materials/pc's
  // "รับเข้า" row action (see materials-receiving-client.tsx). Only read
  // once, at mount, same as every other field here: the parent remounts
  // this whole dialog via `key` on every open, so a stale value from a
  // previous open never leaks into a later one.
  initialMaterialId?: string;
}) {
  // No reset-on-open effect here — the parent (materials-receiving-client)
  // remounts this whole component with a fresh `key` every time it opens
  // (see AGENTS.md § Material Receiving), so every state variable's useState
  // initializer already runs fresh. That's the "derive, don't effect"
  // pattern this project's lint config enforces.
  const router = useRouter();
  const [materialId, setMaterialId] = React.useState(initialMaterialId ?? "");
  const [receiveQuantity, setReceiveQuantity] = React.useState("");
  const [supplierProductionDate, setSupplierProductionDate] = React.useState(todayIso());
  const [supplierId, setSupplierId] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [completedReceiving, setCompletedReceiving] = React.useState<MaterialReceiving | null>(null);

  // Suppliers are fetched per materialId and keyed by it — the only setState
  // call happens inside the async .then() callback (a genuine async gap),
  // never synchronously in the effect body. `suppliers`/`isLoadingSuppliers`
  // are derived by comparing the stored result's materialId against the
  // current one, same pattern as products-details-dialog.tsx's BOM fetch
  // (see AGENTS.md § Products).
  const [suppliersResult, setSuppliersResult] = React.useState<
    { materialId: string; suppliers: MaterialReceivingLookup[] } | null
  >(null);

  function handleMaterialChange(nextMaterialId: string) {
    setMaterialId(nextMaterialId);
  }

  React.useEffect(() => {
    if (!materialId) return;
    let cancelled = false;
    getSuppliersByMaterialAction(materialId).then((result) => {
      if (cancelled) return;
      if (result.status === "success") {
        setSuppliersResult({ materialId, suppliers: result.suppliers });
      } else {
        toast.error(result.message);
        setSuppliersResult({ materialId, suppliers: [] });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [materialId]);

  const suppliers =
    materialId && suppliersResult?.materialId === materialId ? suppliersResult.suppliers : [];
  const isLoadingSuppliers = !!materialId && suppliersResult?.materialId !== materialId;
  // The supplier <Select> only renders (and only needs a real value) when
  // there's more than one option — derive its value instead of resetting
  // `supplierId` via an effect whenever `materialId` changes.
  const supplierSelectValue = suppliers.some((s) => s.id === supplierId) ? supplierId : "";
  const effectiveSupplierId = supplierSelectValue || (suppliers.length === 1 ? suppliers[0].id : "");

  // Internal / BOM-owning materials are received only from production into store; cps-api also refuses them.
  const receivableMaterials = lookups.materials.filter((m) => !m.productionOnly && !m.hasBom);
  const selectedMaterial = receivableMaterials.find((m) => m.id === materialId);
  const packingQuantity = selectedMaterial?.packingQuantity ?? null;
  const receiveQty = Number(receiveQuantity) || 0;
  const preview = calculateReceivingPreview({
    receivedQuantity: receiveQty,
    materialShape: selectedMaterial?.materialType,
    ratio: null,
    packQuantity: packingQuantity,
  });
  const packagePreview = preview.packages;
  const packagePreviewTotal = packagePreview.reduce((sum, r) => sum + r.quantity, 0);
  const receiveDate = todayIso();
  // Internal Lot uses a fixed "CCI" prefix, not the material's own code —
  // the sequence is shared across every material received on the same
  // date, so the prefix has to stay a fixed literal for the lot to stay
  // unique (see AGENTS.md § Material Receiving). Computable regardless of
  // which material is selected.
  const internalLotPreview = `CCI-${buildLotDatePart(receiveDate)}-XXX`;
  const supplierLotPreview = supplierProductionDate ? buildLotDatePart(supplierProductionDate) : "";
  const receivesSheets = SHEET_RECEIVING_TYPES.has(selectedMaterial?.materialType ?? "");
  const displayUnit = receivingUnitLabel(selectedMaterial?.materialType, selectedMaterial?.unit);
  const isFutureProductionDate = supplierProductionDate > receiveDate;

  const canSubmit =
    !!selectedMaterial &&
    receiveQty > 0 &&
    (receivesSheets || (!!packingQuantity && packingQuantity > 0)) &&
    !!supplierProductionDate &&
    !isFutureProductionDate &&
    (suppliers.length <= 1 || !!effectiveSupplierId) &&
    !isSubmitting;

  // A Material without a linked supplier cannot be received: send the user to
  // that Material's edit dialog (suppliers are set there) instead of failing.
  const missingSupplierHref = selectedMaterial
    ? `/materials/catalog?search=${encodeURIComponent(selectedMaterial.code)}&edit=${selectedMaterial.id}`
    : null;

  async function handleConfirmReceive() {
    if (!selectedMaterial || !canSubmit) return;
    if (!isLoadingSuppliers && suppliers.length === 0 && missingSupplierHref) {
      toast.error("วัสดุนี้ยังไม่มีซัพพลายเออร์", { description: "พาไปหน้าแก้ไขวัสดุเพื่อเพิ่มซัพพลายเออร์" });
      router.push(missingSupplierHref);
      return;
    }
    setIsSubmitting(true);

    const result = await receiveMaterialsReceivingAction({
      materialId: selectedMaterial.id,
      supplierId: effectiveSupplierId || undefined,
      receiveQuantity: String(receiveQty),
      supplierProductionDate,
      receiveDate,
    });

    setIsSubmitting(false);

    if (result.status === "error") {
      toast.error(result.message);
      return;
    }

    toast.success("รับเข้าวัตถุดิบสำเร็จ", {
      description: `${result.receiving.internalLotNo} · ${result.receiving.packageCount} กล่อง`,
    });
    onSaved();
    setCompletedReceiving(result.receiving);
  }

  function handleReceiveAnother() {
    setCompletedReceiving(null);
    setMaterialId("");
    setReceiveQuantity("");
    setSupplierId("");
    setSupplierProductionDate(todayIso());
  }

  if (completedReceiving) {
    const completedUnit = receivingUnitLabel(
      selectedMaterial?.materialType,
      selectedMaterial?.unit
    );
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-fg">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <DialogTitle>รับเข้าวัตถุดิบสำเร็จ</DialogTitle>
                <DialogDescription>
                  บันทึกเข้าสต็อกและสร้างรหัส QR เรียบร้อยแล้ว สามารถพิมพ์สติกเกอร์แปะกล่องได้ทันที
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <LotTicket
              internalLotPreview={completedReceiving.internalLotNo}
              supplierLotPreview={completedReceiving.supplierLotNo ?? ""}
              isAllocated
            />

            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-2/40 p-4 text-sm">
              <div className="col-span-2">
                <dt className="text-xs text-fg-muted">วัสดุ</dt>
                <dd className="mt-0.5 font-medium text-fg">
                  <span className="font-mono text-xs text-primary">
                    {completedReceiving.material?.code ?? selectedMaterial?.code ?? "—"}
                  </span>{" "}
                  {completedReceiving.material?.name ?? selectedMaterial?.name ?? ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">จำนวนที่รับเข้า</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-fg">
                  {formatNumber(Number(completedReceiving.receiveQuantity))} {completedUnit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">จำนวนกล่อง / QR ย่อย</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-fg">
                  {formatNumber(completedReceiving.packageCount)} กล่อง
                </dd>
              </div>
            </dl>
          </div>

          <DialogFooter className="flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ปิด
            </Button>
            <Button type="button" variant="outline" onClick={handleReceiveAnother}>
              <Plus className="size-4" aria-hidden="true" /> รับเข้ารายการถัดไป
            </Button>
            {onPrint && (
              <Button
                type="button"
                onClick={() => {
                  const target = completedReceiving;
                  onOpenChange(false);
                  onPrint(target);
                }}
              >
                <Printer className="size-4" aria-hidden="true" />
                {completedReceiving.packageCount > 0
                  ? `พิมพ์ QR Code (${completedReceiving.packageCount} กล่อง)`
                  : "พิมพ์ QR Code"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent fullScreenOnMobile size="xl" className="p-0">
        <DialogHeader>
          <DialogTitle>รับเข้าวัตถุดิบ</DialogTitle>
          <DialogDescription>
            ระบบจะสร้าง Internal Lot, Supplier Lot, จำนวนกล่อง/แพ็ก และ QR Code ให้อัตโนมัติเมื่อกดยืนยันการรับเข้า
          </DialogDescription>
        </DialogHeader>

        <div className="grid flex-1 grid-cols-1 gap-0 scroll-cue-y overflow-y-auto md:grid-cols-2 md:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Left: form */}
          <div className="flex flex-col gap-4 px-6 py-5 md:overflow-y-auto md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mr-material">วัสดุ</Label>
              {receivableMaterials.length === 0 ? (
                <MasterDataEmptyLink href="/materials/catalog" resourceLabel="วัสดุ" />
              ) : (
                <Select value={materialId} onValueChange={handleMaterialChange}>
                  <SelectTrigger id="mr-material"><SelectValue placeholder="เลือกวัสดุ" /></SelectTrigger>
                  <SelectContent>
                    {receivableMaterials.map((material) => (
                      <SelectItem key={material.id} value={material.id}>
                        {material.code} · {material.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {lookups.materials.some((m) => m.productionOnly || m.hasBom) && (
                <p className="text-xs text-fg-muted">วัสดุภายใน (Internal) วัสดุที่มี BOM และวัสดุที่ได้จากการแปรรูป ไม่แสดงในรายการนี้ เพราะสต็อกมาจากการผลิตหรือการแปรรูปเท่านั้น{" "}
                  <Link href="/production/internal-materials/plans" className="font-medium text-primary underline-offset-2 hover:underline">
                    สร้างแผนผลิตวัสดุภายใน →
                  </Link>
                </p>
              )}
              {selectedMaterial && !receivesSheets && (
                <p className="text-xs text-fg-muted">
                  Packing: {packingQuantity ? `${formatNumber(packingQuantity)} / กล่อง` : "ยังไม่ได้ตั้งค่าจำนวนต่อแพ็ก"}
                </p>
              )}
              {selectedMaterial && !receivesSheets && !packingQuantity && (
                <p className="text-xs text-danger">
                  วัสดุนี้ยังไม่ได้ตั้งค่าจำนวนต่อแพ็ก (Packing Quantity) กรุณาตั้งค่าใน Material Master ก่อนรับเข้า
                </p>
              )}
            </div>

            {suppliers.length > 1 && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mr-supplier">ซัพพลายเออร์</Label>
                <Select value={supplierSelectValue} onValueChange={setSupplierId}>
                  <SelectTrigger id="mr-supplier"><SelectValue placeholder="เลือกซัพพลายเออร์" /></SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        {supplier.code} · {supplier.nameTh || supplier.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-fg-muted">วัสดุนี้มีซัพพลายเออร์มากกว่า 1 ราย กรุณาเลือก</p>
              </div>
            )}
            {materialId && !isLoadingSuppliers && suppliers.length === 0 && missingSupplierHref && (
              <div role="alert" className="flex flex-col gap-2 rounded-md border border-dashed border-warning/60 bg-warning-soft/40 p-3 text-sm text-fg">
                <p>วัสดุนี้ยังไม่ได้ผูกซัพพลายเออร์ จึงรับเข้าไม่ได้ ต้องเพิ่มซัพพลายเออร์ที่หน้าแก้ไขวัสดุก่อน</p>
                <Button asChild size="sm" variant="outline" className="w-fit">
                  <Link href={missingSupplierHref}>ไปหน้าแก้ไขวัสดุ {selectedMaterial?.code}</Link>
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mr-receive-qty">
                  {selectedMaterial ? `จำนวนรับเข้า (${displayUnit})` : "จำนวนรับเข้า"}
                </Label>
                <Input
                  id="mr-receive-qty"
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  value={receiveQuantity}
                  onChange={(e) => setReceiveQuantity(e.target.value)}
                  placeholder="1200"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mr-supplier-production-date">วันที่ Supplier ผลิต</Label>
                <Input
                  id="mr-supplier-production-date"
                  type="date"
                  max={receiveDate}
                  value={supplierProductionDate}
                  onChange={(e) => setSupplierProductionDate(e.target.value)}
                />
                {isFutureProductionDate && (
                  <p className="text-xs text-danger">วันที่ Supplier ผลิตต้องไม่เป็นวันที่ในอนาคต</p>
                )}
              </div>
            </div>
          </div>

          {/* Right: live receiving ticket + box preview */}
          <div className="flex flex-col gap-4 border-t border-border bg-surface-2/40 px-6 py-5 md:overflow-y-auto md:border-l md:border-t-0 md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
            <LotTicket internalLotPreview={internalLotPreview} supplierLotPreview={supplierLotPreview} />

            {selectedMaterial && receiveQty > 0 && (receivesSheets || packingQuantity) ? (
              <div
                className="rounded-lg border border-border bg-surface p-4"
                aria-live="polite"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-fg">ตัวอย่างก่อนยืนยันรับเข้า</p>
                    <p className="text-xs text-fg-muted">
                      {selectedMaterial.code} · {selectedMaterial.materialType ?? "ทั่วไป"}
                    </p>
                  </div>
                  {!receivesSheets && <Badge variant="neutral">QR รวม {preview.packageCount + 1}</Badge>}
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-fg-muted">จำนวนรับเข้าจริง</dt>
                    <dd className="font-semibold tabular-nums text-fg">
                      {formatNumber(receiveQty)} {displayUnit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-fg-muted">รูปทรง</dt>
                    <dd className="font-semibold text-fg">{selectedMaterial.materialType ?? "—"}</dd>
                  </div>

                  <div>
                    <dt className="text-fg-muted">จำนวนเข้าสต็อก</dt>
                    <dd className="font-semibold tabular-nums text-primary">
                      {formatNumber(preview.convertedQuantity)}
                    </dd>
                  </div>
                  {!receivesSheets && (
                    <>
                  <div>
                    <dt className="text-fg-muted">จำนวนต่อแพ็ก</dt>
                    <dd className="font-semibold tabular-nums text-fg">
                      {packingQuantity ? formatNumber(packingQuantity) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-fg-muted">QR ที่จะสร้าง</dt>
                    <dd className="font-semibold text-fg">
                      MAIN 1 · SUB {preview.packageCount}
                    </dd>
                  </div>
                    </>
                  )}
                </dl>
              </div>
            ) : null}

            {receivesSheets && receiveQty > 0 ? (
              <div className="rounded-lg border border-border bg-surface p-4" aria-live="polite">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-fg">วัตถุดิบรับเข้าก่อนแปรรูป</p>
                  <Badge variant="primary">เต็ม</Badge>
                </div>
                <p className="mt-4 text-3xl font-bold tabular-nums text-primary">
                  {formatNumber(preview.convertedQuantity)}{" "}
                  <span className="text-sm font-medium">{displayUnit}</span>
                </p>
                <p className="mt-3 text-xs text-fg-secondary">
                  แสดงจำนวนรับเข้าเต็มทั้งหมด ต้องแปรรูปก่อนจึงแบ่งตามจำนวนบรรจุ
                </p>
              </div>
            ) : packagePreview.length > 0 ? (
              // Card, not a bare bordered box — same header/body/footer shape
              // as every other data card in the app (see AGENTS.md § Theme):
              // a labeled header with a count badge, a scrollable tile grid
              // body, and a footer strip that states the reconciliation
              // (total tiles == receive qty) as its own clear line instead of
              // a trailing "= X ✓" fragment easy to miss.
              <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Boxes className="size-4 text-primary" aria-hidden="true" />
                    <span className="text-sm font-semibold text-fg">SUB QR · กล่อง/แพ็กที่จะได้</span>
                  </div>
                  <Badge variant="primary">{packagePreview.length} กล่อง</Badge>
                </div>

                <div className="grid max-h-64 grid-cols-3 gap-2 scroll-cue-y overflow-y-auto p-3 sm:grid-cols-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {packagePreview.map((row) => (
                    <div
                      key={row.packageNo}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5",
                        row.isRemainder
                          ? "border-dashed border-warning/50 bg-warning-soft"
                          : "border-border-strong bg-primary-soft"
                      )}
                      title={row.isRemainder ? "กล่องเศษ (ไม่เต็มแพ็ก)" : undefined}
                    >
                      <span className={cn("font-mono text-[13px] font-semibold", row.isRemainder ? "text-warning" : "text-primary")}>
                        #{String(row.packageNo).padStart(3, "0")}
                      </span>
                      <span className="text-base font-bold leading-none tabular-nums text-fg">
                        {formatNumber(row.quantity)}
                      </span>
                      <Badge
                        variant={row.isRemainder ? "warning" : "primary"}
                      >
                        {row.isRemainder ? "เศษ" : "เต็ม"}
                      </Badge>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-2/60 px-4 py-2.5">
                  <span className="text-xs text-fg-muted">
                    รวม {formatNumber(packagePreviewTotal)} จาก {formatNumber(preview.convertedQuantity)}
                  </span>
                  {packagePreviewTotal === preview.convertedQuantity && preview.convertedQuantity > 0 ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-success">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" /> ครบตามจำนวนเข้าสต็อก
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-fg-muted">กำลังคำนวณ…</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-center">
                <Boxes className="size-6 text-fg-muted" aria-hidden="true" />
                <p className="text-xs text-fg-muted">
                  เลือกวัสดุและกรอกจำนวนรับเข้า
                  <br />
                  เพื่อดูตัวอย่างจำนวนกล่อง
                </p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button type="button" onClick={handleConfirmReceive} disabled={!canSubmit}>
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            ยืนยันการรับเข้า
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
