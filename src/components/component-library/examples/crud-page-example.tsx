"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

// The real page reads and writes live data, so it is linked instead of imitated.
export function CrudPageExample() {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="max-w-prose text-sm text-fg-secondary">
        หน้านี้อ่านและเขียนข้อมูลจริง จึงไม่จำลองไว้ที่นี่ เปิดหน้าจริงเพื่อดูการทำงาน
      </p>
      <Button asChild variant="outline">
        <Link href="/master-data/reject-reasons">เปิดหน้าเหตุผลการปฏิเสธ</Link>
      </Button>
    </div>
  );
}
