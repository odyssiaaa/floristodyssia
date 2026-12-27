"use strict";

const crypto = require("crypto");

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ID_RE = /^[A-Za-z0-9_-]{5,16}$/;
const MAX_PAYLOAD_BYTES = 60000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const CANONICAL_BASE = "https://floristodyssia.vercel.app";
const ADMIN_PASS_HASH = String(
  process.env.ADMIN_PASS_HASH ||
  "8a3e0aac0962e3b4c7c015df09e24c9c4afd25f56f1e43d8586c8ecb1e03e9e2"
).trim().toLowerCase();

function getSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const key = String(
    serviceKey ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  return { url, key, serviceKey };
}

function isValidAdminToken(token) {
  const t = String(token || "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(t) || !/^[0-9a-f]{64}$/.test(ADMIN_PASS_HASH)) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(t, "hex"), Buffer.from(ADMIN_PASS_HASH, "hex"));
  } catch (_) {
    return false;
  }
}

function generateShortId(len = 6) {
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_PAYLOAD_BYTES + 4096) {
        reject(Object.assign(new Error("Payload too large"), { code: 413 }));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (_) { reject(Object.assign(new Error("Invalid JSON"), { code: 400 })); }
    });
    req.on("error", reject);
  });
}

async function cleanupExpiredBouquets(url, serviceKey) {
  if (!url || !serviceKey) return;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 1200) : null;
  try {
    const nowIso = encodeURIComponent(new Date().toISOString());
    const endpoint = `${url}/rest/v1/bouquets?expires_at=not.is.null&expires_at=lt.${nowIso}`;
    const resp = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "return=minimal",
      },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) {
      console.warn("[api/bouquet] Expired cleanup returned status:", resp.status);
    }
  } catch (err) {
    console.warn("[api/bouquet] Expired cleanup skipped:", err && err.message ? err.message : err);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Allow", "GET, POST, OPTIONS");
  const method = String(req.method || "GET").toUpperCase();

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  if (method !== "GET" && method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  if (method === "GET") {
    const reqUrl = new URL(req.url || "/", CANONICAL_BASE);
    const id = String((req.query && req.query.id) || reqUrl.searchParams.get("id") || "").trim();
    if (!ID_RE.test(id)) {
      return sendJson(res, 400, { ok: false, error: "Invalid bouquet id" });
    }
    const { url, key } = getSupabaseConfig();
    if (!url || !key) {
      return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
    }
    try {
      const endpoint = `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=id,payload,expires_at,created_at&limit=1`;
      const resp = await fetch(endpoint, {
        method: "GET",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: "application/json",
        },
      });
      if (!resp.ok) {
        const detail = await resp.text().catch(() => "");
        console.error("[api/bouquet] Supabase GET error:", resp.status, detail.slice(0, 200));
        return sendJson(res, 502, {
          ok: false,
          fallback: true,
          error: "Upstream read error",
          status: resp.status,
          detail: detail.slice(0, 200),
        });
      }
      const rows = await resp.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return sendJson(res, 404, { ok: false, error: "Bouquet not found" });
      }
      const row = rows[0];
      return sendJson(res, 200, {
        ok: true,
        id: row.id,
        payload: row.payload,
        expires_at: row.expires_at,
        created_at: row.created_at,
      });
    } catch (err) {
      console.error("[api/bouquet] GET network error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  // POST — store bouquet snapshot in Supabase & return short link (?g=XXXXXX)
  const { url, key, serviceKey } = getSupabaseConfig();
  if (!url || !key) {
    return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.code || 400, { ok: false, error: err.message || "Bad request" });
  }

  // POST action="react" — save recipient secret reaction & 1-line reply into Supabase bouquets.payload.reactions
  if (body && body.action === "react") {
    const id = String(body.id || "").trim();
    const reaction = String(body.reaction || "").trim().toLowerCase();
    const reply = String(body.reply || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const ALLOWED_REACTIONS = ["terharu", "bahagia", "simpan"];
    if (!ID_RE.test(id)) {
      return sendJson(res, 400, { ok: false, error: "Invalid bouquet id" });
    }
    if (!ALLOWED_REACTIONS.includes(reaction)) {
      return sendJson(res, 400, { ok: false, error: "Invalid reaction value" });
    }
    try {
      const getEndpoint = `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=payload&limit=1`;
      const gResp = await fetch(getEndpoint, {
        method: "GET",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: "application/json",
        },
      });
      if (!gResp.ok) {
        return sendJson(res, 502, { ok: false, error: "Upstream read error" });
      }
      const rows = await gResp.json();
      if (!Array.isArray(rows) || !rows.length || typeof rows[0].payload !== "object") {
        return sendJson(res, 404, { ok: false, error: "Bouquet not found" });
      }
      const curPayload = Object.assign({}, rows[0].payload);
      const existing = Array.isArray(curPayload.reactions) ? curPayload.reactions.slice(-9) : [];
      existing.push({ reaction, reply, at: new Date().toISOString() });
      curPayload.reactions = existing;
      if (Buffer.byteLength(JSON.stringify(curPayload), "utf8") > MAX_PAYLOAD_BYTES) {
        return sendJson(res, 413, { ok: false, error: "Payload size limit reached" });
      }
      const patchResp = await fetch(`${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ payload: curPayload }),
      });
      if (!patchResp.ok) {
        const detail = await patchResp.text().catch(() => "");
        console.error("[api/bouquet] Supabase PATCH reaction error:", patchResp.status, detail.slice(0, 200));
        return sendJson(res, 502, { ok: false, error: "Upstream patch error", status: patchResp.status });
      }
      return sendJson(res, 200, { ok: true, id, reactions: existing });
    } catch (err) {
      console.error("[api/bouquet] react error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, error: "Network error" });
    }
  }

  const payload = body && body.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return sendJson(res, 400, { ok: false, error: "Invalid payload object" });
  }

  const serialized = JSON.stringify(payload);
  if (Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES) {
    return sendJson(res, 413, { ok: false, error: "Payload exceeds 60KB limit" });
  }

  const isAdmin = isValidAdminToken(body && body.adminToken);
  const rawCustomSlug = isAdmin ? String((body && body.customSlug) || "").trim() : "";
  const useCustomSlug = Boolean(rawCustomSlug && ID_RE.test(rawCustomSlug));
  const expiresAt = isAdmin && body && body.isPermanent === true
    ? null
    : new Date(Date.now() + SEVEN_DAYS_MS).toISOString();

  const cleanupPromise = cleanupExpiredBouquets(url, serviceKey);
  const maxAttempts = useCustomSlug ? 1 : 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const id = useCustomSlug ? rawCustomSlug : generateShortId(6);
    try {
      const resp = await fetch(`${url}/rest/v1/bouquets`, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ id, payload, expires_at: expiresAt }),
      });
      if (resp.status === 409) {
        if (useCustomSlug) {
          return sendJson(res, 409, { ok: false, error: "Custom slug already exists" });
        }
        continue;
      }
      if (!resp.ok) {
        const detail = await resp.text().catch(() => "");
        console.error("[api/bouquet] Supabase POST error:", resp.status, detail.slice(0, 200));
        return sendJson(res, 502, {
          ok: false,
          fallback: true,
          error: "Upstream write error",
          status: resp.status,
          detail: detail.slice(0, 200),
        });
      }
      await cleanupPromise;
      const shortUrl = `${CANONICAL_BASE}/g/${id}`;
      return sendJson(res, 201, {
        ok: true,
        id,
        shortUrl,
        url: shortUrl,
        queryUrl: `${CANONICAL_BASE}/?g=${id}`,
        shortPath: `/g/${id}`,
        expires_at: expiresAt,
        expiresAt,
      });
    } catch (err) {
      console.error("[api/bouquet] POST network error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  return sendJson(res, 503, { ok: false, fallback: true, error: "Could not allocate short id" });
};
