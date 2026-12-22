import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-currency";

/** Satu akun atau satu pemilik beserta rincian titipannya. */
export function BalanceCard({
  leading,
  title,
  subtitle,
  total,
  actions,
  rows,
}: {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  total: number;
  actions?: ReactNode;
  rows: { key: string; label: string; amount: number }[];
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex min-h-12 items-center gap-3">
          {leading}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">{title}</p>
            {subtitle && <p className="text-muted-foreground truncate text-xs">{subtitle}</p>}
          </div>
          <p className="text-lg font-extrabold">{formatCurrency(total, "IDR")}</p>
          {actions}
        </div>
        {rows.length > 0 && (
          <ul className="mt-2">
            {rows.map((row) => (
              <li key={row.key} className="flex min-h-12 items-center gap-3 border-t pl-13 text-sm">
                <span className="min-w-0 flex-1 truncate">{row.label}</span>
                <span className="font-bold">{formatCurrency(row.amount, "IDR")}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
