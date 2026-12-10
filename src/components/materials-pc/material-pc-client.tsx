"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { toast } from "sonner";
import { AlertTriangle, Boxes, CheckCircle2, CircleX, FileText, Layers3, Plus, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { ViewToggle } from "@/components/ui/view-toggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useViewMode } from "@/hooks/use-view-mode";
import { MaterialPcFilters } from "@/components/materials-pc/material-pc-filters";
import { MaterialPcTable } from "@/components/materials-pc/material-pc-table";
import { MaterialPcFormDialog } from "@/components/materials-pc/material-pc-form-dialog";
import { MaterialPcDraftsDialog } from "@/components/materials-pc/material-pc-drafts-dialog";
import { MaterialPcStatusDialog } from "@/components/materials-pc/material-pc-status-dialog";
import { MaterialPcDeleteDialog } from "@/components/materials-pc/material-pc-delete-dialog";
import { MaterialPcDetailsDialog } from "@/components/materials-pc/material-pc-details-dialog";
import { MaterialBomUsageDialog } from "@/components/materials-pc/material-bom-usage-dialog";
import { deactivateMaterialPcAction, restoreMaterialPcAction, listRemainingQrReceivingsAction } from "@/app/(dashboard)/materials/catalog/actions";
import { MaterialsReceivingQrBatchPrintSheet } from "@/components/materials-receiving/materials-receiving-qr-print-sheet";
import type { MaterialReceiving } from "@/lib/api/materials-receiving";
import type { Material, MaterialDraftRecord, MaterialLookups, MaterialStockStatus, StockBalance } from "@/lib/api/materials";
import { deriveCatalogView, readCatalogViewParams, type CatalogViewParams } from "@/lib/material-catalog-view";

export function MaterialPcClient({
  materials: allMaterials,
  lookups,
  canEdit,
  canDelete,
  stockByMaterialId,
  canViewStock,
  canViewBom,
  bomMaterialIds,
  processedOutputIds = [],
  canPrintQr = false,
  initialEditMaterial = null,
}: {
  /** Every material matching the API filters; tab, stock status and page are applied here. */
  materials: Material[];
  lookups: MaterialLookups;
  canEdit: boolean;
  canDelete: boolean;
  // null when the current user lacks MATERIALS_RECEIVING_VIEW — the stock
  // section is omitted entirely in that case, not shown as zero/broken.
  stockByMaterialId: Record<string, StockBalance> | null;
  canViewStock: boolean;
  canViewBom: boolean;
  // Materials owning a Material BOM: stock only comes from closing production,
  // so the manual "รับเข้า" action is hidden for them (cps-api enforces it too).
  bomMaterialIds: string[];
  /** Outputs of processing: stock comes only from processing, never a manual receipt. */
  processedOutputIds?: string[];
  /** MATERIALS_RECEIVING_VIEW: box QR labels come from receiving records. */
  canPrintQr?: boolean;
  /** Material whose edit dialog opens on arrival (from ?edit=<id>). */
  initialEditMaterial?: Material | null;
}) {
  const bomIdSet = React.useMemo(() => new Set(bomMaterialIds), [bomMaterialIds]);
  const processedOutputSet = React.useMemo(() => new Set(processedOutputIds), [processedOutputIds]);
  const isReceivable = React.useCallback(
    (material: Material) =>
      !bomIdSet.has(material.id) && !processedOutputSet.has(material.id) && material.locationType !== "internal",
    [bomIdSet, processedOutputSet],
  );
  const router = useRouter();
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Tab, stock-status chip and page live in the URL but never reach the server:
  // they only narrow the list already loaded, so they are updated with
  // history.pushState (synced into useSearchParams without a server request).
  const viewParams = readCatalogViewParams(searchParams);
  const { tab: activeTab } = viewParams;
  const { tabCounts, stockCounts, rows: materials, meta } = React.useMemo(
    () => deriveCatalogView({ materials: allMaterials, bomMaterialIds: bomIdSet, stockByMaterialId, params: viewParams }),
    // viewParams is rebuilt each render; its fields are the real dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allMaterials, bomIdSet, stockByMaterialId, viewParams.tab, viewParams.page, viewParams.limit, viewParams.stockStatus],
  );
  function setViewParams(next: Partial<Record<keyof CatalogViewParams, string | null>>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    window.history.pushState(null, "", query ? `${pathname}?${query}` : pathname);
  }
  const tabsListRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const list = tabsListRef.current;
    const selected = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!list || !selected) return;
    const listRect = list.getBoundingClientRect();
    const selectedRect = selected.getBoundingClientRect();
    if (selectedRect.right > listRect.right) list.scrollLeft += selectedRect.right - listRect.right;
    else if (selectedRect.left < listRect.left) list.scrollLeft -= listRect.left - selectedRect.left;
  }, [activeTab]);
  function changeTab(tab: string) {
    setViewParams({ tab: tab === "all" ? null : tab, page: null });
  }
  // The compact stock table is the default (2026-11-27 redesign). The key was
  // bumped from "materials-pc" so everyone sees it once; a later switch to
  // cards is remembered under the new key. Phones open as cards (the table
  // needs horizontal scrolling there) until the user picks a view.
  const [view, setView] = useViewMode("materials-pc-v2", "table", "card");
  const [formTarget, setFormTarget] = React.useState<Material | null | undefined>(initialEditMaterial ?? undefined);
  React.useEffect(() => {
    if (!searchParams.get("edit")) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("edit");
    router.replace(`${pathname}?${params.toString()}`);
  }, [searchParams, pathname, router]);
  const [draftTarget, setDraftTarget] = React.useState<MaterialDraftRecord | null>(null);
  const [draftsOpen, setDraftsOpen] = React.useState(false);
  const [statusTarget, setStatusTarget] = React.useState<Material | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Material | null>(null);
  const [detailsTarget, setDetailsTarget] = React.useState<Material | null>(null);
  const [bomUsageTarget, setBomUsageTarget] = React.useState<Material | null>(null);
  const [qrPrint, setQrPrint] = React.useState<{ material: Material; receivings: MaterialReceiving[] } | null>(null);
  const [qrLoadingId, setQrLoadingId] = React.useState<string | null>(null);
  const clearQrPrint = React.useCallback(() => setQrPrint(null), []);

  // Loads every box of this material that still holds stock, then prints
  // their SUB QR labels on the current page (no popup window).
  async function handlePrintQr(material: Material) {
    if (qrLoadingId) return;
    setQrLoadingId(material.id);
    const toastId = toast.loading(`กำลังเตรียม QR ของ ${material.code}…`);
    try {
      const result = await listRemainingQrReceivingsAction(material.id);
      if (result.status === "error") {
        toast.error(result.message, { id: toastId });
        return;
      }
      const boxes = result.receivings.reduce((sum, r) => sum + (r.packages?.length ?? 0), 0);
      if (boxes === 0) {
        toast.info("ไม่มีกล่องที่ยังมีของคงเหลือ", { id: toastId, description: `${material.code} · ${material.name}` });
        return;
      }
      toast.success(`พิมพ์ QR ${boxes.toLocaleString("th-TH")} กล่อง`, {
        id: toastId,
        description: `จาก ${result.receivings.length.toLocaleString("th-TH")} ล็อตรับเข้า`,
      });
      setQrPrint({ material, receivings: result.receivings });
    } finally {
      setQrLoadingId(null);
    }
  }

  function handleSaved(created?: Material) {
    if (created) {
      // Jump to the freshly created material (newest first anyway).
      const raw = ["PIPE", "SHEET", "COIL"].includes(created.materialType ?? "");
      const params = new URLSearchParams({ search: created.code });
      if (raw) params.set("tab", "raw");
      navigate(`${pathname}?${params.toString()}`);
      return;
    }
    router.refresh();
  }

  // Jumps to Material Receiving with this material pre-selected AND the
  // create dialog auto-opened (?open=create) — "go create a new receiving
  // for this material", referenced by code (not a raw id) so the URL stays
  // legible. See materials-receiving-client.tsx, which resolves the code
  // back to the material's id via its own lookups and pre-fills the create
  // dialog. `open=create` is what distinguishes this from
  // handleViewReceivingHistory below — without it, ?materialCode= alone
  // only filters the list (a persistent, bookmarkable filter), it doesn't
  // pop the create dialog.
  function handleReceive(material: Material) {
    // Internal materials are never received manually: stock comes from production into store.
    if (material.locationType === "internal") {
      router.push("/production/internal-materials/plans");
      return;
    }
    router.push(
      `/materials/receiving?materialCode=${encodeURIComponent(material.code)}&open=create`
    );
  }

  // "View history" — navigates with material.code as a persistent list
  // filter only (no ?open=create), so refreshing/bookmarking/sharing the
  // URL keeps showing this material's receiving/disbursement documents.
  function handleViewReceivingHistory(material: Material) {
    router.push(`/materials/receiving?materialCode=${encodeURIComponent(material.code)}`);
  }

  function handleViewDisbursementHistory(material: Material) {
    router.push(`/materials/disbursements?materialCode=${encodeURIComponent(material.code)}`);
  }

  async function handleToggleStatus(material: Material) {
    const result = material.isActive
      ? await deactivateMaterialPcAction(material.id)
      : await restoreMaterialPcAction(material.id);

    if (result.status === "success") {
      toast.success(material.isActive ? "ปิดใช้งานวัสดุแล้ว" : "เปิดใช้งานวัสดุแล้ว", {
        description: `อัปเดต ${result.material.name} เรียบร้อยแล้ว`,
      });
      router.refresh();
      return;
    }
    toast.error(result.message);
  }

  const collectionHeader = (
    <div className="min-w-0 border-b border-border bg-surface-2">
        <TabsList ref={tabsListRef} aria-label="ประเภทรายการวัสดุ" className="scroll-cue-x flex min-h-0 w-full flex-nowrap justify-start gap-0 overflow-x-auto rounded-none p-0">
          {([
            { value: "all", label: "รายการปกติ", icon: Boxes, count: tabCounts.all },
            { value: "raw", label: "Pipe / Sheet / Coil", icon: Layers3, count: tabCounts.raw },
            { value: "bom", label: "วัสดุภายใน", icon: Wrench, count: canViewBom ? tabCounts.bom : null },
          ] as const).map(({ value, label, icon: Icon, count }) => (
            <TabsTrigger
              key={value}
              value={value}
              disabled={value === "bom" && !canViewBom}
              title={value === "bom" && !canViewBom ? "ต้องมีสิทธิ์ดู Material BOM" : undefined}
              className="group min-h-14 min-w-max flex-1 gap-2.5 whitespace-nowrap rounded-none border-b-2 border-r border-b-transparent border-r-border px-5 last:border-r-0 data-[state=active]:border-b-primary data-[state=active]:bg-primary-soft data-[state=active]:font-semibold data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
              {count !== null && <span className="rounded-full bg-border px-2 py-0.5 text-xs tabular-nums text-fg-secondary group-data-[state=active]:bg-primary group-data-[state=active]:text-white">{count.toLocaleString("th-TH")}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="px-5 pb-2 text-xs text-fg-muted sm:hidden">เลื่อนแถบเมนูเพื่อดูประเภทวัสดุเพิ่มเติม</p>
      {!canViewBom && <p className="px-5 pb-2 text-xs text-fg-muted">แท็บวัสดุภายในต้องมีสิทธิ์ดู Material BOM</p>}
    </div>
  );

  return (
    <Tabs value={activeTab} onValueChange={changeTab} activationMode="manual" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <PageTitle>ทะเบียนวัสดุ</PageTitle>
          <p className="mt-1 text-sm text-fg-muted">ค้นหาวัสดุ ดูยอดคงเหลือเทียบขั้นต่ำ แล้วรับเข้าหรือแก้ไขได้จากหน้านี้</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && <Button variant="outline" onClick={() => setDraftsOpen(true)}><FileText className="size-4" aria-hidden="true" />ร่างของฉัน</Button>}
          {canEdit && (
            <Button onClick={() => { setDraftTarget(null); setFormTarget(null); }} className="shrink-0">
              <Plus className="h-4 w-4" /> เพิ่มวัสดุ
            </Button>
          )}
        </div>
      </div>

      {stockCounts && <section aria-label="สรุปสถานะสต็อกตามตัวกรอง" className="grid grid-cols-2 rounded-lg border border-border bg-surface sm:grid-cols-4">
        {([
          ["ทั้งหมดตามตัวกรอง", stockCounts.all, Boxes, "text-fg-secondary"],
          ["ปกติ", stockCounts.NORMAL, CheckCircle2, "text-success-fg"],
          ["ต่ำกว่าขั้นต่ำ", stockCounts.LOW_STOCK, AlertTriangle, "text-warning-fg"],
          ["หมดสต็อก", stockCounts.OUT_OF_STOCK, CircleX, "text-danger-fg"],
        ] as const).map(([label, count, Icon, tone]) => <div key={label} className="flex items-center gap-3 border-border p-4 even:border-l [&:nth-child(n+3)]:border-t sm:[&:nth-child(n+3)]:border-t-0 sm:[&:not(:first-child)]:border-l"><Icon className={`size-5 shrink-0 ${tone}`} aria-hidden="true" /><div><p className="text-xs text-fg-secondary">{label}</p><p className="text-lg font-semibold tabular-nums text-fg">{count.toLocaleString("th-TH")} <span className="text-xs font-normal text-fg-muted">รายการ</span></p></div></div>)}
      </section>}

      <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface">
      {collectionHeader}
      <TabsContent value={activeTab} className="mt-0 p-4 sm:p-5">
      {activeTab === "bom" && !canViewBom ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-fg-muted">คุณไม่มีสิทธิ์ดู Material BOM กรุณาติดต่อผู้ดูแลระบบ</p> : <div className="flex flex-col gap-4">
      <MaterialPcFilters lookups={lookups} canViewStock={canViewStock} totalItems={meta.totalItems} countUnit="รายการ" stockCounts={stockCounts} onStockStatusChange={(status: MaterialStockStatus | null) => setViewParams({ stockStatus: status, page: null })} viewControl={<ViewToggle value={view === "list" ? "table" : view} onChange={setView} modes={["table", "card"]} />} />

      <MaterialPcTable
        materials={materials}
        groupRelated={false}
        meta={meta}
        onPageChange={(page) => setViewParams({ page: page > 1 ? String(page) : null })}
        onPageSizeChange={(limit) => setViewParams({ limit, page: null })}
        view={view === "list" ? "table" : view}
        canEdit={canEdit}
        canDelete={canDelete}
        stockByMaterialId={stockByMaterialId}
        onEdit={(material) => setFormTarget(material)}
        onToggleStatus={(material) => setStatusTarget(material)}
        onViewDetails={(material) => setDetailsTarget(material)}
        onReceive={handleReceive}
        isReceivable={isReceivable}
        onViewReceivingHistory={handleViewReceivingHistory}
        onViewDisbursementHistory={handleViewDisbursementHistory}
        onViewBomUsage={(material) => setBomUsageTarget(material)}
        onDeletePermanent={canDelete ? setDeleteTarget : undefined}
        onPrintQr={canPrintQr ? handlePrintQr : undefined}
      />
      </div>}
      </TabsContent>
      </div>

      <MaterialPcDetailsDialog
        material={detailsTarget}
        stockByMaterialId={stockByMaterialId}
        units={lookups.units}
        models={lookups.models}
        loadingPoints={lookups.loadingPoints}
        canEdit={canEdit}
        onEdit={(material) => setFormTarget(material)}
        onOpenChange={(open) => !open && setDetailsTarget(null)}
      />

      <MaterialBomUsageDialog
        material={bomUsageTarget}
        onOpenChange={(open) => !open && setBomUsageTarget(null)}
      />

      <MaterialsReceivingQrBatchPrintSheet
        receivings={qrPrint?.receivings ?? null}
        onDone={clearQrPrint}
        showRemaining
        footerLabel={qrPrint?.material.code}
      />

      {canEdit && formTarget !== undefined && (
        <MaterialPcFormDialog
          key={draftTarget ? `draft-${draftTarget.id}` : formTarget?.id ?? "create"}
          open={formTarget !== undefined}
          onOpenChange={(open) => { if (!open) { setFormTarget(undefined); setDraftTarget(null); } }}
          material={formTarget}
          draft={draftTarget}
          lookups={lookups}
          onSaved={handleSaved}
        />
      )}
      {canEdit && draftsOpen && <MaterialPcDraftsDialog onClose={() => setDraftsOpen(false)} onResume={(draft, material) => { setDraftsOpen(false); setDraftTarget(draft); setFormTarget(material); }} />}

      {canDelete && (
        <MaterialPcStatusDialog
          material={statusTarget}
          onOpenChange={(open) => !open && setStatusTarget(null)}
          onConfirm={handleToggleStatus}
        />
      )}
      {canDelete && deleteTarget && <MaterialPcDeleteDialog key={deleteTarget.id} material={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={() => { setDeleteTarget(null); router.refresh(); }} onDeactivate={() => { setStatusTarget(deleteTarget); setDeleteTarget(null); }} />}
    </Tabs>
  );
}
