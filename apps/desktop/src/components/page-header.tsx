import type { HTMLAttributes, ReactNode } from "react";

interface PageHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** Elemen di kiri judul, mis. tombol kembali. */
  leading?: ReactNode;
  /** Baris di bawah judul, mis. badge. */
  meta?: ReactNode;
}

export function PageHeader({
  title,
  description,
  actions,
  leading,
  meta,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 ${className ?? ""}`} {...props}>
      <div className="flex items-center gap-3">
        {leading}
        <div className="grid gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
          {meta && <div className="flex flex-wrap gap-1.5">{meta}</div>}
        </div>
      </div>
      {actions}
    </div>
  );
}
