"use client";

import * as React from "react";
import { Columns3, Pin, RotateCcw } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** What the user chose for one table; columns are named by their header text. */
export interface ColumnLayout {
  order: string[];
  hidden: string[];
  /** Locked against the left edge while the table scrolls sideways */
  pinned: string[];
}

export const DEFAULT_COLUMN_LAYOUT: ColumnLayout = { order: [], hidden: [], pinned: [] };

const STORAGE_EVENT = "table-columns";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

function parseLayout(raw: string | null): ColumnLayout {
  if (!raw) return DEFAULT_COLUMN_LAYOUT;
  try {
    const value = JSON.parse(raw) as Partial<ColumnLayout>;
    const list = (entry: unknown) => (Array.isArray(entry) ? entry.filter((item) => typeof item === "string") : []);
    return { order: list(value.order), hidden: list(value.hidden), pinned: list(value.pinned) };
  } catch {
    return DEFAULT_COLUMN_LAYOUT;
  }
}

/**
 * A table's column choices, remembered in this browser per page and set of
 * headers. Falls back to memory when storage is unavailable.
 */
export function useColumnLayout(signature: string) {
  const [memory, setMemory] = React.useState<string | null>(null);
  const key = () => `${STORAGE_EVENT}:${window.location.pathname}:${signature}`;
  const stored = React.useSyncExternalStore(
    subscribe,
    () => {
      try {
        return signature ? window.localStorage.getItem(key()) : null;
      } catch {
        return null;
      }
    },
    () => null,
  );
  const layout = React.useMemo(() => parseLayout(stored ?? memory), [stored, memory]);

  function setLayout(next: ColumnLayout) {
    const empty = !next.order.length && !next.hidden.length && !next.pinned.length;
    const raw = empty ? null : JSON.stringify(next);
    setMemory(raw);
    try {
      if (raw) window.localStorage.setItem(key(), raw);
      else window.localStorage.removeItem(key());
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Private mode or full storage: the choice lasts until the page closes.
    }
  }

  return [layout, setLayout] as const;
}

/** The "คอลัมน์" button: which columns show, and which stay put when scrolling. */
export function ColumnSettings({
  columns,
  layout,
  onChange,
}: {
  /** Header texts in the order now shown, hidden ones included */
  columns: string[];
  layout: ColumnLayout;
  onChange: (next: ColumnLayout) => void;
}) {
  const id = React.useId();
  const hidden = columns.filter((name) => layout.hidden.includes(name));
  const changed = layout.order.length > 0 || layout.hidden.length > 0 || layout.pinned.length > 0;
  const toggle = (list: string[], name: string) =>
    list.includes(name) ? list.filter((item) => item !== name) : [...list, name];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-fg-secondary hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
        >
          <Columns3 className="size-3.5" aria-hidden="true" />
          คอลัมน์
          {hidden.length > 0 && <span className="text-fg-muted">(ซ่อน {hidden.length})</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="ตั้งค่าคอลัมน์"
        className="max-h-(--radix-popover-content-available-height) w-64 overflow-y-auto p-2"
      >
        <p className="px-2 pb-1 text-xs text-fg-muted">ติ๊กเพื่อแสดง กดหมุดเพื่อล็อกไว้ด้านซ้าย</p>
        <ul>
          {columns.map((name, index) => {
            const shown = !layout.hidden.includes(name);
            const pinned = layout.pinned.includes(name);
            return (
              <li key={name} className="flex items-center gap-2 rounded-md px-2 hover:bg-surface-2">
                <Checkbox
                  id={`${id}-${index}`}
                  checked={shown}
                  // The last visible column cannot be hidden.
                  disabled={shown && columns.length - hidden.length <= 1}
                  onCheckedChange={() => onChange({ ...layout, hidden: toggle(layout.hidden, name) })}
                />
                <label htmlFor={`${id}-${index}`} className="min-h-9 min-w-0 flex-1 truncate py-2 text-sm text-fg">
                  {name}
                </label>
                <button
                  type="button"
                  aria-pressed={pinned}
                  aria-label={`ล็อกคอลัมน์ ${name}`}
                  title={pinned ? "เลิกล็อก" : "ล็อกไว้ด้านซ้าย"}
                  disabled={!shown}
                  onClick={() => onChange({ ...layout, pinned: toggle(layout.pinned, name) })}
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30 pointer-coarse:size-11",
                    pinned && "bg-primary-soft text-primary hover:text-primary",
                  )}
                >
                  <Pin className={cn("size-3.5", pinned && "fill-current")} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          disabled={!changed}
          onClick={() => onChange(DEFAULT_COLUMN_LAYOUT)}
          className="mt-1 flex min-h-9 w-full items-center justify-center gap-1.5 border-t border-border pt-1 text-xs font-medium text-fg-secondary hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          คืนค่าเริ่มต้น
        </button>
      </PopoverContent>
    </Popover>
  );
}
