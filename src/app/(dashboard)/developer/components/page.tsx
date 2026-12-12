import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { ComponentLibrary } from "@/components/component-library/component-library";
import { loadComponentDetails } from "@/lib/component-library/source";
import { getCurrentSession } from "@/lib/session";

export const metadata: Metadata = { title: "คลังคอมโพเนนต์" };

export default async function ComponentLibraryPage() {
  const session = await getCurrentSession();

  // Shows project source code, so SUPER_ADMIN only.
  if (!session?.user.isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-24 text-center">
        <ShieldAlert className="h-8 w-8 text-fg-muted" />
        <p className="text-lg font-semibold text-fg">ต้องใช้สิทธิ์ Super Admin</p>
        <p className="max-w-sm text-sm text-fg-muted">คลังคอมโพเนนต์แสดงโค้ดของระบบ จึงเปิดได้เฉพาะบัญชี Super Admin</p>
      </div>
    );
  }

  return <ComponentLibrary details={await loadComponentDetails()} />;
}
