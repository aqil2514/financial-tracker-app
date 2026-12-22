"use client";

import { AccountsProvider } from "./context";
import { AccountsListHeader } from "./header";
import { AccountListContent } from "./content";
import { AccountsCardFooter } from "./footer";

export function AccountsDetailSection() {
  return (
    <AccountsProvider>
      <section className="min-w-0 space-y-3">
        <AccountsListHeader />
        <AccountListContent />
        <AccountsCardFooter />
      </section>
    </AccountsProvider>
  );
}
