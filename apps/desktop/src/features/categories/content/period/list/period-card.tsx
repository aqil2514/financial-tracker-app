"use client";

import Link from "next/link";
import { ArrowRight, Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { useCategoryPeriodDialog } from "../dialogs/context";
import type { CategoryPeriodWithCategories } from "../hooks/use-category-periods";
import { periodDays, periodStatus, type PeriodStatus } from "./period-status";

const STATUS_BADGE: Record<PeriodStatus, { label: string; className: string }> = {
  upcoming: { label: "Akan datang", className: "border-border text-muted-foreground" },
  ongoing: { label: "Berlangsung", className: "bg-accent text-foreground border-transparent" },
  done: { label: "Selesai", className: "bg-income/10 text-income border-transparent" },
};

export function PeriodCard({ period, today }: { period: CategoryPeriodWithCategories; today: string }) {
  const { openDialog } = useCategoryPeriodDialog();
  const status = periodStatus(period.start_date, period.end_date, today);
  const summary = {
    upcoming: `Mulai ${formatDate(period.start_date, "date-only")}`,
    ongoing: `Sejak ${formatDate(period.start_date, "date-only")}`,
    done: `${periodDays(period.start_date, period.end_date)} hari`,
  }[status];

  return (
    <Card>
      <CardContent className="space-y-2.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{period.name}</p>
            <p className="text-muted-foreground text-[13px]">
              {formatDate(period.start_date, "date-only")} – {formatDate(period.end_date, "date-only")}
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Ubah periode" onClick={() => openDialog("edit", period.id)}>
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Hapus periode" onClick={() => openDialog("delete", period.id)}>
            <Trash2 className="text-destructive size-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className={cn(STATUS_BADGE[status].className)}>
            {STATUS_BADGE[status].label}
          </Badge>
          {period.category_names.split(", ").map((name, index) => (
            <Badge key={`${name}-${index}`} variant="secondary">
              {name}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <span className="text-muted-foreground text-[13px]">{summary}</span>
          <Link
            href={`/reports?tab=category-period&periode=${period.id}`}
            className="focus-visible:ring-ring/50 flex items-center gap-1 rounded-lg text-sm font-extrabold outline-none focus-visible:ring-3"
          >
            Lihat di Laporan
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
