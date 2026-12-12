"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { toast } from "sonner";
import {
  Boxes,
  Factory,
  FileText,
  LayoutGrid,
  Plus,
  Scissors,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataTableHeader,
  DataTableHealthBar,
  DataTableLineTabs,
  DataTableShell,
} from "@/components/ui/data-table";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useViewMode } from "@/hooks/use-view-mode";
import { MaterialPcFilters } from "@/components/materials-pc/material-pc-filters";
import { MaterialPcTable } from "@/components/materials-pc/material-pc-table";
import { MaterialPcFormDialog } from "@/components/materials-pc/material-pc-form-dialog";
import { MaterialPcDraftsDialog } from "@/components/materials-pc/material-pc-drafts-dialog";
import { MaterialPcStatusDialog } from "@/components/materials-pc/material-pc-status-dialog";
import { MaterialPcDeleteDialog } from "@/components/materials-pc/material-pc-delete-dialog";
import { MaterialPcDetailsDialog } from "@/components/materials-pc/material-pc-details-dialog";
import { MaterialBomUsageDialog } from "@/components/materials-pc/material-bom-usage-dialog";
import {
  deactivateMaterialPcAction,
  restoreMaterialPcAction,
  listRemainingQrReceivingsAction,
} from "@/app/(dashboard)/materials/catalog/actions";
import { MaterialsReceivingQrBatchPrintSheet } from "@/components/materials-receiving/materials-receiving-qr-print-sheet";
import type { MaterialReceiving } from "@/lib/api/materials-receiving";
import type {
  Material,
  MaterialDraftRecord,
  MaterialLookups,
  MaterialStockStatus,
  StockBalance,
} from "@/lib/api/materials";
import { cn } from "@/lib/utils";
import {
  deriveCatalogView,
  readCatalogViewParams,
  type CatalogTab,
  type CatalogViewParams,
  type InternalBomFilter,
  type NormalOriginFilter,
  type RawShapeFilter,
} from "@/lib/material-catalog-view";

function SubFilterPills<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
}: {
  ariaLabel: string;
  value: T;
  options: Array<{ value: T; label: string; count: number }>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-2/60 p-1"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors pointer-coarse:min-h-10",
              active
                ? "bg-surface font-semibold text-primary shadow-xs"
                : "text-fg-secondary hover:text-fg",
            )}
          >
            <span>{opt.label}</span>
            <span
              className={cn(
                "tabular-nums",
                active ? "text-primary" : "text-fg-muted",
              )}
            >
              {opt.count.toLocaleString("th-TH")}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function MaterialPcClient({
  materials: allMaterials,
  lookups,
  canEdit,
  canDelete,
  stockByMaterialId,
  canViewStock,
  canViewBom,
  canViewProcessing = false,
  bomMaterialIds,
  processedOutputIds = [],
  canPrintQr = false,
  initialEditMaterial = null,
}: {
  materials: Material[];
  lookups: MaterialLookups;
  canEdit: boolean;
  canDelete: boolean;
  stockByMaterialId: Record<string, StockBalance> | null;
  canViewStock: boolean;
  canViewBom: boolean;
  canViewProcessing?: boolean;
  bomMaterialIds: string[];
  processedOutputIds?: string[];
  canPrintQr?: boolean;
  initialEditMaterial?: Material | null;
}) {
  const bomIdSet = React.useMemo(() => new Set(bomMaterialIds), [bomMaterialIds]);
  const processedOutputSet = React.useMemo(
    () => new Set(processedOutputIds),
    [processedOutputIds],
  );
  const router = useRouter();
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const viewParams = readCatalogViewParams(searchParams);
  const { tab: activeTab } = viewParams;

  const {
    tabCounts,
    normalCounts,
    rawShapeCounts,
    internalBomCounts,
    stockCounts,
    flowById,
    rows: materials,
    meta,
  } = React.useMemo(
    () =>
      deriveCatalogView({
        materials: allMaterials,
        bomMaterialIds: bomIdSet,
        processedOutputIds: processedOutputSet,
        stockByMaterialId,
        params: viewParams,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      allMaterials,
      bomIdSet,
      processedOutputSet,
      stockByMaterialId,
      viewParams.tab,
      viewParams.page,
      viewParams.limit,
      viewParams.stockStatus,
      viewParams.origin,
      viewParams.shape,
      viewParams.bomState,
    ],
  );

  const isReceivable = React.useCallback(
    (material: Material) => {
      const info = flowById.get(material.id);
      if (info) {
        return info.flow !== "internal" && !info.isProcessedOutput;
      }
      return (
        !bomIdSet.has(material.id) &&
        !processedOutputSet.has(material.id) &&
        material.locationType !== "internal"
      );
    },
    [flowById, bomIdSet, processedOutputSet],
  );

  function setViewParams(
    next: Partial<Record<keyof CatalogViewParams, string | null>>,
  ) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    window.history.pushState(null, "", query ? `${pathname}?${query}` : pathname);
  }

  function changeTab(tab: CatalogTab) {
    setViewParams({
      tab: tab === "all" ? null : tab,
      origin: null,
      shape: null,
      bomState: null,
      page: null,
    });
  }

  const [view, setView] = useViewMode("materials-pc-v2", "table", "card");
  const [groupByStock, setGroupByStock] = React.useState(true);
  const [formTarget, setFormTarget] = React.useState<Material | null | undefined>(
    initialEditMaterial ?? undefined,
  );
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
  const [qrPrint, setQrPrint] = React.useState<{
    material: Material;
    receivings: MaterialReceiving[];
  } | null>(null);
  const [qrLoadingId, setQrLoadingId] = React.useState<string | null>(null);
  const clearQrPrint = React.useCallback(() => setQrPrint(null), []);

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
      const boxes = result.receivings.reduce(
        (sum, r) => sum + (r.packages?.length ?? 0),
        0,
      );
      if (boxes === 0) {
        toast.info("ไม่มีกล่องที่ยังมีของคงเหลือ", {
          id: toastId,
          description: `${material.code} · ${material.name}`,
        });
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
      const raw = ["PIPE", "SHEET", "COIL"].includes(created.materialType ?? "");
      const isInternal = created.locationType === "internal";
      const params = new URLSearchParams({ search: created.code });
      if (raw) params.set("tab", "raw");
      else if (isInternal) params.set("tab", "internal");
      navigate(`${pathname}?${params.toString()}`);
      return;
    }
    router.refresh();
  }

  function handleReceive(material: Material) {
    const info = flowById.get(material.id);
    if (material.locationType === "internal" || info?.flow === "internal") {
      router.push("/production/internal-materials/plans");
      return;
    }
    router.push(
      `/materials/receiving?materialCode=${encodeURIComponent(material.code)}&open=create`,
    );
  }

  function handleProcess(material: Material) {
    const info = flowById.get(material.id);
    const targetCode =
      info?.flow === "raw"
        ? material.code
        : (info?.sourceRawMaterial?.code ?? material.code);
    router.push(`/material-processing?search=${encodeURIComponent(targetCode)}`);
  }

  function handleViewReceivingHistory(material: Material) {
    router.push(
      `/materials/receiving?materialCode=${encodeURIComponent(material.code)}`,
    );
  }

  function handleViewDisbursementHistory(material: Material) {
    router.push(
      `/materials/disbursements?materialCode=${encodeURIComponent(material.code)}`,
    );
  }

  async function handleToggleStatus(material: Material) {
    const result = material.isActive
      ? await deactivateMaterialPcAction(material.id)
      : await restoreMaterialPcAction(material.id);

    if (result.status === "success") {
      toast.success(
        material.isActive ? "ปิดใช้งานวัสดุแล้ว" : "เปิดใช้งานวัสดุแล้ว",
        {
          description: `อัปเดต ${result.material.name} เรียบร้อยแล้ว`,
        },
      );
      router.refresh();
      return;
    }
    toast.error(result.message);
  }

  const subFilterSlot =
    activeTab === "normal" ? (
      <SubFilterPills<NormalOriginFilter>
        ariaLabel="ที่มาของรายการปกติ"
        value={viewParams.origin}
        options={[
          { value: "all", label: "ทั้งหมด", count: normalCounts.all },
          { value: "purchased", label: "ซื้อเข้าตรง", count: normalCounts.purchased },
          { value: "processed", label: "หลังแปรรูป", count: normalCounts.processed },
        ]}
        onChange={(origin) =>
          setViewParams({ origin: origin === "all" ? null : origin, page: null })
        }
      />
    ) : activeTab === "raw" ? (
      <SubFilterPills<RawShapeFilter>
        ariaLabel="รูปทรงวัตถุดิบต้นทาง"
        value={viewParams.shape}
        options={[
          { value: "all", label: "ทุกรูปทรง", count: rawShapeCounts.all },
          { value: "PIPE", label: "PIPE (ท่อ/เส้น)", count: rawShapeCounts.PIPE },
          { value: "SHEET", label: "SHEET (แผ่น)", count: rawShapeCounts.SHEET },
          { value: "COIL", label: "COIL (ม้วน)", count: rawShapeCounts.COIL },
        ]}
        onChange={(shape) =>
          setViewParams({ shape: shape === "all" ? null : shape, page: null })
        }
      />
    ) : activeTab === "internal" && canViewBom ? (
      <SubFilterPills<InternalBomFilter>
        ariaLabel="สถานะสูตรผลิตวัสดุภายใน"
        value={viewParams.bomState}
        options={[
          { value: "all", label: "ทั้งหมด", count: internalBomCounts.all },
          { value: "with_bom", label: "ผูก BOM แล้ว", count: internalBomCounts.with_bom },
          { value: "without_bom", label: "ยังไม่ผูก BOM", count: internalBomCounts.without_bom },
        ]}
        onChange={(bomState) =>
          setViewParams({
            bomState: bomState === "all" ? null : bomState,
            page: null,
          })
        }
      />
    ) : null;

  const activeView = view === "list" ? "table" : view;

  return (
    <>
      <DataTableShell>
        {/* 1. Card Header (Datatable 16 style) */}
        <DataTableHeader
          title="ทะเบียนวัสดุ"
          description={`${meta.totalItems.toLocaleString("th-TH")} ${activeTab === "raw" ? "คู่แปรรูป" : "รายการ"} ตามเงื่อนไขปัจจุบัน · แยกตามการไหลของสต็อกและความพร้อมใช้งาน`}
          actions={
            <>
              {canEdit && (
                <Button variant="outline" size="sm" onClick={() => setDraftsOpen(true)}>
                  <FileText className="size-4" aria-hidden="true" />
                  ร่างของฉัน
                </Button>
              )}
              {canEdit && (
                <Button
                  size="sm"
                  onClick={() => {
                    setDraftTarget(null);
                    setFormTarget(null);
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  เพิ่มวัสดุ
                </Button>
              )}
            </>
          }
        />

        {/* 2. Proportional Stock Health Bar + Metric Filter Cards (Datatable 16 SLA Health) */}
        {stockCounts && (
          <DataTableHealthBar<MaterialStockStatus>
            title="สุขภาพความพร้อมของสต็อก"
            hint="คลิกแถบสีหรือการ์ดเพื่อกรองสถานะ (คลิกซ้ำเพื่อดูทั้งหมด)"
            activeValue={viewParams.stockStatus ?? null}
            onSelect={(status) => setViewParams({ stockStatus: status, page: null })}
            segments={[
              {
                value: "OUT_OF_STOCK",
                label: "หมดสต็อก",
                count: stockCounts.OUT_OF_STOCK,
                subtext: "ต้องรับเข้าหรือแปรรูปด่วน",
                tone: "danger",
              },
              {
                value: "LOW_STOCK",
                label: "ต่ำกว่าขั้นต่ำ",
                count: stockCounts.LOW_STOCK,
                subtext: "ต่ำกว่าเกณฑ์ Minimum Stock",
                tone: "warning",
              },
              {
                value: "NORMAL",
                label: "สต็อกปกติ",
                count: stockCounts.NORMAL,
                subtext: "พร้อมจ่ายเข้าสายการผลิต",
                tone: "success",
              },
            ]}
          />
        )}

        {/* 3. Line Tabs for 4 Material Flow Archetypes (Datatable 16 Line Tabs) */}
        <DataTableLineTabs<CatalogTab>
          ariaLabel="หมวดหมู่การไหลของวัสดุ"
          value={activeTab}
          onValueChange={changeTab}
          tabs={[
            { value: "all", label: "ทั้งหมด", count: tabCounts.all, icon: LayoutGrid },
            { value: "normal", label: "รายการปกติ", count: tabCounts.normal, icon: Boxes },
            { value: "raw", label: "Pipe / Sheet / Coil", count: tabCounts.raw, icon: Scissors },
            { value: "internal", label: "วัสดุภายใน", count: tabCounts.internal, icon: Factory },
          ]}
        />

        {activeTab === "internal" && !canViewBom && (
          <div className="border-t border-border bg-surface-2/40 px-4 py-2 text-xs text-fg-muted">
            แสดงรายการที่ระบุที่ตั้งเป็นวัสดุภายใน · สถานะสูตรผลิต (BOM) จะแสดงเมื่อได้รับสิทธิ์ดู Material BOM
          </div>
        )}

        {/* 4. Filter Toolbar */}
        <MaterialPcFilters
          lookups={lookups}
          canViewStock={canViewStock}
          subFilterSlot={subFilterSlot}
          groupByStock={activeView === "table" && !viewParams.stockStatus ? groupByStock : undefined}
          onGroupByStockChange={
            activeView === "table" && !viewParams.stockStatus
              ? setGroupByStock
              : undefined
          }
          viewControl={
            <ViewToggle
              value={activeView}
              onChange={setView}
              modes={["table", "card"]}
            />
          }
        />

        {/* 5 & 6. Grouped Table / Cards + Unified Bulk-Action Footer */}
        <MaterialPcTable
          materials={materials}
          mode={activeTab}
          flowById={flowById}
          groupRelated={false}
          groupByStock={groupByStock && !viewParams.stockStatus}
          embedded
          meta={meta}
          onPageChange={(page) =>
            setViewParams({ page: page > 1 ? String(page) : null })
          }
          onPageSizeChange={(limit) => setViewParams({ limit, page: null })}
          view={activeView}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewBom={canViewBom}
          stockByMaterialId={stockByMaterialId}
          onEdit={(material) => setFormTarget(material)}
          onToggleStatus={(material) => setStatusTarget(material)}
          onViewDetails={(material) => setDetailsTarget(material)}
          onReceive={handleReceive}
          onProcess={canViewProcessing ? handleProcess : undefined}
          isReceivable={isReceivable}
          onViewReceivingHistory={handleViewReceivingHistory}
          onViewDisbursementHistory={handleViewDisbursementHistory}
          onViewBomUsage={(material) => setBomUsageTarget(material)}
          onDeletePermanent={canDelete ? setDeleteTarget : undefined}
          onPrintQr={canPrintQr ? handlePrintQr : undefined}
        />
      </DataTableShell>

      <MaterialPcDetailsDialog
        material={detailsTarget}
        flowMeta={detailsTarget ? flowById.get(detailsTarget.id) : undefined}
        stockByMaterialId={stockByMaterialId}
        units={lookups.units}
        models={lookups.models}
        loadingPoints={lookups.loadingPoints}
        canEdit={canEdit}
        onEdit={(material) => setFormTarget(material)}
        onSelectRelated={(related) => setDetailsTarget(related)}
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
          key={
            draftTarget
              ? `draft-${draftTarget.id}`
              : (formTarget?.id ?? "create")
          }
          open={formTarget !== undefined}
          onOpenChange={(open) => {
            if (!open) {
              setFormTarget(undefined);
              setDraftTarget(null);
            }
          }}
          material={formTarget}
          draft={draftTarget}
          lookups={lookups}
          onSaved={handleSaved}
        />
      )}
      {canEdit && draftsOpen && (
        <MaterialPcDraftsDialog
          onClose={() => setDraftsOpen(false)}
          onResume={(draft, material) => {
            setDraftsOpen(false);
            setDraftTarget(draft);
            setFormTarget(material);
          }}
        />
      )}

      {canDelete && (
        <MaterialPcStatusDialog
          material={statusTarget}
          onOpenChange={(open) => !open && setStatusTarget(null)}
          onConfirm={handleToggleStatus}
        />
      )}
      {canDelete && deleteTarget && (
        <MaterialPcDeleteDialog
          key={deleteTarget.id}
          material={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null);
            router.refresh();
          }}
          onDeactivate={() => {
            setStatusTarget(deleteTarget);
            setDeleteTarget(null);
          }}
        />
      )}
    </>
  );
}
