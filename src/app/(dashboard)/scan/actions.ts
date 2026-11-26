"use server";

import { cookies } from "next/headers";
import { ApiError } from "@/lib/api/client";
import { traceByQrCode } from "@/lib/api/material-traceability";
import { scanTrace } from "@/lib/api/production-lots";
import { getCurrentSession } from "@/lib/session";
import { redirectIfSessionExpired, redirectMissingSession } from "@/lib/session-expiry";
import { looksLikeProductCode, materialScanStatus, productScanStatus, type ScanStatus } from "@/lib/scan-status";
import { apiErrorMessage, CONNECTION_ERROR_MESSAGE } from "@/lib/user-error";

export type ScanLookupResult =
  | { status: "found"; result: ScanStatus }
  | { status: "not_found"; message: string }
  | { status: "error"; message: string };

export type ScanAccess = { material: boolean; product: boolean };

type Attempt = { kind: "found"; result: ScanStatus } | { kind: "missing" } | { kind: "error"; message: string };

function failure(err: unknown): Attempt {
  redirectIfSessionExpired(err);
  if (err instanceof ApiError) {
    // 404 = not this kind of code; 400 = the API rejected the format for this kind.
    if (err.status === 404 || err.status === 400) return { kind: "missing" };
    return { kind: "error", message: apiErrorMessage(err) };
  }
  return { kind: "error", message: CONNECTION_ERROR_MESSAGE };
}

async function tryMaterial(token: string, code: string): Promise<Attempt> {
  try {
    return { kind: "found", result: materialScanStatus(await traceByQrCode(token, code), code) };
  } catch (err) {
    return failure(err);
  }
}

async function tryProduct(token: string, code: string): Promise<Attempt> {
  try {
    return { kind: "found", result: productScanStatus(await scanTrace(token, code), code) };
  } catch (err) {
    return failure(err);
  }
}

/**
 * Looks a scanned code up as a material QR (MAIN lot / SUB box) and as a
 * production code (finished box, transfer tag, lot number), only on the sides
 * the user may see. Production prefixes (QR-/TQ-) are tried as products first.
 */
export async function performScanLookup(token: string, rawCode: string, access: ScanAccess): Promise<ScanLookupResult> {
  const code = rawCode.trim();
  if (!code) return { status: "not_found", message: "กรุณาสแกนหรือพิมพ์รหัส" };
  if (!access.material && !access.product) {
    return { status: "error", message: "บัญชีของคุณไม่มีสิทธิ์ดูข้อมูลวัสดุหรือการผลิต" };
  }
  const order = looksLikeProductCode(code) ? (["product", "material"] as const) : (["material", "product"] as const);
  const errors: string[] = [];
  for (const side of order) {
    if (!access[side]) continue;
    const attempt = side === "material" ? await tryMaterial(token, code) : await tryProduct(token, code);
    if (attempt.kind === "found") return { status: "found", result: attempt.result };
    if (attempt.kind === "error") errors.push(attempt.message);
  }
  if (errors.length) return { status: "error", message: errors[0] };
  const scope = access.material && access.product ? "ทั้งวัสดุและสินค้า" : access.material ? "ในวัสดุ (ไม่มีสิทธิ์ดูการผลิต)" : "ในการผลิต (ไม่มีสิทธิ์ดูวัสดุ)";
  return { status: "not_found", message: `ไม่พบรหัสนี้${scope}` };
}

export async function scanLookupAction(code: string): Promise<ScanLookupResult> {
  const token = (await cookies()).get("accessToken")?.value;
  if (!token) return redirectMissingSession();
  const session = await getCurrentSession();
  if (!session) return redirectMissingSession();
  const can = (permission: string) => session.user.isSuperAdmin || session.permissions.includes(permission);
  return performScanLookup(token, code, {
    material: can("MATERIALS_RECEIVING_VIEW") || can("MATERIALS_DISBURSEMENT_VIEW"),
    product: can("PRODUCTION_ORDER_VIEW"),
  });
}
