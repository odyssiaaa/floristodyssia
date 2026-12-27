"use strict";

const crypto = require("crypto");

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ID_RE = /^[A-Za-z0-9_-]{5,16}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_WORLDS = ["sky", "land", "underwater"];
const GARDEN_SELECT = "id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,created_at";

function getWibDateStr(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

function sanitizeGardenText(v, maxLen) {
  return String(v || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}
const MAX_PAYLOAD_BYTES = 60000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const CANONICAL_BASE = "https://floristodyssia.vercel.app";
const ADMIN_PASS_HASH = String(
  process.env.ADMIN_PASS_HASH ||
  "8a3e0aac0962e3b4c7c015df09e24c9c4afd25f56f1e43d8586c8ecb1e03e9e2"
).trim().toLowerCase();

function getPublicSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const anonKey = String(
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  return { url, anonKey };
}

async function resolveVerifiedUserId(req, url, key) {
  if (!url || !key || !req || !req.headers) return null;
  const auth = String(req.headers.authorization || req.headers.Authorization || "").trim();
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (token.length < 20) return null;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 1200) : null;
  try {
    const resp = await fetch(`${url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: key,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const uid = data && typeof data.id === "string" ? data.id.trim() : "";
    return UUID_RE.test(uid) ? uid : null;
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isMissingUserIdColumnError(status, detail) {
  if (status !== 400) return false;
  const s = String(detail || "");
  return /user_id|partner_b_user_id|PGRST204/i.test(s);
}

function getSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const anonKey = String(
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  const key = serviceKey || anonKey;
  return { url, key, serviceKey, anonKey };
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
  res.setHeader("Allow", "GET, POST, PATCH, OPTIONS");
  const method = String(req.method || "GET").toUpperCase();

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  if (method !== "GET" && method !== "POST" && method !== "PATCH") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  if (method === "GET") {
    const reqUrl = new URL(req.url || "/", CANONICAL_BASE);
    const wantConfig = String((req.query && req.query.config) || reqUrl.searchParams.get("config") || "").trim().toLowerCase();
    if (wantConfig === "1" || wantConfig === "true") {
      const pub = getPublicSupabaseConfig();
      return sendJson(res, 200, {
        ok: true,
        configured: Boolean(pub.url && pub.anonKey),
        supabaseUrl: pub.url,
        supabaseAnonKey: pub.anonKey,
      });
    }
    const reqType = String((req.query && req.query.type) || reqUrl.searchParams.get("type") || "").trim().toLowerCase();
    const gardenParam = String((req.query && req.query.garden) || reqUrl.searchParams.get("garden") || "").trim();
    const idParam = String((req.query && req.query.id) || reqUrl.searchParams.get("id") || "").trim();

    if (reqType === "garden" || gardenParam) {
      const id = gardenParam || idParam;
      if (!ID_RE.test(id)) {
        return sendJson(res, 400, { ok: false, error: "Invalid garden id" });
      }
      const { url, key } = getSupabaseConfig();
      if (!url || !key) {
        return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
      }
      try {
        const endpoint = `${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}&select=${GARDEN_SELECT}&limit=1`;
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
          console.error("[api/bouquet] Supabase garden GET error:", resp.status, detail.slice(0, 200));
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
          return sendJson(res, 404, { ok: false, error: "Garden not found" });
        }
        return sendJson(res, 200, { ok: true, garden: rows[0], today: getWibDateStr(0) });
      } catch (err) {
        console.error("[api/bouquet] Garden GET network error:", err && err.message ? err.message : err);
        return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
      }
    }

    const id = idParam;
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

  // PATCH — daily light watering for Couple Garden ("Taman Berdua")
  if (method === "PATCH") {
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
    const id = String((body && body.id) || "").trim();
    const partner = String((body && body.partner) || "").trim().toLowerCase();
    const note = sanitizeGardenText(body && body.note, 180);
    if (!ID_RE.test(id)) {
      return sendJson(res, 400, { ok: false, error: "Invalid garden id" });
    }
    if (partner !== "a" && partner !== "b") {
      return sendJson(res, 400, { ok: false, error: "Invalid partner role" });
    }
    try {
      const getEndpoint = `${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}&select=${GARDEN_SELECT}&limit=1`;
      const gResp = await fetch(getEndpoint, {
        method: "GET",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: "application/json",
        },
      });
      if (!gResp.ok) {
        const detail = await gResp.text().catch(() => "");
        console.error("[api/bouquet] Supabase garden PATCH read error:", gResp.status, detail.slice(0, 200));
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error", status: gResp.status });
      }
      const rows = await gResp.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return sendJson(res, 404, { ok: false, error: "Garden not found" });
      }
      const row = rows[0];
      const today = getWibDateStr(0);
      const yesterday = getWibDateStr(-1);
      const prevA = row.last_watered_a || null;
      const prevB = row.last_watered_b || null;
      const prevStreak = Math.max(1, Number(row.streak_count) || 1);
      const alreadyWatered = (partner === "a" && prevA === today) || (partner === "b" && prevB === today);
      const nextA = partner === "a" ? today : prevA;
      const nextB = partner === "b" ? today : prevB;
      const lastMax = [prevA, prevB].filter(Boolean).sort().pop() || null;

      let nextStreak = prevStreak;
      if (alreadyWatered) {
        nextStreak = prevStreak;
      } else if (prevA !== today && prevB !== today) {
        nextStreak = lastMax === yesterday ? Math.min(9999, prevStreak + 1) : 1;
      } else {
        nextStreak = prevStreak === 1 ? 2 : prevStreak;
      }

      const patchBody = {
        streak_count: nextStreak,
        last_watered_a: nextA,
        last_watered_b: nextB,
      };
      if (note) patchBody.daily_note = note;

      const { anonKey } = getSupabaseConfig();
      const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);
      const patchWithUser = Object.assign({}, patchBody);
      if (verifiedUserId) {
        if (partner === "a") patchWithUser.user_id = verifiedUserId;
        else patchWithUser.partner_b_user_id = verifiedUserId;
      }

      let patchResp = await fetch(`${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(patchWithUser),
      });
      if (!patchResp.ok && verifiedUserId) {
        const retryDetail = await patchResp.text().catch(() => "");
        if (isMissingUserIdColumnError(patchResp.status, retryDetail)) {
          patchResp = await fetch(`${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify(patchBody),
          });
        } else {
          console.error("[api/bouquet] Supabase garden PATCH write error:", patchResp.status, retryDetail.slice(0, 200));
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: patchResp.status });
        }
      }
      if (!patchResp.ok) {
        const detail = await patchResp.text().catch(() => "");
        console.error("[api/bouquet] Supabase garden PATCH write error:", patchResp.status, detail.slice(0, 200));
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: patchResp.status });
      }
      return sendJson(res, 200, {
        ok: true,
        garden: Object.assign({}, row, patchBody),
        today,
        alreadyWatered,
        bothWateredToday: nextA === today && nextB === today,
        streakIncreased: nextStreak > prevStreak,
      });
    } catch (err) {
      console.error("[api/bouquet] Garden PATCH network error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  // POST — store bouquet snapshot in Supabase & return short link (?g=XXXXXX)
  const { url, key, serviceKey, anonKey } = getSupabaseConfig();
  if (!url || !key) {
    return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.code || 400, { ok: false, error: err.message || "Bad request" });
  }

  // POST type="garden" — create a new Couple Garden ("Taman Berdua")
  if (body && body.type === "garden") {
    const partnerA = sanitizeGardenText(body.partner_a, 40);
    const partnerB = sanitizeGardenText(body.partner_b, 40);
    if (!partnerA || !partnerB) {
      return sendJson(res, 400, { ok: false, error: "Nama kedua pasangan wajib diisi" });
    }
    const flowerType = sanitizeGardenText(body.flower_type, 40) || "peony_higanbana";
    const flowerWords = sanitizeGardenText(body.flower_words, 40).toUpperCase() || "FOREVER";
    const rawWorld = sanitizeGardenText(body.world_theme, 20).toLowerCase();
    const worldTheme = ALLOWED_WORLDS.includes(rawWorld) ? rawWorld : "sky";
    const tint = sanitizeGardenText(body.tint, 32) || "default";
    const dailyNote = sanitizeGardenText(body.daily_note, 180);
    const today = getWibDateStr(0);
    const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);

    for (let attempt = 0; attempt < 3; attempt++) {
      const id = generateShortId(6);
      const row = {
        id,
        partner_a: partnerA,
        partner_b: partnerB,
        flower_type: flowerType,
        flower_words: flowerWords,
        world_theme: worldTheme,
        tint,
        streak_count: 1,
        last_watered_a: today,
        last_watered_b: null,
        daily_note: dailyNote,
      };
      const rowToSend = verifiedUserId ? Object.assign({}, row, { user_id: verifiedUserId }) : row;
      try {
        let resp = await fetch(`${url}/rest/v1/couple_gardens`, {
          method: "POST",
          headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify(rowToSend),
        });
        if (!resp.ok && verifiedUserId) {
          const retryDetail = await resp.text().catch(() => "");
          if (isMissingUserIdColumnError(resp.status, retryDetail)) {
            resp = await fetch(`${url}/rest/v1/couple_gardens`, {
              method: "POST",
              headers: {
                apikey: key,
                Authorization: `Bearer ${key}`,
                "Content-Type": "application/json",
                Prefer: "return=minimal",
              },
              body: JSON.stringify(row),
            });
          } else if (resp.status !== 409) {
            console.error("[api/bouquet] Supabase garden POST error:", resp.status, retryDetail.slice(0, 200));
            return sendJson(res, 502, {
              ok: false,
              fallback: true,
              error: "Upstream write error",
              status: resp.status,
              detail: retryDetail.slice(0, 200),
            });
          }
        }
        if (resp.status === 409) continue;
        if (!resp.ok) {
          const detail = await resp.text().catch(() => "");
          console.error("[api/bouquet] Supabase garden POST error:", resp.status, detail.slice(0, 200));
          return sendJson(res, 502, {
            ok: false,
            fallback: true,
            error: "Upstream write error",
            status: resp.status,
            detail: detail.slice(0, 200),
          });
        }
        const gardenUrl = `${CANONICAL_BASE}/?garden=${id}`;
        return sendJson(res, 201, {
          ok: true,
          id,
          garden: Object.assign({}, row, { created_at: new Date().toISOString() }),
          today,
          shortUrl: gardenUrl,
          gardenUrl,
        });
      } catch (err) {
        console.error("[api/bouquet] Garden POST network error:", err && err.message ? err.message : err);
        return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
      }
    }
    return sendJson(res, 503, { ok: false, fallback: true, error: "Could not allocate garden id" });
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
  const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);
  const maxAttempts = useCustomSlug ? 1 : 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const id = useCustomSlug ? rawCustomSlug : generateShortId(6);
    const baseInsert = { id, payload, expires_at: expiresAt };
    const insertRow = verifiedUserId ? Object.assign({}, baseInsert, { user_id: verifiedUserId }) : baseInsert;
    try {
      let resp = await fetch(`${url}/rest/v1/bouquets`, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(insertRow),
      });
      if (!resp.ok && verifiedUserId) {
        const retryDetail = await resp.text().catch(() => "");
        if (isMissingUserIdColumnError(resp.status, retryDetail)) {
          resp = await fetch(`${url}/rest/v1/bouquets`, {
            method: "POST",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify(baseInsert),
          });
        } else if (resp.status !== 409) {
          console.error("[api/bouquet] Supabase POST error:", resp.status, retryDetail.slice(0, 200));
          return sendJson(res, 502, {
            ok: false,
            fallback: true,
            error: "Upstream write error",
            status: resp.status,
            detail: retryDetail.slice(0, 200),
          });
        }
      }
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
