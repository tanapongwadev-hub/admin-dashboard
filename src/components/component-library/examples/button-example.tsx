"use client";

import { Button } from "@/components/ui/button";

export function ButtonExample() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button">บันทึก</Button>
      <Button type="button" variant="secondary">
        บันทึกร่าง
      </Button>
      <Button type="button" variant="outline">
        ยกเลิก
      </Button>
      <Button type="button" variant="ghost">
        ดูรายละเอียด
      </Button>
      <Button type="button" variant="danger">
        ลบถาวร
      </Button>
    </div>
  );
}
