"use client";

import * as React from "react";
import { CheckCircle2, Loader2, QrCode, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type ScanResult = { ok: boolean; message: string };

/**
 * Shared QR scan field for keyboard-wedge scanners and typed codes.
 *
 * - The field is never disabled while a scan is being checked: disabling drops
 *   focus, so the next scan would type into nothing. Codes scanned meanwhile
 *   are queued and processed one at a time, in order.
 * - The field is cleared on every submit, so a wrong code never gets the next
 *   scan appended to it.
 * - Focus returns to the field after every result.
 * - The latest result is shown under the field in a live region, next to where
 *   the user is looking, instead of only in a toast at the screen corner.
 */
export function ScanInput({
  id,
  label,
  placeholder = "สแกนหรือพิมพ์รหัส QR แล้วกด Enter",
  submitLabel = "ยืนยัน",
  hint,
  disabled = false,
  autoFocus = true,
  onScan,
  className,
}: {
  id: string;
  label: React.ReactNode;
  placeholder?: string;
  submitLabel?: string;
  hint?: React.ReactNode;
  /** Blocks new scans (e.g. while a bulk action runs). Focus is kept. */
  disabled?: boolean;
  autoFocus?: boolean;
  onScan: (code: string) => Promise<ScanResult>;
  className?: string;
}) {
  const [value, setValue] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [last, setLast] = React.useState<(ScanResult & { code: string }) | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const queueRef = React.useRef<string[]>([]);
  const runningRef = React.useRef(false);
  const onScanRef = React.useRef(onScan);
  React.useEffect(() => {
    onScanRef.current = onScan;
  });

  function focusField() {
    // After React re-renders, so the field is ready for the next scan.
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  async function drain() {
    if (runningRef.current) return;
    runningRef.current = true;
    setBusy(true);
    while (queueRef.current.length > 0) {
      const code = queueRef.current.shift()!;
      let result: ScanResult;
      try {
        result = await onScanRef.current(code);
      } catch {
        result = { ok: false, message: "ตรวจรหัสไม่สำเร็จ ลองสแกนอีกครั้ง" };
      }
      setLast({ ...result, code });
    }
    runningRef.current = false;
    setBusy(false);
    focusField();
  }

  function submit() {
    const code = value.trim();
    setValue("");
    if (!code || disabled) {
      focusField();
      return;
    }
    queueRef.current.push(code);
    void drain();
  }

  const statusId = `${id}-status`;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-fg">
        <QrCode className="size-4 text-primary" aria-hidden />
        {label}
      </Label>
      {/* No <form>: this field also sits inside dialog forms, and forms cannot nest. */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          ref={inputRef}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          aria-describedby={[statusId, hintId].filter(Boolean).join(" ")}
          className="h-10 min-w-0 flex-1 font-mono"
        />
        <Button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          className="shrink-0"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <CheckCircle2 className="size-4" aria-hidden />
          )}
          {submitLabel}
        </Button>
      </div>
      <p id={statusId} role="status" aria-live="polite" className="min-h-5 text-sm">
        {busy ? (
          <span className="text-fg-secondary">กำลังตรวจรหัส…</span>
        ) : last ? (
          <span
            className={cn(
              "inline-flex items-start gap-1.5",
              last.ok ? "text-success-fg" : "text-danger-fg",
            )}
          >
            {last.ok ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            <span>
              {last.message}
              {!last.ok && (
                <span className="ml-1 font-mono text-xs text-fg-secondary">({last.code})</span>
              )}
            </span>
          </span>
        ) : null}
      </p>
      {hint && (
        <p id={hintId} className="text-xs text-fg-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
