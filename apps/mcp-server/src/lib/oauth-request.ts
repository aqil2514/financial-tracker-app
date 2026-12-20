// Validasi permintaan otorisasi OAuth. Halaman otorisasi menerima token
// sinkron (akses penuh ke data), jadi tujuan redirect dibatasi ke klien yang
// dikenal. Registrasi klien tidak bisa dijadikan acuan: `/register` terbuka
// untuk siapa saja.

// Klien lain yang mau dipakai harus ditambahkan di sini.
const ALLOWED_REDIRECTS = [
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
];

// Klien lokal (Claude Code, dll.) memakai port acak di komputer sendiri.
const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export function isAllowedRedirectUri(value: string): boolean {
  if (ALLOWED_REDIRECTS.includes(value)) return true;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  return url.protocol === "http:" && LOOPBACK_HOSTS.includes(url.hostname) && !url.username && !url.password;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
