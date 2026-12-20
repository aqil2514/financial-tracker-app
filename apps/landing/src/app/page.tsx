import Image from "next/image";
import { Fragment } from "react";
import appIcon from "@/app/icon.png";
import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  ChartPie,
  ChevronDown,
  Cloud,
  Download,
  Gem,
  HandCoins,
  HandHelping,
  HardDrive,
  Heart,
  Laptop,
  Monitor,
  PiggyBank,
  ReceiptText,
  RefreshCw,
  Smartphone,
  Sparkles,
  Store,
  Terminal,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { DebtList, DesktopPreview, PhonePreview, PocketCard, POCKETS } from "@/components/app-preview";
import { HeroDownloadButton } from "@/components/download-button";
import { GithubMark } from "@/components/icons";
import { PLATFORMS, REPO_URL, RELEASES_URL } from "@/lib/links";
import { SITE_NAME } from "@/lib/site";

const PLATFORM_ICON: Record<string, LucideIcon> = {
  windows: Monitor,
  macos: Laptop,
  linux: Terminal,
  android: Smartphone,
};

const FEATURES: { icon: LucideIcon; color: string; title: string; text: string }[] = [
  {
    icon: ReceiptText,
    color: "bg-grape",
    title: "Catat cepat",
    text: "Pemasukan, pengeluaran, dan pindah uang antar akun. Pakai kategori, label, dan foto struk.",
  },
  {
    icon: HandCoins,
    color: "bg-pink",
    title: "Utang-piutang per orang",
    text: "Siapa pinjam berapa, sudah dicicil berapa, lunas atau belum. Terbaca dari transfer biasa.",
  },
  {
    icon: Gem,
    color: "bg-sun",
    title: "Investasi per pembelian",
    text: "Unit, harga beli, nilai pasar, untung atau rugi. Bisa untuk reksa dana yang unitnya baru jelas besok.",
  },
  {
    icon: Banknote,
    color: "bg-mint",
    title: "Valas",
    text: "Simpan dolar atau mata uang lain dan lihat nilainya dalam rupiah.",
  },
  {
    icon: HandHelping,
    color: "bg-coral",
    title: "Dana titipan",
    text: "Uang orang lain yang ikut di kasmu dicatat terpisah, jadi saldomu sendiri tetap jujur.",
  },
  {
    icon: ChartPie,
    color: "bg-sky",
    title: "Laporan",
    text: "Arus kas per bulan dan pengeluaran per kategori, dalam grafik yang mudah dibaca.",
  },
];

const HIGHLIGHTS: { icon: LucideIcon; color: string; title: string; text: string }[] = [
  { icon: HardDrive, color: "bg-sky", title: "Data di perangkatmu", text: "Tersimpan lokal, jalan tanpa internet" },
  { icon: RefreshCw, color: "bg-grape", title: "Sinkron laptop dan HP", text: "Lewat server milikmu sendiri" },
  { icon: Sparkles, color: "bg-coral", title: "Bisa ditanya lewat AI", text: "Terhubung ke Claude lewat MCP" },
  { icon: BadgeCheck, color: "bg-mint", title: "Gratis dan open source", text: "Lisensi MIT, tanpa langganan" },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      {/* Ikon yang sama dengan aplikasi desktop dan Android. Alas putih di footer supaya kotak navy-nya tetap terlihat di latar gelap. */}
      <Image src={appIcon} alt="" className={`size-10 shrink-0 ${light ? "rounded-[13px] bg-white p-1" : ""}`} />
      <b className={`text-lg font-extrabold tracking-tight whitespace-nowrap ${light ? "text-white" : ""}`}>{SITE_NAME}</b>
    </span>
  );
}

function Pill({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold ${className}`}>
      {children}
    </span>
  );
}

function Nav() {
  return (
    <header className="mx-auto flex max-w-[1296px] items-center justify-between px-5 py-4 md:px-8 md:py-6">
      <Logo />
      <nav className="hidden gap-7 font-semibold whitespace-nowrap lg:flex">
        <a href="#fitur" className="hover:text-grape">Fitur</a>
        <a href="#sinkron" className="hover:text-grape">Sinkron</a>
        <a href="#asisten-ai" className="hover:text-grape">Asisten AI</a>
        <a href="#unduh" className="hover:text-grape">Unduh</a>
      </nav>
      <div className="flex items-center gap-3">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-2 rounded-full bg-white px-[18px] py-2.5 font-bold whitespace-nowrap sm:inline-flex"
        >
          <GithubMark /> GitHub
        </a>
        <a href="#unduh" className="inline-flex items-center gap-2 rounded-full bg-coral px-5 py-2.5 font-bold whitespace-nowrap text-white">
          <Download className="size-4" /> Unduh gratis
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-[1296px] items-center gap-10 overflow-x-clip px-5 pt-6 pb-16 md:px-8 lg:grid-cols-[480px_1fr] lg:pb-24">
      <div>
        <Pill className="bg-white text-grape">
          <Heart className="size-3.5" /> Gratis · open source (MIT)
        </Pill>
        <h1 className="mt-5 text-[40px] leading-[1.05] font-extrabold tracking-tight md:text-6xl">
          Semua kantong uangmu, rapi di satu tempat.
        </h1>
        <p className="mt-4 text-base text-muted md:text-lg">
          Aplikasi pencatat keuangan pribadi untuk transaksi, utang-piutang, investasi, dan valas. Di laptop dan HP Android, datanya tersimpan di perangkatmu sendiri.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <HeroDownloadButton />
          <a href="#unduh" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-bold whitespace-nowrap">
            Platform lain <ChevronDown className="size-4" />
          </a>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
          {PLATFORMS.map((p) => {
            const Icon = PLATFORM_ICON[p.id];
            return (
              <span key={p.id} className="flex items-center gap-1.5">
                <Icon className="size-4" /> {p.name}
                {!p.href && " (segera)"}
              </span>
            );
          })}
        </div>
      </div>

      {/* Desktop: jendela aplikasi + HP + kantong melayang. HP saja di layar kecil.
          Kedua kantong melayang di ruang kosong di atas jendela, jadi tidak
          menutupi isi tangkapan layar (tab Beranda dan lainnya). */}
      <div data-nosnippet className="relative hidden h-[800px] lg:block">
        <DesktopPreview className="absolute w-[760px]" style={{ top: 100, left: 0 }} />
        <PhonePreview className="absolute" style={{ top: 260, right: -16 }} />
        <PocketCard pocket={POCKETS[2]} className="absolute w-[190px] -rotate-[8deg]" style={{ top: -10, left: -24 }} />
        <PocketCard
          pocket={{ ...POCKETS[1], name: "Tabungan", icon: PiggyBank }}
          className="absolute w-[180px] rotate-6"
          style={{ top: -18, right: 32 }}
        />
      </div>
      <div className="relative text-center lg:hidden">
        <PhonePreview />
      </div>
    </section>
  );
}

function Highlights() {
  return (
    <section className="border-y border-line bg-white">
      <div className="mx-auto grid max-w-[1296px] gap-5 px-5 py-6 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="flex items-center gap-3">
            <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-[14px] text-white ${h.color}`}>
              <h.icon className="size-5" />
            </span>
            <div>
              <b>{h.title}</b>
              <div className="text-[13.5px] text-muted">{h.text}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionTitle({ pill, pillClass, title, lead, center }: { pill: React.ReactNode; pillClass: string; title: React.ReactNode; lead?: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      <Pill className={pillClass}>{pill}</Pill>
      <h2 className="mt-3.5 text-3xl leading-[1.1] font-extrabold tracking-tight md:text-[44px]">{title}</h2>
      {lead && <p className="mt-3 text-base text-muted md:text-lg">{lead}</p>}
    </div>
  );
}

function Features() {
  return (
    <section id="fitur" className="mx-auto max-w-[1296px] scroll-mt-6 px-5 py-16 md:px-8 md:py-20">
      <SectionTitle
        center
        pill="Fitur"
        pillClass="bg-white text-coral"
        title="Lebih dari sekadar catat masuk dan keluar"
        lead="Tiap jenis uang punya kantongnya sendiri, dengan aturan yang pas."
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 md:mt-11 lg:grid-cols-3 lg:gap-5">
        {FEATURES.map((f) => (
          <div key={f.title} className={`pocket rounded-[28px] p-6 text-white lg:h-[250px] ${f.color}`}>
            <div className="relative flex items-center gap-3.5 lg:block">
              <span className="flex size-[46px] shrink-0 items-center justify-center rounded-[15px] bg-white/25">
                <f.icon className="size-[23px]" />
              </span>
              <h3 className="flex-1 text-[21px] font-extrabold tracking-tight lg:mt-14 lg:text-[23px]">{f.title}</h3>
            </div>
            <p className="relative mt-3 opacity-95 lg:mt-1.5">{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Debts() {
  return (
    <section className="mx-auto grid max-w-[1296px] items-center gap-10 px-5 pb-16 md:px-8 lg:grid-cols-[1fr_520px] lg:gap-16 lg:pb-20">
      <SectionTitle
        pill={
          <>
            <HandCoins className="size-3.5" /> Utang-piutang
          </>
        }
        pillClass="bg-[#fde4ef] text-pink"
        title={
          <>
            “Dimas masih pinjam berapa?”
            <br />
            Catatan utang-piutang langsung menjawab.
          </>
        }
        lead="Cukup pindahkan uang ke akun utang-piutang seperti biasa. Aplikasi mengenali arah transfernya, mencatat kontaknya, dan menghitung sisanya. Cicilan sebagian juga dihitung, piutang terlama dilunasi lebih dulu."
      />
      <div data-nosnippet className="rounded-3xl bg-white px-6 py-6 shadow-[0_20px_50px_rgba(46,43,95,0.10)]">
        <div className="flex items-center justify-between">
          <b className="text-[17px]">Piutang per orang</b>
          <span className="num text-[22px] font-extrabold">Rp1.246.000</span>
        </div>
        <DebtList />
      </div>
    </section>
  );
}

function Sync() {
  const nodes = [
    { icon: Monitor, color: "bg-sky", title: "Desktop", text: "Data lokal, tetap jalan tanpa internet" },
    { icon: Cloud, color: "bg-grape", title: "Server sinkron milikmu", text: "Cloudflare Worker yang kamu pasang sendiri" },
    { icon: Smartphone, color: "bg-mint", title: "Android", text: "Data lokal di HP" },
  ];
  return (
    <section id="sinkron" className="scroll-mt-6 bg-white">
      <div className="mx-auto grid max-w-[1296px] items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-[400px_1fr] lg:gap-12 lg:py-20">
        <SectionTitle
          pill={
            <>
              <RefreshCw className="size-3.5" /> Sinkron
            </>
          }
          pillClass="bg-[#e3f2fe] text-sky"
          title="Catat di HP, lihat di laptop."
          lead="Kedua aplikasi menyimpan data di perangkat masing-masing. Kalau kamu pasang server sinkron sendiri di Cloudflare, perubahan ikut terkirim ke perangkat lain, termasuk foto struk."
        />
        <div className="flex flex-col items-stretch gap-2 rounded-[32px] bg-background p-6 md:flex-row md:items-center md:p-10">
          {nodes.map((n, i) => (
            <Fragment key={n.title}>
              {i > 0 && <ArrowLeftRight className="mx-auto size-5 shrink-0 rotate-90 text-muted md:rotate-0" />}
              <div className="flex-1 rounded-[20px] border border-line bg-white p-4 text-center md:min-h-[150px]">
                <span className={`mx-auto flex size-11 items-center justify-center rounded-[14px] text-white ${n.color}`}>
                  <n.icon className="size-[22px]" />
                </span>
                <b className="mt-2 block">{n.title}</b>
                <div className="text-[13px] text-muted">{n.text}</div>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChatPreview() {
  return (
    <div aria-hidden data-nosnippet className="text-[13.5px]">
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-[18px] rounded-br-[4px] bg-grape px-3.5 py-2.5 text-white">
          Catat kopi 28 ribu pakai GoPay tadi pagi. Terus Dimas masih utang berapa?
        </div>
      </div>
      <div className="mt-2.5 mb-1.5 inline-flex items-center gap-1.5 rounded-[10px] bg-white/70 px-2.5 py-1.5 font-mono text-xs text-muted">
        <Wrench className="size-3" /> create_transaction · get_debt_summary
      </div>
      <div className="max-w-[88%] rounded-[18px] rounded-bl-[4px] border border-line bg-white px-3.5 py-3">
        Sudah kucatat: <b>Kopi Rp28.000</b> dari GoPay, kategori Makan &amp; minum.
        <br />
        Piutang <b>Dimas</b> tinggal <b>Rp750.000</b>, sudah dicicil 40%.
      </div>
    </div>
  );
}

function Assistant() {
  return (
    <section id="asisten-ai" className="mx-auto grid max-w-[1296px] scroll-mt-6 items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-[1fr_480px] lg:gap-16 lg:py-20">
      <div>
        <SectionTitle
          pill={
            <>
              <Sparkles className="size-3.5" /> Asisten AI
            </>
          }
          pillClass="bg-[#efeaff] text-grape"
          title="Tanya atau catat lewat obrolan."
          lead="Server MCP bawaan membuat Claude bisa membaca dan mencatat data keuanganmu: saldo, utang-piutang, investasi, sampai melihat isi foto struk. Kredensialnya milikmu sendiri."
        />
        <div className="mt-5 flex flex-wrap gap-2">
          {["Catat transaksi", "Cek saldo", "Rangkuman piutang", "Baca foto struk"].map((t) => (
            <Pill key={t} className="bg-white">
              {t}
            </Pill>
          ))}
        </div>
      </div>
      <div
        className="rounded-[32px] px-4 py-6 md:px-6 md:py-8"
        style={{ background: "linear-gradient(160deg, #efeaff, #ffe9e2)" }}
      >
        <ChatPreview />
      </div>
    </section>
  );
}

function Retailku() {
  return (
    <section className="mx-auto max-w-[1296px] px-5 md:px-8">
      <div className="relative flex flex-col gap-5 overflow-hidden rounded-[32px] bg-coral px-6 py-8 text-white md:flex-row md:items-center md:px-11 md:py-9">
        <div className="absolute -top-20 -right-10 size-[260px] rounded-full bg-white opacity-[0.12]" />
        <span className="relative flex size-[60px] shrink-0 items-center justify-center rounded-[18px] bg-white/25">
          <Store className="size-[30px]" />
        </span>
        <div className="relative">
          <h2 className="text-2xl font-extrabold tracking-tight md:text-[28px]">Punya warung yang pakai Retailku?</h2>
          <p className="mt-1 opacity-95 md:text-base">
            Arus kas toko bisa ditarik ke catatan pribadimu dari versi desktop, sudah dipilah per jenisnya.
          </p>
        </div>
      </div>
    </section>
  );
}

function Downloads() {
  return (
    <section id="unduh" className="mx-auto max-w-[1296px] scroll-mt-6 px-5 py-16 md:px-8 md:py-20 lg:pb-24">
      <SectionTitle
        center
        pill="Unduh"
        pillClass="bg-white text-mint"
        title="Pilih perangkatmu"
        lead="Gratis. Semua berkas diambil langsung dari GitHub Releases."
      />
      <div className="mt-10 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:gap-[18px]">
        {PLATFORMS.map((p) => {
          const Icon = PLATFORM_ICON[p.id];
          return (
            <div key={p.id} className={`pocket flex flex-col rounded-[28px] p-5 text-white md:h-[230px] md:p-6 ${p.color}`}>
              <span className="relative flex size-11 items-center justify-center rounded-[15px] bg-white/25">
                <Icon className="size-[22px]" />
              </span>
              <h3 className="relative mt-5 text-xl font-extrabold tracking-tight md:text-[23px]">{p.name}</h3>
              <p className="relative text-sm opacity-95 md:text-[15px]">{p.formats}</p>
              {p.href ? (
                <a
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative mt-4 inline-flex items-center gap-2 self-start rounded-full bg-white px-4 py-2.5 text-sm font-bold text-foreground md:mt-auto"
                >
                  <Download className="size-4" /> Unduh
                </a>
              ) : (
                <span className="relative mt-4 inline-flex items-center gap-2 self-start rounded-full bg-white/25 px-4 py-2.5 text-sm font-bold md:mt-auto">
                  Segera
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-center text-sm text-muted">
        <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
          Semua versi di GitHub Releases
        </a>
      </p>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto flex max-w-[1296px] flex-col gap-4 px-5 py-8 md:flex-row md:items-center md:justify-between md:px-8 md:py-10">
        <Logo light />
        <p className="opacity-75">
          Dibuat oleh Aqil untuk mencatat keuangannya sendiri, lalu dibagikan. Kode terbuka dengan lisensi MIT.
        </p>
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 opacity-85 hover:opacity-100">
          <GithubMark /> GitHub
        </a>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <main>
      <Nav />
      <Hero />
      <Highlights />
      <Features />
      <Debts />
      <Sync />
      <Assistant />
      <Retailku />
      <Downloads />
      <Footer />
    </main>
  );
}
