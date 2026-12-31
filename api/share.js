// Dynamic Open Graph / Twitter Card renderer for social crawlers (WhatsApp, Telegram, Facebook, X, etc.)
// Served via vercel.json rewrite when a crawler requests /app.html?id=... or anyone opens /share/<id>.
import { parseAppsJs } from "./_github.js";

const BOT_RE = /WhatsApp|facebookexternalhit|Facebot|TelegramBot|Twitterbot|LinkedInBot|Discordbot|Slackbot|vkShare|Pinterest|SkypeUriPreview|Googlebot|bingbot|Applebot/i;

function esc(val) {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getOrigin(request) {
  const url = new URL(request.url);
  const proto = (request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host).split(",")[0].trim();
  return `${proto}://${host}`;
}

async function loadApps(origin) {
  const res = await fetch(`${origin}/data/apps.js`, {
    headers: { "User-Agent": "foksh-og-renderer" }
  });
  if (!res.ok) throw new Error(`Failed loading catalog: ${res.status}`);
  const src = await res.text();
  return parseAppsJs(src);
}

export async function GET(request) {
  const url = new URL(request.url);
  const origin = getOrigin(request);
  const rawId = (url.searchParams.get("id") || "").trim();
  const safeId = /^[a-z0-9][a-z0-9-]{0,48}$/.test(rawId) ? rawId : "";
  const ua = request.headers.get("user-agent") || "";
  const isBot = BOT_RE.test(ua);
  const isShareRoute = url.pathname.startsWith("/share/") || url.searchParams.get("from") === "share";

  const targetUrl = safeId
    ? `${origin}/app.html?id=${encodeURIComponent(safeId)}`
    : `${origin}/browse.html`;

  // Humans opening /share/<id> directly go straight to the full app page.
  if (isShareRoute && !isBot) {
    return Response.redirect(targetUrl, 302);
  }

  let title = "𝔉𝔒𝔎𝔖ℌ";
  let description = "استكشف ما تحتاجه من تطبيقات تتعلق بـ آكسيس، ويندوز، أندرويد بهوية بصرية جذابة";
  let image = `${origin}/assets/hero-stage.jpg`;

  try {
    const { apps } = await loadApps(origin);
    const app = safeId ? apps.find((a) => a && a.id === safeId) : null;
    if (app) {
      title = `${app.title} — 𝔉𝔒𝔎𝔖ℌ`;
      description = app.summary || description;
      if (app.cover && /^assets\/[A-Za-z0-9/_-]+\.(png|jpg|jpeg|webp)$/i.test(app.cover)) {
        image = `${origin}/${app.cover}`;
      }
    }
  } catch (err) {
    console.error("OG share load failed", { id: safeId, error: String(err) });
  }

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="𝔉𝔒𝔎𝔖ℌ">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${esc(image)}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="720">
  <meta property="og:url" content="${esc(targetUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(image)}">
  <link rel="canonical" href="${esc(targetUrl)}">
</head>
<body>
  <p><a href="${esc(targetUrl)}">${esc(title)}</a></p>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
