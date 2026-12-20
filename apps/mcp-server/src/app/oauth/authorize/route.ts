import { escapeHtml, isAllowedRedirectUri } from "@/lib/oauth-request";
import { issueAuthCode } from "@/lib/oauth-store";
import { verifyWorkerToken } from "@/lib/worker-client";

type AuthorizeParams = {
  redirectUri: string;
  state: string;
  clientId: string;
  codeChallenge: string;
  codeChallengeMethod: string;
};

function renderForm(params: AuthorizeParams, error?: string): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hubungkan ke Kantong Warna</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 1rem; }
    .card { background: white; border-radius: 12px; padding: 2rem; width: 100%; max-width: 400px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
    h1 { font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; }
    p { font-size: 0.875rem; color: #666; margin-bottom: 1.5rem; }
    label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; }
    input { width: 100%; padding: 0.625rem 0.75rem; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.875rem; font-family: monospace; outline: none; }
    input:focus { border-color: #111; box-shadow: 0 0 0 2px rgba(0,0,0,0.08); }
    button { width: 100%; margin-top: 1rem; padding: 0.625rem; background: #111; color: white; border: none; border-radius: 8px; font-size: 0.875rem; font-weight: 500; cursor: pointer; }
    button:hover { background: #333; }
    .error { color: #dc2626; font-size: 0.8125rem; margin-top: 0.75rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hubungkan ke Kantong Warna</h1>
    <p>Masukkan token sinkronisasi (sama dengan yang dipakai di Settings aplikasi desktop) untuk melanjutkan.</p>
    <p>Akses akan diberikan ke <strong>${escapeHtml(new URL(params.redirectUri).host)}</strong>. Lanjutkan hanya kalau kamu sendiri yang memulai proses ini.</p>
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}">
      <input type="hidden" name="state" value="${escapeHtml(params.state)}">
      <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}">
      <label for="token">Token</label>
      <input type="password" id="token" name="token" placeholder="Tempel token di sini" required autofocus>
      <button type="submit">Hubungkan</button>
      ${error ? `<p class="error">${error}</p>` : ""}
    </form>
  </div>
</body>
</html>`;
}

function htmlResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
    },
  });
}

function readParams(source: URLSearchParams): AuthorizeParams {
  return {
    redirectUri: source.get("redirect_uri") ?? "",
    state: source.get("state") ?? "",
    clientId: source.get("client_id") ?? "",
    codeChallenge: source.get("code_challenge") ?? "",
    codeChallengeMethod: source.get("code_challenge_method") ?? "S256",
  };
}

// Sengaja tidak redirect saat menolak: tujuan yang tidak dikenal tidak boleh
// menerima apa pun.
function rejectReason(params: AuthorizeParams): string | null {
  if (!isAllowedRedirectUri(params.redirectUri)) return "Alamat tujuan (redirect_uri) tidak diizinkan.";
  if (!params.codeChallenge || params.codeChallengeMethod !== "S256") return "Permintaan harus memakai PKCE (S256).";
  return null;
}

export async function GET(req: Request) {
  const params = readParams(new URL(req.url).searchParams);
  const reason = rejectReason(params);
  if (reason) return new Response(reason, { status: 400 });

  return htmlResponse(renderForm(params));
}

// Token hanya diterima lewat body POST supaya tidak masuk URL, log server,
// atau riwayat browser.
export async function POST(req: Request) {
  const body = new URLSearchParams(await req.text());
  const params = readParams(body);
  const reason = rejectReason(params);
  if (reason) return new Response(reason, { status: 400 });

  const token = body.get("token");
  if (!token || !(await verifyWorkerToken(token))) {
    return htmlResponse(renderForm(params, "Token tidak valid. Coba lagi."), 401);
  }

  const code = issueAuthCode(token, params.codeChallenge);
  const redirect = new URL(params.redirectUri);
  redirect.searchParams.set("code", code);
  if (params.state) redirect.searchParams.set("state", params.state);

  // 303: browser pindah ke klien dengan GET, token di body tidak ikut terkirim.
  return Response.redirect(redirect.toString(), 303);
}
