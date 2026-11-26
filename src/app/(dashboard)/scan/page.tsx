import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/ui/page-title";
import { ScanStatusClient } from "@/components/scan/scan-status-client";
import { getCurrentSession } from "@/lib/session";

export const metadata: Metadata = { title: "สแกน QR ติดตามสถานะ" };

// Shop-floor lookup: scan any QR (material lot/box, work-in-progress box,
// finished box, lot number) and see what it is and where it is now. The menu is
// open to every role with READ; what a user can look up still follows their
// material (receiving/disbursement view) and production (order view) rights.
export default async function ScanPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  const can = (permission: string) => session.user.isSuperAdmin || session.permissions.includes(permission);
  const material = can("MATERIALS_RECEIVING_VIEW") || can("MATERIALS_DISBURSEMENT_VIEW");
  const product = can("PRODUCTION_ORDER_VIEW");
  const scopeNote = material && product
    ? "ค้นได้ทั้ง QR วัสดุ และ QR งานผลิต/สินค้า"
    : material
      ? "บัญชีนี้ค้นได้เฉพาะ QR วัสดุ (ไม่มีสิทธิ์ดูการผลิต)"
      : product
        ? "บัญชีนี้ค้นได้เฉพาะ QR งานผลิตและสินค้า (ไม่มีสิทธิ์ดูวัสดุ)"
        : "บัญชีนี้ยังไม่มีสิทธิ์ดูข้อมูลวัสดุหรือการผลิต กรุณาติดต่อผู้ดูแลระบบ";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <PageTitle>สแกน QR ติดตามสถานะ</PageTitle>
        <p className="mt-1 text-sm text-fg-muted">ยิง QR บนกล่องวัสดุหรือสินค้า เพื่อดูว่าอยู่ที่ไหนและเหลือเท่าไร</p>
      </div>
      <ScanStatusClient scopeNote={scopeNote} />
    </div>
  );
}
