/** SQLite menolak baris dengan `FOREIGN KEY constraint failed` (kode 787) --
 * hampir selalu karena induknya (akun/transaksi/kategori) sudah dihapus
 * di cloud tapi baris turunannya di D1 masih tercatat aktif. */
export function isForeignKeyError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("FOREIGN KEY constraint failed");
}
