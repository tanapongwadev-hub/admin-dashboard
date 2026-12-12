"use client";

import * as React from "react";
import { DataTableFilterDrawer, type DataTableFilterField } from "@/components/ui/data-table";

const fields: DataTableFilterField[] = [
  { key: "from", label: "ตั้งแต่วันที่", type: "date", maxKey: "to" },
  { key: "to", label: "ถึงวันที่", type: "date", minKey: "from" },
  { key: "supplier", label: "ผู้จำหน่าย", type: "text", placeholder: "ชื่อผู้จำหน่าย" },
];

export function FilterDrawerExample() {
  const [values, setValues] = React.useState<Record<string, string>>({});
  const applied = fields.filter((field) => values[field.key]);

  return (
    <div className="flex flex-col items-start gap-3">
      <DataTableFilterDrawer
        title="ตัวกรองขั้นสูง"
        fields={fields}
        values={values}
        onApply={(next) =>
          setValues(Object.fromEntries(Object.entries(next).flatMap(([key, value]) => (value ? [[key, value]] : []))))
        }
      />
      <p className="text-sm text-fg-muted">
        {applied.length
          ? applied.map((field) => `${field.label}: ${values[field.key]}`).join(" · ")
          : "ยังไม่ได้ใช้ตัวกรอง"}
      </p>
    </div>
  );
}
