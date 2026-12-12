"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  createMaterialsReceiving,
  receiveMaterialsReceiving,
  confirmMaterialsReceiving,
  cancelMaterialsReceiving,
  deleteMaterialsReceiving,
  getSuppliersByMaterial,
  getMaterialReceiving,
  type MaterialReceiving,
  type MaterialReceivingLookup,
  type CreateMaterialsReceivingPayload,
} from "@/lib/api/materials-receiving";
import { ApiError } from "@/lib/api/client";
import { redirectIfSessionExpired, redirectMissingSession } from "@/lib/session-expiry";
import { apiErrorMessage, CONNECTION_ERROR_MESSAGE } from "@/lib/user-error";

export type MaterialsReceivingActionResult =
  | { status: "success"; receiving: MaterialReceiving }
  | { status: "error"; message: string };

export type MaterialsReceivingVoidActionResult =
  | { status: "success" }
  | { status: "error"; message: string };

export type SuppliersByMaterialActionResult =
  | { status: "success"; suppliers: MaterialReceivingLookup[] }
  | { status: "error"; message: string };

async function requireAccessToken() {
  const store = await cookies();
  return store.get("accessToken")?.value ?? null;
}

export async function uploadManufacturerTagAction(id: string, formData: FormData): Promise<{ status: "success"; imagePath: string } | { status: "error"; message: string }> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) return { status: "error", message: "กรุณาเลือกรูปขนาดไม่เกิน 5 MB" };
  try {
    const { apiFetch } = await import("@/lib/api/client");
    const result = await apiFetch<{ imagePath: string }>(`/materials-receiving/${encodeURIComponent(id)}/manufacturer-tag`, { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: formData });
    revalidateReceivingPath();
    return { status: "success", imagePath: result.imagePath };
  } catch (err) { return errorResult(err); }
}

function errorResult(err: unknown): { status: "error"; message: string } {
  // Session expired mid-action (401) --> sign the user out immediately
  // instead of showing a dead-end error toast. See lib/session-expiry.ts.
  redirectIfSessionExpired(err);
  if (err instanceof ApiError) {
    return { status: "error", message: apiErrorMessage(err) };
  }
  return { status: "error", message: CONNECTION_ERROR_MESSAGE };
}

function revalidateReceivingPath() {
  try {
    revalidatePath("/materials/receiving");
  } catch {
    /* best-effort */
  }
}

// perform* helpers take the accessToken as a parameter (testable without
// mocking next/headers) — see AGENTS.md § Material Receiving and the same
// pattern already used by materials/pc's actions.ts.

export async function performCreateMaterialsReceiving(
  accessToken: string,
  payload: CreateMaterialsReceivingPayload
): Promise<MaterialsReceivingActionResult> {
  try {
    const receiving = await createMaterialsReceiving(accessToken, payload);
    revalidateReceivingPath();
    return { status: "success", receiving };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performReceiveMaterialsReceiving(
  accessToken: string,
  payload: CreateMaterialsReceivingPayload
): Promise<MaterialsReceivingActionResult> {
  try {
    const receiving = await receiveMaterialsReceiving(accessToken, payload);
    revalidateReceivingPath();
    return { status: "success", receiving };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performConfirmMaterialsReceiving(
  accessToken: string,
  id: string
): Promise<MaterialsReceivingActionResult> {
  try {
    const receiving = await confirmMaterialsReceiving(accessToken, id);
    revalidateReceivingPath();
    return { status: "success", receiving };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performCancelMaterialsReceiving(
  accessToken: string,
  id: string,
  cancelReason: string
): Promise<MaterialsReceivingActionResult> {
  try {
    const receiving = await cancelMaterialsReceiving(accessToken, id, cancelReason);
    revalidateReceivingPath();
    return { status: "success", receiving };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performDeleteMaterialsReceiving(
  accessToken: string,
  id: string
): Promise<MaterialsReceivingVoidActionResult> {
  try {
    await deleteMaterialsReceiving(accessToken, id);
    revalidateReceivingPath();
    return { status: "success" };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performGetMaterialsReceiving(
  accessToken: string,
  id: string
): Promise<MaterialsReceivingActionResult> {
  try {
    const receiving = await getMaterialReceiving(accessToken, id);
    return { status: "success", receiving };
  } catch (err) {
    return errorResult(err);
  }
}

export async function performGetSuppliersByMaterial(
  accessToken: string,
  materialId: string
): Promise<SuppliersByMaterialActionResult> {
  try {
    const suppliers = await getSuppliersByMaterial(accessToken, materialId);
    return { status: "success", suppliers };
  } catch (err) {
    return errorResult(err);
  }
}

export async function createMaterialsReceivingAction(
  payload: CreateMaterialsReceivingPayload
): Promise<MaterialsReceivingActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performCreateMaterialsReceiving(accessToken, payload);
}

export async function receiveMaterialsReceivingAction(
  payload: CreateMaterialsReceivingPayload
): Promise<MaterialsReceivingActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performReceiveMaterialsReceiving(accessToken, payload);
}

export async function confirmMaterialsReceivingAction(id: string): Promise<MaterialsReceivingActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performConfirmMaterialsReceiving(accessToken, id);
}

export async function cancelMaterialsReceivingAction(
  id: string,
  cancelReason: string
): Promise<MaterialsReceivingActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performCancelMaterialsReceiving(accessToken, id, cancelReason);
}

export async function deleteMaterialsReceivingAction(id: string): Promise<MaterialsReceivingVoidActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performDeleteMaterialsReceiving(accessToken, id);
}

export async function getMaterialsReceivingAction(id: string): Promise<MaterialsReceivingActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performGetMaterialsReceiving(accessToken, id);
}

export async function getSuppliersByMaterialAction(
  materialId: string
): Promise<SuppliersByMaterialActionResult> {
  const accessToken = await requireAccessToken();
  if (!accessToken) redirectMissingSession();
  return performGetSuppliersByMaterial(accessToken, materialId);
}
