// Streaming download proxy: masks real release URLs from browser HTML, JS, and Network tab.
// Supports public releases, multi-tag releases, and optional private repos via GITHUB_TOKEN.
import { CATALOG, RELEASE_TAG, authHeaders, publicDownloadUrl, releaseApiUrl } from "./_catalog.js";

function sanitizeFilename(name) {
  return String(name || "download").replace(/[\r\n"\\]/g, "").trim() || "download";
}

function resolveEntry(request) {
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  const rawIndex = url.searchParams.get("f") || "0";
  if (!Object.prototype.hasOwnProperty.call(CATALOG, id)) return null;
  if (!/^\d+$/.test(rawIndex)) return null;
  const idx = Number.parseInt(rawIndex, 10);
  const list = CATALOG[id];
  if (!Array.isArray(list) || idx < 0 || idx >= list.length) return null;
  const entry = list[idx];
  return { ...entry, tag: entry.tag || RELEASE_TAG };
}

async function fetchUpstream(entry, method) {
  if (process.env.GITHUB_TOKEN) {
    const metaRes = await fetch(releaseApiUrl(entry.tag), {
      headers: authHeaders({ Accept: "application/vnd.github+json" })
    });
    if (!metaRes.ok) {
      throw new Error(`release metadata failed: ${metaRes.status}`);
    }
    const meta = await metaRes.json();
    const asset = (meta.assets || []).find((a) => a && a.name === entry.asset);
    if (!asset || !asset.url) {
      return null;
    }
    return fetch(asset.url, {
      method,
      headers: authHeaders({ Accept: "application/octet-stream" }),
      redirect: "follow"
    });
  }
  return fetch(publicDownloadUrl(entry.asset, entry.tag), {
    method,
    headers: { "User-Agent": "foksh-apps-server" },
    redirect: "follow"
  });
}

function buildResponseHeaders(upstream, entry) {
  const safeName = sanitizeFilename(entry.filename);
  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") || "application/octet-stream");
  const len = upstream.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  headers.set("Content-Disposition", `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`);
  headers.set("Cache-Control", "no-store, private");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return headers;
}

export async function GET(request) {
  const entry = resolveEntry(request);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const upstream = await fetchUpstream(entry, "GET");
    if (!upstream || !upstream.ok || !upstream.body) {
      console.error("Download upstream error", { asset: entry.asset, tag: entry.tag, status: upstream?.status });
      return new Response("File temporarily unavailable", { status: 502 });
    }
    return new Response(upstream.body, {
      status: 200,
      headers: buildResponseHeaders(upstream, entry)
    });
  } catch (err) {
    console.error("Download proxy failed", { asset: entry.asset, tag: entry.tag, error: String(err) });
    return new Response("Download failed", { status: 502 });
  }
}

export async function HEAD(request) {
  const entry = resolveEntry(request);
  if (!entry) {
    return new Response(null, { status: 404 });
  }
  try {
    const upstream = await fetchUpstream(entry, "HEAD");
    if (!upstream || !upstream.ok) {
      return new Response(null, { status: 502 });
    }
    return new Response(null, {
      status: 200,
      headers: buildResponseHeaders(upstream, entry)
    });
  } catch (err) {
    console.error("Download HEAD failed", { asset: entry.asset, tag: entry.tag, error: String(err) });
    return new Response(null, { status: 502 });
  }
}
