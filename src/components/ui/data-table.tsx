/* eslint-disable react-hooks/incompatible-library -- Subscription-based TanStack Table components explicitly opt out of React Compiler via "use no memo" below. */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  type ColumnDef,
  type SortingState,
  type RowSelectionState,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  Filter,
  X,
} from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DatePicker } from "@/components/ui/date-picker";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { FilterChip } from "@/components/ui/filter-chip";
import { FilterDropdown, type FilterDropdownOption } from "@/components/ui/filter-dropdown";
import { FilterPanel, FilterPanelGroup, FilterPanelSlot } from "@/components/ui/filter-panel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

// =====================================================================
// DATATABLE 16 — CENTRAL SHARED COMPONENT SYSTEM
// Unified card shell + proportional health bar + underline tabs +
// toolbar + collapsible group rows + inline progress bars + unified
// footer with automatic bulk-action morph and pagination.
// =====================================================================

export type DataTableTone =
  | "danger"
  | "warning"
  | "info"
  | "success"
  | "primary"
  | "neutral";

const TONE_DOT: Record<DataTableTone, string> = {
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
  success: "bg-success",
  primary: "bg-primary",
  neutral: "bg-fg-muted/50",
};

const TONE_BAR: Record<DataTableTone, string> = {
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
  success: "bg-success",
  primary: "bg-primary",
  neutral: "bg-fg-muted/40",
};

const TONE_TEXT: Record<DataTableTone, string> = {
  danger: "text-danger-fg",
  warning: "text-warning-fg",
  info: "text-info-fg",
  success: "text-success-fg",
  primary: "text-primary",
  neutral: "text-fg-secondary",
};

const TONE_CARD_ACTIVE: Record<DataTableTone, string> = {
  danger: "border-danger bg-danger-soft/70",
  warning: "border-warning bg-warning-soft/70",
  info: "border-info bg-info-soft/70",
  success: "border-success bg-success-soft/70",
  primary: "border-primary bg-primary-soft/70",
  neutral: "border-border-strong bg-surface-2",
};

/** 1. Outer Unified Card Container (Datatable 16 `[data-slot="card"]`) */
export function DataTableShell({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="datatable-shell"
      className={cn(
        "flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface text-sm text-fg",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** 2. Card Header (`title`, `description`, right-hand `actions`) */
export function DataTableHeader({
  title,
  description,
  actions,
  as: Heading = "h2",
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div
      data-slot="datatable-header"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 p-4",
        className,
      )}
    >
      <div className="min-w-0">
        <Heading
          className={
            Heading === "h1"
              ? "text-xl font-semibold leading-tight tracking-tight text-fg"
              : "text-base font-semibold leading-snug text-fg"
          }
        >
          {title}
        </Heading>
        {description && (
          <p className="mt-0.5 text-sm text-fg-muted">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

/** 3. Proportional Health Bar + Clickable Metric Filter Cards (Datatable 16 SLA Health) */
export interface DataTableHealthSegment<TValue extends string = string> {
  value: TValue;
  label: string;
  count: number;
  subtext?: string;
  tone: DataTableTone;
}

export function DataTableHealthBar<TValue extends string = string>({
  title,
  hint = "คลิกแต่ละช่องเพื่อกรองรายการ",
  segments,
  activeValue,
  onSelect,
  borderTop = true,
  className,
}: {
  title: string;
  hint?: string;
  segments: ReadonlyArray<DataTableHealthSegment<TValue>>;
  activeValue?: TValue | null;
  onSelect?: (next: TValue | null) => void;
  borderTop?: boolean;
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(s.count, 0), 0);

  function handleToggle(val: TValue) {
    if (!onSelect) return;
    onSelect(activeValue === val ? null : val);
  }

  return (
    <div
      data-slot="datatable-health"
      className={cn(
        "space-y-3 p-4",
        borderTop && "border-t border-border",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-fg">{title}</span>
        {onSelect && hint && (
          <span className="text-xs text-fg-muted">{hint}</span>
        )}
      </div>

      {/* Segmented Proportional Bar */}
      <div
        className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-surface-2"
        role="group"
        aria-label={title}
      >
        {total === 0 ? (
          <span className="h-full w-full rounded-full bg-surface-2" />
        ) : (
          segments
            .filter((s) => s.count > 0)
            .map((segment) => {
              const isSelected = activeValue === segment.value;
              const isDimmed = activeValue != null && !isSelected;
              return onSelect ? (
                <button
                  key={segment.value}
                  type="button"
                  title={`${segment.label}: ${segment.count.toLocaleString("th-TH")}`}
                  aria-label={`กรอง ${segment.label} (${segment.count.toLocaleString("th-TH")})`}
                  aria-pressed={isSelected}
                  onClick={() => handleToggle(segment.value)}
                  style={{ flexGrow: segment.count }}
                  className={cn(
                    "h-full min-w-2 cursor-pointer rounded-full transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    TONE_BAR[segment.tone],
                    isDimmed && "opacity-35 hover:opacity-70",
                  )}
                />
              ) : (
                <span
                  key={segment.value}
                  style={{ flexGrow: segment.count }}
                  className={cn("h-full min-w-2 rounded-full", TONE_BAR[segment.tone])}
                />
              );
            })
        )}
      </div>

      {/* Metric Filter Cards */}
      <div
        className={cn(
          "grid grid-cols-2 gap-2",
          segments.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4",
        )}
      >
        {segments.map((segment) => {
          const isSelected = activeValue === segment.value;
          const cardContent = (
            <>
              <div className="flex items-center gap-1.5 text-xs text-fg-secondary">
                <span
                  className={cn("size-2 shrink-0 rounded-full", TONE_DOT[segment.tone])}
                  aria-hidden="true"
                />
                <span className="truncate font-medium">{segment.label}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-lg font-semibold tabular-nums text-fg">
                  {segment.count.toLocaleString("th-TH")}
                </span>
                {segment.subtext && (
                  <span className="truncate text-xs text-fg-muted">
                    {segment.subtext}
                  </span>
                )}
              </div>
            </>
          );

          if (!onSelect) {
            return (
              <div
                key={segment.value}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-left"
              >
                {cardContent}
              </div>
            );
          }

          return (
            <button
              key={segment.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleToggle(segment.value)}
              className={cn(
                "cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? TONE_CARD_ACTIVE[segment.tone]
                  : "border-border bg-surface hover:bg-surface-2/60",
              )}
            >
              {cardContent}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 4. Horizontal Line Tabs (Datatable 16 `[data-variant="line"]` tabs) */
export interface DataTableTabItem<TValue extends string = string> {
  value: TValue;
  label: string;
  count?: number | null;
  icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  title?: string;
}

export function DataTableLineTabs<TValue extends string = string>({
  tabs,
  value,
  onValueChange,
  ariaLabel = "หมวดหมู่ตาราง",
  panelId,
  borderTop = true,
  className,
}: {
  tabs: ReadonlyArray<DataTableTabItem<TValue>>;
  value: TValue;
  onValueChange: (next: TValue) => void;
  ariaLabel?: string;
  panelId?: string;
  borderTop?: boolean;
  className?: string;
}) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const enabledIndices = tabs
      .map((t, i) => (t.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (enabledIndices.length === 0) return;
    const pos = enabledIndices.indexOf(index);
    let targetIdx: number | undefined;
    if (e.key === "ArrowRight") {
      targetIdx = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (e.key === "ArrowLeft") {
      targetIdx =
        enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === "Home") {
      targetIdx = enabledIndices[0];
    } else if (e.key === "End") {
      targetIdx = enabledIndices[enabledIndices.length - 1];
    }
    if (targetIdx !== undefined) {
      e.preventDefault();
      const nextTab = tabs[targetIdx];
      tabRefs.current[targetIdx]?.focus();
      onValueChange(nextTab.value);
    }
  }

  return (
    <div
      data-slot="datatable-tabs"
      className={cn(
        "scroll-cue-x overflow-x-auto px-4",
        borderTop && "border-t border-border",
        className,
      )}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="inline-flex h-11 min-w-max items-center gap-5"
      >
        {tabs.map((tab, index) => {
          const active = tab.value === value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              tabIndex={active ? 0 : -1}
              disabled={tab.disabled}
              title={tab.title}
              onClick={() => onValueChange(tab.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                "relative inline-flex h-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-0.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                active
                  ? "font-semibold text-fg after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                  : "text-fg-muted hover:text-fg",
              )}
            >
              {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
              <span>{tab.label}</span>
              {tab.count != null && (
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    active ? "font-semibold text-primary" : "text-fg-muted",
                  )}
                >
                  {tab.count.toLocaleString("th-TH")}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 5. Filter Toolbar (`left` / `children`, `right`, `chips`) */
export function DataTableToolbar({
  children,
  right,
  chips,
  borderTop = true,
  className,
}: {
  children?: React.ReactNode;
  right?: React.ReactNode;
  chips?: React.ReactNode;
  borderTop?: boolean;
  className?: string;
}) {
  const [panelSlot, setPanelSlot] = React.useState<HTMLDivElement | null>(null);
  return (
    <div
      data-slot="datatable-toolbar"
      className={cn(
        "flex flex-col gap-2.5 px-4 py-3",
        borderTop && "border-t border-border",
        className,
      )}
    >
      <FilterPanelSlot.Provider value={panelSlot}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
            {children}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {right}
            {/* A reorderable table below puts its column menu here */}
            <div data-column-slot className="empty:hidden" />
          </div>
        </div>
      </FilterPanelSlot.Provider>
      <div ref={setPanelSlot} className="empty:hidden" />
      {chips}
    </div>
  );
}

/** 5b. Status filter — one button that opens a single-select menu ("" = all) */
export function DataTableStatusFilter({
  value,
  options,
  onChange,
  label = "สถานะ",
  allLabel = "ทุกสถานะ",
  allCount,
}: {
  value: string;
  options: Array<{ value: string; label: string; count?: number }>;
  onChange: (value: string) => void;
  label?: string;
  allLabel?: string;
  allCount?: number;
}) {
  const selected = options.find((option) => option.value === value);
  const items = [{ value: "__all__", label: allLabel, count: allCount }, ...options];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Filter className="size-3.5" aria-hidden="true" />
          {selected ? (
            <>
              <span className="sr-only">{label}: </span>
              {selected.label}
            </>
          ) : (
            label
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuRadioGroup
          value={selected ? selected.value : "__all__"}
          onValueChange={(next) => onChange(next === "__all__" ? "" : next)}
        >
          {items.map((item) => (
            <DropdownMenuRadioItem key={item.value} value={item.value}>
              <span className="flex-1">{item.label}</span>
              {item.count !== undefined && (
                <span className="tabular-nums text-fg-muted">{item.count.toLocaleString("th-TH")}</span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface DataTableFilterField {
  key: string;
  label: string;
  type: "select" | "date" | "text";
  options?: FilterDropdownOption[];
  placeholder?: string;
  /** A list from records (suppliers, materials): always a searchable dropdown, never buttons */
  searchable?: boolean;
  /** Fields with the same group sit together under that heading */
  group?: string;
  /** Label of the "no filter" choice in a dropdown */
  allLabel?: string;
  /** Date range pairing: another field's key that bounds this one */
  minKey?: string;
  maxKey?: string;
}

/** A select with this many choices or fewer shows them all as buttons */
const CHIP_LIMIT = 5;

/** The field a date field ends a range with, if any: both then show as one control. */
function rangeEnd(fields: DataTableFilterField[], field: DataTableFilterField) {
  if (field.type !== "date" || !field.maxKey) return undefined;
  return fields.find((other) => other.key === field.maxKey && other.minKey === field.key);
}

/** One entry per control, with the keys it holds. */
function filterControls(fields: DataTableFilterField[]) {
  const ends = new Set(fields.map((field) => rangeEnd(fields, field)?.key));
  return fields
    .filter((field) => !ends.has(field.key))
    .map((field) => {
      const end = rangeEnd(fields, field);
      return { field, end, keys: end ? [field.key, end.key] : [field.key] };
    });
}

/**
 * 5c. Staged advanced filters: a panel that opens below the toolbar (the name
 * is from when it was a side drawer). Two date fields paired by
 * `maxKey`/`minKey` show as one date range.
 */
export function DataTableFilterDrawer({
  title,
  fields,
  values,
  onApply,
}: {
  title: string;
  fields: DataTableFilterField[];
  values: Record<string, string>;
  onApply: (next: Record<string, string | null>) => void;
}) {
  const id = React.useId();
  const [draft, setDraft] = React.useState<Record<string, string>>(values);
  const controls = filterControls(fields);
  const isSet = (record: Record<string, string>) => (control: { keys: string[] }) =>
    control.keys.some((key) => record[key]);
  const groups = [...new Set(controls.map((control) => control.field.group ?? ""))];

  function set(next: Record<string, string>) {
    setDraft((previous) => ({ ...previous, ...next }));
  }

  function renderControl({ field, end }: (typeof controls)[number]) {
    const inputId = `${id}-${field.key}`;
    const value = draft[field.key] ?? "";

    if (field.type === "select") {
      const options = field.options ?? [];
      if (field.searchable || options.length === 0 || options.length > CHIP_LIMIT) {
        return (
          <FilterDropdown
            key={field.key}
            label={field.label}
            value={value}
            allLabel={field.allLabel}
            onChange={(next) => set({ [field.key]: next })}
            options={options}
          />
        );
      }
      return (
        <div key={field.key} role="group" aria-labelledby={inputId} className="space-y-1.5">
          <span id={inputId} className="block text-sm font-medium text-fg">
            {field.label}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={value === option.value}
                disabled={option.disabled}
                // Pressing the chosen one again clears the filter.
                onClick={() => set({ [field.key]: value === option.value ? "" : option.value })}
                className={cn(
                  "min-h-8 rounded-full border border-input bg-surface px-3 text-sm text-fg transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-11",
                  value === option.value && "border-primary bg-primary-soft font-semibold text-primary",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div key={field.key} className="space-y-1.5">
        <Label htmlFor={inputId}>{end ? "ช่วงวันที่" : field.label}</Label>
        {end ? (
          <DateRangePicker
            id={inputId}
            value={{ from: value, to: draft[end.key] ?? "" }}
            onChange={(range) => set({ [field.key]: range.from, [end.key]: range.to })}
          />
        ) : field.type === "date" ? (
          <DatePicker id={inputId} value={value} onChange={(next) => set({ [field.key]: next })} />
        ) : (
          <Input
            id={inputId}
            value={value}
            placeholder={field.placeholder}
            onChange={(event) => set({ [field.key]: event.target.value })}
          />
        )}
      </div>
    );
  }

  return (
    <FilterPanel
      title={title}
      activeCount={controls.filter(isSet(values)).length}
      draftCount={controls.filter(isSet(draft)).length}
      changedCount={
        controls.filter(({ keys }) => keys.some((key) => (values[key] ?? "") !== (draft[key] ?? ""))).length
      }
      onOpen={() => setDraft(values)}
      onClear={() => setDraft({})}
      onApply={() =>
        onApply(Object.fromEntries(fields.map((field) => [field.key, draft[field.key]?.trim() || null])))
      }
    >
      {groups.length > 1 ? (
        <div className="gap-5 sm:columns-[14rem]">
          {groups.map((group, index) => {
            const members = controls.filter((control) => (control.field.group ?? "") === group);
            const count = members.filter(isSet(draft)).length;
            return (
              <FilterPanelGroup key={group} title={group} count={count} defaultOpen={index === 0 || count > 0}>
                {members.map(renderControl)}
              </FilterPanelGroup>
            );
          })}
        </div>
      ) : (
        <div className="grid items-start gap-x-5 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
          {controls.map(renderControl)}
        </div>
      )}
    </FilterPanel>
  );
}

/** 5d. Search-only toolbar bound to the ?search= URL param (usable from server pages; give it a key per tab) */
export function DataTableSearchToolbar({
  id,
  placeholder,
  srLabel,
}: {
  id: string;
  placeholder: string;
  srLabel: string;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("search") ?? "";
  const [search, setSearch] = React.useState(current);

  const push = React.useCallback(
    (value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set("search", value);
      else next.delete("search");
      next.delete("page");
      navigate(`${pathname}?${next}`);
    },
    [navigate, params, pathname],
  );

  React.useEffect(() => {
    if (search.trim() === current) return;
    const timeout = setTimeout(() => push(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search, current, push]);

  const clear = () => {
    setSearch("");
    push("");
  };

  return (
    <DataTableToolbar
      borderTop={false}
      className="px-0 py-0"
      chips={
        current ? (
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip label={`ค้นหา: "${current}"`} onRemove={clear} />
            <Button type="button" variant="ghost" size="sm" onClick={clear} className="h-7 gap-1 px-2 text-xs text-fg-muted">
              <X className="size-3.5" aria-hidden="true" /> ล้างตัวกรองทั้งหมด
            </Button>
          </div>
        ) : null
      }
    >
      <SearchInput
        id={id}
        value={search}
        onChange={setSearch}
        placeholder={placeholder}
        srLabel={srLabel}
        className="w-full sm:w-80"
      />
    </DataTableToolbar>
  );
}

/** 6. Collapsible Group Header Row (Datatable 16 Grouped `<tr>`) */
export function DataTableGroupHeaderRow({
  colSpan,
  label,
  badgeVariant = "neutral",
  count,
  unitLabel = "รายการ",
  expanded,
  onToggle,
  selectable = false,
  checked = false,
  onCheckedChange,
  selectAriaLabel,
  meta,
}: {
  colSpan: number;
  label: string;
  badgeVariant?: BadgeProps["variant"];
  count: number;
  unitLabel?: string;
  expanded: boolean;
  onToggle: () => void;
  selectable?: boolean;
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
  selectAriaLabel?: string;
  meta?: React.ReactNode;
}) {
  return (
    <TableRow
      data-slot="datatable-group-row"
      className="border-b border-border bg-surface-2/55 hover:bg-surface-2/80"
    >
      <TableCell colSpan={colSpan} className="py-2 pl-4 pr-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {selectable && onCheckedChange && (
              <Checkbox
                checked={checked}
                onCheckedChange={(val) => onCheckedChange(val === true)}
                aria-label={selectAriaLabel ?? `เลือกกลุ่ม ${label} ทั้งหมด`}
              />
            )}
            <button
              type="button"
              aria-expanded={expanded}
              onClick={onToggle}
              className="inline-flex cursor-pointer items-center gap-2 rounded-sm py-0.5 text-sm font-medium text-fg transition-colors hover:text-fg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronDown
                className={cn(
                  "size-4 text-fg-muted transition-transform duration-150",
                  !expanded && "-rotate-90",
                )}
                aria-hidden="true"
              />
              <Badge variant={badgeVariant}>{label}</Badge>
              <span className="text-xs font-normal tabular-nums text-fg-muted">
                {count.toLocaleString("th-TH")} {unitLabel}
              </span>
            </button>
          </div>
          {meta && <div className="flex items-center gap-3 text-xs">{meta}</div>}
        </div>
      </TableCell>
    </TableRow>
  );
}

/** 7. Inline Progress Bar Cell Helper (Datatable 16 SLA / Fulfillment / Stock Bar) */
export function DataTableProgressBar({
  label,
  percent,
  tone = "primary",
  icon: Icon,
  showPercent = true,
  className,
}: {
  label: React.ReactNode;
  percent: number;
  tone?: DataTableTone;
  icon?: React.ComponentType<{ className?: string }>;
  showPercent?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className={cn("min-w-28 space-y-1.5", className)}>
      <div
        className={cn(
          "flex items-center gap-1.5 text-xs font-medium tabular-nums",
          TONE_TEXT[tone],
        )}
      >
        {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={cn("h-full rounded-full transition-all", TONE_BAR[tone])}
            style={{ width: `${clamped}%` }}
          />
        </div>
        {showPercent && (
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-fg-muted">
            {clamped}%
          </span>
        )}
      </div>
    </div>
  );
}

/** 8. Unified Empty State */
export function DataTableEmpty({
  icon: Icon,
  title,
  description,
  action,
  borderTop = true,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  borderTop?: boolean;
  className?: string;
}) {
  return (
    <div
      data-slot="datatable-empty"
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 px-6 py-16 text-center",
        borderTop && "border-t border-border",
        className,
      )}
    >
      {Icon && (
        <span
          className="mb-1 flex size-10 items-center justify-center rounded-full bg-surface-2 text-fg-muted"
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
      )}
      <p className="text-sm font-medium text-fg">{title}</p>
      {description && (
        <p className="max-w-sm text-xs leading-5 text-fg-muted">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// First, last, and a window of 1 page around the current one; "gap" marks a
// skipped run so the control stays compact on large result sets.
function pageNumbers(current: number, total: number): Array<number | "gap"> {
  const last = Math.max(1, total);
  const keep = new Set([1, last, current - 1, current, current + 1]);
  const sorted = [...keep].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) result.push("gap");
    result.push(n);
  });
  return result;
}

/** 9. Unified Footer with Inline Bulk Action Morph & Server/Client Pagination */
export function DataTableFooter({
  page,
  totalPages,
  totalItems,
  shownCount,
  itemLabel = "รายการ",
  pageSize,
  pageSizeOptions = [20, 40, 60],
  onPageSizeChange,
  onPageChange,
  prevHref,
  nextHref,
  selectedCount = 0,
  onClearSelection,
  bulkActions,
  note,
  showPageNumbers = true,
  borderTop = true,
  className,
}: {
  showPageNumbers?: boolean;
  page?: number;
  totalPages?: number;
  totalItems?: number;
  shownCount?: number;
  itemLabel?: string;
  pageSize?: number;
  pageSizeOptions?: ReadonlyArray<number>;
  onPageSizeChange?: (nextSize: string) => void;
  onPageChange?: (nextPage: number) => void;
  prevHref?: string | null;
  nextHref?: string | null;
  selectedCount?: number;
  onClearSelection?: () => void;
  bulkActions?: React.ReactNode;
  note?: React.ReactNode;
  borderTop?: boolean;
  className?: string;
}) {
  const safeTotalPages = Math.max(1, totalPages ?? 1);
  const currentPage = page ?? 1;
  const hasCallbackPaging = typeof onPageChange === "function" && totalPages !== undefined;
  const hasLinkPaging = prevHref !== undefined || nextHref !== undefined;

  return (
    <div
      data-slot="datatable-footer"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 bg-surface px-4 py-3 text-sm",
        borderTop && "border-t border-border",
        className,
      )}
    >
      {/* Left: Morphs into Bulk Action Bar when rows are selected (Datatable 16 pattern) */}
      {selectedCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-fg">
            เลือกแล้ว{" "}
            <span className="font-semibold tabular-nums text-primary">
              {selectedCount.toLocaleString("th-TH")}
            </span>{" "}
            {itemLabel}
          </span>
          {bulkActions}
          {onClearSelection && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 text-fg-secondary"
              onClick={onClearSelection}
            >
              ล้างการเลือก
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-fg-muted">
          {page !== undefined && totalPages !== undefined && totalItems !== undefined ? (
            <>
              หน้า{" "}
              <span className="font-medium tabular-nums text-fg">
                {currentPage.toLocaleString("th-TH")}
              </span>{" "}
              จาก{" "}
              <span className="tabular-nums">
                {safeTotalPages.toLocaleString("th-TH")}
              </span>{" "}
              · ทั้งหมด{" "}
              <span className="font-medium tabular-nums text-fg">
                {totalItems.toLocaleString("th-TH")}
              </span>{" "}
              {itemLabel}
            </>
          ) : shownCount !== undefined && totalItems !== undefined ? (
            <>
              แสดง{" "}
              <span className="font-medium tabular-nums text-fg">
                {shownCount.toLocaleString("th-TH")}
              </span>{" "}
              จาก{" "}
              <span className="font-medium tabular-nums text-fg">
                {totalItems.toLocaleString("th-TH")}
              </span>{" "}
              {itemLabel}
            </>
          ) : totalItems !== undefined ? (
            <>
              ทั้งหมด{" "}
              <span className="font-medium tabular-nums text-fg">
                {totalItems.toLocaleString("th-TH")}
              </span>{" "}
              {itemLabel}
            </>
          ) : null}
        </p>
      )}

      {/* Right: Page size + Prev/Next controls or contextual note */}
      <div className="flex flex-wrap items-center gap-2">
        {note && (
          <div className="text-xs text-fg-muted">{note}</div>
        )}

        {pageSize !== undefined && onPageSizeChange && (
          <div className="flex items-center gap-2 text-xs text-fg-muted">
            <span className="whitespace-nowrap">{itemLabel}ต่อหน้า</span>
            <Select value={String(pageSize)} onValueChange={onPageSizeChange}>
              <SelectTrigger className="h-8 w-[72px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent searchable={false}>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {hasCallbackPaging && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5"
              aria-label="หน้าก่อนหน้า"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              <ChevronLeft className="size-3.5" />
              <span className="hidden sm:inline">ก่อนหน้า</span>
            </Button>
            {showPageNumbers && (
              <div className="hidden items-center gap-1 sm:flex">
                {pageNumbers(currentPage, safeTotalPages).map((item, index) =>
                  item === "gap" ? (
                    <span key={`gap-${index}`} className="px-1 text-fg-muted" aria-hidden>
                      …
                    </span>
                  ) : (
                    <Button
                      key={item}
                      type="button"
                      variant={item === currentPage ? "primary" : "outline"}
                      size="sm"
                      className="h-8 min-w-8 px-2"
                      aria-label={`ไปหน้า ${item}`}
                      aria-current={item === currentPage ? "page" : undefined}
                      onClick={() => item !== currentPage && onPageChange(item)}
                    >
                      {item}
                    </Button>
                  ),
                )}
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5"
              aria-label="หน้าถัดไป"
              disabled={currentPage >= safeTotalPages}
              onClick={() => onPageChange(currentPage + 1)}
            >
              <span className="hidden sm:inline">ถัดไป</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        )}

        {hasLinkPaging && (
          <div className="flex items-center gap-1.5">
            {prevHref ? (
              <Button asChild variant="outline" size="sm" className="h-8 px-2.5">
                <Link href={prevHref} aria-label="หน้าก่อนหน้า">
                  <ChevronLeft className="size-3.5" />
                  <span className="hidden sm:inline">ก่อนหน้า</span>
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5"
                disabled
                aria-label="หน้าก่อนหน้า"
              >
                <ChevronLeft className="size-3.5" />
                <span className="hidden sm:inline">ก่อนหน้า</span>
              </Button>
            )}
            {showPageNumbers && page !== undefined && totalPages !== undefined && (
              <div className="hidden items-center gap-1 sm:flex">
                {pageNumbers(currentPage, safeTotalPages).map((item, index) => {
                  if (item === "gap") {
                    return (
                      <span key={`gap-${index}`} className="px-1 text-fg-muted" aria-hidden>
                        …
                      </span>
                    );
                  }
                  if (item === currentPage) {
                    return (
                      <Button key={item} type="button" variant="primary" size="sm" className="h-8 min-w-8 px-2" aria-current="page">
                        {item}
                      </Button>
                    );
                  }
                  // Same address as prev/next, with only the page number changed.
                  const url = new URL(nextHref ?? prevHref ?? "/", "http://local");
                  url.searchParams.set("page", String(item));
                  return (
                    <Button key={item} asChild variant="outline" size="sm" className="h-8 min-w-8 px-2">
                      <Link href={`${url.pathname}${url.search}`} aria-label={`ไปหน้า ${item}`}>
                        {item}
                      </Link>
                    </Button>
                  );
                })}
              </div>
            )}
            {nextHref ? (
              <Button asChild variant="outline" size="sm" className="h-8 px-2.5">
                <Link href={nextHref} aria-label="หน้าถัดไป">
                  <span className="hidden sm:inline">ถัดไป</span>
                  <ChevronRight className="size-3.5" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5"
                disabled
                aria-label="หน้าถัดไป"
              >
                <span className="hidden sm:inline">ถัดไป</span>
                <ChevronRight className="size-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================================
// 10. TANSTACK DECLARATIVE DATATABLE (supports optional Datatable 16 grouping)
// =====================================================================

export interface DataTableGroupConfig<TData> {
  getGroupKey: (row: TData) => string;
  groups: ReadonlyArray<{
    key: string;
    label: string;
    badgeVariant?: BadgeProps["variant"];
    defaultExpanded?: boolean;
  }>;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  globalFilter?: string;
  columnFilters?: ColumnFiltersState;
  onRowSelectionChange?: (rows: TData[]) => void;
  emptyMessage?: string;
  bulkActions?: React.ReactNode;
  groupConfig?: DataTableGroupConfig<TData>;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  globalFilter,
  columnFilters,
  onRowSelectionChange,
  emptyMessage = "ไม่พบข้อมูล",
  bulkActions,
  groupConfig,
}: DataTableProps<TData, TValue>) {
  "use no memo";

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const [collapsedGroups, setCollapsedGroups] = React.useState<Set<string>>(
    () =>
      new Set(
        groupConfig?.groups
          .filter((g) => g.defaultExpanded === false)
          .map((g) => g.key) ?? [],
      ),
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      rowSelection,
      globalFilter,
      columnFilters,
      pagination: { pageIndex, pageSize },
    },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater({ pageIndex, pageSize })
          : updater;
      setPageIndex(next.pageIndex);
      setPageSize(next.pageSize);
    },
  });

  React.useEffect(() => {
    if (onRowSelectionChange) {
      onRowSelectionChange(
        table.getSelectedRowModel().rows.map((r) => r.original),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowSelection]);

  const pageCount = table.getPageCount();
  const totalRows = table.getFilteredRowModel().rows.length;
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;
  const visibleRows = table.getRowModel().rows;

  function toggleGroup(key: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="flex min-w-0 flex-col">
      <Table reorderable>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sortDir = header.column.getIsSorted();
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        className="flex items-center gap-1 select-none hover:text-fg"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3 text-primary" />
                        ) : sortDir === "desc" ? (
                          <ArrowDown className="h-3 w-3 text-primary" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {visibleRows.length ? (
            groupConfig ? (
              groupConfig.groups.map((grp) => {
                const groupRows = visibleRows.filter(
                  (r) => groupConfig.getGroupKey(r.original) === grp.key,
                );
                if (groupRows.length === 0) return null;
                const expanded = !collapsedGroups.has(grp.key);
                const allGrpSelected = groupRows.every((r) => r.getIsSelected());
                const someGrpSelected =
                  !allGrpSelected && groupRows.some((r) => r.getIsSelected());

                return (
                  <React.Fragment key={grp.key}>
                    <DataTableGroupHeaderRow
                      colSpan={columns.length}
                      label={grp.label}
                      badgeVariant={grp.badgeVariant}
                      count={groupRows.length}
                      expanded={expanded}
                      onToggle={() => toggleGroup(grp.key)}
                      selectable
                      checked={
                        allGrpSelected
                          ? true
                          : someGrpSelected
                            ? "indeterminate"
                            : false
                      }
                      onCheckedChange={(checked) => {
                        for (const r of groupRows) r.toggleSelected(checked);
                      }}
                    />
                    {expanded &&
                      groupRows.map((row) => (
                        <TableRow
                          key={row.id}
                          data-state={row.getIsSelected() ? "selected" : undefined}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                  </React.Fragment>
                );
              })
            ) : (
              visibleRows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-32 text-center text-fg-muted"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-3 border-t border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        {selectedCount > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 text-fg">
              เลือกแล้ว{" "}
              <span className="font-semibold tabular-nums text-primary">
                {selectedCount}
              </span>{" "}
              รายการ
            </span>
            {bulkActions}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 text-fg-secondary"
              onClick={() => table.resetRowSelection()}
            >
              ล้างการเลือก
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <span>แถวต่อหน้า</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPageIndex(0);
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent searchable={false}>
                {[10, 20, 50].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">
            {totalRows === 0
              ? "0 รายการ"
              : `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, totalRows)} จาก ${totalRows}`}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="หน้าแรก"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="หน้าก่อนหน้า"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-sm tabular-nums text-fg-secondary">
              {pageCount === 0 ? 0 : pageIndex + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="หน้าถัดไป"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="หน้าสุดท้าย"
              onClick={() => table.setPageIndex(pageCount - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SelectHeaderCheckbox({
  checked,
  indeterminate,
  onChange,
  ariaLabel = "เลือกทั้งหมด",
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (v: boolean) => void;
  ariaLabel?: string;
}) {
  return (
    <Checkbox
      aria-label={ariaLabel}
      checked={indeterminate ? "indeterminate" : checked}
      onCheckedChange={(val) => onChange(val === true)}
    />
  );
}
