/** Kalimat perbandingan pengeluaran dengan bulan lalu. null kalau bulan lalu
 * belum ada pengeluaran, karena persentasenya tidak bisa dihitung. */
export function describeExpenseChange(current: number, previous: number, previousMonthName: string) {
  if (previous <= 0) return null;

  const percent = Math.round(((current - previous) / previous) * 100);
  const until = `${previousMonthName} sampai tanggal yang sama`;

  if (percent === 0) return `Pengeluaran sama dengan ${until}.`;
  return `Pengeluaran ${Math.abs(percent)}% lebih ${percent < 0 ? "kecil" : "besar"} dari ${until}.`;
}
