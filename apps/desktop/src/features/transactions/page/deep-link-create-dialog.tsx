"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useTransactionsDialog } from "../dialog";

/** Buka dialog tambah transaksi otomatis kalau halaman diakses dengan
 * ?new=1 — dipakai tombol "+" di menu bawah (layar sempit), yang bisa
 * ditekan dari halaman mana pun. Parameter langsung dibersihkan dari URL
 * supaya dialog tidak terbuka lagi saat halaman di-refresh. */
export function DeepLinkCreateDialog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNew = searchParams.get("new") === "1";

  const { openDialog } = useTransactionsDialog();

  useEffect(() => {
    if (!isNew) return;
    openDialog("create");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("new");
    router.replace(params.size > 0 ? `/transactions?${params}` : "/transactions");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew]);

  return null;
}
