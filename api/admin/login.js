// GET: returns current session status + CSRF token (never leaks secrets).
// POST: verifies password with scrypt + timingSafeEqual, sets HttpOnly SameSite=Strict cookie.
import {
  authDelay,
  clearLoginFailures,
  clearSessionCookie,
  createSessionCookie,
  getSession,
  isAuthConfigured,
  isRateLimited,
  jsonResponse,
  recordLoginFailure,
  verifyPassword,
  verifySameOrigin
} from "../_auth.js";
import { logLoginAttempt } from "../_security.js";

function isLogoutRoute(request) {
  const url = new URL(request.url);
  return url.searchParams.get("action") === "logout" || url.pathname === "/api/admin/logout";
}

export async function GET(request) {
  if (isLogoutRoute(request)) {
    return jsonResponse({ error: "الطريقة غير مدعومة." }, 405);
  }
  if (!isAuthConfigured()) {
    return jsonResponse({ authenticated: false }, 200);
  }
  const session = getSession(request);
  if (!session) {
    return jsonResponse({ authenticated: false }, 200);
  }
  return jsonResponse({
    authenticated: true,
    csrf: session.csrf,
    exp: session.exp
  }, 200);
}

export async function POST(request) {
  if (isLogoutRoute(request)) {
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
  if (!verifySameOrigin(request)) {
    return jsonResponse({ error: "طلب مرفوض (مصدر غير موثوق)." }, 403);
  }
  if (!isAuthConfigured()) {
    console.error("Admin auth not configured", {
      hasSessionSecret: typeof process.env.ADMIN_SESSION_SECRET === "string" && process.env.ADMIN_SESSION_SECRET.length >= 32,
      sessionSecretLen: typeof process.env.ADMIN_SESSION_SECRET === "string" ? process.env.ADMIN_SESSION_SECRET.length : 0,
      hasPasswordHash: Boolean(process.env.ADMIN_PASSWORD_HASH),
      hasGithubToken: Boolean(process.env.GITHUB_TOKEN),
      vercelEnv: process.env.VERCEL_ENV || "unknown"
    });
    return jsonResponse({ error: "الخدمة غير متاحة مؤقتاً." }, 503);
  }
  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);
  }
  if (await isRateLimited(request)) {
    await logLoginAttempt("rate_limited", request);
    return jsonResponse({ error: "تم تجاوز عدد المحاولات المسموح. انتظر 15 دقيقة وحاول مجدداً." }, 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "بيانات غير صالحة." }, 400);
  }

  const password = body && typeof body.password === "string" ? body.password : "";
  const ok = verifyPassword(password);
  if (!ok) {
    await recordLoginFailure(request);
    await logLoginAttempt("failed", request);
    await authDelay(750);
    return jsonResponse({ error: "كلمة المرور غير صحيحة." }, 401);
  }

  await clearLoginFailures(request);
  await logLoginAttempt("success", request);
  const { cookie, csrf, exp } = createSessionCookie(request);
  return jsonResponse(
    {
      authenticated: true,
      csrf,
      exp
    },
    200,
    { "Set-Cookie": cookie }
  );
}
