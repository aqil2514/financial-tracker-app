import {
  ArrowDownLeft,
  ArrowUpRight,
  BatteryFull,
  Landmark,
  ChartPie,
  CloudCheck,
  Code,
  Gem,
  HandCoins,
  House,
  Menu,
  Package,
  Plus,
  ReceiptText,
  Signal,
  Smartphone,
  Store,
  Utensils,
  Wallet,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { rp } from "@/lib/format";

// Pratinjau aplikasi yang digambar ulang dengan HTML (bukan screenshot), dengan
// data karangan. Bentuknya mengikuti Beranda tema Kantong Warna.

type Pocket = { name: string; icon: LucideIcon; balance: number; color: string };

export const POCKETS: Pocket[] = [
  { name: "BCA", icon: Landmark, balance: 8_420_500, color: "bg-sky" },
  { name: "SeaBank", icon: Landmark, balance: 5_250_000, color: "bg-grape" },
  { name: "Kas Warung", icon: Store, balance: 1_320_000, color: "bg-coral" },
  { name: "Dompet", icon: Wallet, balance: 645_000, color: "bg-mint" },
  { name: "GoPay", icon: Smartphone, balance: 186_400, color: "bg-teal" },
];
const TOTAL = POCKETS.reduce((s, p) => s + p.balance, 0);

const TX = [
  { desc: "Penjualan warung harian", icon: Store, account: "Kas Warung", amount: 412_500, color: "bg-mint" },
  { desc: "Kopi dan sarapan", icon: Utensils, account: "GoPay", amount: -28_000, color: "bg-coral" },
  { desc: "Termin proyek aplikasi", icon: Code, account: "BCA", amount: 1_750_000, color: "bg-mint" },
  { desc: "Kertas HVS 5 rim", icon: Package, account: "BCA", amount: -235_000, color: "bg-grape" },
];

const CATEGORIES = [
  { name: "Belanja stok", amount: 2_450_000, color: "bg-grape" },
  { name: "Makan & minum", amount: 1_180_000, color: "bg-coral" },
  { name: "Keluarga", amount: 800_000, color: "bg-sky" },
];

export function PocketCard({
  pocket,
  className = "",
  size = "md",
  style,
}: {
  pocket: Pocket;
  className?: string;
  size?: "sm" | "md";
  style?: React.CSSProperties;
}) {
  const Icon = pocket.icon;
  return (
    <div
      style={style}
      className={`pocket ${pocket.color} flex flex-col justify-between rounded-2xl text-white ${
        size === "sm" ? "h-[78px] p-2.5" : "h-[92px] p-3"
      } ${className}`}
    >
      <span className="relative flex size-6 items-center justify-center rounded-lg bg-white/25">
        <Icon className="size-3.5" />
      </span>
      <div className="relative">
        <div className="text-[11px] font-semibold opacity-90">{pocket.name}</div>
        <div className={`num font-extrabold tracking-tight ${size === "sm" ? "text-[13px]" : "text-[15px]"}`}>
          {rp(pocket.balance)}
        </div>
      </div>
    </div>
  );
}

function TxRow({ tx }: { tx: (typeof TX)[number] }) {
  const Icon = tx.icon;
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <span className={`flex size-[30px] shrink-0 items-center justify-center rounded-[10px] text-white ${tx.color}`}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-semibold">{tx.desc}</div>
        <div className="text-[11px] text-muted">{tx.account}</div>
      </div>
      <b className={`num shrink-0 text-[12.5px] ${tx.amount > 0 ? "text-income" : ""}`}>{rp(tx.amount, true)}</b>
    </div>
  );
}

const DEBTS = [
  { name: "Dimas", amount: 750_000, paid: 0.4, done: false },
  { name: "Rizky", amount: 300_000, paid: 0.02, done: false },
  { name: "Kak Ipit", amount: 196_000, paid: 1, done: true },
];

export function DebtList({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      {DEBTS.map((d) => (
        <div key={d.name} className={compact ? "py-1.5" : "py-2.5"}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`flex shrink-0 items-center justify-center rounded-full font-extrabold text-white ${
                  d.done ? "bg-mint" : "bg-pink"
                } ${compact ? "size-6 text-[11px]" : "size-8 text-xs"}`}
              >
                {d.name[0]}
              </span>
              <b className={`truncate ${compact ? "text-[12.5px]" : "text-sm"}`}>{d.name}</b>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <b className={`num ${compact ? "text-[12.5px]" : "text-sm"}`}>{rp(d.amount)}</b>
              <span
                className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                  d.done ? "bg-[#e4f7f0] text-mint" : "bg-[#ffe9e2] text-coral"
                }`}
              >
                {d.done ? "Lunas" : "Berjalan"}
              </span>
            </div>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-[#eeedf5]">
            <div
              className={`h-1.5 rounded-full ${d.done ? "bg-mint" : "bg-coral"}`}
              style={{ width: `${Math.max(d.paid, 0.02) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

const TABS: { name: string; icon: LucideIcon }[] = [
  { name: "Beranda", icon: House },
  { name: "Transaksi", icon: ReceiptText },
  { name: "Akun", icon: Wallet },
  { name: "Utang-piutang", icon: HandCoins },
  { name: "Investasi", icon: Gem },
  { name: "Laporan", icon: ChartPie },
];

export function DesktopPreview({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const maxCat = CATEGORIES[0].amount;
  return (
    <div
      aria-hidden
      data-nosnippet
      style={style}
      className={`overflow-hidden rounded-[18px] border border-line bg-background shadow-[0_30px_70px_rgba(46,43,95,0.22)] ${className}`}
    >
      <div className="flex items-center gap-1.5 border-b border-line bg-white px-3.5 py-2.5">
        <span className="size-[11px] rounded-full bg-[#ff5f57]" />
        <span className="size-[11px] rounded-full bg-[#febc2e]" />
        <span className="size-[11px] rounded-full bg-[#28c840]" />
        <div className="ml-6 flex gap-0.5 overflow-hidden">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            return (
              <span
                key={t.name}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                  i === 0 ? "bg-navy text-white" : "text-muted"
                }`}
              >
                <Icon className="size-3.5" />
                {t.name}
              </span>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-[1.5fr_1fr] gap-3.5 p-4">
        <div className="relative h-[170px] overflow-hidden rounded-[20px] bg-navy p-5 text-white">
          <div className="absolute -top-16 -right-12 size-[200px] rounded-full bg-grape opacity-45" />
          <div className="absolute right-16 -bottom-20 size-[150px] rounded-full bg-coral opacity-35" />
          <div className="relative">
            <div className="text-xs opacity-75">Total saldo</div>
            <div className="num mt-1 text-[38px] leading-tight font-extrabold tracking-tight">{rp(TOTAL)}</div>
            <div className="text-xs opacity-80">Masih surplus bulan ini</div>
            <div className="mt-3.5 flex gap-2 text-[11px] font-bold">
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
                <ArrowDownLeft className="size-3 text-[#9ff0cf]" /> Masuk Rp9.850.000
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
                <ArrowUpRight className="size-3 text-[#ffb8a3]" /> Keluar Rp6.312.000
              </span>
            </div>
          </div>
        </div>
        <div className="h-[170px] rounded-3xl bg-white p-4">
          <b className="text-[13px]">Pengeluaran per kategori</b>
          {CATEGORIES.map((c) => (
            <div key={c.name} className="my-2">
              <div className="flex justify-between text-[11.5px]">
                <span>{c.name}</span>
                <b className="num">{rp(c.amount)}</b>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#eeedf5]">
                <div className={`h-2 rounded-full ${c.color}`} style={{ width: `${(c.amount / maxCat) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="col-span-2">
          <div className="mt-1 mb-2.5 flex justify-between">
            <b className="text-sm">Kantong uang</b>
            <span className="text-xs text-muted">Total {rp(TOTAL)}</span>
          </div>
          <div className="grid grid-cols-5 gap-2.5">
            {POCKETS.map((p) => (
              <PocketCard key={p.name} pocket={p} />
            ))}
          </div>
        </div>
        <div className="rounded-3xl bg-white px-4 py-3">
          <b className="text-[13px]">Baru saja</b>
          {TX.map((t) => (
            <TxRow key={t.desc} tx={t} />
          ))}
        </div>
        <div className="rounded-3xl bg-white px-4 py-3.5">
          <b className="text-[13px]">Piutang per orang</b>
          <DebtList compact />
        </div>
      </div>
    </div>
  );
}

export function PhonePreview({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div aria-hidden data-nosnippet style={style} className={`inline-block rounded-[40px] bg-[#1c1b2e] p-[9px] shadow-[0_30px_60px_rgba(46,43,95,0.28)] ${className}`}>
      <div className="relative h-[520px] w-[250px] overflow-hidden rounded-[30px] bg-background text-left">
        <div className="flex justify-between px-5 pt-3 pb-1 text-[11px] font-bold">
          <span>09.41</span>
          <span className="flex items-center gap-1">
            <Signal className="size-3" />
            <Wifi className="size-3" />
            <BatteryFull className="size-3.5" />
          </span>
        </div>
        <div className="px-3.5 pt-1.5">
          <div className="flex items-center justify-between">
            <b className="text-base font-extrabold">Beranda</b>
            <CloudCheck className="size-4 text-mint" />
          </div>
          <div className="relative mt-2.5 overflow-hidden rounded-[20px] bg-navy p-3.5 text-white">
            <div className="absolute -top-12 -right-10 size-[130px] rounded-full bg-grape opacity-50" />
            <div className="relative text-[11px] opacity-75">Total saldo</div>
            <div className="num relative text-[25px] leading-tight font-extrabold tracking-tight">{rp(TOTAL)}</div>
            <div className="relative text-[10.5px] opacity-80">Masuk Rp9,85 jt · Keluar Rp6,31 jt</div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {POCKETS.slice(0, 4).map((p) => (
              <PocketCard key={p.name} pocket={p} size="sm" />
            ))}
          </div>
          <div className="mt-2.5 rounded-[18px] bg-white px-3 py-1.5">
            <b className="text-xs">Baru saja</b>
            {TX.slice(0, 2).map((t) => (
              <TxRow key={t.desc} tx={t} />
            ))}
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex h-[58px] items-center justify-around border-t border-line bg-white">
          {[
            { icon: House, name: "Beranda", on: true },
            { icon: ReceiptText, name: "Transaksi" },
            null,
            { icon: HandCoins, name: "Utang" },
            { icon: Menu, name: "Lainnya" },
          ].map((t, i) =>
            t ? (
              <span key={t.name} className={`w-12 text-center text-[9px] font-semibold ${t.on ? "text-navy" : "text-[#a3a1b8]"}`}>
                <t.icon className="mx-auto size-[17px]" />
                {t.name}
              </span>
            ) : (
              <span key={i} className="-mt-4 flex size-[42px] items-center justify-center rounded-full bg-coral text-white">
                <Plus className="size-5" strokeWidth={2.6} />
              </span>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
