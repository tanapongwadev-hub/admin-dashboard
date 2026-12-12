"use client";

import { Badge } from "@/components/ui/badge";

export function BadgeExample() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="neutral">ร่าง</Badge>
      <Badge variant="info">กำลังดำเนินการ</Badge>
      <Badge variant="success">ยืนยันแล้ว</Badge>
      <Badge variant="warning">สต็อกต่ำ</Badge>
      <Badge variant="danger">ยกเลิก</Badge>
    </div>
  );
}
