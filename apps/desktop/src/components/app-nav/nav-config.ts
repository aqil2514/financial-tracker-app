import {
  Building2,
  ChartPie,
  Database,
  Gem,
  House,
  ReceiptText,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * Struktur menu tema "Kantong Warna" (Des 2026) — menggantikan sidebar.
 * Desktop: menu atas (`AppTopNav`), tiap grup jadi dropdown. Layar sempit
 * (< md): menu bawah (`AppBottomNav`) dengan tombol "+" di tengah, sisanya
 * di lembar "Lainnya". Semua route lama tetap ada, cuma pintunya pindah.
 */
export type NavLink = {
  title: string;
  url: string;
  /** Prefix route lain yang juga menandai link ini aktif (mis. halaman
   * detail yang tidak punya menu sendiri). */
  activePrefixes?: string[];
};

export type NavPrimary = NavLink & { icon: LucideIcon };

export type NavGroup = {
  title: string;
  icon: LucideIcon;
  items: NavLink[];
};

export const primaryNav: NavPrimary[] = [
  { title: "Beranda", url: "/dashboard", icon: House },
  { title: "Transaksi", url: "/transactions", icon: ReceiptText },
  {
    title: "Kantong",
    url: "/master-data/accounts",
    icon: Wallet,
    activePrefixes: ["/accounts"],
  },
  { title: "Laporan", url: "/reports", icon: ChartPie },
];

export const assetsNavGroup: NavGroup = {
  title: "Aset & utang",
  icon: Gem,
  items: [
    { title: "Investasi", url: "/investments", activePrefixes: ["/investments/"] },
    { title: "Valas", url: "/forex", activePrefixes: ["/forex/"] },
    { title: "Ringkasan utang piutang", url: "/debts" },
    { title: "Piutang", url: "/debts/receivables" },
    { title: "Utang", url: "/debts/payables" },
    { title: "Dana pihak ketiga", url: "/third-party" },
  ],
};

export const dataNavGroup: NavGroup = {
  title: "Data",
  icon: Database,
  items: [
    { title: "Grup akun", url: "/master-data/account-groups" },
    { title: "Kategori", url: "/master-data/categories" },
    { title: "Nama pihak", url: "/master-data/contacts" },
    { title: "Label", url: "/master-data/labels" },
  ],
};

/** Grup "Retailku" cuma disisipkan begitu kredensial (URL MCP + API Key)
 * sudah tersimpan — sama seperti sidebar lama, lihat
 * retailku-integration.md. */
export const retailkuNavGroup: NavGroup = {
  title: "Retailku",
  icon: Building2,
  items: [
    { title: "Ringkasan", url: "/retailku/cashflow" },
    { title: "Mapping", url: "/retailku/mapping" },
    { title: "Konfigurasi", url: "/retailku/config" },
  ],
};

export function isLinkActive(pathname: string, link: NavLink): boolean {
  if (pathname === link.url) return true;
  return (link.activePrefixes ?? []).some((prefix) => pathname.startsWith(prefix));
}

export function isGroupActive(pathname: string, group: NavGroup): boolean {
  return group.items.some((item) => isLinkActive(pathname, item));
}
