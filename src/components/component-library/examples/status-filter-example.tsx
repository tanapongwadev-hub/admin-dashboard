"use client";

import * as React from "react";
import { DataTableStatusFilter } from "@/components/ui/data-table";

const options = [
  { value: "draft", label: "ร่าง", count: 4 },
  { value: "confirmed", label: "ยืนยันแล้ว", count: 12 },
  { value: "cancelled", label: "ยกเลิก", count: 2 },
];

export function StatusFilterExample() {
  const [status, setStatus] = React.useState("");

  return (
    <div className="flex flex-col items-start gap-3">
      <DataTableStatusFilter value={status} options={options} allCount={18} onChange={setStatus} />
      <p className="text-sm text-fg-muted">ค่าที่เลือก: {status || "ทั้งหมด"}</p>
    </div>
  );
}
