"use client";

import { QueryState } from "@/components/query-state";
import { Card, CardContent } from "@/components/ui/card";
import { AccountList } from "./account-list";
import { ForexHero } from "./hero";
import { useForexOverview } from "./use-forex-overview";

export function ForexContent() {
  const { items, isLoading, error } = useForexOverview();

  if (isLoading || error) return <QueryState isLoading={isLoading} error={error} />;

  if (items.length === 0) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Belum ada akun valas. Buat lewat tombol &quot;Tambah akun valas&quot; di atas.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <ForexHero items={items} />
      <AccountList items={items} />
    </div>
  );
}
