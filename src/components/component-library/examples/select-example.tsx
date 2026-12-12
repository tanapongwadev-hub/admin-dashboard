"use client";

import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function SelectExample() {
  const [type, setType] = React.useState("");

  return (
    <FormField label="ประเภท" required className="w-full max-w-xs">
      {(field) => (
        <Select value={type} onValueChange={setType}>
          <SelectTrigger {...field}>
            <SelectValue placeholder="เลือกประเภท" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pipe">ท่อเหล็ก (PIPE)</SelectItem>
            <SelectItem value="sheet">แผ่นเหล็ก (SHEET)</SelectItem>
            <SelectItem value="coil">ม้วนเหล็ก (COIL)</SelectItem>
            <SelectItem value="pcs">ชิ้นส่วน (PCS)</SelectItem>
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
