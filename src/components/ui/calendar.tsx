"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addDays,
  addMonths,
  formatThaiLongDate,
  formatThaiMonth,
  isIsoDate,
  monthStart,
  monthWeeks,
  todayInBangkok,
  visibleMonth,
  weekday,
} from "@/lib/calendar-date";
import { cn } from "@/lib/utils";

const weekdayNames = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

/** Asks the grid to show a date; pass a new object to jump again. */
export interface CalendarJump {
  date: string;
  /** Put the date's month first instead of last */
  align?: "start";
}

/**
 * Month grid used by the date pickers. Dates are "YYYY-MM-DD" strings. Passing
 * `from`/`to` draws a range band (and hides days of other months); with only
 * `from`, the range previews under the pointer.
 */
export function Calendar({
  selected,
  from,
  to,
  min,
  max,
  months = 1,
  jumpTo,
  onSelect,
}: {
  selected?: string;
  from?: string;
  to?: string;
  min?: string;
  max?: string;
  months?: 1 | 2;
  jumpTo?: CalendarJump;
  onSelect: (date: string) => void;
}) {
  const range = from !== undefined;
  const clamp = (date: string) => (min && date < min ? min : max && date > max ? max : date);
  const [today] = React.useState(todayInBangkok);
  const [focused, setFocused] = React.useState(() =>
    clamp([selected, to, from].find((date) => date && isIsoDate(date)) ?? today),
  );
  // The focused month starts on the right, so two months look back in time.
  const [view, setView] = React.useState(() => addMonths(monthStart(focused), 1 - months));
  const [hovered, setHovered] = React.useState("");
  const [jumped, setJumped] = React.useState(jumpTo);
  const gridRef = React.useRef<HTMLDivElement>(null);
  // Focus follows the keyboard and opening, not the month buttons.
  const focusDay = React.useRef(true);

  if (jumpTo !== jumped) {
    setJumped(jumpTo);
    if (jumpTo) {
      const next = clamp(jumpTo.date);
      setFocused(next);
      setView(jumpTo.align === "start" ? monthStart(next) : addMonths(monthStart(next), 1 - months));
    }
  }

  const firstMonth = visibleMonth(view, focused, months);
  const shown = Array.from({ length: months }, (_, index) => addMonths(firstMonth, index));

  React.useEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus({ preventScroll: true });
  }, [focused]);

  const end = to || (from && hovered >= from ? hovered : "");

  function showMonth(step: number) {
    setView(addMonths(firstMonth, step));
    setFocused(clamp(addMonths(focused, step)));
  }

  function moveFocus(next: string) {
    const date = clamp(next);
    setView(visibleMonth(firstMonth, date, months));
    setFocused(date);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -weekday(focused)),
      End: () => addDays(focused, 6 - weekday(focused)),
      PageUp: () => addMonths(focused, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, event.shiftKey ? 12 : 1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    focusDay.current = true;
    moveFocus(move());
  }

  const navButton = (label: string, step: number, Icon: typeof ChevronLeft) => (
    <Button type="button" variant="ghost" size="icon" aria-label={label} onClick={() => showMonth(step)}>
      <Icon className="size-4" />
    </Button>
  );
  const cellStyles = range ? "h-9 w-[2.375rem] pointer-coarse:h-11 pointer-coarse:w-11" : "h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11";

  return (
    <div
      ref={gridRef}
      onKeyDown={handleKeyDown}
      onPointerLeave={() => setHovered("")}
      className="flex justify-center gap-5"
    >
      {shown.map((month, index) => (
        <div key={month} className="w-fit">
          <div className="mb-1 flex items-center justify-between gap-1">
            <div className="flex min-w-[4.5rem] pointer-coarse:min-w-[5.5rem]">
              {index === 0 && (
                <>
                  {navButton("ปีก่อนหน้า", -12, ChevronsLeft)}
                  {navButton("เดือนก่อนหน้า", -1, ChevronLeft)}
                </>
              )}
            </div>
            <span aria-live="polite" className="text-sm font-semibold text-fg">
              {formatThaiMonth(month)}
            </span>
            <div className="flex min-w-[4.5rem] justify-end pointer-coarse:min-w-[5.5rem]">
              {index === shown.length - 1 && (
                <>
                  {navButton("เดือนถัดไป", 1, ChevronRight)}
                  {navButton("ปีถัดไป", 12, ChevronsRight)}
                </>
              )}
            </div>
          </div>

          <div role="grid" aria-label={formatThaiMonth(month)} className="mx-auto flex w-fit flex-col gap-0.5">
            <div role="row" className="grid grid-cols-7">
              {weekdayNames.map((name) => (
                <span
                  key={name}
                  role="columnheader"
                  className={cn("flex items-center justify-center text-xs font-medium text-fg-muted", cellStyles, "h-7 pointer-coarse:h-7")}
                >
                  {name}
                </span>
              ))}
            </div>
            {monthWeeks(month)
              .filter((week) => !range || week.some((date) => monthStart(date) === month))
              .map((week) => (
                <div key={week[0]} role="row" className="grid grid-cols-7">
                  {week.map((date) => {
                    const outside = monthStart(date) !== month;
                    if (range && outside) return <span key={date} role="gridcell" className={cellStyles} />;

                    const isStart = date === from;
                    const isEnd = Boolean(from) && date === end;
                    const isEdge = date === selected || isStart || isEnd || (range && date === to);
                    const inRange = Boolean(from) && Boolean(end) && date > from! && date < end;
                    const hasBand = Boolean(from) && Boolean(end) && from !== end;
                    return (
                      <span
                        key={date}
                        role="gridcell"
                        aria-selected={isEdge || inRange}
                        className={cn(
                          "flex justify-center",
                          cellStyles,
                          inRange && "bg-primary-soft",
                          hasBand && isStart && "bg-[linear-gradient(90deg,transparent_50%,var(--primary-soft)_50%)]",
                          hasBand && isEnd && "bg-[linear-gradient(90deg,var(--primary-soft)_50%,transparent_50%)]",
                        )}
                      >
                        <button
                          type="button"
                          data-date={date}
                          tabIndex={date === focused ? 0 : -1}
                          disabled={Boolean((min && date < min) || (max && date > max))}
                          aria-label={formatThaiLongDate(date)}
                          aria-current={date === today ? "date" : undefined}
                          onClick={() => {
                            setFocused(date);
                            onSelect(date);
                          }}
                          onPointerEnter={() => setHovered(date)}
                          className={cn(
                            "flex size-9 items-center justify-center rounded-md text-sm text-fg transition-colors pointer-coarse:size-11 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
                            outside && "text-fg-muted",
                            date === today && "font-semibold ring-1 ring-inset ring-primary",
                            range && "hover:bg-transparent hover:ring-1 hover:ring-inset hover:ring-primary",
                            isEdge && "bg-primary font-semibold text-primary-fg hover:bg-primary",
                          )}
                        >
                          {Number(date.slice(8))}
                        </button>
                      </span>
                    );
                  })}
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
