import { differenceInCalendarDays, parseISO } from "date-fns";

export type PeriodStatus = "upcoming" | "ongoing" | "done";

/** `today` dan tanggal periode berformat `yyyy-MM-dd`. */
export function periodStatus(start: string, end: string, today: string): PeriodStatus {
  if (today < start) return "upcoming";
  return today > end ? "done" : "ongoing";
}

export function periodDays(start: string, end: string) {
  return differenceInCalendarDays(parseISO(end), parseISO(start)) + 1;
}
