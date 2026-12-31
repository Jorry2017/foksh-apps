// Server-only authentication, HMAC-signed cookie sessions, CSRF & rate-limit guards.
import crypto from "node:crypto";

const SESSION_TTL_SEC = 12 * 60 * 60; // 12 hours
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW_SEC = 15 * 60; // 15 minutes
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

// Best-effort in-process limiter for warm instances; Upstash Redis handles distributed limiting when configured.
const memFailures = new Map();

function isSecureRequest(request) {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return true;
  }
}

function cookieName(request) {
  return isSecureRequest(request) ? "__Host-foksh_admin" : "foksh_admin";
}

export function adminHeaders(extra = {}) {
  return {
    "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    ...extra
  };
}

export function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return Response.json(payload, { status, headers: adminHeaders(extraHeaders) });
}

export function isAuthConfigured() {
  const hasSecret = typeof process.env.ADMIN_SESSION_SECRET === "string" && process.env.ADMIN_SESSION_SECRET.length >= 32;
  const hasPw = Boolean(process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD);
  return hasSecret && hasPw;
}

export function isGithubWriteConfigured() {
  return Boolean(process.env.GITHUB_TOKEN);
}

function b64urlEncode(buf) {
  return Buffer.from(buf).toString("base64url");
}

function b64urlDecode(str) {
  return Buffer.from(str, "base64url");
}

function safeEqualText(a, b) {
  const ba = Buffer.from(String(a || ""), "utf8");
  const bb = Buffer.from(String(b || ""), "utf8");
  if (ba.length !== bb.length) {
    // Burn comparable time before returning false
    crypto.timingSafeEqual(crypto.createHash("sha256").update(ba).digest(), crypto.createHash("sha256").update(bb).digest());
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

function safeEqualBuf(a, b) {
  if (!Buffer.isBuffer(a) || !Buffer.isBuffer(b) || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyPassword(password) {
  if (typeof password !== "string" || password.length === 0 || password.length > 256) return false;

  const storedHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();
  if (storedHash) {
    // Expected format: scrypt$<salt_hex>$<hash_hex>
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    try {
      const salt = Buffer.from(parts[1], "hex");
      const expected = Buffer.from(parts[2], "hex");
      if (salt.length < 8 || expected.length !== 32) return false;
      const derived = crypto.scryptSync(password, salt, expected.length, SCRYPT_PARAMS);
      return safeEqualBuf(derived, expected);
    } catch {
      return false;
    }
  }

  const fallbackPw = process.env.ADMIN_PASSWORD || "";
  if (!fallbackPw) return false;
  const h1 = crypto.createHash("sha256").update(password, "utf8").digest();
  const h2 = crypto.createHash("sha256").update(fallbackPw, "utf8").digest();
  return safeEqualBuf(h1, h2);
}

function signToken(dataB64) {
  return crypto
    .createHmac("sha256", process.env.ADMIN_SESSION_SECRET)
    .update(dataB64)
    .digest("base64url");
}

export function createSessionCookie(request) {
  const now = Math.floor(Date.now() / 1000);
  const csrf = crypto.randomBytes(24).toString("base64url");
  const payload = {
    sub: "admin",
    iat: now,
    exp: now + SESSION_TTL_SEC,
    jti: crypto.randomBytes(12).toString("hex"),
    csrf
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = signToken(body);
  const token = `${body}.${sig}`;
  const secure = isSecureRequest(request) ? "; Secure" : "";
  const cookie = `${cookieName(request)}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SEC}${secure}`;
  return { cookie, csrf, exp: payload.exp };
}

export function clearSessionCookie(request) {
  const secure = isSecureRequest(request) ? "; Secure" : "";
  return `${cookieName(request)}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

function parseCookieHeader(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) return part.slice(eq + 1).trim();
  }
  return "";
}

export function getSession(request) {
  if (!isAuthConfigured()) return null;
  const raw = parseCookieHeader(request, cookieName(request));
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot === -1 || raw.indexOf(".", dot + 1) !== -1) return null;
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!body || !sig) return null;

  const expectedSig = signToken(body);
  if (!safeEqualText(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(b64urlDecode(body).toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    if (!payload || payload.sub !== "admin") return null;
    if (typeof payload.exp !== "number" || payload.exp <= now) return null;
    if (typeof payload.csrf !== "string" || payload.csrf.length < 16) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifySameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    const hostHeader = (request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host).split(",")[0].trim();
    return origUrl.host === hostHeader;
  } catch {
    return false;
  }
}

export function requireAuthAndCsrf(request) {
  const session = getSession(request);
  if (!session) return { error: jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401) };
  if (!verifySameOrigin(request)) {
    return { error: jsonResponse({ error: "طلب مرفوض (مصدر غير موثوق)." }, 403) };
  }
  const csrfHeader = request.headers.get("x-csrf-token") || "";
  if (!csrfHeader || !safeEqualText(csrfHeader, session.csrf)) {
    return { error: jsonResponse({ error: "رمز الحماية غير صالح، حدّث الصفحة." }, 403) };
  }
  return { session };
}

function clientRateKey(request) {
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const secret = process.env.ADMIN_SESSION_SECRET || "foksh";
  return `foksh_admin_rl:${crypto.createHmac("sha256", secret).update(ip).digest("hex").slice(0, 24)}`;
}

function upstashUrl() {
  return (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
}

function upstashToken() {
  return (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
}

async function upstashCmd(parts) {
  const base = upstashUrl();
  const res = await fetch(`${base}/${parts.map((p) => encodeURIComponent(String(p))).join("/")}`, {
    headers: { Authorization: `Bearer ${upstashToken()}` }
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return res.json();
}

export async function isRateLimited(request) {
  const key = clientRateKey(request);
  if (upstashUrl() && upstashToken()) {
    try {
      const data = await upstashCmd(["get", key]);
      return Number(data.result || 0) >= LOGIN_MAX_FAILS;
    } catch {
      // fall through to memory check
    }
  }
  const entry = memFailures.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    memFailures.delete(key);
    return false;
  }
  return entry.count >= LOGIN_MAX_FAILS;
}

export async function recordLoginFailure(request) {
  const key = clientRateKey(request);
  if (upstashUrl() && upstashToken()) {
    try {
      const incr = await upstashCmd(["incr", key]);
      if (Number(incr.result) === 1) {
        await upstashCmd(["expire", key, LOGIN_WINDOW_SEC]);
      }
      return;
    } catch {
      // fall through to memory
    }
  }
  const now = Date.now();
  const entry = memFailures.get(key);
  if (!entry || now > entry.resetAt) {
    memFailures.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_SEC * 1000 });
  } else {
    entry.count += 1;
  }
}

export async function clearLoginFailures(request) {
  const key = clientRateKey(request);
  memFailures.delete(key);
  if (upstashUrl() && upstashToken()) {
    try {
      await upstashCmd(["del", key]);
    } catch {
      // ignore
    }
  }
}

export function authDelay(ms = 650) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
