import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "Financial App: semua kantong uangmu, rapi di satu tempat",
  description:
    "Aplikasi catatan keuangan pribadi gratis untuk Windows, macOS, Linux, dan Android. Catat transaksi, utang-piutang, investasi, dan valas. Data tersimpan di perangkatmu.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
