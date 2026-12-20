import { AppBottomNav, AppMobileHeader, AppTopNav } from "@/components/app-nav";

/** Kerangka tema "Kantong Warna": menu atas di desktop, menu bawah di
 * layar sempit (lihat components/app-nav). Menggantikan sidebar lama. */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background min-h-svh">
      <AppTopNav />
      <AppMobileHeader />
      <main className="px-4 pt-5 pb-28 sm:px-6 md:pt-8 md:pb-12">{children}</main>
      <AppBottomNav />
    </div>
  );
}
