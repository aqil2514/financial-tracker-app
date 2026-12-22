import { AccountsDetailSection } from "./detail";
import { AccountsHero } from "./hero";
import { AccountsSummarySection } from "./summary";

/** Total saldo di atas, lalu daftar akun per grup berdampingan dengan Top 5. */
export function AccountsContent() {
  return (
    <div className="space-y-5">
      <AccountsHero />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <AccountsDetailSection />
        <AccountsSummarySection />
      </div>
    </div>
  );
}
