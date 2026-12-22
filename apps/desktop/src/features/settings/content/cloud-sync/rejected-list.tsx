"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format-date";
import { SectionCard } from "../section-card";
import { useRejectedRows } from "./use-rejected-rows";

export function RejectedList() {
  const { data: rows } = useRejectedRows();
  if (!rows || rows.length === 0) return null;

  return (
    <SectionCard title="Data gagal disinkronkan" action={<Badge variant="destructive">{rows.length} baris</Badge>}>
      <p className="text-muted-foreground text-sm">
        Ditolak Worker saat dikirim, atau gagal diterapkan di perangkat ini saat menarik data. Tidak dicoba ulang
        otomatis. Perbaiki datanya lalu simpan lagi supaya terkirim.
      </p>
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 py-3 last:pb-0">
            <div className="min-w-40 flex-1">
              <p className="text-sm font-bold break-words">{row.title}</p>
              <p className="text-destructive text-[13px] break-words">{row.reason}</p>
              {/* rejected_at dari datetime('now') SQLite berzona UTC. */}
              <p className="text-muted-foreground text-xs">{formatDate(`${row.rejectedAt.replace(" ", "T")}Z`, "date-time")}</p>
            </div>
            {row.href && (
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={row.href} />}>
                Buka halaman
              </Button>
            )}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
