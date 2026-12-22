"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccountBalances } from "@/features/reports";
import { useAccountGroupBalances } from "./use-account-group-balances";
import { BalancePie } from "./balance-pie";

export function AccountsSummarySection() {
  const accountBalances = useAccountBalances();
  const groupBalances = useAccountGroupBalances();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Top 5 saldo</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="account">
          <TabsList className="w-full">
            <TabsTrigger value="account">Per Akun</TabsTrigger>
            <TabsTrigger value="group">Per Grup Akun</TabsTrigger>
          </TabsList>
          <TabsContent value="account">
            <BalancePie
              data={accountBalances.data}
              isLoading={accountBalances.isLoading}
              error={accountBalances.error as Error | null}
              emptyMessage="Belum ada akun."
              compact
            />
          </TabsContent>
          <TabsContent value="group">
            <BalancePie
              data={groupBalances.data}
              isLoading={groupBalances.isLoading}
              error={groupBalances.error as Error | null}
              emptyMessage="Belum ada grup akun."
              compact
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
