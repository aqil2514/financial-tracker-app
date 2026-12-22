import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DEBT_STATUS_LABEL } from "./status-labels";

const STATUS_CLASS: Record<string, string> = {
  ongoing: "bg-accent text-foreground",
  paid: "bg-income/10 text-income",
  written_off: "border-border text-muted-foreground",
};

export function DebtStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("border-transparent", STATUS_CLASS[status])}>
      {DEBT_STATUS_LABEL[status]}
    </Badge>
  );
}
