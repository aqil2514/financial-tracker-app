"use client";

import { useState } from "react";
import { Tag } from "lucide-react";

import { ListCard, ListRow, SearchInput } from "@/components/master-list";
import { QueryState } from "@/components/query-state";
import { SegmentedControl } from "@/components/segmented-control";
import { Badge } from "@/components/ui/badge";
import { useLabelList, type LabelWithUsage } from "@/shared/labels/use-label-list";
import { LabelEditDialog } from "../form/label-edit-dialog";
import { LABEL_SCOPE_OPTIONS, LABEL_SCOPE_TEXT } from "../form/label.schema";
import { DeleteLabelDialog } from "./delete-label-dialog";

function usageText(label: LabelWithUsage) {
  const parts = [
    label.transaction_count > 0 && `${label.transaction_count} transaksi`,
    label.category_count > 0 && `${label.category_count} kategori`,
    label.account_count > 0 && `${label.account_count} akun`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Belum dipakai";
}

export function LabelList() {
  const { data: labels, isLoading, error } = useLabelList();
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState("all");

  if (isLoading || error || !labels) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const query = search.trim().toLowerCase();
  const filtered = labels.filter(
    (label) => label.name.toLowerCase().includes(query) && (scope === "all" || label.scope === scope)
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Cari label..." value={search} onChange={setSearch} />
        <SegmentedControl
          label="Berlaku untuk"
          options={[{ value: "all", label: "Semua" }, ...LABEL_SCOPE_OPTIONS]}
          value={scope}
          onChange={setScope}
        />
      </div>
      <ListCard
        empty={
          filtered.length === 0 &&
          (labels.length === 0 ? "Belum ada label. Tambahkan lewat tombol di atas." : "Tidak ada label yang cocok.")
        }
      >
        {filtered.map((label) => (
          <ListRow
            key={label.id}
            leading={<Tag aria-hidden className="text-muted-foreground size-4 shrink-0" />}
            title={label.name}
            subtitle={usageText(label)}
          >
            <Badge variant="secondary">{LABEL_SCOPE_TEXT[label.scope]}</Badge>
            <div className="flex gap-1">
              <LabelEditDialog label={label} />
              <DeleteLabelDialog label={label} />
            </div>
          </ListRow>
        ))}
      </ListCard>
    </div>
  );
}
