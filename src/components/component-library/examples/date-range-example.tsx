"use client";

import * as React from "react";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { FormField } from "@/components/ui/form-field";

export function DateRangeExample() {
  const [range, setRange] = React.useState({ from: "", to: "" });

  return (
    <FormField
      label="ช่วงวันที่รับ"
      hint={range.from || range.to ? `ค่าที่ได้: ${range.from || "…"} ถึง ${range.to || "…"}` : undefined}
      className="w-full max-w-xs"
    >
      <DateRangePicker value={range} onChange={setRange} />
    </FormField>
  );
}
