export const REPO_URL = "https://github.com/aqil2514/kantong-warna";

// Semua berkas unduhan diambil dari GitHub Releases. Desktop menuju halaman
// rilis terbaru karena nama berkasnya ikut versi.
export const RELEASES_URL = `${REPO_URL}/releases/latest`;

// Nama APK tidak berubah antar versi (diatur workflow rilis), jadi bisa
// ditautkan langsung.
export const ANDROID_APK_URL = `${REPO_URL}/releases/latest/download/Kantong.Warna_android.apk`;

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
  { id: "android", name: "Android", formats: ".apk", color: "bg-mint", href: ANDROID_APK_URL },
];
