"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function ConfirmDialogExample() {
  const [open, setOpen] = React.useState(false);
  const [result, setResult] = React.useState("");

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setResult("");
          setOpen(true);
        }}
      >
        ปิดใช้งานวัสดุ
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="ปิดใช้งานวัสดุนี้หรือไม่?"
        description="MAT-001 จะไม่อยู่ในรายการที่ใช้งาน เปิดใช้งานกลับได้ทุกเมื่อ"
        confirmLabel="ปิดใช้งาน"
        onConfirm={() => {
          setOpen(false);
          setResult("ปิดใช้งาน MAT-001 แล้ว (ตัวอย่าง)");
        }}
      />
      <p role="status" className="text-sm text-success-fg">
        {result}
      </p>
    </div>
  );
}
