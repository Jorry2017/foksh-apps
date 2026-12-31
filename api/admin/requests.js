// Protected admin endpoint for custom app requests (list / mark_done / mark_new / delete / ban_ip).
import { getSession, jsonResponse, requireAuthAndCsrf } from "../_auth.js";
import { isRedisConfigured, redisCmd, redisPipeline } from "../_redis.js";
import { blockIp, hashIp, listBlockedIps } from "../_security.js";

const REQ_LIST_KEY = "foksh:req:all";
const REQ_ID_RE = /^[a-f0-9]{16}$/;

export async function GET(request) {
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

export async function POST(request) {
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
