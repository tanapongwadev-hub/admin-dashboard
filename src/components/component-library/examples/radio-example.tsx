"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export function RadioExample() {
  const [source, setSource] = React.useState("external");

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-fg">แหล่งที่มา</legend>
      <RadioGroup value={source} onValueChange={setSource} className="flex flex-wrap gap-4">
        <Label className="flex items-center gap-2 font-normal">
          <RadioGroupItem value="external" /> ภายนอก
        </Label>
        <Label className="flex items-center gap-2 font-normal">
          <RadioGroupItem value="internal" /> ภายใน
        </Label>
      </RadioGroup>
    </fieldset>
  );
}
