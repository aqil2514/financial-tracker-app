import Link from "next/link";

// Ikon Kantong Warna versi kecil (tanpa jahitan, supaya tetap bersih di 36 px).
// Sumber lengkap: docs/design/ikon-kantong-isi-warna/ikon.svg.
const POCKET =
  "M 232 440 H 792 V 700 Q 792 800 700 830 L 548 878 Q 512 889 476 878 L 324 830 Q 232 800 232 700 Z";

export function KantongMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} aria-hidden="true">
      <rect width="1024" height="1024" rx="228" fill="#2e2b5f" />
      <g transform="translate(0 -36)">
        <rect x="290" y="250" width="230" height="320" rx="40" fill="#4a90c9" transform="rotate(-14 405 410)" />
        <rect x="400" y="215" width="230" height="320" rx="40" fill="#f2b84b" transform="rotate(2 515 375)" />
        <rect x="505" y="250" width="230" height="320" rx="40" fill="#3a9e7e" transform="rotate(15 620 410)" />
        <path d={POCKET} fill="none" stroke="#2e2b5f" strokeWidth="20" strokeLinejoin="round" />
        <path d={POCKET} fill="#e8775a" />
      </g>
    </svg>
  );
}

export function AppBrand() {
  return (
    <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
      <KantongMark className="size-9 shrink-0" />
      <span className="text-lg font-extrabold tracking-tight whitespace-nowrap md:hidden xl:inline">Kantong Warna</span>
    </Link>
  );
}
