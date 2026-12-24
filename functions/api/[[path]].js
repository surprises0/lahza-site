const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "Cache-Control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; sandbox" };
const MAX_BODY = 64 * 1024;
const MAX_IMAGE = 1900000; // D1 max blob value is 2,000,000 bytes
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extra } });
}
function bytesToHex(bytes) { return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function sha256(value) { return bytesToHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
function randomToken(bytes = 24) {
  const data = new Uint8Array(bytes); crypto.getRandomValues(data);
  return btoa(String.fromCharCode(...data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function cleanText(value, max) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  const allowed = request.headers.get("Host");
  const headers = { "Vary": "Origin", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  try { if (origin && allowed && new URL(origin).host === allowed) headers["Access-Control-Allow-Origin"] = origin; } catch {}
  return headers;
}
async function readJson(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY) throw new Error("BODY_TOO_LARGE");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) throw new Error("BODY_TOO_LARGE");
  try { return JSON.parse(text); } catch { throw new Error("INVALID_JSON"); }
}
async function rateLimit(db, key, limit = 12, windowSeconds = 3600) {
  const now = Math.floor(Date.now() / 1000), bucket = Math.floor(now / windowSeconds);
  const id = `${key}:${bucket}`;
  await db.prepare("INSERT INTO rate_limits (id, hits, expires_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET hits = hits + 1").bind(id, (bucket + 1) * windowSeconds).run();
  const row = await db.prepare("SELECT hits FROM rate_limits WHERE id = ?").bind(id).first();
  if (Math.random() < 0.02) await db.prepare("DELETE FROM rate_limits WHERE expires_at < ?").bind(now).run();
  return (row?.hits || 0) <= limit;
}
function getClientKey(request) { return request.headers.get("CF-Connecting-IP") || "unknown"; }
async function requireOwner(request, env, giftId) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const hash = await sha256(token);
  const row = await env.DB.prepare("SELECT id FROM gifts WHERE id = ? AND owner_token_hash = ? AND status = 'active'").bind(giftId, hash).first();
  return !!row;
}
async function requireAdmin(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!env.ADMIN_TOKEN || !token) return false;
  const a = await sha256(token), b = await sha256(env.ADMIN_TOKEN);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

async function cleanupExpired(db) {
  const cutoff = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
  const old = "SELECT id FROM gifts WHERE created_at < ? AND id NOT IN (SELECT gift_id FROM orders WHERE status != 'cancelled')";
  await db.prepare(`DELETE FROM orders WHERE status = 'cancelled' AND gift_id IN (${old})`).bind(cutoff).run();
  await db.prepare(`DELETE FROM gift_media WHERE gift_id IN (${old})`).bind(cutoff).run();
  await db.prepare(`DELETE FROM gifts WHERE id IN (${old})`).bind(cutoff).run();
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const cors = corsHeaders(request);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (!env.DB) return json({ error: "BACKEND_NOT_CONFIGURED", message: "Database binding is missing." }, 503, cors);

  try {
    if (path === "health" && request.method === "GET") {
      const row = await env.DB.prepare("SELECT 1 AS ok").first();
      return json({ ok: row?.ok === 1, service: "lahza-api", version: "1.0.0" }, 200, cors);
    }

    if (path === "gifts" && request.method === "POST") {
      if (context.waitUntil && Math.random() < 0.1) context.waitUntil(cleanupExpired(env.DB).catch(() => {}));
      if (!(await rateLimit(env.DB, `gift:${getClientKey(request)}`, 8, 3600))) return json({ error: "RATE_LIMITED" }, 429, cors);
      const input = await readJson(request);
      const gift = {
        to: cleanText(input.to, 100), from: cleanText(input.from, 100), msg: cleanText(input.msg, 2000),
        exp: cleanText(input.exp, 80), tone: cleanText(input.tone, 40), occ: cleanText(input.occ, 80),
        date: cleanText(input.date, 30), at: cleanText(input.at, 40), since: cleanText(input.since, 30)
      };
      if (gift.to.length < 2 || gift.from.length < 2 || gift.msg.length < 10) return json({ error: "VALIDATION_ERROR", message: "Recipient, sender and a message of at least 10 characters are required." }, 400, cors);
      const id = randomToken(12), ownerToken = randomToken(32), now = new Date().toISOString();
      await env.DB.prepare(`INSERT INTO gifts (id, owner_token_hash, payload_json, status, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?)`)
        .bind(id, await sha256(ownerToken), JSON.stringify(gift), now, now).run();
      return json({ id, ownerToken, url: `${url.origin}/gift.html?id=${encodeURIComponent(id)}`, createdAt: now }, 201, cors);
    }

    const giftMatch = path.match(/^gifts\/([A-Za-z0-9_-]{12,40})$/);
    if (giftMatch && request.method === "GET") {
      const row = await env.DB.prepare("SELECT id, payload_json, created_at FROM gifts WHERE id = ? AND status = 'active'").bind(giftMatch[1]).first();
      if (!row) return json({ error: "NOT_FOUND" }, 404, cors);
      const media = await env.DB.prepare("SELECT id, mime_type FROM gift_media WHERE gift_id = ? ORDER BY sort_order ASC").bind(row.id).all();
      return json({ gift: JSON.parse(row.payload_json), media: (media.results || []).map(x => ({ url: `/api/media/${x.id}`, type: x.mime_type })) }, 200, { ...cors, "Cache-Control": "private, max-age=60" });
    }

    const giftDelete = path.match(/^gifts\/([A-Za-z0-9_-]{12,40})$/);
    if (giftDelete && request.method === "DELETE") {
      const giftId = giftDelete[1];
      if (!(await requireOwner(request, env, giftId))) return json({ error: "UNAUTHORIZED" }, 401, cors);
      await env.DB.prepare("DELETE FROM orders WHERE gift_id = ?").bind(giftId).run();
      await env.DB.prepare("DELETE FROM gifts WHERE id = ?").bind(giftId).run();
      return json({ deleted: true }, 200, cors);
    }

    const mediaUpload = path.match(/^gifts\/([A-Za-z0-9_-]{12,40})\/media$/);
    if (mediaUpload && request.method === "POST") {
      const giftId = mediaUpload[1];
      if (!(await requireOwner(request, env, giftId))) return json({ error: "UNAUTHORIZED" }, 401, cors);
      if (!(await rateLimit(env.DB, `upload:${getClientKey(request)}`, 20, 3600))) return json({ error: "RATE_LIMITED" }, 429, cors);
      if (Number(request.headers.get("Content-Length") || 0) > 6 * MAX_IMAGE + 65536) return json({ error: "BODY_TOO_LARGE" }, 413, cors);
      const form = await request.formData();
      const files = form.getAll("files").filter(x => x instanceof File);
      if (!files.length || files.length > 6) return json({ error: "INVALID_FILES", message: "Upload between 1 and 6 images." }, 400, cors);
      const existing = await env.DB.prepare("SELECT COUNT(*) AS count FROM gift_media WHERE gift_id = ?").bind(giftId).first();
      if ((existing?.count || 0) + files.length > 6) return json({ error: "TOO_MANY_FILES" }, 400, cors);
      const added = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_IMAGE || file.size < 1) return json({ error: "INVALID_IMAGE", message: "Only JPEG, PNG, WebP or GIF images up to 1.9 MB are accepted." }, 400, cors);
        const buffer = await file.arrayBuffer();
        const head = new Uint8Array(buffer.slice(0, 12));
        const valid = (file.type === "image/jpeg" && head[0] === 255 && head[1] === 216) ||
          (file.type === "image/png" && head.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10") ||
          (file.type === "image/gif" && String.fromCharCode(...head.slice(0, 3)) === "GIF") ||
          (file.type === "image/webp" && String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WEBP");
        if (!valid) return json({ error: "FILE_SIGNATURE_MISMATCH" }, 400, cors);
        const mediaId = randomToken(15), key = `${giftId}/${mediaId}`;
        await env.DB.prepare("INSERT INTO gift_media (id, gift_id, object_key, mime_type, byte_size, sort_order, created_at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(mediaId, giftId, key, file.type, file.size, (existing?.count || 0) + i, new Date().toISOString(), buffer).run();
        added.push({ id: mediaId, url: `/api/media/${mediaId}` });
      }
      return json({ uploaded: added }, 201, cors);
    }

    const mediaMatch = path.match(/^media\/([A-Za-z0-9_-]{15,40})$/);
    if (mediaMatch && request.method === "GET") {
      const row = await env.DB.prepare("SELECT data, mime_type, byte_size FROM gift_media WHERE id = ?").bind(mediaMatch[1]).first();
      if (!row || !row.data) return new Response("Not found", { status: 404 });
      const headers = new Headers();
      headers.set("Content-Type", row.mime_type); headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Content-Length", String(row.byte_size));
      headers.set("Cache-Control", "private, max-age=86400");
      headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
      headers.set("Content-Disposition", "inline");
      headers.set("Referrer-Policy", "no-referrer");
      return new Response(row.data, { headers });
    }

    if (path === "admin/orders" && request.method === "GET") {
      if (!(await rateLimit(env.DB, `admin:${getClientKey(request)}`, 60, 3600))) return json({ error: "RATE_LIMITED" }, 429, cors);
      if (!(await requireAdmin(request, env))) return json({ error: "UNAUTHORIZED" }, 401, cors);
      const rows = await env.DB.prepare(`SELECT o.id, o.gift_id, o.customer_contact, o.status, o.quoted_amount, o.currency, o.created_at, g.payload_json FROM orders o LEFT JOIN gifts g ON g.id = o.gift_id ORDER BY o.created_at DESC LIMIT 200`).all();
      return json({ orders: rows.results || [] }, 200, cors);
    }

    const adminOrderMatch = path.match(/^admin\/orders\/([A-Za-z0-9_-]{6,40})$/);
    if (adminOrderMatch && request.method === "PATCH") {
      if (!(await rateLimit(env.DB, `admin:${getClientKey(request)}`, 60, 3600))) return json({ error: "RATE_LIMITED" }, 429, cors);
      if (!(await requireAdmin(request, env))) return json({ error: "UNAUTHORIZED" }, 401, cors);
      const input = await readJson(request);
      const allowed = new Set(["new", "contacted", "in_progress", "completed", "cancelled"]);
      if (!allowed.has(input.status)) return json({ error: "INVALID_STATUS" }, 400, cors);
      const result = await env.DB.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
        .bind(input.status, new Date().toISOString(), adminOrderMatch[1]).run();
      if (!result.meta?.changes) return json({ error: "NOT_FOUND" }, 404, cors);
      return json({ updated: true, id: adminOrderMatch[1], status: input.status }, 200, cors);
    }

    if (path === "orders" && request.method === "POST") {
      if (!(await rateLimit(env.DB, `order:${getClientKey(request)}`, 10, 3600))) return json({ error: "RATE_LIMITED" }, 429, cors);
      const input = await readJson(request), giftId = cleanText(input.giftId, 40);
      if (!giftId || !(await env.DB.prepare("SELECT id FROM gifts WHERE id = ? AND status = 'active'").bind(giftId).first())) return json({ error: "GIFT_NOT_FOUND" }, 404, cors);
      if (!(await requireOwner(request, env, giftId))) return json({ error: "UNAUTHORIZED" }, 401, cors);
      const now = new Date().toISOString();
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let id = "";
      for (let attempt = 0; attempt < 8 && !id; attempt++) {
        const bytes = new Uint8Array(6); crypto.getRandomValues(bytes);
        const code = "LZ-" + [...bytes].map(b => alphabet[b % alphabet.length]).join("");
        try {
          await env.DB.prepare("INSERT INTO orders (id, gift_id, customer_contact, status, currency, created_at, updated_at) VALUES (?, ?, ?, 'new', 'EGP', ?, ?)")
            .bind(code, giftId, cleanText(input.contact, 120), now, now).run();
          id = code;
        } catch (e) { if (!/UNIQUE|PRIMARY KEY/i.test(String(e && e.message))) throw e; }
      }
      if (!id) return json({ error: "ORDER_CODE_FAILED" }, 500, cors);
      return json({ id, code: id, status: "new", currency: "EGP" }, 201, cors);
    }

    if (path === "payments/checkout" && request.method === "POST") {
      return json({ error: "PAYMENTS_NOT_CONFIGURED", message: "Choose and configure an Egyptian payment provider before accepting payments." }, 501, cors);
    }

    return json({ error: "NOT_FOUND" }, 404, cors);
  } catch (error) {
    if (error?.message === "BODY_TOO_LARGE") return json({ error: "BODY_TOO_LARGE" }, 413, cors);
    if (error?.message === "INVALID_JSON") return json({ error: "INVALID_JSON" }, 400, cors);
    return json({ error: "INTERNAL_ERROR" }, 500, cors);
  }
}
