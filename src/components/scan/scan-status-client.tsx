"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Boxes, CircleAlert, Factory, History, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScanInput, type ScanResult } from "@/components/ui/scan-input";
import { scanLookupAction } from "@/app/(dashboard)/scan/actions";
import type { ScanStatus, ScanTone } from "@/lib/scan-status";
import { cn } from "@/lib/utils";

const TONE: Record<ScanTone, string> = {
  success: "border-success/30 bg-success-soft text-success-fg",
  warning: "border-warning/40 bg-warning-soft text-warning-fg",
  danger: "border-danger/30 bg-danger-soft text-danger-fg",
  info: "border-info/30 bg-info-soft text-info-fg",
  neutral: "border-border bg-surface-2 text-fg-secondary",
};

const RECENT_LIMIT = 6;

export function ScanStatusClient({ scopeNote }: { scopeNote: string }) {
  const [current, setCurrent] = React.useState<ScanStatus | null>(null);
  const [recent, setRecent] = React.useState<ScanStatus[]>([]);

  async function handleScan(code: string): Promise<ScanResult> {
    const lookup = await scanLookupAction(code);
    if (lookup.status !== "found") {
      setCurrent(null);
      return { ok: false, message: lookup.message };
    }
    const found = lookup.result;
    setCurrent(found);
    setRecent((list) => [found, ...list.filter((item) => item.code !== found.code)].slice(0, RECENT_LIMIT));
    return { ok: true, message: `พบ ${found.kindLabel}: ${found.title}` };
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="rounded-lg border border-primary/25 bg-primary-soft/40 p-4 sm:p-5">
          <ScanInput
            id="scan-trace"
            label="สแกน QR บนกล่องหรือป้าย"
            placeholder="ยิงเครื่องสแกน หรือพิมพ์รหัสแล้วกด Enter"
            submitLabel="ค้นหา"
            hint={scopeNote}
            onScan={handleScan}
          />
        </section>

        {current ? (
          <ScanResultCard result={current} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-muted">
              <Boxes className="size-6" aria-hidden="true" />
            </span>
            <p className="text-base font-medium text-fg">สแกน QR เพื่อดูสถานะ</p>
            <p className="max-w-md text-sm text-fg-muted">
              ใช้ได้กับ QR กล่องวัสดุ ล็อตรับเข้า กล่องงานระหว่างผลิต (TQ-) กล่องสินค้าสำเร็จรูป (QR-) และเลข Lot การผลิต
            </p>
          </div>
        )}
      </div>

      <aside aria-label="สแกนล่าสุด" className="rounded-lg border border-border bg-surface">
        <h2 className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-semibold text-fg">
          <History className="size-4 text-fg-muted" aria-hidden="true" />
          สแกนล่าสุด
        </h2>
        {recent.length === 0 ? (
          <p className="px-4 py-6 text-sm text-fg-muted">ยังไม่มีรายการในรอบนี้</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((item) => (
              <li key={item.code}>
                <button
                  type="button"
                  onClick={() => setCurrent(item)}
                  aria-current={current?.code === item.code ? "true" : undefined}
                  className={cn(
                    "flex w-full min-h-11 flex-col gap-1 px-4 py-2.5 text-left transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                    current?.code === item.code && "bg-primary-soft/50"
                  )}
                >
                  <span className="truncate font-mono text-[13px] font-semibold text-fg">{item.code}</span>
                  <span className="truncate text-xs text-fg-secondary">{item.title}</span>
                  <span className={cn("w-fit rounded-sm border px-1.5 text-xs", TONE[item.status.tone])}>{item.status.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

function ScanResultCard({ result }: { result: ScanStatus }) {
  const DomainIcon = result.domain === "material" ? Package : Factory;
  return (
    <article aria-label={`ผลการสแกน ${result.code}`} aria-live="polite" className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4", TONE[result.status.tone])}>
        <div className="min-w-0">
          <p className="text-sm font-medium">{result.kindLabel}</p>
          <p className="text-2xl font-semibold leading-tight">{result.status.label}</p>
        </div>
        <DomainIcon className="size-8 shrink-0 opacity-70" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="break-all font-mono text-[13px] font-semibold text-primary">{result.code}</p>
            <h2 className="mt-1 text-lg font-semibold text-fg">{result.title}</h2>
          </div>
          {result.headline && (
            <div className="text-right">
              <p className="text-xs text-fg-muted">{result.headline.label}</p>
              <p className="text-[2rem] font-bold leading-none tabular-nums text-fg">{result.headline.value}</p>
              <p className="mt-1 text-sm text-fg-secondary">{result.headline.unit}</p>
            </div>
          )}
        </div>

        {result.notice && (
          <p className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning-soft px-3 py-2.5 text-sm font-medium text-warning-fg" role="alert">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {result.notice}
          </p>
        )}

        <dl className="grid overflow-hidden rounded-md border border-border sm:grid-cols-2">
          {result.facts.map((fact) => (
            <div key={fact.label} className="border-b border-border px-4 py-2.5 sm:odd:border-r [&:nth-last-child(-n+1)]:border-b-0 sm:[&:nth-last-child(-n+2):nth-child(odd)]:border-b-0">
              <dt className="text-xs text-fg-muted">{fact.label}</dt>
              <dd className="mt-0.5 break-words text-sm font-medium text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <Button asChild variant="secondary" className="self-start">
          <Link href={result.href}>
            ดูประวัติเต็ม <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
