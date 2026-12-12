"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { GripVertical } from "lucide-react";
import { ColumnSettings, useColumnLayout } from "@/components/ui/column-settings";
import { cn } from "@/lib/utils";

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  containerClassName?: string;
  /**
   * Lets the user drag columns (or move them with the arrow keys) and, from
   * the "คอลัมน์" button, hide them or lock them to the left. Headers without
   * visible text (checkbox, sr-only actions) stay where they are and always
   * show. Every row needs one cell per header; in a row with colSpan only a
   * cell spanning the whole table is adjusted.
   */
  reorderable?: boolean;
}

interface ColumnOrder {
  /** Number of header cells; rows of another length are left alone */
  count: number;
  /** Indexes of the cells to draw, in order */
  layout: number[];
  /** How many of the first drawn columns are locked to the left */
  pinCount: number;
  /** Header text per cell; empty for columns that cannot be changed */
  labels: string[];
  locked: Set<number>;
  dragged: React.RefObject<number | null>;
  move: (from: number, to: number) => void;
}

interface HeadSlot {
  index: number;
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

// The header texts, read from the elements given to <Table>.
function headerLabels(children: React.ReactNode): string[] {
  const elements = (node: React.ReactNode) =>
    React.Children.toArray(node).filter((child): child is React.ReactElement<NodeProps> =>
      React.isValidElement<NodeProps>(child),
    );
  const head = elements(children).find((child) => child.type === TableHeader);
  const row = head && elements(head.props.children).find((child) => child.type === TableRow);
  if (!row) return [];
  const seen = new Map<string, number>();
  return rowCells(row.props.children).map((cell) => {
    const text = headerText(cell).trim();
    if (!text || /^(การจัดการ|การทำงาน|ตัวเลือก)$/.test(text)) return "";
    const times = (seen.get(text) ?? 0) + 1;
    seen.set(text, times);
    return times > 1 ? `${text} (${times})` : text;
  });
}

// The nearest filter toolbar no other table has taken, within this page or dialog.
function findColumnSlot(from: HTMLElement) {
  for (let node = from.parentElement; node; node = node.parentElement) {
    const slot = node.querySelector<HTMLElement>("[data-column-slot]");
    if (slot) return slot.dataset.taken ? null : slot;
    if (node.matches("main, [role=dialog]")) break;
  }
  return null;
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, containerClassName, reorderable = false, children, ...props }, ref) => {
    const labels = reorderable ? headerLabels(children) : [];
    const names = labels.filter(Boolean);
    const [choice, setChoice] = useColumnLayout(names.join("|"));
    const dragged = React.useRef<number | null>(null);
    const tableRef = React.useRef<HTMLTableElement | null>(null);
    React.useImperativeHandle(ref, () => tableRef.current as HTMLTableElement);

    const [toolbarSlot, setToolbarSlot] = React.useState<HTMLElement | null>(null);
    const hasMenu = names.length > 1;
    const claimSlot = React.useCallback(
      (container: HTMLDivElement | null) => {
        const slot = container && hasMenu ? findColumnSlot(container) : null;
        if (!slot) return;
        slot.dataset.taken = "true";
        setToolbarSlot(slot);
        return () => {
          delete slot.dataset.taken;
          setToolbarSlot(null);
        };
      },
      [hasMenu],
    );

    // Saved order first; columns added since keep their place among the rest.
    const rank = (name: string) => {
      const at = choice.order.indexOf(name);
      return at < 0 ? choice.order.length + names.indexOf(name) : at;
    };
    const ordered = [...names].sort((a, b) => rank(a) - rank(b));
    let next = 0;
    const all = labels.map((label, i) => (label ? labels.indexOf(ordered[next++]) : i));
    const firstNamed = labels.findIndex(Boolean);
    const pinned = all.filter((i) => labels[i] && choice.pinned.includes(labels[i]) && !choice.hidden.includes(labels[i]));
    // A checkbox column before the first named one stays beside the locked ones.
    const leading = pinned.length ? all.filter((i) => i < firstNamed) : [];
    const front = [...leading, ...pinned];
    const layout = [...front, ...all.filter((i) => !front.includes(i))].filter(
      (i) => !labels[i] || !choice.hidden.includes(labels[i]),
    );
    const pinCount = front.length;

    function move(from: number, to: number) {
      if (from === to) return;
      const target = ordered.indexOf(labels[to]);
      const moved = ordered.filter((name) => name !== labels[from]);
      moved.splice(target, 0, labels[from]);
      setChoice({ ...choice, order: moved });
    }

    const columns: ColumnOrder | null = labels.length
      ? { count: labels.length, layout, pinCount, labels, locked: new Set(pinned), dragged, move }
      : null;

    // Each locked column starts where the ones before it end.
    React.useLayoutEffect(() => {
      const table = tableRef.current;
      if (!table || !pinCount) return;
      const measure = () => {
        const heads = Array.from(table.tHead?.rows[0]?.cells ?? []).slice(0, pinCount);
        const total = heads.reduce((sum, cell) => sum + cell.offsetWidth, 0);
        // On a narrow screen locked columns would cover the rest, so they scroll.
        const fits = total <= (table.parentElement?.clientWidth ?? 0) * 0.7;
        let left = 0;
        heads.forEach((cell, i) => {
          table.style.setProperty(`--pin-${i}`, fits ? `${left}px` : "auto");
          left += cell.offsetWidth;
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(table);
      if (table.parentElement) observer.observe(table.parentElement);
      return () => observer.disconnect();
    });

    return (
      <ColumnOrderContext.Provider value={columns}>
        {hasMenu &&
          (toolbarSlot ? (
            createPortal(<ColumnSettings columns={ordered} layout={choice} onChange={setChoice} />, toolbarSlot)
          ) : (
            // No toolbar to sit in (dialogs, summary tables): keep it above the table.
            <div className="flex justify-end px-3 py-1">
              <ColumnSettings columns={ordered} layout={choice} onChange={setChoice} />
            </div>
          ))}
        <div
          ref={claimSlot}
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
            ref={tableRef}
            data-slot="table"
            className={cn(
              "w-full caption-bottom text-sm [&_td[data-pin]]:bg-surface [&_th[data-pin]]:bg-surface [&_tr:hover>td[data-pin]]:bg-surface-2 [&_tr[data-state=selected]>td[data-pin]]:bg-primary-soft [&_tfoot_td[data-pin]]:bg-surface-2 [&_[data-pin=edge]]:shadow-[inset_-2px_0_0_var(--border-strong)]",
              className,
            )}
            {...props}
          >
            {children}
          </table>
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
      if (spans) {
        // A message or group row keeps covering the whole table.
        content = cells.map((cell) =>
          cell.props.colSpan === columns.count ? React.cloneElement(cell, { colSpan: columns.layout.length }) : cell,
        );
      } else if (cells.length === columns.count) {
        if (inHeader) {
          const visible = columns.layout.filter((i) => columns.labels[i]);
          cells = cells.map((cell, i) => {
            const at = visible.indexOf(i);
            // A column only swaps with its own kind: locked or scrolling.
            const neighbour = (other: number | undefined) =>
              other !== undefined && columns.locked.has(other) === columns.locked.has(i) ? other : null;
            const slot: HeadSlot | null =
              at < 0
                ? null
                : { index: i, label: columns.labels[i], previous: neighbour(visible[at - 1]), next: neighbour(visible[at + 1]) };
            return (
              <HeadSlotContext.Provider key={cell.key} value={slot}>
                {cell}
              </HeadSlotContext.Provider>
            );
          });
        }
        content = columns.layout.map((i, position) => {
          const cell = cells[i];
          if (position >= columns.pinCount) return cell;
          // In the header the cell sits inside its provider, so style the cell itself.
          const target = (inHeader && React.isValidElement<NodeProps>(cell) && cell.type === HeadSlotContext.Provider
            ? cell.props.children
            : cell) as React.ReactElement<React.HTMLAttributes<HTMLElement>>;
          const locked = React.cloneElement(target, {
            "data-pin": position === columns.pinCount - 1 ? "edge" : "",
            style: {
              ...target.props.style,
              position: "sticky",
              left: `var(--pin-${position}, auto)`,
              zIndex: inHeader ? 11 : 5,
            },
          } as React.HTMLAttributes<HTMLElement>);
          return target === cell ? locked : React.cloneElement(cell, undefined, locked);
        });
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
      columns.move(slot.index, target);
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
          columns.move(columns.dragged.current, slot.index);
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
