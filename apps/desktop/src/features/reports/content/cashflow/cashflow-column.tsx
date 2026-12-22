"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryState } from "@/components/query-state";
import { BarList } from "@/components/bar-list";
import { useCashflowBreakdown, type CashflowGroupBy } from "./use-cashflow-breakdown";

export function CashflowColumn({
  title,
  type,
  from,
  to,
  groupBy,
  onRowClick,
}: {
  title: string;
  type: "income" | "expense";
  from: string;
  to: string;
  groupBy: CashflowGroupBy;
  onRowClick: (row: { groupKey: string | null; label: string }) => void;
}) {
  const { data, isLoading, error } = useCashflowBreakdown(from, to, type, groupBy);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-extrabold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <QueryState isLoading={isLoading} error={error} />
        {data && data.length === 0 && (
          <p className="text-muted-foreground text-sm">Belum ada data pada periode ini.</p>
        )}
        {data && data.length > 0 && (
          <BarList
            items={data.map((row) => ({
              key: row.group_key ?? "",
              label: row.label,
              total: row.total,
            }))}
            onSelect={(item) => onRowClick({ groupKey: item.key || null, label: item.label })}
          />
        )}
      </CardContent>
    </Card>
  );
}
