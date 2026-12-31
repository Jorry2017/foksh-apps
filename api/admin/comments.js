// Protected admin comments moderation endpoint (pending -> approve / delete).
import { getSession, jsonResponse, requireAuthAndCsrf } from "../_auth.js";
import { isRedisConfigured, redisCmd, redisPipeline } from "../_redis.js";
import { blockIp, hashIp, listBlockedIps } from "../_security.js";

const COMMENT_ID_RE = /^[a-f0-9]{16}$/;
const MAX_ADMIN_LIST = 150;
const REQ_LIST_KEY = "foksh:req:all";
const REQ_ID_RE = /^[a-f0-9]{16}$/;

function isRequestsRoute(request) {
  const url = new URL(request.url);
  return url.searchParams.get("resource") === "requests" || url.pathname === "/api/admin/requests";
}

async function handleRequestsGet(request) {
  const session = getSession(request);
  if (!session) return jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401);
  if (!isRedisConfigured()) {
    return jsonResponse({ unavailable: true, requests: [], newCount: 0 }, 200);
  }
  try {
    const [ids, blocked] = await Promise.all([
      redisCmd(["LRANGE", REQ_LIST_KEY, "0", "199"]),
      listBlockedIps()
    ]);
    const blockedSet = new Set(blocked.map((b) => b.id));
    let requests = [];
    if (Array.isArray(ids) && ids.length) {
      const raws = await redisPipeline(ids.map((id) => ["GET", `foksh:req:obj:${id}`]));
      requests = raws
        .map((s) => {
          if (!s) return null;
          try {
            const obj = JSON.parse(s);
            return {
              ...obj,
              ipBlocked: Boolean(obj.meta && obj.meta.ip && blockedSet.has(hashIp(obj.meta.ip)))
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }
    const newCount = requests.filter((r) => r.status === "new").length;
    return jsonResponse({ requests, newCount });
  } catch (err) {
    console.error("Admin requests GET failed", { error: String(err) });
    return jsonResponse({ error: "تعذّر تحميل الطلبات حالياً." }, 502);
  }
}

async function handleRequestsPost(request) {
  const { error } = requireAuthAndCsrf(request);
  if (error) return error;
  if (!isRedisConfigured()) return jsonResponse({ error: "الخدمة غير متاحة مؤقتاً." }, 503);

  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "بيانات غير صالحة." }, 400);
  }

  const action = String(body?.action || "");
  const id = String(body?.id || "").trim();
  if (!REQ_ID_RE.test(id)) return jsonResponse({ error: "معرّف الطلب غير صالح." }, 400);

  try {
    const raw = await redisCmd(["GET", `foksh:req:obj:${id}`]);
    if (!raw) {
      await redisCmd(["LREM", REQ_LIST_KEY, "0", id]);
      return jsonResponse({ error: "الطلب غير موجود." }, 404);
    }
    const obj = JSON.parse(raw);

    if (action === "mark_done" || action === "mark_new") {
      obj.status = action === "mark_done" ? "done" : "new";
      await redisCmd(["SET", `foksh:req:obj:${id}`, JSON.stringify(obj)]);
      return jsonResponse({ ok: true, request: obj });
    }
    if (action === "ban_ip") {
      if (!obj.meta || !obj.meta.ip || obj.meta.ip === "unknown") {
        return jsonResponse({ error: "لا يتوفر عنوان IP لهذا الطلب." }, 400);
      }
      const record = await blockIp(obj.meta.ip, {
        country: obj.meta.country,
        city: obj.meta.city,
        reason: `طلب خاص: ${obj.title}`
      });
      return jsonResponse({ ok: true, blocked: record });
    }
    if (action === "delete") {
      await redisPipeline([
        ["DEL", `foksh:req:obj:${id}`],
        ["LREM", REQ_LIST_KEY, "0", id]
      ]);
      return jsonResponse({ ok: true, deleted: id });
    }
    return jsonResponse({ error: "إجراء غير صالح." }, 400);
  } catch (err) {
    console.error("Admin requests POST failed", { action, error: String(err) });
    return jsonResponse({ error: "تعذّر تنفيذ الإجراء حالياً." }, 502);
  }
}

async function fetchCommentsByIds(ids) {
  if (!Array.isArray(ids) || !ids.length) return [];
  const raw = await redisPipeline(ids.map((id) => ["GET", `foksh:cm:obj:${id}`]));
  return raw
    .map((s) => {
      if (!s) return null;
      try { return JSON.parse(s); } catch { return null; }
    })
    .filter(Boolean);
}

export async function GET(request) {
  if (isRequestsRoute(request)) {
    return handleRequestsGet(request);
  }
  const session = getSession(request);
  if (!session) return jsonResponse({ error: "يجب تسجيل الدخول أولاً." }, 401);
  if (!isRedisConfigured()) {
    return jsonResponse({ unavailable: true, pending: [], approved: [] }, 200);
  }

  try {
    const [pendingIds, approvedIds] = await redisPipeline([
      ["LRANGE", "foksh:cm:pending", "0", String(MAX_ADMIN_LIST - 1)],
      ["LRANGE", "foksh:cm:all:approved", "0", String(MAX_ADMIN_LIST - 1)]
    ]);

    const [pending, approved, blocked] = await Promise.all([
      fetchCommentsByIds(pendingIds),
      fetchCommentsByIds(approvedIds),
      listBlockedIps()
    ]);
    const blockedSet = new Set(blocked.map((b) => b.id));
    const enrich = (c) => ({
      ...c,
      ipBlocked: Boolean(c.meta && c.meta.ip && blockedSet.has(hashIp(c.meta.ip)))
    });

    return jsonResponse({
      pending: pending.map(enrich),
      approved: approved.map(enrich),
      counts: { pending: pending.length, approved: approved.length }
    });
  } catch (err) {
    console.error("Admin comments GET failed", { error: String(err) });
    return jsonResponse({ error: "تعذّر تحميل التعليقات حالياً." }, 502);
  }
}

export async function POST(request) {
  if (isRequestsRoute(request)) {
    return handleRequestsPost(request);
  }
  const { error } = requireAuthAndCsrf(request);
  if (error) return error;
  if (!isRedisConfigured()) {
    return jsonResponse({ error: "الخدمة غير متاحة مؤقتاً." }, 503);
  }

  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("application/json")) {
    return jsonResponse({ error: "صيغة الطلب غير مدعومة." }, 415);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "بيانات غير صالحة." }, 400);
  }

  const action = String(body?.action || "");
  const commentId = String(body?.commentId || "").trim();
  if (!COMMENT_ID_RE.test(commentId)) {
    return jsonResponse({ error: "معرّف التعليق غير صالح." }, 400);
  }

  try {
    const raw = await redisCmd(["GET", `foksh:cm:obj:${commentId}`]);
    if (!raw) {
      // Clean stale references if object disappeared
      await redisPipeline([
        ["LREM", "foksh:cm:pending", "0", commentId],
        ["LREM", "foksh:cm:all:approved", "0", commentId]
      ]);
      return jsonResponse({ error: "التعليق غير موجود أو تم حذفه مسبقاً." }, 404);
    }

    const obj = JSON.parse(raw);

    if (action === "approve") {
      obj.status = "approved";
      obj.approvedAt = new Date().toISOString();
      await redisPipeline([
        ["SET", `foksh:cm:obj:${commentId}`, JSON.stringify(obj)],
        ["LREM", "foksh:cm:pending", "0", commentId],
        ["LREM", `foksh:cm:app:${obj.appId}:approved`, "0", commentId],
        ["LPUSH", `foksh:cm:app:${obj.appId}:approved`, commentId],
        ["LREM", "foksh:cm:all:approved", "0", commentId],
        ["LPUSH", "foksh:cm:all:approved", commentId],
        ["LTRIM", "foksh:cm:all:approved", "0", "299"]
      ]);
      return jsonResponse({ ok: true, comment: obj });
    }

    if (action === "ban_ip") {
      if (!obj.meta || !obj.meta.ip || obj.meta.ip === "unknown") {
        return jsonResponse({ error: "لا يتوفر عنوان IP لهذا التعليق." }, 400);
      }
      const record = await blockIp(obj.meta.ip, {
        country: obj.meta.country,
        city: obj.meta.city,
        reason: `تعليق على ${obj.appId}`
      });
      return jsonResponse({ ok: true, blocked: record });
    }

    if (action === "delete") {
      await redisPipeline([
        ["DEL", `foksh:cm:obj:${commentId}`],
        ["LREM", "foksh:cm:pending", "0", commentId],
        ["LREM", `foksh:cm:app:${obj.appId}:approved`, "0", commentId],
        ["LREM", "foksh:cm:all:approved", "0", commentId]
      ]);
      return jsonResponse({ ok: true, deleted: commentId });
    }

    return jsonResponse({ error: "إجراء غير صالح." }, 400);
  } catch (err) {
    console.error("Admin comments POST failed", { action, error: String(err) });
    return jsonResponse({ error: "تعذّر تنفيذ الإجراء حالياً." }, 502);
  }
}
