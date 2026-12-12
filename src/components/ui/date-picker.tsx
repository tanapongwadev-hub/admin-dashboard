"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { footerStyles, Picker, Trigger, type TriggerProps } from "@/components/ui/date-picker-base";
import { formatThaiDate, todayInBangkok } from "@/lib/calendar-date";

export type DatePickerProps = TriggerProps & {
  /** "YYYY-MM-DD" or "" */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
};

/** One date. Shows the Thai date; the value stays "YYYY-MM-DD". */
export const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>(
  ({ value, onChange, min, max, placeholder = "เลือกวันที่", ...props }, ref) => {
    const [open, setOpen] = React.useState(false);

    function pick(date: string) {
      onChange(date);
      setOpen(false);
    }

    const today = open ? todayInBangkok() : "";

    return (
      <Picker
        open={open}
        onOpenChange={setOpen}
        label="เลือกวันที่"
        trigger={<Trigger ref={ref} text={formatThaiDate(value)} placeholder={placeholder} {...props} />}
      >
        <Calendar selected={value} min={min} max={max} onSelect={pick} />
        <div className={footerStyles}>
          <Button type="button" variant="ghost" size="sm" onClick={() => pick("")}>
            ล้าง
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={Boolean((min && today < min) || (max && today > max))}
            onClick={() => pick(today)}
          >
            วันนี้
          </Button>
        </div>
      </Picker>
    );
  },
);
DatePicker.displayName = "DatePicker";
