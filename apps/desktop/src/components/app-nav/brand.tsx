import Link from "next/link";
import { PiggyBank } from "lucide-react";

export function AppBrand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <span className="from-coral to-grape flex size-9 items-center justify-center rounded-xl bg-linear-135 text-white">
        <PiggyBank className="size-5" />
      </span>
      <span className="text-lg font-extrabold tracking-tight">kantong</span>
    </Link>
  );
}
