"use client";

import * as React from "react";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { FormField } from "@/components/ui/form-field";

export function DateTimeExample() {
  const [dateTime, setDateTime] = React.useState("");

  return (
    <FormField label="วันเวลาที่รับ" hint={dateTime ? `ค่าที่ได้: ${dateTime}` : undefined} className="w-full max-w-xs">
      <DateTimePicker value={dateTime} onChange={setDateTime} />
    </FormField>
  );
}
