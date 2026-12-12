"use client";

import { ViewToggle } from "@/components/ui/view-toggle";
import { useViewMode } from "@/hooks/use-view-mode";

const labels = { table: "ตาราง", card: "การ์ด", list: "แถว" };

export function ViewToggleExample() {
  const [view, setView] = useViewMode("component-library-example", "table");

  return (
    <div className="flex flex-col items-start gap-3">
      <ViewToggle value={view} onChange={setView} modes={["table", "card", "list"]} />
      <p className="text-sm text-fg-muted">กำลังดูแบบ{labels[view]}</p>
    </div>
  );
}
