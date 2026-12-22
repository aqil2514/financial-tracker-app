export type ForexValuation = {
  /** Modal = accounts.balance. */
  modal: number;
  unit: number;
  /** 0 = kurs belum diisi. */
  rate: number;
};

/** Total hanya dari akun yang sudah punya kurs; akun tanpa kurs cuma dihitung jumlahnya,
 * supaya tidak terbaca sebagai rugi sebesar modalnya. */
export function summarizeForex(items: ForexValuation[]) {
  const rated = items.filter((item) => item.rate > 0);
  const value = rated.reduce((sum, item) => sum + item.unit * item.rate, 0);
  const modal = rated.reduce((sum, item) => sum + item.modal, 0);

  return { value, modal, profit: value - modal, unratedCount: items.length - rated.length };
}
