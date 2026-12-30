// Strict server-side validation, magic-byte image checks & deterministic file serializers.
import { RELEASE_OWNER, RELEASE_REPO, RELEASE_TAG } from "./_catalog.js";

const ID_RE = /^[a-z0-9][a-z0-9-]{1,48}$/;
const PLATFORMS = new Set(["access", "windows", "android", "custom"]);
const SPANS = new Set(["span-12", "span-7", "span-6", "span-5"]);
const STATUS_TYPES = new Set(["ready", "soon"]);
const COVER_PATH_RE = /^assets\/apps\/[a-z0-9][a-z0-9-]{0,60}\.(png|jpg|jpeg|webp)$/;
const TAG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
const MAX_APPS = 150;
const MAX_DOWNLOADS_PER_APP = 10;
const MAX_IMAGE_BYTES = 2800000; // ~2.8 MB decoded (~3.7 MB base64 < Vercel 4.5 MB limit)

function cleanText(val, maxLen = 400) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function cleanAssetName(name) {
  const s = cleanText(name, 140);
  if (!s || s.includes("/") || s.includes("\\") || s.includes("..") || /[\r\n"<>|?*]/.test(s)) {
    throw new Error(`اسم ملف غير صالح: ${s}`);
  }
  return s;
}

function cleanFilename(name, fallback) {
  const s = cleanText(name || fallback, 140).replace(/[\r\n"\\\/]/g, "");
  if (!s || s.includes("..")) throw new Error("اسم التحميل غير صالح.");
  return s;
}

export function validateCoverUpload(coverUpload, appId) {
  if (!coverUpload) return null;
  if (typeof coverUpload !== "object") throw new Error("بيانات الصورة غير صالحة.");
  const targetId = cleanText(appId, 50);
  if (!ID_RE.test(targetId)) throw new Error("معرّف التطبيق غير صالح للصورة.");

  const dataUrl = String(coverUpload.dataUrl || "");
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("صيغة الصورة غير مدعومة. المسموح: PNG أو JPG أو WebP فقط.");

  const mime = m[1];
  const rawBase64 = m[2];
  const buf = Buffer.from(rawBase64, "base64");
  if (buf.length < 32 || buf.length > MAX_IMAGE_BYTES) {
    throw new Error("حجم الصورة يجب أن يكون أقل من 2.8 MB.");
  }

  // Magic-byte verification — never trust declared MIME alone
  let ext = "";
  if (mime === "image/png" && buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
    ext = "png";
  } else if (mime === "image/jpeg" && buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    ext = "jpg";
  } else if (mime === "image/webp" && buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    ext = "webp";
  } else {
    throw new Error("محتوى الصورة لا يطابق صيغتها الفعلية.");
  }

  const relPath = `assets/apps/${targetId}.${ext}`;
  return {
    path: relPath,
    content: buf.toString("base64"),
    encoding: "base64"
  };
}

export function validateConfig(raw) {
  if (!raw || typeof raw !== "object") throw new Error("إعدادات الموقع غير صالحة.");
  const whatsapp = String(raw.whatsapp || "").replace(/\D/g, "").slice(0, 18);
  if (whatsapp.length < 8) throw new Error("رقم واتساب غير صالح.");
  return {
    brandName: cleanText(raw.brandName || "Foksh", 40) || "Foksh",
    brandMark: cleanText(raw.brandMark || "𝔉𝔒𝔎𝔖ℌ", 40) || "𝔉𝔒𝔎𝔖ℌ",
    whatsapp,
    whatsappDisplay: cleanText(raw.whatsappDisplay || `+${whatsapp}`, 32),
    defaultLang: "ar",
    year: /^\d{4}$/.test(String(raw.year || "")) ? String(raw.year) : "2026"
  };
}

export function validateAppsAndCatalog(rawApps, rawCatalog, uploadedCoverPaths = new Map()) {
  if (!Array.isArray(rawApps)) throw new Error("قائمة التطبيقات يجب أن تكون مصفوفة.");
  if (rawApps.length > MAX_APPS) throw new Error(`الحد الأقصى هو ${MAX_APPS} تطبيقاً.`);

  const seenIds = new Set();
  const cleanApps = [];
  const cleanCatalog = {};

  for (const item of rawApps) {
    if (!item || typeof item !== "object") throw new Error("بيانات تطبيق غير صالحة.");
    const id = cleanText(item.id, 50);
    if (!ID_RE.test(id)) throw new Error(`معرّف غير صالح "${id}" (استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطة فقط).`);
    if (seenIds.has(id)) throw new Error(`معرّف مكرر: ${id}`);
    seenIds.add(id);

    const platform = cleanText(item.platform, 20);
    if (!PLATFORMS.has(platform)) throw new Error(`منصة غير صالحة للتطبيق: ${id}`);

    const span = SPANS.has(item.span) ? item.span : "span-6";
    const statusType = STATUS_TYPES.has(item.statusType) ? item.statusType : "ready";
    const title = cleanText(item.title, 120);
    if (!title) throw new Error(`عنوان التطبيق مطلوب للمعرّف: ${id}`);

    const uploadedCover = uploadedCoverPaths.get(id);
    const cover = uploadedCover || cleanText(item.cover, 120);
    if (!COVER_PATH_RE.test(cover)) {
      throw new Error(`مسار صورة الغلاف غير صالح للتطبيق "${id}". يجب أن يكون داخل assets/apps/.`);
    }

    const rawCatList = rawCatalog && Array.isArray(rawCatalog[id]) ? rawCatalog[id] : [];
    const rawDlLabels = Array.isArray(item.downloads) ? item.downloads : [];
    if (rawCatList.length > MAX_DOWNLOADS_PER_APP) {
      throw new Error(`تجاوزت الحد الأقصى لملفات التحميل (${MAX_DOWNLOADS_PER_APP}) في: ${id}`);
    }

    const catEntries = [];
    const appDownloads = [];
    for (let i = 0; i < rawCatList.length; i += 1) {
      const ce = rawCatList[i];
      if (!ce || typeof ce !== "object") continue;
      const asset = cleanAssetName(ce.asset);
      const filename = cleanFilename(ce.filename, asset);
      const tag = cleanText(ce.tag || RELEASE_TAG, 40) || RELEASE_TAG;
      if (!TAG_RE.test(tag)) throw new Error(`اسم Release Tag غير صالح: ${tag}`);
      catEntries.push({ asset, filename, tag });

      const lblObj = rawDlLabels[i] || {};
      appDownloads.push({
        label: cleanText(lblObj.label || "تحميل مباشر", 60) || "تحميل مباشر",
        url: `/api/download?id=${id}&f=${catEntries.length - 1}`
      });
    }

    const specs = item.specs && typeof item.specs === "object" ? item.specs : {};
    const features = (Array.isArray(item.features) ? item.features : [])
      .map((f) => cleanText(f, 220))
      .filter(Boolean)
      .slice(0, 20);

    const walkthrough = (Array.isArray(item.walkthrough) ? item.walkthrough : [])
      .slice(0, 12)
      .map((m, idx) => ({
        num: cleanText(m?.num || String(idx + 1).padStart(2, "0"), 10),
        title: cleanText(m?.title, 120),
        desc: cleanText(m?.desc, 400),
        points: (Array.isArray(m?.points) ? m.points : [])
          .map((pt) => cleanText(pt, 200))
          .filter(Boolean)
          .slice(0, 10)
      }))
      .filter((m) => m.title || m.desc);

    const gallery = (Array.isArray(item.gallery) ? item.gallery : [])
      .slice(0, 12)
      .map((g) => {
        const gSrc = cleanText(g?.src, 120);
        if (!COVER_PATH_RE.test(gSrc)) return null;
        return { src: gSrc, caption: cleanText(g?.caption, 180) };
      })
      .filter(Boolean);

    if (!gallery.length) {
      gallery.push({ src: cover, caption: title });
    } else if (uploadedCover) {
      gallery[0] = { src: cover, caption: gallery[0].caption || title };
    }

    cleanApps.push({
      id,
      span,
      platform,
      status: cleanText(item.status || (statusType === "ready" ? "متاح الآن" : "قريباً"), 40),
      statusType,
      version: cleanText(item.version || "2026", 30),
      license: cleanText(item.license || "", 50),
      title,
      summary: cleanText(item.summary, 420),
      cover,
      downloads: appDownloads,
      demoNote: cleanText(item.demoNote, 320),
      specs: {
        os: cleanText(specs.os, 80),
        runtime: cleanText(specs.runtime, 120),
        fileType: cleanText(specs.fileType, 50),
        size: cleanText(specs.size, 60),
        updated: cleanText(specs.updated, 30)
      },
      features,
      walkthrough,
      gallery,
      whatsappMessage: cleanText(item.whatsappMessage || `السلام عليكم، أستفسر عن ${title} من موقع Foksh.`, 260)
    });

    cleanCatalog[id] = catEntries;
  }

  return { apps: cleanApps, catalog: cleanCatalog };
}

export function serializeAppsJs(config, apps) {
  return [
    "/* Single source of truth for 𝔉𝔒𝔎𝔖ℌ site configuration & apps catalog.",
    " * Managed safely via the server-side Admin Panel.",
    " */",
    `window.FOKSH_CONFIG = ${JSON.stringify(config, null, 2)};`,
    "",
    `window.FOKSH_APPS = ${JSON.stringify(apps, null, 2)};`,
    ""
  ].join("\n");
}

export function serializeCatalogJs(catalog) {
  return [
    "// Server-only release catalog (underscore prefix keeps it private from Vercel routing).",
    '// Supports optional per-entry "tag" for multi-platform releases (Windows / Android / Access).',
    "// Never imported by frontend code. Supports optional process.env.GITHUB_TOKEN for private repos.",
    "",
    `export const RELEASE_OWNER = process.env.GITHUB_OWNER || ${JSON.stringify(RELEASE_OWNER)};`,
    `export const RELEASE_REPO = process.env.GITHUB_REPO || ${JSON.stringify(RELEASE_REPO)};`,
    `export const RELEASE_TAG = process.env.GITHUB_RELEASE_TAG || ${JSON.stringify(RELEASE_TAG)};`,
    "",
    `export const CATALOG = ${JSON.stringify(catalog, null, 2)};`,
    "",
    "export function publicDownloadUrl(assetName, tag) {",
    "  const safeTag = tag || RELEASE_TAG;",
    "  return `https://github.com/${RELEASE_OWNER}/${RELEASE_REPO}/releases/download/${encodeURIComponent(safeTag)}/${encodeURIComponent(assetName)}`;",
    "}",
    "",
    "export function releaseApiUrl(tag) {",
    "  const safeTag = tag || RELEASE_TAG;",
    "  return `https://api.github.com/repos/${RELEASE_OWNER}/${RELEASE_REPO}/releases/tags/${encodeURIComponent(safeTag)}`;",
    "}",
    "",
    "export function authHeaders(extra = {}) {",
    '  const headers = { "User-Agent": "foksh-apps-server", ...extra };',
    "  if (process.env.GITHUB_TOKEN) {",
    "    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;",
    "  }",
    "  return headers;",
    "}",
    ""
  ].join("\n");
}
