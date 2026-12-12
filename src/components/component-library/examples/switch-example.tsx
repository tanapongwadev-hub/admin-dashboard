"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function SwitchExample() {
  const [active, setActive] = React.useState(true);

  return (
    <Label className="flex items-center gap-2 font-normal">
      <Switch checked={active} onCheckedChange={setActive} />
      ใช้งานอยู่
    </Label>
  );
}
