/**
 * Palet tema "Kantong Warna" untuk tempat yang butuh nilai warna mentah
 * (chart recharts, SVG, style inline) — bukan className Tailwind. Nilai
 * kembarannya sebagai token CSS ada di app/globals.css (`--kantong-*`,
 * `--income`, `--expense`).
 */
export const KANTONG = {
  coral: "#ff7a59",
  grape: "#7c5cff",
  sky: "#3fa9f5",
  mint: "#22b88f",
  sun: "#ffbe2e",
  pink: "#f25c9b",
  indigo: "#3e5cc5",
  teal: "#16a6a0",
  slate: "#8b89a6",
  navy: "#2e2b5f",
} as const;

export const INCOME_COLOR = "#22b88f";
export const EXPENSE_COLOR = "#ff7a59";
export const TRANSFER_COLOR = "#3fa9f5";

/** Urutan warna untuk seri/kategori chart (pie, kolom, legenda). */
export const CHART_COLORS = [
  KANTONG.grape,
  KANTONG.coral,
  KANTONG.sky,
  KANTONG.mint,
  KANTONG.sun,
  KANTONG.pink,
  KANTONG.indigo,
  KANTONG.teal,
  KANTONG.slate,
];

/** Warna kantong untuk `accounts.color` (nama dari ACCOUNT_COLORS). Kalau
 * akun belum punya warna, pakai warna berurutan dari CHART_COLORS supaya
 * deretan kantong tetap warna-warni. */
const ACCOUNT_POCKET_COLORS: Record<string, string> = {
  slate: "#6b6f8e",
  red: "#e5533d",
  orange: KANTONG.coral,
  amber: "#f0a417",
  green: KANTONG.mint,
  teal: KANTONG.teal,
  blue: KANTONG.sky,
  indigo: KANTONG.indigo,
  purple: KANTONG.grape,
  pink: KANTONG.pink,
};

export function pocketColor(color: string | null, fallbackIndex: number): string {
  if (color && ACCOUNT_POCKET_COLORS[color]) return ACCOUNT_POCKET_COLORS[color];
  return CHART_COLORS[fallbackIndex % CHART_COLORS.length];
}
