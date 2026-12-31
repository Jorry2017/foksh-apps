// Same-origin visitor counter endpoint (no third-party URLs exposed to browser).
// Counts once per browser session from ANY page via POST; reads via GET.
// Automatically uses Upstash Redis if UPSTASH_REDIS_REST_URL & TOKEN are set,
// otherwise falls back to Abacus (free, zero-config persistent integer store).

const NAMESPACE = process.env.VISITS_NAMESPACE || "foksh-vercel-app-962";
const KEY = process.env.VISITS_KEY || "total-visits";
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|preview|curl|wget|python-urllib|headless/i;

function isBot(request) {
  const ua = request.headers.get("user-agent") || "";
  return !ua || BOT_RE.test(ua);
}

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function redisUrl() {
  return (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
}

function redisToken() {
  return (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
}

async function upstashCall(path) {
  const base = redisUrl();
  const token = redisToken();
  const res = await fetch(`${base}/${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(`Upstash failed: ${res.status}`);
  const data = await res.json();
  return Number(data.result || 0);
}

async function readCount() {
  if (redisUrl() && redisToken()) {
    return upstashCall(`get/${encodeURIComponent(KEY)}`);
  }
  const res = await fetch(
    `https://abacus.jasoncameron.dev/get/${encodeURIComponent(NAMESPACE)}/${encodeURIComponent(KEY)}`,
    { headers: { "User-Agent": "foksh-apps-server" } }
  );
  if (res.status === 404) return 0;
  if (!res.ok) throw new Error(`Counter GET failed: ${res.status}`);
  const data = await res.json();
  return Number(data.value || 0);
}

async function incrementCount() {
  if (redisUrl() && redisToken()) {
    return upstashCall(`incr/${encodeURIComponent(KEY)}`);
  }
  const res = await fetch(
    `https://abacus.jasoncameron.dev/hit/${encodeURIComponent(NAMESPACE)}/${encodeURIComponent(KEY)}`,
    { headers: { "User-Agent": "foksh-apps-server" } }
  );
  if (!res.ok) throw new Error(`Counter HIT failed: ${res.status}`);
  const data = await res.json();
  return Number(data.value || 0);
}

export async function GET() {
  try {
    const count = await readCount();
    return Response.json(
      { count },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
  } catch (err) {
    console.error("Visits GET failed", { error: String(err) });
    return Response.json({ count: null }, { status: 502 });
  }
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const count = isBot(request) ? await readCount() : await incrementCount();
    return Response.json(
      { count },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
  } catch (err) {
    console.error("Visits POST failed", { error: String(err) });
    return Response.json({ count: null }, { status: 502 });
  }
}
