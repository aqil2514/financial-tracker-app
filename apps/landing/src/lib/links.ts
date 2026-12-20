export const REPO_URL = "https://github.com/aqil2514/financial-tracker-app";

// Semua berkas desktop diambil dari GitHub Releases. Sengaja ke halaman rilis
// terbaru (bukan nama berkas langsung) karena nama berkas ikut versi.
export const RELEASES_URL = `${REPO_URL}/releases/latest`;

export type Platform = {
  id: "windows" | "macos" | "linux" | "android";
  name: string;
  formats: string;
  color: string;
  /** null = belum tersedia di GitHub Releases (ditampilkan "Segera"). */
  href: string | null;
};

export const PLATFORMS: Platform[] = [
  { id: "windows", name: "Windows", formats: ".exe · .msi", color: "bg-sky", href: RELEASES_URL },
  { id: "macos", name: "macOS", formats: ".dmg (Apple Silicon)", color: "bg-navy", href: RELEASES_URL },
  { id: "linux", name: "Linux", formats: ".AppImage · .deb · .rpm", color: "bg-sun", href: RELEASES_URL },
  // APK Android baru dibangun lewat GitHub Actions (artifact), belum dilampirkan
  // ke GitHub Releases. Ganti href ke RELEASES_URL setelah APK ikut dirilis.
  { id: "android", name: "Android", formats: ".apk", color: "bg-mint", href: null },
];
