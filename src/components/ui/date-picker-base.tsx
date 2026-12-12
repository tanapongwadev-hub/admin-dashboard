"use client";

// Trigger, popover and footer shared by the three date pickers.
import * as React from "react";
import { CalendarDays } from "lucide-react";
import { fieldStyles, singleLineFieldStyles } from "@/components/ui/field-styles";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type TriggerProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "onChange" | "children">;

export const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps & { text: string; placeholder: string }>(
  // The popover trigger supplies aria-expanded and aria-controls; they are
  // named here because the combobox role requires them.
  ({ text, placeholder, className, "aria-expanded": expanded = false, "aria-controls": controls, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="combobox"
      aria-expanded={expanded}
      aria-controls={controls}
      className={cn(
        fieldStyles,
        singleLineFieldStyles,
        "flex items-center justify-between gap-2 px-3 text-left data-[state=open]:border-primary",
        className,
      )}
      {...props}
    >
      <span className={cn("truncate", !text && "text-muted-foreground")}>{text || placeholder}</span>
      <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  ),
);
Trigger.displayName = "DatePickerTrigger";

export function Picker({
  trigger,
  open,
  onOpenChange,
  label,
  className,
  children,
}: {
  trigger: React.ReactElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={label}
        // Open on the calendar day. Inside a dialog, the calendar's own focus is
        // taken back before the popover traps it, so set it here as well.
        onOpenAutoFocus={(event) => {
          const day = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-date][tabindex="0"]');
          if (!day) return;
          event.preventDefault();
          day.focus({ preventScroll: true });
        }}
        className={cn(
          "max-h-(--radix-popover-content-available-height) w-auto max-w-[calc(100vw-1rem)] overflow-y-auto p-3",
          className,
        )}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

export const footerStyles = "mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2";
