"use client";

import { LayoutGrid, Rows3, Table2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ViewMode } from "@/hooks/use-view-mode";

const MODE_CONFIG: Record<ViewMode, { icon: LucideIcon; label: string }> = {
  table: { icon: Table2, label: "มุมมองตาราง" },
  card: { icon: LayoutGrid, label: "มุมมองการ์ด" },
  list: { icon: Rows3, label: "มุมมองรายการ" },
};

export function ViewToggle({
  value,
  onChange,
  modes = ["table", "card"],
  className,
}: {
  value: ViewMode;
  onChange: (view: ViewMode) => void;
  modes?: readonly ViewMode[];
  className?: string;
}) {
  return (
    <div
      data-slot="view-toggle"
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface p-1", className)}
    >
      {modes.map((mode) => {
        const { icon: Icon, label } = MODE_CONFIG[mode];
        return (
          <Button
            key={mode}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={value === mode}
            title={label}
            onClick={() => onChange(mode)}
            className={cn(
              "size-7 rounded-md text-muted-foreground hover:text-foreground pointer-coarse:size-11",
              value === mode && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
            )}
          >
            <Icon className="size-4" />
          </Button>
        );
      })}
    </div>
  );
}
