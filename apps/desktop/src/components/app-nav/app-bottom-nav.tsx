"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Plus, Settings } from "lucide-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AppBrand } from "./brand";
import { isGroupActive, isLinkActive, primaryNav } from "./nav-config";
import { useNavGroups } from "./use-nav-groups";

/** Bilah atas tipis untuk layar sempit: cuma logo + pengaturan. */
export function AppMobileHeader() {
  return (
    <header className="bg-card/95 sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 backdrop-blur md:hidden">
      <AppBrand />
      <Link
        href="/settings"
        aria-label="Pengaturan"
        className="bg-secondary flex size-9 items-center justify-center rounded-full"
      >
        <Settings className="size-4" />
      </Link>
    </header>
  );
}

/**
 * Menu bawah untuk layar sempit (< md), mengikuti mockup HP Kantong Warna:
 * Beranda, Transaksi, tombol "+" (buka dialog tambah transaksi lewat
 * `/transactions?new=1`), Laporan, Lainnya (lembar berisi semua menu lain).
 */
export function AppBottomNav() {
  const pathname = usePathname();
  const { groups, retailkuIssueCount } = useNavGroups();
  const [moreOpen, setMoreOpen] = useState(false);

  const [home, transactions, accounts, reports] = primaryNav;
  const moreActive =
    isLinkActive(pathname, accounts) ||
    groups.some((group) => isGroupActive(pathname, group)) ||
    pathname === "/settings";

  const tab = (active: boolean) =>
    `flex w-16 flex-col items-center gap-0.5 text-[11px] ${
      active ? "text-primary font-bold" : "text-muted-foreground font-medium"
    }`;

  return (
    <>
      <nav className="bg-card fixed inset-x-0 bottom-0 z-40 flex h-20 items-start justify-around rounded-t-3xl border-t px-2 pt-3 pb-[env(safe-area-inset-bottom)] md:hidden">
        {[home, transactions].map((item) => (
          <Link key={item.url} href={item.url} className={tab(isLinkActive(pathname, item))}>
            <item.icon className="size-5" />
            {item.title}
          </Link>
        ))}
        <Link
          href="/transactions?new=1"
          aria-label="Catat transaksi"
          className="bg-coral border-background -mt-8 flex size-14 items-center justify-center rounded-full border-4 text-white shadow-lg"
        >
          <Plus className="size-6" strokeWidth={2.6} />
        </Link>
        <Link href={reports.url} className={tab(isLinkActive(pathname, reports))}>
          <reports.icon className="size-5" />
          {reports.title}
        </Link>
        <button type="button" onClick={() => setMoreOpen(true)} className={tab(moreActive)}>
          <LayoutGrid className="size-5" />
          Lainnya
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[80svh] overflow-y-auto rounded-t-3xl pb-8">
          <SheetHeader>
            <SheetTitle>Menu lainnya</SheetTitle>
          </SheetHeader>
          <div className="space-y-5 px-4">
            {[{ title: "Uang", icon: accounts.icon, items: [accounts, { title: "Pengaturan", url: "/settings" }] }, ...groups].map(
              (group) => (
                <div key={group.title} className="space-y-2">
                  <p className="text-muted-foreground flex items-center gap-2 text-xs font-bold tracking-wide uppercase">
                    <group.icon className="size-3.5" />
                    {group.title}
                    {group.title === "Retailku" && retailkuIssueCount > 0 && (
                      <span className="bg-destructive rounded-full px-1.5 text-[10px] leading-4 text-white normal-case">
                        {retailkuIssueCount}
                      </span>
                    )}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((item) => (
                      <Link
                        key={item.url}
                        href={item.url}
                        onClick={() => setMoreOpen(false)}
                        className={`rounded-2xl px-3 py-3 text-sm font-semibold ${
                          isLinkActive(pathname, item) ? "bg-primary text-primary-foreground" : "bg-secondary"
                        }`}
                      >
                        {item.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
