// Calendar dates travel as "YYYY-MM-DD" strings, the same shape as native date
// inputs and URL params. Arithmetic is in UTC so the browser's time zone never
// shifts a day; only "today" and "now" read the Asia/Bangkok clock.

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && toIso(date) === value;
}

export function addDays(iso: string, days: number) {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** Moves by whole months, keeping the day or the last day of a shorter month. */
export function addMonths(iso: string, months: number) {
  const date = toDate(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return toIso(date);
}

/** 0 = Sunday */
export const weekday = (iso: string) => toDate(iso).getUTCDay();

/** Six Sunday-first weeks covering the month of `iso`. */
export function monthWeeks(iso: string) {
  const first = `${iso.slice(0, 7)}-01`;
  const start = addDays(first, -weekday(first));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );
}

export function todayInBangkok() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

export function timeNowInBangkok() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("th-TH", { timeZone: "UTC", ...options });

const shortDate = format({ day: "numeric", month: "short", year: "numeric" });
const longDate = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const monthYear = format({ month: "long", year: "numeric" });

export const formatThaiDate = (iso: string) => (isIsoDate(iso) ? shortDate.format(toDate(iso)) : "");
export const formatThaiLongDate = (iso: string) => longDate.format(toDate(iso));
export const formatThaiMonth = (iso: string) => monthYear.format(toDate(iso));

export const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;

/**
 * First month to show so that `date` is on screen: keeps `view` when it already
 * is, otherwise moves only as far as needed. Both are month starts or dates.
 */
export function visibleMonth(view: string, date: string, months: number) {
  const month = monthStart(date);
  const first = monthStart(view);
  if (month < first) return month;
  if (month > addMonths(first, months - 1)) return addMonths(month, 1 - months);
  return first;
}

/** Days from `from` to `to`, both included. */
export function countDays(from: string, to: string) {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000) + 1;
}

export function presetRanges(today: string) {
  const lastMonthEnd = addDays(monthStart(today), -1);
  return [
    { label: "วันนี้", from: today, to: today },
    { label: "เมื่อวาน", from: addDays(today, -1), to: addDays(today, -1) },
    { label: "7 วันล่าสุด", from: addDays(today, -6), to: today },
    { label: "30 วันล่าสุด", from: addDays(today, -29), to: today },
    { label: "เดือนนี้", from: monthStart(today), to: today },
    { label: "เดือนก่อน", from: monthStart(lastMonthEnd), to: lastMonthEnd },
  ];
}
