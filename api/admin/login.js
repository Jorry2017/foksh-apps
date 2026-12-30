// GET: returns current session status + CSRF token (never leaks secrets).
// POST: verifies password with scrypt + timingSafeEqual, sets HttpOnly SameSite=Strict cookie.
import {
  authDelay,
  clearLoginFailures,
  createSessionCookie,
  getSession,
  isAuthConfigured,
  isGithubWriteConfigured,
  isRateLimited,
  jsonResponse,
  recordLoginFailure,
  verifyPassword,
  verifySameOrigin
} from "../_auth.js";

export async function GET(request) {
  if (!isAuthConfigured()) {
    return jsonResponse({ authenticated: false, configured: false, githubReady: false }, 200);
  }
  const session = getSession(request);
  if (!session) {
    return jsonResponse({ authenticated: false, configured: true, githubReady: isGithubWriteConfigured() }, 200);
  }
  return jsonResponse({
    authenticated: true,
    configured: true,
    githubReady: isGithubWriteConfigured(),
    csrf: session.csrf,
    exp: session.exp
  }, 200);
}

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return jsonResponse({ error: "طلب مرفوض (مصدر غير موثوق)." }, 403);
  }
  if (!isAuthConfigured()) {
    return jsonResponse(
      { error: "لوحة التحكم غير مهيأة بعد. أضف ADMIN_PASSWORD_HASH و ADMIN_SESSION_SECRET في Vercel." },
      503
    );
  }
  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);
  }
  if (await isRateLimited(request)) {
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
    await authDelay(750);
    return jsonResponse({ error: "كلمة المرور غير صحيحة." }, 401);
  }

  await clearLoginFailures(request);
  const { cookie, csrf, exp } = createSessionCookie(request);
  return jsonResponse(
    {
      authenticated: true,
      csrf,
      exp,
      githubReady: isGithubWriteConfigured()
    },
    200,
    { "Set-Cookie": cookie }
  );
}
