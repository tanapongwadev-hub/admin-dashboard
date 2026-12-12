"use client";

import * as React from "react";
import { CalendarDays, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar, type CalendarJump } from "@/components/ui/calendar";
import { Picker, type TriggerProps } from "@/components/ui/date-picker-base";
import { fieldStyles, singleLineFieldStyles } from "@/components/ui/field-styles";
import { useMediaQuery } from "@/hooks/use-media-query";
import { countDays, formatThaiDate, presetRanges, todayInBangkok } from "@/lib/calendar-date";
import { cn } from "@/lib/utils";

export interface DateRange {
  from: string;
  to: string;
}

export type DateRangePickerProps = TriggerProps & {
  value: DateRange;
  onChange: (value: DateRange) => void;
  min?: string;
  max?: string;
  placeholder?: string;
};

function rangeText({ from, to }: DateRange) {
  if (from && to) return `${formatThaiDate(from)} – ${formatThaiDate(to)}`;
  if (from) return `ตั้งแต่ ${formatThaiDate(from)}`;
  return to ? `ถึง ${formatThaiDate(to)}` : "";
}

const RangeTrigger = React.forwardRef<HTMLButtonElement, TriggerProps & { text: string; placeholder: string; days: number }>(
  // The popover trigger supplies aria-expanded and aria-controls; they are
  // named here because the combobox role requires them.
  ({ text, placeholder, days, "aria-expanded": expanded = false, "aria-controls": controls, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="combobox"
      aria-expanded={expanded}
      aria-controls={controls}
      className="flex h-full min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-left focus-visible:outline-none disabled:cursor-not-allowed"
      {...props}
    >
      <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className={cn("truncate", !text && "text-muted-foreground")}>{text || placeholder}</span>
      {days > 0 && (
        <span className="ml-auto hidden shrink-0 rounded bg-primary-soft px-2 text-xs font-semibold leading-5 text-primary @[17rem]:inline">
          {days} วัน
        </span>
      )}
    </button>
  ),
);
RangeTrigger.displayName = "DateRangeTrigger";

function EndBox({
  label,
  date,
  active,
  onClick,
}: {
  label: string;
  date: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-1 flex-col items-start rounded-lg border border-input bg-surface px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active && "border-primary ring-2 ring-ring/40",
      )}
    >
      <span className="text-xs text-fg-muted">{label}</span>
      <span className={cn("text-sm font-semibold", !date && "font-normal text-fg-muted")}>
        {date ? formatThaiDate(date) : "กดเลือกวัน"}
      </span>
    </button>
  );
}

/**
 * A start and end date in one field, with common ranges, two months on wide
 * screens, and a confirm step: `onChange` runs only on "ใช้ช่วงนี้" or clear.
 */
export const DateRangePicker = React.forwardRef<HTMLButtonElement, DateRangePickerProps>(
  ({ value, onChange, min, max, placeholder = "เลือกช่วงวันที่", className, ...props }, ref) => {
    const [open, setOpen] = React.useState(false);
    const [draft, setDraft] = React.useState(value);
    const [picking, setPicking] = React.useState<"from" | "to">("from");
    const [jumpTo, setJumpTo] = React.useState<CalendarJump>();
    const wide = useMediaQuery("(min-width: 880px)");

    const { from, to } = draft;
    const ready = Boolean(from && to);
    const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";
    const hasValue = Boolean(value.from || value.to);

    function changeOpen(next: boolean) {
      if (next) {
        setDraft(value);
        setPicking("from");
        setJumpTo(undefined);
      }
      setOpen(next);
    }

    // Picking the start moves on to the end; an end before the start becomes the start.
    function pick(date: string) {
      if (picking === "from" || !from) {
        setDraft({ from: date, to: to && date <= to ? to : "" });
        setPicking("to");
      } else if (date < from) {
        setDraft({ from: date, to });
      } else {
        setDraft({ from, to: date });
        setPicking("from");
      }
    }

    function apply() {
      onChange(draft);
      setOpen(false);
    }

    const today = open ? todayInBangkok() : "";
    const presets = open
      ? presetRanges(today).map((preset) => ({
          ...preset,
          active: preset.from === from && preset.to === to,
          disabled: Boolean((min && preset.from < min) || (max && preset.to > max)),
          select: () => {
            setDraft({ from: preset.from, to: preset.to });
            setPicking("from");
            setJumpTo({ date: preset.to });
          },
        }))
      : [];

    const calendar = (
      <Calendar
        from={from}
        to={to}
        min={min}
        max={max}
        months={wide ? 2 : 1}
        jumpTo={jumpTo}
        onSelect={pick}
      />
    );

    return (
      <div
        data-slot="date-range-field"
        className={cn(
          fieldStyles,
          singleLineFieldStyles,
          "@container flex items-center overflow-hidden focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/40",
          open && "border-primary",
          invalid && "border-destructive focus-within:border-destructive focus-within:ring-destructive/40",
          props.disabled && "cursor-not-allowed opacity-50",
          className,
        )}
      >
        <Picker
          open={open}
          onOpenChange={changeOpen}
          label="เลือกช่วงวันที่"
          className={cn("p-0", !wide && "w-[20.75rem]")}
          trigger={
            <RangeTrigger
              ref={ref}
              text={rangeText(value)}
              placeholder={placeholder}
              days={value.from && value.to ? countDays(value.from, value.to) : 0}
              {...props}
            />
          }
        >
          {wide ? (
            <div className="flex">
              <div className="flex w-36 shrink-0 flex-col gap-0.5 border-r border-border bg-muted p-2.5">
                <span className="px-2.5 pb-1 text-xs font-semibold text-fg-muted">ช่วงที่ใช้บ่อย</span>
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={preset.active}
                    disabled={preset.disabled}
                    onClick={preset.select}
                    className={cn(
                      "flex min-h-9 items-center justify-between gap-2 rounded-md px-2.5 text-left text-sm text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-11",
                      preset.active && "bg-primary-soft font-semibold text-primary hover:bg-primary-soft",
                    )}
                  >
                    {preset.label}
                    {preset.active && <Check className="size-3.5" aria-hidden="true" />}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-2 border-b border-border p-3">
                  <EndBox
                    label="วันเริ่มต้น"
                    date={from}
                    active={picking === "from"}
                    onClick={() => {
                      setPicking("from");
                      if (from) setJumpTo({ date: from, align: "start" });
                    }}
                  />
                  <span aria-hidden="true" className="text-fg-muted">→</span>
                  <EndBox label="วันสิ้นสุด" date={to} active={picking === "to"} onClick={() => setPicking("to")} />
                </div>
                <div className="p-3">{calendar}</div>
                <div className="flex items-center justify-end gap-2 border-t border-border p-3">
                  <span role="status" className="mr-auto text-sm text-fg-secondary">
                    {ready ? `เลือก ${countDays(from, to)} วัน` : from ? "เลือกวันสิ้นสุด" : "เลือกวันเริ่มต้น"}
                  </span>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    ยกเลิก
                  </Button>
                  <Button type="button" disabled={!ready} onClick={apply}>
                    ใช้ช่วงนี้
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="scroll-cue-x flex gap-1.5 overflow-x-auto border-b border-border p-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={preset.active}
                    disabled={preset.disabled}
                    onClick={preset.select}
                    className={cn(
                      "h-9 shrink-0 rounded-full border border-input px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
                      preset.active && "border-primary bg-primary-soft font-semibold text-primary",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p role="status" className="border-b border-border px-3 py-2 text-center text-sm font-semibold text-fg">
                {rangeText(draft) || "เลือกวันเริ่มต้น"}
              </p>
              <div className="py-2">{calendar}</div>
              <div className="px-3 pb-3">
                <Button type="button" className="h-11 w-full" disabled={!ready} onClick={apply}>
                  {ready ? `ใช้ช่วงนี้ (${countDays(from, to)} วัน)` : "ยังเลือกไม่ครบ"}
                </Button>
              </div>
            </div>
          )}
        </Picker>
        {hasValue && (
          <button
            type="button"
            aria-label="ล้างช่วงวันที่"
            tabIndex={props.tabIndex}
            disabled={props.disabled}
            onClick={() => onChange({ from: "", to: "" })}
            className="flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground hover:text-fg focus-visible:bg-surface-2 focus-visible:outline-none disabled:cursor-not-allowed pointer-coarse:w-11"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  },
);
DateRangePicker.displayName = "DateRangePicker";
