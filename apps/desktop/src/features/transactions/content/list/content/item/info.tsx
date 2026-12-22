"use client";

import { AlignLeft, FileText, ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { typeConfig } from "../../../../shared/constants";
import { useList } from "../../context";
import { splitEffectiveLabels, type TransactionListRow } from "../../use-transactions";

export const ItemInfo = ({ tx }: { tx: TransactionListRow }) => {
  const { accountNameParts, categoryName } = useList().lookup;
  const config = typeConfig[tx.type];
  const Icon = config.icon;

  const from = accountNameParts(tx.account_id);
  const to = tx.type === "transfer" ? accountNameParts(tx.transfer_account_id) : null;
  const accountLine = to ? `${from.name} → ${to.name}` : from.name;
  const meta = [categoryName(tx.category_id), accountLine].filter(Boolean).join(" · ");
  const labels = splitEffectiveLabels(tx.effective_labels);

  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-2xl text-white ${config.bgClassName}`}
      >
        <Icon className="size-5" />
      </span>
      <span className="block min-w-0 space-y-0.5">
        <span className="block truncate font-semibold">{tx.note}</span>
        <span className="text-muted-foreground block truncate text-sm">{meta}</span>
        {(labels.length > 0 || !!tx.has_attachment || tx.description) && (
          <span className="flex flex-wrap items-center gap-2">
            {/* Label EFEKTIF (hasil fallback transaksi->kategori, lihat
              EFFECTIVE_LABELS_SUBQUERY), bisa >1 sekaligus (keputusan
              2026-10-09), ditampilkan semua tanpa batas. */}
            {labels.map((name) => (
              <Badge key={name} variant="secondary">
                {name}
              </Badge>
            ))}
            {!!tx.has_image_attachment && (
              <ImageIcon aria-label="Ada lampiran foto" className="text-muted-foreground size-3.5" />
            )}
            {!!tx.has_pdf_attachment && (
              <FileText aria-label="Ada lampiran PDF" className="text-muted-foreground size-3.5" />
            )}
            {tx.description && (
              <AlignLeft aria-label="Ada deskripsi" className="text-muted-foreground size-3.5" />
            )}
          </span>
        )}
      </span>
    </span>
  );
};
