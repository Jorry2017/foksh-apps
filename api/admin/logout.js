// POST: clears admin session cookie securely (requires same-origin + CSRF if logged in).
import {
  clearSessionCookie,
  getSession,
  jsonResponse,
  verifySameOrigin
} from "../_auth.js";

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return jsonResponse({ error: "طلب مرفوض." }, 403);
  }
  const session = getSession(request);
  if (session) {
    const csrf = request.headers.get("x-csrf-token") || "";
    if (csrf && csrf !== session.csrf) {
      return jsonResponse({ error: "رمز الحماية غير صالح." }, 403);
    }
  }
  return jsonResponse({ authenticated: false }, 200, { "Set-Cookie": clearSessionCookie(request) });
}
