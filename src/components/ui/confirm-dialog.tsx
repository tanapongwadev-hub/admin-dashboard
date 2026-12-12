"use client";

import { AlertTriangle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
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
  variant?: keyof typeof iconStyles;
  /** When provided, parent controls closing after an async action completes. */
  pending?: boolean;
  onConfirm: () => void;
}) {
  const isAsyncControlled = pending !== undefined;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader className="flex-row items-start gap-3 space-y-0">
          <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${iconStyles[variant]}`}>
            {variant === "danger" ? (
              <AlertTriangle className="size-4.5" />
            ) : variant === "primary" ? (
              <CheckCircle2 className="size-4.5" />
            ) : (
              <RotateCcw className="size-4.5" />
            )}
          </span>
          <div>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription className="mt-1">{description}</AlertDialogDescription>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={!!pending} onClick={() => onOpenChange(false)}>
            ยกเลิก
          </AlertDialogCancel>
          <Button
            variant={variant === "danger" ? "destructive" : "default"}
            disabled={!!pending}
            onClick={() => {
              onConfirm();
              if (!isAsyncControlled) onOpenChange(false);
            }}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
