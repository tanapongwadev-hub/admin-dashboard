"use client";

import * as React from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { FormField } from "@/components/ui/form-field";

export function DateExample() {
  const [date, setDate] = React.useState("");

  return (
    <FormField label="วันที่รับ" hint={date ? `ค่าที่ได้: ${date}` : undefined} className="w-full max-w-xs">
      <DatePicker value={date} onChange={setDate} />
    </FormField>
  );
}
