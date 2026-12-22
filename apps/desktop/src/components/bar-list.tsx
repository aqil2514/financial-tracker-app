import { formatCurrency } from "@/lib/format-currency";
import { toBars, type BarItem } from "@/lib/to-bars";

export function BarList({
  items,
  onSelect,
}: {
  items: BarItem[];
  onSelect?: (item: BarItem) => void;
}) {
  return (
    <ul>
      {toBars(items).map((bar) => {
        const body = (
          <>
            <span className="flex flex-wrap items-baseline gap-x-2.5 text-sm">
              <span className="flex-1 font-semibold">
                {bar.label}
                {bar.detail && (
                  <span className={`ml-2 text-xs font-bold ${bar.detail.className ?? ""}`}>
                    {bar.detail.text}
                  </span>
                )}
              </span>
              <span className="text-muted-foreground">{bar.percent.toFixed(0)}%</span>
              <span className="min-w-28 text-right font-bold">{formatCurrency(bar.total, "IDR")}</span>
            </span>
            <span className="bg-muted block h-2.5 overflow-hidden rounded-full">
              <span
                className="block h-2.5 rounded-full"
                style={{ width: `${bar.width}%`, backgroundColor: bar.color }}
              />
            </span>
          </>
        );
        const rowClass = "flex w-full flex-col gap-1.5 px-1 py-2 text-left";

        return (
          <li key={bar.key}>
            {onSelect ? (
              <button
                type="button"
                className={`${rowClass} hover:bg-muted/50 rounded-lg transition-colors`}
                onClick={() => onSelect(bar)}
              >
                {body}
              </button>
            ) : (
              <div className={rowClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
