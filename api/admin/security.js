// Protected admin security audit endpoint: login attempts (max 200) & IP blocklist.
import { getSession, jsonResponse, requireAuthAndCsrf } from "../_auth.js";
import { isRedisConfigured } from "../_redis.js";
import { blockIp, clearLoginLogs, getLoginLogs, listBlockedIps, unblockIp } from "../_security.js";

export async function GET(request) {
  const session = getSession(request);
  if (!session) return jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401);
  if (!isRedisConfigured()) {
    return jsonResponse({ unavailable: true, logs: [], blocked: [] }, 200);
  }
  try {
    const [logs, blocked] = await Promise.all([getLoginLogs(), listBlockedIps()]);
    return jsonResponse({ logs, blocked });
  } catch (err) {
    console.error("Admin security GET failed", { error: String(err) });
    return jsonResponse({ error: "تعذّر تحميل سجل الأمان حالياً." }, 502);
  }
}

export async function POST(request) {
  const { error } = requireAuthAndCsrf(request);
  if (error) return error;
  if (!isRedisConfigured()) {
    return jsonResponse({ error: "الخدمة غير متاحة مؤقتاً." }, 503);
  }

  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "بيانات غير صالحة." }, 400);
  }

  const action = String(body?.action || "");
  try {
    if (action === "clear_logs") {
      await clearLoginLogs();
      return jsonResponse({ ok: true });
    }
    if (action === "unblock") {
      await unblockIp(body?.id);
      return jsonResponse({ ok: true });
    }
    if (action === "block") {
      const record = await blockIp(body?.ip, {
        country: body?.country,
        city: body?.city,
        reason: body?.reason || "حظر يدوي"
      });
      return jsonResponse({ ok: true, blocked: record });
    }
    return jsonResponse({ error: "إجراء غير صالح." }, 400);
  } catch (err) {
    const msg = err && err.message ? err.message : "تعذّر تنفيذ الإجراء.";
    console.error("Admin security POST failed", { action, error: msg });
    return jsonResponse({ error: msg }, 400);
  }
}
