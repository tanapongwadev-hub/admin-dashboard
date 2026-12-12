"use client";

import { FormField } from "@/components/ui/form-field";
import { DatePicker } from "@/components/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDays, currentProductionDay, MAX_BACKDATE_DAYS, SHIFT_LABELS, type Shift } from "@/lib/production-day";

/** Production day + shift, defaulting to the current shift; back-date ≤ 2 days. */
export function DayShiftFields({
  idPrefix,
  date,
  shift,
  onDate,
  onShift,
}: {
  idPrefix: string;
  date: string;
  shift: Shift;
  onDate: (value: string) => void;
  onShift: (value: Shift) => void;
}) {
  const today = currentProductionDay().productionDate;
  return (
    <div className="grid grid-cols-2 gap-3">
      <FormField label="วันผลิต">
        <DatePicker
          id={`${idPrefix}-date`}
          value={date}
          min={addDays(today, -MAX_BACKDATE_DAYS)}
          max={today}
          onChange={(value) => onDate(value || today)}
        />
      </FormField>
      <FormField id={`${idPrefix}-shift`} label="กะ">
        {(control) => (
          <Select value={shift} onValueChange={(value) => onShift(value as Shift)}>
            <SelectTrigger {...control}><SelectValue placeholder="เลือกกะ" /></SelectTrigger>
            <SelectContent>
              {(Object.keys(SHIFT_LABELS) as Shift[]).map((s) => (
                <SelectItem key={s} value={s}>{SHIFT_LABELS[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FormField>
    </div>
  );
}
