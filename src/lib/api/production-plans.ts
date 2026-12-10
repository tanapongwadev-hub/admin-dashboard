import { apiFetch } from "./client";

export type ProductionPlanStatus =
  "DRAFT" | "APPROVED" | "ISSUED" | "CANCELLED" | "EXPIRED";

export interface ProductionPlanProduct {
  id: string;
  code: string;
  name: string;
  lotSize?: number;
}

export interface ProductionPlanMaterial {
  id: string;
  code: string;
  name: string;
}

export interface ProductionPlanReservation {
  id: string;
  reservedQuantity: string;
  releasedAt: string | null;
  releaseType: "ISSUED" | "CANCELLED" | "EXPIRED" | null;
  materialReceivingPackage?: {
    id: string;
    qrCode?: string;
    lotDetailNo?: string;
    materialReceiving?: { materialId: string; receivingNo?: string };
  };
}

export interface ProductionPlanLine {
  id: string;
  productId: string | null;
  bomId: string | null;
  materialId?: string | null;
  materialBomId?: string | null;
  material?: ProductionPlanMaterial | null;
  materialBom?: ProductionPlanLine["bom"];
  quantity: number;
  needByDate: string;
  remark: string | null;
  product: ProductionPlanProduct | null;
  bom?: {
    id: string;
    version: string;
    items: Array<{
      id: string;
      materialId: string;
      quantity: number | string;
      isScrap: boolean;
      material: ProductionPlanMaterial;
    }>;
  };
  reservations?: ProductionPlanReservation[];
}

export type MaterialJobOrderStatus =
  | "WAITING_PICKING"
  | "READY_TO_ISSUE"
  | "PARTIALLY_ISSUED"
  | "ISSUED"
  | "CANCELLED";

export interface ProductionPlanJobOrderSummary {
  id: string;
  code: string;
  status: MaterialJobOrderStatus;
}

export interface ProductionPlan {
  id: string;
  code: string;
  title: string | null;
  status: ProductionPlanStatus;
  remark: string | null;
  approvedAt: string | null;
  issuedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  lines: ProductionPlanLine[];
  /**
   * The warehouse pick document created automatically the moment this plan
   * is approved — null only for a plan that has never been approved
   * (DRAFT). See lib/api/material-job-orders.ts for the full record.
   */
  jobOrder: ProductionPlanJobOrderSummary | null;
}

export interface ProductionPlanLookups {
  /** Every active internal Material; plannable only with an ACTIVE BOM and when not raw stock. */
  materials?: Array<
    ProductionPlanMaterial & {
      materialType?: string;
      isRaw?: boolean;
      activeBomId: string | null;
      activeBomVersion: string | null;
    }
  >;
  products: Array<
    ProductionPlanProduct & { activeBomId: string; activeBomVersion: string }
  >;
}

export interface ProductionPlanLinePayload {
  productId?: string;
  materialId?: string;
  quantity: number;
  needByDate: string;
  remark?: string;
}

export interface ProductionPlanPayload {
  title?: string;
  remark?: string;
  lines: ProductionPlanLinePayload[];
}

export interface ProductionPlanShortfall {
  materialId: string;
  materialCode: string;
  materialName: string;
  required: string;
  available: string;
  shortage: string;
}

export interface PaginatedProductionPlans {
  items: ProductionPlan[];
  meta: { page: number; limit: number; totalItems: number; totalPages: number };
}

export interface ListProductionPlansParams {
  targetType?: 'product' | 'material';
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductionPlanStatus;
  needByDateFrom?: string;
  needByDateTo?: string;
  /** Sub-department view: only plans whose target's ACTIVE workflow has this process-step code. */
  workflowStepCode?: string;
}

function queryString(params: ListProductionPlansParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.size ? `?${query}` : "";
}

const auth = (accessToken: string) => ({
  Authorization: `Bearer ${accessToken}`,
});

export function listProductionPlans(
  accessToken: string,
  params: ListProductionPlansParams = {},
) {
  return apiFetch<PaginatedProductionPlans>(
    `/production-plans${queryString(params)}`,
    { headers: auth(accessToken) },
  );
}

export function getProductionPlan(accessToken: string, id: string) {
  return apiFetch<ProductionPlan>(`/production-plans/${id}`, {
    headers: auth(accessToken),
  });
}

export function getProductionPlanLookups(accessToken: string) {
  return apiFetch<ProductionPlanLookups>("/production-plans/lookups", {
    headers: auth(accessToken),
  });
}

export function createProductionPlan(
  accessToken: string,
  payload: ProductionPlanPayload,
) {
  return apiFetch<ProductionPlan>("/production-plans", {
    method: "POST",
    headers: auth(accessToken),
    body: JSON.stringify(payload),
  });
}

export function updateProductionPlan(
  accessToken: string,
  id: string,
  payload: ProductionPlanPayload,
) {
  return apiFetch<ProductionPlan>(`/production-plans/${id}`, {
    method: "PATCH",
    headers: auth(accessToken),
    body: JSON.stringify(payload),
  });
}

export function importProductionPlan(
  accessToken: string,
  file: File,
  title?: string,
  remark?: string,
) {
  const body = new FormData();
  body.set("file", file);
  if (title?.trim()) body.set("title", title.trim());
  if (remark?.trim()) body.set("remark", remark.trim());
  return apiFetch<ProductionPlan>("/production-plans/import", {
    method: "POST",
    headers: auth(accessToken),
    body,
  });
}

export function approveProductionPlan(accessToken: string, id: string) {
  return apiFetch<ProductionPlan>(`/production-plans/${id}/approve`, {
    method: "POST",
    headers: auth(accessToken),
  });
}

export function previewProductionPlanStock(accessToken: string, id: string) {
  return apiFetch<{ shortfalls: ProductionPlanShortfall[] }>(
    `/production-plans/${id}/stock-preview`,
    { headers: auth(accessToken) },
  );
}

// `POST /production-plans/:id/issue` is superseded — the stock cut now
// happens on the linked Material Job Order (lib/api/material-job-orders.ts
// `issueMaterialJobOrder`), reachable from Material Management > ใบจัดงาน.
// No frontend caller of the old endpoint remains; see AGENTS.md § Job Orders.

export function cancelProductionPlan(
  accessToken: string,
  id: string,
  reason: string,
) {
  return apiFetch<ProductionPlan>(`/production-plans/${id}/cancel`, {
    method: "POST",
    headers: auth(accessToken),
    body: JSON.stringify({ reason }),
  });
}

export function deleteProductionPlan(accessToken: string, id: string) {
  return apiFetch<void>(`/production-plans/${id}`, {
    method: "DELETE",
    headers: auth(accessToken),
  });
}
