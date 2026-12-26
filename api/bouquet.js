"use strict";

const crypto = require("crypto");

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const ID_RE = /^[A-Za-z0-9_-]{5,16}$/;
const MAX_PAYLOAD_BYTES = 60000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const CANONICAL_BASE = "https://floristodyssia.vercel.app";

function getSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const key = String(
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  return { url, key };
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
      catch (err) { reject(Object.assign(new Error("Invalid JSON"), { code: 400 })); }
    });
    req.on("error", reject);
  });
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
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error" });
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
    } catch (_) {
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  // POST — store immutable 7-day bouquet snapshot & return short link
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.code || 400, { ok: false, error: err.message || "Bad request" });
  }

  const payload = body && body.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return sendJson(res, 400, { ok: false, error: "Invalid payload object" });
  }

  const serialized = JSON.stringify(payload);
  if (Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES) {
    return sendJson(res, 413, { ok: false, error: "Payload exceeds 60KB limit" });
  }

  const expiresAt = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();

  for (let attempt = 0; attempt < 3; attempt++) {
    const id = generateShortId(6);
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
      if (resp.status === 409) continue; // Rare short ID collision — retry
      if (!resp.ok) {
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream write error" });
      }
      return sendJson(res, 201, {
        ok: true,
        id,
        url: `${CANONICAL_BASE}/?g=${id}`,
        shortPath: `/g/${id}`,
        expiresAt,
      });
    } catch (_) {
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  return sendJson(res, 503, { ok: false, fallback: true, error: "Could not allocate short id" });
};
