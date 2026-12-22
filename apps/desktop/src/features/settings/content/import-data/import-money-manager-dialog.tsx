"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useImportMoneyManager } from "./use-import-money-manager";

export function ImportMoneyManagerDialog() {
  const {
    filePath,
    summary,
    isPreviewing,
    isImporting,
    pickFile,
    confirmImport,
    reset,
  } = useImportMoneyManager();
  const [acknowledged, setAcknowledged] = useState(false);

  const warnings = summary
    ? [
        summary.unresolved_accounts > 0 && `${summary.unresolved_accounts} baris akun tidak dikenali`,
        summary.unresolved_categories > 0 && `${summary.unresolved_categories} kategori tidak dikenali`,
        summary.unmatched_transfers > 0 && `${summary.unmatched_transfers} transfer tidak berpasangan`,
      ].filter(Boolean)
    : [];

  return (
    <>
      <Button variant="outline" className="w-fit" onClick={() => {
          setAcknowledged(false);
          pickFile();
        }} disabled={isPreviewing}>
        <Upload className="size-4" />
        {isPreviewing ? "Membaca file..." : "Pilih file .mmbak"}
      </Button>

      <AlertDialog open={!!filePath && !!summary} onOpenChange={(open) => !open && reset()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ganti data dengan isi backup?</AlertDialogTitle>
            <AlertDialogDescription>
              Semua akun, grup akun, kategori, dan transaksi yang ada sekarang akan dihapus dan diganti. Database
              dibackup otomatis sebelumnya.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {summary && (
            <dl className="divide-y text-sm">
              {[
                ["Grup akun", summary.account_groups],
                ["Akun", summary.accounts],
                ["Kategori", summary.categories],
                ["Transaksi", summary.transactions],
                ["Pemasukan / pengeluaran / transfer", `${summary.income} / ${summary.expense} / ${summary.transfer}`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-1.5">
                  <dt>{label}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {warnings.length > 0 && (
            <p className="bg-accent rounded-xl px-3 py-2 text-[13px]">{warnings.join(", ")} akan dilewati.</p>
          )}
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <Checkbox className="size-5" checked={acknowledged} onCheckedChange={(checked) => setAcknowledged(checked === true)} />
            Saya paham data sekarang akan diganti
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isImporting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isImporting || !acknowledged}
              onClick={confirmImport}
            >
              {isImporting ? "Mengimpor..." : "Ya, ganti data"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
