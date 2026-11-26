"use client";

import { Check, CircleAlert, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SummarySection = {
  /** Wizard step index the "แก้ไข" link jumps to. */
  step: number;
  title: string;
  /** done = valid and passed, error = has a validation problem, created = already saved in the system. */
  state: "todo" | "done" | "error" | "created" | "skipped";
  /** Short lines shown under the title; empty = shows `empty`. */
  lines: string[];
  empty: string;
  /** Render lines as a numbered sequence (workflow). */
  ordered?: boolean;
};

const STATE_TEXT: Record<SummarySection["state"], string> = {
  todo: "ยังไม่ครบ",
  done: "พร้อม",
  error: "ต้องแก้",
  created: "สร้างแล้ว",
  skipped: "ข้าม",
};

const MAX_LINES = 6;

/**
 * Live summary beside the wizard form: what will be created, in order, with a
 * jump back to each step. Shown from xl up; below that the review step carries
 * the same information.
 */
export function SetupSummary({
  title,
  sections,
  current,
  activate,
  onGo,
  onRun,
  running,
}: {
  title: string;
  sections: SummarySection[];
  current: number;
  activate: boolean;
  onGo: (step: number) => void;
  /** Present on steps where creating right away makes sense. */
  onRun?: () => void;
  running: boolean;
}) {
  return (
    <aside
      aria-label="สรุปสิ่งที่จะสร้าง"
      className="sticky top-0 hidden max-h-[calc(100dvh-9rem)] flex-col overflow-hidden rounded-lg border border-border bg-surface xl:flex"
    >
      <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-fg">{title}</h2>
      <ol className="min-h-0 flex-1 divide-y divide-border overflow-y-auto scroll-cue-y [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sections.map((s) => {
          const shown = s.lines.slice(0, MAX_LINES);
          const more = s.lines.length - shown.length;
          return (
            <li key={s.title} className={cn("px-4 py-3", s.step === current && "bg-primary-soft/40")}>
              <div className="flex items-center gap-2">
                <StateMark state={s.state} />
                <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{s.title}</h3>
                <span
                  className={cn(
                    "shrink-0 text-xs",
                    s.state === "error" ? "font-medium text-danger-fg" : s.state === "created" || s.state === "done" ? "text-success-fg" : "text-fg-muted"
                  )}
                >
                  {STATE_TEXT[s.state]}
                </span>
                {s.step !== current && s.state !== "created" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="-my-1 h-7 shrink-0 px-2 text-xs"
                    aria-label={`แก้ไข${s.title}`}
                    onClick={() => onGo(s.step)}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    แก้ไข
                  </Button>
                )}
              </div>
              {shown.length === 0 ? (
                <p className="mt-1.5 pl-6 text-xs text-fg-muted">{s.empty}</p>
              ) : s.ordered ? (
                <ol className="mt-2 flex flex-col gap-1 pl-6">
                  {shown.map((line, i) => (
                    <li key={`${line}-${i}`} className="flex items-baseline gap-2 text-xs text-fg-secondary">
                      <span className="w-4 shrink-0 text-right font-mono tabular-nums text-fg-muted">{i + 1}</span>
                      <span className="min-w-0 truncate">{line}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <ul className="mt-2 flex flex-col gap-1 pl-6">
                  {shown.map((line, i) => (
                    <li key={`${line}-${i}`} className="truncate text-xs text-fg-secondary">
                      {line}
                    </li>
                  ))}
                </ul>
              )}
              {more > 0 && <p className="mt-1 pl-6 text-xs text-fg-muted">และอีก {more} รายการ</p>}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-col gap-2 border-t border-border bg-surface-2 px-4 py-3">
        <p className="text-xs text-fg-secondary">
          {activate ? "BOM และ Workflow จะเปิดใช้งานทันทีเมื่อสร้าง" : "BOM และ Workflow จะเก็บเป็นฉบับร่าง"}
        </p>
        {onRun && (
          <Button type="button" variant="secondary" size="sm" disabled={running} onClick={onRun}>
            {running ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
            สร้างตอนนี้โดยไม่ต้องไปขั้นถัดไป
          </Button>
        )}
      </div>
    </aside>
  );
}

function StateMark({ state }: { state: SummarySection["state"] }) {
  if (state === "done" || state === "created") {
    return (
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success text-white" aria-hidden="true">
        <Check className="size-3" />
      </span>
    );
  }
  if (state === "error") return <CircleAlert className="size-4 shrink-0 text-danger" aria-hidden="true" />;
  return <span className="size-4 shrink-0 rounded-full border-2 border-border-strong" aria-hidden="true" />;
}
