import { Check, Circle, X } from "lucide-react";
import type { SalesJobOrderDetail } from "@/lib/api/sales";
import { formatThaiDateTime } from "@/lib/filters/sales-filters";
import { buildSalesProcessSteps, type SalesStepState } from "@/lib/sales-process";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<SalesStepState, string> = {
  done: "เสร็จแล้ว",
  current: "ขั้นตอนปัจจุบัน",
  waiting: "รอ",
  cancelled: "ยกเลิก",
};

/** Ordered vertical timeline of one sale, same shape as the production board. */
export function SalesProcessTimeline({ jobOrder }: { jobOrder: SalesJobOrderDetail }) {
  const steps = buildSalesProcessSteps(jobOrder);
  return (
    <section aria-labelledby="sales-process-steps" className="rounded-lg border border-border bg-surface p-4">
      <h2 id="sales-process-steps" className="text-lg font-semibold text-fg">
        ขั้นตอนการขาย
      </h2>
      <ol className="mt-4 flex flex-col">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
              {!last && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 -translate-x-1/2",
                    step.state === "done" ? "bg-success" : "bg-border",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                  step.state === "done" && "border-success bg-success text-white",
                  step.state === "current" && "border-primary bg-primary-soft text-primary",
                  step.state === "waiting" && "border-border bg-surface text-fg-muted",
                  step.state === "cancelled" && "border-danger/40 bg-danger-soft text-danger-fg",
                )}
              >
                {step.state === "done" ? (
                  <Check className="size-4" />
                ) : step.state === "cancelled" ? (
                  <X className="size-4" />
                ) : step.state === "current" ? (
                  index + 1
                ) : (
                  <Circle className="size-3" />
                )}
              </span>
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={cn("font-semibold", step.state === "waiting" ? "text-fg-secondary" : "text-fg")}>
                    {index + 1}. {step.label}
                  </p>
                  <span
                    className={cn(
                      "rounded-sm px-1.5 py-0.5 text-xs font-medium",
                      step.state === "done" && "bg-success-soft text-success-fg",
                      step.state === "current" && "bg-primary-soft text-primary",
                      step.state === "waiting" && "bg-surface-2 text-fg-muted",
                      step.state === "cancelled" && "bg-danger-soft text-danger-fg",
                    )}
                  >
                    {STATE_LABEL[step.state]}
                  </span>
                </div>
                <p className="mt-0.5 break-words text-sm text-fg-secondary">{step.detail}</p>
                {step.at && <p className="text-xs text-fg-muted">{formatThaiDateTime(step.at)}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {jobOrder.status === "CANCELLED" && jobOrder.cancelReason && (
        <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger-fg">
          ยกเลิกแล้ว: {jobOrder.cancelReason}
        </p>
      )}
    </section>
  );
}
