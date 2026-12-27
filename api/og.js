"use strict";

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

function escXml(s) {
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

function formatToHeading(raw) {
  const t = clampText(raw, 40);
  if (!t) return "Untuk Kamu";
  if (/^(untuk|for|pour)\b/i.test(t)) return t;
  return `Untuk ${t}`;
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

function buildOgSvg({ recipient, sender, flowerName, word }) {
  const heading = escXml(formatToHeading(recipient));
  const fLabel = escXml(clampText(flowerName, 44) || "3D Botanical Bouquet");
  const wLabel = escXml(clampText(word, 16).toUpperCase() || "CRIMSON");
  const fromLine = sender ? `Dari ${escXml(clampText(sender, 36))}` : "Undangan Bunga 3D Interaktif";
  const ringWord = `${wLabel} · ${wLabel} · ${wLabel}`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="#280814"/>
      <stop offset="52%" stop-color="#130509"/>
      <stop offset="100%" stop-color="#070204"/>
    </radialGradient>
    <radialGradient id="roseAura" cx="50%" cy="45%" r="36%">
      <stop offset="0%" stop-color="#B81D3A" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#D4AF77" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#D4AF77" stop-opacity="0.12"/>
      <stop offset="50%" stop-color="#F3D6A4" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#D4AF77" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="titleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF5F0"/>
      <stop offset="100%" stop-color="#E7C8CE"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bgGlow)"/>
  <rect width="1200" height="630" fill="url(#roseAura)"/>

  <!-- Double Champagne Gold Royal Frame -->
  <rect x="34" y="34" width="1132" height="562" rx="18" fill="none" stroke="#D4AF77" stroke-opacity="0.48" stroke-width="1.5"/>
  <rect x="46" y="46" width="1108" height="538" rx="12" fill="none" stroke="#B81D3A" stroke-opacity="0.34" stroke-width="1"/>

  <!-- Subtle corner diamonds -->
  <polygon points="600,26 609,34 600,42 591,34" fill="#F3D6A4"/>
  <polygon points="600,588 609,596 600,604 591,596" fill="#F3D6A4"/>

  <!-- Stylized Word-Art Botanical Emblem -->
  <g transform="translate(600,152)">
    <circle cx="0" cy="0" r="64" fill="#18050C" stroke="#D4AF77" stroke-opacity="0.58" stroke-width="1.4"/>
    <circle cx="0" cy="0" r="55" fill="none" stroke="#FF4D6D" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="3 4"/>
    <text x="0" y="-22" text-anchor="middle" fill="#FF6B86" font-family="Georgia, serif" font-size="11" letter-spacing="4" opacity="0.72">${escXml(ringWord.slice(0, 26))}</text>
    <text x="0" y="14" text-anchor="middle" fill="#F6DFB8" font-family="Georgia, 'Times New Roman', serif" font-size="40" font-weight="600" letter-spacing="4">F✦O</text>
    <text x="0" y="36" text-anchor="middle" fill="#D4AF77" font-family="Georgia, serif" font-size="10" letter-spacing="3.5" opacity="0.82">ATELIER</text>
  </g>

  <!-- Eyebrow -->
  <text x="600" y="256" text-anchor="middle" fill="#D4AF77" font-family="Georgia, 'Times New Roman', serif" font-size="16" letter-spacing="6">MAISON DE SANG · FLORIST ODYSSIA</text>
  <line x1="340" y1="274" x2="860" y2="274" stroke="url(#goldLine)" stroke-width="1"/>

  <!-- Recipient Heading -->
  <text x="600" y="352" text-anchor="middle" fill="url(#titleGrad)" font-family="Georgia, 'Times New Roman', serif" font-size="66" font-style="italic" font-weight="600">${heading}</text>

  <!-- Flower Species & Word Badge -->
  <text x="600" y="408" text-anchor="middle" fill="#FF8DA3" font-family="Georgia, serif" font-size="24" letter-spacing="1.5">${fLabel}</text>

  <!-- Sender / Subtitle -->
  <text x="600" y="454" text-anchor="middle" fill="#D5B8C0" font-family="Georgia, serif" font-size="20" font-style="italic">${fromLine}</text>

  <!-- Word-Art Whisper Pill -->
  <rect x="430" y="486" width="340" height="40" rx="20" fill="#2A0814" fill-opacity="0.72" stroke="#D4AF77" stroke-opacity="0.40" stroke-width="1"/>
  <text x="600" y="512" text-anchor="middle" fill="#F3D6A4" font-family="Courier New, monospace" font-size="15" letter-spacing="3">✦ ${wLabel} · 3D BLOOM ✦</text>

  <!-- Footer -->
  <text x="600" y="564" text-anchor="middle" fill="#A98C94" font-family="Courier New, monospace" font-size="13" letter-spacing="2">floristodyssia.vercel.app</text>
</svg>`;
}

module.exports = async function handler(req, res) {
  const reqUrl = new URL(req.url || "/api/og", CANONICAL_BASE);
  const id = String((req.query && req.query.id) || reqUrl.searchParams.get("id") || "").trim();

  let recipient = clampText(reqUrl.searchParams.get("to") || "", 40);
  let sender = clampText(reqUrl.searchParams.get("from") || "", 36);
  let flowerId = clampText(reqUrl.searchParams.get("flower") || "", 32);
  let word = clampText(reqUrl.searchParams.get("word") || "", 16);

  if (ID_RE.test(id)) {
    const payload = await fetchBouquetPayload(id);
    if (payload && typeof payload === "object") {
      recipient = clampText(payload.r || payload.recipient || recipient, 40);
      sender = clampText(payload.fr || payload.sender || sender, 36);
      flowerId = clampText(payload.f || payload.flower || flowerId, 32);
      word = clampText(payload.w || payload.word || word, 16);
    }
  }

  const flowerName = FLOWER_LABELS[flowerId] || (flowerId ? flowerId.replace(/_/g, " ") : "Crimson Peony × Higanbana");
  const svg = buildOgSvg({ recipient, sender, flowerName, word });

  res.statusCode = 200;
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  res.end(svg);
};
