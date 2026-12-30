"use strict";

const crypto = require("crypto");

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ID_RE = /^[A-Za-z0-9_-]{5,16}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_WORLDS = ["sky", "land", "underwater"];
const ALLOWED_OCCASIONS = ["wisuda", "ulang_tahun", "perpisahan", "lainnya"];
const ALLOWED_WISH_TONES = ["gold", "crimson", "rose", "azure", "emerald"];
const ALLOWED_WISH_INTENTS = ["doa", "friend", "romance", "confess"];
const GROUP_SELECT_BASE = "id,title,recipient,occasion,creator_name,wrap_paper,world_theme,contributions,is_delivered,delivered_bouquet_id,created_at";
const GROUP_SELECT = "id,code,title,recipient,recipient_name,occasion,creator_name,wrap_paper,world_theme,theme,contributions,stems,is_delivered,finalized,delivered_bouquet_id,created_at";
const WISH_SELECT = "id,message,flower_type,color_tone,alias,created_at";
const PUBLIC_WISH_SELECT_BASE = "id,initials,flower_id,wish_text,color_hex,created_at";
const PUBLIC_WISH_SELECT = "id,initials,flower_id,wish_text,color_hex,intent_tag,social_handle,replies,created_at";
const TONE_TO_HEX = {
  gold: "#F6C978",
  crimson: "#FF4D6D",
  rose: "#FF9EB5",
  azure: "#74C0FC",
  emerald: "#69DB7C",
};
const HEX_TO_TONE = {
  "#f6c978": "gold",
  "#ff4d6d": "crimson",
  "#ff9eb5": "rose",
  "#74c0fc": "azure",
  "#69db7c": "emerald",
};

function sanitizeWishHandle(raw) {
  const s = String(raw || "")
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/javascript:\S*/gi, "")
    .trim();
  return s.slice(0, 48);
}

function normalizeWishReplies(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => item && typeof item === "object")
    .slice(-15)
    .map((item) => ({
      id: sanitizeGardenText(item.id, 16) || generateShortId(6),
      name: sanitizeGardenText(item.name, 32) || "Anonim",
      handle: sanitizeWishHandle(item.handle),
      text: sanitizeGardenText(item.text, 140),
      at: typeof item.at === "string" && item.at.length <= 40 ? item.at : new Date().toISOString(),
    }))
    .filter((item) => item.text.length >= 2);
}

function normalizeWishRow(r) {
  if (!r || typeof r !== "object") return r;
  const msg = String(r.wish_text || r.message || "").trim();
  const fl = String(r.flower_id || r.flower_type || "peony_higanbana").trim();
  const alias = String(r.initials || r.alias || "Anonim").trim();
  const rawHex = String(r.color_hex || "").trim();
  const rawTone = String(r.color_tone || "").trim().toLowerCase();
  const rawIntent = String(r.intent_tag || r.intent || "").trim().toLowerCase();
  const colorTone = ALLOWED_WISH_TONES.includes(rawTone)
    ? rawTone
    : (HEX_TO_TONE[rawHex.toLowerCase()] || "gold");
  const colorHex = /^#[0-9a-f]{6}$/i.test(rawHex) ? rawHex.toUpperCase() : (TONE_TO_HEX[colorTone] || "#F6C978");
  const intentTag = ALLOWED_WISH_INTENTS.includes(rawIntent) ? rawIntent : "doa";
  const socialHandle = sanitizeWishHandle(r.social_handle || "");
  const replies = normalizeWishReplies(r.replies);
  return {
    id: r.id,
    message: msg,
    wish_text: msg,
    flower_type: fl,
    flower_id: fl,
    color_tone: colorTone,
    color_hex: colorHex,
    alias,
    initials: alias,
    intent_tag: intentTag,
    social_handle: socialHandle,
    replies,
    created_at: r.created_at || new Date().toISOString(),
  };
}

function normalizeGroupRow(row) {
  if (!row || typeof row !== "object") return row;
  const contribs = Array.isArray(row.contributions) && row.contributions.length > 0
    ? row.contributions
    : (Array.isArray(row.stems) ? row.stems : []);
  const recipient = String(row.recipient || row.recipient_name || "").trim();
  const isDelivered = Boolean(row.is_delivered || row.finalized);
  const code = String(row.code || row.id || "").trim();
  return Object.assign({}, row, {
    code,
    recipient,
    recipient_name: recipient,
    contributions: contribs,
    stems: contribs,
    is_delivered: isDelivered,
    finalized: isDelivered,
    theme: row.theme || "blood_moon",
  });
}

function isMissingGroupAliasColumnError(status, detail) {
  return status === 400 && /code|recipient_name|theme|stems|finalized|creator_user_id|PGRST204/i.test(String(detail || ""));
}

async function fetchGroupRowById(url, key, id) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };
  let resp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}&select=${GROUP_SELECT}&limit=1`, { method: "GET", headers });
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    if (isMissingGroupAliasColumnError(resp.status, detail)) {
      resp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}&select=${GROUP_SELECT_BASE}&limit=1`, { method: "GET", headers });
      return { resp };
    }
    return { resp, errDetail: detail };
  }
  return { resp };
}
const GARDEN_SELECT_BASE = "id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,created_at";
const GARDEN_SELECT_META = "id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,meta,created_at";
const GARDEN_SELECT_FULL = "id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,anniversary_date,capsule_7_msg,capsule_30_msg,music_type,music_source,shared_photo,memory_logs,last_pulse_by,last_pulse_at,shield_count,extra_data,meta,owner_a_id,owner_b_id,created_at";
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_TRACKS = ["lana_yb", "rain_piano", "music_box", "unethical"];

function getWibDateStr(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

function wibDayDiff(dateStrA, dateStrB) {
  if (!ISO_DATE_RE.test(String(dateStrA || "")) || !ISO_DATE_RE.test(String(dateStrB || ""))) return null;
  const a = Date.parse(`${dateStrA}T00:00:00Z`);
  const b = Date.parse(`${dateStrB}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86400000);
}

function sanitizeGardenText(v, maxLen) {
  return String(v || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function sanitizeMetaPhoto(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https:\/\//i.test(s) && s.length <= 512) return s;
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 38000) return s;
  return null;
}

function sanitizeGardenMusic(raw) {
  if (!raw || typeof raw !== "object") return { type: "default", source: "default", label: "Lana Del Rey" };
  const t = String(raw.type || "default").toLowerCase();
  const src = String(raw.source || "").trim();
  const lbl = sanitizeGardenText(raw.label || "", 60);
  if (t === "youtube") {
    if (!YT_ID_RE.test(src)) return null;
    return { type: "youtube", source: src, label: lbl || `YouTube (${src})` };
  }
  if (t === "url") {
    if (!/^https:\/\//i.test(src) || src.length > 512) return null;
    return { type: "url", source: src, label: lbl || "Audio URL" };
  }
  if (t === "track") {
    if (!ALLOWED_TRACKS.includes(src)) return null;
    return { type: "track", source: src, label: lbl || src };
  }
  return { type: "default", source: "default", label: "Lana Del Rey" };
}

function isMissingGardenExtraColumnError(status, detail) {
  if (status !== 400) return false;
  return /anniversary_date|capsule_7_msg|capsule_30_msg|music_type|music_source|shared_photo|memory_logs|last_pulse_by|last_pulse_at|shield_count|extra_data|meta|owner_a_id|owner_b_id|user_id|partner_b_user_id|PGRST204/i.test(String(detail || ""));
}

function normalizeGardenRow(row) {
  if (!row || typeof row !== "object") return row;
  const curMeta = (row.meta && typeof row.meta === "object" && !Array.isArray(row.meta)) ? Object.assign({}, row.meta) : {};
  const extra = (row.extra_data && typeof row.extra_data === "object" && !Array.isArray(row.extra_data)) ? Object.assign({}, row.extra_data) : {};

  const anniversary = (typeof row.anniversary_date === "string" && row.anniversary_date.trim())
    ? row.anniversary_date.trim().slice(0, 10)
    : (typeof curMeta.anniversary === "string" ? curMeta.anniversary : "");
  const capsule7 = (typeof row.capsule_7_msg === "string" && row.capsule_7_msg.length > 0)
    ? row.capsule_7_msg
    : (typeof curMeta.capsule7 === "string" ? curMeta.capsule7 : "");
  const capsule30 = (typeof row.capsule_30_msg === "string" && row.capsule_30_msg.length > 0)
    ? row.capsule_30_msg
    : (typeof curMeta.capsule30 === "string" ? curMeta.capsule30 : "");

  const hasExplicitMusic = (typeof row.music_type === "string" && row.music_type !== "default")
    || (typeof row.music_source === "string" && row.music_source.length > 0 && row.music_source !== "default");
  const music = hasExplicitMusic
    ? {
        type: row.music_type || "default",
        source: row.music_source || "default",
        label: extra.musicLabel || (curMeta.music && curMeta.music.label) || row.music_source || "Lana Del Rey",
      }
    : ((curMeta.music && typeof curMeta.music === "object")
        ? Object.assign({}, curMeta.music)
        : { type: "default", source: "default", label: extra.musicLabel || "Lana Del Rey" });

  const photo = (typeof row.shared_photo === "string" && row.shared_photo.length > 0)
    ? row.shared_photo
    : (typeof curMeta.photo === "string" ? curMeta.photo : "");

  const notes = (Array.isArray(row.memory_logs) && row.memory_logs.length > 0)
    ? row.memory_logs
    : (Array.isArray(curMeta.notes) ? curMeta.notes : []);

  const lastLovePulse = row.last_pulse_at
    ? {
        by: (curMeta.lastLovePulse && curMeta.lastLovePulse.by) || (row.last_pulse_by === row.partner_b ? "b" : "a"),
        name: row.last_pulse_by || (curMeta.lastLovePulse && curMeta.lastLovePulse.name) || "",
        at: row.last_pulse_at,
      }
    : (curMeta.lastLovePulse && typeof curMeta.lastLovePulse === "object" ? curMeta.lastLovePulse : null);

  let shields = 1;
  if (row.shield_count !== undefined && row.shield_count !== null && row.shield_count !== "" && Number.isFinite(Number(row.shield_count))) {
    shields = Math.max(0, Math.min(3, Number(row.shield_count)));
  } else if (curMeta.shields !== undefined && curMeta.shields !== null && curMeta.shields !== "" && Number.isFinite(Number(curMeta.shields))) {
    shields = Math.max(0, Math.min(3, Number(curMeta.shields)));
  }

  const shieldUsedAt = extra.shieldUsedAt || curMeta.shieldUsedAt || null;
  if (shieldUsedAt && !extra.shieldUsedAt) extra.shieldUsedAt = shieldUsedAt;
  if (music && music.label && !extra.musicLabel) extra.musicLabel = music.label;
  const lovePhilosophy = (curMeta.lovePhilosophy && typeof curMeta.lovePhilosophy === "object")
    ? curMeta.lovePhilosophy
    : ((extra.lovePhilosophy && typeof extra.lovePhilosophy === "object") ? extra.lovePhilosophy : null);
  if (lovePhilosophy && !extra.lovePhilosophy) extra.lovePhilosophy = lovePhilosophy;

  const normalizedMeta = Object.assign({}, curMeta, {
    anniversary,
    capsule7,
    capsule30,
    music,
    photo,
    notes,
    lastLovePulse,
    shields,
    shieldUsedAt,
    lovePhilosophy,
  });

  return Object.assign({}, row, {
    anniversary_date: anniversary || null,
    capsule_7_msg: capsule7,
    capsule_30_msg: capsule30,
    music_type: music.type || "default",
    music_source: music.source || "default",
    shared_photo: photo,
    memory_logs: notes,
    last_pulse_by: lastLovePulse ? (lastLovePulse.name || "") : "",
    last_pulse_at: lastLovePulse ? (lastLovePulse.at || null) : null,
    shield_count: shields,
    extra_data: extra,
    meta: normalizedMeta,
  });
}

async function fetchGardenRow(url, key, id) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };
  const selects = [GARDEN_SELECT_FULL, GARDEN_SELECT_META, GARDEN_SELECT_BASE];
  let lastResp = null;
  let lastDetail = "";
  for (let i = 0; i < selects.length; i++) {
    const endpoint = `${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}&select=${selects[i]}&limit=1`;
    const resp = await fetch(endpoint, { method: "GET", headers });
    if (resp.ok) return { resp, fallbackDetail: i > 0 ? lastDetail : undefined };
    const detail = await resp.text().catch(() => "");
    lastResp = resp;
    lastDetail = detail;
    if (i < selects.length - 1 && isMissingGardenExtraColumnError(resp.status, detail)) {
      continue;
    }
    return { resp, errDetail: detail };
  }
  return { resp: lastResp, errDetail: lastDetail };
}
const MAX_PAYLOAD_BYTES = 60000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CAPSULE_AHEAD_MS = 366 * 24 * 60 * 60 * 1000;
const MAX_CAPSULE_EXPIRY_MS = 375 * 24 * 60 * 60 * 1000;
const CANONICAL_BASE = "https://floristodyssia.vercel.app";
const DEV_ADMIN_EMAIL = "odyssiaaa@gmail.com";
const ALLOWED_DEV_TIERS = ["permanent", "perm_basic", "perm_melodi", "vip_custom", "free"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeNotifyEmail(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s.length > 160 || !EMAIL_RE.test(s)) return null;
  return s;
}

function parseCapsuleOpenAt(raw, fallbackMs) {
  let ms = NaN;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    ms = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    const parsed = Date.parse(raw.trim());
    if (Number.isFinite(parsed)) ms = parsed;
  } else if (Number.isFinite(Number(fallbackMs)) && Number(fallbackMs) > 0) {
    ms = Number(fallbackMs);
  }
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const now = Date.now();
  if (ms > now + MAX_CAPSULE_AHEAD_MS) return null;
  if (ms < now - 60000) return null;
  return new Date(ms).toISOString();
}
const ADMIN_PASS_HASH = String(
  process.env.ADMIN_PASS_HASH ||
  "8a3e0aac0962e3b4c7c015df09e24c9c4afd25f56f1e43d8586c8ecb1e03e9e2"
).trim().toLowerCase();

function extractShortCode(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (ID_RE.test(s)) return s;
  try {
    const parsed = /^https?:\/\//i.test(s) ? new URL(s) : new URL(s, CANONICAL_BASE);
    const gParam = String(parsed.searchParams.get("g") || "").trim();
    if (gParam && ID_RE.test(gParam)) return gParam;
    const m = String(parsed.pathname || "").match(/\/g\/([A-Za-z0-9_-]{5,16})\/?$/);
    if (m && ID_RE.test(m[1])) return m[1];
  } catch (_) {}
  const fallbackMatch = s.match(/(?:\/g\/|[?&]g=)([A-Za-z0-9_-]{5,16})(?:[/?#&]|$)/);
  if (fallbackMatch && ID_RE.test(fallbackMatch[1])) return fallbackMatch[1];
  return "";
}

function parseDevMusicOverride(raw) {
  const s = String(raw || "").trim();
  if (!s) return { ok: true, empty: true };
  if (/\s/.test(s) || s.length > 512) {
    return { ok: false, error: "URL lagu harus berupa tautan HTTPS audio (.mp3) atau YouTube yang valid" };
  }
  const ytMatch = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/)|music\.youtube\.com\/watch\?.*?v=)([A-Za-z0-9_-]{11})/i);
  if (ytMatch && YT_ID_RE.test(ytMatch[1])) {
    return { ok: true, empty: false, musicType: "youtube", musicSource: ytMatch[1], audio: "youtube" };
  }
  if (/^https:\/\//i.test(s)) {
    try {
      const parsed = new URL(s);
      if (parsed.protocol === "https:") {
        return { ok: true, empty: false, musicType: "url", musicSource: parsed.toString(), audio: "url" };
      }
    } catch (_) {}
  }
  return { ok: false, error: "URL lagu harus berupa tautan HTTPS audio (.mp3) atau YouTube yang valid" };
}

async function resolveVerifiedDeveloper(req, url, authKey) {
  if (!url || !authKey || !req || !req.headers) {
    return { ok: false, status: 403, error: "Forbidden: konfigurasi autentikasi tidak tersedia" };
  }
  const auth = String(req.headers.authorization || req.headers.Authorization || "").trim();
  if (!auth.startsWith("Bearer ")) {
    return { ok: false, status: 403, error: "Forbidden: token autentikasi developer tidak ditemukan" };
  }
  const token = auth.slice(7).trim();
  if (token.length < 20) {
    return { ok: false, status: 403, error: "Forbidden: token autentikasi developer tidak valid" };
  }
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
  try {
    const resp = await fetch(`${url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: authKey,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) {
      return { ok: false, status: 403, error: "Forbidden: sesi login developer tidak valid atau kedaluwarsa" };
    }
    const user = await resp.json();
    const email = user && typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    const confirmed = Boolean(user && (user.email_confirmed_at || user.confirmed_at));
    if (email !== DEV_ADMIN_EMAIL || !confirmed) {
      return { ok: false, status: 403, error: "Forbidden: akses khusus developer Florist Odyssia" };
    }
    return { ok: true, user: { id: user.id, email } };
  } catch (_) {
    return { ok: false, status: 403, error: "Forbidden: gagal memverifikasi sesi developer" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchExactTableCount(url, dbKey, pathWithQuery) {
  try {
    const resp = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
      method: "GET",
      headers: {
        apikey: dbKey,
        Authorization: `Bearer ${dbKey}`,
        Prefer: "count=exact",
        Range: "0-0",
        Accept: "application/json",
      },
    });
    if (!resp.ok) return { ok: false, status: resp.status, count: 0 };
    const range = String(resp.headers.get("content-range") || "");
    const m = range.match(/\/(\d+)$/);
    if (m) return { ok: true, status: resp.status, count: Number(m[1]) || 0 };
    const rows = await resp.json().catch(() => []);
    return { ok: true, status: resp.status, count: Array.isArray(rows) ? rows.length : 0 };
  } catch (_) {
    return { ok: false, status: 0, count: 0 };
  }
}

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
    const groupParam = String((req.query && req.query.group) || reqUrl.searchParams.get("group") || "").trim();
    const idParam = String((req.query && req.query.id) || reqUrl.searchParams.get("id") || "").trim();

    if (reqType === "settings") {
      const { url, key } = getSupabaseConfig();
      if (!url || !key) {
        return sendJson(res, 200, { ok: true, weeklyBloomOverride: null, fallback: true });
      }
      try {
        const resp = await fetch(
          `${url}/rest/v1/site_settings?key=eq.weekly_bloom_override&select=value,updated_at&limit=1`,
          { method: "GET", headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" } }
        );
        if (!resp.ok) {
          return sendJson(res, 200, { ok: true, weeklyBloomOverride: null });
        }
        const rows = await resp.json().catch(() => []);
        const row = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
        const val = row && row.value && typeof row.value === "object" && !Array.isArray(row.value) && Object.keys(row.value).length > 0
          ? row.value
          : null;
        return sendJson(res, 200, {
          ok: true,
          weeklyBloomOverride: val,
          updated_at: row ? row.updated_at || null : null,
        });
      } catch (_) {
        return sendJson(res, 200, { ok: true, weeklyBloomOverride: null });
      }
    }

    if (reqType === "wishes") {
      const { url, key } = getSupabaseConfig();
      if (!url || !key) {
        return sendJson(res, 200, { ok: true, wishes: [], fallback: true });
      }
      const rawIntent = String((req.query && req.query.intent) || reqUrl.searchParams.get("intent") || "").trim().toLowerCase();
      const intentFilter = ALLOWED_WISH_INTENTS.includes(rawIntent) ? `&intent_tag=eq.${encodeURIComponent(rawIntent)}` : "";
      const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" };
      try {
        let resp = await fetch(`${url}/rest/v1/public_wishes?select=${PUBLIC_WISH_SELECT}${intentFilter}&order=created_at.desc&limit=48`, { method: "GET", headers });
        if (!resp.ok) {
          const detail = await resp.text().catch(() => "");
          if (resp.status === 400 || resp.status === 404 || /intent_tag|social_handle|replies|public_wishes|PGRST204|PGRST205|42P01/i.test(detail)) {
            resp = await fetch(`${url}/rest/v1/public_wishes?select=${PUBLIC_WISH_SELECT_BASE}&order=created_at.desc&limit=48`, { method: "GET", headers });
            if (!resp.ok) {
              const d2 = await resp.text().catch(() => "");
              if (resp.status === 404 || resp.status === 400 || /public_wishes|PGRST205|42P01/i.test(d2)) {
                resp = await fetch(`${url}/rest/v1/wish_lanterns?select=${WISH_SELECT}&order=created_at.desc&limit=36`, { method: "GET", headers });
                if (!resp.ok) {
                  return sendJson(res, 200, { ok: true, wishes: [], fallback: true });
                }
              } else {
                return sendJson(res, 200, { ok: true, wishes: [], fallback: true });
              }
            }
          } else {
            return sendJson(res, 200, { ok: true, wishes: [], fallback: true });
          }
        }
        const rows = await resp.json();
        return sendJson(res, 200, { ok: true, wishes: Array.isArray(rows) ? rows.map(normalizeWishRow) : [] });
      } catch (err) {
        console.error("[api/bouquet] Wishes GET network error:", err && err.message ? err.message : err);
        return sendJson(res, 200, { ok: true, wishes: [], fallback: true });
      }
    }

    if (reqType === "group" || groupParam) {
      const id = groupParam || idParam;
      if (!ID_RE.test(id)) {
        return sendJson(res, 400, { ok: false, error: "Invalid group id" });
      }
      const { url, key } = getSupabaseConfig();
      if (!url || !key) {
        return sendJson(res, 503, { ok: false, fallback: true, error: "Supabase not configured" });
      }
      try {
        const { resp, errDetail } = await fetchGroupRowById(url, key, id);
        if (!resp.ok) {
          const detail = errDetail || await resp.text().catch(() => "");
          console.error("[api/bouquet] Supabase group GET error:", resp.status, detail.slice(0, 200));
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error", status: resp.status });
        }
        const rows = await resp.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return sendJson(res, 404, { ok: false, error: "Group bouquet not found" });
        }
        return sendJson(res, 200, { ok: true, group: normalizeGroupRow(rows[0]) });
      } catch (err) {
        console.error("[api/bouquet] Group GET network error:", err && err.message ? err.message : err);
        return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
      }
    }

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
        const { resp, errDetail } = await fetchGardenRow(url, key, id);
        if (!resp.ok) {
          const detail = errDetail || await resp.text().catch(() => "");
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
        const row = normalizeGardenRow(rows[0]);
        return sendJson(res, 200, { ok: true, garden: row, today: getWibDateStr(0) });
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
      const headers = {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      };
      let resp = await fetch(
        `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=id,payload,expires_at,is_permanent,tier,created_at&limit=1`,
        { method: "GET", headers }
      );
      if (!resp.ok && resp.status === 400) {
        const d0 = await resp.text().catch(() => "");
        if (/is_permanent|tier|PGRST204/i.test(d0)) {
          resp = await fetch(
            `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=id,payload,expires_at,created_at&limit=1`,
            { method: "GET", headers }
          );
        } else {
          console.error("[api/bouquet] Supabase GET error:", resp.status, d0.slice(0, 200));
          return sendJson(res, 502, {
            ok: false,
            fallback: true,
            error: "Upstream read error",
            status: resp.status,
            detail: d0.slice(0, 200),
          });
        }
      }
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
      const isPermanent = Boolean(
        row.is_permanent === true ||
        !row.expires_at ||
        (row.payload && (row.payload.is_permanent === true || row.payload.permanent === true))
      );
      const tier = row.tier || (row.payload && row.payload.tier) || (isPermanent ? "permanent" : "free");
      return sendJson(res, 200, {
        ok: true,
        id: row.id,
        payload: row.payload,
        expires_at: isPermanent ? null : row.expires_at,
        is_permanent: isPermanent,
        tier,
        created_at: row.created_at,
      });
    } catch (err) {
      console.error("[api/bouquet] GET network error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  // PATCH — daily watering, Love Pulse, Couple Song & Shared Photo for Couple Garden
  if (method === "PATCH") {
    const { url, key, anonKey } = getSupabaseConfig();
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
    const bodyType = String((body && body.type) || "").trim().toLowerCase();
    const action = String((body && body.action) || "water").trim().toLowerCase();

    // PATCH type="group" — add friend flower contribution or mark group bouquet delivered
    if (bodyType === "group") {
      if (!ID_RE.test(id)) {
        return sendJson(res, 400, { ok: false, error: "Invalid group id" });
      }
      try {
        const { resp: getResp, errDetail: gErr } = await fetchGroupRowById(url, key, id);
        if (!getResp.ok) {
          const detail = gErr || await getResp.text().catch(() => "");
          console.error("[api/bouquet] Supabase group PATCH read error:", getResp.status, detail.slice(0, 200));
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error", status: getResp.status });
        }
        const rows = await getResp.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return sendJson(res, 404, { ok: false, error: "Group bouquet not found" });
        }
        const row = normalizeGroupRow(rows[0]);
        const contribs = row.contributions.slice();

        if (action === "deliver") {
          const rawDeliveredId = String((body && body.delivered_bouquet_id) || "").trim();
          const deliveredId = rawDeliveredId && ID_RE.test(rawDeliveredId) ? rawDeliveredId : "";
          if (rawDeliveredId && !deliveredId) {
            return sendJson(res, 400, { ok: false, error: "Invalid delivered_bouquet_id" });
          }
          const patchCore = { is_delivered: true, delivered_bouquet_id: deliveredId };
          const patchFull = Object.assign({}, patchCore, { finalized: true });
          const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" };
          let pResp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers, body: JSON.stringify(patchFull) });
          if (!pResp.ok) {
            const detail = await pResp.text().catch(() => "");
            if (isMissingGroupAliasColumnError(pResp.status, detail)) {
              pResp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers, body: JSON.stringify(patchCore) });
            } else {
              console.error("[api/bouquet] Supabase group deliver PATCH error:", pResp.status, detail.slice(0, 200));
              return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pResp.status });
            }
          }
          if (!pResp.ok) {
            return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pResp.status });
          }
          return sendJson(res, 200, { ok: true, group: normalizeGroupRow(Object.assign({}, row, patchFull)) });
        }

        // action === "contribute"
        if (row.is_delivered) {
          return sendJson(res, 409, { ok: false, error: "Buket grup ini sudah dikirim ke penerima" });
        }
        if (contribs.length >= 24) {
          return sendJson(res, 409, { ok: false, error: "Batas maksimal 24 kuntum sahabat sudah penuh" });
        }
        const cName = sanitizeGardenText(body && body.name, 40);
        const cMsg = sanitizeGardenText(body && body.message, 160);
        if (!cName || !cMsg) {
          return sendJson(res, 400, { ok: false, error: "Nama dan pesan singkat wajib diisi" });
        }
        const cFlower = sanitizeGardenText(body && body.flower, 40) || "peony_higanbana";
        const cColor = sanitizeGardenText(body && body.color, 32) || "default";
        const cWord = sanitizeGardenText(body && body.word, 16).toUpperCase() || "BLOOM";
        contribs.push({
          id: generateShortId(6),
          name: cName,
          flower: cFlower,
          color: cColor,
          word: cWord,
          message: cMsg,
          at: new Date().toISOString(),
        });
        const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" };
        let pResp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers, body: JSON.stringify({ contributions: contribs, stems: contribs }) });
        if (!pResp.ok) {
          const detail = await pResp.text().catch(() => "");
          if (isMissingGroupAliasColumnError(pResp.status, detail)) {
            pResp = await fetch(`${url}/rest/v1/group_bouquets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers, body: JSON.stringify({ contributions: contribs }) });
          } else {
            console.error("[api/bouquet] Supabase group contribute PATCH error:", pResp.status, detail.slice(0, 200));
            return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pResp.status });
          }
        }
        if (!pResp.ok) {
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pResp.status });
        }
        return sendJson(res, 200, { ok: true, group: normalizeGroupRow(Object.assign({}, row, { contributions: contribs, stems: contribs })) });
      } catch (err) {
        console.error("[api/bouquet] Group PATCH network error:", err && err.message ? err.message : err);
        return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
      }
    }

    // PATCH type="wish" — append a warm reply to a lantern in public_wishes
    if (bodyType === "wish") {
      if (action !== "reply") {
        return sendJson(res, 400, { ok: false, error: "Unsupported wish action" });
      }
      if (!UUID_RE.test(id) && !ID_RE.test(id)) {
        return sendJson(res, 400, { ok: false, error: "Invalid wish id" });
      }
      const rText = sanitizeGardenText(body && body.text, 140);
      if (rText.length < 2) {
        return sendJson(res, 400, { ok: false, error: "Balasan minimal 2 karakter" });
      }
      const rName = sanitizeGardenText(body && body.name, 32) || "Anonim";
      const rHandle = sanitizeWishHandle(body && body.handle);
      const reply = { id: generateShortId(6), name: rName, handle: rHandle, text: rText, at: new Date().toISOString() };
      const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" };
      try {
        const gResp = await fetch(`${url}/rest/v1/public_wishes?id=eq.${encodeURIComponent(id)}&select=id,replies`, { method: "GET", headers });
        if (!gResp.ok) {
          const detail = await gResp.text().catch(() => "");
          if (gResp.status === 400 || gResp.status === 404 || /replies|public_wishes|PGRST204|PGRST205|42P01/i.test(detail)) {
            return sendJson(res, 200, { ok: true, fallback: true, id, reply, replies: [reply] });
          }
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error", status: gResp.status });
        }
        const rows = await gResp.json().catch(() => []);
        if (!Array.isArray(rows) || rows.length === 0) {
          return sendJson(res, 200, { ok: true, fallback: true, id, reply, replies: [reply] });
        }
        const existing = normalizeWishReplies(rows[0].replies);
        const nextReplies = existing.concat([reply]).slice(-15);
        const pResp = await fetch(`${url}/rest/v1/public_wishes?id=eq.${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: Object.assign({}, headers, { Prefer: "return=minimal" }),
          body: JSON.stringify({ replies: nextReplies }),
        });
        if (!pResp.ok) {
          const detail = await pResp.text().catch(() => "");
          if (pResp.status === 400 || pResp.status === 404 || /replies|PGRST204|42501/i.test(detail)) {
            return sendJson(res, 200, { ok: true, fallback: true, id, reply, replies: nextReplies });
          }
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pResp.status });
        }
        return sendJson(res, 200, { ok: true, id, reply, replies: nextReplies });
      } catch (err) {
        console.error("[api/bouquet] Wish reply PATCH network error:", err && err.message ? err.message : err);
        return sendJson(res, 200, { ok: true, fallback: true, id, reply, replies: [reply] });
      }
    }

    const partner = String((body && body.partner) || "a").trim().toLowerCase();
    const note = sanitizeGardenText(body && body.note, 180);
    if (!ID_RE.test(id)) {
      return sendJson(res, 400, { ok: false, error: "Invalid garden id" });
    }
    if ((action === "water" || action === "pulse") && partner !== "a" && partner !== "b") {
      return sendJson(res, 400, { ok: false, error: "Invalid partner role" });
    }
    try {
      const { resp: gResp, errDetail: gErr } = await fetchGardenRow(url, key, id);
      if (!gResp.ok) {
        const detail = gErr || await gResp.text().catch(() => "");
        console.error("[api/bouquet] Supabase garden PATCH read error:", gResp.status, detail.slice(0, 200));
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream read error", status: gResp.status });
      }
      const rows = await gResp.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return sendJson(res, 404, { ok: false, error: "Garden not found" });
      }
      const row = normalizeGardenRow(rows[0]);
      const curMeta = Object.assign({}, row.meta);
      const nextMeta = Object.assign({}, curMeta);
      const nextExtra = (row.extra_data && typeof row.extra_data === "object" && !Array.isArray(row.extra_data)) ? Object.assign({}, row.extra_data) : {};
      const today = getWibDateStr(0);
      const nowIso = new Date().toISOString();
      const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);

      const sendGardenPatch = async (patchCore, patchMeta, patchFull) => {
        const headers = {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        };
        const candidates = [patchFull, patchMeta, patchCore].filter((c) => c && Object.keys(c).length > 0);
        if (candidates.length === 0) return { ok: true };
        let lastStatus = 502;
        let lastDetail = "";
        for (let i = 0; i < candidates.length; i++) {
          const pResp = await fetch(`${url}/rest/v1/couple_gardens?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers,
            body: JSON.stringify(candidates[i]),
          });
          if (pResp.ok) return { ok: true };
          const retryDetail = await pResp.text().catch(() => "");
          lastStatus = pResp.status;
          lastDetail = retryDetail;
          if (i < candidates.length - 1 && isMissingGardenExtraColumnError(pResp.status, retryDetail)) {
            continue;
          }
          return { ok: false, status: pResp.status, detail: retryDetail };
        }
        return { ok: false, status: lastStatus, detail: lastDetail };
      };

      const attachOwner = (obj) => {
        if (!verifiedUserId) return obj;
        if (partner === "a") { obj.owner_a_id = verifiedUserId; obj.user_id = verifiedUserId; }
        else { obj.owner_b_id = verifiedUserId; obj.partner_b_user_id = verifiedUserId; }
        return obj;
      };

      if (action === "pulse") {
        const pulse = {
          by: partner,
          name: partner === "a" ? row.partner_a : row.partner_b,
          at: nowIso,
        };
        nextMeta.lastLovePulse = pulse;
        const patchMeta = { meta: nextMeta };
        const patchFull = attachOwner({
          last_pulse_by: pulse.name,
          last_pulse_at: nowIso,
          meta: nextMeta,
        });
        const pr = await sendGardenPatch({}, patchMeta, patchFull);
        if (!pr.ok) {
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pr.status });
        }
        const updated = normalizeGardenRow(Object.assign({}, row, {
          last_pulse_by: pulse.name,
          last_pulse_at: nowIso,
          meta: nextMeta,
        }));
        return sendJson(res, 200, {
          ok: true,
          garden: updated,
          today,
          pulse,
        });
      }

      if (action === "song") {
        const music = sanitizeGardenMusic(body && body.music);
        if (!music) return sendJson(res, 400, { ok: false, error: "Tautan lagu tidak valid (gunakan YouTube / HTTPS audio)" });
        nextMeta.music = music;
        nextExtra.musicLabel = music.label;
        const patchMeta = { meta: nextMeta };
        const patchFull = {
          music_type: music.type,
          music_source: music.source,
          extra_data: nextExtra,
          meta: nextMeta,
        };
        const pr = await sendGardenPatch({}, patchMeta, patchFull);
        if (!pr.ok) {
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pr.status });
        }
        const updated = normalizeGardenRow(Object.assign({}, row, patchFull));
        return sendJson(res, 200, {
          ok: true,
          garden: updated,
          today,
        });
      }

      if (action === "photo") {
        const cleanPhoto = sanitizeMetaPhoto(body && body.photo);
        if (cleanPhoto === null) return sendJson(res, 400, { ok: false, error: "Format foto tidak didukung atau terlalu besar" });
        nextMeta.photo = cleanPhoto;
        if (Buffer.byteLength(JSON.stringify(nextMeta), "utf8") >= 55000) {
          return sendJson(res, 413, { ok: false, error: "Ukuran foto melebihi batas penyimpanan taman" });
        }
        const patchMeta = { meta: nextMeta };
        const patchFull = { shared_photo: cleanPhoto, meta: nextMeta };
        const pr = await sendGardenPatch({}, patchMeta, patchFull);
        if (!pr.ok) {
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pr.status });
        }
        const updated = normalizeGardenRow(Object.assign({}, row, patchFull));
        return sendJson(res, 200, {
          ok: true,
          garden: updated,
          today,
        });
      }

      // Default action: "water" (with Dew Shield 1x default +1 per 7-day milestone & 10-note journal log)
      const prevA = row.last_watered_a || null;
      const prevB = row.last_watered_b || null;
      const prevStreak = Math.max(1, Number(row.streak_count) || 1);
      const alreadyWatered = (partner === "a" && prevA === today) || (partner === "b" && prevB === today);
      const nextA = partner === "a" ? today : prevA;
      const nextB = partner === "b" ? today : prevB;
      const lastMax = [prevA, prevB].filter(Boolean).sort().pop() || null;
      const gap = wibDayDiff(lastMax, today);

      let shields = Math.max(0, Math.min(3, Number(row.shield_count)));
      let shieldUsed = false;
      let shieldEarned = false;
      let nextStreak = prevStreak;

      if (alreadyWatered) {
        nextStreak = prevStreak;
      } else if (prevA !== today && prevB !== today) {
        if (gap === 1) {
          nextStreak = Math.min(9999, prevStreak + 1);
        } else if (gap === 2 && shields > 0) {
          nextStreak = Math.min(9999, prevStreak + 1);
          shields -= 1;
          shieldUsed = true;
          nextMeta.shieldUsedAt = today;
          nextExtra.shieldUsedAt = today;
        } else {
          nextStreak = 1;
        }
      } else {
        nextStreak = prevStreak === 1 ? 2 : prevStreak;
      }

      if (nextStreak > prevStreak && nextStreak % 7 === 0) {
        shields = Math.min(3, shields + 1);
        shieldEarned = true;
      }
      nextMeta.shields = shields;

      const existingNotes = Array.isArray(curMeta.notes) ? curMeta.notes.slice(-9) : [];
      if (note) {
        existingNotes.push({
          by: partner,
          name: partner === "a" ? row.partner_a : row.partner_b,
          text: note,
          at: nowIso,
        });
      }
      nextMeta.notes = existingNotes.slice(-10);

      const patchCore = {
        streak_count: nextStreak,
        last_watered_a: nextA,
        last_watered_b: nextB,
      };
      if (note) patchCore.daily_note = note;

      const patchMeta = Object.assign({}, patchCore, { meta: nextMeta });
      const patchFull = attachOwner(Object.assign({}, patchCore, {
        shield_count: shields,
        memory_logs: nextMeta.notes,
        extra_data: nextExtra,
        meta: nextMeta,
      }));
      const pr = await sendGardenPatch(patchCore, patchMeta, patchFull);
      if (!pr.ok) {
        console.error("[api/bouquet] Supabase garden PATCH write error:", pr.status, String(pr.detail || "").slice(0, 200));
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream patch error", status: pr.status });
      }
      const updated = normalizeGardenRow(Object.assign({}, row, patchCore, {
        shield_count: shields,
        memory_logs: nextMeta.notes,
        extra_data: nextExtra,
        meta: nextMeta,
      }));
      return sendJson(res, 200, {
        ok: true,
        garden: updated,
        today,
        alreadyWatered,
        bothWateredToday: nextA === today && nextB === today,
        streakIncreased: nextStreak > prevStreak,
        shieldUsed,
        shieldEarned,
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

  // Developer Suite endpoints — strictly gated to verified odyssiaaa@gmail.com Supabase Auth token
  if (body && typeof body.action === "string" && body.action.startsWith("dev_")) {
    const devAction = body.action.trim();
    const devAuth = await resolveVerifiedDeveloper(req, url, anonKey || key);
    if (!devAuth.ok) {
      return sendJson(res, 403, { ok: false, error: devAuth.error });
    }
    const dbKey = serviceKey || key;
    const dbHeaders = {
      apikey: dbKey,
      Authorization: `Bearer ${dbKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const fetchBouquetForDev = async (id) => {
      let resp = await fetch(
        `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=id,payload,expires_at,is_permanent,tier,created_at&limit=1`,
        { method: "GET", headers: dbHeaders }
      );
      if (!resp.ok && resp.status === 400) {
        const d0 = await resp.text().catch(() => "");
        if (/is_permanent|tier|PGRST204/i.test(d0)) {
          resp = await fetch(
            `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=id,payload,expires_at,created_at&limit=1`,
            { method: "GET", headers: dbHeaders }
          );
        }
      }
      if (!resp.ok) return { ok: false, status: resp.status, row: null };
      const rows = await resp.json().catch(() => []);
      if (!Array.isArray(rows) || rows.length === 0) return { ok: true, notFound: true, row: null };
      return { ok: true, row: rows[0] };
    };

    const patchBouquetForDev = async (id, fullPatch, fallbackPatch) => {
      let pResp = await fetch(`${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: Object.assign({}, dbHeaders, { Prefer: "return=minimal" }),
        body: JSON.stringify(fullPatch),
      });
      if (!pResp.ok && pResp.status === 400 && fallbackPatch) {
        const d0 = await pResp.text().catch(() => "");
        if (/is_permanent|tier|PGRST204/i.test(d0)) {
          pResp = await fetch(`${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: Object.assign({}, dbHeaders, { Prefer: "return=minimal" }),
            body: JSON.stringify(fallbackPatch),
          });
        } else {
          return { ok: false, status: pResp.status, detail: d0 };
        }
      }
      if (!pResp.ok) {
        const d1 = await pResp.text().catch(() => "");
        return { ok: false, status: pResp.status, detail: d1 };
      }
      return { ok: true };
    };

    const applyPermanentActivation = async (id, rawTier, rawMusicUrl) => {
      const safeTier = ALLOWED_DEV_TIERS.includes(rawTier) && rawTier !== "free" ? rawTier : "perm_basic";
      const parsedMusic = parseDevMusicOverride(rawMusicUrl);
      if (!parsedMusic.ok) {
        return sendJson(res, 400, { ok: false, error: parsedMusic.error });
      }
      const fetched = await fetchBouquetForDev(id);
      if (!fetched.ok) return sendJson(res, 502, { ok: false, error: "Gagal membaca buket dari database" });
      if (fetched.notFound || !fetched.row) return sendJson(res, 404, { ok: false, error: `Kode buket "${id}" tidak ditemukan` });

      const curPayload = fetched.row.payload && typeof fetched.row.payload === "object" && !Array.isArray(fetched.row.payload)
        ? Object.assign({}, fetched.row.payload)
        : {};
      delete curPayload.x;
      curPayload.is_permanent = true;
      curPayload.permanent = true;
      curPayload.tier = safeTier;
      if (!parsedMusic.empty) {
        curPayload.a = parsedMusic.audio;
        curPayload.musicType = parsedMusic.musicType;
        curPayload.musicSource = parsedMusic.musicSource;
        curPayload.musicStart = 0;
      }

      const pr = await patchBouquetForDev(
        id,
        { expires_at: null, is_permanent: true, tier: safeTier, payload: curPayload },
        { expires_at: null, payload: curPayload }
      );
      if (!pr.ok) {
        console.error("[api/bouquet] dev_make_permanent PATCH error:", pr.status, String(pr.detail || "").slice(0, 200));
        return sendJson(res, 502, { ok: false, error: "Gagal memperbarui status permanen di Supabase" });
      }
      return sendJson(res, 200, {
        ok: true,
        id,
        tier: safeTier,
        is_permanent: true,
        expires_at: null,
        musicUpdated: !parsedMusic.empty,
        recipient: sanitizeGardenText(curPayload.r || curPayload.recipient || "Kamu", 48),
        sender: sanitizeGardenText(curPayload.fr || curPayload.sender || "", 40),
        flower: sanitizeGardenText(curPayload.f || curPayload.flower || "peony_higanbana", 40),
        shortUrl: `${CANONICAL_BASE}/g/${id}`,
      });
    };

    try {
      if (devAction === "dev_list") {
        let bResp = await fetch(
          `${url}/rest/v1/bouquets?select=id,payload,expires_at,is_permanent,tier,capsule_open_at,capsule_notified,created_at&order=created_at.desc&limit=40`,
          { method: "GET", headers: dbHeaders }
        );
        if (!bResp.ok && bResp.status === 400) {
          const d0 = await bResp.text().catch(() => "");
          if (/capsule_open_at|capsule_notified|is_permanent|tier|PGRST204/i.test(d0)) {
            bResp = await fetch(
              `${url}/rest/v1/bouquets?select=id,payload,expires_at,is_permanent,tier,created_at&order=created_at.desc&limit=40`,
              { method: "GET", headers: dbHeaders }
            );
            if (!bResp.ok && bResp.status === 400) {
              bResp = await fetch(
                `${url}/rest/v1/bouquets?select=id,payload,expires_at,created_at&order=created_at.desc&limit=40`,
                { method: "GET", headers: dbHeaders }
              );
            }
          }
        }
        const rawBouquets = bResp.ok ? await bResp.json().catch(() => []) : [];
        const nowMs = Date.now();
        const bouquets = (Array.isArray(rawBouquets) ? rawBouquets : []).map((r) => {
          const pl = r && r.payload && typeof r.payload === "object" ? r.payload : {};
          const isPerm = Boolean(r.is_permanent === true || !r.expires_at || pl.is_permanent === true || pl.permanent === true);
          const expMs = r.expires_at ? Date.parse(r.expires_at) : null;
          const isExpired = !isPerm && Number.isFinite(expMs) && expMs <= nowMs;
          const status = isPerm ? "permanent" : (isExpired ? "expired" : "active");
          const capsuleOpenAt = r.capsule_open_at || (Number.isFinite(Number(pl.ul)) && Number(pl.ul) > 0 ? new Date(Number(pl.ul)).toISOString() : null);
          return {
            id: r.id,
            recipient: sanitizeGardenText(pl.r || pl.recipient || "Tanpa Nama", 48),
            sender: sanitizeGardenText(pl.fr || pl.sender || "", 40),
            flower: sanitizeGardenText(pl.f || pl.flower || "peony_higanbana", 40),
            word: sanitizeGardenText(pl.w || pl.word || "CRIMSON", 16).toUpperCase(),
            message: String(pl.m || pl.message || "").slice(0, 220),
            created_at: r.created_at || null,
            expires_at: isPerm ? null : (r.expires_at || null),
            is_permanent: isPerm,
            tier: r.tier || pl.tier || (isPerm ? "permanent" : "free"),
            status,
            capsule_open_at: capsuleOpenAt,
            capsule_notified: Boolean(r.capsule_notified),
            is_capsule: Boolean(capsuleOpenAt),
            musicType: String(pl.musicType || pl.mt || "default"),
            musicSource: String(pl.musicSource || pl.ms || ""),
            shortUrl: `${CANONICAL_BASE}/g/${r.id}`,
          };
        });

        let gResp = await fetch(
          `${url}/rest/v1/group_bouquets?select=id,code,recipient_name,creator_name,occasion,theme,stems,finalized,final_short_code,created_at&order=created_at.desc&limit=20`,
          { method: "GET", headers: dbHeaders }
        );
        if (!gResp.ok && gResp.status === 400) {
          gResp = await fetch(
            `${url}/rest/v1/group_bouquets?select=${GROUP_SELECT_BASE}&order=created_at.desc&limit=20`,
            { method: "GET", headers: dbHeaders }
          );
        }
        const rawGroups = gResp.ok ? await gResp.json().catch(() => []) : [];
        const groups = (Array.isArray(rawGroups) ? rawGroups : []).map((r) => {
          const stemsArr = Array.isArray(r.stems) ? r.stems : (Array.isArray(r.contributions) ? r.contributions : []);
          const code = String(r.code || r.id || "").trim();
          return {
            id: code,
            code,
            recipient: sanitizeGardenText(r.recipient_name || r.recipient || "Sahabat", 48),
            creator_name: sanitizeGardenText(r.creator_name || "", 40),
            occasion: sanitizeGardenText(r.occasion || "", 32),
            stem_count: stemsArr.length,
            finalized: Boolean(r.finalized || r.is_delivered),
            final_short_code: String(r.final_short_code || r.delivered_bouquet_id || "").trim(),
            created_at: r.created_at || null,
          };
        });

        let wResp = await fetch(
          `${url}/rest/v1/public_wishes?select=id,initials,flower_id,wish_text,color_hex,intent_tag,social_handle,replies,created_at&order=created_at.desc&limit=40`,
          { method: "GET", headers: dbHeaders }
        );
        if (!wResp.ok && (wResp.status === 400 || wResp.status === 404)) {
          wResp = await fetch(
            `${url}/rest/v1/public_wishes?select=${PUBLIC_WISH_SELECT_BASE}&order=created_at.desc&limit=40`,
            { method: "GET", headers: dbHeaders }
          );
        }
        const rawWishes = wResp.ok ? await wResp.json().catch(() => []) : [];
        const wishes = Array.isArray(rawWishes) ? rawWishes.map(normalizeWishRow) : [];

        return sendJson(res, 200, { ok: true, bouquets, groups, wishes });
      }

      if (devAction === "dev_make_permanent") {
        const id = extractShortCode(body.code || body.id || body.url);
        if (!id) {
          return sendJson(res, 400, { ok: false, error: "Masukkan URL atau kode buket 5–16 karakter yang valid" });
        }
        return await applyPermanentActivation(
          id,
          String(body.tier || "perm_basic").trim().toLowerCase(),
          body.musicUrl || ""
        );
      }

      if (devAction === "dev_edit_bouquet") {
        const id = extractShortCode(body.code || body.id || body.url);
        if (!id) {
          return sendJson(res, 400, { ok: false, error: "Kode buket tidak valid" });
        }
        const fetched = await fetchBouquetForDev(id);
        if (!fetched.ok) return sendJson(res, 502, { ok: false, error: "Gagal membaca buket dari database" });
        if (fetched.notFound || !fetched.row) return sendJson(res, 404, { ok: false, error: `Kode buket "${id}" tidak ditemukan` });

        const curPayload = fetched.row.payload && typeof fetched.row.payload === "object" && !Array.isArray(fetched.row.payload)
          ? Object.assign({}, fetched.row.payload)
          : {};

        if (body.recipient !== undefined) {
          const cleanRec = sanitizeGardenText(body.recipient, 48);
          delete curPayload.recipient;
          if (cleanRec) curPayload.r = cleanRec;
          else delete curPayload.r;
        }
        if (body.sender !== undefined) {
          const cleanSnd = sanitizeGardenText(body.sender, 40);
          delete curPayload.sender;
          if (cleanSnd) curPayload.fr = cleanSnd;
          else delete curPayload.fr;
        }
        if (body.word !== undefined) {
          const cleanWord = sanitizeGardenText(body.word, 16).toUpperCase();
          delete curPayload.word;
          if (cleanWord) curPayload.w = cleanWord;
        }
        if (body.message !== undefined) {
          const cleanMsg = String(body.message || "")
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
            .trim()
            .slice(0, 220);
          delete curPayload.message;
          if (cleanMsg) curPayload.m = cleanMsg;
          else delete curPayload.m;
        }
        if (body.musicUrl !== undefined) {
          const rawMusic = String(body.musicUrl || "").trim();
          if (rawMusic) {
            const parsedMusic = parseDevMusicOverride(rawMusic);
            if (!parsedMusic.ok) {
              return sendJson(res, 400, { ok: false, error: parsedMusic.error });
            }
            curPayload.a = parsedMusic.audio;
            curPayload.musicType = parsedMusic.musicType;
            curPayload.musicSource = parsedMusic.musicSource;
          } else if (body.clearMusic === true) {
            curPayload.a = "lana_yb";
            curPayload.musicType = "default";
            curPayload.musicSource = "default";
            curPayload.musicStart = 0;
          }
        }

        if (Buffer.byteLength(JSON.stringify(curPayload), "utf8") > MAX_PAYLOAD_BYTES) {
          return sendJson(res, 413, { ok: false, error: "Ukuran data buket melebihi batas 60KB" });
        }

        const pr = await patchBouquetForDev(id, { payload: curPayload }, null);
        if (!pr.ok) {
          console.error("[api/bouquet] dev_edit_bouquet PATCH error:", pr.status, String(pr.detail || "").slice(0, 200));
          return sendJson(res, 502, { ok: false, error: "Gagal menyimpan perubahan pesanan di Supabase" });
        }
        return sendJson(res, 200, {
          ok: true,
          id,
          recipient: curPayload.r || "",
          sender: curPayload.fr || "",
          word: curPayload.w || "",
          message: curPayload.m || "",
          musicType: curPayload.musicType || "default",
          musicSource: curPayload.musicSource || "",
        });
      }

      if (devAction === "dev_update_bouquet") {
        const id = extractShortCode(body.code || body.id || body.url);
        if (!id) {
          return sendJson(res, 400, { ok: false, error: "Kode buket tidak valid" });
        }
        const mode = String(body.mode || "").trim().toLowerCase();
        if (mode === "make_permanent") {
          return await applyPermanentActivation(
            id,
            String(body.tier || "perm_basic").trim().toLowerCase(),
            body.musicUrl || ""
          );
        }
        const fetched = await fetchBouquetForDev(id);
        if (!fetched.ok) return sendJson(res, 502, { ok: false, error: "Gagal membaca buket dari database" });
        if (fetched.notFound || !fetched.row) return sendJson(res, 404, { ok: false, error: `Kode buket "${id}" tidak ditemukan` });

        const curPayload = fetched.row.payload && typeof fetched.row.payload === "object" && !Array.isArray(fetched.row.payload)
          ? Object.assign({}, fetched.row.payload)
          : {};

        if (mode === "extend_7d") {
          const curExpMs = fetched.row.expires_at ? Date.parse(fetched.row.expires_at) : 0;
          const baseMs = Math.max(Date.now(), Number.isFinite(curExpMs) ? curExpMs : 0);
          const nextExpMs = baseMs + SEVEN_DAYS_MS;
          const nextExpIso = new Date(nextExpMs).toISOString();
          curPayload.x = nextExpMs;
          curPayload.is_permanent = false;
          curPayload.permanent = false;
          curPayload.tier = "free";
          const pr = await patchBouquetForDev(
            id,
            { expires_at: nextExpIso, is_permanent: false, tier: "free", payload: curPayload },
            { expires_at: nextExpIso, payload: curPayload }
          );
          if (!pr.ok) return sendJson(res, 502, { ok: false, error: "Gagal memperpanjang masa aktif buket" });
          return sendJson(res, 200, { ok: true, id, expires_at: nextExpIso, is_permanent: false, tier: "free" });
        }

        if (mode === "update_music") {
          const parsedMusic = parseDevMusicOverride(body.musicUrl || "");
          if (!parsedMusic.ok || parsedMusic.empty) {
            return sendJson(res, 400, { ok: false, error: parsedMusic.error || "URL lagu tidak boleh kosong" });
          }
          curPayload.a = parsedMusic.audio;
          curPayload.musicType = parsedMusic.musicType;
          curPayload.musicSource = parsedMusic.musicSource;
          curPayload.musicStart = 0;
          const pr = await patchBouquetForDev(id, { payload: curPayload }, null);
          if (!pr.ok) return sendJson(res, 502, { ok: false, error: "Gagal memperbarui lagu buket" });
          return sendJson(res, 200, { ok: true, id, musicType: parsedMusic.musicType, musicSource: parsedMusic.musicSource });
        }

        return sendJson(res, 400, { ok: false, error: "Unsupported update mode" });
      }

      if (devAction === "dev_delete_wish") {
        const id = String(body.id || "").trim();
        if (!UUID_RE.test(id)) {
          return sendJson(res, 400, { ok: false, error: "ID lentera tidak valid" });
        }
        const delResp = await fetch(`${url}/rest/v1/public_wishes?id=eq.${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: {
            apikey: dbKey,
            Authorization: `Bearer ${dbKey}`,
            Prefer: "return=minimal",
          },
        });
        if (!delResp.ok) {
          const detail = await delResp.text().catch(() => "");
          console.error("[api/bouquet] dev_delete_wish error:", delResp.status, detail.slice(0, 200));
          return sendJson(res, 502, { ok: false, error: "Gagal menghapus lentera dari database" });
        }
        return sendJson(res, 200, { ok: true, deletedId: id });
      }

      if (devAction === "dev_delete_wish_reply") {
        const wishId = String(body.wishId || body.id || "").trim();
        const replyId = String(body.replyId || "").trim();
        if (!UUID_RE.test(wishId)) {
          return sendJson(res, 400, { ok: false, error: "ID lentera tidak valid" });
        }
        if (!replyId || replyId.length > 32) {
          return sendJson(res, 400, { ok: false, error: "ID balasan tidak valid" });
        }
        const gResp = await fetch(
          `${url}/rest/v1/public_wishes?id=eq.${encodeURIComponent(wishId)}&select=id,replies&limit=1`,
          { method: "GET", headers: dbHeaders }
        );
        if (!gResp.ok) {
          return sendJson(res, 502, { ok: false, error: "Gagal membaca balasan lentera" });
        }
        const rows = await gResp.json().catch(() => []);
        if (!Array.isArray(rows) || rows.length === 0) {
          return sendJson(res, 404, { ok: false, error: "Lentera tidak ditemukan" });
        }
        const existing = normalizeWishReplies(rows[0].replies);
        const nextReplies = existing.filter((item) => item.id !== replyId);
        const pResp = await fetch(`${url}/rest/v1/public_wishes?id=eq.${encodeURIComponent(wishId)}`, {
          method: "PATCH",
          headers: Object.assign({}, dbHeaders, { Prefer: "return=minimal" }),
          body: JSON.stringify({ replies: nextReplies }),
        });
        if (!pResp.ok) {
          return sendJson(res, 502, { ok: false, error: "Gagal menghapus balasan lentera" });
        }
        return sendJson(res, 200, { ok: true, wishId, replyId, replies: nextReplies });
      }

      if (devAction === "dev_trigger_cron") {
        const cronHandler = require("./cron-capsules");
        const cronSecret = String(process.env.CRON_SECRET || "").trim();
        let capturedStatus = 200;
        let capturedRaw = "";
        const mockReq = {
          method: "POST",
          headers: cronSecret ? { authorization: `Bearer ${cronSecret}` } : {},
        };
        const mockRes = {
          statusCode: 200,
          setHeader() {},
          end(chunk) {
            capturedStatus = this.statusCode || 200;
            capturedRaw = String(chunk || "");
          },
        };
        await cronHandler(mockReq, mockRes);
        let parsed = {};
        try { parsed = capturedRaw ? JSON.parse(capturedRaw) : {}; } catch (_) {}
        return sendJson(res, capturedStatus, parsed);
      }

      if (devAction === "dev_stats") {
        const [totalBouquetsR, totalPermanentR, totalGardensR, totalGroupsR, totalWishesR, permRowsR, capsuleRowsR, settingsR] = await Promise.all([
          fetchExactTableCount(url, dbKey, "bouquets?select=id"),
          fetchExactTableCount(url, dbKey, "bouquets?select=id&or=(expires_at.is.null,is_permanent.eq.true)"),
          fetchExactTableCount(url, dbKey, "couple_gardens?select=id"),
          fetchExactTableCount(url, dbKey, "group_bouquets?select=id"),
          fetchExactTableCount(url, dbKey, "public_wishes?select=id"),
          fetch(`${url}/rest/v1/bouquets?or=(expires_at.is.null,is_permanent.eq.true)&select=id,tier,payload&limit=500`, { method: "GET", headers: dbHeaders }).catch(() => null),
          fetch(`${url}/rest/v1/bouquets?capsule_open_at=not.is.null&select=id,payload,capsule_open_at,capsule_notify_email,capsule_notified&order=capsule_open_at.asc&limit=12`, { method: "GET", headers: dbHeaders }).catch(() => null),
          fetch(`${url}/rest/v1/site_settings?key=eq.weekly_bloom_override&select=value,updated_at&limit=1`, { method: "GET", headers: dbHeaders }).catch(() => null),
        ]);
        let permCount = totalPermanentR.ok ? totalPermanentR.count : 0;
        if (!totalPermanentR.ok) {
          const fbPerm = await fetchExactTableCount(url, dbKey, "bouquets?select=id&expires_at=is.null");
          permCount = fbPerm.count;
        }
        let permRows = [];
        if (permRowsR && permRowsR.ok) {
          permRows = await permRowsR.json().catch(() => []);
        } else {
          const fbRowsR = await fetch(`${url}/rest/v1/bouquets?expires_at=is.null&select=id,payload&limit=500`, { method: "GET", headers: dbHeaders }).catch(() => null);
          if (fbRowsR && fbRowsR.ok) permRows = await fbRowsR.json().catch(() => []);
        }
        let basicCount = 0;
        let melodiCount = 0;
        let vipCount = 0;
        (Array.isArray(permRows) ? permRows : []).forEach((r) => {
          const pl = r && r.payload && typeof r.payload === "object" ? r.payload : {};
          const t = String(r.tier || pl.tier || "perm_basic").toLowerCase();
          if (t === "vip_custom") vipCount++;
          else if (t === "perm_melodi") melodiCount++;
          else basicCount++;
        });
        const totalRevenue = basicCount * 5000 + melodiCount * 15000 + vipCount * 35000;

        let scheduledCapsules = [];
        if (capsuleRowsR && capsuleRowsR.ok) {
          const cRows = await capsuleRowsR.json().catch(() => []);
          scheduledCapsules = (Array.isArray(cRows) ? cRows : []).map((r) => {
            const pl = r && r.payload && typeof r.payload === "object" ? r.payload : {};
            return {
              id: r.id,
              recipient: sanitizeGardenText(pl.r || pl.recipient || "Kamu", 48),
              sender: sanitizeGardenText(pl.fr || pl.sender || "", 40),
              capsule_open_at: r.capsule_open_at || null,
              capsule_notified: Boolean(r.capsule_notified),
              hasEmail: Boolean(r.capsule_notify_email),
            };
          });
        }

        let weeklyBloomOverride = null;
        if (settingsR && settingsR.ok) {
          const sRows = await settingsR.json().catch(() => []);
          const sVal = Array.isArray(sRows) && sRows[0] && sRows[0].value;
          if (sVal && typeof sVal === "object" && !Array.isArray(sVal) && Object.keys(sVal).length > 0) {
            weeklyBloomOverride = sVal;
          }
        }
        return sendJson(res, 200, {
          ok: true,
          stats: {
            totalBouquets: totalBouquetsR.count,
            totalPermanent: permCount,
            totalGardens: totalGardensR.count,
            totalGroups: totalGroupsR.count,
            totalWishes: totalWishesR.count,
          },
          health: {
            dbOk: Boolean(totalBouquetsR.ok),
            aiConfigured: Boolean(String(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || "").trim()),
            mailerConfigured: Boolean(String(process.env.RESEND_API_KEY || "").trim()),
          },
          revenue: {
            basicCount,
            melodiCount,
            vipCount,
            totalRevenue,
          },
          scheduledCapsules,
          weeklyBloomOverride,
        });
      }

      if (devAction === "dev_set_weekly_theme") {
        const mode = String(body.mode || "").trim().toLowerCase();
        const ov = body.override;
        let cleanOverride = {};
        if (mode !== "auto" && ov && typeof ov === "object" && !Array.isArray(ov)) {
          const rawIdx = Number(ov.index);
          if (Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < 8) {
            cleanOverride = {
              index: rawIdx,
              name: sanitizeGardenText(ov.name || "", 60),
              updatedBy: devAuth.user.email,
              updatedAt: new Date().toISOString(),
            };
          } else {
            const ovName = sanitizeGardenText(ov.name, 60);
            const ovFlower = sanitizeGardenText(ov.flower, 40);
            if (!ovName || !ovFlower) {
              return sendJson(res, 400, { ok: false, error: "Data tema mingguan tidak lengkap" });
            }
            cleanOverride = {
              name: ovName,
              flower: ovFlower,
              color: sanitizeGardenText(ov.color || "default", 32),
              theme: sanitizeGardenText(ov.theme || "blood_moon", 40),
              world: ALLOWED_WORLDS.includes(String(ov.world || "").toLowerCase()) ? String(ov.world).toLowerCase() : "sky",
              word: sanitizeGardenText(ov.word || "BLOOM", 16).toUpperCase(),
              updatedBy: devAuth.user.email,
              updatedAt: new Date().toISOString(),
            };
          }
        }
        const upResp = await fetch(`${url}/rest/v1/site_settings?on_conflict=key`, {
          method: "POST",
          headers: Object.assign({}, dbHeaders, { Prefer: "resolution=merge-duplicates,return=minimal" }),
          body: JSON.stringify({
            key: "weekly_bloom_override",
            value: cleanOverride,
            updated_at: new Date().toISOString(),
          }),
        });
        if (!upResp.ok) {
          const detail = await upResp.text().catch(() => "");
          console.error("[api/bouquet] dev_set_weekly_theme error:", upResp.status, detail.slice(0, 200));
          return sendJson(res, 502, { ok: false, error: "Gagal menyimpan override tema mingguan" });
        }
        return sendJson(res, 200, {
          ok: true,
          weeklyBloomOverride: Object.keys(cleanOverride).length > 0 ? cleanOverride : null,
        });
      }

      return sendJson(res, 400, { ok: false, error: "Unknown developer action" });
    } catch (err) {
      console.error("[api/bouquet] Developer action error:", devAction, err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, error: "Network error" });
    }
  }

  // POST type="wish" — launch an anonymous wish lantern into public_wishes (fallback wish_lanterns)
  if (body && body.type === "wish") {
    const message = sanitizeGardenText(body.wish_text || body.message, 160);
    if (message.length < 3) {
      return sendJson(res, 400, { ok: false, error: "Pesan harapan minimal 3 karakter" });
    }
    const flowerType = sanitizeGardenText(body.flower_id || body.flower_type || body.flower, 40) || "peony_higanbana";
    const rawTone = sanitizeGardenText(body.color_tone || body.tone, 16).toLowerCase();
    const rawHex = sanitizeGardenText(body.color_hex, 16);
    const colorTone = ALLOWED_WISH_TONES.includes(rawTone)
      ? rawTone
      : (HEX_TO_TONE[rawHex.toLowerCase()] || "gold");
    const colorHex = /^#[0-9a-f]{6}$/i.test(rawHex) ? rawHex.toUpperCase() : (TONE_TO_HEX[colorTone] || "#F6C978");
    const alias = sanitizeGardenText(body.initials || body.alias, 32) || "Anonim";
    const rawIntent = sanitizeGardenText(body.intent_tag || body.intent, 16).toLowerCase();
    const intentTag = ALLOWED_WISH_INTENTS.includes(rawIntent) ? rawIntent : "doa";
    const socialHandle = sanitizeWishHandle(body.social_handle || body.handle || "");
    const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);
    const pubBase = { initials: alias, flower_id: flowerType, wish_text: message, color_hex: colorHex };
    const pubRich = Object.assign({}, pubBase, { intent_tag: intentTag, social_handle: socialHandle, replies: [] });
    const pubRichWithUser = verifiedUserId ? Object.assign({}, pubRich, { user_id: verifiedUserId }) : pubRich;
    const legacyBase = { message, flower_type: flowerType, color_tone: colorTone, alias };
    const legacyWithUser = verifiedUserId ? Object.assign({}, legacyBase, { user_id: verifiedUserId }) : legacyBase;
    const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
    try {
      const tries = [
        { table: "public_wishes", payload: pubRichWithUser },
        ...(verifiedUserId ? [{ table: "public_wishes", payload: pubRich }] : []),
        { table: "public_wishes", payload: pubBase },
        { table: "wish_lanterns", payload: legacyWithUser },
        ...(verifiedUserId ? [{ table: "wish_lanterns", payload: legacyBase }] : []),
      ];
      let resp = null;
      let lastDetail = "";
      for (let i = 0; i < tries.length; i++) {
        resp = await fetch(`${url}/rest/v1/${tries[i].table}`, { method: "POST", headers, body: JSON.stringify(tries[i].payload) });
        if (resp.ok) break;
        lastDetail = await resp.text().catch(() => "");
        if (resp.status === 404 || resp.status === 400 || /public_wishes|wish_lanterns|intent_tag|social_handle|replies|user_id|PGRST204|PGRST205|42P01/i.test(lastDetail)) {
          continue;
        }
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream write error", status: resp.status });
      }
      if (!resp || !resp.ok) {
        return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream write error", detail: lastDetail.slice(0, 160) });
      }
      const created = await resp.json().catch(() => []);
      const baseRow = Array.isArray(created) && created[0]
        ? Object.assign({ intent_tag: intentTag, social_handle: socialHandle, replies: [] }, created[0])
        : Object.assign({ id: generateShortId(8), created_at: new Date().toISOString() }, pubRich, legacyBase);
      if (!baseRow.intent_tag) baseRow.intent_tag = intentTag;
      if (!baseRow.social_handle && socialHandle) baseRow.social_handle = socialHandle;
      const row = normalizeWishRow(baseRow);
      return sendJson(res, 201, { ok: true, wish: row });
    } catch (err) {
      console.error("[api/bouquet] Wish POST network error:", err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
    }
  }

  // POST type="group" — create a new Circle / Group Bouquet ("Buket Rame-Rame")
  if (body && body.type === "group") {
    const title = sanitizeGardenText(body.title, 80);
    const recipient = sanitizeGardenText(body.recipient, 48);
    const creatorName = sanitizeGardenText(body.creator_name, 40);
    if (!title || !recipient || !creatorName) {
      return sendJson(res, 400, { ok: false, error: "Judul, nama penerima, dan namamu wajib diisi" });
    }
    const rawOcc = sanitizeGardenText(body.occasion, 24).toLowerCase();
    const occasion = ALLOWED_OCCASIONS.includes(rawOcc) ? rawOcc : "wisuda";
    const wrapPaper = sanitizeGardenText(body.wrap_paper, 32) || "velvet_maroon";
    const rawWorld = sanitizeGardenText(body.world_theme, 20).toLowerCase();
    const worldTheme = ALLOWED_WORLDS.includes(rawWorld) ? rawWorld : "sky";
    const initFlower = sanitizeGardenText(body.initialFlower, 40);
    const initMsg = sanitizeGardenText(body.initialMessage, 160);
    const initColor = sanitizeGardenText(body.initialColor, 32) || "default";
    const initWord = sanitizeGardenText(body.initialWord, 16).toUpperCase() || "BLOOM";
    const nowIso = new Date().toISOString();
    const contributions = (initFlower || initMsg)
      ? [{
          id: generateShortId(6),
          name: creatorName,
          flower: initFlower || "velvet_rose",
          color: initColor,
          word: initWord,
          message: initMsg || "Semoga selalu bahagia dan penuh berkah!",
          at: nowIso,
        }]
      : [];
    const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);

    for (let attempt = 0; attempt < 3; attempt++) {
      const id = generateShortId(6);
      const baseRow = {
        id,
        title,
        recipient,
        occasion,
        creator_name: creatorName,
        wrap_paper: wrapPaper,
        world_theme: worldTheme,
        contributions,
        is_delivered: false,
        delivered_bouquet_id: "",
      };
      const rowFull = Object.assign({}, baseRow, {
        code: id,
        recipient_name: recipient,
        theme: sanitizeGardenText(body.theme, 40) || "blood_moon",
        stems: contributions,
        finalized: false,
      });
      if (verifiedUserId) rowFull.creator_user_id = verifiedUserId;
      const rowBaseUser = verifiedUserId ? Object.assign({}, baseRow, { creator_user_id: verifiedUserId }) : null;
      const candidates = [rowFull, rowBaseUser, baseRow].filter(Boolean);
      try {
        let resp = null;
        let lastDetail = "";
        for (let ci = 0; ci < candidates.length; ci++) {
          resp = await fetch(`${url}/rest/v1/group_bouquets`, {
            method: "POST",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify(candidates[ci]),
          });
          if (resp.ok || resp.status === 409) break;
          lastDetail = await resp.text().catch(() => "");
          if (ci < candidates.length - 1 && isMissingGroupAliasColumnError(resp.status, lastDetail)) {
            continue;
          }
          console.error("[api/bouquet] Supabase group POST error:", resp.status, lastDetail.slice(0, 200));
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream write error", status: resp.status });
        }
        if (resp.status === 409) continue;
        if (!resp.ok) {
          console.error("[api/bouquet] Supabase group POST error:", resp.status, lastDetail.slice(0, 200));
          return sendJson(res, 502, { ok: false, fallback: true, error: "Upstream write error", status: resp.status });
        }
        const collabUrl = `${CANONICAL_BASE}/?group=${id}`;
        return sendJson(res, 201, {
          ok: true,
          id,
          group: normalizeGroupRow(Object.assign({}, rowFull, { created_at: nowIso })),
          collabUrl,
          shortUrl: collabUrl,
        });
      } catch (err) {
        console.error("[api/bouquet] Group POST network error:", err && err.message ? err.message : err);
        return sendJson(res, 502, { ok: false, fallback: true, error: "Network error" });
      }
    }
    return sendJson(res, 503, { ok: false, fallback: true, error: "Could not allocate group id" });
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
    const annivRaw = String(body.anniversary || "").trim();
    const anniversary = ISO_DATE_RE.test(annivRaw) ? annivRaw : "";
    const capsule7 = sanitizeGardenText(body.capsule7, 240);
    const capsule30 = sanitizeGardenText(body.capsule30, 240);
    const music = sanitizeGardenMusic(body.music) || { type: "default", source: "default", label: "Lana Del Rey" };
    const today = getWibDateStr(0);
    const nowIso = new Date().toISOString();
    const notes = dailyNote ? [{ by: "a", name: partnerA, text: dailyNote, at: nowIso }] : [];
    const rawLp = body.lovePhilosophy && typeof body.lovePhilosophy === "object" ? body.lovePhilosophy : null;
    const lovePhilosophy = rawLp && (rawLp.poetic_title || rawLp.deep_meaning)
      ? {
          poetic_title: sanitizeGardenText(rawLp.poetic_title, 72),
          deep_meaning: sanitizeGardenText(rawLp.deep_meaning, 280),
        }
      : null;
    const extraData = { musicLabel: music.label };
    if (lovePhilosophy) extraData.lovePhilosophy = lovePhilosophy;
    const meta = {
      anniversary,
      capsule7,
      capsule30,
      shields: 1,
      shieldUsedAt: null,
      lastLovePulse: null,
      music,
      photo: "",
      notes,
      lovePhilosophy,
    };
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
      const rowMeta = Object.assign({}, row, { meta });
      const rowFull = Object.assign({}, row, {
        anniversary_date: anniversary || null,
        capsule_7_msg: capsule7,
        capsule_30_msg: capsule30,
        music_type: music.type,
        music_source: music.source,
        shared_photo: "",
        memory_logs: notes,
        last_pulse_by: "",
        last_pulse_at: null,
        shield_count: 1,
        extra_data: extraData,
        meta,
      });
      if (verifiedUserId) {
        rowFull.user_id = verifiedUserId;
        rowFull.owner_a_id = verifiedUserId;
      }
      const candidates = [rowFull, rowMeta, row];
      try {
        let resp = null;
        let lastDetail = "";
        for (let ci = 0; ci < candidates.length; ci++) {
          resp = await fetch(`${url}/rest/v1/couple_gardens`, {
            method: "POST",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify(candidates[ci]),
          });
          if (resp.ok || resp.status === 409) break;
          lastDetail = await resp.text().catch(() => "");
          if (ci < candidates.length - 1 && isMissingGardenExtraColumnError(resp.status, lastDetail)) {
            continue;
          }
          console.error("[api/bouquet] Supabase garden POST error:", resp.status, lastDetail.slice(0, 200));
          return sendJson(res, 502, {
            ok: false,
            fallback: true,
            error: "Upstream write error",
            status: resp.status,
            detail: lastDetail.slice(0, 200),
          });
        }
        if (resp.status === 409) continue;
        if (!resp.ok) {
          console.error("[api/bouquet] Supabase garden POST error:", resp.status, lastDetail.slice(0, 200));
          return sendJson(res, 502, {
            ok: false,
            fallback: true,
            error: "Upstream write error",
            status: resp.status,
            detail: lastDetail.slice(0, 200),
          });
        }
        const gardenUrl = `${CANONICAL_BASE}/?garden=${id}`;
        return sendJson(res, 201, {
          ok: true,
          id,
          garden: normalizeGardenRow(Object.assign({}, rowFull, { created_at: nowIso })),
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
  const capsuleOpenAtIso = parseCapsuleOpenAt(body && body.capsule_open_at, payload && payload.ul);
  const capsuleNotifyEmail = capsuleOpenAtIso ? sanitizeNotifyEmail(body && body.capsule_notify_email) : null;
  const nowMs = Date.now();
  let expiresAt;
  if (isAdmin && body && body.isPermanent === true) {
    expiresAt = null;
  } else if (capsuleOpenAtIso) {
    const capsuleOpenMs = Date.parse(capsuleOpenAtIso);
    const minExpMs = Math.max(nowMs + SEVEN_DAYS_MS, capsuleOpenMs + SEVEN_DAYS_MS);
    expiresAt = new Date(Math.min(minExpMs, nowMs + MAX_CAPSULE_EXPIRY_MS)).toISOString();
  } else {
    expiresAt = new Date(nowMs + SEVEN_DAYS_MS).toISOString();
  }

  const cleanupPromise = cleanupExpiredBouquets(url, serviceKey);
  const verifiedUserId = await resolveVerifiedUserId(req, url, anonKey || key);
  const maxAttempts = useCustomSlug ? 1 : 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const id = useCustomSlug ? rawCustomSlug : generateShortId(6);
    const baseInsert = { id, payload, expires_at: expiresAt };
    const insertWithCapsule = capsuleOpenAtIso
      ? Object.assign({}, baseInsert, {
          capsule_open_at: capsuleOpenAtIso,
          capsule_notify_email: capsuleNotifyEmail,
          capsule_notified: false,
        })
      : baseInsert;
    const insertRow = verifiedUserId ? Object.assign({}, insertWithCapsule, { user_id: verifiedUserId }) : insertWithCapsule;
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
      if (!resp.ok && (verifiedUserId || capsuleOpenAtIso)) {
        const retryDetail = await resp.text().catch(() => "");
        const missingCol = isMissingUserIdColumnError(resp.status, retryDetail) ||
          (resp.status === 400 && /capsule_open_at|capsule_notify_email|capsule_notified|PGRST204/i.test(String(retryDetail || "")));
        if (missingCol) {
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
