// Server-only security metadata, capped login audit log (max 200), and IP blocklist (max 500).
// All data stored here is strictly admin-only and NEVER returned by public endpoints.
// Zero passwords are ever accepted or stored by this module.
import { hmacId, isRedisConfigured, redisCmd, redisPipeline } from "./_redis.js";

const SEC_LOG_KEY = "foksh:sec:log";
const BLOCKED_KEY = "foksh:sec:blocked";
const MAX_SEC_LOGS = 200;
const MAX_BLOCKED_IPS = 500;
const ALLOWED_STATUSES = new Set(["success", "failed", "rate_limited"]);

function safeDecode(val, maxLen = 60) {
  if (!val) return "";
  try {
    return decodeURIComponent(String(val)).replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
  } catch {
    return String(val).replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
  }
}

export function getClientIp(request) {
  const raw = (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown")
    .split(",")[0]
    .trim();
  return raw.replace(/[^\da-fA-F.:]/g, "").slice(0, 64) || "unknown";
}

function summarizeDevice(uaRaw) {
  const ua = String(uaRaw || "");
  if (!ua) return "غير معروف";

  let os = "جهاز آخر";
  if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "متصفح آخر";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browser = "Samsung";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && /Version\//i.test(ua)) browser = "Safari";
  else if (/curl|python|wget|bot|spider/i.test(ua)) browser = "أداة آلية";

  return `${os} · ${browser}`;
}

export function getRequestMeta(request) {
  return {
    ip: getClientIp(request),
    country: safeDecode(request.headers.get("x-vercel-ip-country"), 8).toUpperCase(),
    region: safeDecode(request.headers.get("x-vercel-ip-country-region"), 60),
    city: safeDecode(request.headers.get("x-vercel-ip-city"), 60),
    device: summarizeDevice(request.headers.get("user-agent"))
  };
}

export async function logLoginAttempt(status, request) {
  if (!isRedisConfigured()) return;
  if (!ALLOWED_STATUSES.has(status)) return;
  try {
    const meta = getRequestMeta(request);
    const entry = {
      status,
      at: new Date().toISOString(),
      ip: meta.ip,
      country: meta.country,
      city: meta.city,
      device: meta.device
    };
    await redisPipeline([
      ["LPUSH", SEC_LOG_KEY, JSON.stringify(entry)],
      ["LTRIM", SEC_LOG_KEY, "0", String(MAX_SEC_LOGS - 1)]
    ]);
  } catch (err) {
    console.error("Security log write failed", { error: String(err) });
  }
}

export async function getLoginLogs() {
  if (!isRedisConfigured()) return [];
  const raw = await redisCmd(["LRANGE", SEC_LOG_KEY, "0", String(MAX_SEC_LOGS - 1)]);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => {
      if (!s) return null;
      try { return JSON.parse(s); } catch { return null; }
    })
    .filter(Boolean);
}

export async function clearLoginLogs() {
  if (!isRedisConfigured()) return;
  await redisCmd(["DEL", SEC_LOG_KEY]);
}

export function hashIp(ip) {
  return hmacId(String(ip || "unknown"), "ban");
}

export async function isIpBlocked(ip) {
  if (!isRedisConfigured() || !ip || ip === "unknown") return false;
  try {
    const res = await redisCmd(["HEXISTS", BLOCKED_KEY, hashIp(ip)]);
    return Number(res) === 1;
  } catch {
    return false;
  }
}

export async function blockIp(ip, info = {}) {
  if (!isRedisConfigured()) throw new Error("Redis not configured");
  const cleanIp = String(ip || "").trim().slice(0, 64);
  if (!cleanIp || cleanIp === "unknown") throw new Error("عنوان IP غير صالح للحظر.");

  const count = Number(await redisCmd(["HLEN", BLOCKED_KEY]));
  const id = hashIp(cleanIp);
  const exists = Number(await redisCmd(["HEXISTS", BLOCKED_KEY, id])) === 1;
  if (!exists && count >= MAX_BLOCKED_IPS) {
    throw new Error("وصلت قائمة الحظر للحد الأقصى (500).");
  }

  const record = {
    id,
    ip: cleanIp,
    country: safeDecode(info.country, 8).toUpperCase(),
    city: safeDecode(info.city, 60),
    reason: safeDecode(info.reason || "حظر من المراجعة", 80),
    blockedAt: new Date().toISOString()
  };
  await redisCmd(["HSET", BLOCKED_KEY, id, JSON.stringify(record)]);
  return record;
}

export async function unblockIp(ipHash) {
  if (!isRedisConfigured()) throw new Error("Redis not configured");
  const id = String(ipHash || "").trim();
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error("معرّف الحظر غير صالح.");
  await redisCmd(["HDEL", BLOCKED_KEY, id]);
}

export async function listBlockedIps() {
  if (!isRedisConfigured()) return [];
  const raw = await redisCmd(["HGETALL", BLOCKED_KEY]);
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length; i += 2) {
    const id = raw[i];
    const val = raw[i + 1];
    try {
      const obj = JSON.parse(val);
      if (obj && typeof obj === "object") out.push({ ...obj, id });
    } catch {
      // ignore malformed entry
    }
  }
  out.sort((a, b) => String(b.blockedAt || "").localeCompare(String(a.blockedAt || "")));
  return out;
}
