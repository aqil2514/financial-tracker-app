import { CHART_COLORS } from "@/lib/kantong-palette";

export type BarItem = {
  key: string;
  label: string;
  total: number;
  /** Keterangan kecil di samping label, mis. untung/rugi. */
  detail?: { text: string; className?: string };
};

export type Bar = BarItem & { percent: number; width: number; color: string };

/** `percent` = porsi terhadap jumlah, `width` = panjang batang relatif ke
 * baris terbesar. Nilai negatif (saldo minus) tampil tanpa batang. */
export function toBars(items: BarItem[]): Bar[] {
  const positives = items.map((item) => Math.max(item.total, 0));
  const sum = positives.reduce((total, value) => total + value, 0);
  const max = Math.max(0, ...positives);

  return items.map((item, index) => ({
    ...item,
    percent: sum > 0 ? (positives[index] / sum) * 100 : 0,
    width: max > 0 ? (positives[index] / max) * 100 : 0,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));
}
