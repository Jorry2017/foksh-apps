// GET: reads live state (config, apps, catalog, head commit SHA) directly from GitHub main branch.
import { getSession, isGithubWriteConfigured, jsonResponse } from "../_auth.js";
import { getFileTextAtRef, getHeadRef, parseAppsJs, parseCatalogJs } from "../_github.js";
import { RELEASE_TAG } from "../_catalog.js";

export async function GET(request) {
  const session = getSession(request);
  if (!session) return jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401);

  if (!isGithubWriteConfigured()) {
    return jsonResponse(
      { error: "أضف متغيّر GITHUB_TOKEN في إعدادات Vercel لتفعيل القراءة والحفظ المباشر." },
      503
    );
  }

  try {
    const commitSha = await getHeadRef();
    const [appsSrc, catalogSrc] = await Promise.all([
      getFileTextAtRef("data/apps.js", commitSha),
      getFileTextAtRef("api/_catalog.js", commitSha)
    ]);
    const { config, apps } = parseAppsJs(appsSrc);
    const catalog = parseCatalogJs(catalogSrc);

    return jsonResponse({
      commitSha,
      defaultTag: RELEASE_TAG,
      config,
      apps,
      catalog
    });
  } catch (err) {
    console.error("Admin state fetch failed", { error: String(err) });
    return jsonResponse({ error: "تعذّر قراءة بيانات المستودع. تحقق من صلاحية GITHUB_TOKEN." }, 502);
  }
}
