"use client";

import * as React from "react";
import { Ban, Eye, Pencil } from "lucide-react";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";

export function RowActionsExample() {
  const [last, setLast] = React.useState("");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2">
        <span className="text-sm">
          <span className="font-mono text-[13px] font-semibold">MAT-001</span> ท่อเหล็กตัวอย่าง
        </span>
        <RowActionsMenu
          itemLabel="MAT-001"
          actions={[
            { label: "ดูรายละเอียด", icon: Eye, onSelect: () => setLast("ดูรายละเอียด") },
            { label: "แก้ไข", icon: Pencil, onSelect: () => setLast("แก้ไข") },
            { label: "ปิดใช้งาน", icon: Ban, variant: "danger", onSelect: () => setLast("ปิดใช้งาน") },
          ]}
        />
      </div>
      <p role="status" className="text-sm text-fg-muted">
        {last ? `เลือก "${last}"` : "กดปุ่มจุดสามจุดเพื่อเปิดเมนู"}
      </p>
    </div>
  );
}
