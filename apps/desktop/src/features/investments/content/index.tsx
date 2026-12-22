"use client";

import { Card, CardContent } from "@/components/ui/card";
import { QueryState } from "@/components/query-state";
import { AccountList } from "./account-list";
import { Distribution } from "./distribution";
import { InvestmentsHero } from "./hero";
import { useInvestmentOverview } from "./use-investment-overview";

export function InvestmentsContent() {
  const overview = useInvestmentOverview();

  if (overview.isLoading || overview.error) {
    return <QueryState isLoading={overview.isLoading} error={overview.error} />;
  }

  if (overview.items.length === 0) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Belum ada akun investasi. Buat lewat tombol &quot;Tambah akun investasi&quot; di atas.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <InvestmentsHero items={overview.items} />
      <AccountList items={overview.items} />
      <Distribution overview={overview} />
    </div>
  );
}
