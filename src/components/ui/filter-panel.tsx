"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Where a toolbar wants its filter panel: an element below the toolbar row
 * (null until mounted). `undefined` means no toolbar, so the panel follows
 * its button.
 */
export const FilterPanelSlot = React.createContext<HTMLElement | null | undefined>(undefined);

/**
 * "ตัวกรองขั้นสูง": a button and a panel that opens downward and pushes the
 * page content down. The caller keeps the staged values; `onApply` commits them.
 */
export function FilterPanel({
  title,
  activeCount,
  draftCount,
  changedCount,
  onOpen,
  onClear,
  onApply,
  children,
}: {
  title: string;
  /** Filters in effect now, shown on the button */
  activeCount: number;
  /** Filters set in the panel */
  draftCount: number;
  /** Panel values that differ from the ones in effect */
  changedCount: number;
  onOpen: () => void;
  onClear: () => void;
  onApply: () => void;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const slot = React.useContext(FilterPanelSlot);
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  const panel = open && (
    <form
      id={id}
      aria-label={title}
      className="w-full rounded-xl border border-border-strong bg-surface shadow-md animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
        close();
      }}
      // Menus and calendars inside the panel handle their own Escape first.
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) close();
      }}
    >
      <div className="px-4 py-4">{children}</div>
      <div className="flex flex-wrap items-center gap-2 rounded-b-xl border-t border-border bg-muted px-4 py-3">
        <span role="status" className={cn("mr-auto text-sm", changedCount ? "text-warning-fg" : "text-fg-muted")}>
          {changedCount ? `แก้ไข ${changedCount} รายการ ยังไม่ได้ใช้` : "ตรงกับข้อมูลที่แสดงอยู่"}
        </span>
        <Button type="button" variant="link" size="sm" disabled={draftCount === 0} onClick={onClear}>
          ล้างทั้งหมด
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={close}>
          ยกเลิก
        </Button>
        <Button type="submit" size="sm">
          {draftCount > 0 ? `ใช้ตัวกรอง (${draftCount})` : "ใช้ตัวกรอง"}
        </Button>
      </div>
    </form>
  );

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        size="sm"
        className={cn("w-fit shrink-0", open && "border-primary bg-primary-soft")}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (!open) onOpen();
          setOpen(!open);
        }}
      >
        <Filter className="size-3.5" aria-hidden="true" /> ตัวกรองขั้นสูง
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-fg">
            {activeCount}
          </span>
        )}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </Button>
      {slot === undefined ? panel : slot && createPortal(panel, slot)}
    </>
  );
}

/** A titled set of fields; collapses on narrow screens. */
export function FilterPanelGroup({
  title,
  count,
  defaultOpen,
  children,
}: {
  title: string;
  count: number;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const [open, setOpen] = React.useState(defaultOpen);
  const badge = count > 0 && (
    <span className="rounded-full bg-primary-soft px-2 text-xs font-medium text-primary">{count}</span>
  );
  return (
    <section className="mb-4 break-inside-avoid" aria-label={title}>
      <h3 className="border-b border-border text-sm font-semibold text-fg">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
        >
          <span className="flex-1">{title}</span>
          {badge}
          <ChevronDown className={cn("size-4 text-fg-muted", open && "rotate-180")} aria-hidden="true" />
        </button>
        <span className="hidden items-center gap-2 pb-1.5 sm:flex">
          {title}
          {badge}
        </span>
      </h3>
      <div id={id} className={cn("space-y-3 pt-3", !open && "max-sm:hidden")}>
        {children}
      </div>
    </section>
  );
}
