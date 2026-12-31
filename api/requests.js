// Public custom app request endpoint: saves validated requests into capped Redis list (max 200).
// Admin-only metadata (IP, geo, device) is stored strictly for /api/admin/requests.
import crypto from "node:crypto";
import { hmacId, isRedisConfigured, redisCmd, redisPipeline } from "./_redis.js";
import { getRequestMeta, isIpBlocked } from "./_security.js";

const REQ_LIST_KEY = "foksh:req:all";
const MAX_REQUESTS = 200;
const PLATFORMS = new Set(["access", "windows", "android", "other"]);
const URL_SPAM_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(ru|xyz|top|click|shop|tk)\b)/i;
const BOT_RE = /bot|crawl|spider|slurp|curl|wget|python-urllib|headless/i;

function json(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host).split(",")[0].trim();
    return origUrl.host === host;
  } catch {
    return false;
  }
}

function cleanText(val, maxLen) {
  return String(val || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLen);
}

async function hitRateLimit(key, limit, windowSec) {
  const count = Number(await redisCmd(["INCR", key]));
  if (count === 1) await redisCmd(["EXPIRE", key, String(windowSec)]);
  return count > limit;
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ error: "طلب مرفوض." }, 403);
  if (!isRedisConfigured()) return json({ error: "الخدمة غير متاحة مؤقتاً." }, 503);

  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) return json({ error: "صيغة الطلب غير مدعومة." }, 415);

  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT_RE.test(ua)) return json({ error: "طلب مرفوض." }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "بيانات غير صالحة." }, 400);
  }

  // Honeypot anti-spam trap
  if (body?.website && String(body.website).trim() !== "") {
    return json({ ok: true, message: "تم استلام طلبك بنجاح." }, 201);
  }

  const meta = getRequestMeta(request);
  if (await isIpBlocked(meta.ip)) {
    return json({ error: "تم تقييد الإرسال من هذا العنوان." }, 403);
  }

  const name = cleanText(body?.name, 60);
  const contact = cleanText(body?.contact, 90);
  const platform = PLATFORMS.has(body?.platform) ? body.platform : "access";
  const title = cleanText(body?.title, 100);
  const details = cleanText(body?.details, 1000);

  if (name.length < 2) return json({ error: "يرجى إدخال الاسم." }, 400);
  if (contact.length < 5) return json({ error: "يرجى إدخال رقم واتساب أو بريد للتواصل." }, 400);
  if (title.length < 3) return json({ error: "يرجى كتابة عنوان مختصر للفكرة." }, 400);
  if (details.length < 10) return json({ error: "يرجى كتابة وصف واضح لا يقل عن 10 أحرف." }, 400);
  if (URL_SPAM_RE.test(details) || URL_SPAM_RE.test(title) || URL_SPAM_RE.test(name)) {
    return json({ error: "يرجى عدم إرفاق روابط خارجية داخل الطلب." }, 400);
  }

  try {
    const ipHash = hmacId(meta.ip, "reqrl");
    if (await hitRateLimit(`foksh:rl:req:${ipHash}`, 3, 600)) {
      return json({ error: "يمكنك إرسال 3 طلبات كل 10 دقائق. حاول لاحقاً." }, 429);
    }

    const reqId = crypto.randomBytes(8).toString("hex");
    const entry = {
      id: reqId,
      name,
      contact,
      platform,
      title,
      details,
      status: "new",
      createdAt: new Date().toISOString(),
      meta: {
        ip: meta.ip,
        country: meta.country,
        region: meta.region,
        city: meta.city,
        device: meta.device
      }
    };

    const cmds = [
      ["SET", `foksh:req:obj:${reqId}`, JSON.stringify(entry)],
      ["LPUSH", REQ_LIST_KEY, reqId]
    ];

    // Keep Redis bounded by deleting oldest object if exceeding MAX_REQUESTS
    const curLen = Number(await redisCmd(["LLEN", REQ_LIST_KEY]));
    if (curLen >= MAX_REQUESTS) {
      const oldestIds = await redisCmd(["LRANGE", REQ_LIST_KEY, String(MAX_REQUESTS - 1), "-1"]);
      if (Array.isArray(oldestIds)) {
        oldestIds.forEach((oid) => {
          if (oid) cmds.push(["DEL", `foksh:req:obj:${oid}`]);
        });
      }
      cmds.push(["LTRIM", REQ_LIST_KEY, "0", String(MAX_REQUESTS - 1)]);
    }

    await redisPipeline(cmds);
    return json({
      ok: true,
      message: "تم استلام طلبك بنجاح! سأراجعه وأتواصل معك عبر وسيلة التواصل المسجّلة."
    }, 201);
  } catch (err) {
    console.error("Custom request POST failed", { error: String(err) });
    return json({ error: "تعذّر إرسال الطلب حالياً." }, 502);
  }
}
