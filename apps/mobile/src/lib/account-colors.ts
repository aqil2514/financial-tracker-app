// `hex` mengikuti palet kantong tema Kantong Warna (sama dengan desktop
// lib/kantong-palette.ts) — dipakai icon akun dan kartu kantong di Beranda.
export const ACCOUNT_COLORS: Record<string, { label: string; text: string; bg: string; hex: string }> = {
  slate: { label: "Abu-abu", text: "text-slate-600", bg: "bg-slate-600", hex: "#6B6F8E" },
  red: { label: "Merah", text: "text-red-600", bg: "bg-red-600", hex: "#E5533D" },
  orange: { label: "Oranye", text: "text-orange-600", bg: "bg-orange-600", hex: "#FF7A59" },
  amber: { label: "Kuning", text: "text-amber-600", bg: "bg-amber-600", hex: "#F0A417" },
  green: { label: "Hijau", text: "text-green-600", bg: "bg-green-600", hex: "#22B88F" },
  teal: { label: "Teal", text: "text-teal-600", bg: "bg-teal-600", hex: "#16A6A0" },
  blue: { label: "Biru", text: "text-blue-600", bg: "bg-blue-600", hex: "#3FA9F5" },
  indigo: { label: "Indigo", text: "text-indigo-600", bg: "bg-indigo-600", hex: "#3E5CC5" },
  purple: { label: "Ungu", text: "text-purple-600", bg: "bg-purple-600", hex: "#7C5CFF" },
  pink: { label: "Pink", text: "text-pink-600", bg: "bg-pink-600", hex: "#F25C9B" },
};

export const ACCOUNT_COLOR_NAMES = Object.keys(ACCOUNT_COLORS);

export const DEFAULT_ACCOUNT_COLOR = "slate";

export function resolveAccountColorText(color: string | null): string {
  if (!color) return ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR].text;
  return ACCOUNT_COLORS[color]?.text ?? ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR].text;
}

export function resolveAccountColorHex(color: string | null): string {
  if (!color) return ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR].hex;
  return ACCOUNT_COLORS[color]?.hex ?? ACCOUNT_COLORS[DEFAULT_ACCOUNT_COLOR].hex;
}
