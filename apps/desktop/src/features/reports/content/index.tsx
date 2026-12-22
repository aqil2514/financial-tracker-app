import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CashflowSection } from "./cashflow";
import { AccountTypeSection } from "./account-type";
import { BalanceTrendSection } from "./balance-trend";
import { CategoryPeriodSummarySection } from "./category-period-summary";

const reportsTabs = [
  { value: "cashflow", label: "Cashflow", Section: CashflowSection },
  { value: "account-type", label: "Per tipe akun", Section: AccountTypeSection },
  { value: "balance-trend", label: "Tren keuangan", Section: BalanceTrendSection },
  { value: "category-period", label: "Periode kategori", Section: CategoryPeriodSummarySection },
];

export function ReportsContent() {
  return (
    <Tabs defaultValue={reportsTabs[0].value} className="gap-4">
      <TabsList className="h-auto! flex-wrap justify-start gap-1 rounded-2xl p-1">
        {reportsTabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="h-10 min-w-32 flex-none rounded-xl px-4 text-[13px] font-bold data-active:bg-card!"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {reportsTabs.map(({ value, Section }) => (
        <TabsContent key={value} value={value}>
          <Section />
        </TabsContent>
      ))}
    </Tabs>
  );
}
