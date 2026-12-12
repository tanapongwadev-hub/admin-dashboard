"use client";

import * as React from "react";
import { GripVertical, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  containerClassName?: string;
  /**
   * Lets the user drag columns (or move them with the arrow keys). Headers
   * without visible text (checkbox, sr-only actions) stay where they are.
   * Every row needs one cell per header; rows with colSpan are left as is.
   */
  reorderable?: boolean;
}

interface ColumnOrder {
  order: number[] | null;
  dragged: React.RefObject<number | null>;
  move: (from: number, to: number, count: number) => void;
}

interface HeadSlot {
  index: number;
  count: number;
  label: string;
  previous: number | null;
  next: number | null;
}

const ColumnOrderContext = React.createContext<ColumnOrder | null>(null);
const HeadSlotContext = React.createContext<HeadSlot | null>(null);
const InHeaderContext = React.createContext(false);

type NodeProps = {
  children?: React.ReactNode;
  className?: string;
  label?: React.ReactNode;
  colSpan?: number;
  rowSpan?: number;
};

// The visible text of a header; empty means the column cannot be moved.
function headerText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(headerText).join("");
  if (!React.isValidElement<NodeProps>(node)) return "";
  if (/\bsr-only\b/.test(node.props.className ?? "")) return "";
  return headerText(node.props.label ?? node.props.children);
}

// A row's cells as one flat list with stable keys.
function rowCells(children: React.ReactNode, prefix = ""): React.ReactElement<NodeProps>[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement<NodeProps>(child)) return [];
    if (child.type === React.Fragment) return rowCells(child.props.children, `${prefix}${child.key}`);
    return [prefix ? React.cloneElement(child, { key: `${prefix}${child.key}` }) : child];
  });
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, containerClassName, reorderable = false, ...props }, ref) => {
    const [order, setOrder] = React.useState<number[] | null>(null);
    const dragged = React.useRef<number | null>(null);

    const move = React.useCallback((from: number, to: number, count: number) => {
      if (from === to) return;
      setOrder((current) => {
        const base =
          current && current.length === count ? current : Array.from({ length: count }, (_, i) => i);
        const target = base.indexOf(to);
        const next = base.filter((i) => i !== from);
        next.splice(target, 0, from);
        return next.every((value, i) => value === i) ? null : next;
      });
    }, []);

    const columnOrder = React.useMemo(
      () => (reorderable ? { order, dragged, move } : null),
      [reorderable, order, move],
    );

    return (
      <ColumnOrderContext.Provider value={columnOrder}>
        {reorderable && order && (
          <div className="flex justify-end px-3 py-1">
            <button
              type="button"
              onClick={() => setOrder(null)}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-fg-secondary hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              รีเซ็ตคอลัมน์
            </button>
          </div>
        )}
        <div
          data-slot="table-container"
          role="region"
          aria-label="ตารางข้อมูล เลื่อนแนวนอนเพื่อดูคอลัมน์เพิ่มเติม"
          tabIndex={0}
          className={cn(
            "scroll-cue-x min-w-0 w-full max-w-full overflow-x-auto [contain:inline-size] transition-opacity duration-150 group-data-pending/main:opacity-60 group-data-pending/main:delay-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            containerClassName,
          )}
        >
          <table
            ref={ref}
            data-slot="table"
            className={cn("w-full caption-bottom text-sm", className)}
            {...props}
          />
        </div>
      </ColumnOrderContext.Provider>
    );
  },
);
Table.displayName = "Table";

const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <InHeaderContext.Provider value={true}>
      <thead
        ref={ref}
        data-slot="table-header"
        className={cn(
          "border-b border-border bg-surface [&_tr]:border-b-0 [&_tr]:hover:bg-transparent",
          className,
        )}
        {...props}
      />
    </InHeaderContext.Provider>
  ),
);
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody
      ref={ref}
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  ),
);
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tfoot
      ref={ref}
      data-slot="table-footer"
      className={cn("border-t border-border bg-surface-2/60 font-medium", className)}
      {...props}
    />
  ),
);
TableFooter.displayName = "TableFooter";

const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, children, ...props }, ref) => {
    const columns = React.useContext(ColumnOrderContext);
    const inHeader = React.useContext(InHeaderContext);
    let content = children;

    if (columns) {
      let cells: React.ReactElement<NodeProps>[] = rowCells(children);
      const spans = cells.some((cell) => (cell.props.colSpan ?? 1) > 1 || (cell.props.rowSpan ?? 1) > 1);
      if (!spans) {
        if (inHeader) {
          const labels = cells.map((cell) => {
            const text = headerText(cell).trim();
            return /^(การจัดการ|การทำงาน|ตัวเลือก)$/.test(text) ? "" : text;
          });
          const movable = labels.flatMap((label, i) => (label ? [i] : []));
          const shown = columns.order?.length === cells.length ? columns.order : cells.map((_, i) => i);
          const visible = shown.filter((i) => movable.includes(i));
          cells = cells.map((cell, i) => {
            const at = visible.indexOf(i);
            const slot: HeadSlot | null =
              at < 0
                ? null
                : {
                    index: i,
                    count: cells.length,
                    label: labels[i],
                    previous: visible[at - 1] ?? null,
                    next: visible[at + 1] ?? null,
                  };
            return (
              <HeadSlotContext.Provider key={cell.key} value={slot}>
                {cell}
              </HeadSlotContext.Provider>
            );
          });
        }
        content = columns.order?.length === cells.length ? columns.order.map((i) => cells[i]) : cells;
      }
    }

    return (
      <tr
        ref={ref}
        data-slot="table-row"
        className={cn(
          "border-b border-border transition-colors hover:bg-surface-2/50 data-[state=selected]:bg-primary-soft/60",
          className,
        )}
        {...props}
      >
        {content}
      </tr>
    );
  },
);
TableRow.displayName = "TableRow";

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  /** Keeps the column against the right edge while the table scrolls sideways. */
  pinned?: boolean;
}

const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  ({ className, children, pinned = false, onDragOver, onDrop, ...props }, ref) => {
    const columns = React.useContext(ColumnOrderContext);
    const slot = React.useContext(HeadSlotContext);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!columns || !slot) return;
      const target =
        event.key === "ArrowLeft" ? slot.previous : event.key === "ArrowRight" ? slot.next : null;
      if (target === null) return;
      event.preventDefault();
      const button = event.currentTarget;
      columns.move(slot.index, target, slot.count);
      requestAnimationFrame(() => button.focus());
    };

    return (
      <th
        ref={ref}
        data-slot="table-head"
        onDragOver={(event) => {
          onDragOver?.(event);
          if (slot && columns && columns.dragged.current !== null) event.preventDefault();
        }}
        onDrop={(event) => {
          onDrop?.(event);
          if (!slot || !columns || columns.dragged.current === null) return;
          event.preventDefault();
          columns.move(columns.dragged.current, slot.index, slot.count);
        }}
        className={cn(
          "h-11 whitespace-nowrap px-3 first:pl-4 last:pr-4 text-left align-middle text-xs font-medium text-fg-secondary [&:has([role=checkbox])]:pr-0",
          pinned ? "sticky right-0 z-10 bg-surface" : "relative",
          className,
        )}
        {...props}
      >
        {slot && columns && (
          <button
            type="button"
            draggable
            onDragStart={(event) => {
              columns.dragged.current = slot.index;
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", slot.label);
            }}
            onDragEnd={() => {
              columns.dragged.current = null;
            }}
            onKeyDown={handleKeyDown}
            aria-label={`ย้ายคอลัมน์ ${slot.label} ลากหรือกดลูกศรซ้ายขวา`}
            className="absolute left-0 top-1/2 inline-flex h-6 w-3 -translate-y-1/2 cursor-grab items-center justify-center rounded-sm text-fg-muted/70 hover:bg-surface-2 hover:text-fg active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GripVertical className="size-3 shrink-0" aria-hidden="true" />
          </button>
        )}
        {children}
      </th>
    );
  },
);
TableHead.displayName = "TableHead";

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** Keeps the column against the right edge while the table scrolls sideways. */
  pinned?: boolean;
}

const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ className, pinned = false, ...props }, ref) => (
    <td
      ref={ref}
      data-slot="table-cell"
      className={cn(
        "px-3 py-3 first:pl-4 last:pr-4 align-middle [&:has([role=checkbox])]:pr-0",
        pinned && "sticky right-0 bg-surface shadow-[inset_0_-1px_0_var(--border)] [tr:last-child>&]:shadow-none [tr:hover>&]:bg-surface-2 [tr[data-state=selected]>&]:bg-primary-soft [tfoot_&]:bg-surface-2",
        className,
      )}
      {...props}
    />
  ),
);
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => (
    <caption
      ref={ref}
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  ),
);
TableCaption.displayName = "TableCaption";

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
