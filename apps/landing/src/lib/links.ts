export const REPO_URL = "https://github.com/aqil2514/kantong-warna";

// Semua berkas unduhan diambil dari GitHub Releases. Sengaja ke halaman rilis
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
  // APK dibangun lewat workflow terpisah, jadi harus dilampirkan manual ke
  // tiap rilis; kalau tidak, halaman rilis terbaru tidak memuat APK.
  { id: "android", name: "Android", formats: ".apk", color: "bg-mint", href: RELEASES_URL },
];
