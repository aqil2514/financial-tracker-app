import { Eye, Pencil, ScaleIcon, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { useAccountsDialog } from "../dialog";
import { AccountWithBalance } from "../../../calculate-balance";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format-currency";
import { ListItemActionsMenu } from "@/components/list-item-actions-menu";
import { resolveAccountIcon } from "@/lib/account-icons";
import { resolveAccountColorText } from "@/lib/account-colors";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/account-types";

export function AccountRow({ account }: { account: AccountWithBalance }) {
  const router = useRouter();
  const { openDialog } = useAccountsDialog();
  const AccountIcon = resolveAccountIcon(account.icon);
  const colorText = resolveAccountColorText(account.color);
  const accountTypeOption = ACCOUNT_TYPE_OPTIONS.find((option) => option.value === account.account_type);

  return (
    <li className="flex items-center gap-2">
      {/* Menu aksi sengaja di luar tombol ini: tombol tidak boleh bersarang. */}
      <button
        type="button"
        onClick={() => router.push(`/accounts/detail?id=${account.id}`)}
        className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-13 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-3"
      >
        <AccountIcon className={`size-5 shrink-0 ${colorText}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{account.name}</span>
          {account.description && (
            <span className="text-muted-foreground block truncate text-xs">{account.description}</span>
          )}
        </span>
        {!account.is_active && <Badge variant="outline">Nonaktif</Badge>}
        {accountTypeOption && (
          <Badge variant="secondary" className={`hidden sm:inline-flex ${accountTypeOption.badgeClassName}`}>
            {accountTypeOption.label}
          </Badge>
        )}
        <span className="text-right font-bold whitespace-nowrap tabular-nums sm:min-w-32">
          {formatCurrency(account.balance, "IDR")}
        </span>
      </button>
      <ListItemActionsMenu
        actions={[
          { label: "Lihat Detail", icon: Eye, onClick: () => openDialog("detail", account.id) },
          {
            label: "Koreksi Saldo",
            icon: ScaleIcon,
            onClick: () => openDialog("balance-correction", account.id),
          },
          { label: "Edit", icon: Pencil, onClick: () => openDialog("edit", account.id) },
          {
            label: "Hapus",
            icon: Trash2,
            variant: "destructive",
            onClick: () => openDialog("delete", account.id),
          },
        ]}
      />
    </li>
  );
}
