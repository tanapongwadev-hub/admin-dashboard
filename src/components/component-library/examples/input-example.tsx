"use client";

import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

export function InputExample() {
  const [code, setCode] = React.useState("");

  return (
    <FormField
      label="รหัสวัสดุ"
      required
      hint="MAT ตามด้วยตัวเลข 3 หลัก"
      error={code && !/^MAT-\d{3}$/i.test(code) ? "รูปแบบต้องเป็น MAT-000" : undefined}
      className="w-full max-w-sm"
    >
      <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder="MAT-000" />
    </FormField>
  );
}
