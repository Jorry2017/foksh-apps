// POST: validates auth + CSRF + Origin + full schema + image magic bytes,
// then commits data/apps.js, api/_catalog.js, and optional cover images in ONE atomic commit.
import { isGithubWriteConfigured, jsonResponse, requireAuthAndCsrf } from "../_auth.js";
import { commitAtomic } from "../_github.js";
import {
  serializeAppsJs,
  serializeCatalogJs,
  validateAppsAndCatalog,
  validateConfig,
  validateCoverUpload
} from "../_validate.js";

export async function POST(request) {
  const { error } = requireAuthAndCsrf(request);
  if (error) return error;

  if (!isGithubWriteConfigured()) {
    return jsonResponse({ error: "متغيّر GITHUB_TOKEN غير مهيّأ في Vercel." }, 503);
  }

  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "حجم البيانات كبير جداً أو الصيغة غير صالحة." }, 400);
  }

  try {
    const config = validateConfig(body.config);
    const uploads = Array.isArray(body.uploads) ? body.uploads.slice(0, 5) : [];
    const uploadedPaths = new Map();
    const binaryFiles = [];

    for (const u of uploads) {
      const validated = validateCoverUpload(u, u?.appId);
      if (validated) {
        uploadedPaths.set(String(u.appId).trim(), validated.path);
        binaryFiles.push(validated);
      }
    }

    const { apps, catalog } = validateAppsAndCatalog(body.apps, body.catalog, uploadedPaths);
    const commitMessageRaw = typeof body.commitMessage === "string" ? body.commitMessage.trim() : "";
    const commitMessage = (commitMessageRaw || "Update apps catalog via Admin Panel").slice(0, 120);
    const baseCommitSha = typeof body.baseCommitSha === "string" ? body.baseCommitSha.trim() : "";

    const files = [
      ...binaryFiles,
      { path: "data/apps.js", content: serializeAppsJs(config, apps), encoding: "utf8" },
      { path: "api/_catalog.js", content: serializeCatalogJs(catalog), encoding: "utf8" }
    ];

    const result = await commitAtomic({
      baseCommitSha,
      message: commitMessage,
      files
    });

    return jsonResponse({
      ok: true,
      commitSha: result.sha,
      uploadedCovers: Object.fromEntries(uploadedPaths.entries()),
      apps,
      catalog
    });
  } catch (err) {
    if (err && err.code === "CONFLICT") {
      return jsonResponse(
        { error: "تم تحديث المستودع من مكان آخر. اضغط تحديث البيانات ثم أعد الحفظ.", conflict: true },
        409
      );
    }
    const msg = err && err.message ? err.message : "فشل الحفظ والنشر.";
    console.error("Admin save failed", { error: msg });
    const status = msg.startsWith("GitHub API") ? 502 : 400;
    return jsonResponse({ error: status === 502 ? "تعذّر النشر إلى المستودع. تحقق من صلاحية GITHUB_TOKEN (Read & Write)." : msg }, status);
  }
}
