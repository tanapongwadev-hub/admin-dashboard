"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableFooter } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useViewMode } from "@/hooks/use-view-mode";
import { MaterialsDisbursementFilters } from "@/components/materials-disbursement/materials-disbursement-filters";
import { MaterialsDisbursementTable } from "@/components/materials-disbursement/materials-disbursement-table";
import { MaterialsDisbursementFormDialog } from "@/components/materials-disbursement/materials-disbursement-form-dialog";
import { MaterialsDisbursementDetailsDialog } from "@/components/materials-disbursement/materials-disbursement-details-dialog";
import { MaterialsDisbursementCancelDialog } from "@/components/materials-disbursement/materials-disbursement-cancel-dialog";
import {
  confirmMaterialsDisbursementAction,
  cancelMaterialsDisbursementAction,
  deleteMaterialsDisbursementAction,
} from "@/app/(dashboard)/materials/disbursements/actions";
import type { MaterialsDisbursement, MaterialsDisbursementLookups, PaginatedResult } from "@/lib/api/materials-disbursement";

// Full CRUD orchestrator as of 2026-09-20 (previously List + Filter only,
// see AGENTS.md § Material Disbursement) — mirrors MaterialsReceivingClient's
// shape: filters/pagination stay URL-driven, dialog open/edit-target state
// lives here, mutations are Server Actions followed by router.refresh().
export function MaterialsDisbursementClient({
  disbursements,
  meta,
  lookups,
  canCreate,
  canUpdate,
  canConfirm,
  canCreateIssueReport,
  canCancel,
  canDelete,
}: {
  disbursements: MaterialsDisbursement[];
  meta: PaginatedResult<MaterialsDisbursement>["meta"];
  lookups: MaterialsDisbursementLookups;
  canCreate: boolean;
  canUpdate: boolean;
  canConfirm: boolean;
  canCreateIssueReport: boolean;
  canCancel: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // undefined = closed, null = create mode, a disbursement = edit mode —
  // same "undefined vs null vs value" shape as Products' wizardTarget.
  const [formTarget, setFormTarget] = React.useState<MaterialsDisbursement | null | undefined>(undefined);
  // Bumped on every "เพิ่มรายการจ่ายออก"/edit click so the form dialog fully
  // remounts with fresh useState initializers (see AGENTS.md § Material
  // Receiving's "derive, don't effect" rule — this component uses plain
  // useState, not react-hook-form, so it isn't skipped by the React
  // Compiler's analysis and a reset-on-open effect would be rejected by lint).
  const [formSessionId, setFormSessionId] = React.useState(0);
  const [confirmTarget, setConfirmTarget] = React.useState<MaterialsDisbursement | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MaterialsDisbursement | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);
  const [cancelTarget, setCancelTarget] = React.useState<MaterialsDisbursement | null>(null);
  const [detailsTarget, setDetailsTarget] = React.useState<MaterialsDisbursement | null>(null);
  // Same 3-way table/card/list toggle as Materials PC and Materials
  // Receiving (see AGENTS.md § Materials PC) — default stays "table" here
  // since a disbursement's item list (multiple materials per row) reads
  // most naturally as a dense table first; card/list are equally real
  // alternate presentations, not a lesser-supported view.
  const [view, setView] = useViewMode("materials-disbursement", "table");

  function goToPage(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    navigate(`${pathname}?${params.toString()}`);
  }

  function handleSaved() {
    router.refresh();
  }

  async function handleConfirm(disbursement: MaterialsDisbursement) {
    setIsMutating(true);
    try {
      const result = await confirmMaterialsDisbursementAction(disbursement.id);
      if (result.status === "success") {
        toast.success("ยืนยันการจ่ายออกสำเร็จ", { description: result.disbursement.disbursementNo });
        setConfirmTarget(null);
        router.refresh();
        return;
      }
      toast.error(result.message);
    } finally {
      setIsMutating(false);
    }
  }

  async function handleCancel(disbursement: MaterialsDisbursement, cancelReason: string): Promise<boolean> {
    const result = await cancelMaterialsDisbursementAction(disbursement.id, cancelReason);
    if (result.status === "success") {
      toast.success("ยกเลิกรายการจ่ายออกแล้ว", { description: result.disbursement.disbursementNo });
      router.refresh();
      return true;
    }
    toast.error(result.message);
    return false;
  }

  async function handleDelete(disbursement: MaterialsDisbursement) {
    setIsMutating(true);
    try {
      const result = await deleteMaterialsDisbursementAction(disbursement.id);
      if (result.status === "success") {
        toast.success("ลบร่างแล้ว", { description: disbursement.disbursementNo });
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
        {canCreate && (
          <Button
            onClick={() => {
              setFormSessionId((id) => id + 1);
              setFormTarget(null);
            }}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" /> เพิ่มรายการจ่ายออก
          </Button>
        )}
      </div>

      <MaterialsDisbursementFilters lookups={lookups} totalItems={meta.totalItems} />

      <MaterialsDisbursementTable
        disbursements={disbursements}
        view={view}
        canUpdate={canUpdate}
        canConfirm={canConfirm}
        canCancel={canCancel}
        canDelete={canDelete}
        onEdit={(disbursement) => {
          setFormSessionId((id) => id + 1);
          setFormTarget(disbursement);
        }}
        onViewDetails={(disbursement) => setDetailsTarget(disbursement)}
        onConfirm={(disbursement) => setConfirmTarget(disbursement)}
        onCancel={(disbursement) => setCancelTarget(disbursement)}
        onDelete={(disbursement) => setDeleteTarget(disbursement)}
      />

      {disbursements.length > 0 && (
        <DataTableFooter
          page={meta.page}
          totalPages={meta.totalPages}
          totalItems={meta.totalItems}
          itemLabel="รายการ"
          onPageChange={goToPage}
          className="rounded-lg border border-border"
          borderTop={false}
        />
      )}

      <MaterialsDisbursementDetailsDialog
        key={detailsTarget?.id ?? "details-none"}
        disbursement={detailsTarget}
        onOpenChange={(open) => !open && setDetailsTarget(null)}
      />

      {(canCreate || canUpdate) && (
        <MaterialsDisbursementFormDialog
          key={formSessionId}
          open={formTarget !== undefined}
          onOpenChange={(open) => !open && setFormTarget(undefined)}
          lookups={lookups}
          disbursement={formTarget}
          onSaved={handleSaved}
          canConfirm={canConfirm}
          canCreateIssueReport={canCreateIssueReport}
        />
      )}

      {canConfirm && (
        <ConfirmDialog
          open={!!confirmTarget}
          onOpenChange={(open) => !open && setConfirmTarget(null)}
          variant="primary"
          title="ยืนยันการจ่ายออกและตัดสต็อก?"
          description={
            confirmTarget
              ? `ยืนยันเอกสาร ${confirmTarget.disbursementNo} (${confirmTarget.items.length} รายการ) — ระบบจะตัดสต็อกตามหลัก FIFO ทันที`
              : ""
          }
          confirmLabel="ยืนยันและตัดสต็อก"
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
          title="ลบร่างรายการจ่ายออก?"
          description={
            deleteTarget
              ? `ลบร่าง ${deleteTarget.disbursementNo} (${deleteTarget.items.length} รายการ) — ไม่สามารถกู้คืนได้`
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
        <MaterialsDisbursementCancelDialog
          key={cancelTarget?.id ?? "cancel-none"}
          disbursement={cancelTarget}
          onOpenChange={(open) => !open && setCancelTarget(null)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}
