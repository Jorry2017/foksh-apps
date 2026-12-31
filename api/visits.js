// Same-origin visitor counter endpoint (no third-party URLs exposed to browser).
// Counts once per browser session from ANY page via POST; reads via GET.
// Automatically uses Upstash Redis (via api/_redis.js) when configured and
// atomically seeds once from Abacus (SET NX, fallback 64) so zero visits are lost.
import { isRedisConfigured, redisCmd } from "./_redis.js";

const NAMESPACE = process.env.VISITS_NAMESPACE || "foksh-vercel-app-962";
const KEY = process.env.VISITS_KEY || "total-visits";
const FALLBACK_SEED = 64;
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

async function readAbacusCount() {
  const res = await fetch(
    `https://abacus.jasoncameron.dev/get/${encodeURIComponent(NAMESPACE)}/${encodeURIComponent(KEY)}`,
    { headers: { "User-Agent": "foksh-apps-server" } }
  );
  if (res.status === 404) return 0;
  if (!res.ok) throw new Error(`Counter GET failed: ${res.status}`);
  const data = await res.json();
  return Number(data.value || 0);
}

async function ensureRedisSeeded() {
  const existing = await redisCmd(["GET", KEY]);
  if (existing !== null && existing !== undefined) {
    return Number(existing);
  }
  let seed = FALLBACK_SEED;
  try {
    const abacus = await readAbacusCount();
    if (Number.isFinite(abacus) && abacus > seed) {
      seed = abacus;
    }
  } catch {
    // Keep FALLBACK_SEED when Abacus is unreachable.
  }
  await redisCmd(["SET", KEY, String(seed), "NX"]);
  const finalVal = await redisCmd(["GET", KEY]);
  return Number(finalVal || seed);
}

async function readCount() {
  if (isRedisConfigured()) {
    return ensureRedisSeeded();
  }
  return readAbacusCount();
}

async function incrementCount() {
  if (isRedisConfigured()) {
    await ensureRedisSeeded();
    return Number(await redisCmd(["INCR", KEY]));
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
