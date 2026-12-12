"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Columns3, EyeOff, GripVertical, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchInput } from "@/components/ui/search-input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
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

const iconButton =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent pointer-coarse:size-11";

interface ColumnSettingsProps {
  /** Header texts in the order now shown, hidden ones included */
  columns: string[];
  layout: ColumnLayout;
  onChange: (next: ColumnLayout) => void;
}

/** The "คอลัมน์" button: which columns show, their order, and which stay put. */
export function ColumnSettings(props: ColumnSettingsProps) {
  const [open, setOpen] = React.useState(false);
  const small = useMediaQuery("(max-width: 639px)");
  const shown = props.columns.filter((name) => !props.layout.hidden.includes(name)).length;

  const trigger = (
    <button
      type="button"
      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-fg-secondary hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-primary data-[state=open]:bg-primary-soft pointer-coarse:min-h-11"
    >
      <Columns3 className="size-3.5" aria-hidden="true" />
      คอลัมน์
      <span className="rounded-full bg-surface-2 px-2 tabular-nums">
        {shown}/{props.columns.length}
      </span>
    </button>
  );

  // A narrow screen has no room beside the button, so the menu rises from the bottom.
  if (small) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          side="bottom"
          title="ปรับคอลัมน์"
          aria-describedby={undefined}
          // Focusing the search box would raise the on-screen keyboard over the list.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <ColumnPanel {...props} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="ปรับคอลัมน์"
        className="flex max-h-(--radix-popover-content-available-height) w-84 flex-col overflow-hidden p-0"
      >
        <ColumnPanel {...props} onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function ColumnPanel({ columns, layout, onChange, onClose }: ColumnSettingsProps & { onClose?: () => void }) {
  const id = React.useId();
  const [query, setQuery] = React.useState("");
  const [dragged, setDragged] = React.useState<string | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const isHidden = (name: string) => layout.hidden.includes(name);
  const isPinned = (name: string) => layout.pinned.includes(name);
  const shown = columns.filter((name) => !isHidden(name));
  const pinned = shown.filter(isPinned);
  const free = shown.filter((name) => !isPinned(name));
  const hidden = columns.filter(isHidden);
  const match = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  const changed = layout.order.length > 0 || layout.hidden.length > 0 || layout.pinned.length > 0;

  // A row moves or changes group, which drops focus; put it back once redrawn.
  const pendingFocus = React.useRef<{ name: string; action: string } | null>(null);
  function focusLater(name: string, action: string) {
    pendingFocus.current = { name, action };
  }
  React.useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const rows = panelRef.current?.querySelectorAll<HTMLElement>("[data-column]") ?? [];
    const row = Array.from(rows).find((node) => node.dataset.column === pending.name);
    if (!row) return;
    const usable = row.matches("button")
      ? row
      : (row.querySelector<HTMLElement>(`[data-action="${pending.action}"]:not(:disabled)`) ??
        row.querySelector<HTMLElement>("button:not(:disabled)"));
    usable?.focus();
  });

  // Columns only trade places within their own group.
  function move(name: string, target: string | undefined, action?: string) {
    if (!target || name === target || isPinned(name) !== isPinned(target)) return;
    const order = columns.filter((item) => item !== name);
    order.splice(order.indexOf(target) + (columns.indexOf(name) < columns.indexOf(target) ? 1 : 0), 0, name);
    onChange({ ...layout, order });
    if (action) focusLater(name, action);
  }

  function togglePin(name: string) {
    const next = isPinned(name) ? layout.pinned.filter((item) => item !== name) : [...layout.pinned, name];
    onChange({ ...layout, pinned: next });
    focusLater(name, "pin");
  }

  function setHidden(name: string, value: boolean) {
    const next = value ? [...layout.hidden, name] : layout.hidden.filter((item) => item !== name);
    onChange({ ...layout, hidden: next });
    focusLater(name, "hide");
  }

  const row = (name: string, group: string[]) => {
    const at = group.indexOf(name);
    const locked = isPinned(name);
    return (
      <li
        key={name}
        data-column={name}
        draggable
        onDragStart={(event) => {
          setDragged(name);
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", name);
        }}
        onDragEnd={() => setDragged(null)}
        onDragOver={(event) => {
          if (dragged) event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          if (dragged) move(dragged, name);
        }}
        className={cn(
          "flex min-h-10 items-center gap-1 rounded-md px-1.5",
          locked ? "bg-surface" : "hover:bg-surface-2",
          dragged === name && "opacity-50",
        )}
      >
        <GripVertical className="size-3.5 shrink-0 cursor-grab text-fg-muted" aria-hidden="true" />
        <span className={cn("min-w-0 flex-1 truncate text-sm text-fg", locked && "font-medium")} title={name}>
          {name}
        </span>
        <button
          type="button"
          data-action="up"
          aria-label={`เลื่อน ${name} ขึ้น`}
          disabled={at <= 0}
          onClick={() => move(name, group[at - 1], "up")}
          className={iconButton}
        >
          <ArrowUp className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-action="down"
          aria-label={`เลื่อน ${name} ลง`}
          disabled={at === group.length - 1}
          onClick={() => move(name, group[at + 1], "down")}
          className={iconButton}
        >
          <ArrowDown className="size-3.5" aria-hidden="true" />
        </button>
        <Button
          type="button"
          size="sm"
          variant={locked ? "primary" : "outline"}
          data-action="pin"
          aria-label={`${locked ? "ปลดล็อก" : "ล็อก"}คอลัมน์ ${name}`}
          onClick={() => togglePin(name)}
          className="h-7 shrink-0 px-2 text-xs"
        >
          {locked ? "ปลดล็อก" : "ล็อก"}
        </Button>
        <button
          type="button"
          data-action="hide"
          aria-label={`ซ่อน ${name}`}
          title="ซ่อน"
          // The last visible column cannot be hidden.
          disabled={shown.length <= 1}
          onClick={() => setHidden(name, true)}
          className={iconButton}
        >
          <EyeOff className="size-3.5" aria-hidden="true" />
        </button>
      </li>
    );
  };

  const pinnedShown = pinned.filter(match);
  const freeShown = free.filter(match);
  const hiddenShown = hidden.filter(match);
  const heading = "px-1.5 pb-1 text-xs font-semibold text-fg-muted";

  return (
    <div ref={panelRef} className="flex min-h-0 flex-col">
      <div className={cn("flex items-center justify-between gap-2 py-2 pl-3.5 pr-2", !onClose && "min-h-16 shrink-0")}>
        <p className="text-base font-semibold text-fg">ปรับคอลัมน์</p>
        {/* The bottom sheet brings its own close button */}
        {onClose && (
          <button type="button" aria-label="ปิด" onClick={onClose} className={iconButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="px-3.5 pb-2">
        <SearchInput
          id={`${id}-search`}
          value={query}
          onChange={setQuery}
          placeholder="ค้นหาคอลัมน์"
          srLabel="ค้นหาคอลัมน์"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        <div className="mb-2 rounded-lg bg-primary-soft p-1.5">
          <p className="flex justify-between gap-2 px-1.5 pb-1 text-xs font-semibold text-primary">
            ล็อกไว้ด้านซ้าย
            <span className="font-normal">ไม่เลื่อนตามตาราง</span>
          </p>
          {pinnedShown.length > 0 ? (
            <ul className="space-y-1">{pinnedShown.map((name) => row(name, pinned))}</ul>
          ) : (
            !pinned.length && (
              <p className="px-1.5 py-1 text-xs text-fg-secondary">ยังไม่ได้ล็อกคอลัมน์ กด “ล็อก” ที่รายการด้านล่าง</p>
            )
          )}
        </div>

        {freeShown.length > 0 && (
          <>
            <p className={heading}>เลื่อนได้</p>
            <ul>{freeShown.map((name) => row(name, free))}</ul>
          </>
        )}

        {hiddenShown.length > 0 && (
          <div className="mt-2 border-t border-border pt-2">
            <p className={heading}>ซ่อนอยู่ · กดเพื่อนำกลับ</p>
            <div className="flex flex-wrap gap-1.5 px-1.5">
              {hiddenShown.map((name) => (
                <button
                  key={name}
                  type="button"
                  data-column={name}
                  onClick={() => setHidden(name, false)}
                  className="inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1 rounded-full border border-dashed border-border-strong bg-surface-2 px-3 text-sm text-fg-secondary hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
                >
                  <Plus className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!columns.some(match) && <p className="py-4 text-center text-sm text-fg-muted">ไม่พบคอลัมน์</p>}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-2 px-3.5 py-2">
        <Button
          type="button"
          variant="link"
          size="sm"
          disabled={!layout.hidden.length}
          onClick={() => onChange({ ...layout, hidden: [] })}
          className="px-0"
        >
          แสดงทั้งหมด
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!changed}
          onClick={() => {
            setQuery("");
            onChange(DEFAULT_COLUMN_LAYOUT);
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          คืนค่าเริ่มต้น
        </Button>
      </div>
    </div>
  );
}
