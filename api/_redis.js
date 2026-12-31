// Server-only Upstash Redis REST client (uses POST pipeline for full Unicode/Arabic safety).
// Supports both UPSTASH_REDIS_REST_* and Vercel KV_REST_API_* env var naming.
import crypto from "node:crypto";

function getCredentials() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  return { url, token };
}

export function isRedisConfigured() {
  const { url, token } = getCredentials();
  return Boolean(url && token);
}

export async function redisCmd(commandArray) {
  const { url, token } = getCredentials();
  if (!url || !token) throw new Error("Redis not configured");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commandArray)
  });
  if (!res.ok) {
    throw new Error(`Redis command failed: ${res.status}`);
  }
  const data = await res.json();
  if (data && data.error) throw new Error(`Redis error: ${data.error}`);
  return data ? data.result : null;
}

export async function redisPipeline(commands) {
  const { url, token } = getCredentials();
  if (!url || !token) throw new Error("Redis not configured");
  if (!Array.isArray(commands) || !commands.length) return [];
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commands)
  });
  if (!res.ok) {
    throw new Error(`Redis pipeline failed: ${res.status}`);
  }
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((row) => {
    if (row && row.error) throw new Error(`Redis error: ${row.error}`);
    return row ? row.result : null;
  });
}

// One-way HMAC identifier so raw IPs and cookies are never stored in Redis.
export function hmacId(value, scope = "fb") {
  const secret = process.env.ADMIN_SESSION_SECRET || "foksh-feedback-salt-v1";
  return crypto
    .createHmac("sha256", secret)
    .update(`${scope}:${String(value || "")}`)
    .digest("hex")
    .slice(0, 24);
}
