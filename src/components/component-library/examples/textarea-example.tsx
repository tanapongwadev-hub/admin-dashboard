"use client";

import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";

export function TextareaExample() {
  const [note, setNote] = React.useState("");

  return (
    <FormField label="หมายเหตุ" hint={`${note.length} / 200`} className="w-full max-w-md">
      <Textarea maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} />
    </FormField>
  );
}
