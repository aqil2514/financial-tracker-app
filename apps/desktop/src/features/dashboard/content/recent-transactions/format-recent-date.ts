import { formatDate } from "@/lib/format-date";
import { APP_LOCALE } from "@/lib/locale";

/** "hari ini 12.16" untuk hari ini, "21 Des" untuk tahun berjalan, dan
 * tanggal lengkap untuk tahun lain. `value` adalah waktu lokal dari kolom
 * `transactions.date`. */
export function formatRecentDate(value: string, now: Date = new Date()) {
  const date = new Date(/[T ]/.test(value) ? value.replace(" ", "T") : `${value}T00:00`);

  if (date.toDateString() === now.toDateString()) {
    return `hari ini ${formatDate(value, "time-only")}`.trim();
  }
  if (date.getFullYear() !== now.getFullYear()) return formatDate(value, "date-only");
  return new Intl.DateTimeFormat(APP_LOCALE, { day: "numeric", month: "short" }).format(date);
}
