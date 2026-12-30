// GET: lists GitHub Release tags and downloadable assets (admin-only).
import { getSession, isGithubWriteConfigured, jsonResponse } from "../_auth.js";
import { listReleases } from "../_github.js";

export async function GET(request) {
  const session = getSession(request);
  if (!session) return jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401);
  if (!isGithubWriteConfigured()) {
    return jsonResponse({ error: "متغيّر GITHUB_TOKEN غير مهيّأ في Vercel." }, 503);
  }

  try {
    const releases = await listReleases();
    return jsonResponse({ releases });
  } catch (err) {
    console.error("Admin releases fetch failed", { error: String(err) });
    return jsonResponse({ error: "تعذّر قراءة قائمة الإصدارات (Releases)." }, 502);
  }
}
