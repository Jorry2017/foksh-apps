// Public feedback API: YouTube/Facebook-style Like/Dislike + moderated comments per app.
// Requires Upstash Redis env vars; returns 503 silently if not yet connected.
import crypto from "node:crypto";
import { CATALOG } from "./_catalog.js";
import { hmacId, isRedisConfigured, redisCmd, redisPipeline } from "./_redis.js";
import { getRequestMeta, isIpBlocked } from "./_security.js";

const MAX_NAME = 40;
const MAX_TEXT = 600;
const MIN_TEXT = 3;
const MAX_PUBLIC_COMMENTS = 50;
const MAX_PENDING_QUEUE = 500;
const URL_SPAM_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|click|info|shop|tk)\b)/i;
const BOT_RE = /bot|crawl|spider|slurp|curl|wget|python-urllib|headless/i;

function json(payload, status = 200, extra = {}) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      ...extra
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

function isSecure(request) {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return true;
  }
}

function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return "";
}

function getOrCreateVoterId(request) {
  const existing = readCookie(request, "foksh_vid");
  if (/^[a-f0-9]{32}$/.test(existing)) {
    return { vid: existing, setCookie: null };
  }
  const vid = crypto.randomBytes(16).toString("hex");
  const secure = isSecure(request) ? "; Secure" : "";
  const setCookie = `foksh_vid=${vid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`;
  return { vid, setCookie };
}

function cleanText(val, maxLen) {
  return String(val || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLen);
}

function validAppId(raw) {
  const id = String(raw || "").trim();
  return Object.prototype.hasOwnProperty.call(CATALOG, id) ? id : "";
}

async function hitRateLimit(key, limit, windowSec) {
  const count = Number(await redisCmd(["INCR", key]));
  if (count === 1) {
    await redisCmd(["EXPIRE", key, String(windowSec)]);
  }
  return count > limit;
}

const REQ_LIST_KEY = "foksh:req:all";
const MAX_REQUESTS = 200;
const REQ_PLATFORMS = new Set(["access", "windows", "android", "other"]);
const REQ_URL_SPAM_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(ru|xyz|top|click|shop|tk)\b)/i;

function isRequestsRoute(request) {
  const url = new URL(request.url);
  return url.searchParams.get("resource") === "requests" || url.pathname === "/api/requests";
}

async function handleCustomRequestPost(request) {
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
  const platform = REQ_PLATFORMS.has(body?.platform) ? body.platform : "access";
  const title = cleanText(body?.title, 100);
  const details = cleanText(body?.details, 1000);

  if (name.length < 2) return json({ error: "يرجى إدخال الاسم." }, 400);
  if (contact.length < 5) return json({ error: "يرجى إدخال رقم واتساب أو بريد للتواصل." }, 400);
  if (title.length < 3) return json({ error: "يرجى كتابة عنوان مختصر للفكرة." }, 400);
  if (details.length < 10) return json({ error: "يرجى كتابة وصف واضح لا يقل عن 10 أحرف." }, 400);
  if (REQ_URL_SPAM_RE.test(details) || REQ_URL_SPAM_RE.test(title) || REQ_URL_SPAM_RE.test(name)) {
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

export async function GET(request) {
  if (isRequestsRoute(request)) {
    return json({ error: "الطريقة غير مدعومة." }, 405);
  }
  if (!isRedisConfigured()) {
    return json({ unavailable: true }, 503);
  }
  const url = new URL(request.url);
  const appId = validAppId(url.searchParams.get("id"));
  if (!appId) {
    return json({ error: "التطبيق غير موجود." }, 404);
  }

  try {
    const existingVid = readCookie(request, "foksh_vid");
    const voterHash = /^[a-f0-9]{32}$/.test(existingVid) ? hmacId(existingVid, "vote") : "";
    const cmds = [
      ["GET", `foksh:fb:${appId}:likes`],
      ["GET", `foksh:fb:${appId}:dislikes`],
      ["LRANGE", `foksh:cm:app:${appId}:approved`, "0", String(MAX_PUBLIC_COMMENTS - 1)]
    ];
    if (voterHash) {
      cmds.push(["GET", `foksh:fb:${appId}:vote:${voterHash}`]);
    }

    const res = await redisPipeline(cmds);
    const likes = Math.max(0, Number(res[0] || 0));
    const dislikes = Math.max(0, Number(res[1] || 0));
    const ids = Array.isArray(res[2]) ? res[2] : [];
    const myVote = voterHash && (res[3] === "like" || res[3] === "dislike") ? res[3] : null;

    let comments = [];
    if (ids.length) {
      const rawObjs = await redisPipeline(ids.map((cid) => ["GET", `foksh:cm:obj:${cid}`]));
      comments = rawObjs
        .map((s) => {
          if (!s) return null;
          try {
            const obj = JSON.parse(s);
            if (!obj || obj.status !== "approved") return null;
            return {
              id: obj.id,
              name: obj.name || "زائر",
              text: obj.text || "",
              createdAt: obj.createdAt || ""
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }

    return json({ likes, dislikes, myVote, comments });
  } catch (err) {
    console.error("Feedback GET failed", { appId, error: String(err) });
    return json({ error: "تعذّر تحميل التقييمات." }, 502);
  }
}

export async function POST(request) {
  if (isRequestsRoute(request)) {
    return handleCustomRequestPost(request);
  }
  if (!isSameOrigin(request)) {
    return json({ error: "طلب مرفوض." }, 403);
  }
  if (!isRedisConfigured()) {
    return json({ error: "الخدمة غير متاحة مؤقتاً." }, 503);
  }
  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return json({ error: "صيغة الطلب غير مدعومة." }, 415);
  }
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT_RE.test(ua)) {
    return json({ error: "طلب مرفوض." }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "بيانات غير صالحة." }, 400);
  }

  const appId = validAppId(body?.id);
  if (!appId) {
    return json({ error: "التطبيق غير موجود." }, 404);
  }

  const action = String(body?.action || "");
  const meta = getRequestMeta(request);
  const ipHash = hmacId(meta.ip, "rl");

  if (await isIpBlocked(meta.ip)) {
    return json({ error: "تم تقييد التفاعل من هذا العنوان." }, 403);
  }

  if (action === "vote") {
    const requestedVote = body?.vote === "like" || body?.vote === "dislike" ? body.vote : "";
    if (!requestedVote) {
      return json({ error: "قيمة التقييم غير صالحة." }, 400);
    }
    try {
      const limited = await hitRateLimit(`foksh:rl:vote:${ipHash}`, 25, 60);
      if (limited) {
        return json({ error: "تمهل قليلاً قبل المحاولة مجدداً." }, 429);
      }

      const { vid, setCookie } = getOrCreateVoterId(request);
      const voterHash = hmacId(vid, "vote");
      const voteKey = `foksh:fb:${appId}:vote:${voterHash}`;
      const likesKey = `foksh:fb:${appId}:likes`;
      const dislikesKey = `foksh:fb:${appId}:dislikes`;

      const prevVote = await redisCmd(["GET", voteKey]);
      const cmds = [];
      let nextVote = null;

      if (prevVote === requestedVote) {
        // Toggle off existing vote
        cmds.push(["DEL", voteKey]);
        cmds.push(["DECR", requestedVote === "like" ? likesKey : dislikesKey]);
        nextVote = null;
      } else {
        if (prevVote === "like" || prevVote === "dislike") {
          cmds.push(["DECR", prevVote === "like" ? likesKey : dislikesKey]);
        }
        cmds.push(["SET", voteKey, requestedVote]);
        cmds.push(["INCR", requestedVote === "like" ? likesKey : dislikesKey]);
        nextVote = requestedVote;
      }

      await redisPipeline(cmds);
      const [rawLikes, rawDislikes] = await redisPipeline([
        ["GET", likesKey],
        ["GET", dislikesKey]
      ]);

      let likes = Number(rawLikes || 0);
      let dislikes = Number(rawDislikes || 0);
      const fixes = [];
      if (likes < 0) { likes = 0; fixes.push(["SET", likesKey, "0"]); }
      if (dislikes < 0) { dislikes = 0; fixes.push(["SET", dislikesKey, "0"]); }
      if (fixes.length) await redisPipeline(fixes);

      const extraHeaders = setCookie ? { "Set-Cookie": setCookie } : {};
      return json({ likes, dislikes, myVote: nextVote }, 200, extraHeaders);
    } catch (err) {
      console.error("Feedback vote failed", { appId, error: String(err) });
      return json({ error: "تعذّر حفظ التقييم." }, 502);
    }
  }

  if (action === "comment") {
    // Honeypot anti-spam field — silently pretend success to bots
    if (body?.website && String(body.website).trim() !== "") {
      return json({ ok: true, pending: true, message: "تم استلام تعليقك وسيظهر بعد المراجعة." }, 201);
    }

    const name = cleanText(body?.name, MAX_NAME) || "زائر";
    const text = cleanText(body?.text, MAX_TEXT);

    if (text.length < MIN_TEXT) {
      return json({ error: "يرجى كتابة تعليق لا يقل عن 3 أحرف." }, 400);
    }
    if (URL_SPAM_RE.test(text) || URL_SPAM_RE.test(name)) {
      return json({ error: "يرجى عدم إرفاق روابط خارجية داخل التعليق." }, 400);
    }

    try {
      const limited = await hitRateLimit(`foksh:rl:cm:${ipHash}`, 3, 600);
      if (limited) {
        return json({ error: "يمكنك إرسال 3 تعليقات كل 10 دقائق. حاول لاحقاً." }, 429);
      }

      const pendingLen = Number(await redisCmd(["LLEN", "foksh:cm:pending"]));
      if (pendingLen >= MAX_PENDING_QUEUE) {
        return json({ error: "قائمة المراجعة ممتلئة مؤقتاً، حاول لاحقاً." }, 429);
      }

      const commentId = crypto.randomBytes(8).toString("hex");
      const entry = {
        id: commentId,
        appId,
        name,
        text,
        status: "pending",
        createdAt: new Date().toISOString(),
        // Stored strictly for /api/admin/comments; never exposed by public GET /api/feedback
        meta: {
          ip: meta.ip,
          country: meta.country,
          region: meta.region,
          city: meta.city,
          device: meta.device
        }
      };

      await redisPipeline([
        ["SET", `foksh:cm:obj:${commentId}`, JSON.stringify(entry)],
        ["LPUSH", "foksh:cm:pending", commentId]
      ]);

      return json({
        ok: true,
        pending: true,
        message: "شكراً لك! تم استلام تعليقك وسيظهر بعد مراجعته والموافقة عليه."
      }, 201);
    } catch (err) {
      console.error("Feedback comment failed", { appId, error: String(err) });
      return json({ error: "تعذّر إرسال التعليق حالياً." }, 502);
    }
  }

  return json({ error: "إجراء غير صالح." }, 400);
}
