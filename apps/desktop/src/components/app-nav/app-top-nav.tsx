"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Plus, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppBrand } from "./brand";
import { isGroupActive, isLinkActive, navGroups, primaryNav, type NavGroup } from "./nav-config";

const pillBase =
  "flex items-center gap-1.5 rounded-full px-2.5 py-2 lg:px-3.5 text-sm font-semibold whitespace-nowrap transition-colors";
const pillIdle = "text-muted-foreground hover:bg-card hover:text-foreground";
const pillActive = "bg-primary text-primary-foreground";

function GroupMenu({ group }: { group: NavGroup }) {
  const pathname = usePathname();
  const active = isGroupActive(pathname, group);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={`${pillBase} ${active ? pillActive : pillIdle} outline-none`}>
        <group.icon className="hidden size-4 lg:block" />
        {group.title}
        <ChevronDown className="size-3.5 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto min-w-52 rounded-2xl p-1.5" sideOffset={8}>
        {group.items.map((item) => (
          <DropdownMenuItem
            key={item.url}
            render={<Link href={item.url} />}
            className={`rounded-xl px-3 py-2 ${isLinkActive(pathname, item) ? "bg-accent font-semibold" : ""}`}
          >
            {item.title}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Menu atas untuk layar md ke atas (desktop/tablet). */
export function AppTopNav() {
  const pathname = usePathname();

  return (
    <header className="bg-card/95 sticky top-0 z-40 hidden border-b backdrop-blur md:block">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 lg:gap-4 lg:px-6">
        <AppBrand />
        <nav className="bg-background mx-auto flex items-center gap-1 overflow-x-auto rounded-full p-1">
          {primaryNav.map((item) => (
            <Link
              key={item.url}
              href={item.url}
              className={`${pillBase} ${isLinkActive(pathname, item) ? pillActive : pillIdle}`}
            >
              <item.icon className="hidden size-4 lg:block" />
              {item.title}
            </Link>
          ))}
          {navGroups.map((group) => (
            <GroupMenu key={group.title} group={group} />
          ))}
        </nav>
        <Button nativeButton={false} render={<Link href="/transactions?new=1" aria-label="Catat transaksi" />}>
          <Plus />
          <span className="hidden lg:inline">Catat</span>
        </Button>
        <Button
          variant={pathname === "/settings" ? "default" : "secondary"}
          size="icon"
          nativeButton={false}
          render={<Link href="/settings" aria-label="Pengaturan" />}
        >
          <Settings />
        </Button>
      </div>
    </header>
  );
}
