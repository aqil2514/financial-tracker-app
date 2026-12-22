import { SectionCard } from "../section-card";
import { ImportMoneyManagerDialog } from "./import-money-manager-dialog";

export function ImportDataSection() {
  return (
    <SectionCard title="Import dari Money Manager">
      <p className="text-muted-foreground text-sm">Ambil akun, kategori, dan transaksi dari file backup .mmbak.</p>
      <p role="note" className="bg-destructive/10 text-destructive rounded-xl px-4 py-3 text-sm">
        Seluruh data yang ada sekarang akan diganti. Database dibackup otomatis sebelum diganti.
      </p>
      <ImportMoneyManagerDialog />
    </SectionCard>
  );
}
