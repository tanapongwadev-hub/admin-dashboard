"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { ClipboardList, Plus, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { formatNumber } from "@/lib/utils";
import { useViewMode } from "@/hooks/use-view-mode";
import { MaterialsReceivingFilters } from "@/components/materials-receiving/materials-receiving-filters";
import { MaterialsReceivingTable } from "@/components/materials-receiving/materials-receiving-table";
import { MaterialsReceivingFormDialog } from "@/components/materials-receiving/materials-receiving-form-dialog";
import { MaterialsReceivingDetailsDialog } from "@/components/materials-receiving/materials-receiving-details-dialog";
import { MaterialsReceivingCancelDialog } from "@/components/materials-receiving/materials-receiving-cancel-dialog";
import { MaterialsReceivingQrPrintSheet } from "@/components/materials-receiving/materials-receiving-qr-print-sheet";
import {
  confirmMaterialsReceivingAction,
  cancelMaterialsReceivingAction,
  deleteMaterialsReceivingAction,
  getMaterialsReceivingAction,
} from "@/app/(dashboard)/materials/receiving/actions";
import type { MaterialReceiving, MaterialReceivingLookups } from "@/lib/api/materials-receiving";

export function MaterialsReceivingClient({
  receivings,
  totalItems,
  page,
  totalPages,
  lookups,
  canCreate,
  canUpdate,
  canConfirm,
  canCancel,
  canDelete,
  canViewProcessing,
  initialMaterialCode,
}: {
  receivings: MaterialReceiving[];
  totalItems: number;
  page: number;
  totalPages: number;
  lookups: MaterialReceivingLookups;
  canCreate: boolean;
  canUpdate: boolean;
  canConfirm: boolean;
  canCancel: boolean;
  canDelete: boolean;
  canViewProcessing: boolean;
  // Set by /materials/pc's "รับเข้า" row action (a URL query param resolved
  // to a real material by page.tsx) — pre-selects and auto-opens the create
  // dialog for that material on first load. See materials-pc-client.tsx.
  initialMaterialCode?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const initialMaterial = initialMaterialCode
    ? lookups.materials.find((m) => !m.hasBom && !m.productionOnly && m.code.toLowerCase() === initialMaterialCode.toLowerCase())
    : undefined;
  const canReceive = canCreate && canConfirm;
  // Defaults to "card" (not "table") — every field on the card is explicitly
  // labeled in Thai, which reads faster for a first-time/warehouse-floor
  // user than a dense table mixing English column headers ("Internal Lot",
  // "Supplier Lot") with Thai ones. Same reasoning as Materials PC's own
  // card default (see AGENTS.md § Materials PC).
  const [view, setView] = useViewMode("materials-receiving", "card");
  // Auto-open (and pre-select the material, via pendingInitialMaterialId)
  // when arriving with a real ?materialCode= match — these initializers only
  // run once, at mount, so a later manual "+" click below always starts
  // clean regardless of what the URL had on first load.
  const [formOpen, setFormOpen] = React.useState(() => canReceive && !!initialMaterial);
  const [pendingInitialMaterialId, setPendingInitialMaterialId] = React.useState<string | undefined>(
    () => initialMaterial?.id
  );
  // Bumped every time the form dialog opens so it fully remounts with fresh
  // state (see AGENTS.md § Material Receiving) instead of using a
  // reset-on-open effect, which this project's lint config rejects for a
  // component the React Compiler doesn't skip analyzing.
  const [formSessionId, setFormSessionId] = React.useState(0);
  const [detailsTarget, setDetailsTarget] = React.useState<MaterialReceiving | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<MaterialReceiving | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MaterialReceiving | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);
  const [cancelTarget, setCancelTarget] = React.useState<MaterialReceiving | null>(null);
  // Drives materials-receiving-qr-print-sheet.tsx — a print-only overlay
  // rendered into document.body, not a window.open() popup (see that
  // component's own comment for why the popup-based approach got the
  // RowActionsMenu stuck open / appeared to hang the page).
  const [printTarget, setPrintTarget] = React.useState<MaterialReceiving | null>(null);
  const handlePrintDone = React.useCallback(() => setPrintTarget(null), []);
  const [qrLoadingId, setQrLoadingId] = React.useState<string | null>(null);
  const preparingPrint = React.useRef(false);

  // Once the initial material has served its purpose (dialog opened), drop
  // ?materialCode= from the URL so a later refresh/revalidate doesn't carry
  // stale intent — router.refresh()/revalidatePath elsewhere only re-fetch
  // server data on this same component instance, they don't remount it or
  // re-run this state's initializer.
  React.useEffect(() => {
    if (initialMaterialCode) {
      router.replace(pathname);
    }
  }, [initialMaterialCode, pathname, router]);

  function handleSaved() {
    router.refresh();
  }

  // The list carries no QR images, so fetch a record's boxes when they are shown.
  const needsQr = (receiving: MaterialReceiving) => receiving.packages?.some((pkg) => !pkg.qrCode) ?? false;

  async function fetchBoxes(receiving: MaterialReceiving) {
    const result = await getMaterialsReceivingAction(receiving.id);
    if (result.status === "success") return result.receiving.packages;
    toast.error(result.message);
    return null;
  }

  async function handleViewDetails(receiving: MaterialReceiving) {
    setDetailsTarget(receiving);
    if (!needsQr(receiving)) return;
    setQrLoadingId(receiving.id);
    try {
      const packages = await fetchBoxes(receiving);
      if (packages) {
        setDetailsTarget((current) => (current?.id === receiving.id ? { ...current, packages } : current));
      }
    } finally {
      setQrLoadingId((current) => (current === receiving.id ? null : current));
    }
  }

  async function handlePrint(receiving: MaterialReceiving) {
    if (!needsQr(receiving)) {
      setPrintTarget(receiving);
      return;
    }
    if (preparingPrint.current) return;
    preparingPrint.current = true;
    const loading = toast.loading("กำลังเตรียม QR สำหรับพิมพ์...");
    try {
      const packages = await fetchBoxes(receiving);
      if (packages) setPrintTarget({ ...receiving, packages });
    } finally {
      toast.dismiss(loading);
      preparingPrint.current = false;
    }
  }

  async function handleConfirm(receiving: MaterialReceiving) {
    setIsMutating(true);
    try {
      const result = await confirmMaterialsReceivingAction(receiving.id);
      if (result.status === "success") {
        toast.success("ยืนยันการรับเข้าสำเร็จ", {
          description: result.receiving.internalLotNo,
          action: {
            label: "พิมพ์ QR",
            onClick: () => setPrintTarget(result.receiving),
          },
        });
        setConfirmTarget(null);
        router.refresh();
        return;
      }
      toast.error(result.message);
    } finally {
      setIsMutating(false);
    }
  }

  async function handleCancel(receiving: MaterialReceiving, cancelReason: string): Promise<boolean> {
    const result = await cancelMaterialsReceivingAction(receiving.id, cancelReason);
    if (result.status === "success") {
      toast.success("ยกเลิกรายการรับเข้าแล้ว", { description: result.receiving.internalLotNo });
      router.refresh();
      return true;
    }
    toast.error(result.message);
    return false;
  }

  async function handleDelete(receiving: MaterialReceiving) {
    setIsMutating(true);
    try {
      const result = await deleteMaterialsReceivingAction(receiving.id);
      if (result.status === "success") {
        toast.success("ลบร่างแล้ว", { description: receiving.internalLotNo });
        setDeleteTarget(null);
        router.refresh();
        return;
      }
      toast.error(result.message);
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <ViewToggle value={view} onChange={setView} modes={["table", "card", "list"]} />
        <Button asChild variant="outline" className="shrink-0">
          <Link href="/production/internal-materials/plans">
            <ClipboardList className="h-4 w-4" aria-hidden="true" /> สร้างแผนผลิตวัสดุภายใน
          </Link>
        </Button>
        {canViewProcessing && (
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/material-processing">
              <Scissors className="h-4 w-4" aria-hidden="true" /> แปรรูป Pipe / Sheet / Coil
            </Link>
          </Button>
        )}
        {canReceive && (
          <Button
            onClick={() => {
              setPendingInitialMaterialId(undefined);
              setFormSessionId((id) => id + 1);
              setFormOpen(true);
            }}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" /> รับเข้าวัตถุดิบ
          </Button>
        )}
      </div>

      <MaterialsReceivingFilters lookups={lookups} totalItems={totalItems} />

      <MaterialsReceivingTable
        receivings={receivings}
        totalItems={totalItems}
        page={page}
        totalPages={totalPages}
        view={view}
        canConfirm={canConfirm}
        canCancel={canCancel}
        canDelete={canDelete}
        onViewDetails={(receiving) => void handleViewDetails(receiving)}
        onConfirm={(receiving) => setConfirmTarget(receiving)}
        onCancel={(receiving) => setCancelTarget(receiving)}
        onDelete={(receiving) => setDeleteTarget(receiving)}
        onPrint={(receiving) => void handlePrint(receiving)}
        onProcess={canViewProcessing ? (receiving) => {
          router.push(`/material-processing?search=${encodeURIComponent(receiving.internalLotNo)}`);
        } : undefined}
      />

      <MaterialsReceivingDetailsDialog
        receiving={detailsTarget}
        canUploadTag={canUpdate}
        onTagSaved={(imagePath) => { setDetailsTarget((current) => current ? { ...current, manufacturerTagImagePath: imagePath } : current); router.refresh(); }}
        onOpenChange={(open) => !open && setDetailsTarget(null)}
        onPrint={(receiving) => void handlePrint(receiving)}
        qrLoading={!!detailsTarget && qrLoadingId === detailsTarget.id}
      />

      <MaterialsReceivingQrPrintSheet receiving={printTarget} onDone={handlePrintDone} />

      {canConfirm && (
        <ConfirmDialog
          open={!!confirmTarget}
          onOpenChange={(open) => !open && setConfirmTarget(null)}
          variant="primary"
          title="ยืนยันการรับเข้าวัตถุดิบ?"
          description={
            confirmTarget
              ? `ยืนยันล็อต ${confirmTarget.internalLotNo} (${confirmTarget.material?.name ?? "วัสดุ"} · ${formatNumber(Number(confirmTarget.receiveQuantity))} · ${confirmTarget.packageCount} กล่อง) — ระบบจะเพิ่มยอดสต็อกและเปิดใช้งาน QR ทันที`
              : ""
          }
          confirmLabel="ยืนยันการรับเข้า"
          pending={isMutating}
          onConfirm={() => {
            if (confirmTarget) void handleConfirm(confirmTarget);
          }}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          variant="danger"
          title="ลบร่างรายการรับเข้า?"
          description={
            deleteTarget
              ? `ลบร่าง ${deleteTarget.internalLotNo} (${deleteTarget.material?.name ?? "วัสดุ"}) — ไม่สามารถกู้คืนได้`
              : ""
          }
          confirmLabel="ลบร่าง"
          pending={isMutating}
          onConfirm={() => {
            if (deleteTarget) void handleDelete(deleteTarget);
          }}
        />
      )}

      {canCancel && (
        <MaterialsReceivingCancelDialog
          key={cancelTarget?.id ?? "none"}
          receiving={cancelTarget}
          onOpenChange={(open) => !open && setCancelTarget(null)}
          onConfirm={handleCancel}
        />
      )}

      {canReceive && (
        <MaterialsReceivingFormDialog
          key={formSessionId}
          open={formOpen}
          onOpenChange={setFormOpen}
          lookups={lookups}
          onSaved={handleSaved}
          onPrint={setPrintTarget}
          initialMaterialId={pendingInitialMaterialId}
        />
      )}
    </div>
  );
}
