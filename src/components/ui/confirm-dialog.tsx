"use client";

import { AlertTriangle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const iconStyles = {
  danger: "bg-danger-soft text-danger-fg",
  default: "bg-primary-soft text-primary",
  primary: "bg-primary-soft text-primary",
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "ลบ",
  variant = "danger",
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  // "danger" for destructive actions (red icon/button, the original
  // behavior every existing call site relies on); "default" for
  // non-destructive confirmations (e.g. re-enabling a disabled record);
  // "primary" for high-stakes business confirmations (e.g. stock confirm).
  variant?: keyof typeof iconStyles;
  /** When provided, parent controls closing after an async action completes. */
  pending?: boolean;
  onConfirm: () => void;
}) {
  const isAsyncControlled = pending !== undefined;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader className="flex-row items-start gap-3 space-y-0">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconStyles[variant]}`}>
            {variant === "danger" ? (
              <AlertTriangle className="h-4.5 w-4.5" />
            ) : variant === "primary" ? (
              <CheckCircle2 className="h-4.5 w-4.5" />
            ) : (
              <RotateCcw className="h-4.5 w-4.5" />
            )}
          </span>
          <div>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="mt-1">{description}</DialogDescription>
          </div>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={!!pending} onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            disabled={!!pending}
            onClick={() => {
              onConfirm();
              if (!isAsyncControlled) onOpenChange(false);
            }}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
