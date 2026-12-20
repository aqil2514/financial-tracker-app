/** Format rupiah gaya Indonesia: Rp1.250.000, −Rp28.000, +Rp412.500. */
export function rp(n: number, sign = false): string {
  // Sengaja tanpa toLocaleString: hasilnya bisa beda antara build (Node) dan browser.
  const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (n < 0) return `−Rp${s}`;
  if (sign && n > 0) return `+Rp${s}`;
  return `Rp${s}`;
}
