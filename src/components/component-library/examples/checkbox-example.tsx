"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function CheckboxExample() {
  const [print, setPrint] = React.useState(true);

  return (
    <Label className="flex items-center gap-2 font-normal">
      <Checkbox checked={print} onCheckedChange={(next) => setPrint(next === true)} />
      พิมพ์ QR หลังบันทึก
    </Label>
  );
}
