"use strict";

const fs = require("fs");
const path = require("path");

const ID_RE = /^[A-Za-z0-9_-]{5,16}$/;
const CANONICAL_BASE = "https://floristodyssia.vercel.app";

const FLOWER_LABELS = {
  peony_higanbana: "Crimson Peony × Higanbana",
  velvet_rose: "Velvet Heritage Rose",
  spider_lily: "Weeping Red Spider Lily",
  royal_iris: "Royal Violet & Iris",
  sakura: "Moonlit Sakura Blossoms",
  sacred_lotus: "Midnight Sacred Lotus",
  stargazer: "Stargazer Lily",
  moon_orchid: "Moonlight Orchid",
  blue_dandelion: "Blue Dandelion Wish Puff",
  hydrangea: "Hydrangea Cluster",
  calla_noir: "Calla Lily Noir",
  camellia: "Camellia Japonica",
  silk_peonies: "Silk Peonies Bouquet",
  lavender_sprigs: "Lavender Mist",
  midnight_tulip: "Opal Midnight Tulip",
  kokina_bouquet: "Winter Kokina Bouquet",
  lily_of_the_valley: "Lily of the Valley",
  babys_breath: "Baby's Breath Cloud",
  black_dahlia: "Black Dahlia Noir",
  sunflower_ember: "Ember Sunflower",
  blue_hydrangea: "Sapphire Hydrangea",
  white_camellia: "Ivory Camellia",
  crimson_carnation: "Crimson Carnation",
  amethyst_lily: "Amethyst Calla",
};

function getSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const key = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  return { url, key };
}

function escAttr(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clampText(s, maxLen) {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

async function fetchBouquetPayload(id) {
  const { url, key } = getSupabaseConfig();
  if (!url || !key || !ID_RE.test(id)) return null;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
  try {
    const endpoint = `${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(id)}&select=payload&limit=1`;
    const resp = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return null;
    const rows = await resp.json();
    if (!Array.isArray(rows) || !rows.length || !rows[0].payload) return null;
    return rows[0].payload;
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let cachedHtml = "";
function loadIndexHtml() {
  if (cachedHtml) return cachedHtml;
  const candidates = [
    path.join(process.cwd(), "index.html"),
    path.join(__dirname, "..", "index.html"),
  ];
  for (const p of candidates) {
    try {
      cachedHtml = fs.readFileSync(p, "utf8");
      return cachedHtml;
    } catch (_) {}
  }
  return "<!DOCTYPE html><html lang=\"id\"><head><meta charset=\"UTF-8\"><title>Florist Odyssia</title></head><body><script>location.replace('/');</script></body></html>";
}

function replaceMeta(html, attrName, attrVal, content) {
  const re = new RegExp(`(<meta\\s+${attrName}="${attrVal}"\\s+content=")[^"]*("\\s*/?>)`, "i");
  if (re.test(html)) return html.replace(re, `$1${escAttr(content)}$2`);
  return html;
}

module.exports = async function handler(req, res) {
  const reqUrl = new URL(req.url || "/", CANONICAL_BASE);
  const id = String((req.query && req.query.id) || reqUrl.searchParams.get("id") || "").trim();

  let html = loadIndexHtml();
  if (!/<base\s/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  <base href="/" />`);
  }

  let recipient = "Kamu";
  let sender = "";
  let flowerName = "Crimson Peony × Higanbana";
  let shareUrl = `${CANONICAL_BASE}/`;
  let ogImage = `${CANONICAL_BASE}/Logo%20floristodyssia.png`;

  if (ID_RE.test(id)) {
    shareUrl = `${CANONICAL_BASE}/g/${encodeURIComponent(id)}`;
    ogImage = `${CANONICAL_BASE}/api/og?id=${encodeURIComponent(id)}`;
    const payload = await fetchBouquetPayload(id);
    if (payload && typeof payload === "object") {
      recipient = clampText(payload.r || payload.recipient || "Kamu", 42) || "Kamu";
      sender = clampText(payload.fr || payload.sender || "", 36);
      const fid = clampText(payload.f || payload.flower || "", 32);
      flowerName = FLOWER_LABELS[fid] || flowerName;
    }
  }

  const title = `Untuk ${recipient} — Florist Odyssia`;
  const desc = sender
    ? `${sender} mengirimkan ${flowerName} 3D interaktif lengkap dengan musik & kartu surat bangsawan.`
    : `Sebuah hadiah ${flowerName} 3D interaktif telah dikirim untukmu — ketuk untuk memecahkan segel lilin.`;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escAttr(title)}</title>`);
  html = replaceMeta(html, "property", "og:url", shareUrl);
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", desc);
  html = replaceMeta(html, "property", "og:image", ogImage);
  html = replaceMeta(html, "property", "og:image:width", "1200");
  html = replaceMeta(html, "property", "og:image:height", "630");
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", desc);
  html = replaceMeta(html, "name", "twitter:image", ogImage);

  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  res.end(html);
};
