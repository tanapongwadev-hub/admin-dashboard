"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { footerStyles, Picker, Trigger, type TriggerProps } from "@/components/ui/date-picker-base";
import { Input } from "@/components/ui/input";
import { formatThaiDate, isIsoDate, timeNowInBangkok, todayInBangkok } from "@/lib/calendar-date";

function TimePart({
  label,
  value,
  max,
  disabled,
  onCommit,
}: {
  label: string;
  value: string;
  max: number;
  disabled: boolean;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const pad = (number: number) => String(number).padStart(2, "0");

  return (
    <Input
      inputMode="numeric"
      aria-label={label}
      placeholder="--"
      disabled={disabled}
      value={draft ?? value}
      className="w-14 text-center"
      onFocus={(event) => event.target.select()}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
        const number = Math.min(Number(digits), max);
        setDraft(Number(digits) > max ? String(max) : digits);
        if (digits) onCommit(pad(number));
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        setDraft(null);
        const step = event.key === "ArrowUp" ? 1 : -1;
        onCommit(pad((Number(value || 0) + step + max + 1) % (max + 1)));
      }}
    />
  );
}

export type DateTimePickerProps = TriggerProps & {
  /** "YYYY-MM-DDTHH:mm" (24-hour) or "" */
  value: string;
  onChange: (value: string) => void;
  /** Limits the day only, "YYYY-MM-DD" */
  min?: string;
  max?: string;
  placeholder?: string;
};

/** A date and a 24-hour time, in the same shape as a datetime-local input. */
export const DateTimePicker = React.forwardRef<HTMLButtonElement, DateTimePickerProps>(
  ({ value, onChange, min, max, placeholder = "เลือกวันที่และเวลา", ...props }, ref) => {
    const [open, setOpen] = React.useState(false);
    const date = isIsoDate(value.slice(0, 10)) ? value.slice(0, 10) : "";
    const hour = date ? value.slice(11, 13) : "";
    const minute = date ? value.slice(14, 16) : "";
    const set = (nextDate: string, time: string) => onChange(`${nextDate}T${time}`);
    const today = open ? todayInBangkok() : "";

    return (
      <Picker
        open={open}
        onOpenChange={setOpen}
        label="เลือกวันที่และเวลา"
        trigger={
          <Trigger
            ref={ref}
            text={date ? `${formatThaiDate(date)} ${hour}:${minute} น.` : ""}
            placeholder={placeholder}
            {...props}
          />
        }
      >
        <Calendar
          selected={date}
          min={min}
          max={max}
          onSelect={(next) => set(next, hour ? `${hour}:${minute}` : timeNowInBangkok())}
        />
        <div className="mt-2 flex items-center gap-2 border-t border-border pt-2 text-sm text-fg">
          <span className="mr-auto">เวลา (24 ชม.)</span>
          <TimePart label="ชั่วโมง" value={hour} max={23} disabled={!date} onCommit={(next) => set(date, `${next}:${minute}`)} />
          <span aria-hidden="true">:</span>
          <TimePart label="นาที" value={minute} max={59} disabled={!date} onCommit={(next) => set(date, `${hour}:${next}`)} />
        </div>
        <div className={footerStyles}>
          <Button type="button" variant="ghost" size="sm" className="mr-auto" onClick={() => onChange("")}>
            ล้าง
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={Boolean((min && today < min) || (max && today > max))}
            onClick={() => {
              set(todayInBangkok(), timeNowInBangkok());
              setOpen(false);
            }}
          >
            ตอนนี้
          </Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            เสร็จ
          </Button>
        </div>
      </Picker>
    );
  },
);
DateTimePicker.displayName = "DateTimePicker";
