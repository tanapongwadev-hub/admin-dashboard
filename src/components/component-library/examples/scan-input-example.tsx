"use client";

import { ScanInput, type ScanResult } from "@/components/ui/scan-input";

async function pickBox(code: string): Promise<ScanResult> {
  return /^BOX-\d+$/i.test(code)
    ? { ok: true, message: `รับกล่อง ${code.toUpperCase()} แล้ว` }
    : { ok: false, message: `ไม่พบรหัส ${code} ลองสแกนใหม่` };
}

export function ScanInputExample() {
  return (
    <ScanInput
      id="library-scan-example"
      label="สแกนกล่อง"
      placeholder="พิมพ์ BOX-001 แล้วกด Enter"
      autoFocus={false}
      onScan={pickBox}
      className="w-full max-w-md"
    />
  );
}
