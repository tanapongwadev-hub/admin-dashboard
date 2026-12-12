"use client";

import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

export function InputUnitExample() {
  const [quantity, setQuantity] = React.useState("");

  return (
    <FormField
      label="จำนวน"
      required
      error={quantity && !(Number(quantity) > 0) ? "จำนวนต้องมากกว่า 0" : undefined}
      className="w-full max-w-xs"
    >
      <Input
        inputMode="decimal"
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        placeholder="0"
        suffix="ชิ้น"
      />
    </FormField>
  );
}
