"use client";

import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Generic removable filter chip — used by any list page's active-filter row.
export function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge
      variant="outline"
      className="gap-1.5 rounded-full border-border bg-surface py-1 pl-3 pr-1 text-xs font-medium text-fg-secondary"
    >
      {label}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onRemove}
        aria-label={`ลบตัวกรอง ${label}`}
        className="size-4 rounded-full p-0 text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-5"
      >
        <X className="size-3" />
      </Button>
    </Badge>
  );
}
