import { ArrowDownCircle, ArrowLeftRight, ArrowUpCircle } from "lucide-react";

export const typeConfig = {
  income: {
    label: "Pemasukan",
    icon: ArrowUpCircle,
    className: "text-income",
    bgClassName: "bg-mint",
  },
  expense: {
    label: "Pengeluaran",
    icon: ArrowDownCircle,
    className: "text-expense",
    bgClassName: "bg-coral",
  },
  transfer: {
    label: "Transfer",
    icon: ArrowLeftRight,
    className: "text-sky",
    bgClassName: "bg-sky",
  },
};
