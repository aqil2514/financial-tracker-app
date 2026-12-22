"use client";

import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/* Bagian tampilan yang dipakai bersama halaman Master Data. */

export function SearchInput({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative min-w-56 flex-1">
      <Search aria-hidden className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="bg-card h-11 pl-9"
      />
    </div>
  );
}

export function LetterAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("bg-accent flex size-10 shrink-0 items-center justify-center rounded-2xl font-extrabold", className)}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Kartu berisi baris-baris; `empty` tampil menggantikan daftar. */
export function ListCard({ empty, children }: { empty?: string | false; children: ReactNode }) {
  return (
    <Card>
      <CardContent>
        {empty ? <p className="text-muted-foreground text-sm">{empty}</p> : <ul className="divide-y">{children}</ul>}
      </CardContent>
    </Card>
  );
}

export function ListRow({
  leading,
  title,
  subtitle,
  children,
  className,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Nilai dan tombol di sisi kanan. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("flex min-h-16 flex-wrap items-center gap-3 py-2 first:pt-0 last:pb-0", className)}>
      {leading}
      <div className="min-w-40 flex-1">
        <p className="truncate text-[15px] font-bold">{title}</p>
        {subtitle && <div className="text-muted-foreground text-[13px]">{subtitle}</div>}
      </div>
      {children && <div className="ml-auto flex flex-wrap items-center justify-end gap-3">{children}</div>}
    </li>
  );
}
