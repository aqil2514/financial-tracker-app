"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppBrand } from "./brand";
import { isGroupActive, isLinkActive, primaryNav, type NavGroup } from "./nav-config";
import { useNavGroups } from "./use-nav-groups";

const pillBase =
  "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors";
const pillIdle = "text-muted-foreground hover:bg-card hover:text-foreground";
const pillActive = "bg-primary text-primary-foreground";

function GroupMenu({ group, badge }: { group: NavGroup; badge?: number }) {
  const pathname = usePathname();
  const active = isGroupActive(pathname, group);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={`${pillBase} ${active ? pillActive : pillIdle} outline-none`}>
        <group.icon className="size-4" />
        {group.title}
        {!!badge && (
          <span className="bg-destructive rounded-full px-1.5 text-[10px] leading-4 text-white">
            {badge}
          </span>
        )}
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
  const { groups, retailkuIssueCount } = useNavGroups();

  return (
    <header className="bg-card/95 sticky top-0 z-40 hidden border-b backdrop-blur md:block">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-6">
        <AppBrand />
        <nav className="bg-background mx-auto flex items-center gap-1 overflow-x-auto rounded-full p-1">
          {primaryNav.map((item) => (
            <Link
              key={item.url}
              href={item.url}
              className={`${pillBase} ${isLinkActive(pathname, item) ? pillActive : pillIdle}`}
            >
              <item.icon className="size-4" />
              {item.title}
            </Link>
          ))}
          {groups.map((group) => (
            <GroupMenu
              key={group.title}
              group={group}
              badge={group.title === "Retailku" ? retailkuIssueCount : undefined}
            />
          ))}
        </nav>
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
