import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-currency";
import { cn } from "@/lib/utils";

export function SummaryBand({ income, expense }: { income: number; expense: number }) {
  const net = income - expense;
  const isSurplus = net >= 0;

  const cells = [
    { label: "Pemasukan", value: formatCurrency(income, "IDR"), className: "text-income" },
    { label: "Pengeluaran", value: formatCurrency(expense, "IDR"), className: "text-expense" },
    {
      label: isSurplus ? "Surplus" : "Defisit",
      value: `${isSurplus ? "+" : "-"}${formatCurrency(Math.abs(net), "IDR")}`,
      className: isSurplus ? undefined : "text-expense",
    },
  ];

  return (
    <Card>
      <CardContent className="flex flex-wrap gap-4">
        {cells.map((cell) => (
          <div key={cell.label} className="flex-[1_1_200px]">
            <p className="text-muted-foreground text-[13px]">{cell.label}</p>
            <p className={cn("text-2xl font-extrabold sm:text-3xl", cell.className)}>{cell.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
