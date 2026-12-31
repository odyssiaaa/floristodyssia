/**
 * Florist Odyssia — Maison de Sang HD 3D Botanical Studio & Digital Gift Atelier
 * Features:
 * - True Retina HD (dpr <= 2.5, zero mobile downscale) + Smart LOD stride
 * - HD Volumetric 3D rendering (5x7 crisp grid + bilinear micro-splat)
 * - True 3D World-Space Sky Dome + 4-pass occlusion + 2-layer Z-tested crystal glass
 * - Polaroid Velvet Maroon Memory Frame & CORS-safe Voice Note URL playback
 * - Secret PIN / Riddle Lock & Time-Capsule Unlock Schedule gating the Wax Seal
 * - Long-Press Wish (1.5s charging ring) & Triple-Tap Bloom Shockwave + floating wishes
 * - Instant 9:16 1080x1920 Story Moment Share (Web Share API / PNG fallback)
 * - 4 HD Export Presets + 10s/15s/30s Video Recorder with baked caption & signature
 * - Handwritten Signature Pad, Botanical Certificate, Beat-Reactive pulse & Shake meteors
 * - 100% Free 7-day links (#g=...) + 4-Tier Package Catalog (Rp2k–Rp50k)
 */
(() => {
  "use strict";

  const WHATSAPP_NUMBER = "6281211713200";
  const CANONICAL_ORIGIN = "https://floristodyssia.vercel.app";
  const brandLogoImg = new Image();
  brandLogoImg.crossOrigin = "anonymous";
  brandLogoImg.src = "./stemp%20floristodyssia.png";

  function getShareBaseUrl() {
    if (window.location.origin === "null" || window.location.protocol === "file:") {
      return `${CANONICAL_ORIGIN}/`;
    }
    return `${window.location.origin}${window.location.pathname}`;
  }

  function safeCanvasToDataUrl(c) {
    try { return c.toDataURL("image/png"); }
    catch (_) { return ""; }
  }

  function drawVectorFallbackEmblem(g, cx, cy, r) {
    g.save();
    const grad = g.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    grad.addColorStop(0, "#b81d3a");
    grad.addColorStop(0.65, "#6b0d22");
    grad.addColorStop(1, "#2a050d");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(243, 201, 139, 0.85)";
    g.lineWidth = Math.max(1.5, r * 0.08);
    g.stroke();
    g.fillStyle = "#f8ecee";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${Math.round(r * 0.72)}px "Cormorant Garamond", Georgia, serif`;
    g.fillText("F✦O", cx, cy + r * 0.04);
    g.restore();
  }

  function drawBrandEmblem(g, cx, cy, r) {
    if (window.location.protocol === "file:" || !brandLogoImg.complete || brandLogoImg.naturalWidth <= 0) {
      drawVectorFallbackEmblem(g, cx, cy, r);
      return;
    }
    const nw = brandLogoImg.naturalWidth, nh = brandLogoImg.naturalHeight;
    const sq = Math.min(nw, nh);
    const sx = (nw - sq) * 0.5, sy = (nh - sq) * 0.5;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();
    const d = r * 2 * 1.22;
    g.drawImage(brandLogoImg, sx, sy, sq, sq, cx - d * 0.5, cy - d * 0.5, d, d);
    const vig = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    vig.addColorStop(0, "rgba(8, 2, 5, 0)");
    vig.addColorStop(1, "rgba(8, 2, 5, 0.86)");
    g.fillStyle = vig;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.restore();
    g.save();
    g.strokeStyle = "rgba(243, 201, 139, 0.78)";
    g.lineWidth = Math.max(1.5, r * 0.07);
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.stroke();
    g.restore();
  }
  const FREE_LINK_DAYS = 7;
  const FREE_LINK_MS = FREE_LINK_DAYS * 24 * 60 * 60 * 1000;
  const ASCII_RAMP = ".,:;+*#%@";
  const RAMP_LEN = ASCII_RAMP.length;
  const EMPTY_IMG_DATA_URI = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const HEAVY_MODAL_IDS = new Set([
    "oracleModal", "devSuiteModal", "conservatoryModal",
    "gardenCreateModal", "gardenInviteModal", "gardenWaterModal",
    "groupCreateModal", "groupContribModal", "groupDeliveredModal",
    "hauteCoutureModal", "matchmakerModal", "wishComposeModal",
    "catalogModal", "exportModal",
  ]);
  let heavyModalOpen = false;
  let lastThrottledRenderMs = 0;
  function refreshHeavyModalState() {
    let anyOpen = false;
    HEAVY_MODAL_IDS.forEach((id) => {
      const m = document.getElementById(id);
      if (m && !m.classList.contains("hidden") && !m.hidden) anyOpen = true;
    });
    if (heavyModalOpen && !anyOpen) {
      lastThrottledRenderMs = 0;
    }
    heavyModalOpen = anyOpen;
    document.body.classList.toggle("modal-open", anyOpen);
  }
  function setModalOpen(el, open) {
    if (!el) return;
    el.hidden = !open;
    el.classList.toggle("hidden", !open);
    refreshHeavyModalState();
  }
  const TAU = Math.PI * 2.0;

  const DEFAULT_CAM_DIST = 7.0;
  const MIN_CAM_DIST = 3.6;
  const MAX_CAM_DIST = 13.0;
  const DEFAULT_PITCH = 0.22;
  const MIN_PITCH = -1.45;
  const MAX_PITCH = 1.45;
  const AUTO_YAW_SPEED = 0.42;
  const CAM_TARGET_Y = -0.25;

  // Moon 3D world-space unit vector
  const MOON_EL = 0.12;
  const MOON_AZ = 0.36;
  const MOON_WX = Math.cos(MOON_EL) * Math.sin(MOON_AZ);
  const MOON_WY = Math.sin(MOON_EL);
  const MOON_WZ = Math.cos(MOON_EL) * Math.cos(MOON_AZ);

  const EXPORT_PRESETS = [
    { id: "story",     label: "Story / TikTok / Reels", ratio: "9:16", w: 1080, h: 1920 },
    { id: "square",    label: "Instagram Feed",         ratio: "1:1",  w: 1080, h: 1080 },
    { id: "portrait",  label: "Portrait Feed",          ratio: "4:5",  w: 1080, h: 1350 },
    { id: "wallpaper", label: "Desktop / Wallpaper",    ratio: "16:9", w: 1920, h: 1080 },
  ];

  const PERMANENT_PACKAGES = {
    custom_bunga: {
      name: "Rp2.000 — Custom Bunga (Hemat)",
      price: "Rp2.000",
      desc: "Request penyesuaian warna, kombinasi kelopak, atau racikan bunga khusus sesuai keinginan (tautan aktif 7 hari / basic)",
    },
    perm_basic: {
      name: "Rp5.000 — Link Permanen Basic",
      price: "Rp5.000",
      desc: "Tautan aktif selamanya (?to=nama) tanpa batas waktu 7 hari + seluruh template bunga, wadah & tema studio",
    },
    perm_melodi: {
      name: "Rp15.000 — Permanen Melodi & Kenangan (Populer)",
      price: "Rp15.000",
      desc: "Tautan aktif selamanya (?to=nama) + hosting file lagu MP3 pilihan sendiri + bingkai foto kenangan, tanda tangan digital & pesan panjang",
    },
    vip_custom: {
      name: "Rp25.000 – Rp50.000 — Full Custom Eksklusif (VIP Custom)",
      price: "Rp25.000 – Rp50.000",
      desc: "Request bentuk bunga 3D baru / tema langit & efek khusus dari nol + hosting lagu MP3 + PIN rahasia & Time-Capsule + tautan permanen selamanya",
    },
  };

  if (!window.BotanicalLibrary || !window.AudioStudio) {
    console.error("Core modules failed to load.");
    return;
  }

  const {
    POOL_Y, MAT_PETAL, MAT_PETAL_ALT, MAT_FILAMENT, MAT_TIP, MAT_STEM, MAT_THORN, MAT_LEAF, MAT_EFFECT, MAT_VESSEL, MAT_ADDON, MAT_GOLD, MAT_GLASS,
    OCCASION_META, HOLIDAY_COLLECTIONS, FLOWER_META, ARRANGEMENT_META, ADDON_META, THEME_META, COLOR_META, EFFECT_META, CURATED_PRESETS,
    STEM_COUNT_META, FILLER_META, WRAP_META, RIBBON_COLOR_META, RIBBON_STYLE_META, DUAL_TONE_PRESETS,
    getFlowerMeta, getThemeMeta, getColorMeta, getArrangementMeta, getAddonMeta,
    getWrapMeta, getRibbonColorMeta, getRibbonStyleMeta, getFillerMeta,
    buildPalettes, buildSceneGeometry,
  } = window.BotanicalLibrary;

  // -------------------------------------------------------------------------
  // State, Safe URL Helper & Backwards-Compatible UTF-8 Base64URL Gift Codec
  // -------------------------------------------------------------------------
  const DEFAULT_STATE = {
    flower: "peony_higanbana",
    arrangement: "single",
    addon: "ring",
    stemCount: 1,
    secondaryFlower: "none",
    filler: "none",
    wrapPaper: "velvet_maroon",
    ribbonColor: "gold",
    ribbonStyle: "classic_bow",
    dnaOpen: 1.0,
    dnaDroop: 0.5,
    dnaDensity: 1.0,
    dnaScale: 1.0,
    dualTone: false,
    coreColor: "#1E0308",
    tipColor: "#FF2A55",
    theme: "blood_moon",
    color: "default",
    effect: "blood",
    camMode: "orbit",
    recipient: "",
    sender: "",
    message: "",
    word: "CRIMSON",
    audio: "lana_yb",
    musicType: "default",
    musicSource: "default",
    musicStart: 0,
    photoUrl: "",
    voiceUrl: "",
    pinQuestion: "",
    pinAnswer: "",
    pinHash: "",
    lockMode: "pin",
    trivia: [],
    triviaScore: null,
    groupData: null,
    unlockAt: null,
    capsuleEmail: "",
    selfLoveMode: false,
    signature: "",
    craftedAt: "",
    floriographyMeaning: null,
    world: "sky",
    lang: "id",
    cardFont: "serif",
    cardPaper: "ivory",
    compSize: "signature",
    bloomGain: 1.0,
    orbitSpeed: 1.0,
  };

  function todayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function generateSerialNumber(flowerId, recipient, word, craftedAt) {
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(craftedAt || "") ? craftedAt : todayIsoDate();
    const year = dateStr.slice(0, 4);
    const seedStr = `${flowerId}|${(recipient || "").trim().toLowerCase()}|${(word || "").trim().toUpperCase()}|${dateStr}`;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const num = String((h % 900) + 100);
    return `#FO-${year}-${num}`;
  }

  // -------------------------------------------------------------------------
  // Compact Handwritten Digital Signature Vector Codec ("g|x,y.x,y;x,y.x,y")
  // -------------------------------------------------------------------------
  const SIG_MAX_POINTS = 42;
  const SIG_MAX_BYTES = 220;

  function serializeSignature(strokes, ink) {
    if (!Array.isArray(strokes) || strokes.length === 0) return "";
    const valid = strokes.filter((s) => Array.isArray(s) && s.length >= 2);
    if (valid.length === 0) return "";
    const prefix = ink === "crimson" ? "c" : "g";
    let totalPts = 0;
    for (let i = 0; i < valid.length; i++) totalPts += valid[i].length;
    let step = totalPts > SIG_MAX_POINTS ? Math.ceil(totalPts / SIG_MAX_POINTS) : 1;
    let encoded = "";
    for (let attempt = 0; attempt < 6; attempt++) {
      const parts = [];
      for (let i = 0; i < valid.length; i++) {
        const s = valid[i];
        const coords = [];
        for (let j = 0; j < s.length; j++) {
          if (j !== 0 && j !== s.length - 1 && j % step !== 0) continue;
          const x = clamp(Math.round(s[j][0]), 0, 99);
          const y = clamp(Math.round(s[j][1]), 0, 35);
          if (coords.length > 0 && coords[coords.length - 1] === `${x},${y}`) continue;
          coords.push(`${x},${y}`);
        }
        if (coords.length >= 2) parts.push(coords.join("."));
      }
      if (parts.length === 0) return "";
      encoded = `${prefix}|${parts.join(";")}`;
      if (encoded.length <= SIG_MAX_BYTES) break;
      step += 1;
    }
    return encoded;
  }

  function parseSignature(str) {
    if (!str || typeof str !== "string") return null;
    const trimmed = str.trim();
    const pipe = trimmed.indexOf("|");
    if (pipe !== 1) return null;
    const prefix = trimmed[0];
    if (prefix !== "g" && prefix !== "c") return null;
    const body = trimmed.slice(2);
    if (!body) return null;
    const strokes = [];
    let totalPoints = 0;
    const rawStrokes = body.split(";");
    for (let i = 0; i < rawStrokes.length; i++) {
      const seg = rawStrokes[i];
      if (!seg) continue;
      const pts = [];
      const rawPts = seg.split(".");
      for (let j = 0; j < rawPts.length; j++) {
        const pair = rawPts[j].split(",");
        if (pair.length !== 2) continue;
        const x = Number(pair[0]), y = Number(pair[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        pts.push([clamp(x, 0, 99), clamp(y, 0, 35)]);
      }
      if (pts.length >= 2) {
        strokes.push(pts);
        totalPoints += pts.length;
      }
    }
    if (strokes.length === 0) return null;
    return {
      ink: prefix === "c" ? "crimson" : "gold",
      color: prefix === "c" ? "#ff4d6d" : "#f3c98b",
      strokes,
      totalPoints,
    };
  }

  function drawSignatureVector(tCtx, parsed, x, y, w, h, progress = 1.0, colorOverride = "") {
    if (!parsed || !parsed.strokes || parsed.strokes.length === 0) return;
    const p = clamp(progress, 0, 1);
    if (p <= 0.001) return;
    const sx = w / 99;
    const sy = h / 35;
    const maxSegs = parsed.strokes.reduce((acc, s) => acc + Math.max(0, s.length - 1), 0);
    if (maxSegs <= 0) return;
    let remaining = maxSegs * p;

    tCtx.save();
    tCtx.strokeStyle = colorOverride || parsed.color;
    tCtx.lineWidth = Math.max(1.6, h * 0.048);
    tCtx.lineCap = "round";
    tCtx.lineJoin = "round";
    tCtx.shadowColor = colorOverride ? "rgba(0,0,0,0)" : (parsed.ink === "crimson" ? "rgba(255,77,109,0.55)" : "rgba(243,201,139,0.48)");
    tCtx.shadowBlur = colorOverride ? 0 : Math.max(4, h * 0.14);

    for (let i = 0; i < parsed.strokes.length && remaining > 0; i++) {
      const s = parsed.strokes[i];
      tCtx.beginPath();
      tCtx.moveTo(x + s[0][0] * sx, y + s[0][1] * sy);
      for (let j = 1; j < s.length && remaining > 0; j++) {
        const px = x + s[j - 1][0] * sx, py = y + s[j - 1][1] * sy;
        const cxPt = x + s[j][0] * sx, cyPt = y + s[j][1] * sy;
        if (remaining >= 1) {
          const mx = (px + cxPt) * 0.5, my = (py + cyPt) * 0.5;
          if (j === s.length - 1) tCtx.quadraticCurveTo(px, py, cxPt, cyPt);
          else tCtx.quadraticCurveTo(px, py, mx, my);
          remaining -= 1;
        } else {
          const tx = px + (cxPt - px) * remaining;
          const ty = py + (cyPt - py) * remaining;
          tCtx.lineTo(tx, ty);
          remaining = 0;
        }
      }
      tCtx.stroke();
    }
    tCtx.restore();
  }

  const state = {
    ...DEFAULT_STATE,
    giftMode: false,
    permanent: false,
    expiresAt: null,
  };

  const MAX_PHOTO_DATAURL_LEN = 32000;
  const MAX_VOICE_DATAURL_LEN = 32000;
  const MAX_VOICE_SECONDS = 6;
  const MAX_HTTP_URL_LEN = 512;
  const MAX_GIFT_PAYLOAD_LEN = 48000;

  function escapeHTML(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clampText(val, maxLen) {
    return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
  }

  function validId(val, list, fallback) {
    if (typeof val !== "string" || !Array.isArray(list)) return fallback;
    return list.some((x) => x && x.id === val) ? val : fallback;
  }

  // Security helpers: strict HTTPS URL, exact MIME allowlists, constant-time compare & SHA-256
  function safeEqual(a, b) {
    const sa = String(a || ""), sb = String(b || "");
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    return diff === 0;
  }

  async function sha256Hex(str) {
    const bytes = new TextEncoder().encode(String(str));
    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === "function") {
      const buf = await window.crypto.subtle.digest("SHA-256", bytes);
      const arr = new Uint8Array(buf);
      let hex = "";
      for (let i = 0; i < arr.length; i++) hex += arr[i].toString(16).padStart(2, "0");
      return hex;
    }
    // Pure-JS SHA-256 fallback (for rare non-secure contexts)
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
    ];
    let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const p = new Uint8Array(paddedLen);
    p.set(bytes);
    p[bytes.length] = 0x80;
    const dv = new DataView(p.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
    const w = new Uint32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < paddedLen; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
      for (let j = 16; j < 64; j++) {
        const s0 = rotr(7, w[j-15]) ^ rotr(18, w[j-15]) ^ (w[j-15] >>> 3);
        const s1 = rotr(17, w[j-2]) ^ rotr(19, w[j-2]) ^ (w[j-2] >>> 10);
        w[j] = (w[j-16] + s0 + w[j-7] + s1) >>> 0;
      }
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let j = 0; j < 64; j++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h=g; g=f; f=e; e=(d + t1) >>> 0; d=c; c=b; b=a; a=(t1 + t2) >>> 0;
      }
      h0=(h0+a)>>>0; h1=(h1+b)>>>0; h2=(h2+c)>>>0; h3=(h3+d)>>>0;
      h4=(h4+e)>>>0; h5=(h5+f)>>>0; h6=(h6+g)>>>0; h7=(h7+h)>>>0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map((v) => v.toString(16).padStart(8, "0")).join("");
  }

  let pinHashPending = Promise.resolve();

  function sanitizeHttpUrl(u) {
    if (!u || typeof u !== "string") return "";
    const trimmed = u.trim();
    if (!trimmed || trimmed.length > MAX_HTTP_URL_LEN) return "";
    if (/[\s\u0000-\u001F\u007F]/.test(trimmed)) return "";
    if (/^https:\/\//i.test(trimmed)) return trimmed;
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(trimmed)) return trimmed;
    return "";
  }

  function sanitizePhotoSource(s) {
    if (!s || typeof s !== "string") return "";
    const trimmed = s.trim();
    if (/^https?:\/\//i.test(trimmed)) return sanitizeHttpUrl(trimmed);
    if (trimmed.length <= MAX_PHOTO_DATAURL_LEN && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    return "";
  }

  function sanitizeVoiceSource(s) {
    if (!s || typeof s !== "string") return "";
    const trimmed = s.trim();
    if (/^https?:\/\//i.test(trimmed)) return sanitizeHttpUrl(trimmed);
    if (trimmed.length <= MAX_VOICE_DATAURL_LEN && /^data:audio\/(webm|ogg|mp4|mpeg)(;codecs=[a-zA-Z0-9., -]+)?;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    return "";
  }

  function formatDataUrlKb(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string") return "0 KB";
    const comma = dataUrl.indexOf(",");
    const b64Len = comma >= 0 ? dataUrl.length - comma - 1 : dataUrl.length;
    return `${Math.max(0.1, (b64Len * 0.75) / 1024).toFixed(1)} KB`;
  }

  function encodeGiftPayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeGiftPayload(str) {
    try {
      if (!str || typeof str !== "string" || str.length > MAX_GIFT_PAYLOAD_LEN) return null;
      const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      const safe = Object.create(null);
      const keys = Object.keys(parsed);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
        safe[k] = parsed[k];
      }
      return safe;
    } catch (_) {
      return null;
    }
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function smoothstep(e0, e1, x) {
    if (e1 === e0) return x >= e1 ? 1 : 0;
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function buildRotMatrix(pitch, yaw, roll, out) {
    const cx = Math.cos(-pitch), sx = Math.sin(-pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cz = Math.cos(roll), sz = Math.sin(roll);
    const r00 = cy, r01 = 0, r02 = sy;
    const r10 = sx * sy, r11 = cx, r12 = -sx * cy;
    out[0] = cz * r00 - sz * r10; out[1] = cz * r01 - sz * r11; out[2] = cz * r02 - sz * r12;
    out[3] = sz * r00 + cz * r10; out[4] = sz * r01 + cz * r11; out[5] = sz * r02 + cz * r12;
    out[6] = -cx * sy; out[7] = sx; out[8] = cx * cy;
  }

  // -------------------------------------------------------------------------
  // DOM References
  // -------------------------------------------------------------------------
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const miniViz = document.getElementById("miniViz");
  const miniVizCtx = miniViz.getContext("2d");
  const drawerViz = document.getElementById("drawerViz");
  const drawerVizCtx = drawerViz.getContext("2d");
  const qrCanvas = document.getElementById("qrCanvas");

  const brandHud = document.getElementById("brandHud");
  const maisonEntrance = document.getElementById("maisonEntrance");
  const landingLangSwitcher = document.getElementById("landingLangSwitcher");
  const doorStudio = document.getElementById("doorStudio");
  const doorGarden = document.getElementById("doorGarden");
  const doorHaute = document.getElementById("doorHaute");
  const doorConservatory = document.getElementById("doorConservatory");
  const landingConservatoryBadge = document.getElementById("landingConservatoryBadge");
  const gardenHud = document.getElementById("gardenHud");
  const gardenStreakTitle = document.getElementById("gardenStreakTitle");
  const gardenStageBadge = document.getElementById("gardenStageBadge");
  const gardenStatusA = document.getElementById("gardenStatusA");
  const gardenStatusB = document.getElementById("gardenStatusB");
  const gardenNoteBox = document.getElementById("gardenNoteBox");
  const gardenNoteText = document.getElementById("gardenNoteText");
  const btnGardenRoleA = document.getElementById("btnGardenRoleA");
  const btnGardenRoleB = document.getElementById("btnGardenRoleB");
  const gardenNoteInput = document.getElementById("gardenNoteInput");
  const btnGardenWater = document.getElementById("btnGardenWater");
  const btnGardenShare = document.getElementById("btnGardenShare");
  const btnGardenNew = document.getElementById("btnGardenNew");
  const gardenCreateModal = document.getElementById("gardenCreateModal");
  const btnGardenModalClose = document.getElementById("btnGardenModalClose");
  const gardenExistingList = document.getElementById("gardenExistingList");
  const inputGardenPartnerA = document.getElementById("inputGardenPartnerA");
  const inputGardenPartnerB = document.getElementById("inputGardenPartnerB");
  const gardenFlowerSelect = document.getElementById("gardenFlowerSelect");
  const inputGardenWord = document.getElementById("inputGardenWord");
  const gardenWorldSelect = document.getElementById("gardenWorldSelect");
  const inputGardenInitNote = document.getElementById("inputGardenInitNote");
  const btnGardenPlant = document.getElementById("btnGardenPlant");
  const inputGardenJoinCode = document.getElementById("inputGardenJoinCode");
  const btnGardenJoin = document.getElementById("btnGardenJoin");
  const btnGardenHome = document.getElementById("btnGardenHome");
  const gardenCoupleNames = document.getElementById("gardenCoupleNames");
  const gardenWaterModal = document.getElementById("gardenWaterModal");
  const btnGardenWaterCancel = document.getElementById("btnGardenWaterCancel");
  const btnGardenWaterConfirm = document.getElementById("btnGardenWaterConfirm");
  const conservatoryGardensWrap = document.getElementById("conservatoryGardensWrap");
  const conservatoryGardenList = document.getElementById("conservatoryGardenList");
  const conservatorySentWrap = document.getElementById("conservatorySentWrap");
  const conservatorySentList = document.getElementById("conservatorySentList");
  const gardenAnnivBadge = document.getElementById("gardenAnnivBadge");
  const gardenShieldBadge = document.getElementById("gardenShieldBadge");
  const gardenSyncBanner = document.getElementById("gardenSyncBanner");
  const btnGardenPulse = document.getElementById("btnGardenPulse");
  const btnGardenDrawerToggle = document.getElementById("btnGardenDrawerToggle");
  const gardenDrawer = document.getElementById("gardenDrawer");
  const btnGardenDrawerClose = document.getElementById("btnGardenDrawerClose");
  const gardenPolaroidWrap = document.getElementById("gardenPolaroidWrap");
  const gardenPolaroidImg = document.getElementById("gardenPolaroidImg");
  const gardenPolaroidEmpty = document.getElementById("gardenPolaroidEmpty");
  const inputGardenPhotoFile = document.getElementById("inputGardenPhotoFile");
  const btnGardenUploadPhoto = document.getElementById("btnGardenUploadPhoto");
  const btnGardenClearPhoto = document.getElementById("btnGardenClearPhoto");
  const gardenJournalList = document.getElementById("gardenJournalList");
  const capsuleCard7 = document.getElementById("capsuleCard7");
  const capsuleStatus7 = document.getElementById("capsuleStatus7");
  const capsuleText7 = document.getElementById("capsuleText7");
  const capsuleCard30 = document.getElementById("capsuleCard30");
  const capsuleStatus30 = document.getElementById("capsuleStatus30");
  const capsuleText30 = document.getElementById("capsuleText30");
  const gardenMusicPresets = document.getElementById("gardenMusicPresets");
  const inputGardenMusicUrl = document.getElementById("inputGardenMusicUrl");
  const btnGardenSaveMusic = document.getElementById("btnGardenSaveMusic");
  const gardenMusicStatus = document.getElementById("gardenMusicStatus");
  const gardenAnnivDetail = document.getElementById("gardenAnnivDetail");
  const gardenShieldDetail = document.getElementById("gardenShieldDetail");
  const btnGardenIcs = document.getElementById("btnGardenIcs");
  const btnGardenShowInvite = document.getElementById("btnGardenShowInvite");
  const gardenSeedGrid = document.getElementById("gardenSeedGrid");
  const gardenTintGrid = document.getElementById("gardenTintGrid");
  const inputGardenAnniversary = document.getElementById("inputGardenAnniversary");
  const inputGardenCapsule7 = document.getElementById("inputGardenCapsule7");
  const inputGardenCapsule30 = document.getElementById("inputGardenCapsule30");
  const gardenInviteModal = document.getElementById("gardenInviteModal");
  const inviteCoupleNames = document.getElementById("inviteCoupleNames");
  const inviteFlowerInfo = document.getElementById("inviteFlowerInfo");
  const inviteCodeBadge = document.getElementById("inviteCodeBadge");
  const inviteUrlText = document.getElementById("inviteUrlText");
  const btnInviteWA = document.getElementById("btnInviteWA");
  const btnInviteCopy = document.getElementById("btnInviteCopy");
  const btnInviteEnter = document.getElementById("btnInviteEnter");
  const authHeaderWrap = document.getElementById("authHeaderWrap");
  const btnGoogleLogin = document.getElementById("btnGoogleLogin");
  const btnAuthProfile = document.getElementById("btnAuthProfile");
  const authAvatarImg = document.getElementById("authAvatarImg");
  const authAvatarFallback = document.getElementById("authAvatarFallback");
  const authUserName = document.getElementById("authUserName");
  const authMenuPopover = document.getElementById("authMenuPopover");
  const authMenuName = document.getElementById("authMenuName");
  const authMenuEmail = document.getElementById("authMenuEmail");
  const btnAuthConservatory = document.getElementById("btnAuthConservatory");
  const btnAuthGardens = document.getElementById("btnAuthGardens");
  const btnAuthSignOut = document.getElementById("btnAuthSignOut");
  const DEV_ADMIN_EMAIL = "odyssiaaa@gmail.com";
  const btnDevStudio = document.getElementById("btnDevStudio");
  const btnAuthDevStudio = document.getElementById("btnAuthDevStudio");
  const devSuiteModal = document.getElementById("devSuiteModal");
  const btnDevSuiteClose = document.getElementById("btnDevSuiteClose");
  const devInputCode = document.getElementById("devInputCode");
  const devParsedCodeBadge = document.getElementById("devParsedCodeBadge");
  const devTierGrid = document.getElementById("devTierGrid");
  const devInputMusicUrl = document.getElementById("devInputMusicUrl");
  const btnDevActivatePerm = document.getElementById("btnDevActivatePerm");
  const devActivateResult = document.getElementById("devActivateResult");
  const devRadarFilterBouquets = document.getElementById("devRadarFilterBouquets");
  const devRadarFilterGroups = document.getElementById("devRadarFilterGroups");
  const btnDevRefreshRadar = document.getElementById("btnDevRefreshRadar");
  const devBouquetList = document.getElementById("devBouquetList");
  const devGroupList = document.getElementById("devGroupList");
  const devWishesCountLabel = document.getElementById("devWishesCountLabel");
  const btnDevRefreshWishes = document.getElementById("btnDevRefreshWishes");
  const devWishesList = document.getElementById("devWishesList");
  const devStatBouquets = document.getElementById("devStatBouquets");
  const devStatPermanent = document.getElementById("devStatPermanent");
  const devStatGardens = document.getElementById("devStatGardens");
  const devStatWishes = document.getElementById("devStatWishes");
  const devStatGroupsNote = document.getElementById("devStatGroupsNote");
  const devWeeklyCurrentStatus = document.getElementById("devWeeklyCurrentStatus");
  const devWeeklyThemeSelect = document.getElementById("devWeeklyThemeSelect");
  const btnDevApplyWeeklyTheme = document.getElementById("btnDevApplyWeeklyTheme");
  const btnDevResetWeeklyTheme = document.getElementById("btnDevResetWeeklyTheme");
  const btnEntranceSelfLove = document.getElementById("btnEntranceSelfLove");
  const btnSelfLoveToggle = document.getElementById("btnSelfLoveToggle");
  const selfLovePanel = document.getElementById("selfLovePanel");
  const btnAiSelfLove = document.getElementById("btnAiSelfLove");
  const inputCapsuleEmail = document.getElementById("inputCapsuleEmail");
  const btnUseGoogleEmail = document.getElementById("btnUseGoogleEmail");
  const btnShareCapsuleIcs = document.getElementById("btnShareCapsuleIcs");
  const btnShareSelfLoveMode = document.getElementById("btnShareSelfLoveMode");
  const btnCurtainCapsuleIcs = document.getElementById("btnCurtainCapsuleIcs");
  const devHealthDb = document.getElementById("devHealthDb");
  const devHealthAi = document.getElementById("devHealthAi");
  const devHealthMailer = document.getElementById("devHealthMailer");
  const btnDevTestCron = document.getElementById("btnDevTestCron");
  const devCodePreviewCard = document.getElementById("devCodePreviewCard");
  const devRadarControls = document.getElementById("devRadarControls");
  const devRadarSearch = document.getElementById("devRadarSearch");
  const devRadarStatusFilters = document.getElementById("devRadarStatusFilters");
  const devQuickEditBox = document.getElementById("devQuickEditBox");
  const devEditCodeBadge = document.getElementById("devEditCodeBadge");
  const btnDevEditClose = document.getElementById("btnDevEditClose");
  const devEditRecipient = document.getElementById("devEditRecipient");
  const devEditSender = document.getElementById("devEditSender");
  const devEditWord = document.getElementById("devEditWord");
  const devEditMessage = document.getElementById("devEditMessage");
  const devEditMusicUrl = document.getElementById("devEditMusicUrl");
  const btnDevEditSave = document.getElementById("btnDevEditSave");
  const btnDevEditCancel = document.getElementById("btnDevEditCancel");
  const devWishFilters = document.getElementById("devWishFilters");
  const devRevTotal = document.getElementById("devRevTotal");
  const devRevBasic = document.getElementById("devRevBasic");
  const devRevMelodi = document.getElementById("devRevMelodi");
  const devRevVip = document.getElementById("devRevVip");
  const devScheduledCapsulesList = document.getElementById("devScheduledCapsulesList");

  let supabaseClient = null;
  let currentAuthSession = null;
  let currentAuthUser = null;
  let cloudSyncInFlight = false;

  const GARDEN_ARCHIVE_KEY = "odyssia_couple_gardens";
  const CONSERVATORY_KEY = "odyssia_conservatory";
  const SENT_BOUQUETS_KEY = "odyssia_sent_bouquets";
  const DRAFT_KEY = "fo_studio_draft_v1";
  let landingMode = false;
  let gardenMode = false;
  let groupMode = false;
  let wishesMode = false;
  let activeGroup = null;
  let groupSavedDraft = null;
  let wishesSavedDraft = null;
  let wishLanterns = [];
  let wishLanternHits = [];
  let activeWishIdx = -1;
  let selectedWishTone = "gold";
  let lastPostedWishSig = "";
  var wishesPollTimer = null;
  var activeWishFilter = "all";
  var selectedWishIntent = "doa";
  var allWishesRaw = [];
  var activeGroupFocusIdx = -1;
  var oraclePreviewRaf = 0;
  var oraclePreviewState = null;

  function setBtnLoading(btn, loading, loadingLabel) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent || "";
      btn.disabled = true;
      btn.classList.add("is-loading");
      if (loadingLabel) btn.textContent = loadingLabel;
    } else {
      btn.disabled = false;
      btn.classList.remove("is-loading");
      if (btn.dataset.origLabel !== undefined) {
        btn.textContent = btn.dataset.origLabel;
        delete btn.dataset.origLabel;
      }
    }
  }
  let triviaHashPending = Promise.resolve();
  let triviaStep = 0;
  let triviaCorrectCount = 0;
  let activeOracle = null;
  let pendingGardenPhilosophy = null;
  let lastFlorioOpening = "";
  const ORACLE_STORAGE_KEY = "odyssia_daily_oracle_v1";
  const ORACLE_HISTORY_KEY = "odyssia_oracle_history_v1";
  const GROUP_ARCHIVE_KEY = "odyssia_groups_v1";
  const LOCAL_WISHES_KEY = "odyssia_local_wishes_v1";
  let activeGarden = null;
  let activeGardenRole = "a";
  let activeGardenToday = "";
  let gardenEternalTimer = 0;
  let gardenSparkTimer = 0;
  let gardenSavedDraft = null;
  let selectedGardenTint = "default";
  const gardenPulseWaves = [];
  const GARDEN_SEED_IDS = ["peony_higanbana", "velvet_rose", "sakura", "midnight_tulip", "sacred_lotus", "royal_iris"];
  const GARDEN_TINTS = [
    { id: "default", name: "Asli", bg: "linear-gradient(135deg,#b81d3a,#ff4d6d)" },
    { id: "blood_maroon", name: "Blood Maroon", bg: "linear-gradient(135deg,#3b040e,#c8102e)" },
    { id: "blush_pink", name: "Blush Pink", bg: "linear-gradient(135deg,#a63c62,#ffc2d4)" },
    { id: "royal_gold", name: "Royal Gold", bg: "linear-gradient(135deg,#5a3608,#ffe08a)" },
    { id: "midnight_violet", name: "Midnight Violet", bg: "linear-gradient(135deg,#240e4a,#a66cff)" },
    { id: "ivory_white", name: "Pure Ivory", bg: "linear-gradient(135deg,#8c7c82,#fff6f0)" },
  ];
  const activeFlowerPill = document.getElementById("activeFlowerPill");
  const studioDrawer = document.getElementById("studioDrawer");
  const drawerHandle = document.getElementById("drawerHandle");
  const btnSheetCycle = document.getElementById("btnSheetCycle");
  const btnSheetOpen = document.getElementById("btnSheetOpen");
  const btnSheetCollapse = document.getElementById("btnSheetCollapse");
  const sheetFlowerName = document.getElementById("sheetFlowerName");
  const sheetOpenFlowerName = document.getElementById("sheetOpenFlowerName");
  const addonSection = document.getElementById("addonSection");

  const btnCamMode = document.getElementById("btnCamMode");
  const recBanner = document.getElementById("recBanner");
  const recCountdown = document.getElementById("recCountdown");
  const btnStopRec = document.getElementById("btnStopRec");
  const btnAudioPopover = document.getElementById("btnAudioPopover");
  const audioPopover = document.getElementById("audioPopover");
  const headerVolumeVal = document.getElementById("headerVolumeVal");
  const btnHeaderMenu = document.getElementById("btnHeaderMenu");
  const headerMenuPopover = document.getElementById("headerMenuPopover");
  const btnMute = document.getElementById("btnMute");
  const muteLabel = document.getElementById("muteLabel");
  const btnMuteDrawer = document.getElementById("btnMuteDrawer");
  const btnPause = document.getElementById("btnPause");
  const pauseLabel = document.getElementById("pauseLabel");
  const btnReset = document.getElementById("btnReset");
  const btnResetZero = document.getElementById("btnResetZero");
  const btnSave = document.getElementById("btnSave");
  const btnToggleUI = document.getElementById("btnToggleUI");
  const btnShowUI = document.getElementById("btnShowUI");
  const btnGiftReplay = document.getElementById("btnGiftReplay");
  const btnOpenBouquet = document.getElementById("btnOpenBouquet");
  const giftSenderLine = document.getElementById("giftSenderLine");
  const dedicationSender = document.getElementById("dedicationSender");
  const dedicationMeaning = document.getElementById("dedicationMeaning");
  const dedicationMeaningShort = document.getElementById("dedicationMeaningShort");
  const dedicationPhilosophy = document.getElementById("dedicationPhilosophy");
  const btnGiftPhoto = document.getElementById("btnGiftPhoto");
  const btnGiftVideo = document.getElementById("btnGiftVideo");
  const btnGiftShare = document.getElementById("btnGiftShare");
  const btnGiftMakeOwnFooter = document.getElementById("btnGiftMakeOwnFooter");
  const btnHeaderSend = document.getElementById("btnHeaderSend");
  const langSwitcher = document.getElementById("langSwitcher");
  const hauteCoutureTrack = document.getElementById("hauteCoutureTrack");
  const hauteCoutureModal = document.getElementById("hauteCoutureModal");
  const btnHcClose = document.getElementById("btnHcClose");
  const hcPreviewImg = document.getElementById("hcPreviewImg");
  const hcBtnPlayMotion = document.getElementById("hcBtnPlayMotion");
  const hcThumbs = document.getElementById("hcThumbs");
  const hcModalTitle = document.getElementById("hcModalTitle");
  const hcBadge = document.getElementById("hcBadge");
  const hcDesc = document.getElementById("hcDesc");
  const hcTierGroup = document.getElementById("hcTierGroup");
  const hcVoucherInput = document.getElementById("hcVoucherInput");
  const hcBtnUnlock = document.getElementById("hcBtnUnlock");
  const hcUnlockMsg = document.getElementById("hcUnlockMsg");
  const hcDownloadPoster = document.getElementById("hcDownloadPoster");
  const hcBtnOrder = document.getElementById("hcBtnOrder");
  const worldThemeGrid = document.getElementById("worldThemeGrid");
  const compSizeGrid = document.getElementById("compSizeGrid");
  const sliderBloom = document.getElementById("sliderBloom");
  const valBloom = document.getElementById("valBloom");
  const sliderOrbitSpeed = document.getElementById("sliderOrbitSpeed");
  const valOrbitSpeed = document.getElementById("valOrbitSpeed");
  const btnQuickPetalRain = document.getElementById("btnQuickPetalRain");
  const btnQuickLantern = document.getElementById("btnQuickLantern");
  const liveCardPreview = document.getElementById("liveCardPreview");
  const lcpRecipient = document.getElementById("lcpRecipient");
  const lcpMessage = document.getElementById("lcpMessage");
  const lcpSender = document.getElementById("lcpSender");
  const cardPaperGrid = document.getElementById("cardPaperGrid");
  const cardFontGrid = document.getElementById("cardFontGrid");
  const btnInspireQuote = document.getElementById("btnInspireQuote");
  const giftCurtainCard = document.getElementById("giftCurtainCard");
  const recipeSummaryBar = document.getElementById("recipeSummaryBar");
  const rcpFlower = document.getElementById("rcpFlower");
  const rcpWorld = document.getElementById("rcpWorld");
  const rcpAudio = document.getElementById("rcpAudio");
  const rcpCard = document.getElementById("rcpCard");
  const collectionModeSwitch = document.getElementById("collectionModeSwitch");
  const holidaySectionWrap = document.getElementById("holidaySectionWrap");
  const bestsellerSectionWrap = document.getElementById("bestsellerSectionWrap");
  const hcBtnTry3D = document.getElementById("hcBtnTry3D");
  const royalLetterRibbon = document.getElementById("royalLetterRibbon");
  const royalStatusBadge = document.getElementById("royalStatusBadge");
  const royalRibbonTitle = document.getElementById("royalRibbonTitle");
  const btnOpenRoyalLetter = document.getElementById("btnOpenRoyalLetter");
  const btnGiftLanternDock = document.getElementById("btnGiftLanternDock");
  const shortLinkBadge = document.getElementById("shortLinkBadge");
  const btnQuickCardQR = document.getElementById("btnQuickCardQR");
  const inputSender = document.getElementById("inputSender");
  const pngOptionsBlock = document.getElementById("pngOptionsBlock");
  const chkPngCard = document.getElementById("chkPngCard");

  const mobileDock = document.getElementById("mobileDock");
  const mobileOnboardTip = document.getElementById("mobileOnboardTip");
  const btnAllFlowers = document.getElementById("btnAllFlowers");
  const btnAllHolidays = document.getElementById("btnAllHolidays");
  const btnAllThemes = document.getElementById("btnAllThemes");
  const catalogModal = document.getElementById("catalogModal");
  const catalogModalTitle = document.getElementById("catalogModalTitle");
  const catalogModalGrid = document.getElementById("catalogModalGrid");
  const btnCatalogClose = document.getElementById("btnCatalogClose");
  const drawerBodyEl = studioDrawer ? studioDrawer.querySelector(".drawer-body") : null;
  const btnExportModeVideo = document.getElementById("btnExportModeVideo");
  const btnExportModePng = document.getElementById("btnExportModePng");
  const customTrackStatus = document.getElementById("customTrackStatus");

  const dedicationCard = document.getElementById("dedicationCard");
  const btnCollapseMsg = document.getElementById("btnCollapseMsg");
  const btnCertToggle = document.getElementById("btnCertToggle");
  const giftBadge = document.getElementById("giftBadge");
  const polaroidFrame = document.getElementById("polaroidFrame");
  const polaroidImg = document.getElementById("polaroidImg");
  const polaroidCaption = document.getElementById("polaroidCaption");
  const dedicationName = document.getElementById("dedicationName");
  const dedicationMsg = document.getElementById("dedicationMsg");
  const dedicationSigCanvas = document.getElementById("dedicationSigCanvas");
  const certCard = document.getElementById("certCard");
  const certSpecies = document.getElementById("certSpecies");
  const certLatin = document.getElementById("certLatin");
  const certSerial = document.getElementById("certSerial");
  const certMeaning = document.getElementById("certMeaning");
  const certMeaningShort = document.getElementById("certMeaningShort");
  const certDate = document.getElementById("certDate");
  const certValidity = document.getElementById("certValidity");
  const btnMakeOwnCard = document.getElementById("btnMakeOwnCard");
  const btnShareMoment = document.getElementById("btnShareMoment");
  const btnMakeOwnCorner = document.getElementById("btnMakeOwnCorner");

  const sigCanvas = document.getElementById("sigCanvas");
  const btnSigGold = document.getElementById("btnSigGold");
  const btnSigCrimson = document.getElementById("btnSigCrimson");
  const btnClearSig = document.getElementById("btnClearSig");

  const inputRecipient = document.getElementById("inputRecipient");
  const inputMessage = document.getElementById("inputMessage");
  const inputWord = document.getElementById("inputWord");
  const wordChipRow = document.getElementById("wordChipRow");
  const photoFileInput = document.getElementById("photoFileInput");
  const btnPickPhoto = document.getElementById("btnPickPhoto");
  const photoPreviewWrap = document.getElementById("photoPreviewWrap");
  const photoPreviewThumb = document.getElementById("photoPreviewThumb");
  const photoPreviewInfo = document.getElementById("photoPreviewInfo");
  const btnRemovePhoto = document.getElementById("btnRemovePhoto");
  const voiceFileInput = document.getElementById("voiceFileInput");
  const btnPickVoiceFile = document.getElementById("btnPickVoiceFile");
  const btnRecordVoice = document.getElementById("btnRecordVoice");
  const voiceRecStatus = document.getElementById("voiceRecStatus");
  const voiceRecTimer = document.getElementById("voiceRecTimer");
  const voicePreviewWrap = document.getElementById("voicePreviewWrap");
  const voicePreviewInfo = document.getElementById("voicePreviewInfo");
  const btnPlayVoice = document.getElementById("btnPlayVoice");
  const btnRemoveVoice = document.getElementById("btnRemoveVoice");
  const btnReplayVoiceGift = document.getElementById("btnReplayVoiceGift");
  const inputPinQuestion = document.getElementById("inputPinQuestion");
  const inputPinAnswer = document.getElementById("inputPinAnswer");
  const inputUnlockAt = document.getElementById("inputUnlockAt");

  const btnUploadAudio = document.getElementById("btnUploadAudio");
  const audioInput = document.getElementById("audioInput");
  const inputMusicUrl = document.getElementById("inputMusicUrl");
  const inputMusicStart = document.getElementById("inputMusicStart");
  const btnApplyOnlineMusic = document.getElementById("btnApplyOnlineMusic");
  const btnResetDefaultMusic = document.getElementById("btnResetDefaultMusic");
  const onlineMusicStatus = document.getElementById("onlineMusicStatus");
  const shareUrlInput = document.getElementById("shareUrlInput");
  const btnCopyLink = document.getElementById("btnCopyLink");
  const btnNativeShare = document.getElementById("btnNativeShare");
  const btnShareWA = document.getElementById("btnShareWA");
  const btnPreviewGift = document.getElementById("btnPreviewGift");
  const btnDownloadQR = document.getElementById("btnDownloadQR");
  const btnDownloadGiftCard = document.getElementById("btnDownloadGiftCard");
  const giftCardStyleRow = document.getElementById("giftCardStyleRow");
  const chkMysteryCard = document.getElementById("chkMysteryCard");
  const qrNote = document.getElementById("qrNote");
  const qrAccordion = document.getElementById("qrAccordion");
  const btnLantern = document.getElementById("btnLantern");
  const btnGiftLantern = document.getElementById("btnGiftLantern");

  const occasionStrip = document.getElementById("occasionStrip");
  const florioLatin = document.getElementById("florioLatin");
  const florioName = document.getElementById("florioName");
  const florioMeaning = document.getElementById("florioMeaning");
  const florioPhilosophy = document.getElementById("florioPhilosophy");
  const florioRecText = document.getElementById("florioRecText");
  const btnApplyRecVessel = document.getElementById("btnApplyRecVessel");
  const slipOrderNo = document.getElementById("slipOrderNo");
  const slipSpecies = document.getElementById("slipSpecies");
  const slipVessel = document.getElementById("slipVessel");
  const slipAddonRow = document.getElementById("slipAddonRow");
  const slipAddon = document.getElementById("slipAddon");
  const slipRecipient = document.getElementById("slipRecipient");
  const dispatchStage = document.getElementById("dispatchStage");
  const dispatchStatusText = document.getElementById("dispatchStatusText");
  const curtainReadyBody = document.getElementById("curtainReadyBody");
  const btnConsultFloristWA = document.getElementById("btnConsultFloristWA");

  const stemCountGrid = document.getElementById("stemCountGrid");
  const selectSecondaryFlower = document.getElementById("selectSecondaryFlower");
  const fillerGrid = document.getElementById("fillerGrid");
  const wrapPaperGrid = document.getElementById("wrapPaperGrid");
  const ribbonColorGrid = document.getElementById("ribbonColorGrid");
  const ribbonStyleGrid = document.getElementById("ribbonStyleGrid");
  const sliderOpen = document.getElementById("sliderOpen");
  const sliderDroop = document.getElementById("sliderDroop");
  const sliderDensity = document.getElementById("sliderDensity");
  const sliderScale = document.getElementById("sliderScale");
  const valOpen = document.getElementById("valOpen");
  const valDroop = document.getElementById("valDroop");
  const valDensity = document.getElementById("valDensity");
  const valScale = document.getElementById("valScale");
  const chkDualTone = document.getElementById("chkDualTone");
  const dualToneQuickGrid = document.getElementById("dualToneQuickGrid");
  const inputCoreColor = document.getElementById("inputCoreColor");
  const inputTipColor = document.getElementById("inputTipColor");
  const btnResetDna = document.getElementById("btnResetDna");
  const myPresetsWrap = document.getElementById("myPresetsWrap");
  const myPresetStrip = document.getElementById("myPresetStrip");
  const inputPresetName = document.getElementById("inputPresetName");
  const btnSaveMyPreset = document.getElementById("btnSaveMyPreset");

  const pkgCustomBungaWA = document.getElementById("pkgCustomBungaWA");
  const pkgBasicWA = document.getElementById("pkgBasicWA");
  const pkgMelodiWA = document.getElementById("pkgMelodiWA");
  const pkgVipWA = document.getElementById("pkgVipWA");
  const expPkgCustomBungaWA = document.getElementById("expPkgCustomBungaWA");
  const expPkgBasicWA = document.getElementById("expPkgBasicWA");
  const expPkgMelodiWA = document.getElementById("expPkgMelodiWA");
  const expPkgVipWA = document.getElementById("expPkgVipWA");

  const giftCurtain = document.getElementById("giftCurtain");
  const giftRecipientSpan = document.getElementById("giftRecipientSpan");
  const giftCurtainMeta = document.getElementById("giftCurtainMeta");
  const timeCapsuleBox = document.getElementById("timeCapsuleBox");
  const timeCapsuleClock = document.getElementById("timeCapsuleClock");
  const timeCapsuleDate = document.getElementById("timeCapsuleDate");
  const pinGate = document.getElementById("pinGate");
  const pinQuestionText = document.getElementById("pinQuestionText");
  const inputPinGuess = document.getElementById("inputPinGuess");
  const btnUnlockPin = document.getElementById("btnUnlockPin");
  const pinError = document.getElementById("pinError");
  const btnWaxSeal = document.getElementById("btnWaxSeal");
  const waxCaption = document.getElementById("waxCaption");

  const expiredCurtain = document.getElementById("expiredCurtain");
  const btnCreateNew = document.getElementById("btnCreateNew");

  const exportModal = document.getElementById("exportModal");
  const exportModalTitle = document.getElementById("exportModalTitle");
  const exportModalSub = document.getElementById("exportModalSub");
  const exportPresetGrid = document.getElementById("exportPresetGrid");
  const videoOptionsBlock = document.getElementById("videoOptionsBlock");
  const chkVideoCaption = document.getElementById("chkVideoCaption");
  const btnExportCancel = document.getElementById("btnExportCancel");
  const btnExportConfirm = document.getElementById("btnExportConfirm");

  const resetModal = document.getElementById("resetModal");
  const btnResetCancel = document.getElementById("btnResetCancel");
  const btnResetConfirm = document.getElementById("btnResetConfirm");

  // Cinematic Render Progress Overlay
  const renderOverlay = document.getElementById("renderOverlay");
  const renderOverlayTitle = document.getElementById("renderOverlayTitle");
  const renderOverlaySub = document.getElementById("renderOverlaySub");
  const renderProgressBar = document.getElementById("renderProgressBar");
  const btnRenderCancel = document.getElementById("btnRenderCancel");

  // Master Volume & PWA Install Controls
  const headerVolumeSlider = document.getElementById("headerVolumeSlider");
  const drawerVolumeSlider = document.getElementById("drawerVolumeSlider");
  const drawerVolumeVal = document.getElementById("drawerVolumeVal");
  const btnInstallApp = document.getElementById("btnInstallApp");
  const iosInstallModal = document.getElementById("iosInstallModal");
  const btnIosInstallClose = document.getElementById("btnIosInstallClose");

  // Secret Admin Preset Generator (?admin=odyssia) — ZERO static DOM; authenticated via SHA-256 + sessionStorage
  const ADMIN_PASS_HASH = "8a3e0aac0962e3b4c7c015df09e24c9c4afd25f56f1e43d8586c8ecb1e03e9e2";
  const ADMIN_SESSION_KEY = "fo_admin_session";
  const isAdminParam = new URLSearchParams(window.location.search).get("admin") === "odyssia";
  let adminAuthed = false;
  let adminDom = null;
  let adminAuthModalEl = null;

  const toastEl = document.getElementById("toast");

  let toastTimer = 0;
  function showToast(msg, dur = 2.4) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    toastTimer = dur;
  }

  polaroidImg.addEventListener("error", () => {
    polaroidFrame.classList.add("hidden");
  });

  const audio = new window.AudioStudio.AudioStudio();
  const isMobile = () => window.innerWidth < 1024;
  const isMobileUA = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.innerWidth <= 820;

  // -------------------------------------------------------------------------
  // 3D Sky Constellation Name (Vector Stroke Font on Celestial Sphere)
  // -------------------------------------------------------------------------
  const CONSTELLATION_FONT = {
    A: { p: [[0,6],[2,0],[4,6],[1,4],[3,4]], e: [[0,1],[1,2],[3,4]] },
    B: { p: [[0,0],[0,6],[3,0],[3.5,1.5],[3,3],[3.8,4.5],[3,6]], e: [[0,1],[0,2],[2,3],[3,4],[4,5],[5,6],[6,1],[0,4]] },
    C: { p: [[4,1],[2.5,0],[1,0.5],[0,3],[1,5.5],[2.5,6],[4,5]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
    D: { p: [[0,0],[0,6],[2.5,0.5],[4,3],[2.5,5.5]], e: [[0,1],[0,2],[2,3],[3,4],[4,1]] },
    E: { p: [[4,0],[0,0],[0,3],[3,3],[0,6],[4,6]], e: [[0,1],[1,2],[2,3],[2,4],[4,5]] },
    F: { p: [[4,0],[0,0],[0,3],[3,3],[0,6]], e: [[0,1],[1,2],[2,3],[2,4]] },
    G: { p: [[4,1],[2,0],[0,2],[0,4.5],[2,6],[4,4.5],[4,3],[2.2,3]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    H: { p: [[0,0],[0,6],[0,3],[4,3],[4,0],[4,6]], e: [[0,1],[2,3],[4,5]] },
    I: { p: [[0.5,0],[3.5,0],[2,0],[2,6],[0.5,6],[3.5,6]], e: [[0,1],[2,3],[4,5]] },
    J: { p: [[3.5,0],[3.5,4.5],[2.5,6],[1,6],[0,4.5]], e: [[0,1],[1,2],[2,3],[3,4]] },
    K: { p: [[0,0],[0,6],[0,3],[4,0],[4,6]], e: [[0,1],[2,3],[2,4]] },
    L: { p: [[0,0],[0,6],[4,6]], e: [[0,1],[1,2]] },
    M: { p: [[0,6],[0,0],[2,3.2],[4,0],[4,6]], e: [[0,1],[1,2],[2,3],[3,4]] },
    N: { p: [[0,6],[0,0],[4,6],[4,0]], e: [[0,1],[1,2],[2,3]] },
    O: { p: [[2,0],[4,2],[4,4],[2,6],[0,4],[0,2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
    P: { p: [[0,6],[0,0],[3.2,0],[4,1.5],[3.2,3],[0,3]], e: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
    Q: { p: [[2,0],[4,2],[4,4],[2,6],[0,4],[0,2],[2.6,4.2],[4.2,6.2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[6,7]] },
    R: { p: [[0,6],[0,0],[3.2,0],[4,1.5],[3.2,3],[0,3],[4,6]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[4,6]] },
    S: { p: [[4,1],[2.5,0],[0.5,0.6],[0.2,2.2],[3.8,3.8],[3.5,5.4],[1.5,6],[0,5]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    T: { p: [[0,0],[4,0],[2,0],[2,6]], e: [[0,1],[2,3]] },
    U: { p: [[0,0],[0,4.5],[1.2,6],[2.8,6],[4,4.5],[4,0]], e: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
    V: { p: [[0,0],[2,6],[4,0]], e: [[0,1],[1,2]] },
    W: { p: [[0,0],[0.8,6],[2,3.4],[3.2,6],[4,0]], e: [[0,1],[1,2],[2,3],[3,4]] },
    X: { p: [[0,0],[4,6],[4,0],[0,6]], e: [[0,1],[2,3]] },
    Y: { p: [[0,0],[2,3],[4,0],[2,6]], e: [[0,1],[2,1],[1,3]] },
    Z: { p: [[0,0],[4,0],[0,6],[4,6]], e: [[0,1],[1,2],[2,3]] },
    "0": { p: [[2,0],[4,1.8],[4,4.2],[2,6],[0,4.2],[0,1.8]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,4]] },
    "1": { p: [[1,1.2],[2.2,0],[2.2,6],[0.8,6],[3.5,6]], e: [[0,1],[1,2],[3,4]] },
    "2": { p: [[0,1.4],[1.5,0],[3.5,0.6],[3.8,2.2],[0,6],[4,6]], e: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
    "3": { p: [[0,0.8],[2,0],[3.8,1.3],[2.4,3],[3.8,4.7],[2,6],[0,5.2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
    "4": { p: [[3.2,6],[3.2,0],[0,4],[4,4]], e: [[0,1],[1,2],[2,3]] },
    "5": { p: [[4,0],[0.2,0],[0.2,2.6],[3.2,2.6],[4,4.2],[2.6,6],[0,5.4]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
    "6": { p: [[3.6,0.6],[2,0],[0,2.4],[0,4.6],[2,6],[3.8,4.6],[2.8,3],[0,3.2]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    "7": { p: [[0,0],[4,0],[1.4,6]], e: [[0,1],[1,2]] },
    "8": { p: [[2,0],[3.6,1.4],[2,3],[0.4,1.4],[3.8,4.6],[2,6],[0.2,4.6]], e: [[0,1],[1,2],[2,3],[3,0],[2,4],[4,5],[5,6],[6,2]] },
    "9": { p: [[4,2.8],[1.2,3],[0.2,1.4],[2,0],[4,1.8],[4,4.4],[2,6],[0.4,5.4]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]] },
    "-": { p: [[0.8,3],[3.2,3]], e: [[0,1]] },
    "&": { p: [[3.8,6],[0.6,2.2],[1.4,0],[3,1],[0.4,4.6],[2,6],[4,3.4]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
    "✦": { p: [[2,0],[2.5,2.4],[4,3],[2.5,3.6],[2,6],[1.5,3.6],[0,3],[1.5,2.4]], e: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]] },
  };

  let constellationCache = { text: "", portrait: false, stars: [], edges: [] };
  function buildConstellation3D(rawText) {
    const clean = String(rawText || "").trim().toUpperCase().slice(0, 14);
    const isPortrait = window.innerHeight > window.innerWidth;
    if (clean === constellationCache.text && isPortrait === constellationCache.portrait) return constellationCache;
    if (!clean) {
      constellationCache = { text: "", portrait: isPortrait, stars: [], edges: [] };
      return constellationCache;
    }
    const chars = clean.split("");
    const stepX = 5.4;
    const totalW = Math.max(4, chars.length * stepX - 1.4);
    const baseScale = clamp(0.72 / Math.max(totalW, 18), 0.012, 0.022);
    const scaleAz = baseScale * (isPortrait ? 0.70 : 1.0);
    const scaleEl = baseScale * 1.15;
    const az0 = isPortrait ? -0.18 : -0.34, el0 = isPortrait ? 0.30 : 0.27;
    const stars = [], edges = [];
    const rng = mulberry32(clean.length * 913 + clean.charCodeAt(0));

    chars.forEach((ch, ci) => {
      const def = CONSTELLATION_FONT[ch];
      if (!def) return;
      const baseIdx = stars.length;
      const ox = ci * stepX - totalW * 0.5;
      def.p.forEach(([px, py]) => {
        const az = az0 + (ox + px) * scaleAz;
        const el = el0 + (3.0 - py) * scaleEl;
        const ce = Math.cos(el);
        stars.push({
          dx: ce * Math.sin(az),
          dy: Math.sin(el),
          dz: ce * Math.cos(az),
          phase: rng() * TAU,
          mag: 0.72 + rng() * 0.28,
        });
      });
      def.e.forEach(([a, b]) => edges.push([baseIdx + a, baseIdx + b]));
    });
    constellationCache = { text: clean, portrait: isPortrait, stars, edges };
    return constellationCache;
  }

  // -------------------------------------------------------------------------
  // Reusable Z-Buffer Factory (Live Viewport + Offscreen HD Exports)
  // -------------------------------------------------------------------------
  function createZBuffer(cols, rows) {
    const need = Math.max(1, cols * rows);
    return {
      cols, rows, cap: need,
      cellInvZ: new Float32Array(need),
      cellStamp: new Int32Array(need),
      cellMat: new Uint8Array(need),
      cellRim: new Float32Array(need),
      cellAo: new Float32Array(need),
      cellNx: new Float32Array(need),
      cellNy: new Float32Array(need),
      cellNz: new Float32Array(need),
      cellOv: new Array(need),
      cellSpark: new Uint8Array(need),
      occList: new Int32Array(need),
      occCount: 0,
      frameStamp: 0,
      glassFront: [],
    };
  }

  function ensureZBufferSize(zb, cols, rows) {
    zb.cols = cols;
    zb.rows = rows;
    const need = Math.max(1, cols * rows);
    if (need > zb.cap) {
      zb.cap = need;
      zb.cellInvZ = new Float32Array(need);
      zb.cellStamp = new Int32Array(need);
      zb.cellMat = new Uint8Array(need);
      zb.cellRim = new Float32Array(need);
      zb.cellAo = new Float32Array(need);
      zb.cellNx = new Float32Array(need);
      zb.cellNy = new Float32Array(need);
      zb.cellNz = new Float32Array(need);
      zb.cellOv = new Array(need);
      zb.cellSpark = new Uint8Array(need);
      zb.occList = new Int32Array(need);
      zb.frameStamp = 0;
    }
  }

  function beginZBufferFrame(zb) {
    zb.frameStamp++;
    if (zb.frameStamp > 0x7ffffff0) {
      zb.cellStamp.fill(0);
      zb.frameStamp = 1;
    }
    zb.occCount = 0;
    zb.glassFront.length = 0;
  }

  // -------------------------------------------------------------------------
  // High-DPI 2x Offscreen Theme Assets & True 3D Sky Dome Stars
  // -------------------------------------------------------------------------
  function buildSparkCanvas(size, rgb, peakAlpha) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const gctx = c.getContext("2d");
    const h = size * 0.5;
    const g = gctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${peakAlpha})`);
    g.addColorStop(0.42, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(peakAlpha * 0.30).toFixed(2)})`);
    g.addColorStop(1.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  function buildMistCanvas(w, h, alphaMax, tint, seed, fadeX) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const mctx = c.getContext("2d");
    const img = mctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h, envY = Math.pow(Math.sin(v * Math.PI), 1.35);
      for (let x = 0; x < w; x++) {
        const u = (x / w) * TAU;
        const fog = 0.42 * (0.5 + 0.5 * Math.sin(u * 2 + seed + Math.sin(v * 5) * 1.4))
          + 0.33 * (0.5 + 0.5 * Math.sin(u * 3 - seed * 1.6 + v * 6))
          + 0.25 * (0.5 + 0.5 * Math.cos(u * 5 + seed * 0.7 - Math.cos(v * 4) * 1.8));
        const envX = fadeX ? Math.pow(Math.sin((x / w) * Math.PI), 1.15) : 1.0;
        const i = (y * w + x) * 4;
        data[i] = tint[0]; data[i + 1] = tint[1]; data[i + 2] = tint[2];
        data[i + 3] = Math.round(Math.pow(clamp((fog - 0.28) / 0.72, 0, 1), 1.3) * envY * envX * alphaMax);
      }
    }
    mctx.putImageData(img, 0, 0);
    return c;
  }

  function buildOrbTexture(tm) {
    const r = 84, half = Math.round(r * 4.5), size = half * 2;
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const octx = c.getContext("2d");

    if (tm.orbType === "ring") {
      const g = octx.createRadialGradient(half, half, r * 0.7, half, half, half * 0.9);
      g.addColorStop(0.0, "rgba(0,229,255,0.24)");
      g.addColorStop(0.45, "rgba(255,30,86,0.14)");
      g.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g; octx.fillRect(0, 0, size, size);
      octx.strokeStyle = "rgba(0,229,255,0.92)"; octx.lineWidth = 3.2;
      octx.beginPath(); octx.arc(half, half, r, 0, TAU); octx.stroke();
      octx.strokeStyle = "rgba(255,30,86,0.78)"; octx.lineWidth = 2.0;
      octx.beginPath(); octx.arc(half, half, r * 1.2, 0, TAU); octx.stroke();
      return c;
    }
    if (tm.orbType === "eclipse") {
      const g = octx.createRadialGradient(half, half, r * 0.9, half, half, half * 0.92);
      g.addColorStop(0.0, "rgba(255,42,72,0.88)");
      g.addColorStop(0.22, "rgba(188,18,46,0.42)");
      g.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g; octx.fillRect(0, 0, size, size);
      octx.fillStyle = "#0a0206";
      octx.beginPath(); octx.arc(half, half, r * 0.96, 0, TAU); octx.fill();
      octx.strokeStyle = "rgba(255,82,108,0.95)"; octx.lineWidth = 3.0;
      octx.beginPath(); octx.arc(half, half, r * 0.98, 0, TAU); octx.stroke();
      return c;
    }
    if (tm.orbType === "rose_window") {
      const g = octx.createRadialGradient(half, half, r * 0.25, half, half, half * 0.94);
      g.addColorStop(0.0, "rgba(255,222,152,0.58)");
      g.addColorStop(0.26, "rgba(218,118,48,0.34)");
      g.addColorStop(0.58, "rgba(128,26,20,0.18)");
      g.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g; octx.fillRect(0, 0, size, size);
      octx.save();
      octx.translate(half, half);
      octx.strokeStyle = "rgba(255,214,142,0.52)"; octx.lineWidth = 2.0;
      octx.beginPath(); octx.arc(0, 0, r * 1.15, 0, TAU); octx.stroke();
      octx.beginPath(); octx.arc(0, 0, r * 0.72, 0, TAU); octx.stroke();
      octx.lineWidth = 1.4;
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        octx.beginPath(); octx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22); octx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); octx.stroke();
      }
      octx.fillStyle = "rgba(255,226,162,0.78)";
      octx.beginPath(); octx.arc(0, 0, r * 0.22, 0, TAU); octx.fill();
      octx.restore();
      return c;
    }
    if (tm.orbType === "nebula") {
      const g1 = octx.createRadialGradient(half - r * 0.35, half - r * 0.15, r * 0.15, half, half, half * 0.94);
      g1.addColorStop(0.0, "rgba(255,142,208,0.52)");
      g1.addColorStop(0.32, "rgba(156,56,214,0.34)");
      g1.addColorStop(0.68, "rgba(42,102,198,0.14)");
      g1.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g1; octx.fillRect(0, 0, size, size);
      const g2 = octx.createRadialGradient(half + r * 0.55, half + r * 0.28, r * 0.1, half + r * 0.55, half + r * 0.28, half * 0.55);
      g2.addColorStop(0.0, "rgba(128,224,255,0.40)");
      g2.addColorStop(0.55, "rgba(118,52,188,0.18)");
      g2.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g2; octx.fillRect(0, 0, size, size);
      octx.fillStyle = "rgba(255,244,255,0.92)";
      octx.beginPath(); octx.arc(half, half, r * 0.14, 0, TAU); octx.fill();
      return c;
    }

    const g = octx.createRadialGradient(half, half, r * 0.6, half, half, half * 0.95);
    g.addColorStop(0.0, `rgba(${tm.orbRim[0]},${tm.orbRim[1]},${tm.orbRim[2]},0.48)`);
    g.addColorStop(0.32, `rgba(${tm.haloColor[0]},${tm.haloColor[1]},${tm.haloColor[2]},0.28)`);
    g.addColorStop(1.0, `rgba(${tm.haloColor[0]},${tm.haloColor[1]},${tm.haloColor[2]},0)`);
    octx.fillStyle = g; octx.fillRect(0, 0, size, size);
    if (tm.orbType === "glow") return c;

    const img = octx.getImageData(half - r, half - r, r * 2, r * 2), d = img.data;
    for (let y = 0; y < r * 2; y++) {
      const dy = y - r;
      for (let x = 0; x < r * 2; x++) {
        const dx = x - r, dist = Math.hypot(dx, dy);
        if (dist > r + 1) continue;
        const nx = dx / r, ny = dy / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const maria = tm.orbType === "sun" ? 0 : 0.55 * Math.sin(nx * 2.8 + 0.3) * Math.cos(ny * 2.4 - 0.6) + 0.3 * Math.sin((nx * 1.5 - ny * 1.7) * 3.0 + 1.1);
        const crater = tm.orbType === "sun" ? 0 : 0.16 * Math.exp(-((nx + 0.26) ** 2 + (ny - 0.16) ** 2) / 0.036) + 0.13 * Math.exp(-((nx - 0.22) ** 2 + (ny + 0.24) ** 2) / 0.052);
        const shade = clamp((0.9 + 0.1 * maria - crater) * (0.68 + 0.32 * Math.pow(nz, 0.56)), 0.44, 1.0);
        const i = (y * r * 2 + x) * 4;
        d[i] = clamp(tm.orbColor[0] * shade + 10, 0, 255);
        d[i + 1] = clamp(tm.orbColor[1] * Math.pow(shade, 1.15) + 4, 0, 255);
        d[i + 2] = clamp(tm.orbColor[2] * Math.pow(shade, 1.1) + 6, 0, 255);
        d[i + 3] = Math.round(clamp((r + 0.9 - dist) / 1.8, 0, 1) * 255);
      }
    }
    octx.putImageData(img, half - r, half - r);
    return c;
  }

  let currentTheme = getThemeMeta(state.theme);
  let orbCanvas = null, pulseCanvas = null, mistMoonCanvas = null, mistFloorCanvas = null, sparkCanvas = null, glintCanvas = null;
  let palettes = [], palMax = [];
  let gardenCenterY = CAM_TARGET_Y;
  function getGeoOpts() {
    const dna = {
      open: state.dnaOpen,
      droop: state.dnaDroop,
      density: state.dnaDensity,
      scale: state.dnaScale,
    };
    const out = {
      stemCount: state.stemCount,
      secondaryFlower: state.secondaryFlower,
      filler: state.filler,
      wrapPaper: state.wrapPaper,
      ribbonStyle: state.ribbonStyle,
      dna,
    };
    if (gardenMode && activeGarden && typeof getGardenStage === "function") {
      const st = getGardenStage(activeGarden.streak_count);
      const hl = typeof computeGardenHealth === "function"
        ? computeGardenHealth(activeGarden, activeGardenToday)
        : { state: "healthy", wilt: 0 };
      dna.stemHeightScale = st.stemHeightScale;
      dna.seedMound = Boolean(st.seedMound);
      dna.wilt = hl.wilt;
      dna.healthState = hl.state;
      if (hl.state === "wilted") {
        dna.open = Math.max(0.15, st.dnaOpen * 0.86);
      } else if (hl.state === "dead") {
        dna.scale = Math.max(0.36, st.dnaScale * 0.76);
        dna.open = Math.max(0.12, st.dnaOpen * 0.65);
      }
    }
    if (groupMode && activeGroup && Array.isArray(activeGroup.contributions) && activeGroup.contributions.length > 0) {
      out.groupContributions = activeGroup.contributions;
    }
    return out;
  }
  let flower = buildSceneGeometry(state.flower, state.arrangement, state.addon, getGeoOpts());

  function rebuildThemeAssets() {
    currentTheme = getThemeMeta(state.theme);
    orbCanvas = buildOrbTexture(currentTheme);
    pulseCanvas = buildSparkCanvas(360, currentTheme.haloColor, 0.46);
    mistMoonCanvas = buildMistCanvas(420, 180, currentTheme.mistAlpha, currentTheme.mistRgb, 1.1, true);
    mistFloorCanvas = buildMistCanvas(1280, 128, currentTheme.mistAlpha, currentTheme.mistRgb, 2.7, false);
    const fm = getFlowerMeta(state.flower), cm = getColorMeta(state.color);
    let sparkRgb = cm && cm.stops ? cm.stops[3][1] : fm.tipStops[fm.tipStops.length - 1][1];
    if (state.dualTone && /^#[0-9a-f]{6}$/i.test(state.tipColor || "")) {
      const h = state.tipColor.slice(1);
      sparkRgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    // 2x Retina sparks & glints drawn down to logical px
    sparkCanvas = buildSparkCanvas(36, sparkRgb, 0.76);
    glintCanvas = buildSparkCanvas(44, currentTheme.poolStops[2][1], 0.84);
    const gHealth = (gardenMode && activeGarden && typeof computeGardenHealth === "function")
      ? computeGardenHealth(activeGarden, activeGardenToday)
      : { state: "healthy", wilt: 0 };
    palettes = buildPalettes(state.flower, state.color, state.theme, state.arrangement, state.addon, {
      dualTone: { enabled: Boolean(state.dualTone), core: state.coreColor, tip: state.tipColor },
      secondaryFlower: state.secondaryFlower,
      wrapPaper: state.wrapPaper,
      ribbonColor: state.ribbonColor,
      wilt: gHealth.wilt,
      healthState: gHealth.state,
    });
    palMax = palettes.map((p) => p.length - 1);
  }
  rebuildThemeAssets();

  // True 3D World-Space Spherical Sky Dome Stars
  const rngAtmos = mulberry32(2026);
  const skyStars = Array.from({ length: 240 }, () => {
    const theta = rngAtmos() * TAU;
    const phi = -0.15 + rngAtmos() * 1.50;
    const cp = Math.cos(phi);
    return {
      dx: cp * Math.sin(theta),
      dy: Math.sin(phi),
      dz: cp * Math.cos(theta),
      phase: rngAtmos() * TAU,
      speed: 0.9 + rngAtmos() * 1.9,
      ch: rngAtmos() > 0.86 ? "*" : rngAtmos() > 0.58 ? "+" : ".",
    };
  });
  const shootingStars = [];
  const lanterns = [];
  const magicPetals = [];
  const stardustRipples = [];
  const skyFireworks = [];
  let lastRippleMoveAt = 0;
  let activeGiftShortId = "";
  let selectedReaction = "";
  let giftReactions = [];

  function spawnStardustRipple(x, y, burst = false) {
    const count = burst ? 10 : 3;
    for (let i = 0; i < count; i++) {
      if (stardustRipples.length >= 48) stardustRipples.shift();
      const ang = Math.random() * TAU;
      const spd = (burst ? 48 : 22) + Math.random() * (burst ? 95 : 46);
      stardustRipples.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (burst ? 18 : 6),
        size: (burst ? 2.6 : 1.7) + Math.random() * 2.0,
        life: 1.0,
        gold: (i & 1) === 0,
      });
    }
  }

  function spawnFireworkBurst(x, y) {
    const fx = x !== undefined ? x : (viewW * (0.24 + Math.random() * 0.52));
    const fy = y !== undefined ? y : (viewH * (0.16 + Math.random() * 0.24));
    for (let i = 0; i < 18; i++) {
      if (skyFireworks.length >= 40) skyFireworks.shift();
      const ang = (i / 18) * TAU + (Math.random() - 0.5) * 0.16;
      const spd = 65 + Math.random() * 88;
      skyFireworks.push({
        x: fx, y: fy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        gold: i % 2 === 0,
      });
    }
  }
  const shockwaves = [];
  const wishTexts = [];
  let bloomPulse = 0;

  // Rising Luminous Pollen / Scent Dust (Halil Çolak-inspired organic breath)
  const pollenDust = Array.from({ length: 32 }, (_, i) => ({
    xOff: (rngAtmos() - 0.5) * 0.52,
    yFrac: rngAtmos(),
    speed: 0.032 + rngAtmos() * 0.055,
    amp: 12 + rngAtmos() * 28,
    phase: rngAtmos() * TAU,
    size: 1.4 + rngAtmos() * 2.4,
    warm: (i & 1) === 0,
  }));

  // Long-Press Wish, Triple-Tap Flower & Double-Tap Sky Lantern state
  let holdActive = false, holdElapsed = 0, holdTriggered = false, holdX = 0, holdY = 0;
  let flowerTapCount = 0, lastFlowerTapTime = 0, lastSkyTapTime = 0;

  const ambient = Array.from({ length: 48 }, (_, i) => {
    const fg = i >= 28;
    return {
      x: rngAtmos(), y: rngAtmos(),
      vx: fg ? -(0.006 + rngAtmos() * 0.01) : -(0.002 + rngAtmos() * 0.006),
      vy: fg ? 0.026 + rngAtmos() * 0.032 : 0.013 + rngAtmos() * 0.016,
      phase: rngAtmos() * TAU, amp: fg ? 0.015 : 0.008,
      fg, isPetal: (i & 1) === 1,
      size: fg ? (i & 1 ? 7 : 3.2) : (i & 1 ? 4.5 : 2),
    };
  });

  let mistMoonX = 0, mistFloorX = 0, lightTimer = 6.0, lightFlash = 0, lightSub = 0;
  let parallaxX = 0, parallaxY = 0;

  // Effects pool & ripples
  const poolRng = mulberry32(17);
  const poolUx = [], poolUz = [], poolRn = [];
  for (let ri = 0; ri < 15; ri++) {
    const rn = (ri + 0.5) / 15, cnt = Math.max(12, Math.round(12 + 46 * rn));
    for (let j = 0; j < cnt; j++) {
      const ang = (TAU * j) / cnt + (poolRng() * 0.14 - 0.07);
      const rw = 1.0 + 0.14 * Math.sin(ang * 3 + 0.6) + 0.08 * Math.cos(ang * 5 - 0.8);
      poolUx.push(Math.cos(ang) * rn * rw); poolUz.push(Math.sin(ang) * rn * rw); poolRn.push(rn);
    }
  }
  const RING_SEGS = 36;
  const ringCos = Float32Array.from({ length: RING_SEGS }, (_, k) => Math.cos((TAU * k) / RING_SEGS));
  const ringSin = Float32Array.from({ length: RING_SEGS }, (_, k) => Math.sin((TAU * k) / RING_SEGS));
  let drips = [], ripples = [], petalDrops = [], dripCooldown = 0, poolBonus = 0;

  function resetEffects() {
    drips = []; ripples = []; petalDrops = []; magicPetals.length = 0;
    shockwaves.length = 0; wishTexts.length = 0; lanterns.length = 0;
    dripCooldown = 0; poolBonus = 0; bloomPulse = 0;
  }

  function spawnLanternBurst(originX = null, originY = null, count = 7) {
    const baseX = originX !== null ? originX : curCx;
    const baseY = originY !== null ? originY : Math.min(viewH * 0.72, curCy + 40);
    for (let i = 0; i < count; i++) {
      const sc = 0.65 + Math.random() * 0.60;
      const spreadX = (Math.random() - 0.5) * Math.min(viewW * 0.72, 340);
      lanterns.push({
        x: clamp(baseX + spreadX, 24, viewW - 24),
        y: clamp(baseY + Math.random() * 80, viewH * 0.28, viewH + 30),
        vx: (Math.random() - 0.5) * 14,
        vy: (32 + Math.random() * 28) * sc,
        scale: sc,
        phase: Math.random() * TAU,
        life: 1.0,
        flicker: Math.random() * TAU,
      });
    }
    if (lanterns.length > 28) lanterns.splice(0, lanterns.length - 28);
    spawnFlowerMagic();
    bloomPulse = Math.max(bloomPulse, 0.85);
    showToast("🏮 Lentera harapan dilepaskan ke langit malam");
  }

  function spawnShootingStar(sx, sy) {
    const angle = 0.35 + Math.random() * 0.45;
    shootingStars.push({
      x: sx, y: sy,
      vx: Math.cos(angle) * (460 + Math.random() * 240),
      vy: Math.sin(angle) * (320 + Math.random() * 180),
      life: 1.0,
    });
    if (currentTheme.lightning) lightFlash = Math.max(lightFlash, 0.55);
  }

  function spawnMeteorShower(count = 4) {
    for (let i = 0; i < count; i++) {
      const sx = viewW * (0.08 + Math.random() * 0.62);
      const sy = viewH * (0.04 + Math.random() * 0.32);
      spawnShootingStar(sx, sy);
    }
  }

  function spawnFlowerMagic() {
    bloomPulse = 1.0;
    const isWish = state.flower === "blue_dandelion";
    const count = isWish ? 20 : 12;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const spd = isWish ? 0.6 + Math.random() * 1.1 : 0.35 + Math.random() * 0.7;
      magicPetals.push({
        x: Math.cos(a) * 0.35, y: 0.35 + (Math.random() - 0.5) * 0.4, z: Math.sin(a) * 0.35,
        vx: Math.cos(a) * spd, vy: isWish ? 0.45 + Math.random() * 0.9 : 0.15 + Math.random() * 0.45,
        vz: Math.sin(a) * spd, phase: Math.random() * TAU, life: 1.0, wish: isWish,
      });
    }
  }

  function triggerWishShockwave(sx, sy) {
    bloomPulse = 1.65;
    if (currentTheme.lightning) lightFlash = Math.max(lightFlash, 0.7);
    shockwaves.push({ x: sx, y: sy, age: 0 });
    const isWish = state.flower === "blue_dandelion";
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * TAU;
      const spd = 0.7 + Math.random() * 1.65;
      magicPetals.push({
        x: Math.cos(a) * 0.28, y: 0.25 + (Math.random() - 0.5) * 0.55, z: Math.sin(a) * 0.28,
        vx: Math.cos(a) * spd, vy: 0.55 + Math.random() * 1.25,
        vz: Math.sin(a) * spd, phase: Math.random() * TAU, life: 1.25 + Math.random() * 0.35, wish: isWish || i % 3 === 0,
      });
    }
    const isPortrait = viewH > viewW;
    const allPhrases = [
      "✦ HARAPAN TERKIRIM ✦",
      (state.word || "CRIMSON").trim().toUpperCase(),
      state.recipient.trim() ? `Untuk ${state.recipient.trim()}` : "ALWAYS",
      "ETERNAL",
    ];
    const phrases = allPhrases.slice(0, isPortrait ? 3 : 4);
    const padX = Math.min(110, viewW * 0.28);
    const yStep = isPortrait ? 46 : 28;
    for (let i = 0; i < phrases.length; i++) {
      const xOff = isPortrait
        ? (i === 0 ? 0 : (i % 2 === 1 ? -1 : 1) * Math.min(34, viewW * 0.08))
        : (i - 1.5) * 66;
      wishTexts.push({
        text: phrases[i],
        x: clamp(sx + xOff, padX, Math.max(padX, viewW - padX)),
        y: clamp(sy - i * yStep, 118, viewH - 120),
        vy: 34 + i * 4,
        phase: Math.random() * TAU,
        life: 1.0,
        main: i === 0,
      });
    }
    showToast("✦ Harapan diterbangkan ke langit malam");
  }

  function updateEffects(t, dt, anchor) {
    bloomPulse = Math.max(0, bloomPulse - dt * 1.35);
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.35;
      if (s.life <= 0) shootingStars.splice(i, 1);
    }
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const ln = lanterns[i];
      ln.phase += dt * 1.35;
      ln.flicker += dt * 7.5;
      ln.y -= ln.vy * dt;
      ln.x += (ln.vx + Math.sin(ln.phase) * 16) * dt;
      ln.life -= dt * 0.11;
      if (ln.life <= 0 || ln.y < -80) lanterns.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      shockwaves[i].age += dt;
      if (shockwaves[i].age >= 1.4) shockwaves.splice(i, 1);
    }
    for (let i = wishTexts.length - 1; i >= 0; i--) {
      const w = wishTexts[i];
      w.phase += dt * 2.0;
      w.y -= w.vy * dt;
      w.x += Math.sin(w.phase) * 18 * dt;
      w.life -= dt * 0.28;
      if (w.life <= 0) wishTexts.splice(i, 1);
    }
    for (let i = magicPetals.length - 1; i >= 0; i--) {
      const p = magicPetals[i];
      p.phase += dt * 2.4;
      p.x += (p.vx + Math.sin(p.phase) * 0.35) * dt;
      p.y += (p.vy - (p.wish ? -0.15 : 0.38)) * dt;
      p.z += (p.vz + Math.cos(p.phase) * 0.25) * dt;
      p.life -= dt * 0.30;
      if (p.life <= 0) magicPetals.splice(i, 1);
    }
    for (let i = stardustRipples.length - 1; i >= 0; i--) {
      const sp = stardustRipples[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      sp.vx *= Math.max(0, 1 - dt * 2.6);
      sp.vy *= Math.max(0, 1 - dt * 2.6);
      sp.life -= dt * 1.45;
      if (sp.life <= 0) stardustRipples.splice(i, 1);
    }
    for (let i = skyFireworks.length - 1; i >= 0; i--) {
      const fw = skyFireworks[i];
      fw.x += fw.vx * dt; fw.y += fw.vy * dt;
      fw.vy += 42 * dt;
      fw.vx *= Math.max(0, 1 - dt * 1.2);
      fw.life -= dt * 0.72;
      if (fw.life <= 0) skyFireworks.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age >= 2.4) ripples.splice(i, 1);
    }
    if (state.effect === "none") return;
    if (state.effect === "petals") {
      if (t >= 3.2) {
        dripCooldown -= dt;
        if (dripCooldown <= 0 && petalDrops.length < 24) {
          const a = Math.random() * TAU, r = 0.4 + Math.random() * 1.1;
          petalDrops.push({ x: Math.cos(a) * r, y: 0.4 + Math.random() * 0.6, z: Math.sin(a) * r, vx: (Math.random() - 0.5) * 0.4, vy: -(0.35 + Math.random() * 0.42), vz: (Math.random() - 0.5) * 0.4, phase: Math.random() * TAU, life: 1.0 });
          dripCooldown = 0.32;
        }
      }
      for (let i = petalDrops.length - 1; i >= 0; i--) {
        const p = petalDrops[i]; p.phase += dt * 2.2;
        p.x += (p.vx + Math.sin(p.phase) * 0.3) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(p.phase) * 0.24) * dt; p.life -= dt * 0.16;
        if (p.y <= POOL_Y || p.life <= 0) petalDrops.splice(i, 1);
      }
      return;
    }
    if (state.arrangement === "gift_box") return;
    if (t >= 5.0) {
      dripCooldown -= dt;
      if (dripCooldown <= 0) {
        drips.push({ x: anchor[0], y: anchor[1], z: anchor[2], state: "forming", charge: 0, vy: 0, parts: [] });
        dripCooldown = state.effect === "dew" ? 2.1 : 1.75;
      }
    }
    for (let i = drips.length - 1; i >= 0; i--) {
      const d = drips[i];
      if (d.state === "forming") {
        d.x = anchor[0]; d.y = anchor[1]; d.z = anchor[2]; d.charge += dt / 1.25;
        if (d.charge >= 1.0) { d.charge = 1.0; d.state = "falling"; d.y -= 0.1; d.vy = -0.18; }
      } else if (d.state === "falling") {
        d.vy -= 5.8 * dt; d.y += d.vy * dt;
        if (d.y <= POOL_Y) {
          d.y = POOL_Y; d.state = "splash";
          ripples.push({ x: d.x, z: d.z, age: 0 });
          poolBonus = Math.min(0.45, poolBonus + 0.04);
          for (let k = 0; k < 14; k++) {
            const a = Math.random() * TAU, spd = 0.45 + Math.random() * 0.85;
            d.parts.push({ x: d.x, y: POOL_Y + 0.02, z: d.z, vx: Math.cos(a) * spd, vy: 1.0 + Math.random() * 1.15, vz: Math.sin(a) * spd, life: 1.0 });
          }
        }
      } else if (d.state === "splash") {
        for (let k = d.parts.length - 1; k >= 0; k--) {
          const p = d.parts[k];
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 6.4 * dt; p.life -= dt * 1.45;
          if (p.y < POOL_Y) { p.y = POOL_Y; p.vy *= -0.18; p.vx *= 0.65; p.vz *= 0.65; }
          if (p.life <= 0) d.parts.splice(k, 1);
        }
        if (d.parts.length === 0) drips.splice(i, 1);
      }
    }
  }

  // -------------------------------------------------------------------------
  // True Retina HD Viewport (Full devicePixelRatio up to 2, Zero Downscale!)
  // -------------------------------------------------------------------------
  let viewW = window.innerWidth, viewH = window.innerHeight;
  let liveCellW = 4.75, liveCellH = 6.5;
  let liveFontSpec = '7.5px "JetBrains Mono", Consolas, "Courier New", monospace';
  let smartLodStride = 1;
  const liveZbuf = createZBuffer(160, 100);

  function resize() {
    const mob = isMobile();
    liveCellW = mob ? 3.25 : 4.75;
    liveCellH = mob ? 4.5 : 6.5;
    liveFontSpec = mob
      ? '5.2px "JetBrains Mono", Consolas, "Courier New", monospace'
      : '7.5px "JetBrains Mono", Consolas, "Courier New", monospace';
    const dpr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2);
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width || window.innerWidth || document.documentElement.clientWidth || 360));
    viewH = Math.max(1, Math.round(rect.height || (window.visualViewport ? window.visualViewport.height : 0) || window.innerHeight || document.documentElement.clientHeight || 640));
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = Math.max(40, Math.floor(viewW / liveCellW));
    const rows = Math.max(30, Math.floor(viewH / liveCellH));
    ensureZBufferSize(liveZbuf, cols, rows);
  }
  resize();
  window.addEventListener("resize", resize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  if (typeof ResizeObserver === "function") {
    try { new ResizeObserver(() => resize()).observe(canvas); } catch (_) {}
  }

  // Camera & Recording State
  let simTime = 0, autoYaw = 0, userYaw = 0, pitch = DEFAULT_PITCH, camDist = DEFAULT_CAM_DIST;
  let velYaw = 0, velPitch = 0;
  let paused = false, uiHidden = false, dragging = false;
  let lastPtrX = 0, lastPtrY = 0, downPtrX = 0, downPtrY = 0, pinchDist = null, lastPtrTime = 0;
  const activePointers = new Map();
  let fpsSmooth = 60.0, curFov = 860, curCx = 500, curCy = 400, curCxFrac = 0.36;
  const rotM = new Float32Array(9);
  const skyRotM = new Float32Array(9);

  // -------------------------------------------------------------------------
  // Unified Z-Buffer Plotter (Bilinear Micro-Splat + Two-Layer Crystal Glass)
  // -------------------------------------------------------------------------
  function isSolidSurfaceMat(m) {
    return m === MAT_PETAL || m === MAT_PETAL_ALT || m === MAT_LEAF || m === MAT_STEM || m === MAT_VESSEL || m === MAT_ADDON || m === MAT_GOLD;
  }
  function isOpaqueOcclusionMat(m) {
    return m !== MAT_GLASS && m !== MAT_FILAMENT && m !== MAT_TIP && m !== MAT_EFFECT;
  }

  function writeCell(zb, gx, gy, invZ, m, r, a, rnx, rny, rnz, ovCh, spark) {
    if (gx < 0 || gx >= zb.cols || gy < 0 || gy >= zb.rows) return;
    const idx = gy * zb.cols + gx;
    if (zb.cellStamp[idx] === zb.frameStamp) {
      if (invZ <= zb.cellInvZ[idx]) return;
    } else {
      zb.cellStamp[idx] = zb.frameStamp;
      zb.occList[zb.occCount++] = idx;
    }
    zb.cellInvZ[idx] = invZ; zb.cellMat[idx] = m; zb.cellRim[idx] = r; zb.cellAo[idx] = a;
    zb.cellNx[idx] = rnx; zb.cellNy[idx] = rny; zb.cellNz[idx] = rnz;
    zb.cellOv[idx] = ovCh; zb.cellSpark[idx] = spark;
  }

  function plotPointToBuf(zb, cam, wx, wy, wz, nx, ny, nz, m, r, a, ovCh, spark) {
    const rm = cam.rotM;
    const sx = wx - (cam.targetX ?? 0);
    const sy = wy - (cam.targetY ?? CAM_TARGET_Y);
    const sz = wz - (cam.targetZ ?? 0);
    const rx = rm[0] * sx + rm[1] * sy + rm[2] * sz;
    const ry = rm[3] * sx + rm[4] * sy + rm[5] * sz;
    const rz = rm[6] * sx + rm[7] * sy + rm[8] * sz;
    const zCam = cam.camDist + rz;
    if (zCam <= 0.55) return;
    const invZ = 1.0 / zCam, sc = cam.fov * invZ;
    const fx = (cam.cx + rx * sc - cam.gridOx - cam.cellW * 0.5) / cam.cellW;
    const fy = (cam.cy - ry * sc - cam.gridOy - cam.cellH * 0.5) / cam.cellH;
    const gx = Math.round(fx), gy = Math.round(fy);
    if (gx < -1 || gx > zb.cols || gy < -1 || gy > zb.rows) return;

    const rnx = rm[0] * nx + rm[1] * ny + rm[2] * nz;
    const rny = rm[3] * nx + rm[4] * ny + rm[5] * nz;
    const rnz = rm[6] * nx + rm[7] * ny + rm[8] * nz;

    if (m === MAT_GLASS) {
      if (gx < 0 || gx >= zb.cols || gy < 0 || gy >= zb.rows) return;
      if (rnz > 0) writeCell(zb, gx, gy, invZ, m, r, a, rnx, rny, rnz, ovCh, 0);
      else zb.glassFront.push({ idx: gy * zb.cols + gx, gx, gy, invZ, rim: r, nx: rnx, ny: rny, nz: rnz, ov: ovCh });
      return;
    }

    writeCell(zb, gx, gy, invZ, m, r, a, rnx, rny, rnz, ovCh, spark ? 1 : 0);

    if (isSolidSurfaceMat(m) && sc > 46) {
      const fracX = fx - gx, fracY = fy - gy;
      const sx = fracX >= 0 ? 1 : -1, sgy = fracY >= 0 ? 1 : -1;
      if (Math.abs(fracX) > 0.22) writeCell(zb, gx + sx, gy, invZ - 0.0005, m, r, a, rnx, rny, rnz, ovCh, 0);
      if (Math.abs(fracY) > 0.22) writeCell(zb, gx, gy + sgy, invZ - 0.0005, m, r, a, rnx, rny, rnz, ovCh, 0);
    }
  }

  // -------------------------------------------------------------------------
  // Drawing Helpers (Watermark, Visualizer, Ambient DoF, Story Card)
  // -------------------------------------------------------------------------
  function drawWatermark(tCtx, w, h, centerX = false, hdScale = 1) {
    const isLiveGift = state.giftMode && !centerX;
    if (isLiveGift && w < 768) return;
    tCtx.save();
    tCtx.textAlign = centerX ? "center" : "left";
    tCtx.textBaseline = "bottom";
    const x = centerX ? w * 0.5 : Math.round(24 * hdScale);
    const y = isLiveGift ? h - Math.round(22 * hdScale) : h - Math.round((centerX ? 48 : 40) * hdScale);
    tCtx.fillStyle = "rgba(248, 236, 238, 0.62)";
    tCtx.font = `italic 500 ${Math.round(17 * hdScale)}px "Cormorant Garamond", Georgia, serif`;
    tCtx.fillText("Florist Odyssia", x, y);
    tCtx.fillStyle = "rgba(196, 155, 163, 0.50)";
    tCtx.font = `500 ${Math.round(8.5 * hdScale)}px "JetBrains Mono", Consolas, monospace`;
    tCtx.fillText("MAISON DE SANG · BOTANICAL ATELIER", x, y + Math.round(12 * hdScale));
    tCtx.restore();
  }

  function wrapCanvasText(tCtx, text, x, y, maxW, lineH, maxLines = 4) {
    const words = String(text).split(/\s+/);
    let line = "", lines = [];
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (tCtx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines - 1) break;
      } else line = test;
    }
    if (line) lines.push(line);
    lines.forEach((ln, idx) => tCtx.fillText(ln, x, y + idx * lineH));
  }

  function drawVisualizer(vctx, w, h, bars) {
    vctx.clearRect(0, 0, w, h);
    const n = bars.length, gap = 2, bw = Math.max(2, Math.floor((w - gap * (n - 1)) / n));
    const x0 = Math.floor((w - (bw * n + gap * (n - 1))) / 2);
    for (let i = 0; i < n; i++) {
      const amp = bars[i], bh = Math.max(2, Math.round(2 + amp * (h - 6)));
      vctx.fillStyle = `rgb(${138 + Math.round(amp * 117)},${22 + Math.round(amp * 55)},${46 + Math.round(amp * 63)})`;
      vctx.fillRect(x0 + i * (bw + gap), h - bh - 2, bw, bh);
    }
  }

  function drawAmbientTo(tCtx, w, h, wantFg, maxCount, scale = 1) {
    const pt = currentTheme.particleType;
    tCtx.save();
    for (let i = 0; i < Math.min(ambient.length, maxCount); i++) {
      const p = ambient[i];
      if (p.fg !== wantFg) continue;
      const x = p.x * w + parallaxX * (wantFg ? -24 : -10) * scale;
      const y = p.y * h + parallaxY * (wantFg ? -14 : -6) * scale;
      const sz = p.size * scale;
      if (pt === "bokeh") {
        tCtx.fillStyle = wantFg ? "rgba(255,212,118,0.22)" : "rgba(255,180,82,0.12)";
        tCtx.beginPath(); tCtx.arc(x, y, sz * 2.1, 0, TAU); tCtx.fill();
      } else if (pt === "firefly") {
        const tw = 0.45 + 0.55 * Math.sin(p.phase * 2.5);
        tCtx.fillStyle = `rgba(255,232,148,${(wantFg ? 0.78 : 0.4) * tw})`;
        tCtx.beginPath(); tCtx.arc(x, y, sz * 0.55, 0, TAU); tCtx.fill();
      } else if (pt === "neon") {
        tCtx.fillStyle = (i & 1) ? "rgba(0,229,255,0.75)" : "rgba(255,30,86,0.75)";
        tCtx.beginPath(); tCtx.arc(x, y, sz * 0.5, 0, TAU); tCtx.fill();
      } else if (pt === "aurora") {
        const tw = 0.45 + 0.55 * Math.sin(p.phase * 2.1);
        tCtx.fillStyle = (i % 3 === 0) ? `rgba(110,255,220,${(wantFg ? 0.65 : 0.34) * tw})` : (i % 3 === 1) ? `rgba(128,196,255,${(wantFg ? 0.6 : 0.32) * tw})` : `rgba(176,124,255,${(wantFg ? 0.58 : 0.30) * tw})`;
        tCtx.beginPath(); tCtx.arc(x, y, sz * 0.72, 0, TAU); tCtx.fill();
      } else if (pt === "rain") {
        const len = (wantFg ? 18 : 11) * scale;
        tCtx.strokeStyle = wantFg ? "rgba(218,226,246,0.42)" : "rgba(164,178,214,0.22)";
        tCtx.lineWidth = wantFg ? 1.2 : 0.85;
        tCtx.beginPath(); tCtx.moveTo(x, y); tCtx.lineTo(x - len * 0.22, y + len); tCtx.stroke();
      } else if (pt === "stardust") {
        const tw = 0.40 + 0.60 * Math.sin(p.phase * 3.0);
        tCtx.fillStyle = (i % 3 === 0) ? `rgba(255,148,212,${0.72 * tw})` : (i % 3 === 1) ? `rgba(168,220,255,${0.72 * tw})` : `rgba(255,226,158,${0.68 * tw})`;
        tCtx.beginPath(); tCtx.arc(x, y, sz * 0.54, 0, TAU); tCtx.fill();
      } else if (p.isPetal && (pt === "sakura" || pt === "violet_petal" || pt === "ember")) {
        tCtx.save(); tCtx.translate(x, y); tCtx.rotate(p.phase * 0.65);
        tCtx.fillStyle = pt === "sakura"
          ? (wantFg ? "rgba(255,192,212,0.82)" : "rgba(220,148,176,0.45)")
          : pt === "violet_petal"
            ? (wantFg ? "rgba(198,128,255,0.78)" : "rgba(128,68,188,0.45)")
            : (wantFg ? "rgba(192,18,38,0.80)" : "rgba(118,10,24,0.46)");
        tCtx.beginPath(); tCtx.ellipse(0, 0, sz, sz * 0.48, 0, 0, TAU); tCtx.fill(); tCtx.restore();
      } else {
        tCtx.fillStyle = pt === "gold_dust"
          ? (wantFg ? "rgba(255,204,124,0.75)" : "rgba(202,138,78,0.4)")
          : (wantFg ? "rgba(255,46,78,0.80)" : "rgba(148,20,38,0.46)");
        tCtx.beginPath(); tCtx.arc(x, y, sz * 0.46, 0, TAU); tCtx.fill();
      }
    }
    tCtx.restore();
  }

  // -------------------------------------------------------------------------
  // Unified 4-Pass Retina HD 3D Scene Renderer
  // -------------------------------------------------------------------------
  // Single Unified 3D Word-Art / Typography Renderer (shared 100% by Editor, Recipient, PNG & Video)
  function renderBouquet3D(tCtx, p) {
    const {
      t, fState, pp, zb, w, h, cx, cy, fov, cellW, cellH, fontSpec,
      effCamDist, curRotM, dlx, dly, dlz, stride, sparks,
    } = p;

    const cols = zb.cols, rows = zb.rows;
    const gridOx = Math.floor((w - cols * cellW) / 2);
    const gridOy = Math.floor((h - rows * cellH) / 2);
    const cam = { rotM: curRotM, fov, cx, cy, targetY: gardenMode ? gardenCenterY : CAM_TARGET_Y, gridOx, gridOy, cellW, cellH, camDist: effCamDist };

    // ---- Build Single Unified Z-Buffer (Smart LOD stride adjusts load, NEVER DPR!) ----
    beginZBufferFrame(zb);

    if (fState.stemEase > 0.005) {
      const fol = flower.foliage, fullG = t >= 3.15;
      for (let i = 0; i < fol.count; i += stride) {
        const k = i * 3;
        let px, py, pz;
        if (fullG) {
          px = fol.pts[k] + fState.swayX * fol.spow[i];
          py = fol.pts[k + 1];
          pz = fol.pts[k + 2] + fState.swayZ * fol.spow[i];
        } else {
          const g = smoothstep(fol.g0[i], fol.g1[i], t);
          if (g <= 0.02) continue;
          const pvx = fol.piv[k], pvy = fol.piv[k + 1], pvz = fol.piv[k + 2];
          px = pvx + (fol.pts[k] - pvx) * g + fState.swayX * fol.spow[i];
          py = pvy + (fol.pts[k + 1] - pvy) * g;
          pz = pvz + (fol.pts[k + 2] - pvz) * g + fState.swayZ * fol.spow[i];
        }
        plotPointToBuf(zb, cam, px, py, pz, fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], fol.mat[i], fol.rim[i], fol.ao[i], fol.ov[i], fol.mat[i] === MAT_GOLD);
      }
      if (flower.hasLid) {
        const lid = flower.lid, hy = -1.06, hz = -1.18;
        const cL = Math.cos(fState.lidOpenAngle), sL = Math.sin(fState.lidOpenAngle);
        for (let i = 0; i < lid.count; i += stride) {
          const k = i * 3;
          const dy = lid.pts[k + 1] - hy, dz = lid.pts[k + 2] - hz;
          const ry = dy * cL - dz * sL + hy, rz = dy * sL + dz * cL + hz;
          const nry = lid.nrm[k + 1] * cL - lid.nrm[k + 2] * sL;
          const nrz = lid.nrm[k + 1] * sL + lid.nrm[k + 2] * cL;
          plotPointToBuf(zb, cam, lid.pts[k], ry, rz, lid.nrm[k], nry, nrz, lid.mat[i], lid.rim[i], lid.ao[i], lid.ov[i], false);
        }
      }
    }

    if (fState.hasPetals) {
      for (let i = 0; i < pp.pCount; i += stride) {
        const k = i * 3;
        plotPointToBuf(zb, cam, pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2], pp.pMat[i], clamp(pp.pRim[i] + bloomPulse * 0.45, 0, 1), pp.pAo[i], null, false);
      }
    }
    if (fState.hasFil) {
      for (let i = 0; i < flower.fCount; i++) {
        const k = i * 3;
        plotPointToBuf(zb, cam, flower.fDynPts[k], flower.fDynPts[k + 1], flower.fDynPts[k + 2], flower.fRestNrm[k], flower.fRestNrm[k + 1], flower.fRestNrm[k + 2], MAT_FILAMENT, flower.fRim[i], 1.0, null, false);
      }
    }
    if (fState.hasTip) {
      for (let i = 0; i < flower.tCount; i++) {
        const k = i * 3;
        plotPointToBuf(zb, cam, flower.tDynPts[k], flower.tDynPts[k + 1], flower.tDynPts[k + 2], flower.tRestNrm[k], flower.tRestNrm[k + 1], flower.tRestNrm[k + 2], MAT_TIP, 1.0, 1.0, "'", true);
      }
    }

    for (let i = 0; i < magicPetals.length; i++) {
      const mp = magicPetals[i];
      plotPointToBuf(zb, cam, mp.x, mp.y, mp.z, Math.sin(mp.phase), 0.7, Math.cos(mp.phase), mp.wish ? MAT_TIP : MAT_PETAL, 0.95, 1.0, mp.wish ? "*" : "~", mp.wish);
    }

    if ((state.effect === "blood" || state.effect === "dew") && state.arrangement !== "gift_box") {
      const poolEase = smoothstep(2.6, 4.8, t);
      if (poolEase > 0.01) {
        const baseR = (1.05 + 0.25 * smoothstep(5.0, 12.0, t) + poolBonus) * poolEase;
        for (let i = 0; i < poolUx.length; i++) {
          const px = poolUx[i] * baseR, pz = poolUz[i] * baseR;
          let py = POOL_Y, nx = 0, ny = 1, nz = 0;
          for (let r = 0; r < ripples.length; r++) {
            const rp = ripples[r], dx = px - rp.x, dz = pz - rp.z, dist = Math.hypot(dx, dz) + 1e-4, wr = rp.age * 0.92, fade = Math.max(0, 1 - rp.age / 2.4);
            const env = Math.exp(-Math.pow((dist - wr) / 0.14, 2)) * fade;
            py += Math.sin((dist - wr) * 28) * env * 0.05;
            nx -= (dx / dist) * Math.cos((dist - wr) * 28) * env * 0.85;
            nz -= (dz / dist) * Math.cos((dist - wr) * 28) * env * 0.85;
          }
          const amb = Math.sin(px * 4.2 + t * 1.4) * Math.cos(pz * 3.9 - t * 1.1);
          const nl = Math.hypot(nx + amb * 0.08, ny, nz) || 1e-6;
          plotPointToBuf(zb, cam, px, py, pz, (nx + amb * 0.08) / nl, ny / nl, nz / nl, MAT_EFFECT, clamp((1 - poolRn[i]) * 0.28 + Math.abs(amb) * 0.35, 0, 0.85), 1.0, (i & 1) ? "~" : "=", false);
        }
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r], wr = rp.age * 0.92, fade = Math.max(0, 1 - rp.age / 2.4);
          if (wr > 0.04 && fade > 0.08) {
            const ch = fade > 0.45 ? "=" : "~";
            for (let k = 0; k < RING_SEGS; k++) plotPointToBuf(zb, cam, rp.x + ringCos[k] * wr, POOL_Y + 0.03 * fade, rp.z + ringSin[k] * wr, 0, 0.92, -0.38, MAT_EFFECT, 0.45 + 0.55 * fade, 1.0, ch, false);
          }
        }
      }
      for (let i = 0; i < drips.length; i++) {
        const d = drips[i];
        if (d.state === "forming") plotPointToBuf(zb, cam, d.x, d.y - 0.12 * Math.pow(d.charge, 1.6), d.z, 0.2, 0.4, -0.88, MAT_EFFECT, 0.65 + 0.35 * d.charge, 1.0, d.charge < 0.45 ? "o" : "O", false);
        else if (d.state === "falling") {
          plotPointToBuf(zb, cam, d.x, d.y, d.z, 0.25, 0.35, -0.9, MAT_EFFECT, 1.0, 1.0, state.effect === "dew" ? "o" : "V", true);
          for (let k = 1; k <= 3; k++) plotPointToBuf(zb, cam, d.x, d.y + 0.075 * k, d.z, 0.15, 0.2, -0.96, MAT_EFFECT, Math.max(0.25, 0.8 - 0.18 * k), 1.0, "|", false);
        } else if (d.state === "splash") {
          for (let k = 0; k < d.parts.length; k++) {
            const dp = d.parts[k];
            plotPointToBuf(zb, cam, dp.x, dp.y, dp.z, 0.3, 0.6, -0.74, MAT_EFFECT, 0.42 + 0.58 * dp.life, 1.0, dp.life > 0.45 ? "*" : ".", false);
          }
        }
      }
    } else if (state.effect === "petals") {
      for (let i = 0; i < petalDrops.length; i++) {
        const dp = petalDrops[i];
        plotPointToBuf(zb, cam, dp.x, dp.y, dp.z, Math.sin(dp.phase), 0.7, Math.cos(dp.phase), MAT_PETAL, 0.85, 0.9, dp.life > 0.45 ? "*" : "~", false);
      }
    }

    // ---- PASS 2: Solid 3D Silhouette Occlusion ----
    tCtx.save();
    tCtx.fillStyle = currentTheme.bgMid;
    tCtx.globalAlpha = 0.88;
    const occW = cellW + 0.55, occH = cellH + 0.55;
    for (let j = 0; j < zb.occCount; j++) {
      const idx = zb.occList[j];
      if (!isOpaqueOcclusionMat(zb.cellMat[idx])) continue;
      const gx = idx % cols, gy = (idx / cols) | 0;
      tCtx.fillRect(gridOx + gx * cellW, gridOy + gy * cellH, occW, occH);
    }
    tCtx.restore();

    // ---- PASS 3: Micro-Typography / Word-Art 3D Surface Pass ----
    tCtx.font = fontSpec; tCtx.textAlign = "center"; tCtx.textBaseline = "middle";
    const wordStr = (state.word || "CRIMSON").trim().toUpperCase() || "CRIMSON";
    const wordLen = wordStr.length, halfW = cellW * 0.5, halfH = cellH * 0.5;
    const beatRim = audio.beatPulse * 0.28;
    let lastCol = "";

    for (let j = 0; j < zb.occCount; j++) {
      const idx = zb.occList[j];
      const mat = zb.cellMat[idx], rim = zb.cellRim[idx], ao = zb.cellAo[idx];
      const nx = zb.cellNx[idx], ny = zb.cellNy[idx], nz = zb.cellNz[idx];
      const ndotl = nx * dlx + ny * dly + nz * dlz;
      const fresnel = Math.pow(clamp(1.0 - Math.abs(nz), 0, 1), 2.3);
      const moonSide = 0.44 + 0.56 * clamp(ndotl * 0.5 + 0.5, 0, 1);
      const moonRim = fresnel * moonSide;
      const isP = mat === MAT_PETAL || mat === MAT_PETAL_ALT;
      const isStamen = mat === MAT_FILAMENT || mat === MAT_TIP;
      const isGlassBack = mat === MAT_GLASS;
      const backLit = Math.max(0, -ndotl) * 0.42;
      const diff = isP ? Math.max(Math.max(0, ndotl), backLit) : Math.max(ndotl, 0.16);
      const depthCue = clamp((zb.cellInvZ[idx] * effCamDist - 0.65) * 0.52 + 0.90, 0.72, 1.15);

      const lum = isP
        ? clamp(((0.22 + 0.54 * diff + 0.24 * moonRim) * ao + (0.78 + beatRim) * rim * (0.65 + 0.35 * moonSide)) * depthCue, 0, 1)
        : isGlassBack
          ? clamp((0.12 + 0.34 * fresnel + 0.38 * rim) * depthCue, 0, 0.72)
          : mat === MAT_VESSEL
            ? clamp(((0.20 + 0.54 * diff + 0.26 * rim) * ao + Math.pow(fresnel, 1.7) * 0.34 + Math.pow(Math.max(0, Math.sin(nx * 3.8 + ny * 2.0 + t * 0.85)), 6) * 0.28) * depthCue, 0, 1)
            : clamp((0.20 + 0.56 * diff + 0.26 * moonRim + (0.30 + (isStamen ? beatRim : 0)) * rim + (mat === MAT_STEM || isStamen ? Math.pow(Math.max(0, Math.sin(t * 1.65 + (((idx / cols) | 0) / Math.max(1, rows)) * 7.5)), 8) * 0.34 : 0)) * ao * depthCue, 0, 1);

      const sIdx = clamp(Math.round(lum * palMax[mat]), 0, palMax[mat]);
      const col = palettes[mat][sIdx];
      if (col !== lastCol) { tCtx.fillStyle = col; lastCol = col; }

      const gx = idx % cols, gy = (idx / cols) | 0;
      let ch = zb.cellOv[idx];
      if (ch === null) {
        if (mat === MAT_FILAMENT) {
          if (rim > 0.90) ch = ":";
          else if (Math.abs(nx) > 0.85) ch = "-";
          else if (Math.abs(nx) < 0.22) ch = "|";
          else ch = nx * ny > 0 ? "/" : "\\";
        } else if (isP && lum >= 0.42) {
          const wp = (gx + gy) % (wordLen + 2);
          ch = wp < wordLen ? wordStr[wp] : ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
        } else {
          ch = ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
        }
      }
      const px = gridOx + gx * cellW + halfW, py = gridOy + gy * cellH + halfH;
      tCtx.fillText(ch, px, py);
      if (zb.cellSpark[idx]) sparks.push(px, py, mat === MAT_EFFECT ? 1 : 0);
    }

    // Front Translucent Crystal Vase Glass (Z-tested)
    if (zb.glassFront.length > 0) {
      tCtx.save();
      const gPal = palettes[MAT_GLASS], gMax = palMax[MAT_GLASS];
      for (let i = 0; i < zb.glassFront.length; i++) {
        const gf = zb.glassFront[i];
        const occluded = zb.cellStamp[gf.idx] === zb.frameStamp && gf.invZ < zb.cellInvZ[gf.idx] && zb.cellMat[gf.idx] !== MAT_GLASS;
        if (occluded) continue;
        const fresnel = Math.pow(clamp(1.0 - Math.abs(gf.nz), 0, 1), 1.9);
        const ndotl = Math.max(0, gf.nx * dlx + gf.ny * dly + gf.nz * dlz);
        const spec = Math.min(1, fresnel * 0.72 + ndotl * 0.28 + gf.rim * 0.55);
        tCtx.globalAlpha = clamp(0.26 + 0.62 * spec, 0.24, 0.90);
        tCtx.fillStyle = gPal[clamp(Math.round(spec * gMax), 0, gMax)];
        tCtx.fillText(gf.ov || ".", gridOx + gf.gx * cellW + halfW, gridOy + gf.gy * cellH + halfH);
      }
      tCtx.restore();
    }
  }

  function renderSceneToTarget(tCtx, w, h, zb, opts) {
    const {
      t, fState, cellW, cellH, fontSpec, cx, cy, fov,
      curRotM, curSkyRotM, starCap, ambMax, stride = 1,
      camDistOverride = null,
      bakeWatermark, centerWatermark, watermarkScale, showRecipientCaption,
      showFullStoryCard = false, showLiveFX = false, isLiveMobile = false,
      showVideoOverlay = false, videoOverlayAlpha = 0, videoSigProgress = 1,
    } = opts;

    const effCamDist = camDistOverride !== null ? camDistOverride : camDist;
    const pp = flower.petalPool;

    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = "high";

    const mrx = curSkyRotM[0] * MOON_WX + curSkyRotM[1] * MOON_WY + curSkyRotM[2] * MOON_WZ;
    const mry = curSkyRotM[3] * MOON_WX + curSkyRotM[4] * MOON_WY + curSkyRotM[5] * MOON_WZ;
    const mrz = curSkyRotM[6] * MOON_WX + curSkyRotM[7] * MOON_WY + curSkyRotM[8] * MOON_WZ;

    let dlx = mrx * 0.65 + 0.45 * 0.35;
    let dly = mry * 0.65 + 0.55 * 0.35;
    let dlz = (-mrz) * 0.65 + (-0.70) * 0.35;
    const dlLen = Math.hypot(dlx, dly, dlz) || 1;
    dlx /= dlLen; dly /= dlLen; dlz /= dlLen;

    // ---- PASS 1: Theme Backdrop + Living World ----
    const activeWorld = state.world === "land" || state.world === "underwater" ? state.world : "sky";
    if (activeWorld === "sky") {
      const bgG = tCtx.createRadialGradient(w * 0.44, h * 0.46, w * 0.06, w * 0.5, h * 0.5, w * 0.78);
      bgG.addColorStop(0, currentTheme.bgTop);
      bgG.addColorStop(0.65, currentTheme.bgMid);
      bgG.addColorStop(1, currentTheme.bgBot);
      tCtx.fillStyle = bgG;
      tCtx.fillRect(0, 0, w, h);

      const glG = tCtx.createLinearGradient(0, h * 0.64, 0, h);
      glG.addColorStop(0, "rgba(0,0,0,0)");
      glG.addColorStop(1, currentTheme.gloom);
      tCtx.fillStyle = glG;
      tCtx.fillRect(0, h * 0.64, w, h * 0.36);
    } else {
      drawLivingWorldBackdrop(tCtx, w, h, t, activeWorld);
    }

    const moonEase = smoothstep(0.0, 2.2, t);
    const moonVisible = mrz > 0.12;
    const moonX = moonVisible ? cx + (mrx / mrz) * fov - parallaxX * 12 : -9999;
    const moonY = moonVisible ? cy - (mry / mrz) * fov - parallaxY * 8 : -9999;
    // Compensate for higher r=84 orb texture (84/64) so apparent diameter stays crisp & proportional
    const moonScale = moonVisible ? clamp((fov / Math.max(0.45, mrz)) * 0.00088, 0.28, 1.25) : 0;

    if (moonEase > 0.004 && activeWorld !== "underwater") {
      tCtx.save();
      const stRgb = currentTheme.starTint;
      const cap = Math.min(skyStars.length, starCap);
      const moonMaskR = 96 * moonScale;
      for (let i = 0; i < cap; i++) {
        const s = skyStars[i];
        const sz = curSkyRotM[6] * s.dx + curSkyRotM[7] * s.dy + curSkyRotM[8] * s.dz;
        if (sz <= 0.12) continue;
        const sx = cx + ((curSkyRotM[0] * s.dx + curSkyRotM[1] * s.dy + curSkyRotM[2] * s.dz) / sz) * fov - parallaxX * 10;
        const sy = cy - ((curSkyRotM[3] * s.dx + curSkyRotM[4] * s.dy + curSkyRotM[5] * s.dz) / sz) * fov - parallaxY * 7;
        if (sx < 0 || sx > w || sy < 0 || sy > h * 0.92) continue;
        if (moonVisible && Math.hypot(sx - moonX, sy - moonY) < moonMaskR) continue;
        const b = moonEase * (0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase)));
        if (b < 0.16) continue;
        const sr = (0.75 + (i % 4) * 0.36) * clamp(w / 1000, 0.85, 1.5);
        if (b > 0.62 && (i % 5 === 0)) {
          tCtx.fillStyle = `rgba(${stRgb[0]},${stRgb[1]},${stRgb[2]},${(b * 0.22).toFixed(2)})`;
          tCtx.beginPath(); tCtx.arc(sx, sy, sr * 3.0, 0, TAU); tCtx.fill();
        }
        tCtx.fillStyle = `rgba(${stRgb[0]},${stRgb[1]},${stRgb[2]},${b.toFixed(2)})`;
        tCtx.beginPath(); tCtx.arc(sx, sy, sr, 0, TAU); tCtx.fill();
      }
      tCtx.restore();

      // ---- 3D Sky Constellation Name (orbits with 3D Sky Dome & occluded by flower!) ----
      const recName = state.recipient.trim();
      if (recName) {
        const cst = buildConstellation3D(recName);
        if (cst.stars.length > 0) {
          const proj = new Array(cst.stars.length);
          for (let i = 0; i < cst.stars.length; i++) {
            const st = cst.stars[i];
            const sz = curSkyRotM[6] * st.dx + curSkyRotM[7] * st.dy + curSkyRotM[8] * st.dz;
            if (sz <= 0.12) { proj[i] = null; continue; }
            const sx = cx + ((curSkyRotM[0] * st.dx + curSkyRotM[1] * st.dy + curSkyRotM[2] * st.dz) / sz) * fov - parallaxX * 11;
            const sy = cy - ((curSkyRotM[3] * st.dx + curSkyRotM[4] * st.dy + curSkyRotM[5] * st.dz) / sz) * fov - parallaxY * 8;
            proj[i] = [sx, sy, sz, st.phase, st.mag];
          }
          tCtx.save();
          tCtx.strokeStyle = `rgba(255, 204, 174, ${(0.36 * moonEase).toFixed(2)})`;
          tCtx.lineWidth = clamp(w / 1000, 0.9, 2.0);
          tCtx.beginPath();
          for (let i = 0; i < cst.edges.length; i++) {
            const pa = proj[cst.edges[i][0]], pb = proj[cst.edges[i][1]];
            if (!pa || !pb) continue;
            tCtx.moveTo(pa[0], pa[1]);
            tCtx.lineTo(pb[0], pb[1]);
          }
          tCtx.stroke();

          const dotR = clamp(w / 620, 1.4, 2.9);
          for (let i = 0; i < proj.length; i++) {
            const pr = proj[i];
            if (!pr) continue;
            const [sx, sy, , ph, mag] = pr;
            if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
            const tw = moonEase * mag * (0.62 + 0.38 * Math.sin(t * 2.1 + ph));
            tCtx.fillStyle = `rgba(255, 196, 176, ${(tw * 0.28).toFixed(2)})`;
            tCtx.beginPath(); tCtx.arc(sx, sy, dotR * 2.6, 0, TAU); tCtx.fill();
            tCtx.fillStyle = `rgba(255, 246, 232, ${clamp(tw, 0, 1).toFixed(2)})`;
            tCtx.beginPath(); tCtx.arc(sx, sy, dotR, 0, TAU); tCtx.fill();
          }
          tCtx.restore();
        }
      }

      if (moonVisible && moonX > -380 && moonX < w + 380 && moonY > -380 && moonY < h + 380) {
        const visFade = clamp((mrz - 0.12) / 0.28, 0, 1);
        tCtx.save();
        const pulseA = moonEase * visFade * (0.08 + audio.beatPulse * 0.55 + bloomPulse * 0.22);
        if (pulseA > 0.02) {
          tCtx.globalAlpha = pulseA;
          const ps = pulseCanvas.width * moonScale * 1.2;
          tCtx.drawImage(pulseCanvas, moonX - ps * 0.5, moonY - ps * 0.5, ps, ps);
        }
        tCtx.globalAlpha = moonEase * visFade;
        const ms = orbCanvas.width * moonScale;
        tCtx.drawImage(orbCanvas, moonX - ms * 0.5, moonY - ms * 0.5, ms, ms);
        const mw = mistMoonCanvas.width * moonScale * 1.25, mh = mistMoonCanvas.height * moonScale * 1.25;
        tCtx.drawImage(mistMoonCanvas, moonX - (410 - mistMoonX * 1.25) * moonScale, moonY - mh * 0.5, mw, mh);
        tCtx.restore();
      }

      if (lightFlash > 0.01) {
        tCtx.save(); tCtx.globalAlpha = lightFlash * 0.20; tCtx.fillStyle = "#a51022"; tCtx.fillRect(0, 0, w, h); tCtx.restore();
      }

      // Softly animated Aurora Borealis ribbons across upper sky
      if (currentTheme.aurora) {
        tCtx.save();
        for (let b = 0; b < 2; b++) {
          const baseY = h * (0.20 + b * 0.09);
          const ag = tCtx.createLinearGradient(0, baseY - 60, w, baseY + 60);
          if (b === 0) {
            ag.addColorStop(0.0, "rgba(42,232,196,0)");
            ag.addColorStop(0.35, `rgba(68,242,202,${(0.14 * moonEase).toFixed(3)})`);
            ag.addColorStop(0.70, `rgba(116,138,255,${(0.12 * moonEase).toFixed(3)})`);
            ag.addColorStop(1.0, "rgba(156,92,255,0)");
          } else {
            ag.addColorStop(0.0, "rgba(136,92,255,0)");
            ag.addColorStop(0.45, `rgba(128,224,255,${(0.10 * moonEase).toFixed(3)})`);
            ag.addColorStop(0.80, `rgba(56,216,178,${(0.10 * moonEase).toFixed(3)})`);
            ag.addColorStop(1.0, "rgba(42,232,196,0)");
          }
          tCtx.strokeStyle = ag;
          tCtx.lineWidth = Math.max(24, h * 0.085);
          tCtx.lineCap = "round";
          tCtx.beginPath();
          for (let sx = 0; sx <= w; sx += Math.max(24, w / 18)) {
            const wy = baseY + Math.sin(sx * 0.0045 + t * (0.38 + b * 0.14) + b * 1.9) * (24 + b * 10);
            if (sx === 0) tCtx.moveTo(sx, wy);
            else tCtx.lineTo(sx, wy);
          }
          tCtx.stroke();
        }
        tCtx.restore();
      }

      tCtx.save();
      for (let i = 0; i < shootingStars.length; i++) {
        const ss = shootingStars[i];
        const grad = tCtx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.16, ss.y - ss.vy * 0.16);
        grad.addColorStop(0, `rgba(255,232,238,${ss.life})`);
        grad.addColorStop(1, "rgba(255,77,109,0)");
        tCtx.strokeStyle = grad; tCtx.lineWidth = 2;
        tCtx.beginPath(); tCtx.moveTo(ss.x, ss.y); tCtx.lineTo(ss.x - ss.vx * 0.16, ss.y - ss.vy * 0.16); tCtx.stroke();
      }
      tCtx.restore();
    }

    drawAmbientTo(tCtx, w, h, false, ambMax, w / Math.max(800, viewW));

    // Soft Breathing Bouquet Aura Halo behind silhouette (Halil Çolak-inspired luminous glow)
    {
      const breath = 0.5 + 0.5 * Math.sin(t * 1.35);
      const auraR = Math.min(w, h) * (0.34 + 0.04 * breath);
      const auraRgb = activeWorld === "underwater" ? [46, 208, 224] : activeWorld === "land" ? [218, 174, 92] : (currentTheme.haloColor || [184, 29, 58]);
      const auraA = (0.11 + 0.06 * breath + audio.beatPulse * 0.09) * smoothstep(0.5, 2.8, t);
      if (auraA > 0.01) {
        const ag = tCtx.createRadialGradient(cx, cy - h * 0.04, auraR * 0.08, cx, cy - h * 0.04, auraR);
        ag.addColorStop(0.0, `rgba(${auraRgb[0]},${auraRgb[1]},${auraRgb[2]},${auraA.toFixed(3)})`);
        ag.addColorStop(0.55, `rgba(${auraRgb[0]},${auraRgb[1]},${auraRgb[2]},${(auraA * 0.36).toFixed(3)})`);
        ag.addColorStop(1.0, `rgba(${auraRgb[0]},${auraRgb[1]},${auraRgb[2]},0)`);
        tCtx.save();
        tCtx.fillStyle = ag;
        tCtx.fillRect(cx - auraR, cy - h * 0.04 - auraR, auraR * 2, auraR * 2);
        tCtx.restore();
      }
    }

    // ---- Ambient Radial Spotlight (Unified Exhibition Lighting for Editor & Recipient) ----
    {
      const spBreath = 0.5 + 0.5 * Math.sin(t * 1.15);
      const spR = Math.min(w, h) * (0.42 + 0.03 * spBreath);
      const spY = cy - h * 0.05;
      const sg1 = tCtx.createRadialGradient(cx, spY, spR * 0.06, cx, spY, spR);
      if (activeWorld === "underwater") {
        sg1.addColorStop(0.0, `rgba(116, 232, 238, ${(0.10 + 0.035 * spBreath).toFixed(3)})`);
        sg1.addColorStop(0.45, `rgba(18, 92, 132, ${(0.17 + 0.045 * spBreath).toFixed(3)})`);
      } else if (activeWorld === "land") {
        sg1.addColorStop(0.0, `rgba(226, 184, 108, ${(0.10 + 0.035 * spBreath).toFixed(3)})`);
        sg1.addColorStop(0.45, `rgba(38, 76, 58, ${(0.16 + 0.04 * spBreath).toFixed(3)})`);
      } else {
        sg1.addColorStop(0.0, `rgba(212, 175, 119, ${(0.11 + 0.04 * spBreath).toFixed(3)})`);
        sg1.addColorStop(0.45, `rgba(184, 29, 58, ${(0.18 + 0.05 * spBreath).toFixed(3)})`);
      }
      sg1.addColorStop(1.0, "rgba(0,0,0,0)");
      tCtx.save();
      tCtx.fillStyle = sg1;
      tCtx.fillRect(cx - spR, spY - spR, spR * 2, spR * 2);
      tCtx.restore();
    }

    // ---- PASS 2 & 3: Single Unified 3D Word-Art / Typography Render (Editor === Recipient) ----
    const sparks = [];
    renderBouquet3D(tCtx, {
      t, fState, pp, zb, w, h, cx, cy, fov, cellW, cellH, fontSpec,
      effCamDist, curRotM, dlx, dly, dlz, stride, sparks,
    });

    // Controlled Retina Screen Bloom & Glint Pass (crisp halo without blurring petals)
    tCtx.save();
    tCtx.globalCompositeOperation = "screen";
    tCtx.globalAlpha = clamp(0.34 * (Number.isFinite(state.bloomGain) ? state.bloomGain : 1.0), 0.12, 0.72);
    const spSize = Math.max(10, Math.round(cellW * 3.4));
    const glSize = Math.max(13, Math.round(cellW * 4.2));
    const spHalf = spSize * 0.5, glHalf = glSize * 0.5;
    const maxSparks = isLiveMobile ? Math.min(sparks.length, 64 * 3) : sparks.length;
    for (let s = 0; s < maxSparks; s += 3) {
      if (sparks[s + 2] === 1) tCtx.drawImage(glintCanvas, sparks[s] - glHalf, sparks[s + 1] - glHalf, glSize, glSize);
      else tCtx.drawImage(sparkCanvas, sparks[s] - spHalf, sparks[s + 1] - spHalf, spSize, spSize);
    }
    tCtx.restore();

    // ---- PASS 4: Foreground Mist, Ambient, Shockwaves, Wishes & Story Card ----
    const fx = (mistFloorX / 1280) * w, fh = 128 * clamp(h / 800, 0.7, 1.8);
    tCtx.drawImage(mistFloorCanvas, fx - w, h - fh - 4, w, fh);
    tCtx.drawImage(mistFloorCanvas, fx, h - fh - 4, w, fh);
    drawAmbientTo(tCtx, w, h, true, ambMax, w / Math.max(800, viewW));

    // Rising Luminous Pollen / Scent Dust Particles (capped for crisp 60fps on mobile)
    {
      const pCap = isLiveMobile ? 18 : pollenDust.length;
      const pEase = smoothstep(1.2, 3.6, t);
      if (pEase > 0.02) {
        const starC = currentTheme.starTint || [255, 224, 198];
        tCtx.save();
        tCtx.globalCompositeOperation = "screen";
        for (let i = 0; i < pCap; i++) {
          const pd = pollenDust[i];
          const px = cx + pd.xOff * Math.min(w, h) * 0.92 + Math.sin(pd.phase + i) * pd.amp * (w / 1000);
          const py = h * pd.yFrac;
          const fade = Math.sin(clamp(pd.yFrac / 0.88, 0, 1) * Math.PI);
          const tw = (0.32 + 0.68 * (0.5 + 0.5 * Math.sin(pd.phase * 2.1))) * fade * pEase;
          if (tw < 0.06) continue;
          const rad = pd.size * clamp(w / 900, 0.75, 1.45);
          tCtx.fillStyle = pd.warm
            ? `rgba(255, 226, 176, ${(tw * 0.72).toFixed(2)})`
            : `rgba(${starC[0]}, ${starC[1]}, ${starC[2]}, ${(tw * 0.68).toFixed(2)})`;
          tCtx.beginPath();
          tCtx.arc(px, py, rad, 0, TAU);
          tCtx.fill();
        }
        tCtx.restore();
      }
    }

    if (showLiveFX) {
      // Expanding bloom shockwaves
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i], p = sw.age / 1.4, fade = Math.max(0, 1 - p);
        tCtx.save();
        tCtx.strokeStyle = `rgba(255,77,109,${(fade * 0.78).toFixed(2)})`;
        tCtx.lineWidth = Math.max(1, 5 * fade);
        tCtx.beginPath(); tCtx.arc(sw.x, sw.y, 18 + p * Math.min(w, h) * 0.62, 0, TAU); tCtx.stroke();
        tCtx.strokeStyle = `rgba(255,212,162,${(fade * 0.56).toFixed(2)})`;
        tCtx.lineWidth = Math.max(0.8, 2.5 * fade);
        tCtx.beginPath(); tCtx.arc(sw.x, sw.y, 8 + p * Math.min(w, h) * 0.42, 0, TAU); tCtx.stroke();
        tCtx.restore();
      }
      // Floating warm sky lanterns & trailing crimson fireflies
      for (let i = 0; i < lanterns.length; i++) {
        const ln = lanterns[i];
        const alpha = clamp(ln.life * 1.25, 0, 1);
        const s = ln.scale;
        const flick = 0.85 + 0.15 * Math.sin(ln.flicker);
        const lw = 15 * s, lh = 21 * s;
        const gx = ln.x, gy = ln.y;
        tCtx.save();
        tCtx.globalAlpha = alpha;
        // Soft warm outer halo
        const halo = tCtx.createRadialGradient(gx, gy, 1, gx, gy, lh * 2.2);
        halo.addColorStop(0.0, `rgba(255, 206, 118, ${(0.52 * flick).toFixed(3)})`);
        halo.addColorStop(0.42, `rgba(232, 92, 54, ${(0.22 * flick).toFixed(3)})`);
        halo.addColorStop(1.0, "rgba(184, 29, 58, 0)");
        tCtx.fillStyle = halo;
        tCtx.beginPath(); tCtx.arc(gx, gy, lh * 2.2, 0, TAU); tCtx.fill();
        // Paper lantern body
        const body = tCtx.createLinearGradient(gx, gy - lh * 0.5, gx, gy + lh * 0.5);
        body.addColorStop(0.0, "#ffd9a0");
        body.addColorStop(0.55, "#f09042");
        body.addColorStop(1.0, "#9e1c2e");
        tCtx.fillStyle = body;
        tCtx.beginPath();
        if (tCtx.roundRect) tCtx.roundRect(gx - lw * 0.5, gy - lh * 0.5, lw, lh, 5 * s);
        else tCtx.rect(gx - lw * 0.5, gy - lh * 0.5, lw, lh);
        tCtx.fill();
        // Inner candle flame core
        tCtx.fillStyle = `rgba(255, 248, 214, ${flick.toFixed(2)})`;
        tCtx.beginPath(); tCtx.arc(gx, gy + lh * 0.16, 3.2 * s, 0, TAU); tCtx.fill();
        // Trailing crimson firefly spark beneath lantern
        tCtx.fillStyle = "rgba(255, 77, 109, 0.78)";
        tCtx.beginPath(); tCtx.arc(gx + Math.sin(ln.phase * 2.4) * 5 * s, gy + lh * 0.85, 1.8 * s, 0, TAU); tCtx.fill();
        tCtx.restore();
      }
      // Floating glowing wish text (portrait-aware sizing & anti-overlap)
      const wtPortrait = h > w;
      for (let i = 0; i < wishTexts.length; i++) {
        const wt = wishTexts[i];
        tCtx.save();
        tCtx.textAlign = "center"; tCtx.textBaseline = "middle";
        tCtx.globalAlpha = clamp(wt.life, 0, 1);
        tCtx.fillStyle = wt.main ? "#ffd4dc" : "#f8ecee";
        tCtx.shadowColor = "rgba(255,77,109,0.75)"; tCtx.shadowBlur = 14;
        tCtx.font = wt.main
          ? `600 ${wtPortrait ? 11.5 : 13}px "JetBrains Mono", Consolas, monospace`
          : `italic 500 ${wtPortrait ? 17 : 20}px "Cormorant Garamond", Georgia, serif`;
        tCtx.fillText(wt.text, wt.x, wt.y);
        tCtx.restore();
      }
      // Long-press wish charging ring
      if (holdActive && holdElapsed > 0.22) {
        const prog = clamp(holdElapsed / 1.5, 0, 1);
        tCtx.save();
        tCtx.strokeStyle = "rgba(255,180,196,0.28)";
        tCtx.lineWidth = 3;
        tCtx.beginPath(); tCtx.arc(holdX, holdY, 34, 0, TAU); tCtx.stroke();
        tCtx.strokeStyle = "#ff4d6d";
        tCtx.lineWidth = 3.5;
        tCtx.beginPath(); tCtx.arc(holdX, holdY, 34, -Math.PI * 0.5, -Math.PI * 0.5 + prog * TAU); tCtx.stroke();
        tCtx.fillStyle = "rgba(248,236,238,0.88)";
        tCtx.font = '500 9px "JetBrains Mono", Consolas, monospace';
        tCtx.textAlign = "center";
        tCtx.fillText("KIRIM HARAPAN...", holdX, holdY + 52);
        tCtx.restore();
      }
      if (stardustRipples.length > 0 || skyFireworks.length > 0) {
        tCtx.save();
        tCtx.globalCompositeOperation = "screen";
        for (let i = 0; i < stardustRipples.length; i++) {
          const sp = stardustRipples[i];
          tCtx.globalAlpha = clamp(sp.life, 0, 1);
          tCtx.fillStyle = sp.gold ? "#ffe0a8" : "#ff8da3";
          tCtx.beginPath(); tCtx.arc(sp.x, sp.y, sp.size * (0.4 + 0.6 * sp.life), 0, TAU); tCtx.fill();
        }
        for (let i = 0; i < skyFireworks.length; i++) {
          const fw = skyFireworks[i];
          tCtx.globalAlpha = clamp(fw.life, 0, 1);
          tCtx.fillStyle = fw.gold ? "#f6d89c" : "#ff6b86";
          tCtx.beginPath(); tCtx.arc(fw.x, fw.y, 2.2 + 1.8 * fw.life, 0, TAU); tCtx.fill();
        }
        tCtx.restore();
      }
      if (gardenMode && activeGarden && typeof drawGardenAtmosphereFX === "function") {
        drawGardenAtmosphereFX(tCtx, w, h, cx, cy, t, curRotM, fov, effCamDist);
      }
      if (groupMode && activeGroup && activeGroupFocusIdx >= 0 && flower && Array.isArray(flower.groupAnchors)) {
        const ga = flower.groupAnchors[activeGroupFocusIdx];
        if (ga) {
          const sy = ga.y - CAM_TARGET_Y;
          const rx = curRotM[0] * ga.x + curRotM[1] * sy + curRotM[2] * ga.z;
          const ry = curRotM[3] * ga.x + curRotM[4] * sy + curRotM[5] * ga.z;
          const rz = curRotM[6] * ga.x + curRotM[7] * sy + curRotM[8] * ga.z;
          const zCam = effCamDist + rz;
          if (zCam > 0.8) {
            const sc = fov / zCam;
            const hx = cx + rx * sc;
            const hy = cy - ry * sc;
            const hRad = clamp(44 * (sc / 115), 26, 78) * (1 + 0.08 * Math.sin(t * 3.8));
            tCtx.save();
            tCtx.globalCompositeOperation = "screen";
            const hg = tCtx.createRadialGradient(hx, hy, 4, hx, hy, hRad * 1.45);
            hg.addColorStop(0.0, "rgba(255, 232, 178, 0.72)");
            hg.addColorStop(0.45, "rgba(255, 114, 146, 0.34)");
            hg.addColorStop(1.0, "rgba(255, 77, 109, 0)");
            tCtx.fillStyle = hg;
            tCtx.beginPath(); tCtx.arc(hx, hy, hRad * 1.45, 0, TAU); tCtx.fill();
            tCtx.strokeStyle = "rgba(246, 223, 178, 0.82)";
            tCtx.lineWidth = 1.8;
            tCtx.beginPath(); tCtx.arc(hx, hy, hRad * 0.72, 0, TAU); tCtx.stroke();
            tCtx.restore();
          }
        }
      }
      if (wishesMode && typeof drawWishLanterns3D === "function") {
        drawWishLanterns3D(tCtx, w, h, t);
      }
    }

    if (showFullStoryCard && (state.recipient.trim() || state.sender.trim() || state.message.trim() || state.signature)) {
      const parsedSig = parseSignature(state.signature);
      const hasMsg = Boolean(state.message.trim());
      const hasSender = Boolean(state.sender.trim());
      const hasSig = Boolean(parsedSig);
      const sc = clamp(Math.min(w / 1080, h / 1350), 0.72, 1.15);
      const cardW = Math.round(Math.min(w * 0.84, 880 * sc));
      const padV = Math.round(32 * sc);
      const headH = Math.round(92 * sc);
      const senderH = hasSender ? Math.round(36 * sc) : 0;
      const msgH = hasMsg ? Math.round(132 * sc) : 0;
      const sigH = hasSig ? Math.round(74 * sc) : 0;
      const cardH = padV * 2 + headH + senderH + msgH + sigH;
      const cardX = Math.round((w - cardW) * 0.5);
      const cardY = h - cardH - Math.round((h > w * 1.4 ? 150 : 96) * sc);
      tCtx.save();
      tCtx.fillStyle = "rgba(22, 5, 11, 0.80)";
      tCtx.strokeStyle = "rgba(243, 201, 139, 0.44)";
      tCtx.lineWidth = Math.max(1.5, 2 * sc);
      tCtx.beginPath();
      if (tCtx.roundRect) tCtx.roundRect(cardX, cardY, cardW, cardH, Math.round(28 * sc));
      else tCtx.rect(cardX, cardY, cardW, cardH);
      tCtx.fill(); tCtx.stroke();
      tCtx.textAlign = "center";
      tCtx.fillStyle = "#ff6b86";
      tCtx.font = `500 ${Math.round(19 * sc)}px "JetBrains Mono", Consolas, monospace`;
      tCtx.fillText("FLORIST ODYSSIA · SPECIAL BOUQUET", w * 0.5, cardY + padV + Math.round(12 * sc));
      tCtx.fillStyle = "#f8ecee";
      tCtx.font = `italic 500 ${Math.round(52 * sc)}px "Cormorant Garamond", Georgia, serif`;
      tCtx.fillText(formatRecipientHeading(state.recipient), w * 0.5, cardY + padV + Math.round(68 * sc));
      let cursorY = cardY + padV + headH;
      if (hasSender) {
        tCtx.fillStyle = "rgba(243, 201, 139, 0.90)";
        tCtx.font = `500 ${Math.round(22 * sc)}px "Plus Jakarta Sans", sans-serif`;
        tCtx.fillText(`Dari ${state.sender.trim()}`, w * 0.5, cursorY + Math.round(12 * sc));
        cursorY += senderH;
      }
      if (hasMsg) {
        tCtx.fillStyle = "rgba(248, 236, 238, 0.90)";
        tCtx.font = `italic 400 ${Math.round(28 * sc)}px "Cormorant Garamond", Georgia, serif`;
        wrapCanvasText(tCtx, state.message.trim(), w * 0.5, cursorY + Math.round(22 * sc), cardW - Math.round(72 * sc), Math.round(37 * sc), 3);
      }
      if (hasSig) {
        const sigW = Math.min(Math.round(250 * sc), cardW * 0.46), sH = Math.round(58 * sc);
        drawSignatureVector(tCtx, parsedSig, (w - sigW) * 0.5, cardY + cardH - sH - Math.round(20 * sc), sigW, sH, 1.0);
      }
      tCtx.restore();
    } else if (showVideoOverlay && videoOverlayAlpha > 0.01 && (state.recipient.trim() || state.sender.trim() || state.message.trim() || state.signature)) {
      const parsedSig = parseSignature(state.signature);
      const hasMsg = Boolean(state.message.trim());
      const hasSender = Boolean(state.sender.trim());
      const hasSig = Boolean(parsedSig);
      const u = clamp(Math.min(w, h) / 1080, 0.55, 1.25);
      const wmReserve = Math.round(92 * clamp(h / 800, 1.0, 2.0) * 0.72);
      const cardW = Math.round(Math.min(w * 0.86, 860 * u));
      const padV = Math.round(24 * u);
      const titleH = Math.round(54 * u);
      const senderH = hasSender ? Math.round(32 * u) : 0;
      const msgH = hasMsg ? Math.round(98 * u) : 0;
      const sigH = hasSig ? Math.round(56 * u) : 0;
      const cardH = padV * 2 + titleH + senderH + msgH + sigH;
      const cardX = Math.round((w - cardW) * 0.5);
      const cardY = h - wmReserve - cardH - Math.round(26 * u);

      tCtx.save();
      tCtx.globalAlpha = clamp(videoOverlayAlpha, 0, 1);
      tCtx.fillStyle = "rgba(20, 4, 10, 0.74)";
      tCtx.strokeStyle = "rgba(255, 92, 124, 0.42)";
      tCtx.lineWidth = Math.max(1.2, 1.8 * u);
      tCtx.beginPath();
      if (tCtx.roundRect) tCtx.roundRect(cardX, cardY, cardW, cardH, Math.round(24 * u));
      else tCtx.rect(cardX, cardY, cardW, cardH);
      tCtx.fill(); tCtx.stroke();

      tCtx.textAlign = "center";
      tCtx.textBaseline = "middle";
      tCtx.fillStyle = "#f8ecee";
      tCtx.font = `italic 500 ${Math.round(44 * u)}px "Cormorant Garamond", Georgia, serif`;
      tCtx.fillText(formatRecipientHeading(state.recipient), w * 0.5, cardY + padV + titleH * 0.44);
      let cyTxt = cardY + padV + titleH;
      if (hasSender) {
        tCtx.fillStyle = "rgba(243, 201, 139, 0.88)";
        tCtx.font = `500 ${Math.round(20 * u)}px "Plus Jakarta Sans", sans-serif`;
        tCtx.fillText(`Dari ${state.sender.trim()}`, w * 0.5, cyTxt + Math.round(8 * u));
        cyTxt += senderH;
      }
      if (hasMsg) {
        tCtx.fillStyle = "rgba(248, 236, 238, 0.90)";
        tCtx.font = `italic 400 ${Math.round(24 * u)}px "Cormorant Garamond", Georgia, serif`;
        wrapCanvasText(tCtx, state.message.trim(), w * 0.5, cyTxt + Math.round(14 * u), cardW - Math.round(56 * u), Math.round(31 * u), 3);
      }
      if (hasSig) {
        const sigW = Math.min(cardW * 0.52, Math.round(240 * u));
        drawSignatureVector(
          tCtx, parsedSig,
          (w - sigW) * 0.5,
          cardY + cardH - padV * 0.65 - sigH,
          sigW, Math.round(48 * u),
          videoSigProgress
        );
      }
      tCtx.restore();
    } else if (showRecipientCaption && state.recipient.trim()) {
      tCtx.save();
      tCtx.textAlign = "center";
      tCtx.fillStyle = "rgba(248,236,238,0.88)";
      tCtx.font = `italic 500 ${Math.round(Math.min(w, h) * 0.044)}px "Cormorant Garamond", Georgia, serif`;
      tCtx.fillText(formatRecipientHeading(state.recipient), w * 0.5, Math.round(h * 0.09));
      tCtx.restore();
    }

    if (bakeWatermark) {
      drawWatermark(tCtx, w, h, centerWatermark, watermarkScale);
    }

    // 3D Silk Ribbon Banner mounted on Bouquet / Vase / Gift Box / Envelope neck
    if (t >= 1.55 && (state.arrangement === "bouquet" || state.arrangement === "vase" || state.arrangement === "gift_box" || state.arrangement === "envelope_bouquet")) {
      drawSilkRibbonBanner(tCtx, curRotM, cx, cy, fov, effCamDist, w, h);
    }
  }

  function drawSilkRibbonBanner(tCtx, rm, cx, cy, fov, effCamDist, w, h) {
    let ax = 0, ay = -1.25, az = -0.58, nx = 0, ny = 0.08, nz = -0.99;
    if (state.arrangement === "vase") { ax = 0; ay = -1.06; az = 0.56; nx = 0; ny = 0.1; nz = 0.99; }
    else if (state.arrangement === "gift_box") { ax = 0; ay = -1.46; az = 1.18; nx = 0; ny = 0.15; nz = 0.99; }
    else if (state.arrangement === "envelope_bouquet") { ax = 0; ay = -1.56; az = 0.28; nx = 0; ny = 0.1; nz = 0.99; }

    // Front-hemisphere visibility check so banner hides cleanly behind vessel when rotated
    const rnz = rm[6] * nx + rm[7] * ny + rm[8] * nz;
    if (rnz > -0.18) return;
    const faceFade = clamp((-rnz - 0.18) / 0.34, 0, 1);

    const sy = ay - CAM_TARGET_Y;
    const rx = rm[0] * ax + rm[1] * sy + rm[2] * az;
    const ry = rm[3] * ax + rm[4] * sy + rm[5] * az;
    const rz = rm[6] * ax + rm[7] * sy + rm[8] * az;
    const zCam = effCamDist + rz;
    if (zCam <= 1.2) return;

    const sc = fov / zCam;
    const px = cx + rx * sc;
    const py = cy - ry * sc;
    if (px < -120 || px > w + 120 || py < -60 || py > h + 60) return;

    const rawName = state.recipient.trim();
    const label = rawName ? rawName.slice(0, 12).toUpperCase() : "F · O";
    const unit = clamp(sc / 108, 0.58, 1.45);
    const rw = Math.max(54, label.length * 7.8 + 26) * unit;
    const rh = 19 * unit;
    const notch = 7 * unit;

    tCtx.save();
    tCtx.translate(px, py);
    tCtx.globalAlpha = faceFade * 0.94;
    // Slight curved satin ribbon with swallowtail ends
    tCtx.beginPath();
    tCtx.moveTo(-rw * 0.5, -rh * 0.5);
    tCtx.quadraticCurveTo(0, -rh * 0.5 - 3 * unit, rw * 0.5, -rh * 0.5);
    tCtx.lineTo(rw * 0.5 - notch, 0);
    tCtx.lineTo(rw * 0.5, rh * 0.5);
    tCtx.quadraticCurveTo(0, rh * 0.5 - 3 * unit, -rw * 0.5, rh * 0.5);
    tCtx.lineTo(-rw * 0.5 + notch, 0);
    tCtx.closePath();

    const grad = tCtx.createLinearGradient(-rw * 0.5, 0, rw * 0.5, 0);
    grad.addColorStop(0.0, "#5a0b1e");
    grad.addColorStop(0.5, "#8c1532");
    grad.addColorStop(1.0, "#5a0b1e");
    tCtx.fillStyle = grad;
    tCtx.fill();
    tCtx.strokeStyle = "rgba(243, 201, 139, 0.85)";
    tCtx.lineWidth = Math.max(0.8, 1.15 * unit);
    tCtx.stroke();

    tCtx.fillStyle = "#fae4c2";
    tCtx.textAlign = "center";
    tCtx.textBaseline = "middle";
    tCtx.font = `600 ${Math.round(9.2 * unit)}px "JetBrains Mono", Consolas, monospace`;
    tCtx.fillText(label, 0, -0.5 * unit);

    // Dangling Boutique Hang-Tag beneath the ribbon bow for Bouquet & Envelope
    if (state.arrangement === "bouquet" || state.arrangement === "envelope_bouquet") {
      const sway = Math.sin(simTime * 2.0) * 0.11;
      const ribHex = getRibbonColorMeta(state.ribbonColor).swatch || "#E6B85C";
      const tagText = rawName ? rawName.split(/\s+/)[0].slice(0, 7).toUpperCase() : "F·O";
      tCtx.translate(rw * 0.24, rh * 0.45);
      tCtx.rotate(sway);
      tCtx.strokeStyle = ribHex;
      tCtx.lineWidth = Math.max(0.8, 1.1 * unit);
      tCtx.beginPath(); tCtx.moveTo(0, 0); tCtx.lineTo(0, 12 * unit); tCtx.stroke();
      const tw = Math.max(26, tagText.length * 6.2 + 12) * unit, th = 14 * unit;
      tCtx.fillStyle = "#F8ECEE";
      tCtx.strokeStyle = ribHex;
      tCtx.lineWidth = Math.max(0.7, 1.0 * unit);
      tCtx.beginPath();
      tCtx.rect(-tw * 0.5, 12 * unit, tw, th);
      tCtx.fill(); tCtx.stroke();
      tCtx.fillStyle = "#B81D3A";
      tCtx.beginPath(); tCtx.arc(0, 14.2 * unit, 1.6 * unit, 0, TAU); tCtx.fill();
      tCtx.fillStyle = "#3B0612";
      tCtx.font = `600 ${Math.round(6.8 * unit)}px "JetBrains Mono", Consolas, monospace`;
      tCtx.fillText(tagText, 0, 20.4 * unit);
    }
    tCtx.restore();
  }

  // -------------------------------------------------------------------------
  // Desktop Horizontal Drag-to-Scroll, Mouse Wheel & Arrow Buttons
  // -------------------------------------------------------------------------
  const scrollTracks = [];

  function initHorizontalScroller(wrapEl) {
    if (!wrapEl) return;
    const track = wrapEl.querySelector(".h-scroll-track");
    const leftBtn = wrapEl.querySelector(".h-arrow-left");
    const rightBtn = wrapEl.querySelector(".h-arrow-right");
    if (!track) return;
    scrollTracks.push(track);

    const updateArrows = () => {
      if (!leftBtn || !rightBtn) return;
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const overflows = maxScroll > 4;
      leftBtn.classList.toggle("is-hidden", !overflows);
      rightBtn.classList.toggle("is-hidden", !overflows);
      leftBtn.classList.toggle("disabled", track.scrollLeft <= 2);
      rightBtn.classList.toggle("disabled", track.scrollLeft >= maxScroll - 2);
    };

    let isDown = false, startX = 0, startScroll = 0, moved = false;
    track.addEventListener("mousedown", (e) => {
      if (isMobile() || e.button !== 0) return;
      isDown = true; moved = false;
      startX = e.clientX; startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
    });
    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      track.scrollLeft = startScroll - dx;
    });
    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove("is-dragging");
    });
    track.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    track.addEventListener("wheel", (e) => {
      if (isMobile() || track.scrollWidth <= track.clientWidth + 4) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        track.scrollLeft += e.deltaY * 1.1;
      }
    }, { passive: false });

    const stepScroll = (dir) => track.scrollBy({ left: dir * Math.max(160, track.clientWidth * 0.68), behavior: "smooth" });
    if (leftBtn) leftBtn.addEventListener("click", () => stepScroll(-1));
    if (rightBtn) rightBtn.addEventListener("click", () => stepScroll(1));
    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    setTimeout(updateArrows, 60);
    wrapEl._updateArrows = updateArrows;
  }

  function refreshAllScrollArrows() {
    document.querySelectorAll(".h-scroll-wrap").forEach((w) => {
      if (typeof w._updateArrows === "function") w._updateArrows();
    });
  }

  // -------------------------------------------------------------------------
  // Studio Controls UI, Polaroid, QR, & 3-Tier Package Catalog
  // -------------------------------------------------------------------------
  function applyPreset(pr) {
    state.flower = pr.flower; state.arrangement = pr.arrangement; state.addon = pr.addon || "ring";
    state.stemCount = [1, 3, 7, 12].includes(Number(pr.stemCount)) ? Number(pr.stemCount) : 1;
    state.secondaryFlower = pr.secondaryFlower || "none";
    state.filler = pr.filler || "none";
    state.wrapPaper = pr.wrapPaper || "velvet_maroon";
    state.ribbonColor = pr.ribbonColor || "gold";
    state.ribbonStyle = pr.ribbonStyle || "classic_bow";
    state.dnaOpen = Number.isFinite(pr.dnaOpen) ? pr.dnaOpen : 1.0;
    state.dnaDroop = Number.isFinite(pr.dnaDroop) ? pr.dnaDroop : 0.5;
    state.dnaDensity = Number.isFinite(pr.dnaDensity) ? pr.dnaDensity : 1.0;
    state.dnaScale = Number.isFinite(pr.dnaScale) ? pr.dnaScale : 1.0;
    state.dualTone = Boolean(pr.dualTone && (typeof pr.dualTone === "boolean" ? pr.dualTone : pr.dualTone.enabled));
    state.coreColor = (pr.dualTone && pr.dualTone.core) || pr.coreColor || "#1E0308";
    state.tipColor = (pr.dualTone && pr.dualTone.tip) || pr.tipColor || "#FF2A55";
    state.tipColor = pr.tipColor || "#FF2A55";
    state.theme = pr.theme; state.color = pr.color; state.effect = pr.effect;
    state.camMode = pr.camMode || "orbit"; state.word = pr.word || "CRIMSON"; state.audio = pr.audio || DEFAULT_STATE.audio;
    state.musicType = state.audio === DEFAULT_STATE.audio ? "default" : "preset";
    state.musicSource = state.audio === DEFAULT_STATE.audio ? "default" : state.audio;
    state.musicStart = 0;
    if (inputMusicUrl) inputMusicUrl.value = "";
    if (inputMusicStart) inputMusicStart.value = "0";
    if (inputWord) { inputWord.value = state.word; inputWord.dataset.dirty = ""; }
    rebuildGeometry(); rebuildThemeAssets(); resetEffects();
    simTime = Math.max(simTime, 3.2);
    audio.selectTrack(state.audio, true, { fadeIn: state.musicType === "default" });
    syncActiveUI(); updateShareOutputs();
    showToast(`Preset "${pr.label}" diterapkan`);
  }

  function rebuildGeometry() {
    flower = buildSceneGeometry(state.flower, state.arrangement, state.addon, getGeoOpts());
    if (gardenMode && typeof computeFlowerBounds === "function") {
      const gb = computeFlowerBounds(flower, flower.update(5.4));
      gardenCenterY = Number.isFinite(gb.centerY) ? gb.centerY : CAM_TARGET_Y;
    } else {
      gardenCenterY = CAM_TARGET_Y;
    }
  }

  // Personal Catalog (localStorage)
  const MY_PRESETS_KEY = "florist_odyssia_my_presets_v1";
  function loadMyPresets() {
    try {
      const raw = localStorage.getItem(MY_PRESETS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveMyPresetsList(list) {
    try { localStorage.setItem(MY_PRESETS_KEY, JSON.stringify(list.slice(0, 12))); } catch (_) {}
  }
  function renderMyPresets() {
    if (!myPresetsWrap || !myPresetStrip) return;
    const list = loadMyPresets();
    myPresetsWrap.classList.toggle("hidden", list.length === 0);
    myPresetStrip.innerHTML = "";
    list.forEach((pr) => {
      const chip = document.createElement("div");
      chip.className = "my-preset-chip";
      const applyBtn = document.createElement("button");
      applyBtn.type = "button"; applyBtn.className = "my-preset-apply";
      applyBtn.textContent = pr.label || "Racikan";
      applyBtn.addEventListener("click", () => applyPreset(pr));
      const delBtn = document.createElement("button");
      delBtn.type = "button"; delBtn.className = "my-preset-del";
      delBtn.title = "Hapus dari katalogku"; delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        saveMyPresetsList(loadMyPresets().filter((x) => x.id !== pr.id));
        if (typeof deleteCloudConservatoryItem === "function") deleteCloudConservatoryItem("preset", pr.id);
        renderMyPresets();
        showToast("Racikan dihapus dari katalog");
      });
      chip.appendChild(applyBtn); chip.appendChild(delBtn);
      myPresetStrip.appendChild(chip);
    });
  }
  if (btnSaveMyPreset) {
    btnSaveMyPreset.addEventListener("click", () => {
      const label = (inputPresetName && inputPresetName.value.trim()) || `${getFlowerMeta(state.flower).short}${state.stemCount > 1 ? ` · ${state.stemCount}` : ""}`;
      const list = loadMyPresets();
      const newPreset = {
        id: `my_${Date.now()}`, label,
        flower: state.flower, arrangement: state.arrangement, addon: state.addon,
        stemCount: state.stemCount, secondaryFlower: state.secondaryFlower, filler: state.filler,
        wrapPaper: state.wrapPaper, ribbonColor: state.ribbonColor, ribbonStyle: state.ribbonStyle,
        dnaOpen: state.dnaOpen, dnaDroop: state.dnaDroop, dnaDensity: state.dnaDensity, dnaScale: state.dnaScale,
        dualTone: state.dualTone, coreColor: state.coreColor, tipColor: state.tipColor,
        theme: state.theme, color: state.color, effect: state.effect,
        camMode: state.camMode, word: state.word, audio: state.audio === "custom" ? "unethical" : state.audio,
      };
      list.unshift(newPreset);
      saveMyPresetsList(list);
      if (typeof upsertCloudConservatoryItem === "function") {
        upsertCloudConservatoryItem("preset", newPreset.id, {
          title: newPreset.label,
          sender: "Racikanku",
          saved_date: todayIsoDate(),
          url: `${CANONICAL_ORIGIN}/`,
          meta: newPreset,
        });
      }
      if (inputPresetName) inputPresetName.value = "";
      renderMyPresets();
      showToast(`"${label}" disimpan ke Racikanku`);
    });
  }

  let activeOccasion = "all";
  let activeHolidayFx = null;

  function flowerMatchesCategory(fm, cat) {
    if (cat === "all") return true;
    const occ = Array.isArray(fm.occasions) ? fm.occasions : [];
    if (cat === "holiday") return occ.includes("birthday") || occ.includes("graduation") || ["kokina_bouquet", "lily_of_the_valley", "golden_sunflower", "butterfly_blossoms", "peony_higanbana", "silk_peonies"].includes(fm.id);
    if (cat === "romantic") return occ.includes("romantic") || fm.id === "ribbon_heart" || fm.id === "silk_peonies";
    if (cat === "classic") return ["velvet_rose", "stargazer_lily", "moonlight_orchid", "calla_lily", "camellia", "daisy_bouquet", "lavender_sprigs"].includes(fm.id);
    if (cat === "mix") return ["peony_higanbana", "silk_peonies", "hydrangea", "babys_breath", "butterfly_blossoms", "sakura", "golden_sunflower", "kokina_bouquet"].includes(fm.id);
    return occ.includes(cat);
  }

  function flowerCategoryBadge(fm) {
    if (fm.id === "kokina_bouquet" || fm.id === "lily_of_the_valley" || fm.id === "golden_sunflower") return "Hari Besar";
    if (fm.id === "butterfly_blossoms" || fm.id === "ribbon_heart" || fm.id === "peony_higanbana" || fm.id === "silk_peonies") return "Luminous";
    if (fm.id === "velvet_rose" || fm.id === "camellia" || fm.id === "midnight_tulip") return "Romantis";
    return "Klasik";
  }

  function applyHolidayCollection(hc) {
    if (!hc) return;
    state.flower = hc.flower;
    state.secondaryFlower = hc.secondaryFlower || "none";
    state.stemCount = [1, 3, 7, 12].includes(Number(hc.stemCount)) ? Number(hc.stemCount) : 7;
    state.filler = hc.filler || "none";
    state.arrangement = hc.arrangement || "bouquet";
    state.wrapPaper = hc.wrapPaper || "velvet_maroon";
    state.ribbonColor = hc.ribbonColor || "gold";
    state.ribbonStyle = hc.ribbonStyle || "classic_bow";
    state.theme = hc.theme || "blood_moon";
    state.color = hc.color || "default";
    state.effect = hc.effect || "dew";
    state.audio = hc.audio || DEFAULT_STATE.audio;
    state.musicType = state.audio === DEFAULT_STATE.audio ? "default" : "preset";
    state.musicSource = state.audio === DEFAULT_STATE.audio ? "default" : state.audio;
    state.musicStart = 0;
    if (inputMusicUrl) inputMusicUrl.value = "";
    if (inputMusicStart) inputMusicStart.value = "0";
    if (hc.word) { state.word = hc.word; if (inputWord) inputWord.value = hc.word; }
    if (hc.greeting) { state.message = hc.greeting; inputMessage.value = hc.greeting; }
    activeHolidayFx = hc.fxOverride || null;
    if (hc.world) state.world = hc.world;
    rebuildGeometry(); rebuildThemeAssets(); resetEffects();
    simTime = 0.0;
    audio.selectTrack(state.audio, true, { fadeIn: state.musicType === "default" });
    syncActiveUI(); updateShareOutputs();
    showToast(hc.timeCapsuleHint
      ? `🎆 ${hc.name} diracik! Tip: atur Time-Capsule di tab Pesan`
      : `${hc.emoji} Koleksi ${hc.name} siap!`);
  }

  function applyOccasionFilter() {
    document.querySelectorAll("[data-occasion]").forEach((el) => {
      el.classList.toggle("active", el.dataset.occasion === activeOccasion);
    });
    document.querySelectorAll("#flowerGrid [data-flower]").forEach((el) => {
      const fm = getFlowerMeta(el.dataset.flower);
      el.classList.toggle("hidden", !flowerMatchesCategory(fm, activeOccasion));
    });
    setTimeout(refreshAllScrollArrows, 40);
  }

  function updateFlorioRecipeSummary() {
    const el = document.getElementById("florioRecipeSummary");
    if (!el) return;
    const fm = getFlowerMeta(state.flower);
    const secFm = state.secondaryFlower && state.secondaryFlower !== "none" ? getFlowerMeta(state.secondaryFlower) : null;
    const cm = getColorMeta(state.color);
    const tm = getThemeMeta(state.theme);
    const flowerPart = secFm ? `${fm.short || fm.name} × ${secFm.short || secFm.name}` : (fm.short || fm.name);
    const wordPart = (state.word || "CRIMSON").trim().slice(0, 14);
    el.textContent = `${flowerPart} · ${cm.name} · ${tm.name} · "${wordPart}"`;
  }

  function updateFloriographyCard() {
    const fm = getFlowerMeta(state.flower);
    const recArr = getArrangementMeta(fm.recommendedVessel || "bouquet");
    const secName = state.secondaryFlower && state.secondaryFlower !== "none"
      ? ` × ${getFlowerMeta(state.secondaryFlower).short || getFlowerMeta(state.secondaryFlower).name}`
      : "";
    if (florioLatin) florioLatin.textContent = fm.latin || "";
    if (florioName) florioName.textContent = `${fm.name}${secName}`;
    if (florioMeaning) florioMeaning.textContent = fm.meaning || "";
    if (florioPhilosophy) florioPhilosophy.textContent = fm.philosophy || "";
    if (florioRecText) florioRecText.textContent = `Wadah serasi: ${recArr.name}`;
    if (btnApplyRecVessel) {
      const already = state.arrangement === recArr.id;
      btnApplyRecVessel.textContent = already ? "✓ Terpasang" : "Pasangkan";
      btnApplyRecVessel.disabled = already;
    }
    updateFlorioRecipeSummary();
    if (typeof renderFlorioAiBox === "function") renderFlorioAiBox();
  }

  function renderStudioControls() {
    const allMomentCollections = getAllMomentCollections();
    const holidayStrip = document.getElementById("holidayStrip");
    if (holidayStrip && Array.isArray(allMomentCollections)) {
      holidayStrip.innerHTML = "";
      allMomentCollections.forEach((hc) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "holiday-card";
        b.innerHTML = `<div class="hc-top"><span>${escapeHTML(hc.emoji)}</span><span>${escapeHTML(hc.name)}</span></div><div class="hc-sub">${escapeHTML(hc.desc)}</div>`;
        b.addEventListener("click", () => applyHolidayCollection(hc));
        holidayStrip.appendChild(b);
      });
    }

    const presetStrip = document.getElementById("presetStrip");
    presetStrip.innerHTML = "";
    CURATED_PRESETS.forEach((pr) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "preset-chip";
      const badgeCls = pr.badge === "Luminous" ? "bestseller-tag luminous-tag" : "bestseller-tag";
      const badgeHtml = pr.badge ? `<span class="${badgeCls}">${escapeHTML(pr.badge)}</span>` : "";
      b.innerHTML = `<span>${escapeHTML(pr.label)}</span>${badgeHtml}`;
      b.addEventListener("click", () => applyPreset(pr));
      presetStrip.appendChild(b);
    });

    if (occasionStrip && Array.isArray(OCCASION_META)) {
      occasionStrip.innerHTML = "";
      OCCASION_META.forEach((oc) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "occasion-chip" + (oc.id === activeOccasion ? " active" : "");
        b.dataset.occasion = oc.id;
        b.textContent = oc.label;
        b.addEventListener("click", () => {
          activeOccasion = oc.id;
          applyOccasionFilter();
        });
        occasionStrip.appendChild(b);
      });
    }

    const flowerGrid = document.getElementById("flowerGrid");
    flowerGrid.innerHTML = "";
    FLOWER_META.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "flower-card"; btn.dataset.flower = f.id;
      btn.innerHTML = `<svg viewBox="0 0 24 24">${f.svg}</svg><div><div class="f-name-row"><div class="f-name">${escapeHTML(f.short)}</div><span class="f-badge">${escapeHTML(flowerCategoryBadge(f))}</span></div><div class="f-latin">${escapeHTML(f.latin || "")}</div><div class="f-desc">${escapeHTML(f.desc)}</div></div>`;
      btn.addEventListener("click", () => {
        state.flower = f.id;
        if (!inputWord || !inputWord.dataset.dirty) { state.word = f.defaultWord; if (inputWord) inputWord.value = f.defaultWord; }
        rebuildGeometry(); rebuildThemeAssets(); resetEffects();
        simTime = Math.max(simTime, 2.2);
        syncActiveUI(); updateShareOutputs();
      });
      flowerGrid.appendChild(btn);
    });

    const arrGrid = document.getElementById("arrangementGrid");
    arrGrid.innerHTML = "";
    ARRANGEMENT_META.forEach((ar) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "choice-pill"; b.dataset.arr = ar.id; b.textContent = ar.name;
      b.addEventListener("click", () => {
        state.arrangement = ar.id;
        rebuildGeometry(); rebuildThemeAssets(); resetEffects();
        simTime = Math.max(simTime, 1.2);
        syncActiveUI(); updateShareOutputs();
        setTimeout(refreshAllScrollArrows, 40);
      });
      arrGrid.appendChild(b);
    });

    const addGrid = document.getElementById("addonGrid");
    addGrid.innerHTML = "";
    ADDON_META.forEach((ad) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "choice-pill"; b.dataset.addon = ad.id; b.textContent = ad.name;
      b.addEventListener("click", () => {
        state.addon = ad.id;
        rebuildGeometry(); rebuildThemeAssets();
        syncActiveUI(); updateShareOutputs();
      });
      addGrid.appendChild(b);
    });

    const colorGrid = document.getElementById("colorGrid");
    colorGrid.innerHTML = "";
    COLOR_META.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "color-orb"; btn.dataset.color = c.id;
      btn.innerHTML = `<span class="orb-dot" style="background:${escapeHTML(c.swatch)}"></span><span>${escapeHTML(c.name.split(" ")[0])}</span>`;
      btn.addEventListener("click", () => {
        state.color = c.id; rebuildThemeAssets(); syncActiveUI(); updateShareOutputs();
      });
      colorGrid.appendChild(btn);
    });

    const effectGrid = document.getElementById("effectGrid");
    effectGrid.innerHTML = "";
    EFFECT_META.forEach((ef) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "choice-pill"; btn.dataset.effect = ef.id; btn.textContent = ef.name;
      btn.addEventListener("click", () => {
        state.effect = ef.id; resetEffects(); syncActiveUI(); updateShareOutputs();
      });
      effectGrid.appendChild(btn);
    });

    const themeList = document.getElementById("themeList");
    themeList.innerHTML = "";
    THEME_META.forEach((th) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "theme-card"; btn.dataset.theme = th.id;
      btn.innerHTML = `<span class="theme-swatch" style="background:${escapeHTML(th.swatch)}"></span><span class="theme-name">${escapeHTML(th.name)}</span>`;
      btn.addEventListener("click", () => {
        state.theme = th.id; rebuildThemeAssets(); syncActiveUI(); updateShareOutputs();
      });
      themeList.appendChild(btn);
    });

    const trackList = document.getElementById("trackList");
    trackList.innerHTML = "";
    window.AudioStudio.TRACKS.forEach((tr) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "track-card"; btn.dataset.track = tr.id;
      btn.innerHTML = `<div><div class="t-name">${escapeHTML(tr.name)}</div><div class="t-sub">${escapeHTML(tr.subtitle)}</div></div><span class="t-dot"></span>`;
      btn.addEventListener("click", () => {
        state.audio = tr.id;
        state.musicType = tr.id === DEFAULT_STATE.audio ? "default" : "preset";
        state.musicSource = tr.id === DEFAULT_STATE.audio ? "default" : tr.id;
        state.musicStart = 0;
        if (inputMusicUrl) inputMusicUrl.value = "";
        if (inputMusicStart) inputMusicStart.value = "0";
        paused = false;
        if (pauseLabel) pauseLabel.textContent = "Pause";
        if (btnPause) btnPause.classList.remove("active");
        audio.selectTrack(tr.id, true, { fadeIn: state.musicType === "default" });
        syncActiveUI(); updateShareOutputs();
        showToast(`Memutar: ${tr.name}`);
      });
      trackList.appendChild(btn);
    });

    document.querySelectorAll(".h-scroll-wrap").forEach(initHorizontalScroller);

    // Modular Bouquet Builder Controls
    if (stemCountGrid && Array.isArray(STEM_COUNT_META)) {
      stemCountGrid.innerHTML = "";
      STEM_COUNT_META.forEach((sc) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "choice-pill"; b.dataset.stemCount = String(sc.count); b.textContent = sc.label;
        b.addEventListener("click", () => {
          state.stemCount = sc.count;
          if (sc.count > 1 && state.arrangement === "single") state.arrangement = "bouquet";
          rebuildGeometry(); rebuildThemeAssets();
          simTime = Math.max(simTime, 3.2);
          syncActiveUI(); updateShareOutputs();
        });
        stemCountGrid.appendChild(b);
      });
    }
    if (selectSecondaryFlower) {
      selectSecondaryFlower.innerHTML = '<option value="none">Tanpa Bunga Pendamping</option>';
      FLOWER_META.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.id; opt.textContent = f.name;
        selectSecondaryFlower.appendChild(opt);
      });
      selectSecondaryFlower.addEventListener("change", () => {
        state.secondaryFlower = selectSecondaryFlower.value;
        if (state.secondaryFlower !== "none" && state.stemCount === 1) {
          state.stemCount = 7;
          if (state.arrangement === "single") state.arrangement = "bouquet";
        }
        rebuildGeometry(); rebuildThemeAssets();
        simTime = Math.max(simTime, 3.2);
        syncActiveUI(); updateShareOutputs();
      });
    }
    if (fillerGrid && Array.isArray(FILLER_META)) {
      fillerGrid.innerHTML = "";
      FILLER_META.forEach((fl) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "choice-pill"; b.dataset.filler = fl.id; b.textContent = fl.name;
        b.addEventListener("click", () => {
          state.filler = fl.id;
          if (fl.id !== "none" && state.arrangement === "single") state.arrangement = "bouquet";
          rebuildGeometry(); rebuildThemeAssets();
          simTime = Math.max(simTime, 3.2);
          syncActiveUI(); updateShareOutputs();
        });
        fillerGrid.appendChild(b);
      });
    }
    if (wrapPaperGrid && Array.isArray(WRAP_META)) {
      wrapPaperGrid.innerHTML = "";
      WRAP_META.forEach((wp) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "choice-pill"; b.dataset.wrapPaper = wp.id; b.textContent = wp.name;
        b.addEventListener("click", () => {
          state.wrapPaper = wp.id;
          if (state.arrangement !== "bouquet") state.arrangement = "bouquet";
          rebuildGeometry(); rebuildThemeAssets();
          simTime = Math.max(simTime, 2.2);
          syncActiveUI(); updateShareOutputs();
        });
        wrapPaperGrid.appendChild(b);
      });
    }
    if (ribbonColorGrid && Array.isArray(RIBBON_COLOR_META)) {
      ribbonColorGrid.innerHTML = "";
      RIBBON_COLOR_META.forEach((rc) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "color-orb"; b.dataset.ribbonColor = rc.id;
        b.innerHTML = `<span class="orb-dot" style="background:${escapeHTML(rc.swatch)}"></span><span>${escapeHTML(rc.name.split(" ")[0])}</span>`;
        b.addEventListener("click", () => {
          state.ribbonColor = rc.id;
          if (state.arrangement !== "bouquet") state.arrangement = "bouquet";
          rebuildGeometry(); rebuildThemeAssets();
          syncActiveUI(); updateShareOutputs();
        });
        ribbonColorGrid.appendChild(b);
      });
    }
    if (ribbonStyleGrid && Array.isArray(RIBBON_STYLE_META)) {
      ribbonStyleGrid.innerHTML = "";
      RIBBON_STYLE_META.forEach((rs) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "choice-pill"; b.dataset.ribbonStyle = rs.id; b.textContent = rs.name;
        b.addEventListener("click", () => {
          state.ribbonStyle = rs.id;
          if (state.arrangement !== "bouquet") state.arrangement = "bouquet";
          rebuildGeometry(); rebuildThemeAssets();
          syncActiveUI(); updateShareOutputs();
        });
        ribbonStyleGrid.appendChild(b);
      });
    }
    if (dualToneQuickGrid && Array.isArray(DUAL_TONE_PRESETS)) {
      dualToneQuickGrid.innerHTML = "";
      DUAL_TONE_PRESETS.forEach((dt) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "dt-pill";
        b.innerHTML = `<span class="dt-dot" style="background:linear-gradient(135deg,${escapeHTML(dt.core)},${escapeHTML(dt.tip)})"></span><span>${escapeHTML(dt.label)}</span>`;
        b.addEventListener("click", () => {
          state.dualTone = true; state.coreColor = dt.core; state.tipColor = dt.tip;
          rebuildThemeAssets(); syncActiveUI(); updateShareOutputs();
        });
        dualToneQuickGrid.appendChild(b);
      });
    }
    renderMyPresets();
  }

  // Wire Custom Flower DNA Lab sliders & Dual-Tone color inputs
  function wireDnaSlider(el, key, labelEl) {
    if (!el) return;
    el.addEventListener("input", () => {
      const pct = Number(el.value);
      state[key] = pct / 100;
      if (labelEl) labelEl.textContent = `${pct}%`;
      rebuildGeometry();
      simTime = Math.max(simTime, 5.25);
      updateShareOutputs();
    });
  }
  wireDnaSlider(sliderOpen, "dnaOpen", valOpen);
  wireDnaSlider(sliderDroop, "dnaDroop", valDroop);
  wireDnaSlider(sliderDensity, "dnaDensity", valDensity);
  wireDnaSlider(sliderScale, "dnaScale", valScale);
  if (chkDualTone) chkDualTone.addEventListener("change", () => { state.dualTone = Boolean(chkDualTone.checked); rebuildThemeAssets(); syncActiveUI(); updateShareOutputs(); });
  if (inputCoreColor) inputCoreColor.addEventListener("input", () => { state.coreColor = inputCoreColor.value; state.dualTone = true; rebuildThemeAssets(); syncActiveUI(); updateShareOutputs(); });
  if (inputTipColor) inputTipColor.addEventListener("input", () => { state.tipColor = inputTipColor.value; state.dualTone = true; rebuildThemeAssets(); syncActiveUI(); updateShareOutputs(); });
  if (btnResetDna) btnResetDna.addEventListener("click", () => {
    state.dnaOpen = 1.0; state.dnaDroop = 0.5; state.dnaDensity = 1.0; state.dnaScale = 1.0; state.dualTone = false;
    rebuildGeometry(); rebuildThemeAssets(); syncActiveUI(); updateShareOutputs();
    showToast("DNA kelopak dikembalikan ke standar");
  });

  function syncWordChips() {
    if (!wordChipRow) return;
    const cur = (state.word || "CRIMSON").trim().toUpperCase();
    wordChipRow.querySelectorAll(".word-chip").forEach((el) => {
      el.classList.toggle("active", (el.dataset.word || "").toUpperCase() === cur);
    });
  }

  function syncActiveUI() {
    const activeShort = getFlowerMeta(state.flower).short;
    activeFlowerPill.textContent = activeShort;
    if (sheetFlowerName) sheetFlowerName.textContent = activeShort;
    if (sheetOpenFlowerName) sheetOpenFlowerName.textContent = activeShort;
    document.querySelectorAll("[data-flower]").forEach((el) => el.classList.toggle("active", el.dataset.flower === state.flower));
    document.querySelectorAll("[data-arr]").forEach((el) => el.classList.toggle("active", el.dataset.arr === state.arrangement));
    document.querySelectorAll("[data-addon]").forEach((el) => el.classList.toggle("active", el.dataset.addon === state.addon));
    addonSection.classList.toggle("hidden", state.arrangement !== "gift_box");
    document.querySelectorAll("[data-color]").forEach((el) => el.classList.toggle("active", el.dataset.color === state.color));
    document.querySelectorAll("[data-effect]").forEach((el) => el.classList.toggle("active", el.dataset.effect === state.effect));
    document.querySelectorAll("[data-theme]").forEach((el) => el.classList.toggle("active", el.dataset.theme === state.theme));
    document.querySelectorAll("[data-track]").forEach((el) => el.classList.toggle("active", el.dataset.track === state.audio));
    document.querySelectorAll("[data-stem-count]").forEach((el) => el.classList.toggle("active", Number(el.dataset.stemCount) === state.stemCount));
    document.querySelectorAll("[data-filler]").forEach((el) => el.classList.toggle("active", el.dataset.filler === state.filler));
    document.querySelectorAll("[data-wrap-paper]").forEach((el) => el.classList.toggle("active", el.dataset.wrapPaper === state.wrapPaper));
    document.querySelectorAll("[data-ribbon-color]").forEach((el) => el.classList.toggle("active", el.dataset.ribbonColor === state.ribbonColor));
    document.querySelectorAll("[data-ribbon-style]").forEach((el) => el.classList.toggle("active", el.dataset.ribbonStyle === state.ribbonStyle));
    if (selectSecondaryFlower) selectSecondaryFlower.value = state.secondaryFlower || "none";
    if (sliderOpen) { sliderOpen.value = String(Math.round(state.dnaOpen * 100)); if (valOpen) valOpen.textContent = `${sliderOpen.value}%`; }
    if (sliderDroop) { sliderDroop.value = String(Math.round(state.dnaDroop * 100)); if (valDroop) valDroop.textContent = `${sliderDroop.value}%`; }
    if (sliderDensity) { sliderDensity.value = String(Math.round(state.dnaDensity * 100)); if (valDensity) valDensity.textContent = `${sliderDensity.value}%`; }
    if (sliderScale) { sliderScale.value = String(Math.round(state.dnaScale * 100)); if (valScale) valScale.textContent = `${sliderScale.value}%`; }
    if (chkDualTone) chkDualTone.checked = Boolean(state.dualTone);
    if (inputCoreColor && /^#[0-9a-f]{6}$/i.test(state.coreColor || "")) inputCoreColor.value = state.coreColor;
    if (inputTipColor && /^#[0-9a-f]{6}$/i.test(state.tipColor || "")) inputTipColor.value = state.tipColor;

    if (btnCamMode) {
      const isOrbit = state.camMode === "orbit";
      btnCamMode.classList.toggle("active", !isOrbit);
      btnCamMode.title = isOrbit ? "Mode: Orbit 360° (ketuk untuk Putar Bunga)" : "Mode: Putar Bunga (ketuk untuk Orbit 360°)";
      btnCamMode.setAttribute("aria-label", isOrbit ? "Mode Orbit 360 derajat" : "Mode Putar Bunga");
    }
    if (muteLabel) muteLabel.textContent = audio.muted ? "Muted" : "Audio";
    if (btnMute) {
      btnMute.classList.toggle("active", audio.muted);
      btnMute.textContent = audio.muted ? "🔇 Muted" : "🔊 Aktif";
    }
    if (typeof syncVolumeUI === "function") syncVolumeUI();
    btnMuteDrawer.textContent = audio.muted ? "Unmute" : "Mute";
    if (customTrackStatus) {
      const showCustom = state.audio === "custom" && Boolean(audio.customName);
      customTrackStatus.classList.toggle("hidden", !showCustom);
      if (showCustom) customTrackStatus.textContent = `♪ Sedang diputar: ${audio.customName}`;
    }
    if (onlineMusicStatus) {
      const isOnline = state.musicType === "youtube" || state.musicType === "url";
      onlineMusicStatus.classList.toggle("hidden", !isOnline);
      if (isOnline) {
        const startLabel = state.musicStart > 0 ? ` · mulai ${state.musicStart}d` : "";
        onlineMusicStatus.textContent = state.musicType === "youtube"
          ? `♪ YouTube aktif: ${state.musicSource}${startLabel}`
          : `♪ URL Audio aktif: ${audio.getTrackLabel()}${startLabel}`;
      }
    }
    if (btnResetDefaultMusic) {
      const isNonDefault = state.musicType !== "default" || state.audio !== DEFAULT_STATE.audio;
      btnResetDefaultMusic.classList.toggle("hidden", !isNonDefault);
    }
    if (worldThemeGrid) worldThemeGrid.querySelectorAll(".world-card").forEach((el) => el.classList.toggle("active", el.dataset.world === state.world));
    if (compSizeGrid) compSizeGrid.querySelectorAll("[data-comp]").forEach((el) => el.classList.toggle("active", el.dataset.comp === state.compSize));
    if (cardPaperGrid) cardPaperGrid.querySelectorAll("[data-paper]").forEach((el) => el.classList.toggle("active", el.dataset.paper === state.cardPaper));
    if (cardFontGrid) cardFontGrid.querySelectorAll("[data-font]").forEach((el) => el.classList.toggle("active", el.dataset.font === state.cardFont));
    if (sliderBloom) { sliderBloom.value = String(Math.round((state.bloomGain || 1) * 100)); if (valBloom) valBloom.textContent = `${sliderBloom.value}%`; }
    if (sliderOrbitSpeed) { sliderOrbitSpeed.value = String(Math.round((state.orbitSpeed ?? 1) * 100)); if (valOrbitSpeed) valOrbitSpeed.textContent = `${sliderOrbitSpeed.value}%`; }
    if (btnResetZero) {
      const modCount = typeof countModifiedFields === "function" ? countModifiedFields() : 0;
      btnResetZero.textContent = "Reset (" + modCount + ")";
      btnResetZero.classList.toggle("has-changes", modCount > 0);
    }
    if (typeof updateRecipeSummaryBar === "function") updateRecipeSummaryBar();
    if (typeof updateHcOrderHref === "function") updateHcOrderHref();
    if (langSwitcher) langSwitcher.querySelectorAll(".lang-btn").forEach((el) => el.classList.toggle("active", el.dataset.lang === state.lang));
    syncWordChips();
    updateLiveCardPreview();
    updateFloriographyCard();
    updateDedicationCard();
  }

  if (btnApplyRecVessel) {
    btnApplyRecVessel.addEventListener("click", () => {
      const fm = getFlowerMeta(state.flower);
      const recId = fm.recommendedVessel || "bouquet";
      state.arrangement = recId;
      rebuildGeometry(); rebuildThemeAssets(); resetEffects();
      simTime = Math.max(simTime, 1.5);
      syncActiveUI(); updateShareOutputs();
      showToast(`Dipasangkan dengan ${getArrangementMeta(recId).name}`);
    });
  }

  let sigRevealRaf = null;
  function renderDedicationSignature(progress = 1.0) {
    if (!dedicationSigCanvas) return;
    const parsed = parseSignature(state.signature);
    if (!parsed) {
      dedicationSigCanvas.classList.add("hidden");
      return;
    }
    dedicationSigCanvas.classList.remove("hidden");
    const dctx = dedicationSigCanvas.getContext("2d");
    const dw = dedicationSigCanvas.width, dh = dedicationSigCanvas.height;
    dctx.clearRect(0, 0, dw, dh);
    drawSignatureVector(dctx, parsed, 6, 4, dw - 12, dh - 8, progress);
  }

  function animateDedicationSignature() {
    if (sigRevealRaf) { cancelAnimationFrame(sigRevealRaf); sigRevealRaf = null; }
    const parsed = parseSignature(state.signature);
    if (!parsed || !dedicationSigCanvas) return;
    dedicationSigCanvas.classList.remove("hidden");
    const t0 = performance.now();
    const durMs = 1400;
    const step = (now) => {
      const p = clamp((now - t0) / durMs, 0, 1);
      renderDedicationSignature(smoothstep(0, 1, p));
      if (p < 1) sigRevealRaf = requestAnimationFrame(step);
      else sigRevealRaf = null;
    };
    sigRevealRaf = requestAnimationFrame(step);
  }

  function updateCertificateCard() {
    if (!certCard) return;
    const fm = getFlowerMeta(state.flower);
    const ar = getArrangementMeta(state.arrangement);
    const ad = getAddonMeta(state.addon);
    const crafted = /^\d{4}-\d{2}-\d{2}$/.test(state.craftedAt || "") ? state.craftedAt : todayIsoDate();
    const serial = generateSerialNumber(state.flower, state.recipient, state.word, crafted);
    if (certSpecies) certSpecies.textContent = fm.name;
    if (certLatin) certLatin.textContent = fm.latin || "Botanica 3D";
    if (certSerial) certSerial.textContent = serial;
    if (certMeaningShort) certMeaningShort.textContent = (state.floriographyMeaning && state.floriographyMeaning.poetic_title) || fm.meaning || "";
    if (certMeaning) certMeaning.textContent = (state.floriographyMeaning && (state.floriographyMeaning.botanical_note || state.floriographyMeaning.deep_meaning)) || fm.philosophy || fm.meaning || "Keindahan yang disimpan dengan tenang.";
    if (certDate) certDate.textContent = crafted;
    if (typeof updateCertTriviaDisplay === "function") updateCertTriviaDisplay();
    if (certValidity) {
      certValidity.textContent = state.permanent
        ? "Permanen (Aktif Selamanya)"
        : state.expiresAt
          ? formatRemaining(state.expiresAt - Date.now())
          : "Tautan Sementara (7 Hari)";
    }
    if (slipOrderNo) slipOrderNo.textContent = serial;
    if (slipSpecies) slipSpecies.textContent = state.stemCount > 1 ? `${fm.short} (${state.stemCount}x)` : fm.short;
    if (slipVessel) slipVessel.textContent = state.arrangement === "bouquet" ? `${ar.name} · ${getWrapMeta(state.wrapPaper).name}` : ar.name;
    if (slipAddonRow) slipAddonRow.classList.toggle("hidden", state.arrangement !== "gift_box");
    if (slipAddon) slipAddon.textContent = ad.name;
    if (slipRecipient) slipRecipient.textContent = state.recipient.trim() || "Kamu";
  }

  function formatRecipientHeading(raw) {
    const cleaned = clampText(raw, 48);
    if (!cleaned) return "Untuk Kamu";
    if (/^(untuk|for)\b/i.test(cleaned)) return cleaned;
    return `Untuk ${cleaned}`;
  }

  function updateDocumentTitle() {
    const rec = state.recipient.trim();
    if (state.giftMode) {
      document.title = `${formatRecipientHeading(rec)} — Florist Odyssia`;
    } else {
      document.title = rec
        ? `${formatRecipientHeading(rec)} — Florist Odyssia Studio`
        : "Florist Odyssia — Maison de Sang HD 3D Botanical Atelier";
    }
  }

  function updateDedicationCard() {
    updateDocumentTitle();
    const hasRec = state.recipient.trim().length > 0;
    const hasMsg = state.message.trim().length > 0;
    const hasSig = Boolean(parseSignature(state.signature));
    const safePhoto = sanitizePhotoSource(state.photoUrl);

    if (safePhoto) {
      if (polaroidImg.getAttribute("src") !== safePhoto) polaroidImg.src = safePhoto;
      polaroidCaption.textContent = hasRec ? formatRecipientHeading(state.recipient) : "Kenangan Abadi";
      polaroidFrame.classList.remove("hidden");
    } else {
      polaroidFrame.classList.add("hidden");
    }
    if (btnReplayVoiceGift) {
      btnReplayVoiceGift.classList.toggle("hidden", !sanitizeVoiceSource(state.voiceUrl));
    }

    if (!hasRec && !hasMsg && !hasSig && !safePhoto && !state.giftMode) {
      setModalOpen(dedicationCard, false);
      return;
    }
    setModalOpen(dedicationCard, true);
    const fm = getFlowerMeta(state.flower);
    dedicationName.textContent = hasRec ? formatRecipientHeading(state.recipient) : (state.giftMode ? "Untuk Kamu" : "");
    if (dedicationSender) {
      const sName = state.sender.trim();
      dedicationSender.textContent = sName ? `Dari ${sName}` : "";
      dedicationSender.classList.toggle("hidden", !sName);
    }
    const dedPtEl = document.getElementById("dedicationPoeticTitle");
    if (dedPtEl) {
      const pt = state.floriographyMeaning && state.floriographyMeaning.poetic_title;
      dedPtEl.textContent = pt || "";
      dedPtEl.classList.toggle("hidden", !pt);
    }
    if (dedicationMeaningShort) {
      dedicationMeaningShort.textContent = `${fm.name} — ${fm.meaning || ""}`;
    }
    if (dedicationPhilosophy) {
      dedicationPhilosophy.textContent = (state.floriographyMeaning && state.floriographyMeaning.deep_meaning) || fm.philosophy || "";
    }
    if (dedicationMeaning && !dedicationMeaningShort) {
      dedicationMeaning.textContent = `${fm.name} — ${fm.meaning || ""}`;
    }
    dedicationMsg.textContent = hasMsg ? state.message : "";
    if (typeof renderGroupContributorsOnCard === "function") renderGroupContributorsOnCard();
    if (!sigRevealRaf) renderDedicationSignature(1.0);
    updateCertificateCard();
    if (royalRibbonTitle) royalRibbonTitle.textContent = hasRec ? formatRecipientHeading(state.recipient) : "Untuk Kamu";
    if (state.giftMode) { giftBadge.classList.remove("hidden"); updateCountdownBadge(); }
    else giftBadge.classList.add("hidden");
  }

  function formatRemaining(ms) {
    if (ms <= 0) return "Kedaluwarsa";
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    if (d > 0) return `Aktif ${d}h ${h}j lagi`;
    if (h > 0) return `Aktif ${h}j ${m}m lagi`;
    return `Aktif ${m}m ${s % 60}d lagi`;
  }

  function formatCapsuleClock(ms) {
    const tot = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(tot / 86400);
    const h = String(Math.floor((tot % 86400) / 3600)).padStart(2, "0");
    const m = String(Math.floor((tot % 3600) / 60)).padStart(2, "0");
    const s = String(tot % 60).padStart(2, "0");
    return d > 0 ? `${d}h ${h}:${m}:${s}` : `${h}:${m}:${s}`;
  }

  function updateCountdownBadge() {
    if (!state.giftMode) return;
    if (state.permanent || !state.expiresAt) {
      giftBadge.textContent = "✦ Abadi · Permanen";
      if (royalStatusBadge) {
        royalStatusBadge.textContent = "✦ Abadi · Permanen";
        royalStatusBadge.classList.add("is-permanent");
      }
      return;
    }
    const rem = state.expiresAt - Date.now();
    if (rem <= 0) { showExpiredScreen(); return; }
    const txt = `◷ ${formatRemaining(rem)}`;
    giftBadge.textContent = txt;
    if (royalStatusBadge) {
      royalStatusBadge.textContent = txt;
      royalStatusBadge.classList.remove("is-permanent");
    }
  }

  let cachedShortUrl = "";
  let cachedShortSig = "";
  let shortUrlInFlight = null;

  function buildSharePayloadObject() {
    const shareAudioId = state.musicType === "youtube" || state.musicType === "url"
      ? state.musicType
      : (state.musicType === "preset" ? state.audio : DEFAULT_STATE.audio);
    const shareMusicType = state.musicType === "youtube" || state.musicType === "url" || state.musicType === "preset"
      ? state.musicType
      : "default";
    const shareMusicSource = shareMusicType === "default"
      ? "default"
      : (shareMusicType === "preset" ? shareAudioId : state.musicSource);
    const shareMusicStart = clamp(Math.floor(Number(state.musicStart) || 0), 0, 3600);
    const payload = {
      f: state.flower, ar: state.arrangement, ad: state.addon, t: state.theme,
      c: state.color, e: state.effect, cam: state.camMode,
      w: (state.word || "CRIMSON").trim().toUpperCase(),
      a: shareAudioId,
      musicType: shareMusicType,
      musicSource: shareMusicSource,
      musicStart: shareMusicStart,
      x: Date.now() + FREE_LINK_MS,
    };
    const rTrim = state.recipient.trim();
    const frTrim = state.sender.trim();
    const mTrim = state.message.trim();
    if (rTrim) payload.r = rTrim;
    if (frTrim) payload.fr = frTrim;
    if (mTrim) payload.m = mTrim;
    const safePh = sanitizePhotoSource(state.photoUrl);
    const safeVn = sanitizeVoiceSource(state.voiceUrl);
    if (safePh && safePh.length <= 30720) payload.ph = safePh;
    if (safeVn) payload.vn = safeVn;
    if (state.pinHash && state.lockMode !== "trivia") {
      payload.phash = state.pinHash;
      if (state.pinQuestion.trim()) payload.pq = state.pinQuestion.trim();
    }
    if (state.lockMode === "trivia" && Array.isArray(state.trivia) && state.trivia.length === 3) {
      payload.trv = state.trivia.map((it) => ({ q: it.q, h: it.h }));
    }
    if (state.groupData && Array.isArray(state.groupData.contributions) && state.groupData.contributions.length > 0) {
      payload.grp = state.groupData;
    }
    if (state.floriographyMeaning && state.floriographyMeaning.poetic_title) {
      payload.fm = {
        pt: String(state.floriographyMeaning.poetic_title).slice(0, 72),
        dm: String(state.floriographyMeaning.deep_meaning || "").slice(0, 280),
        bn: String(state.floriographyMeaning.botanical_note || "").slice(0, 160),
      };
    }
    if (state.unlockAt && Number.isFinite(state.unlockAt)) payload.ul = state.unlockAt;
    if (state.signature) payload.sg = state.signature;
    if (state.stemCount > 1) payload.sc = state.stemCount;
    if (state.secondaryFlower && state.secondaryFlower !== "none") payload.sf = state.secondaryFlower;
    if (state.filler && state.filler !== "none") payload.fl = state.filler;
    if (state.wrapPaper && state.wrapPaper !== "velvet_maroon") payload.wp = state.wrapPaper;
    if (state.ribbonColor && state.ribbonColor !== "gold") payload.rc = state.ribbonColor;
    if (state.ribbonStyle && state.ribbonStyle !== "classic_bow") payload.rs = state.ribbonStyle;
    if (state.dnaOpen !== 1.0 || state.dnaDroop !== 0.5 || state.dnaDensity !== 1.0 || state.dnaScale !== 1.0) {
      payload.dn = `${Math.round(state.dnaOpen * 100)},${Math.round(state.dnaDroop * 100)},${Math.round(state.dnaDensity * 100)},${Math.round(state.dnaScale * 100)}`;
    }
    if (state.dualTone) payload.dt2 = `${state.coreColor.replace("#", "")},${state.tipColor.replace("#", "")}`;
    if (state.world && state.world !== "sky") payload.wd = state.world;
    if (state.lang && state.lang !== "id") payload.lg = state.lang;
    if (state.cardFont && state.cardFont !== "serif") payload.cf = state.cardFont;
    if (state.cardPaper && state.cardPaper !== "ivory") payload.cp = state.cardPaper;
    if (state.compSize && state.compSize !== "signature") payload.cs = state.compSize;
    if (Math.abs((state.bloomGain ?? 1) - 1) > 0.02) payload.bg = Math.round(state.bloomGain * 100);
    if (Math.abs((state.orbitSpeed ?? 1) - 1) > 0.02) payload.os = Math.round(state.orbitSpeed * 100);
    payload.dt = /^\d{4}-\d{2}-\d{2}$/.test(state.craftedAt || "") ? state.craftedAt : todayIsoDate();
    return payload;
  }

  function getSharePayloadSignature(payload) {
    const copy = Object.assign({}, payload);
    delete copy.x;
    if (state.unlockAt && state.capsuleEmail) {
      copy._cEmail = String(state.capsuleEmail).trim().toLowerCase();
    }
    return JSON.stringify(copy);
  }

  function buildShareUrl() {
    return `${getShareBaseUrl()}#g=${encodeGiftPayload(buildSharePayloadObject())}`;
  }

  async function ensureShortShareUrl() {
    try { await pinHashPending; await triviaHashPending; } catch (_) {}
    const payload = buildSharePayloadObject();
    if (typeof maybePublishOptInWish === "function") maybePublishOptInWish();
    const sig = getSharePayloadSignature(payload);
    if (cachedShortUrl && cachedShortSig === sig) return cachedShortUrl;
    if (shortUrlInFlight && shortUrlInFlight.sig === sig) return shortUrlInFlight.promise;

    if (shortLinkBadge) shortLinkBadge.textContent = "⏳ Membuat tautan pendek...";
    if (shareUrlInput && !shareUrlInput.value) shareUrlInput.value = "Membuat tautan pendek...";

    const promise = (async () => {
      const ctrl = typeof AbortController === "function" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
      try {
        const cleanCapsuleEmail = state.unlockAt && state.capsuleEmail ? String(state.capsuleEmail).trim() : "";
        const res = await fetch("/api/bouquet", {
          method: "POST",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({
            payload,
            capsule_open_at: state.unlockAt ? new Date(state.unlockAt).toISOString() : null,
            capsule_notify_email: cleanCapsuleEmail || null,
          }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && typeof data.id === "string" && /^[A-Za-z0-9_-]{5,16}$/.test(data.id)) {
            const candidate = (typeof data.shortUrl === "string" && /^https:\/\//i.test(data.shortUrl))
              ? data.shortUrl
              : ((typeof data.url === "string" && /^https:\/\//i.test(data.url)) ? data.url : `${getShareBaseUrl()}?g=${data.id}`);
            cachedShortUrl = candidate;
            cachedShortSig = sig;
            if (shareUrlInput) shareUrlInput.value = cachedShortUrl;
            if (shortLinkBadge) {
              shortLinkBadge.textContent = state.unlockAt ? "✦ Kapsul Waktu · Tersimpan" : "Link Pendek · 7 Hari";
            }
            if (typeof saveSentBouquet === "function") {
              const fmSent = getFlowerMeta(state.flower);
              const aiFm = state.floriographyMeaning;
              saveSentBouquet({
                id: data.id,
                title: (aiFm && aiFm.poetic_title) || fmSent.short || fmSent.name,
                poeticTitle: (aiFm && aiFm.poetic_title) || "",
                meaning: (aiFm && aiFm.botanical_note) || fmSent.meaning || "",
                recipient: state.recipient.trim() || "Seseorang",
                date: todayIsoDate(),
                url: cachedShortUrl,
              });
            }
            if (state.selfLoveMode && typeof saveSelfLoveToConservatory === "function") {
              saveSelfLoveToConservatory(data.id, cachedShortUrl);
            }
            renderGiftQRCode();
            return cachedShortUrl;
          }
          console.error("[Florist Odyssia] POST /api/bouquet response tidak valid:", data);
        } else {
          const errText = await res.text().catch(() => "");
          console.error("[Florist Odyssia] POST /api/bouquet gagal:", res.status, errText.slice(0, 240));
        }
      } catch (err) {
        console.error("[Florist Odyssia] POST /api/bouquet network/timeout error:", err && err.message ? err.message : err);
      } finally {
        if (timer) clearTimeout(timer);
        if (shortUrlInFlight && shortUrlInFlight.sig === sig) shortUrlInFlight = null;
      }
      if (shortLinkBadge) shortLinkBadge.textContent = "✦ Mode Offline · 7 Hari";
      return buildShareUrl();
    })();
    shortUrlInFlight = { sig, promise };
    return promise;
  }

  function buildPackageWhatsAppUrl(pkgId) {
    const pkg = PERMANENT_PACKAGES[pkgId] || PERMANENT_PACKAGES.perm_basic;
    const fm = getFlowerMeta(state.flower), ar = getArrangementMeta(state.arrangement);
    const ad = getAddonMeta(state.addon), tm = getThemeMeta(state.theme), cm = getColorMeta(state.color);
    const lines = [
      `Halo Florist Odyssia! Saya ingin pesan *${pkg.name}*:`,
      `• Bunga: ${fm.name}`,
      `• Wadah: ${ar.name}${state.arrangement === "gift_box" ? ` (+ ${ad.name})` : ""}`,
      ...(state.stemCount > 1 ? [`• Buket Campuran: ${state.stemCount} kuntum${state.secondaryFlower !== "none" ? ` + ${getFlowerMeta(state.secondaryFlower).short}` : ""}${state.filler !== "none" ? ` + ${getFillerMeta(state.filler).name}` : ""}`] : []),
      ...(state.arrangement === "bouquet" ? [`• Kemasan & Pita: ${getWrapMeta(state.wrapPaper).name} · ${getRibbonColorMeta(state.ribbonColor).name} (${getRibbonStyleMeta(state.ribbonStyle).name})`] : []),
      ...(state.dualTone ? [`• Dual-Tone Ombre: ${state.coreColor} → ${state.tipColor}`] : []),
      `• Tema: ${tm.name}`,
      `• Warna: ${cm.name}`,
      `• Penerima: ${state.recipient.trim() || "(belum diisi)"}`,
      `• Teks Kelopak: ${(state.word || "CRIMSON").trim().toUpperCase()}`,
      `• Lagu: ${audio.getTrackLabel()}`,
    ];
    if (state.pinHash || state.pinAnswer.trim()) lines.push("• Kunci PIN: Aktif");
    if (sanitizePhotoSource(state.photoUrl)) lines.push("• Foto Polaroid: Ada");
    if (sanitizeVoiceSource(state.voiceUrl)) lines.push("• Voice Note: Ada");
    if (state.signature) lines.push("• Tanda Tangan Digital: Ada");
    lines.push("Mohon dibantu prosesnya ya!");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function drawQrFallback(msg) {
    const qctx = qrCanvas.getContext("2d");
    qctx.fillStyle = "#2b0711";
    qctx.fillRect(0, 0, qrCanvas.width, qrCanvas.height);
    qctx.strokeStyle = "rgba(255,77,109,0.45)";
    qctx.lineWidth = 2;
    qctx.strokeRect(4, 4, qrCanvas.width - 8, qrCanvas.height - 8);
    qctx.fillStyle = "#f8ecee";
    qctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    qctx.textAlign = "center";
    wrapCanvasText(qctx, msg, qrCanvas.width * 0.5, 68, qrCanvas.width - 28, 18, 4);
  }

  function buildQrPayloadUrl() {
    if (cachedShortUrl) {
      const curSig = getSharePayloadSignature(buildSharePayloadObject());
      if (cachedShortSig === curSig) return { url: cachedShortUrl, strippedMedia: false };
    }
    const fullUrl = buildShareUrl();
    const byteLen = new TextEncoder().encode(fullUrl).length;
    if (byteLen <= 2940) return { url: fullUrl, strippedMedia: false };

    const shareAudioId = state.musicType === "youtube" || state.musicType === "url"
      ? state.musicType
      : (state.musicType === "preset" ? state.audio : DEFAULT_STATE.audio);
    const shareMusicType = state.musicType === "youtube" || state.musicType === "url" || state.musicType === "preset"
      ? state.musicType
      : "default";
    const shareMusicSource = shareMusicType === "default"
      ? "default"
      : (shareMusicType === "preset" ? shareAudioId : state.musicSource);
    const shareMusicStart = clamp(Math.floor(Number(state.musicStart) || 0), 0, 3600);
    const compact = {
      f: state.flower, ar: state.arrangement, ad: state.addon, t: state.theme,
      c: state.color, e: state.effect, cam: state.camMode,
      r: state.recipient.trim(), fr: state.sender.trim(), m: state.message.trim(),
      w: (state.word || "CRIMSON").trim().toUpperCase(),
      a: shareAudioId,
      musicType: shareMusicType,
      musicSource: shareMusicSource,
      musicStart: shareMusicStart,
      x: Date.now() + FREE_LINK_MS,
      dt: /^\d{4}-\d{2}-\d{2}$/.test(state.craftedAt || "") ? state.craftedAt : todayIsoDate(),
    };
    if (state.pinHash && state.lockMode !== "trivia") {
      compact.phash = state.pinHash;
      if (state.pinQuestion.trim()) compact.pq = state.pinQuestion.trim();
    }
    if (state.lockMode === "trivia" && Array.isArray(state.trivia) && state.trivia.length === 3) {
      compact.trv = state.trivia.map((it) => ({ q: it.q, h: it.h }));
    }
    if (state.unlockAt && Number.isFinite(state.unlockAt)) compact.ul = state.unlockAt;
    if (state.signature) compact.sg = state.signature;
    if (state.stemCount > 1) compact.sc = state.stemCount;
    if (state.secondaryFlower && state.secondaryFlower !== "none") compact.sf = state.secondaryFlower;
    if (state.filler && state.filler !== "none") compact.fl = state.filler;
    if (state.wrapPaper && state.wrapPaper !== "velvet_maroon") compact.wp = state.wrapPaper;
    if (state.ribbonColor && state.ribbonColor !== "gold") compact.rc = state.ribbonColor;
    if (state.ribbonStyle && state.ribbonStyle !== "classic_bow") compact.rs = state.ribbonStyle;
    if (state.dnaOpen !== 1.0 || state.dnaDroop !== 0.5 || state.dnaDensity !== 1.0 || state.dnaScale !== 1.0) {
      compact.dn = `${Math.round(state.dnaOpen * 100)},${Math.round(state.dnaDroop * 100)},${Math.round(state.dnaDensity * 100)},${Math.round(state.dnaScale * 100)}`;
    }
    if (state.dualTone) compact.dt2 = `${state.coreColor.replace("#", "")},${state.tipColor.replace("#", "")}`;
    return { url: `${getShareBaseUrl()}#g=${encodeGiftPayload(compact)}`, strippedMedia: true };
  }

  function renderGiftQRCode() {
    if (!window.MiniQR || !qrCanvas) return null;
    const { url, strippedMedia } = buildQrPayloadUrl();
    try {
      const qr = window.MiniQR.renderToCanvas(qrCanvas, url, {
        size: 256, quiet: 4, fg: "#3B0612", bg: "#F8ECEE", accent: "#6A0E24",
      });
      if (qrNote) {
        if (strippedMedia) {
          qrNote.textContent = "QR memuat bunga, pesan & tanda tangan (foto/VN via Salin Tautan).";
          qrNote.classList.remove("hidden");
        } else {
          qrNote.classList.add("hidden");
        }
      }
      return { qr, url, strippedMedia };
    } catch (_) {
      drawQrFallback("Gagal membuat QR — coba perpendek pesan");
      return null;
    }
  }

  function updateShareOutputs() {
    const payloadObj = buildSharePayloadObject();
    const sig = getSharePayloadSignature(payloadObj);
    if (cachedShortSig !== sig) {
      cachedShortUrl = "";
      if (shortLinkBadge) shortLinkBadge.textContent = "✦ Link Pendek · 7 Hari";
    }
    if (shareUrlInput) {
      shareUrlInput.value = (cachedShortUrl && cachedShortSig === sig) ? cachedShortUrl : "";
    }

    const uCustomBunga = buildPackageWhatsAppUrl("custom_bunga");
    const uBasic = buildPackageWhatsAppUrl("perm_basic");
    const uMelodi = buildPackageWhatsAppUrl("perm_melodi");
    const uVip = buildPackageWhatsAppUrl("vip_custom");
    [pkgCustomBungaWA, expPkgCustomBungaWA].forEach((el) => { if (el) el.href = uCustomBunga; });
    [pkgBasicWA, expPkgBasicWA].forEach((el) => { if (el) el.href = uBasic; });
    [pkgMelodiWA, expPkgMelodiWA].forEach((el) => { if (el) el.href = uMelodi; });
    [pkgVipWA, expPkgVipWA].forEach((el) => { if (el) el.href = uVip; });
    if (btnConsultFloristWA) {
      const fm = getFlowerMeta(state.flower);
      const consultText = [
        "Halo Florist Odyssia! Saya ingin konsultasi memilih rangkaian bunga 3D:",
        `• Bunga yang sedang dilihat: ${fm.name}`,
        `• Wadah: ${getArrangementMeta(state.arrangement).name}`,
        `• Penerima: ${state.recipient.trim() || "(belum diisi)"}`,
        "Boleh rekomendasikan kombinasi terbaik / custom (Rp2.000 – Rp50.000)?",
      ].join("\n");
      btnConsultFloristWA.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(consultText)}`;
    }

    renderGiftQRCode();
    if (btnShareCapsuleIcs) {
      const hasFutureCapsule = Boolean(state.unlockAt && state.unlockAt > Date.now());
      btnShareCapsuleIcs.classList.toggle("hidden", !hasFutureCapsule);
    }
    if (adminAuthed) updateAdminPanel();
    if (typeof scheduleDraftSave === "function") scheduleDraftSave();
  }

  // -------------------------------------------------------------------------
  // Secret Admin Preset Generator (?admin=odyssia)
  // -------------------------------------------------------------------------
  function slugifyAdmin(s) {
    const cleaned = String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 42);
    return cleaned || "pesanan-baru";
  }

  function buildAdminPresetObj() {
    const obj = {
      flower: state.flower,
      arrangement: state.arrangement,
      addon: state.addon,
      theme: state.theme,
      color: state.color,
      effect: state.effect,
      camMode: state.camMode,
      recipient: state.recipient.trim(),
      sender: state.sender.trim(),
      message: state.message.trim(),
      word: (state.word || "CRIMSON").trim().toUpperCase(),
      audio: state.musicType === "youtube" || state.musicType === "url"
        ? state.musicType
        : (state.musicType === "preset" ? state.audio : DEFAULT_STATE.audio),
      musicType: state.musicType === "youtube" || state.musicType === "url" || state.musicType === "preset" ? state.musicType : "default",
      musicSource: state.musicType === "youtube" || state.musicType === "url" ? state.musicSource : (state.musicType === "preset" ? state.audio : "default"),
      musicStart: state.musicType === "youtube" || state.musicType === "url" ? clamp(Math.floor(Number(state.musicStart) || 0), 0, 3600) : 0,
    };
    const safePh = sanitizePhotoSource(state.photoUrl);
    const safeVn = sanitizeVoiceSource(state.voiceUrl);
    if (safePh) obj.photoUrl = safePh;
    if (safeVn) obj.voiceUrl = safeVn;
    if (state.pinHash && state.lockMode !== "trivia") {
      obj.pinQuestion = state.pinQuestion.trim();
      obj.pinHash = state.pinHash;
    }
    if (state.lockMode === "trivia" && Array.isArray(state.trivia) && state.trivia.length === 3) {
      obj.trv = state.trivia.map((it) => ({ q: it.q, h: it.h }));
    }
    if (state.unlockAt && Number.isFinite(state.unlockAt)) obj.unlockAt = state.unlockAt;
    if (state.signature) obj.signature = state.signature;
    if (state.stemCount > 1) obj.stemCount = state.stemCount;
    if (state.secondaryFlower && state.secondaryFlower !== "none") obj.secondaryFlower = state.secondaryFlower;
    if (state.filler && state.filler !== "none") obj.filler = state.filler;
    if (state.wrapPaper !== "velvet_maroon") obj.wrapPaper = state.wrapPaper;
    if (state.ribbonColor !== "gold") obj.ribbonColor = state.ribbonColor;
    if (state.ribbonStyle !== "classic_bow") obj.ribbonStyle = state.ribbonStyle;
    if (state.dnaOpen !== 1.0 || state.dnaDroop !== 0.5 || state.dnaDensity !== 1.0 || state.dnaScale !== 1.0) {
      obj.dnaOpen = state.dnaOpen; obj.dnaDroop = state.dnaDroop; obj.dnaDensity = state.dnaDensity; obj.dnaScale = state.dnaScale;
    }
    if (state.dualTone) { obj.dualTone = true; obj.coreColor = state.coreColor; obj.tipColor = state.tipColor; }
    if (state.floriographyMeaning && state.floriographyMeaning.poetic_title) {
      obj.floriographyMeaning = state.floriographyMeaning;
    }
    obj.craftedAt = /^\d{4}-\d{2}-\d{2}$/.test(state.craftedAt || "") ? state.craftedAt : todayIsoDate();
    obj.permanent = true;
    return obj;
  }

  function updateAdminPanel() {
    if (!adminAuthed || !adminDom) return;
    const slug = slugifyAdmin(adminDom.slugInput.value || state.recipient || "pesanan-baru");
    const url = `${CANONICAL_ORIGIN}/?to=${slug}`;
    adminDom.urlPreview.textContent = url;
    const snippet = `"${slug}": ${JSON.stringify(buildAdminPresetObj(), null, 2).replace(/\n/g, "\n  ")}`;
    adminDom.jsonOutput.value = snippet;
  }

  function unmountAdminPanel() {
    if (adminDom && adminDom.root && adminDom.root.parentNode) adminDom.root.parentNode.removeChild(adminDom.root);
    adminDom = null;
    adminAuthed = false;
    document.body.classList.remove("admin-mode");
  }

  function mountAdminPanel() {
    if (adminDom) return;
    adminAuthed = true;
    document.body.classList.add("admin-mode");
    const aside = document.createElement("aside");
    aside.id = "adminPanel";
    aside.className = "admin-panel";
    aside.setAttribute("aria-label", "Admin Quick-Publish Panel");

    const head = document.createElement("div");
    head.className = "admin-head";
    const headText = document.createElement("div");
    const eyebrow = document.createElement("div");
    eyebrow.className = "admin-eyebrow";
    eyebrow.textContent = "Admin Verified · ?admin=odyssia";
    const title = document.createElement("div");
    title.className = "admin-title";
    title.textContent = "Quick-Publish (presets.json)";
    headText.appendChild(eyebrow);
    headText.appendChild(title);

    const headBtns = document.createElement("div");
    headBtns.className = "admin-head-btns";
    const btnToggle = document.createElement("button");
    btnToggle.type = "button";
    btnToggle.className = "msg-toggle-btn";
    btnToggle.textContent = "Lipat";
    btnToggle.addEventListener("click", () => aside.classList.toggle("collapsed"));
    const btnLogout = document.createElement("button");
    btnLogout.type = "button";
    btnLogout.className = "msg-toggle-btn admin-logout-btn";
    btnLogout.textContent = "Keluar";
    btnLogout.addEventListener("click", () => {
      try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (_) {}
      unmountAdminPanel();
      showToast("Sesi admin ditutup");
    });
    headBtns.appendChild(btnToggle);
    headBtns.appendChild(btnLogout);
    head.appendChild(headText);
    head.appendChild(headBtns);

    const body = document.createElement("div");
    body.className = "admin-body";
    const field = document.createElement("div");
    field.className = "field compact-field";
    const label = document.createElement("label");
    label.setAttribute("for", "adminSlugInputDyn");
    label.textContent = "Nama Slug URL (?to=slug)";
    const slugInput = document.createElement("input");
    slugInput.id = "adminSlugInputDyn";
    slugInput.type = "text";
    slugInput.maxLength = 42;
    slugInput.placeholder = "Misal: mawar-abadi";
    const urlPreview = document.createElement("div");
    urlPreview.className = "admin-url-preview";
    urlPreview.textContent = `${CANONICAL_ORIGIN}/?to=pesanan-baru`;
    field.appendChild(label);
    field.appendChild(slugInput);
    field.appendChild(urlPreview);

    const jsonOutput = document.createElement("textarea");
    jsonOutput.className = "admin-json-box";
    jsonOutput.rows = 6;
    jsonOutput.readOnly = true;
    jsonOutput.setAttribute("aria-label", "Kode JSON permanen");

    const actions = document.createElement("div");
    actions.className = "admin-actions";
    const btnCopyJson = document.createElement("button");
    btnCopyJson.type = "button";
    btnCopyJson.className = "btn-primary";
    btnCopyJson.textContent = "Salin Kode JSON Permanen";
    btnCopyJson.addEventListener("click", async () => {
      updateAdminPanel();
      try { await navigator.clipboard.writeText(jsonOutput.value); showToast("Kode JSON permanen disalin!"); }
      catch (_) { jsonOutput.select(); document.execCommand("copy"); showToast("Kode JSON disalin!"); }
    });
    const btnCopyUrl = document.createElement("button");
    btnCopyUrl.type = "button";
    btnCopyUrl.className = "btn-outline";
    btnCopyUrl.textContent = "Salin URL ?to=";
    btnCopyUrl.addEventListener("click", async () => {
      updateAdminPanel();
      try { await navigator.clipboard.writeText(urlPreview.textContent); showToast("URL ?to= permanent disalin!"); }
      catch (_) { showToast(urlPreview.textContent); }
    });
    const btnPublishPerm = document.createElement("button");
    btnPublishPerm.type = "button";
    btnPublishPerm.className = "btn-primary";
    btnPublishPerm.textContent = "⚡ Publish Permanen (Supabase)";
    btnPublishPerm.addEventListener("click", async () => {
      let adminToken = "";
      try { adminToken = sessionStorage.getItem(ADMIN_SESSION_KEY) || ""; } catch (_) {}
      const rawSlug = slugifyAdmin(slugInput.value || "").slice(0, 16);
      const customSlug = /^[A-Za-z0-9_-]{5,16}$/.test(rawSlug) ? rawSlug : "";
      const origTxt = btnPublishPerm.textContent;
      btnPublishPerm.disabled = true;
      btnPublishPerm.textContent = "⏳ Menyimpan ke Supabase...";
      try {
        try { await pinHashPending; } catch (_) {}
        const res = await fetch("/api/bouquet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payload: buildSharePayloadObject(),
            customSlug: customSlug || undefined,
            isPermanent: true,
            adminToken,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.shortUrl) {
          urlPreview.textContent = data.shortUrl;
          try { await navigator.clipboard.writeText(data.shortUrl); } catch (_) {}
          showToast(`✦ Link permanen aktif & disalin: ${data.shortUrl}`);
        } else {
          console.error("[Florist Odyssia] Admin permanent publish gagal:", res.status, data);
          showToast(data && data.error ? `Gagal: ${data.error}` : `Gagal publish (${res.status})`);
        }
      } catch (err) {
        console.error("[Florist Odyssia] Admin permanent publish error:", err);
        showToast("Gagal menghubungi API Supabase");
      } finally {
        btnPublishPerm.disabled = false;
        btnPublishPerm.textContent = origTxt;
      }
    });
    actions.appendChild(btnPublishPerm);
    actions.appendChild(btnCopyJson);
    actions.appendChild(btnCopyUrl);

    body.appendChild(field);
    body.appendChild(jsonOutput);
    body.appendChild(actions);
    aside.appendChild(head);
    aside.appendChild(body);
    document.body.appendChild(aside);

    adminDom = { root: aside, slugInput, urlPreview, jsonOutput };
    slugInput.addEventListener("input", updateAdminPanel);
    setTimeout(updateAdminPanel, 50);
  }

  function closeAdminAuthModal() {
    if (adminAuthModalEl && adminAuthModalEl.parentNode) adminAuthModalEl.parentNode.removeChild(adminAuthModalEl);
    adminAuthModalEl = null;
  }

  function showAdminAuthModal() {
    if (adminAuthModalEl || adminAuthed) return;
    const overlay = document.createElement("div");
    overlay.id = "adminAuthModal";
    overlay.className = "curtain";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "adminAuthTitle");

    const card = document.createElement("div");
    card.className = "curtain-card modal-compact admin-auth-card";
    const eyebrow = document.createElement("div");
    eyebrow.className = "curtain-eyebrow";
    eyebrow.textContent = "Proteksi Atelier · SHA-256";
    const title = document.createElement("h2");
    title.id = "adminAuthTitle";
    title.className = "curtain-title modal-title";
    title.textContent = "Verifikasi Admin";
    const sub = document.createElement("p");
    sub.className = "curtain-sub modal-sub";
    sub.textContent = "Masukkan kata sandi admin untuk membuka panel Quick-Publish.";

    const field = document.createElement("div");
    field.className = "field";
    const input = document.createElement("input");
    input.type = "password";
    input.autocomplete = "current-password";
    input.placeholder = "Kata sandi admin...";
    const errEl = document.createElement("div");
    errEl.className = "admin-auth-error hidden";
    errEl.textContent = "Kata sandi salah. Akses ditolak.";
    field.appendChild(input);
    field.appendChild(errEl);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const btnCancel = document.createElement("button");
    btnCancel.type = "button";
    btnCancel.className = "btn-outline";
    btnCancel.textContent = "Batal";
    btnCancel.addEventListener("click", closeAdminAuthModal);
    const btnSubmit = document.createElement("button");
    btnSubmit.type = "button";
    btnSubmit.className = "btn-primary";
    btnSubmit.textContent = "Masuk Admin";
    const verifyPass = async () => {
      const digest = await sha256Hex("fo-admin:" + input.value.trim());
      if (safeEqual(digest, ADMIN_PASS_HASH)) {
        try { sessionStorage.setItem(ADMIN_SESSION_KEY, ADMIN_PASS_HASH); } catch (_) {}
        closeAdminAuthModal();
        mountAdminPanel();
        showToast("✦ Mode Admin terverifikasi");
      } else {
        errEl.classList.remove("hidden");
        input.value = "";
        input.focus();
      }
    };
    btnSubmit.addEventListener("click", verifyPass);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); verifyPass(); }
    });
    actions.appendChild(btnCancel);
    actions.appendChild(btnSubmit);

    card.appendChild(eyebrow);
    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(field);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    adminAuthModalEl = overlay;
    setTimeout(() => input.focus(), 60);
  }

  if (isAdminParam) {
    let savedAdmin = "";
    try { savedAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) || ""; } catch (_) {}
    if (safeEqual(savedAdmin, ADMIN_PASS_HASH)) mountAdminPanel();
    else showAdminAuthModal();
  }

  let currentTab = "flower";
  function syncDockActive() {
    if (!mobileDock) return;
    const open = sheetState !== "minimized";
    mobileDock.querySelectorAll(".dock-btn").forEach((btn) => {
      btn.classList.toggle("active", open && btn.dataset.dock === currentTab);
    });
  }

  function switchTab(target) {
    currentTab = target;
    document.querySelectorAll(".seg-tab").forEach((el) => {
      const on = el.dataset.tab === target;
      el.classList.toggle("active", on); el.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === target));
    if (target === "share") updateShareOutputs();
    syncDockActive();
    setTimeout(refreshAllScrollArrows, 40);
  }

  // Tab, Drawer & Input Wiring
  document.querySelectorAll(".seg-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });
  // 3-State Mobile Bottom Sheet Controller (minimized / half / expanded)
  let sheetState = isMobile() ? "minimized" : "half";
  function setSheetState(next) {
    sheetState = next;
    studioDrawer.classList.remove("sheet-minimized", "sheet-half", "sheet-expanded", "sheet-collapsed");
    studioDrawer.classList.add(`sheet-${next}`);
    document.body.classList.toggle("mobile-sheet-open", isMobile() && (next === "half" || next === "expanded"));
    if (btnSheetCycle) {
      btnSheetCycle.textContent = next === "minimized" ? "Buka \u25b4" : next === "half" ? "Penuh \u25b4" : "Setengah \u25be";
    }
    syncDockActive();
    setTimeout(refreshAllScrollArrows, 80);
  }
  function cycleSheetState() {
    if (sheetState === "minimized") setSheetState("half");
    else if (sheetState === "half") setSheetState("expanded");
    else setSheetState("half");
  }
  setSheetState(sheetState);
  window.addEventListener("resize", () => {
    document.body.classList.toggle("mobile-sheet-open", isMobile() && (sheetState === "half" || sheetState === "expanded"));
    syncDockActive();
  });

  // Mobile Floating Glass Bottom Dock Navbar Wiring
  const ONBOARD_KEY = "fo_mobile_onboard_v1";
  let onboardActive = false;
  function dismissMobileOnboard() {
    if (!onboardActive) return;
    onboardActive = false;
    document.body.classList.remove("mobile-onboard");
    if (mobileOnboardTip) mobileOnboardTip.classList.add("hidden");
    try { localStorage.setItem(ONBOARD_KEY, "1"); } catch (_) {}
  }
  function maybeShowMobileOnboard() {
    if (!isMobile() || !mobileOnboardTip || state.giftMode) return;
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("to") || (window.location.hash || "").startsWith("#g=")) return;
    try { if (localStorage.getItem(ONBOARD_KEY) === "1") return; } catch (_) {}
    onboardActive = true;
    document.body.classList.add("mobile-onboard");
    mobileOnboardTip.classList.remove("hidden");
    const onFirstTouch = () => {
      dismissMobileOnboard();
      window.removeEventListener("pointerdown", onFirstTouch);
      window.removeEventListener("touchstart", onFirstTouch);
    };
    window.addEventListener("pointerdown", onFirstTouch, { passive: true });
    window.addEventListener("touchstart", onFirstTouch, { passive: true });
  }
  maybeShowMobileOnboard();

  if (mobileDock) {
    mobileDock.querySelectorAll(".dock-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        dismissMobileOnboard();
        const dock = btn.dataset.dock;
        if (dock === "record") {
          openExportModal("video");
          return;
        }
        if (sheetState !== "minimized" && currentTab === dock) {
          setSheetState("minimized");
        } else {
          switchTab(dock);
          setSheetState("half");
        }
      });
    });
  }

  // Guided Next-Step Buttons (Bunga -> Tema -> Pesan -> Kirim)
  document.querySelectorAll(".mobile-next-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.nextTab;
      if (!next) return;
      switchTab(next);
      if (sheetState === "minimized") setSheetState("half");
      if (drawerBodyEl) drawerBodyEl.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Mobile "Lihat Semua" Full Catalog Modal (Flowers / Themes)
  function closeCatalogModal() {
    if (catalogModal) setModalOpen(catalogModal, false);
  }
  function openCatalogModal(kind) {
    if (!catalogModal || !catalogModalGrid || !catalogModalTitle) return;
    catalogModalGrid.innerHTML = "";
    const allMoments = getAllMomentCollections();
    if (kind === "holiday" && Array.isArray(allMoments)) {
      catalogModalTitle.textContent = `Koleksi Momen & Hari Besar (${allMoments.length})`;
      allMoments.forEach((hc) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "holiday-modal-card";
        b.innerHTML = `<strong>${escapeHTML(hc.emoji)} ${escapeHTML(hc.name)}</strong><span>${escapeHTML(hc.desc)}</span>`;
        b.addEventListener("click", () => {
          applyHolidayCollection(hc);
          closeCatalogModal();
        });
        catalogModalGrid.appendChild(b);
      });
    } else if (kind === "flower") {
      catalogModalTitle.textContent = `Semua Bunga 3D (${FLOWER_META.length})`;
      FLOWER_META.forEach((f) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "flower-card" + (f.id === state.flower ? " active" : "");
        b.innerHTML = `<svg viewBox="0 0 24 24">${f.svg}</svg><div><div class="f-name">${escapeHTML(f.short)}</div><div class="f-desc">${escapeHTML(f.desc)}</div></div>`;
        b.addEventListener("click", () => {
          state.flower = f.id;
          if (!inputWord || !inputWord.dataset.dirty) { state.word = f.defaultWord; if (inputWord) inputWord.value = f.defaultWord; }
          rebuildGeometry(); rebuildThemeAssets(); resetEffects();
          simTime = Math.max(simTime, 2.2);
          syncActiveUI(); updateShareOutputs();
          closeCatalogModal();
          const activeEl = document.querySelector(`#flowerGrid [data-flower="${f.id}"]`);
          if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
        catalogModalGrid.appendChild(b);
      });
    } else {
      catalogModalTitle.textContent = `Semua Tema Atmosfer (${THEME_META.length})`;
      THEME_META.forEach((th) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "theme-card" + (th.id === state.theme ? " active" : "");
        b.innerHTML = `<span class="theme-swatch" style="background:${escapeHTML(th.swatch)}"></span><span class="theme-name">${escapeHTML(th.name)}</span>`;
        b.addEventListener("click", () => {
          state.theme = th.id;
          rebuildThemeAssets(); syncActiveUI(); updateShareOutputs();
          closeCatalogModal();
          const activeEl = document.querySelector(`#themeList [data-theme="${th.id}"]`);
          if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
        catalogModalGrid.appendChild(b);
      });
    }
    setModalOpen(catalogModal, true);
  }
  if (btnAllFlowers) btnAllFlowers.addEventListener("click", () => openCatalogModal("flower"));
  if (btnAllHolidays) btnAllHolidays.addEventListener("click", () => openCatalogModal("holiday"));
  if (btnAllThemes) btnAllThemes.addEventListener("click", () => openCatalogModal("theme"));
  if (btnCatalogClose) btnCatalogClose.addEventListener("click", closeCatalogModal);
  if (catalogModal) {
    catalogModal.addEventListener("click", (e) => {
      if (e.target === catalogModal) closeCatalogModal();
    });
  }

  // One-Thumb Touch Swipe + Tap Toggle on Mobile Bottom Sheet Bar
  let handleTouchY = null;
  let handleSwiped = false;
  drawerHandle.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) { handleTouchY = e.touches[0].clientY; handleSwiped = false; }
  }, { passive: true });
  drawerHandle.addEventListener("touchend", (e) => {
    if (handleTouchY === null || e.changedTouches.length !== 1) return;
    const dy = e.changedTouches[0].clientY - handleTouchY;
    handleTouchY = null;
    if (dy > 24) {
      handleSwiped = true;
      setSheetState(sheetState === "expanded" ? "half" : "minimized");
    } else if (dy < -24) {
      handleSwiped = true;
      setSheetState(sheetState === "minimized" ? "half" : "expanded");
    }
  }, { passive: true });
  drawerHandle.addEventListener("click", (e) => {
    if (e.target && e.target.closest("button")) return;
    if (handleSwiped) { handleSwiped = false; return; }
    if (sheetState === "minimized") setSheetState("half");
    else cycleSheetState();
  });
  if (btnSheetOpen) btnSheetOpen.addEventListener("click", (e) => { e.stopPropagation(); setSheetState("half"); });
  if (btnSheetCollapse) btnSheetCollapse.addEventListener("click", (e) => { e.stopPropagation(); setSheetState("minimized"); });
  if (btnSheetCycle) btnSheetCycle.addEventListener("click", (e) => { e.stopPropagation(); cycleSheetState(); });

  // Refresh horizontal carousel arrows whenever an accordion opens
  document.querySelectorAll("details.studio-acc").forEach((det) => {
    det.addEventListener("toggle", () => {
      if (det.open) {
        setTimeout(refreshAllScrollArrows, 50);
        if (det === qrAccordion) renderGiftQRCode();
      }
    });
  });

  function setRoyalLetterOpen(open) {
    if (state.giftMode) {
      document.body.classList.toggle("royal-letter-open", open);
      document.body.classList.toggle("gift-card-collapsed", !open);
      setModalOpen(dedicationCard, open);
      if (open && parseSignature(state.signature)) animateDedicationSignature();
    } else if (dedicationCard) {
      const c = !open;
      dedicationCard.classList.toggle("collapsed", c);
      document.body.classList.toggle("gift-card-collapsed", c);
    }
    if (btnCollapseMsg) btnCollapseMsg.textContent = open ? "✕ Lipat Surat" : "Baca Pesan";
  }
  btnCollapseMsg.addEventListener("click", () => {
    if (state.giftMode) setRoyalLetterOpen(false);
    else {
      const c = dedicationCard.classList.toggle("collapsed");
      document.body.classList.toggle("gift-card-collapsed", c);
      btnCollapseMsg.textContent = c ? "Baca Pesan" : "✕ Lipat Surat";
    }
  });
  if (btnOpenRoyalLetter) btnOpenRoyalLetter.addEventListener("click", () => setRoyalLetterOpen(true));
  if (dedicationCard) dedicationCard.addEventListener("click", (e) => {
    if (state.giftMode && e.target === dedicationCard) setRoyalLetterOpen(false);
  });
  if (btnGiftLanternDock) btnGiftLanternDock.addEventListener("click", () => {
    if (typeof spawnLanternBurst === "function") spawnLanternBurst(viewW * 0.5, viewH * 0.65, 9);
    showToast("🏮 Lentera harapan dilepaskan ke langit malam");
  });
  if (btnCertToggle && certCard) {
    btnCertToggle.addEventListener("click", () => {
      updateCertificateCard();
      const hidden = certCard.classList.toggle("hidden");
      btnCertToggle.classList.toggle("active", !hidden);
    });
  }

  // -------------------------------------------------------------------------
  // Handwritten Digital Signature Pad (Mouse & Touch)
  // -------------------------------------------------------------------------
  let sigInk = "gold";
  let sigStrokes = [];
  let sigDrawing = false;
  let sigCurStroke = null;

  function redrawSigPad() {
    if (!sigCanvas) return;
    const sctx = sigCanvas.getContext("2d");
    sctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    const parsed = parseSignature(serializeSignature(sigStrokes, sigInk));
    if (parsed) {
      drawSignatureVector(sctx, parsed, 8, 6, sigCanvas.width - 16, sigCanvas.height - 12, 1.0);
    }
  }

  function loadSigPadFromState() {
    const parsed = parseSignature(state.signature);
    if (!parsed) {
      sigStrokes = [];
      redrawSigPad();
      return;
    }
    sigInk = parsed.ink;
    sigStrokes = parsed.strokes.map((st) => st.map((p) => [p[0], p[1]]));
    if (btnSigGold) btnSigGold.classList.toggle("active", sigInk === "gold");
    if (btnSigCrimson) btnSigCrimson.classList.toggle("active", sigInk === "crimson");
    redrawSigPad();
  }

  function commitSigPad() {
    state.signature = serializeSignature(sigStrokes, sigInk);
    redrawSigPad();
    updateDedicationCard();
    updateShareOutputs();
  }

  function getSigCoord(e) {
    const r = sigCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return [
      clamp(((clientX - r.left) / Math.max(1, r.width)) * 99, 0, 99),
      clamp(((clientY - r.top) / Math.max(1, r.height)) * 35, 0, 35),
    ];
  }

  if (sigCanvas) {
    const startDraw = (e) => {
      if (e.cancelable) e.preventDefault();
      sigDrawing = true;
      sigCurStroke = [getSigCoord(e)];
      sigStrokes.push(sigCurStroke);
    };
    const moveDraw = (e) => {
      if (!sigDrawing || !sigCurStroke) return;
      if (e.cancelable) e.preventDefault();
      const pt = getSigCoord(e);
      const prev = sigCurStroke[sigCurStroke.length - 1];
      if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= 1.2) {
        sigCurStroke.push(pt);
        redrawSigPad();
      }
    };
    const endDraw = () => {
      if (!sigDrawing) return;
      sigDrawing = false;
      sigCurStroke = null;
      commitSigPad();
    };
    sigCanvas.addEventListener("mousedown", startDraw);
    window.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", endDraw);
    sigCanvas.addEventListener("touchstart", startDraw, { passive: false });
    sigCanvas.addEventListener("touchmove", moveDraw, { passive: false });
    sigCanvas.addEventListener("touchend", endDraw);
    sigCanvas.addEventListener("touchcancel", endDraw);
  }
  if (btnSigGold) {
    btnSigGold.addEventListener("click", () => {
      sigInk = "gold";
      btnSigGold.classList.add("active");
      if (btnSigCrimson) btnSigCrimson.classList.remove("active");
      commitSigPad();
    });
  }
  if (btnSigCrimson) {
    btnSigCrimson.addEventListener("click", () => {
      sigInk = "crimson";
      btnSigCrimson.classList.add("active");
      if (btnSigGold) btnSigGold.classList.remove("active");
      commitSigPad();
    });
  }
  if (btnClearSig) {
    btnClearSig.addEventListener("click", () => {
      sigStrokes = [];
      state.signature = "";
      redrawSigPad();
      updateDedicationCard();
      updateShareOutputs();
      showToast("Tanda tangan dihapus");
    });
  }

  inputRecipient.addEventListener("input", () => { state.recipient = inputRecipient.value; updateDedicationCard(); updateShareOutputs(); });
  if (inputSender) inputSender.addEventListener("input", () => { state.sender = inputSender.value; updateDedicationCard(); updateShareOutputs(); });
  inputMessage.addEventListener("input", () => { state.message = inputMessage.value; updateDedicationCard(); updateShareOutputs(); });
  if (inputWord) {
    inputWord.addEventListener("input", () => {
      inputWord.dataset.dirty = "1";
      state.word = inputWord.value.trim().toUpperCase() || "CRIMSON";
      syncWordChips();
      updateShareOutputs();
    });
  }
  if (wordChipRow) {
    wordChipRow.addEventListener("click", (e) => {
      const btn = e.target.closest(".word-chip");
      if (!btn) return;
      const w = (btn.dataset.word || "CRIMSON").toUpperCase();
      state.word = w;
      if (inputWord) { inputWord.value = w; inputWord.dataset.dirty = "1"; }
      syncWordChips();
      updateShareOutputs();
    });
  }
  // -------------------------------------------------------------------------
  // Direct Gallery Photo Compression (Polaroid Data-URL ~4-8 KB)
  // & In-Browser Voice Note Recorder (MediaRecorder API, max 6s, 12 kbps)
  // -------------------------------------------------------------------------
  let voiceRecorder = null;
  let voiceStream = null;
  let voiceChunks = [];
  let voiceRecInterval = null;
  let voiceRecTimeout = null;
  let voiceDurationSec = 0;

  function syncMediaPreviews() {
    const safePh = sanitizePhotoSource(state.photoUrl);
    if (photoPreviewWrap && photoPreviewThumb && photoPreviewInfo) {
      if (safePh) {
        if (photoPreviewThumb.getAttribute("src") !== safePh) photoPreviewThumb.src = safePh;
        photoPreviewInfo.textContent = safePh.startsWith("data:")
          ? `Siap dikirim · ${formatDataUrlKb(safePh)}`
          : "Foto URL aktif";
        photoPreviewWrap.classList.remove("hidden");
      } else {
        photoPreviewWrap.classList.add("hidden");
        photoPreviewThumb.src = EMPTY_IMG_DATA_URI;
      }
    }

    const safeVn = sanitizeVoiceSource(state.voiceUrl);
    if (voicePreviewWrap && voicePreviewInfo) {
      if (safeVn) {
        const durTag = voiceDurationSec > 0 ? ` (${voiceDurationSec}d)` : "";
        voicePreviewInfo.textContent = safeVn.startsWith("data:")
          ? `Voice Note${durTag} · ${formatDataUrlKb(safeVn)}`
          : "Audio URL aktif";
        voicePreviewWrap.classList.remove("hidden");
      } else {
        voicePreviewWrap.classList.add("hidden");
      }
    }
    if (btnReplayVoiceGift) {
      btnReplayVoiceGift.classList.toggle("hidden", !safeVn);
    }
  }

  async function loadImageSource(file) {
    if (typeof createImageBitmap === "function") {
      try {
        const bmp = await createImageBitmap(file);
        return { img: bmp, w: bmp.width, h: bmp.height, close: () => { if (bmp.close) bmp.close(); } };
      } catch (_) {}
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    return { img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, close: () => {} };
  }

  async function compressPhotoToDataUrl(file) {
    const src = await loadImageSource(file);
    try {
      const side = Math.min(src.w, src.h);
      const sx = Math.floor((src.w - side) * 0.5);
      const sy = Math.floor((src.h - side) * 0.5);
      const off = document.createElement("canvas");
      const octx = off.getContext("2d");

      const probeSize = Math.min(220, side);
      off.width = probeSize; off.height = probeSize;
      octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = "high";
      octx.drawImage(src.img, sx, sy, side, side, 0, 0, probeSize, probeSize);
      const webpOk = off.toDataURL("image/webp", 0.55).startsWith("data:image/webp");
      const mime = webpOk ? "image/webp" : "image/jpeg";

      const attempts = [
        [220, 0.55],
        [220, 0.44],
        [180, 0.42],
        [160, 0.36],
      ];
      let best = "";
      for (let i = 0; i < attempts.length; i++) {
        const [maxDim, q] = attempts[i];
        const dim = Math.min(maxDim, side);
        off.width = dim; off.height = dim;
        octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = "high";
        octx.drawImage(src.img, sx, sy, side, side, 0, 0, dim, dim);
        best = off.toDataURL(mime, q);
        if (best.length <= 11500) break;
      }
      return best;
    } finally {
      src.close();
    }
  }

  if (btnPickPhoto && photoFileInput) {
    btnPickPhoto.addEventListener("click", () => photoFileInput.click());
    photoFileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      photoFileInput.value = "";
      if (!file) return;
      try {
        showToast("Mengompresi foto Polaroid...", 1.6);
        const dataUrl = await compressPhotoToDataUrl(file);
        const clean = sanitizePhotoSource(dataUrl);
        if (!clean) { showToast("Foto gagal diproses — coba gambar lain"); return; }
        state.photoUrl = clean;
        syncMediaPreviews();
        updateDedicationCard();
        updateShareOutputs();
        showToast(`Foto Polaroid siap (${formatDataUrlKb(clean)})`);
      } catch (_) {
        showToast("Gagal membaca file foto — coba pilih JPG/PNG/WebP lain");
      }
    });
  }
  if (btnRemovePhoto) {
    btnRemovePhoto.addEventListener("click", () => {
      state.photoUrl = "";
      if (photoFileInput) photoFileInput.value = "";
      syncMediaPreviews();
      updateDedicationCard();
      updateShareOutputs();
      showToast("Foto kenangan dihapus");
    });
  }

  function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ""));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  function clearVoiceRecTimers() {
    if (voiceRecInterval) { clearInterval(voiceRecInterval); voiceRecInterval = null; }
    if (voiceRecTimeout) { clearTimeout(voiceRecTimeout); voiceRecTimeout = null; }
  }

  function stopVoiceRecording() {
    clearVoiceRecTimers();
    if (voiceRecorder && voiceRecorder.state === "recording") {
      try { voiceRecorder.stop(); } catch (_) {}
    }
    if (btnRecordVoice) {
      btnRecordVoice.textContent = "🎙️ Rekam Voice Note (Maks. 6 Detik)";
      btnRecordVoice.classList.remove("is-recording");
    }
    if (voiceRecStatus) voiceRecStatus.classList.add("hidden");
    audio.setVoiceRecordingDuck(false);
  }

  async function startVoiceRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Browser ini belum mendukung rekaman mikrofon. Coba Chrome/Safari terbaru atau unggah audio singkat.", 3.4);
      return;
    }
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch (_) {
      showToast("Izin mikrofon ditolak atau tidak ditemukan. Izinkan akses mikrofon di browser untuk merekam Voice Note.", 3.6);
      return;
    }

    audio.stopVoiceNote();
    if (btnPlayVoice) btnPlayVoice.textContent = "▶ Putar Pratinjau";
    audio.setVoiceRecordingDuck(true);

    const mimeCandidates = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];
    const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    let recorder;
    try {
      recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, audioBitsPerSecond: 12000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 12000 });
    } catch (_) {
      recorder = new MediaRecorder(stream);
    }

    voiceStream = stream;
    voiceRecorder = recorder;
    voiceChunks = [];
    const startMs = performance.now();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) voiceChunks.push(ev.data);
    };
    recorder.onstop = async () => {
      clearVoiceRecTimers();
      const elapsedSec = clamp(Math.round((performance.now() - startMs) / 1000), 1, MAX_VOICE_SECONDS);
      if (voiceStream) {
        voiceStream.getTracks().forEach((tr) => tr.stop());
        voiceStream = null;
      }
      const mimeType = recorder.mimeType || chosenMime || "audio/webm";
      voiceRecorder = null;
      audio.setVoiceRecordingDuck(false);
      if (voiceChunks.length === 0) return;

      try {
        const blob = new Blob(voiceChunks, { type: mimeType });
        const dataUrl = await readBlobAsDataUrl(blob);
        const clean = sanitizeVoiceSource(dataUrl);
        if (!clean) {
          showToast("Rekaman terlalu besar untuk tautan — coba rekam lebih singkat (3–5 detik)", 3.2);
          return;
        }
        state.voiceUrl = clean;
        voiceDurationSec = elapsedSec;
        syncMediaPreviews();
        updateShareOutputs();
        showToast(`Voice Note tersimpan (${formatDataUrlKb(clean)})`);
      } catch (_) {
        showToast("Gagal memproses rekaman suara");
      }
    };

    recorder.start();
    if (btnRecordVoice) {
      btnRecordVoice.textContent = "⏹ Selesai Merekam";
      btnRecordVoice.classList.add("is-recording");
    }
    if (voiceRecTimer) voiceRecTimer.textContent = `Merekam... 00s / 0${MAX_VOICE_SECONDS}s`;
    if (voiceRecStatus) voiceRecStatus.classList.remove("hidden");

    voiceRecInterval = setInterval(() => {
      const sec = Math.min(MAX_VOICE_SECONDS, Math.floor((performance.now() - startMs) / 1000));
      if (voiceRecTimer) voiceRecTimer.textContent = `Merekam... 0${sec}s / 0${MAX_VOICE_SECONDS}s`;
    }, 250);
    voiceRecTimeout = setTimeout(stopVoiceRecording, MAX_VOICE_SECONDS * 1000);
  }

  if (btnRecordVoice) {
    btnRecordVoice.addEventListener("click", () => {
      if (voiceRecorder && voiceRecorder.state === "recording") stopVoiceRecording();
      else startVoiceRecording();
    });
  }
  if (btnPickVoiceFile && voiceFileInput) {
    btnPickVoiceFile.addEventListener("click", () => voiceFileInput.click());
    voiceFileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      voiceFileInput.value = "";
      if (!file) return;
      if (file.size > 20 * 1024) {
        showToast("File audio terlalu besar untuk tautan (> 20 KB). Gunakan tombol Rekam Voice Note (maks 6 detik)!", 3.6);
        return;
      }
      try {
        const dataUrl = await readBlobAsDataUrl(file);
        const clean = sanitizeVoiceSource(dataUrl);
        if (!clean) { showToast("Format audio tidak didukung"); return; }
        state.voiceUrl = clean;
        voiceDurationSec = 0;
        syncMediaPreviews();
        updateShareOutputs();
        showToast(`Audio siap (${formatDataUrlKb(clean)})`);
      } catch (_) {
        showToast("Gagal membaca file audio");
      }
    });
  }
  if (btnPlayVoice) {
    btnPlayVoice.addEventListener("click", () => {
      const safe = sanitizeVoiceSource(state.voiceUrl);
      if (!safe) return;
      if (audio.isVoicePlaying()) {
        audio.stopVoiceNote();
        btnPlayVoice.textContent = "▶ Putar Pratinjau";
        return;
      }
      btnPlayVoice.textContent = "⏹ Hentikan";
      audio.playVoiceNote(safe, {
        onEnd: () => { if (btnPlayVoice) btnPlayVoice.textContent = "▶ Putar Pratinjau"; },
        onError: () => {
          if (btnPlayVoice) btnPlayVoice.textContent = "▶ Putar Pratinjau";
          showToast("Gagal memutar Voice Note di browser ini");
        },
      });
    });
  }
  if (btnRemoveVoice) {
    btnRemoveVoice.addEventListener("click", () => {
      audio.stopVoiceNote();
      state.voiceUrl = "";
      voiceDurationSec = 0;
      if (btnPlayVoice) btnPlayVoice.textContent = "▶ Putar Pratinjau";
      syncMediaPreviews();
      updateShareOutputs();
      showToast("Voice Note dihapus");
    });
  }
  if (btnReplayVoiceGift) {
    btnReplayVoiceGift.addEventListener("click", () => {
      const safe = sanitizeVoiceSource(state.voiceUrl);
      if (!safe) return;
      btnReplayVoiceGift.textContent = "🔊 Memutar Voice Note...";
      audio.playVoiceNote(safe, {
        onEnd: () => { if (btnReplayVoiceGift) btnReplayVoiceGift.textContent = "🔊 Putar Ulang Voice Note"; },
        onError: () => {
          if (btnReplayVoiceGift) btnReplayVoiceGift.textContent = "🔊 Putar Ulang Voice Note";
          showToast("Gagal memutar Voice Note");
        },
      });
    });
  }
  inputPinQuestion.addEventListener("input", () => { state.pinQuestion = inputPinQuestion.value; updateShareOutputs(); });
  inputPinAnswer.addEventListener("input", () => {
    const raw = inputPinAnswer.value.trim();
    state.pinAnswer = inputPinAnswer.value;
    if (!raw) {
      state.pinHash = "";
      pinHashPending = Promise.resolve();
      updateShareOutputs();
      return;
    }
    const captured = raw.toLowerCase();
    pinHashPending = sha256Hex("fo-pin-v1:" + captured).then((hex) => {
      if (inputPinAnswer.value.trim().toLowerCase() === captured) {
        state.pinHash = "sha256:" + hex;
        updateShareOutputs();
      }
    }).catch(() => {});
  });
  inputUnlockAt.addEventListener("change", () => {
    const val = inputUnlockAt.value;
    if (!val) { state.unlockAt = null; }
    else {
      const ms = new Date(val).getTime();
      state.unlockAt = Number.isFinite(ms) ? ms : null;
    }
    updateShareOutputs();
  });
  if (inputCapsuleEmail) {
    const syncCapsuleEmail = () => {
      state.capsuleEmail = inputCapsuleEmail.value.trim();
      updateShareOutputs();
    };
    inputCapsuleEmail.addEventListener("input", syncCapsuleEmail);
    inputCapsuleEmail.addEventListener("change", syncCapsuleEmail);
  }
  if (btnUseGoogleEmail) {
    btnUseGoogleEmail.addEventListener("click", () => {
      const em = currentAuthUser && typeof currentAuthUser.email === "string" ? currentAuthUser.email.trim() : "";
      if (!em) return;
      state.capsuleEmail = em;
      if (inputCapsuleEmail) inputCapsuleEmail.value = em;
      updateShareOutputs();
      showToast(`Email notifikasi diisi: ${em}`);
    });
  }

  function formatIcsUtc(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
  }
  function escapeIcsText(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/[\r\n]+/g, " ").replace(/([,;])/g, "\\$1");
  }
  function downloadTimeCapsuleIcs({ unlockAt, url, recipient, sender }) {
    const ms = Number(unlockAt);
    if (!Number.isFinite(ms) || ms <= 0) {
      showToast("Atur jadwal waktu buka Time-Capsule terlebih dahulu");
      return;
    }
    const startUtc = formatIcsUtc(ms);
    const endUtc = formatIcsUtc(ms + 15 * 60 * 1000);
    const nowUtc = formatIcsUtc(Date.now());
    const recName = (recipient || "Kamu").trim() || "Kamu";
    const sndName = (sender || "Florist Odyssia").trim() || "Florist Odyssia";
    const summary = escapeIcsText(`Buka Kapsul Waktu Florist Odyssia — Untuk ${recName}`);
    const desc = escapeIcsText(`Kapsul bunga 3D dari ${sndName} siap dibuka sekarang: ${url}`);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Florist Odyssia//Time Capsule//ID",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:capsule-${ms}-${Math.random().toString(36).slice(2, 8)}@floristodyssia.vercel.app`,
      `DTSTAMP:${nowUtc}`,
      `DTSTART:${startUtc}`,
      `DTEND:${endUtc}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      `URL:${url}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${summary}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Florist-Odyssia-Time-Capsule.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast("📅 Pengingat Kalender (.ics) berhasil diunduh!");
  }
  if (btnShareCapsuleIcs) {
    btnShareCapsuleIcs.addEventListener("click", async () => {
      if (!state.unlockAt) {
        showToast("Atur tanggal & jam buka Time-Capsule terlebih dahulu");
        return;
      }
      btnShareCapsuleIcs.classList.add("is-loading");
      try {
        const url = await ensureShortShareUrl();
        downloadTimeCapsuleIcs({ unlockAt: state.unlockAt, url, recipient: state.recipient, sender: state.sender });
      } finally {
        btnShareCapsuleIcs.classList.remove("is-loading");
      }
    });
  }
  if (btnCurtainCapsuleIcs) {
    btnCurtainCapsuleIcs.addEventListener("click", () => {
      const url = activeGiftShortId ? `${CANONICAL_ORIGIN}/g/${activeGiftShortId}` : window.location.href;
      downloadTimeCapsuleIcs({ unlockAt: state.unlockAt, url, recipient: state.recipient, sender: state.sender });
    });
  }

  function applyOnlineMusicFromInputs() {
    if (!inputMusicUrl || !window.AudioStudio.parseOnlineMusicInput) return;
    const parsed = window.AudioStudio.parseOnlineMusicInput(inputMusicUrl.value);
    if (!parsed.ok) {
      showToast(parsed.error || "Link lagu tidak valid");
      return;
    }
    const rawStart = inputMusicStart ? Number(inputMusicStart.value) : 0;
    let startSec = Number.isFinite(rawStart) && rawStart > 0 ? clamp(Math.floor(rawStart), 0, 3600) : 0;
    if (startSec === 0 && Number.isFinite(parsed.extractedStart) && parsed.extractedStart > 0) {
      startSec = clamp(Math.floor(parsed.extractedStart), 0, 3600);
      if (inputMusicStart) inputMusicStart.value = String(startSec);
    }
    state.audio = parsed.type;
    state.musicType = parsed.type;
    state.musicSource = parsed.source;
    state.musicStart = startSec;
    paused = false;
    if (pauseLabel) pauseLabel.textContent = "Pause";
    if (btnPause) btnPause.classList.remove("active");
    audio.setOnlineMusic(parsed.type, parsed.source, startSec, {
      autoPlay: true,
      label: parsed.label,
      onError: () => showToast("Lagu online gagal dimuat/embed dibatasi — coba link lain atau backsound default"),
    });
    syncActiveUI();
    updateShareOutputs();
    showToast(parsed.type === "youtube"
      ? `✓ Lagu YouTube terpasang (${parsed.source}${startSec > 0 ? ` · ${startSec}d` : ""})`
      : `✓ Lagu terpasang: ${parsed.label}`);
  }

  function restoreDefaultIdleMusic() {
    state.audio = DEFAULT_STATE.audio;
    state.musicType = "default";
    state.musicSource = "default";
    state.musicStart = 0;
    if (inputMusicUrl) inputMusicUrl.value = "";
    if (inputMusicStart) inputMusicStart.value = "0";
    paused = false;
    if (pauseLabel) pauseLabel.textContent = "Pause";
    if (btnPause) btnPause.classList.remove("active");
    audio.restoreDefaultIdle(true, { fadeIn: true });
    syncActiveUI();
    updateShareOutputs();
    showToast("♪ Kembali ke Backsound Default (Lana Del Rey)");
  }

  if (btnApplyOnlineMusic) btnApplyOnlineMusic.addEventListener("click", applyOnlineMusicFromInputs);
  if (btnResetDefaultMusic) btnResetDefaultMusic.addEventListener("click", restoreDefaultIdleMusic);
  if (inputMusicUrl) {
    inputMusicUrl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); applyOnlineMusicFromInputs(); }
    });
  }
  if (inputMusicStart) {
    const syncMusicStartInput = (seekNow) => {
      const val = clamp(Math.floor(Number(inputMusicStart.value) || 0), 0, 3600);
      state.musicStart = val;
      if (typeof audio.setMusicStart === "function") {
        audio.setMusicStart(val, Boolean(seekNow));
      }
      updateShareOutputs();
    };
    inputMusicStart.addEventListener("input", () => syncMusicStartInput(false));
    inputMusicStart.addEventListener("change", () => syncMusicStartInput(true));
    inputMusicStart.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (inputMusicUrl && inputMusicUrl.value.trim()) applyOnlineMusicFromInputs();
        else syncMusicStartInput(true);
      }
    });
  }

  // Browser-friendly first-interaction fade-in for Lana Del Rey default idle backsound
  function installIdleAudioAutoStart() {
    const onFirstUserGesture = (e) => {
      if (state.giftMode || audio.started || audio.muted || paused) return;
      const target = e && e.target;
      if (target && target.closest && target.closest("#btnMute, #btnMuteDrawer, #btnAudioPopover, #audioPopover, #btnUploadAudio, #btnApplyOnlineMusic, #btnResetDefaultMusic, #trackList")) {
        cleanup();
        return;
      }
      cleanup();
      audio.startActiveMusic({ fadeIn: state.musicType === "default" });
      syncActiveUI();
    };
    const cleanup = () => {
      window.removeEventListener("pointerdown", onFirstUserGesture);
      window.removeEventListener("keydown", onFirstUserGesture);
    };
    window.addEventListener("pointerdown", onFirstUserGesture, { passive: true });
    window.addEventListener("keydown", onFirstUserGesture, { passive: true });
  }
  installIdleAudioAutoStart();

  btnUploadAudio.addEventListener("click", () => audioInput.click());
  audioInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    audioInput.value = "";
    if (!file) return;
    const startSec = clamp(Math.floor(Number(inputMusicStart ? inputMusicStart.value : 0) || 0), 0, 3600);
    state.audio = "custom";
    state.musicType = "default";
    state.musicSource = "default";
    state.musicStart = startSec;
    if (inputMusicUrl) inputMusicUrl.value = "";
    if (inputMusicStart) inputMusicStart.value = String(startSec);
    paused = false;
    pauseLabel.textContent = "Pause";
    btnPause.classList.remove("active");
    audio.loadFile(file, () => showToast("Gagal memutar file audio — coba format MP3/WAV/M4A"), startSec);
    syncActiveUI();
    updateShareOutputs();
    showToast(`♪ Memutar: ${file.name}${startSec > 0 ? ` (mulai ${startSec}d)` : ""}`);
  });

  btnCopyLink.addEventListener("click", async () => {
    const orig = "📋 Salin Link";
    btnCopyLink.disabled = true;
    btnCopyLink.textContent = "Membuat tautan pendek...";
    const url = await ensureShortShareUrl();
    if (shareUrlInput) shareUrlInput.value = url;
    try { await navigator.clipboard.writeText(url); }
    catch (_) { shareUrlInput.select(); document.execCommand("copy"); }
    btnCopyLink.disabled = false;
    btnCopyLink.textContent = "✓ Tersalin";
    btnCopyLink.classList.add("is-copied");
    showToast(cachedShortUrl ? "✓ Link pendek tersalin" : "Tautan darurat (#g=) disalin — API sedang offline");
    setTimeout(() => { btnCopyLink.textContent = orig; btnCopyLink.classList.remove("is-copied"); }, 2200);
  });
  if (btnNativeShare) {
    btnNativeShare.addEventListener("click", async () => {
      const orig = btnNativeShare.textContent;
      btnNativeShare.disabled = true;
      btnNativeShare.textContent = "⏳ Membuat tautan pendek...";
      const url = await ensureShortShareUrl();
      btnNativeShare.disabled = false;
      btnNativeShare.textContent = orig;
      if (shareUrlInput) shareUrlInput.value = url;
      const title = "Florist Odyssia — Maison de Sang";
      const text = `Sebuah bunga 3D khusus telah dikirim untuk ${state.recipient.trim() || "Kamu"} ✨ (aktif 7 hari)`;
      if (navigator.share) {
        try {
          await navigator.share({ title, text, url });
          showToast("Hadiah berhasil dibagikan!");
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      try { await navigator.clipboard.writeText(url); showToast(cachedShortUrl ? "Link pendek disalin ke clipboard!" : "Tautan darurat (#g=) disalin!"); }
      catch (_) { shareUrlInput.select(); document.execCommand("copy"); showToast("Tautan disalin!"); }
    });
  }
  btnShareWA.addEventListener("click", async () => {
    const orig = btnShareWA.textContent;
    btnShareWA.disabled = true;
    btnShareWA.textContent = "⏳ Menyiapkan...";
    const url = await ensureShortShareUrl();
    btnShareWA.disabled = false;
    btnShareWA.textContent = orig;
    if (shareUrlInput) shareUrlInput.value = url;
    const text = `Florist Odyssia — Sebuah bunga 3D khusus telah dikirim untuk ${state.recipient.trim() || "Kamu"} ✨\nBuka di sini (aktif 7 hari): ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  });
  if (btnQuickCardQR) {
    btnQuickCardQR.addEventListener("click", async () => {
      if (qrAccordion) qrAccordion.open = true;
      await ensureShortShareUrl();
      renderGiftQRCode();
      downloadPrintableGiftCard();
    });
  }
  if (qrAccordion) {
    qrAccordion.addEventListener("toggle", () => {
      if (qrAccordion.open) ensureShortShareUrl();
    });
  }
  const GIFT_CARD_THEMES = {
    maroon: {
      label: "Velvet Maroon Noir",
      bgStops: ["#3A0A18", "#19040B", "#090204"],
      outerBorder: "rgba(243, 201, 139, 0.62)",
      innerBorder: "rgba(255, 77, 109, 0.36)",
      diamond: "#F3C98B",
      eyebrow: "#FF6B86",
      title: "#F8ECEE",
      sub: "rgba(243, 201, 139, 0.90)",
      poetic: "rgba(248, 224, 212, 0.86)",
      body: "rgba(248, 236, 238, 0.92)",
      divider: "rgba(243, 201, 139, 0.34)",
      qrBg: "#F8ECEE",
      qrBorder: "#E8BC78",
      qrFg: "#3B0612",
      qrAccent: "#6A0E24",
      footerTitle: "#F8ECEE",
      footerMeta: "rgba(196, 155, 163, 0.82)",
      aura: "rgba(184, 29, 58, 0.38)",
      ring: "rgba(243, 201, 139, 0.72)",
      sigLightBg: false,
    },
    ivory: {
      label: "Ivory & Crimson Print",
      bgStops: ["#FDF9F6", "#F8F0EB", "#F2E6DF"],
      outerBorder: "#7A1026",
      innerBorder: "rgba(196, 147, 74, 0.65)",
      diamond: "#7A1026",
      eyebrow: "#9B1633",
      title: "#2A0610",
      sub: "#7A1026",
      poetic: "rgba(92, 22, 38, 0.84)",
      body: "#3D101C",
      divider: "rgba(122, 16, 38, 0.28)",
      qrBg: "#FFFFFF",
      qrBorder: "#7A1026",
      qrFg: "#2A050E",
      qrAccent: "#8B122C",
      footerTitle: "#2A0610",
      footerMeta: "rgba(102, 24, 44, 0.80)",
      aura: "rgba(122, 16, 38, 0.14)",
      ring: "#B88446",
      sigLightBg: true,
    },
    obsidian: {
      label: "Obsidian & Gold",
      bgStops: ["#181316", "#0B090C", "#040305"],
      outerBorder: "rgba(229, 188, 116, 0.72)",
      innerBorder: "rgba(229, 188, 116, 0.30)",
      diamond: "#E5BC74",
      eyebrow: "#E5BC74",
      title: "#FAF2E6",
      sub: "rgba(229, 188, 116, 0.92)",
      poetic: "rgba(238, 218, 186, 0.84)",
      body: "rgba(246, 236, 222, 0.92)",
      divider: "rgba(229, 188, 116, 0.32)",
      qrBg: "#FAF5EC",
      qrBorder: "#E5BC74",
      qrFg: "#141013",
      qrAccent: "#7A5520",
      footerTitle: "#FAF2E6",
      footerMeta: "rgba(216, 188, 142, 0.78)",
      aura: "rgba(229, 188, 116, 0.22)",
      ring: "rgba(229, 188, 116, 0.80)",
      sigLightBg: false,
    },
  };

  let selectedGiftCardStyle = "maroon";
  let mysteryCardMode = true;

  if (giftCardStyleRow) {
    giftCardStyleRow.querySelectorAll("[data-card-style]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedGiftCardStyle = btn.dataset.cardStyle in GIFT_CARD_THEMES ? btn.dataset.cardStyle : "maroon";
        giftCardStyleRow.querySelectorAll("[data-card-style]").forEach((el) => {
          el.classList.toggle("active", el.dataset.cardStyle === selectedGiftCardStyle);
        });
      });
    });
  }
  if (chkMysteryCard) {
    mysteryCardMode = Boolean(chkMysteryCard.checked);
    chkMysteryCard.addEventListener("change", () => {
      mysteryCardMode = Boolean(chkMysteryCard.checked);
    });
  }

  function downloadStyledQrPng() {
    if (!window.MiniQR) { showToast("Generator QR belum siap"); return; }
    const res = renderGiftQRCode();
    if (!res) { showToast("Gagal membuat QR PNG"); return; }
    const out = document.createElement("canvas");
    out.width = 720; out.height = 840;
    const g = out.getContext("2d");
    g.fillStyle = "#F8ECEE";
    g.fillRect(0, 0, 720, 840);
    // Double ornamental crimson-gold border
    g.strokeStyle = "#B81D3A"; g.lineWidth = 4;
    g.strokeRect(20, 20, 680, 800);
    g.strokeStyle = "#D8A866"; g.lineWidth = 2;
    g.strokeRect(32, 32, 656, 776);

    drawBrandEmblem(g, 360, 72, 26);

    window.MiniQR.drawToContext(g, res.url, 80, 112, 560, {
      quiet: 4, fg: "#3B0612", bg: "#F8ECEE", accent: "#6A0E24", qr: res.qr,
    });

    g.textAlign = "center";
    g.fillStyle = "#3B0612";
    g.font = '600 28px "Cormorant Garamond", Georgia, serif';
    g.fillText("Florist Odyssia — Scan untuk Membuka", 360, 724);
    g.fillStyle = "#7A1026";
    g.font = '500 16px "Plus Jakarta Sans", sans-serif';
    const recHeading = formatRecipientHeading(state.recipient);
    const sub = mysteryCardMode
      ? `${recHeading} · Curated 3D Botanical Gift`
      : `${recHeading} · ${getFlowerMeta(state.flower).name}`;
    g.fillText(sub, 360, 756);
    g.fillStyle = "rgba(122, 16, 38, 0.72)";
    g.font = '500 12px "JetBrains Mono", Consolas, monospace';
    g.fillText("floristodyssia.vercel.app", 360, 786);

    const dataUrl = safeCanvasToDataUrl(out);
    if (!dataUrl) { showToast("Gagal mengekspor QR PNG (keamanan kanvas)"); return; }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `florist-odyssia-qr-${slugifyAdmin(state.recipient || "mystery")}.png`;
    a.click();
    showToast("QR Code PNG berbingkai diunduh!");
  }

  function downloadPrintableGiftCard() {
    if (!window.MiniQR) { showToast("Generator QR belum siap"); return; }
    const res = renderGiftQRCode();
    if (!res) { showToast("Gagal membuat Kartu Kado"); return; }

    const th = GIFT_CARD_THEMES[selectedGiftCardStyle] || GIFT_CARD_THEMES.maroon;
    const W = 1080, H = 1600;
    const out = document.createElement("canvas");
    out.width = W; out.height = H;
    const g = out.getContext("2d");

    // Selected Card Paper Style Background
    const bg = g.createRadialGradient(W * 0.5, H * 0.22, 60, W * 0.5, H * 0.5, H * 0.80);
    bg.addColorStop(0.0, th.bgStops[0]);
    bg.addColorStop(0.52, th.bgStops[1]);
    bg.addColorStop(1.0, th.bgStops[2]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Double ornamental luxury border + corner diamonds
    g.strokeStyle = th.outerBorder; g.lineWidth = 3;
    g.strokeRect(42, 42, W - 84, H - 84);
    g.strokeStyle = th.innerBorder; g.lineWidth = 1.5;
    g.strokeRect(58, 58, W - 116, H - 116);
    [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]].forEach(([dx, dy]) => {
      g.fillStyle = th.diamond;
      g.beginPath();
      g.moveTo(dx, dy - 8); g.lineTo(dx + 8, dy); g.lineTo(dx, dy + 8); g.lineTo(dx - 8, dy);
      g.closePath(); g.fill();
    });

    const fm = getFlowerMeta(state.flower);
    const crafted = /^\d{4}-\d{2}-\d{2}$/.test(state.craftedAt || "") ? state.craftedAt : todayIsoDate();
    const serial = generateSerialNumber(state.flower, state.recipient, state.word, crafted);

    g.textAlign = "center";
    g.fillStyle = th.eyebrow;
    g.font = '500 19px "JetBrains Mono", Consolas, monospace';
    g.fillText("MAISON DE SANG · FLORIST ODYSSIA", W * 0.5, 114);

    // Spoiler-Free Centered Luxury F✦O Emblem Medallion (no flower preview)
    const medX = W * 0.5, medY = 286, medR = 128;
    const aura = g.createRadialGradient(medX, medY, medR * 0.55, medX, medY, medR * 1.65);
    aura.addColorStop(0.0, th.aura);
    aura.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    g.fillStyle = aura;
    g.beginPath(); g.arc(medX, medY, medR * 1.65, 0, TAU); g.fill();

    // Ornamental outer gold ring with 4 cardinal diamonds
    g.strokeStyle = th.ring; g.lineWidth = 2;
    g.beginPath(); g.arc(medX, medY, medR + 16, 0, TAU); g.stroke();
    [[medX, medY - medR - 16], [medX + medR + 16, medY], [medX, medY + medR + 16], [medX - medR - 16, medY]].forEach(([dx, dy]) => {
      g.fillStyle = th.diamond;
      g.beginPath();
      g.moveTo(dx, dy - 7); g.lineTo(dx + 7, dy); g.lineTo(dx, dy + 7); g.lineTo(dx - 7, dy);
      g.closePath(); g.fill();
    });

    drawBrandEmblem(g, medX, medY, medR);

    g.fillStyle = th.poetic;
    g.font = 'italic 400 26px "Cormorant Garamond", Georgia, serif';
    g.fillText("Scan QR untuk memecahkan segel & melihat bunga 3D milikmu", W * 0.5, 474);

    // Duplicate-prefix-safe Recipient Heading
    g.fillStyle = th.title;
    g.font = 'italic 600 72px "Cormorant Garamond", Georgia, serif';
    g.fillText(formatRecipientHeading(state.recipient), W * 0.5, 576);

    g.fillStyle = th.sub;
    g.font = '500 19px "Plus Jakarta Sans", sans-serif';
    const cardSub = mysteryCardMode
      ? `Curated 3D Botanical Arrangement  ·  ${serial}`
      : `${fm.name}  ·  ${getArrangementMeta(state.arrangement).name}  ·  ${serial}`;
    g.fillText(cardSub, W * 0.5, 624);

    g.strokeStyle = th.divider; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(W * 0.26, 658); g.lineTo(W * 0.74, 658); g.stroke();

    const msgFallback = mysteryCardMode
      ? "Sebuah bunga 3D abadi menantimu di balik segel lilin ini."
      : (fm.meaning || "Sebuah bunga 3D abadi yang dirangkai khusus untukmu.");
    const msgText = state.message.trim() || msgFallback;
    g.fillStyle = th.body;
    g.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
    wrapCanvasText(g, `"${msgText}"`, W * 0.5, 712, W - 210, 44, 3);

    const parsedSig = parseSignature(state.signature);
    let qrTop = 876;
    if (parsedSig) {
      const sigColor = th.sigLightBg ? (parsedSig.ink === "crimson" ? "#7A1026" : "#8B5E20") : "";
      drawSignatureVector(g, parsedSig, (W - 260) * 0.5, 846, 260, 64, 1.0, sigColor);
      qrTop = 928;
    }

    // Crisp integer-module QR Container matched to theme
    const boxSize = 446, boxX = (W - boxSize) * 0.5;
    g.fillStyle = th.qrBg;
    g.strokeStyle = th.qrBorder; g.lineWidth = 3;
    g.beginPath();
    if (g.roundRect) g.roundRect(boxX, qrTop, boxSize, boxSize, 24);
    else g.rect(boxX, qrTop, boxSize, boxSize);
    g.fill(); g.stroke();

    window.MiniQR.drawToContext(g, res.url, boxX + 24, qrTop + 24, 398, {
      quiet: 4, fg: th.qrFg, bg: th.qrBg, accent: th.qrAccent, qr: res.qr,
    });

    g.fillStyle = th.sub;
    g.font = '500 21px "Plus Jakarta Sans", sans-serif';
    g.fillText("Pindai QR dengan kamera HP untuk membuka hadiah", W * 0.5, qrTop + boxSize + 44);

    g.fillStyle = th.footerTitle;
    g.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
    g.fillText("Florist Odyssia", W * 0.5, H - 96);
    g.fillStyle = th.footerMeta;
    g.font = '500 17px "JetBrains Mono", Consolas, monospace';
    const validLabel = state.permanent ? "EDISI PERMANEN" : "AKTIF 7 HARI";
    g.fillText(`${validLabel} · ${crafted} · floristodyssia.vercel.app`, W * 0.5, H - 62);

    const dataUrl = safeCanvasToDataUrl(out);
    if (!dataUrl) { showToast("Gagal mengekspor Kartu Kado PNG (keamanan kanvas)"); return; }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `florist-odyssia-kartu-kado-${selectedGiftCardStyle}-${slugifyAdmin(state.recipient || "mystery")}.png`;
    a.click();
    showToast(`🪪 Kartu Kado ${th.label}${mysteryCardMode ? " (Kejutan)" : ""} diunduh!`);
  }

  btnDownloadQR.addEventListener("click", async () => {
    await ensureShortShareUrl();
    downloadStyledQrPng();
  });
  if (btnDownloadGiftCard) btnDownloadGiftCard.addEventListener("click", async () => {
    await ensureShortShareUrl();
    downloadPrintableGiftCard();
  });
  let isPreviewSession = false;
  if (btnLantern) btnLantern.addEventListener("click", () => spawnLanternBurst());
  if (btnGiftLantern) btnGiftLantern.addEventListener("click", () => spawnLanternBurst());
  btnPreviewGift.addEventListener("click", () => {
    isPreviewSession = true;
    state.giftMode = true; state.permanent = false; state.expiresAt = Date.now() + FREE_LINK_MS;
    pinUnlocked = false;
    if (btnGiftMakeOwnFooter) btnGiftMakeOwnFooter.textContent = "← Kembali ke Studio";
    openGiftCurtain();
  });

  // -------------------------------------------------------------------------
  // Gift Curtain: Time-Capsule Lock + Secret PIN Gate + Wax Seal Opening
  // -------------------------------------------------------------------------
  let pinUnlocked = false;
  let capsuleTimer = null;

  function clearCapsuleTimer() {
    if (capsuleTimer) { clearInterval(capsuleTimer); capsuleTimer = null; }
  }

  function refreshGiftCurtainLocks() {
    clearCapsuleTimer();
    pinError.classList.add("hidden");
    const now = Date.now();
    if (state.unlockAt && now < state.unlockAt) {
      timeCapsuleBox.classList.remove("hidden");
      pinGate.classList.add("hidden");
      btnWaxSeal.classList.add("locked");
      btnWaxSeal.disabled = true;
      waxCaption.textContent = "Terkunci hingga waktu kejutan";
      const targetStr = new Date(state.unlockAt).toLocaleString("id-ID", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      });
      timeCapsuleDate.textContent = `Terbuka pada ${targetStr}`;
      const tick = () => {
        const rem = state.unlockAt - Date.now();
        if (rem <= 0) {
          clearCapsuleTimer();
          refreshGiftCurtainLocks();
          return;
        }
        timeCapsuleClock.textContent = formatCapsuleClock(rem);
      };
      tick();
      capsuleTimer = setInterval(tick, 1000);
      return;
    }

    timeCapsuleBox.classList.add("hidden");
    const triviaGateEl = document.getElementById("triviaGate");
    if (state.lockMode === "trivia" && Array.isArray(state.trivia) && state.trivia.length === 3 && !pinUnlocked) {
      pinGate.classList.add("hidden");
      if (triviaGateEl) {
        triviaGateEl.classList.remove("hidden");
        if (typeof renderTriviaStep === "function") renderTriviaStep();
      }
      btnWaxSeal.classList.add("locked");
      btnWaxSeal.disabled = true;
      if (btnOpenBouquet) { btnOpenBouquet.disabled = true; btnOpenBouquet.textContent = "Terkunci"; }
      waxCaption.textContent = "Jawab kuis 3 pertanyaan di atas";
      return;
    }
    if (triviaGateEl) triviaGateEl.classList.add("hidden");

    if (state.pinHash && !pinUnlocked) {
      pinGate.classList.remove("hidden");
      pinQuestionText.textContent = state.pinQuestion.trim() || "Masukkan PIN Rahasia untuk membuka hadiah:";
      inputPinGuess.value = "";
      btnWaxSeal.classList.add("locked");
      btnWaxSeal.disabled = true;
      if (btnOpenBouquet) { btnOpenBouquet.disabled = true; btnOpenBouquet.textContent = "Terkunci"; }
      waxCaption.textContent = "Jawab teka-teki / PIN di atas";
      return;
    }

    pinGate.classList.add("hidden");
    btnWaxSeal.classList.remove("locked");
    btnWaxSeal.disabled = false;
    if (btnOpenBouquet) { btnOpenBouquet.disabled = false; btnOpenBouquet.textContent = "Buka Buket ✨"; }
    waxCaption.textContent = "Ketuk untuk Membuka";
  }

  async function tryUnlockPin() {
    const guess = inputPinGuess.value.trim().toLowerCase();
    if (!guess || !state.pinHash) {
      pinError.classList.remove("hidden");
      pinGate.classList.remove("shake");
      void pinGate.offsetWidth;
      pinGate.classList.add("shake");
      return;
    }
    const guessHash = "sha256:" + await sha256Hex("fo-pin-v1:" + guess);
    if (safeEqual(guessHash, state.pinHash)) {
      pinUnlocked = true;
      refreshGiftCurtainLocks();
      showToast("✦ Kunci terbuka! Pecahkan segel lilin maroon");
    } else {
      pinError.classList.remove("hidden");
      pinGate.classList.remove("shake");
      void pinGate.offsetWidth;
      pinGate.classList.add("shake");
    }
  }
  btnUnlockPin.addEventListener("click", tryUnlockPin);
  inputPinGuess.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); tryUnlockPin(); }
  });

  let dispatchTimers = [];
  function clearDispatchTimers() {
    while (dispatchTimers.length) clearTimeout(dispatchTimers.pop());
  }

  function openGiftCurtain() {
    clearDispatchTimers();
    dismissMobileOnboard();
    document.body.classList.add("gift-mode");
    document.body.classList.remove("gift-opened");
    btnWaxSeal.classList.remove("breaking");
    giftCurtain.classList.remove("curtain-closing");
    const recName = state.recipient.trim() || "Kamu";
    const sName = state.sender.trim();
    giftRecipientSpan.textContent = recName;
    if (giftSenderLine) {
      giftSenderLine.textContent = sName ? ` · Dari ${sName}` : "";
      giftSenderLine.classList.toggle("hidden", !sName);
    }
    giftCurtainMeta.textContent = (state.permanent || !state.expiresAt) ? "✦ Abadi · Permanen — Aktif Selamanya" : `◷ ${formatRemaining(state.expiresAt - Date.now())}`;
    setModalOpen(giftCurtain, true);
    updateDedicationCard();

    if (dispatchStage && curtainReadyBody && dispatchStatusText) {
      const dots = dispatchStage.querySelectorAll(".dispatch-dots span");
      const setDot = (idx) => dots.forEach((d, i) => d.classList.toggle("active", i <= idx));
      curtainReadyBody.classList.add("hidden");
      dispatchStage.classList.remove("hidden");
      dispatchStatusText.textContent = "Merangkai kelopak terpilih...";
      setDot(0);
      dispatchTimers.push(setTimeout(() => {
        dispatchStatusText.textContent = "Mengikat pita sutra maroon...";
        setDot(1);
      }, 500));
      dispatchTimers.push(setTimeout(() => {
        dispatchStatusText.textContent = `Tiba untuk ${recName}`;
        setDot(2);
      }, 1000));
      dispatchTimers.push(setTimeout(() => {
        dispatchStage.classList.add("hidden");
        curtainReadyBody.classList.remove("hidden");
        refreshGiftCurtainLocks();
      }, 1520));
    } else {
      refreshGiftCurtainLocks();
    }
  }
  function showExpiredScreen() {
    clearDispatchTimers();
    clearCapsuleTimer();
    dismissMobileOnboard();
    document.body.classList.add("gift-mode");
    setModalOpen(giftCurtain, false);
    setModalOpen(expiredCurtain, true);
    updateShareOutputs();
  }
  function enterStudioFromGift() {
    clearDispatchTimers();
    clearCapsuleTimer();
    setModalOpen(expiredCurtain, false);
    setModalOpen(giftCurtain, false);
    if (dedicationCard) { setModalOpen(dedicationCard, false); }
    document.body.classList.remove("gift-mode");
    document.body.classList.remove("gift-opened");
    document.body.classList.remove("royal-letter-open");
    uiHidden = false; document.body.classList.remove("ui-hidden");
    const wasPreview = isPreviewSession;
    const prevSender = state.sender.trim();
    const prevRec = state.recipient.trim();
    const keepWorld = state.world;
    const keepTheme = state.theme;
    isPreviewSession = false;
    state.giftMode = false; state.permanent = false; state.expiresAt = null;
    pinUnlocked = false;
    applyLanguage(state.lang, false);
    if (!wasPreview && window.history && window.history.replaceState) window.history.replaceState({}, "", window.location.pathname);
    if (!wasPreview && prevSender) {
      state.recipient = prevSender;
      state.sender = prevRec;
      state.message = "";
      state.photoUrl = "";
      state.voiceUrl = "";
      state.signature = "";
      state.pinAnswer = "";
      state.pinHash = "";
      state.world = keepWorld;
      state.theme = keepTheme;
      if (inputRecipient) inputRecipient.value = state.recipient;
      if (inputSender) inputSender.value = state.sender;
      if (inputMessage) inputMessage.value = "";
      if (inputPinAnswer) inputPinAnswer.value = "";
      sigStrokes = []; redrawSigPad();
      syncMediaPreviews();
      switchTab("flower");
      syncActiveUI(); updateShareOutputs(); resetScene();
      showToast(`✨ Membalas untuk ${prevSender} — tema serasi siap!`);
    } else {
      switchTab(wasPreview ? "share" : "flower");
      syncActiveUI(); resetScene();
      showToast(wasPreview ? "✓ Kembali ke Studio" : "Selamat datang di Studio Florist Odyssia — gratis 100%!");
    }
  }

  function openBouquetFromCurtain() {
    if (btnWaxSeal.disabled || btnWaxSeal.classList.contains("breaking")) return;
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try { DeviceMotionEvent.requestPermission().catch(() => {}); } catch (_) {}
    }
    btnWaxSeal.classList.add("breaking");
    if (btnOpenBouquet) btnOpenBouquet.disabled = true;
    if (audio.playWaxSealSfx) audio.playWaxSealSfx();
    audio.startActiveMusic({ fadeIn: state.musicType === "default" });
    const safeVoice = sanitizeVoiceSource(state.voiceUrl);
    if (safeVoice) {
      if (btnReplayVoiceGift) btnReplayVoiceGift.textContent = "🔊 Memutar Voice Note...";
      audio.playVoiceNote(safeVoice, {
        onEnd: () => { if (btnReplayVoiceGift) btnReplayVoiceGift.textContent = "🔊 Putar Ulang Voice Note"; },
        onError: () => { if (btnReplayVoiceGift) btnReplayVoiceGift.textContent = "🔊 Putar Ulang Voice Note"; },
      });
    }
    setTimeout(() => {
      giftCurtain.classList.add("curtain-closing");
    }, 180);
    setTimeout(() => {
      setModalOpen(giftCurtain, false);
      giftCurtain.classList.remove("curtain-closing");
      document.body.classList.add("gift-opened");
      setRoyalLetterOpen(false);
      clearCapsuleTimer();
      resize();
      resetScene(true);
    }, 560);
  }
  btnWaxSeal.addEventListener("click", openBouquetFromCurtain);
  if (btnOpenBouquet) btnOpenBouquet.addEventListener("click", openBouquetFromCurtain);
  if (btnGiftReplay) btnGiftReplay.addEventListener("click", () => resetScene(false));
  if (btnGiftMakeOwnFooter) btnGiftMakeOwnFooter.addEventListener("click", enterStudioFromGift);
  if (btnGiftPhoto) btnGiftPhoto.addEventListener("click", () => {
    selectedExportPreset = EXPORT_PRESETS[0];
    if (chkPngCard) chkPngCard.checked = true;
    openExportModal("png");
  });
  if (btnGiftVideo) btnGiftVideo.addEventListener("click", () => {
    selectedExportPreset = EXPORT_PRESETS[0];
    selectedRecDuration = 10;
    document.querySelectorAll("[data-rec-dur]").forEach((el) => el.classList.toggle("active", Number(el.dataset.recDur) === 10));
    openExportModal("video");
  });
  if (btnGiftShare) btnGiftShare.addEventListener("click", async () => {
    const url = window.location.hash.startsWith("#g=") || new URLSearchParams(window.location.search).get("to")
      ? window.location.href
      : buildShareUrl();
    const title = "Florist Odyssia — Maison de Sang";
    const text = `Sebuah buket bunga cahaya 3D untuk ${state.recipient.trim() || "Kamu"} ✨`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        showToast("Buket berhasil dibagikan!");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try { await navigator.clipboard.writeText(url); showToast("Tautan buket disalin — siap dibagikan ulang!"); }
    catch (_) { showToast("Salin tautan dari bilah alamat browser"); }
  });
  btnCreateNew.addEventListener("click", enterStudioFromGift);
  btnMakeOwnCard.addEventListener("click", enterStudioFromGift);
  btnMakeOwnCorner.addEventListener("click", enterStudioFromGift);

  // -------------------------------------------------------------------------
  // Export Helper (Framing, Progress Overlay, Mobile 30fps Guard)
  // -------------------------------------------------------------------------
  function computeExportCamera(w, h) {
    const exportCamDist = 7.4;
    const rx = 2.25 / flower.camScale;
    const ry = 2.65 / flower.camScale;
    const fov = Math.min((w * 0.42) / (rx / exportCamDist), (h * 0.41) / (ry / exportCamDist));
    return { camDist: exportCamDist, fov };
  }

  function showRenderOverlay(title, sub, pct, showCancel = false) {
    if (!renderOverlay) return;
    renderOverlayTitle.textContent = title;
    renderOverlaySub.textContent = sub;
    renderProgressBar.style.width = `${clamp(pct, 0, 100)}%`;
    btnRenderCancel.classList.toggle("hidden", !showCancel);
    setModalOpen(renderOverlay, true);
  }
  function updateRenderOverlay(pct, sub) {
    if (!renderOverlay) return;
    renderProgressBar.style.width = `${clamp(pct, 0, 100)}%`;
    if (sub !== undefined) renderOverlaySub.textContent = sub;
  }
  function hideRenderOverlay() {
    if (!renderOverlay) return;
    setModalOpen(renderOverlay, false);
  }

  function nextPaint() {
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  // Instant 9:16 1080x1920 Story Moment Share (Web Share API + PNG Fallback)
  async function shareMomentStory() {
    const w = 1080, h = 1920, cw = 6, ch = 8;
    showRenderOverlay("Menyiapkan Gambar Story 9:16", "Menyesuaikan bingkai karya & cap Florist Odyssia...", 28, false);
    await nextPaint();

    const expCanvas = document.createElement("canvas");
    expCanvas.width = w; expCanvas.height = h;
    const ectx = expCanvas.getContext("2d", { alpha: false });
    const expZbuf = createZBuffer(Math.floor(w / cw), Math.floor(h / ch));
    const fState = flower.update(Math.max(simTime, 3.6));
    const expCam = computeExportCamera(w, h);

    renderSceneToTarget(ectx, w, h, expZbuf, {
      t: Math.max(simTime, 3.6), fState,
      cellW: cw, cellH: ch,
      fontSpec: '9px "JetBrains Mono", Consolas, "Courier New", monospace',
      cx: w * 0.5, cy: h * 0.44, fov: expCam.fov, camDistOverride: expCam.camDist,
      curRotM: rotM, curSkyRotM: skyRotM,
      starCap: skyStars.length, ambMax: ambient.length,
      stride: 1,
      bakeWatermark: true, centerWatermark: true, watermarkScale: 2.0,
      showFullStoryCard: true,
    });
    updateRenderOverlay(88, "Menyiapkan file gambar...");

    const filename = `Florist-Odyssia-Momen-9x16.png`;
    expCanvas.toBlob(async (blob) => {
      updateRenderOverlay(100, "Selesai!");
      setTimeout(hideRenderOverlay, 260);
      if (!blob) return;
      try {
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          await navigator.share({
            files: [file],
            title: "Florist Odyssia — Momen Hadiah 3D",
            text: state.recipient.trim() ? `Hadiah 3D untuk ${state.recipient.trim()} ✨` : "Momen bunga 3D dari Florist Odyssia ✨",
          });
          showToast("Momen siap dibagikan!");
          return;
        }
      } catch (_) {}
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("Momen Story 9:16 HD disimpan!");
    }, "image/png");
  }
  btnShareMoment.addEventListener("click", shareMomentStory);

  // Reset dari Awal (0) Modal
  function countModifiedFields() {
    let n = 0;
    if (state.flower !== DEFAULT_STATE.flower) n++;
    if (state.secondaryFlower !== DEFAULT_STATE.secondaryFlower) n++;
    if (state.stemCount !== DEFAULT_STATE.stemCount) n++;
    if (state.arrangement !== DEFAULT_STATE.arrangement) n++;
    if (state.color !== DEFAULT_STATE.color || state.dualTone) n++;
    if (state.theme !== DEFAULT_STATE.theme) n++;
    if (state.world !== DEFAULT_STATE.world) n++;
    if (state.effect !== DEFAULT_STATE.effect) n++;
    if (state.musicType !== "default" || state.audio !== DEFAULT_STATE.audio) n++;
    if ((state.recipient || "").trim()) n++;
    if ((state.sender || "").trim()) n++;
    if ((state.message || "").trim()) n++;
    if (Math.abs((state.bloomGain ?? 1) - 1) > 0.02) n++;
    if (Math.abs((state.orbitSpeed ?? 1) - 1) > 0.02) n++;
    if (state.cardPaper !== DEFAULT_STATE.cardPaper) n++;
    if (state.cardFont !== DEFAULT_STATE.cardFont) n++;
    if (state.compSize !== DEFAULT_STATE.compSize) n++;
    return n;
  }

  function resetStudioFromZero() {
    clearCapsuleTimer();
    if (sigRevealRaf) { cancelAnimationFrame(sigRevealRaf); sigRevealRaf = null; }
    Object.assign(state, DEFAULT_STATE, { giftMode: false, permanent: false, expiresAt: null });
    userYaw = 0; pitch = DEFAULT_PITCH; camDist = DEFAULT_CAM_DIST;
    velYaw = 0; velPitch = 0; simTime = 0;
    pinUnlocked = false;
    inputRecipient.value = "";
    if (inputSender) inputSender.value = "";
    inputMessage.value = "";
    if (inputWord) { inputWord.value = DEFAULT_STATE.word; inputWord.dataset.dirty = ""; }
    if (voiceRecorder && voiceRecorder.state === "recording") stopVoiceRecording();
    if (photoFileInput) photoFileInput.value = "";
    if (voiceFileInput) voiceFileInput.value = "";
    voiceDurationSec = 0;
    if (btnPlayVoice) btnPlayVoice.textContent = "▶ Putar Pratinjau";
    inputPinQuestion.value = "";
    inputPinAnswer.value = "";
    state.pinHash = "";
    pinHashPending = Promise.resolve();
    state.lockMode = "pin";
    state.trivia = [];
    state.triviaScore = null;
    state.groupData = null;
    state.floriographyMeaning = null;
    triviaHashPending = Promise.resolve();
    triviaStep = 0;
    triviaCorrectCount = 0;
    if (typeof syncLockModeUI === "function") syncLockModeUI();
    if (typeof clearTriviaInputs === "function") clearTriviaInputs();
    inputUnlockAt.value = "";
    sigStrokes = [];
    redrawSigPad();
    if (certCard) certCard.classList.add("hidden");
    if (btnCertToggle) btnCertToggle.classList.remove("active");
    audio.clearVoiceUrl();
    activeOccasion = "all";
    applyOccasionFilter();
    if (customTrackStatus) customTrackStatus.classList.add("hidden");
    if (inputMusicUrl) inputMusicUrl.value = "";
    if (inputMusicStart) inputMusicStart.value = "0";
    syncMediaPreviews();
    audio.restoreDefaultIdle(audio.started, { fadeIn: true });
    scrollTracks.forEach((tr) => { tr.scrollLeft = 0; });
    rebuildGeometry(); rebuildThemeAssets(); resetScene();
    switchTab("flower"); syncActiveUI(); updateShareOutputs();
    if (typeof clearStudioDraft === "function") clearStudioDraft();
    setModalOpen(resetModal, false);
    showToast("✓ Studio direset ke awal");
  }

  btnResetZero.addEventListener("click", () => setModalOpen(resetModal, true));
  const btnSheetResetZero = document.getElementById("btnSheetResetZero");
  if (btnSheetResetZero) btnSheetResetZero.addEventListener("click", () => setModalOpen(resetModal, true));
  btnResetCancel.addEventListener("click", () => setModalOpen(resetModal, false));
  btnResetConfirm.addEventListener("click", resetStudioFromZero);

  // Top Controls & Keyboard
  function toggleCamMode() {
    state.camMode = state.camMode === "orbit" ? "spin" : "orbit";
    syncActiveUI(); updateShareOutputs();
    showToast(state.camMode === "orbit" ? "Mode Kamera: Orbit Dunia 360°" : "Mode Kamera: Putar Bunga");
  }
  function toggleMute() {
    if (!audio.started) {
      audio.startActiveMusic({ fadeIn: state.musicType === "default" });
    } else audio.toggleMute();
    syncActiveUI();
    showToast(audio.muted ? "Audio dimatikan" : "Audio aktif");
  }
  function togglePause() {
    paused = !paused; audio.setPaused(paused);
    pauseLabel.textContent = paused ? "Resume" : "Pause";
    btnPause.classList.toggle("active", paused);
  }
  function toggleUI() {
    uiHidden = !uiHidden;
    document.body.classList.toggle("ui-hidden", uiHidden);
    syncGothicBackdropState();
  }
  function resetScene(skipAudioSeek = false) {
    simTime = 0; autoYaw = 0; userYaw = 0; pitch = DEFAULT_PITCH; camDist = DEFAULT_CAM_DIST;
    velYaw = 0; velPitch = 0;
    paused = false; pauseLabel.textContent = "Pause"; btnPause.classList.remove("active");
    resetEffects();
    if (!skipAudioSeek && audio.started && typeof audio.seekToMusicStart === "function") {
      audio.seekToMusicStart(true);
    }
  }

  btnCamMode.addEventListener("click", toggleCamMode);
  btnMute.addEventListener("click", toggleMute);
  btnMuteDrawer.addEventListener("click", toggleMute);
  btnPause.addEventListener("click", togglePause);
  btnReset.addEventListener("click", resetScene);
  btnToggleUI.addEventListener("click", toggleUI);
  btnShowUI.addEventListener("click", toggleUI);

  // -------------------------------------------------------------------------
  // HD Export Modal (PNG HD & 10s/15s/30s HD Video Recorder with Baked Caption)
  // -------------------------------------------------------------------------
  let exportMode = "png";
  let selectedExportPreset = EXPORT_PRESETS[0];
  let selectedRecDuration = 10;
  let videoShowCaption = true;

  document.querySelectorAll("[data-rec-dur]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.recDur);
      if (val === 10 || val === 15 || val === 30) {
        selectedRecDuration = val;
        document.querySelectorAll("[data-rec-dur]").forEach((el) => el.classList.toggle("active", Number(el.dataset.recDur) === val));
        if (exportMode === "video") {
          exportModalTitle.textContent = `Rekam Video HD (${selectedRecDuration} Detik)`;
          btnExportConfirm.textContent = `Mulai Rekam ${selectedRecDuration}s`;
        }
      }
    });
  });
  if (chkVideoCaption) {
    chkVideoCaption.addEventListener("change", () => { videoShowCaption = Boolean(chkVideoCaption.checked); });
  }

  function renderExportPresetCards() {
    exportPresetGrid.innerHTML = "";
    EXPORT_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "export-preset-card" + (p.id === selectedExportPreset.id ? " active" : "");
      btn.dataset.export = p.id;
      const boxW = Math.round((p.w / Math.max(p.w, p.h)) * 34);
      const boxH = Math.round((p.h / Math.max(p.w, p.h)) * 34);
      btn.innerHTML = `
        <div class="ep-frame-wrap"><span class="ep-frame" style="width:${boxW}px;height:${boxH}px"></span></div>
        <div class="ep-ratio">${escapeHTML(p.ratio)}</div>
        <div class="ep-label">${escapeHTML(p.label)}</div>
        <div class="ep-res">${p.w}&times;${p.h} HD</div>`;
      btn.addEventListener("click", () => {
        selectedExportPreset = p;
        exportPresetGrid.querySelectorAll(".export-preset-card").forEach((el) => el.classList.toggle("active", el.dataset.export === p.id));
      });
      exportPresetGrid.appendChild(btn);
    });
  }

  function openExportModal(mode) {
    if (mode === "video" && mediaRecorder && mediaRecorder.state === "recording") { stopRecording(); return; }
    exportMode = mode;
    renderExportPresetCards();
    if (btnExportModeVideo) btnExportModeVideo.classList.toggle("active", mode === "video");
    if (btnExportModePng) btnExportModePng.classList.toggle("active", mode === "png");
    if (videoOptionsBlock) videoOptionsBlock.classList.toggle("hidden", mode !== "video");
    if (pngOptionsBlock) pngOptionsBlock.classList.toggle("hidden", mode !== "png");
    exportModalTitle.textContent = mode === "png" ? "Unduh Gambar PNG HD" : `Rekam Video HD (${selectedRecDuration} Detik)`;
    exportModalSub.textContent = mode === "png"
      ? "Dirender ulang pada kanvas offscreen resolusi tinggi lengkap dengan watermark Florist Odyssia."
      : "UI otomatis disembunyikan selama rekaman dengan audio aktif, pesan/tanda tangan (opsional) & watermark Florist Odyssia.";
    btnExportConfirm.textContent = mode === "png" ? "Unduh PNG HD" : `Mulai Rekam ${selectedRecDuration}s`;
    setModalOpen(exportModal, true);
  }
  if (btnExportModeVideo) btnExportModeVideo.addEventListener("click", () => openExportModal("video"));
  if (btnExportModePng) btnExportModePng.addEventListener("click", () => openExportModal("png"));

  async function exportHdPng(preset) {
    showRenderOverlay(`Menyiapkan Gambar HD (${preset.ratio})`, `${preset.w}×${preset.h} · Menyesuaikan bingkai karya...`, 24, false);
    await nextPaint();

    const expCanvas = document.createElement("canvas");
    expCanvas.width = preset.w; expCanvas.height = preset.h;
    const ectx = expCanvas.getContext("2d", { alpha: false });
    const cw = 6, ch = 8;
    const expZbuf = createZBuffer(Math.max(40, Math.floor(preset.w / cw)), Math.max(40, Math.floor(preset.h / ch)));
    const includeCard = chkPngCard ? Boolean(chkPngCard.checked) : true;
    const hasCardData = Boolean(state.recipient.trim() || state.sender.trim() || state.message.trim() || state.signature);
    const bakeCard = includeCard && hasCardData;
    const fState = flower.update(Math.max(simTime, 5.4));
    const expCam = computeExportCamera(preset.w, preset.h);

    renderSceneToTarget(ectx, preset.w, preset.h, expZbuf, {
      t: Math.max(simTime, 5.4), fState,
      cellW: cw, cellH: ch,
      fontSpec: '9px "JetBrains Mono", Consolas, "Courier New", monospace',
      cx: preset.w * 0.5, cy: bakeCard ? preset.h * 0.42 : preset.h * 0.50, fov: expCam.fov, camDistOverride: expCam.camDist,
      curRotM: rotM, curSkyRotM: skyRotM,
      starCap: skyStars.length, ambMax: ambient.length,
      stride: 1,
      bakeWatermark: true, centerWatermark: true,
      watermarkScale: clamp(preset.h / 800, 1.0, 2.2),
      showRecipientCaption: !bakeCard,
      showFullStoryCard: bakeCard,
    });
    updateRenderOverlay(95, "Mengunduh PNG HD...");

    const a = document.createElement("a");
    a.href = expCanvas.toDataURL("image/png");
    a.download = `Florist-Odyssia-Gift-${preset.ratio.replace(":", "x")}.png`;
    a.click();
    updateRenderOverlay(100, "Berhasil diunduh!");
    setTimeout(hideRenderOverlay, 300);
    showToast(`PNG HD ${preset.ratio} (${preset.w}×${preset.h}) disimpan`);
  }

  let mediaRecorder = null;
  let recCanvas = null, recCtx = null, recZbuf = null, recPreset = null, recChunks = [], recTimer = null, recRemain = 0, recTotalDur = 10, recStartMs = 0, recFps = 60, recLastFrameMs = 0, prevHidden = false;
  let recWarmingUp = false, recGrowthDur = 5.5;

  function stopRecording() {
    recWarmingUp = false;
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    recBanner.classList.add("hidden");
    hideRenderOverlay();
    if (btnSave) btnSave.classList.remove("active");
    if (!prevHidden) { uiHidden = false; document.body.classList.remove("ui-hidden"); }
  }

  async function startHdRecording(preset) {
    if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
      showToast("Browser belum mendukung rekam video — otomatis menyimpan Foto HD...");
      exportHdPng(preset);
      return;
    }
    const mobileDevice = isMobileUA();
    recFps = mobileDevice ? 30 : 60;
    const scale = mobileDevice && preset.w * preset.h > 1400000 ? 0.75 : 1.0;
    const rw = Math.round(preset.w * scale), rh = Math.round(preset.h * scale);
    const expCam = computeExportCamera(rw, rh);
    recPreset = { ...preset, w: rw, h: rh, fov: expCam.fov, camDist: expCam.camDist };
    recCanvas = document.createElement("canvas");
    recCanvas.width = rw; recCanvas.height = rh;
    recCtx = recCanvas.getContext("2d", { alpha: false });
    recZbuf = createZBuffer(Math.max(40, Math.floor(rw / 7)), Math.max(40, Math.floor(rh / 9)));
    recLastFrameMs = 0;

    recTotalDur = selectedRecDuration;
    recGrowthDur = recTotalDur >= 30 ? 11.0 : (recTotalDur >= 15 ? 7.5 : 5.5);

    prevHidden = uiHidden;
    uiHidden = true; document.body.classList.add("ui-hidden");

    // Reset flower growth to seed/bud & set cinematic opening camera angle
    simTime = 0;
    autoYaw = -0.52;
    userYaw = 0;
    pitch = DEFAULT_PITCH - 0.06;
    camDist = DEFAULT_CAM_DIST + 0.25;
    velYaw = 0; velPitch = 0;
    paused = false;
    if (pauseLabel) pauseLabel.textContent = "Pause";
    if (btnPause) btnPause.classList.remove("active");
    resetEffects();

    if (!audio.started) audio.startActiveMusic({ fadeIn: state.musicType === "default" });
    else if (typeof audio.seekToMusicStart === "function") audio.seekToMusicStart(true);

    // Warm up render pipeline for ~220ms before starting MediaRecorder so initial frames never stutter
    const modeNote = `${preset.ratio} · ${rw}×${rh} · ${recFps} FPS`;
    showRenderOverlay(`Menyiapkan Rekaman HD (${recTotalDur}s)`, "Menyetel ulang tunas bunga & pemanasan kanvas...", 2, true);
    recWarmingUp = true;
    const warmStart = performance.now();
    await new Promise((resolve) => {
      function warmStep(nowTs) {
        if (!recWarmingUp || !recCanvas || !recCtx || !recZbuf || !recPreset) {
          resolve();
          return;
        }
        const fState0 = flower.update(0.0);
        const hasCaptionData = Boolean(state.recipient.trim() || state.message.trim() || state.signature);
        const useVideoOverlay = videoShowCaption && hasCaptionData;
        buildRotMatrix(pitch, autoYaw + userYaw, 0, rotM);
        if (state.camMode === "orbit") skyRotM.set(rotM);
        else buildRotMatrix(pitch, 0, 0, skyRotM);
        renderSceneToTarget(recCtx, recPreset.w, recPreset.h, recZbuf, {
          t: 0.0, fState: fState0, cellW: 7, cellH: 9,
          fontSpec: '9px "JetBrains Mono", Consolas, "Courier New", monospace',
          cx: recPreset.w * 0.5, cy: useVideoOverlay ? recPreset.h * 0.43 : recPreset.h * 0.50,
          fov: recPreset.fov,
          camDistOverride: recPreset.camDist + 0.28,
          curRotM: rotM, curSkyRotM: skyRotM,
          starCap: mobileDevice ? 160 : skyStars.length,
          ambMax: mobileDevice ? 28 : ambient.length,
          stride: 1,
          bakeWatermark: true, centerWatermark: true,
          watermarkScale: clamp(recPreset.h / 800, 1.0, 2.0),
          showRecipientCaption: !useVideoOverlay,
          showVideoOverlay: useVideoOverlay,
          videoOverlayAlpha: 0,
          videoSigProgress: 0,
        });
        if (nowTs - warmStart >= 220) resolve();
        else requestAnimationFrame(warmStep);
      }
      requestAnimationFrame(warmStep);
    });
    if (!recWarmingUp) return;
    recWarmingUp = false;

    const stream = recCanvas.captureStream(recFps);
    const aStream = audio.getAudioStream();
    if (aStream) aStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));

    const mimeTypes = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const chosen = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    recChunks = [];
    try {
      mediaRecorder = chosen ? new MediaRecorder(stream, { mimeType: chosen, videoBitsPerSecond: 6000000 }) : new MediaRecorder(stream);
    } catch (_) {
      showToast("Format video tidak didukung — otomatis menyimpan Foto HD...");
      if (!prevHidden) { uiHidden = false; document.body.classList.remove("ui-hidden"); }
      recCanvas = null; recCtx = null; recZbuf = null; recPreset = null;
      exportHdPng(preset);
      return;
    }
    mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const ext = chosen.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(recChunks, { type: chosen || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `Florist-Odyssia-Gift.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Video HD (${ext.toUpperCase()}) berhasil diunduh!`);
      recCanvas = null; recCtx = null; recZbuf = null; recPreset = null;
    };

    simTime = 0;
    recRemain = recTotalDur;
    recStartMs = performance.now();
    recLastFrameMs = 0;
    mediaRecorder.start(250);
    showRenderOverlay(`Merekam Video HD (${recTotalDur}s)`, `Sisa ${recRemain}d · ${modeNote}`, 4, true);
    recCountdown.textContent = `REC ${preset.ratio} · ${recRemain}s`;
    recBanner.classList.remove("hidden");
    if (btnSave) btnSave.classList.add("active");
    recTimer = setInterval(() => {
      recRemain--;
      const pct = Math.min(100, ((recTotalDur - recRemain) / Math.max(1, recTotalDur)) * 100);
      updateRenderOverlay(pct, `Sisa ${Math.max(0, recRemain)}d · ${modeNote}`);
      recCountdown.textContent = `REC ${preset.ratio} · ${Math.max(0, recRemain)}s`;
      if (recRemain <= 0) stopRecording();
    }, 1000);
  }

  btnSave.addEventListener("click", () => openExportModal("png"));
  btnStopRec.addEventListener("click", stopRecording);
  btnRenderCancel.addEventListener("click", stopRecording);
  btnExportCancel.addEventListener("click", () => setModalOpen(exportModal, false));
  btnExportConfirm.addEventListener("click", () => {
    setModalOpen(exportModal, false);
    if (exportMode === "png") exportHdPng(selectedExportPreset);
    else startHdRecording(selectedExportPreset);
  });

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "Space") { e.preventDefault(); togglePause(); }
    else if (e.key === "r" || e.key === "R") resetScene();
    else if (e.key === "s" || e.key === "S") openExportModal("png");
    else if (e.key === "m" || e.key === "M") toggleMute();
    else if (e.key === "h" || e.key === "H") toggleUI();
    else if (e.key === "l" || e.key === "L") spawnLanternBurst();
    else if (e.key === "o" || e.key === "O") audioInput.click();
    else if (e.key === "Escape") { if (typeof closeHeaderPopovers === "function") closeHeaderPopovers(); setModalOpen(exportModal, false); setModalOpen(resetModal, false); setModalOpen(iosInstallModal, false); closeAdminAuthModal(); closeCatalogModal(); closeHcModal(); if (state.giftMode) setRoyalLetterOpen(false); }
  });

  // -------------------------------------------------------------------------
  // Pointer Interaction: Drag/Pinch, Sky/Flower Magic, Long-Press & Triple-Tap
  // -------------------------------------------------------------------------
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function handleTap(x, y) {
    if (wishesMode && typeof handleWishCanvasTap === "function") {
      handleWishCanvasTap(x, y);
      return;
    }
    const distToFlower = Math.hypot(x - curCx, y - (curCy - 20));
    if (distToFlower < Math.min(viewW, viewH) * 0.25) {
      const nowMs = performance.now();
      if (nowMs - lastFlowerTapTime <= 900) flowerTapCount++;
      else flowerTapCount = 1;
      lastFlowerTapTime = nowMs;
      if (flowerTapCount >= 3) {
        flowerTapCount = 0;
        triggerWishShockwave(x, y);
      } else {
        spawnFlowerMagic();
      }
    } else {
      flowerTapCount = 0;
      const nowMs = performance.now();
      if (nowMs - lastSkyTapTime <= 380) {
        lastSkyTapTime = 0;
        spawnLanternBurst(x, y, 7);
      } else {
        lastSkyTapTime = nowMs;
        spawnShootingStar(x, y);
      }
    }
  }

  // Unified Pointer Events (mouse + touch) with Inertial Damping & 2-Finger Pinch-to-Zoom
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      dragging = true;
      velYaw = 0; velPitch = 0;
      downPtrX = lastPtrX = e.clientX;
      downPtrY = lastPtrY = e.clientY;
      lastPtrTime = performance.now();
      holdActive = true; holdElapsed = 0; holdTriggered = false; holdX = e.clientX; holdY = e.clientY;
      pinchDist = null;
      canvas.classList.add("dragging");
      spawnStardustRipple(e.clientX, e.clientY, true);
    } else if (activePointers.size === 2) {
      dragging = false; holdActive = false;
      const pts = Array.from(activePointers.values());
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    parallaxX = (e.clientX / Math.max(1, viewW) - 0.5) * 2;
    parallaxY = (e.clientY / Math.max(1, viewH) - 0.5) * 2;
    const nowRip = performance.now();
    if (nowRip - lastRippleMoveAt > 44 && (dragging || Math.hypot(e.clientX - curCx, e.clientY - curCy) < Math.min(viewW, viewH) * 0.34)) {
      lastRippleMoveAt = nowRip;
      spawnStardustRipple(e.clientX, e.clientY, false);
    }
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1 && dragging) {
      if (Math.hypot(e.clientX - downPtrX, e.clientY - downPtrY) > 12) holdActive = false;
      const nowMs = performance.now();
      const pointerDt = Math.max(0.008, (nowMs - lastPtrTime) / 1000);
      lastPtrTime = nowMs;
      const dx = e.clientX - lastPtrX, dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX; lastPtrY = e.clientY;
      const dYaw = -dx * 0.0085;
      const dPitch = dy * 0.007;
      userYaw += dYaw;
      pitch = clamp(pitch + dPitch, MIN_PITCH, MAX_PITCH);
      velYaw = clamp(dYaw / pointerDt, -5.5, 5.5);
      velPitch = clamp(dPitch / pointerDt, -3.0, 3.0);
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDist !== null) camDist = clamp(camDist - (d - pinchDist) * 0.015, MIN_CAM_DIST, MAX_CAM_DIST);
      pinchDist = d;
    }
  });
  function onPointerFinish(e) {
    const wasSingle = activePointers.size === 1 && dragging;
    activePointers.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    holdActive = false;
    if (wasSingle && e.type === "pointerup" && !holdTriggered && Math.hypot(e.clientX - downPtrX, e.clientY - downPtrY) < 8) {
      handleTap(e.clientX, e.clientY);
    }
    if (activePointers.size === 1) {
      const rem = activePointers.values().next().value;
      lastPtrX = rem.x; lastPtrY = rem.y; lastPtrTime = performance.now();
      dragging = true; pinchDist = null;
    } else if (activePointers.size === 0) {
      dragging = false; holdTriggered = false; pinchDist = null;
      canvas.classList.remove("dragging");
    }
  }
  canvas.addEventListener("pointerup", onPointerFinish);
  canvas.addEventListener("pointercancel", onPointerFinish);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    camDist = clamp(camDist + (e.deltaY > 0 ? 0.42 : -0.42), MIN_CAM_DIST, MAX_CAM_DIST);
  }, { passive: false });

  // DeviceMotion Shake Effect -> Wish Shockwave + 4-Meteor Shower
  let lastShakeAt = 0;
  let lastAccX = null, lastAccY = null, lastAccZ = null;
  window.addEventListener("devicemotion", (e) => {
    const acc = e.accelerationIncludingGravity || e.acceleration;
    if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
    if (lastAccX !== null) {
      const delta = Math.abs(acc.x - lastAccX) + Math.abs(acc.y - lastAccY) + Math.abs(acc.z - lastAccZ);
      const nowMs = performance.now();
      if (delta > 16 && nowMs - lastShakeAt > 2400) {
        lastShakeAt = nowMs;
        spawnFlowerMagic();
        spawnLanternBurst(curCx, curCy, 5);
        triggerWishShockwave(curCx, curCy);
        spawnMeteorShower(4);
        if (navigator.vibrate) { try { navigator.vibrate(30); } catch (_) {} }
        showToast("✨ Kelopak & lentera terlepas!");
      }
    }
    lastAccX = acc.x; lastAccY = acc.y; lastAccZ = acc.z;
  }, { passive: true });

  // -------------------------------------------------------------------------
  // Boot Routes: ?to=<slug> (Permanent) or #g=<payload> (7-Day Temporary)
  // -------------------------------------------------------------------------
  function applyGiftConfig(cfg, isPermanent, expiresAt) {
    if (!cfg || typeof cfg !== "object") return;
    state.flower = validId(cfg.flower || cfg.f, FLOWER_META, DEFAULT_STATE.flower);
    state.arrangement = validId(cfg.arrangement || cfg.ar, ARRANGEMENT_META, DEFAULT_STATE.arrangement);
    state.addon = validId(cfg.addon || cfg.ad, ADDON_META, "ring");
    state.theme = validId(cfg.theme || cfg.t, THEME_META, DEFAULT_STATE.theme);
    state.color = validId(cfg.color || cfg.c, COLOR_META, "default");
    state.effect = validId(cfg.effect || cfg.e, EFFECT_META, "blood");
    const rawCam = cfg.camMode || cfg.cam;
    state.camMode = rawCam === "spin" ? "spin" : "orbit";
    state.recipient = clampText(cfg.recipient ?? cfg.r, 48);
    state.sender = clampText(cfg.sender ?? cfg.fr, 40);
    state.message = clampText(cfg.message ?? cfg.m, 220);
    state.word = clampText(cfg.word || cfg.w, 16).toUpperCase() || "CRIMSON";
    const rawMt = String(cfg.musicType || cfg.mt || "").trim().toLowerCase();
    const rawMs = String(cfg.musicSource || cfg.ms || "").trim();
    const rawMst = clamp(Math.floor(Number(cfg.musicStart ?? cfg.mst) || 0), 0, 3600);
    if (rawMt === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(rawMs)) {
      state.musicType = "youtube";
      state.musicSource = rawMs;
      state.musicStart = rawMst;
      state.audio = "youtube";
    } else if (rawMt === "url" && /^https:\/\//i.test(rawMs)) {
      state.musicType = "url";
      state.musicSource = rawMs;
      state.musicStart = rawMst;
      state.audio = "url";
    } else {
      const candidateTrack = cfg.audio || cfg.a || (rawMt === "preset" ? rawMs : "");
      state.audio = validId(candidateTrack, window.AudioStudio.TRACKS, DEFAULT_STATE.audio);
      state.musicType = state.audio === DEFAULT_STATE.audio ? "default" : "preset";
      state.musicSource = state.audio === DEFAULT_STATE.audio ? "default" : state.audio;
      state.musicStart = rawMst;
    }
    state.photoUrl = sanitizePhotoSource(cfg.photoUrl || cfg.ph || "");
    state.voiceUrl = sanitizeVoiceSource(cfg.voiceUrl || cfg.vn || "");
    state.pinQuestion = clampText(cfg.pinQuestion || cfg.pq, 80);
    const incomingPinHash = String(cfg.pinHash || cfg.phash || "").trim().toLowerCase();
    const legacyPlainPin = clampText(cfg.pinAnswer || cfg.pa, 32).trim();
    state.pinAnswer = "";
    if (/^sha256:[0-9a-f]{64}$/.test(incomingPinHash)) {
      state.pinHash = incomingPinHash;
    } else if (legacyPlainPin) {
      state.pinHash = "pending";
      sha256Hex("fo-pin-v1:" + legacyPlainPin.toLowerCase()).then((hex) => {
        state.pinHash = "sha256:" + hex;
        refreshGiftCurtainLocks();
      }).catch(() => { state.pinHash = ""; });
    } else {
      state.pinHash = "";
    }
    if (Array.isArray(cfg.trv) && cfg.trv.length === 3 && cfg.trv.every((x) => x && typeof x.q === "string" && /^sha256:[0-9a-f]{64}$/i.test(String(x.h || "")))) {
      state.lockMode = "trivia";
      state.trivia = cfg.trv.map((x) => ({ q: clampText(x.q, 90), h: String(x.h).toLowerCase() }));
      state.pinHash = "";
    } else {
      state.lockMode = "pin";
      state.trivia = [];
    }
    state.triviaScore = null;
    triviaStep = 0;
    triviaCorrectCount = 0;
    if (cfg.grp && typeof cfg.grp === "object" && Array.isArray(cfg.grp.contributions)) {
      state.groupData = {
        title: clampText(cfg.grp.title || "Buket Gabungan", 80),
        recipient: clampText(cfg.grp.recipient || "", 48),
        occasion: clampText(cfg.grp.occasion || "wisuda", 24),
        synthesis: cfg.grp.synthesis && typeof cfg.grp.synthesis === "object"
          ? {
              poetic_title: clampText(cfg.grp.synthesis.poetic_title, 72),
              synthesis: clampText(cfg.grp.synthesis.synthesis, 300),
              botanical_note: clampText(cfg.grp.synthesis.botanical_note, 160),
            }
          : null,
        contributions: cfg.grp.contributions.slice(0, 24).map((c) => ({
          name: clampText(c && c.name, 40) || "Sahabat",
          flower: validId(c && c.flower, FLOWER_META, "velvet_rose"),
          color: clampText(c && c.color, 32) || "default",
          word: clampText(c && c.word, 16) || "BLOOM",
          message: clampText(c && c.message, 160) || "",
        })),
      };
    } else {
      state.groupData = null;
    }
    const rawFm = cfg.fm || cfg.floriographyMeaning;
    if (rawFm && typeof rawFm === "object") {
      state.floriographyMeaning = {
        poetic_title: clampText(rawFm.pt || rawFm.poetic_title, 72),
        deep_meaning: clampText(rawFm.dm || rawFm.deep_meaning, 280),
        botanical_note: clampText(rawFm.bn || rawFm.botanical_note, 160),
        letter_opening: clampText(rawFm.letter_opening, 180),
      };
    } else {
      state.floriographyMeaning = null;
    }
    const ulVal = Number(cfg.unlockAt || cfg.ul);
    state.unlockAt = Number.isFinite(ulVal) && ulVal > 0 ? ulVal : null;
    state.signature = clampText(cfg.signature || cfg.sg, 240);
    const rawSc = Number(cfg.stemCount || cfg.sc);
    state.stemCount = [1, 3, 7, 12].includes(rawSc) ? rawSc : 1;
    const rawSec = cfg.secondaryFlower || cfg.sf;
    state.secondaryFlower = rawSec === "none" ? "none" : validId(rawSec, FLOWER_META, "none");
    state.filler = validId(cfg.filler || cfg.fl, FILLER_META, "none");
    state.wrapPaper = validId(cfg.wrapPaper || cfg.wp, WRAP_META, "velvet_maroon");
    state.ribbonColor = validId(cfg.ribbonColor || cfg.rc, RIBBON_COLOR_META, "gold");
    state.ribbonStyle = validId(cfg.ribbonStyle || cfg.rs, RIBBON_STYLE_META, "classic_bow");
    if (typeof cfg.dn === "string") {
      const p = cfg.dn.split(",").map(Number);
      state.dnaOpen = Number.isFinite(p[0]) ? clamp(p[0] / 100, 0.2, 1.0) : 1.0;
      state.dnaDroop = Number.isFinite(p[1]) ? clamp(p[1] / 100, 0.0, 1.0) : 0.5;
      state.dnaDensity = Number.isFinite(p[2]) ? clamp(p[2] / 100, 0.5, 1.5) : 1.0;
      state.dnaScale = Number.isFinite(p[3]) ? clamp(p[3] / 100, 0.65, 1.35) : 1.0;
    } else {
      state.dnaOpen = Number.isFinite(cfg.dnaOpen) ? clamp(cfg.dnaOpen, 0.2, 1.0) : 1.0;
      state.dnaDroop = Number.isFinite(cfg.dnaDroop) ? clamp(cfg.dnaDroop, 0.0, 1.0) : 0.5;
      state.dnaDensity = Number.isFinite(cfg.dnaDensity) ? clamp(cfg.dnaDensity, 0.5, 1.5) : 1.0;
      state.dnaScale = Number.isFinite(cfg.dnaScale) ? clamp(cfg.dnaScale, 0.65, 1.35) : 1.0;
    }
    if (typeof cfg.dt2 === "string" && cfg.dt2.includes(",")) {
      const [c1, c2] = cfg.dt2.split(",");
      state.dualTone = true;
      state.coreColor = /^[0-9a-f]{6}$/i.test(c1) ? `#${c1}` : "#1E0308";
      state.tipColor = /^[0-9a-f]{6}$/i.test(c2) ? `#${c2}` : "#FF2A55";
    } else {
      state.dualTone = Boolean(cfg.dualTone);
      state.coreColor = typeof cfg.coreColor === "string" && /^#[0-9a-f]{6}$/i.test(cfg.coreColor) ? cfg.coreColor : "#1E0308";
      state.tipColor = typeof cfg.tipColor === "string" && /^#[0-9a-f]{6}$/i.test(cfg.tipColor) ? cfg.tipColor : "#FF2A55";
    }
    state.world = cfg.wd === "land" || cfg.wd === "underwater" ? cfg.wd : (cfg.world === "land" || cfg.world === "underwater" ? cfg.world : "sky");
    const rawLg = cfg.lg || cfg.lang;
    state.lang = ["id", "en", "fr", "jp", "ar"].includes(rawLg) ? rawLg : "id";
    const rawCf = cfg.cf || cfg.cardFont;
    state.cardFont = ["serif", "italic", "clean"].includes(rawCf) ? rawCf : "serif";
    const rawCp = cfg.cp || cfg.cardPaper;
    state.cardPaper = ["ivory", "blush", "velvet", "gold"].includes(rawCp) ? rawCp : "ivory";
    const rawCs = cfg.cs || cfg.compSize;
    state.compSize = ["petite", "signature", "grand"].includes(rawCs) ? rawCs : "signature";
    state.bloomGain = Number.isFinite(Number(cfg.bg)) ? clamp(Number(cfg.bg) / 100, 0.5, 1.6) : 1.0;
    state.orbitSpeed = Number.isFinite(Number(cfg.os)) ? clamp(Number(cfg.os) / 100, 0.0, 2.0) : 1.0;
    applyLanguage(state.lang, false);
    const rawDt = cfg.craftedAt || cfg.dt || "";
    state.craftedAt = /^\d{4}-\d{2}-\d{2}$/.test(rawDt) ? rawDt : todayIsoDate();
    pinUnlocked = false;
    if (certCard) certCard.classList.add("hidden");
    if (btnCertToggle) btnCertToggle.classList.remove("active");

    inputRecipient.value = state.recipient;
    if (inputSender) inputSender.value = state.sender;
    inputMessage.value = state.message;
    if (inputWord) inputWord.value = state.word;
    if (inputMusicUrl) {
      inputMusicUrl.value = state.musicType === "youtube"
        ? `https://youtu.be/${state.musicSource}`
        : (state.musicType === "url" ? state.musicSource : "");
    }
    if (inputMusicStart) inputMusicStart.value = String(state.musicStart || 0);
    inputPinQuestion.value = state.pinQuestion;
    inputPinAnswer.value = "";
    inputUnlockAt.value = state.unlockAt
      ? new Date(state.unlockAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : "";
    loadSigPadFromState();
    syncMediaPreviews();

    rebuildGeometry(); rebuildThemeAssets(); resetEffects();
    if (state.musicType === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(state.musicSource)) {
      audio.setOnlineMusic("youtube", state.musicSource, state.musicStart, {
        autoPlay: false,
        label: `YouTube · ${state.musicSource}`,
        onError: () => showToast("Lagu YouTube tidak dapat dimuat — beralih ke audio cadangan"),
      });
    } else if (state.musicType === "url" && /^https:\/\//i.test(state.musicSource)) {
      const parsedGiftUrl = window.AudioStudio.parseOnlineMusicInput ? window.AudioStudio.parseOnlineMusicInput(state.musicSource) : null;
      audio.setOnlineMusic("url", state.musicSource, state.musicStart, {
        autoPlay: false,
        label: (parsedGiftUrl && parsedGiftUrl.ok && parsedGiftUrl.label) ? parsedGiftUrl.label : "Audio URL",
        onError: () => showToast("URL audio tidak dapat dimuat — beralih ke audio cadangan"),
      });
    } else {
      audio.selectTrack(state.audio, false);
      if (typeof audio.setMusicStart === "function") audio.setMusicStart(state.musicStart, false);
    }

    const expNum = Number(expiresAt);
    const resolvedPerm = Boolean(
      isPermanent ||
      !expiresAt ||
      (cfg && (cfg.is_permanent === true || cfg.permanent === true))
    );
    state.giftMode = true;
    state.permanent = resolvedPerm;
    state.expiresAt = resolvedPerm ? null : (Number.isFinite(expNum) && expNum > 0 ? expNum : null);
    if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
    giftReactions = Array.isArray(cfg.reactions) ? cfg.reactions : [];
    if (typeof renderGiftReactions === "function") renderGiftReactions();
    if (typeof updateDynamicOgClientMeta === "function") updateDynamicOgClientMeta();
    if (typeof saveCurrentGiftToConservatory === "function" && !isPreviewSession) saveCurrentGiftToConservatory();
    syncActiveUI(); updateShareOutputs();
    if (!state.permanent && state.expiresAt && Date.now() > state.expiresAt) {
      if (expiredCurtain) expiredCurtain.hidden = false;
      showExpiredScreen();
    } else {
      if (giftCurtain) giftCurtain.hidden = false;
      openGiftCurtain();
    }
  }

  async function initRoutes() {
    let hasRouteParam = false;
    try {
      renderStudioControls();
      if (inputWord) inputWord.value = state.word;
      syncActiveUI();
      syncMediaPreviews();
      updateShareOutputs();

      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash || "";
      const toSlug = params.get("to");
      const pathMatch = String(window.location.pathname || "").match(/^\/g\/([A-Za-z0-9_-]{5,16})\/?$/);
      const gardenPathMatch = String(window.location.pathname || "").match(/^\/garden\/([A-Za-z0-9_-]{5,16})\/?$/);
      const groupPathMatch = String(window.location.pathname || "").match(/^\/group\/([A-Za-z0-9_-]{5,16})\/?$/);
      const gardenId = (params.get("garden") || (gardenPathMatch ? gardenPathMatch[1] : "")).trim();
      const groupId = (params.get("group") || (groupPathMatch ? groupPathMatch[1] : "")).trim();
      const wishesParam = params.get("wishes") === "1";
      const shortId = (params.get("g") || (pathMatch ? pathMatch[1] : "")).trim();
      const isHashGift = hash.startsWith("#g=") && hash.length > 3;
      const isHashGarden = hash.startsWith("#garden=") && hash.length > 8;
      hasRouteParam = Boolean(toSlug || gardenId || groupId || wishesParam || shortId || isHashGift || isHashGarden);

      if (!hasRouteParam) {
        try {
          if (typeof restoreStudioDraft === "function") restoreStudioDraft();
        } catch (_) {}
        const isAdminParam = params.get("admin") === "odyssia";
        const modeParam = String(params.get("mode") || "").trim().toLowerCase();
        if (modeParam === "studio") {
          enterStudioMode();
        } else if (!isAdminParam) {
          enterLandingMode();
        }
        return;
      }

      if (toSlug) {
        if (!/^[a-z0-9-]{1,48}$/i.test(toSlug)) {
          showToast("Tautan preset tidak valid — membuka studio");
          return;
        }
        try {
          const res = await fetch("./presets.json", { cache: "no-store" });
          if (res.ok) {
            const presets = await res.json();
            if (presets && typeof presets === "object" && !Array.isArray(presets) && Object.prototype.hasOwnProperty.call(presets, toSlug)) {
              const entry = presets[toSlug];
              if (entry && typeof entry === "object" && !Array.isArray(entry)) {
                applyGiftConfig(entry, true, null);
                return;
              }
            }
          }
        } catch (_) {}
        showToast(`Preset "${clampText(toSlug, 24)}" tidak ditemukan`);
        return;
      }
      if (gardenId && /^[A-Za-z0-9_-]{5,16}$/.test(gardenId)) {
        const opened = await loadAndOpenGarden(gardenId, true);
        if (opened) return;
        enterLandingMode();
        return;
      }
      if (groupId && /^[A-Za-z0-9_-]{5,16}$/.test(groupId)) {
        const openedGrp = await loadAndOpenGroup(groupId, true);
        if (openedGrp) return;
        enterLandingMode();
        return;
      }
      if (wishesParam) {
        enterWishesMode();
        return;
      }
      if (shortId && /^[A-Za-z0-9_-]{5,16}$/.test(shortId)) {
        try {
          const res = await fetch(`/api/bouquet?id=${encodeURIComponent(shortId)}`, { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            if (data && data.ok && data.payload && typeof data.payload === "object") {
              const isPerm = Boolean(
                !data.expires_at ||
                data.is_permanent === true ||
                (data.payload && (data.payload.is_permanent === true || data.payload.permanent === true))
              );
              const expMs = !isPerm && data.expires_at ? Date.parse(data.expires_at) : null;
              activeGiftShortId = shortId;
              applyGiftConfig(data.payload, isPerm, Number.isFinite(expMs) ? expMs : null);
              if (params.get("direct") === "1") {
                setModalOpen(giftCurtain, false);
                document.body.classList.add("gift-opened");
                if (typeof setRoyalLetterOpen === "function") setRoyalLetterOpen(false);
                resize();
              }
              return;
            }
          } else if (res.status === 404) {
            console.error("[Florist Odyssia] GET /api/bouquet 404 — ID tidak ditemukan:", shortId);
            showToast("Tautan hadiah tidak ditemukan atau telah berakhir");
            enterLandingMode();
            return;
          } else {
            const errText = await res.text().catch(() => "");
            console.error("[Florist Odyssia] GET /api/bouquet gagal:", res.status, errText.slice(0, 240));
            showToast("Gagal memuat tautan hadiah");
            enterLandingMode();
            return;
          }
        } catch (err) {
          console.error("[Florist Odyssia] GET /api/bouquet network error:", err && err.message ? err.message : err);
          showToast("Gagal memuat tautan hadiah");
          enterLandingMode();
          return;
        }
      }

      if (isHashGift) {
        const dec = decodeGiftPayload(hash.slice(3));
        if (dec) {
          applyGiftConfig(dec, false, dec.x || null);
          if (params.get("direct") === "1") {
            setModalOpen(giftCurtain, false);
            setModalOpen(dedicationCard, true);
            document.body.classList.add("gift-opened");
            resize();
          }
        } else {
          showToast("Tautan hadiah tidak lengkap atau rusak");
          enterLandingMode();
        }
        return;
      }
      if (isHashGarden) {
        try {
          const decG = decodeGiftPayload(hash.slice(8));
          if (decG && decG.id && decG.partner_a && decG.partner_b) {
            enterGardenMode(decG, getClientWibDateStr());
            return;
          }
        } catch (_) {}
        enterLandingMode();
      }
    } catch (err) {
      console.error("Route init error:", err);
      if (hasRouteParam) showToast("Terjadi kendala memuat tautan — membuka studio");
      else enterLandingMode();
    }
  }

  // =========================================================================
  // Living World Backdrops (Land & Underwater — Sky untouched!),
  // 13 Flexible Moments, Haute Couture HD Modal, Live Card Preview & 5-Lang I18N
  // =========================================================================
  const WORLD_SEEDS = Array.from({ length: 48 }, (_, i) => ({
    x: Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1),
    y: Math.abs((Math.sin(i * 78.233 + 1.3) * 19341.123) % 1),
    r: 0.6 + Math.abs(Math.sin(i * 4.13)) * 1.4,
    sp: 0.18 + Math.abs(Math.cos(i * 3.7)) * 0.55,
    ph: i * 1.37,
  }));

  function drawLivingWorldBackdrop(tCtx, w, h, t, world) {
    if (world === "land") {
      // Nocturnal Velvet Garden — obsidian-emerald depth, moonlight mist, lantern floor reflection,
      // feathered botanical corner vignettes, champagne-gold fireflies & rose-gold twilight petals
      const g = tCtx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, "#03060a");
      g.addColorStop(0.42, "#061114");
      g.addColorStop(0.78, "#091815");
      g.addColorStop(1.0, "#030706");
      tCtx.fillStyle = g;
      tCtx.fillRect(0, 0, w, h);

      // Soft volumetric moonlight veil behind bouquet
      const ml = tCtx.createRadialGradient(w * 0.5, h * 0.36, w * 0.02, w * 0.5, h * 0.38, w * 0.52);
      ml.addColorStop(0.0, "rgba(110, 152, 132, 0.14)");
      ml.addColorStop(0.55, "rgba(38, 72, 62, 0.07)");
      ml.addColorStop(1.0, "rgba(0,0,0,0)");
      tCtx.fillStyle = ml;
      tCtx.fillRect(0, 0, w, h);

      // Warm amber-gold lantern reflection grounding bouquet base
      const fl = tCtx.createRadialGradient(w * 0.5, h * 0.80, w * 0.02, w * 0.5, h * 0.82, w * 0.44);
      fl.addColorStop(0.0, "rgba(218, 174, 96, 0.20)");
      fl.addColorStop(0.45, "rgba(136, 98, 48, 0.09)");
      fl.addColorStop(1.0, "rgba(0,0,0,0)");
      tCtx.fillStyle = fl;
      tCtx.fillRect(0, 0, w, h);

      // Feathered botanical corner vignette fronds (delicate editorial frame, no cartoon hills!)
      tCtx.save();
      tCtx.fillStyle = "rgba(3, 9, 8, 0.82)";
      for (let i = 0; i < 10; i++) {
        const right = i >= 5;
        const idx = i % 5;
        const bx = right ? w - idx * (w * 0.052) + 8 : idx * (w * 0.052) - 8;
        const sway = Math.sin(t * 0.65 + i * 1.1) * 7;
        const lh = h * (0.20 - idx * 0.022 + (i % 2) * 0.03);
        const dir = right ? -1 : 1;
        tCtx.beginPath();
        tCtx.moveTo(bx, h + 12);
        tCtx.quadraticCurveTo(bx + dir * 28 + sway * 0.6, h - lh * 0.52, bx + dir * 48 + sway, h - lh);
        tCtx.quadraticCurveTo(bx + dir * 10 + sway * 0.4, h - lh * 0.42, bx - dir * 16, h + 12);
        tCtx.closePath(); tCtx.fill();
      }

      // Soft bottom velvet vignette blending stem into darkness
      const vg = tCtx.createLinearGradient(0, h * 0.72, 0, h);
      vg.addColorStop(0.0, "rgba(0,0,0,0)");
      vg.addColorStop(1.0, "rgba(2, 6, 5, 0.86)");
      tCtx.fillStyle = vg;
      tCtx.fillRect(0, h * 0.72, w, h * 0.28);

      // 30 champagne-gold fireflies with multi-ring bokeh halos
      tCtx.globalCompositeOperation = "screen";
      for (let i = 0; i < 30; i++) {
        const s = WORLD_SEEDS[i % WORLD_SEEDS.length];
        const fx = ((s.x + Math.sin(t * 0.22 * s.sp + s.ph) * 0.065 + 1) % 1) * w;
        const fy = (0.14 + s.y * 0.70 + Math.cos(t * 0.30 * s.sp + s.ph) * 0.04) * h;
        const pulse = 0.16 + 0.84 * (0.5 + 0.5 * Math.sin(t * (1.25 + s.sp * 1.5) + s.ph));
        const r = 1.4 + s.r * 1.8;
        const halo = tCtx.createRadialGradient(fx, fy, 0, fx, fy, r * 5.2);
        halo.addColorStop(0.0, "rgba(255, 236, 178, " + (pulse * 0.88).toFixed(2) + ")");
        halo.addColorStop(0.28, "rgba(218, 174, 86, " + (pulse * 0.32).toFixed(2) + ")");
        halo.addColorStop(1.0, "rgba(0,0,0,0)");
        tCtx.fillStyle = halo;
        tCtx.beginPath(); tCtx.arc(fx, fy, r * 5.2, 0, TAU); tCtx.fill();
      }

      // 16 drifting rose-gold twilight petals
      tCtx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 16; i++) {
        const s = WORLD_SEEDS[(i + 12) % WORLD_SEEDS.length];
        const py = ((s.y + t * (0.018 + s.sp * 0.020)) % 1.1 - 0.05) * h;
        const px = ((s.x + Math.sin(t * 0.45 + s.ph) * 0.04 + 1) % 1) * w;
        tCtx.save();
        tCtx.translate(px, py);
        tCtx.rotate(t * 0.42 + s.ph);
        tCtx.fillStyle = "rgba(228, 148, 160, 0.24)";
        tCtx.beginPath(); tCtx.ellipse(0, 0, 4.6 + s.r * 2.0, 2.0 + s.r * 0.8, 0, 0, TAU); tCtx.fill();
        tCtx.restore();
      }
      tCtx.restore();
      return;
    }

    // Abyssal Velvet Biolume — sumptuous deep midnight-sapphire ocean so the 3D flower glows like a jewel
    const ug = tCtx.createLinearGradient(0, 0, 0, h);
    ug.addColorStop(0.0, "#020c16");
    ug.addColorStop(0.36, "#031626");
    ug.addColorStop(0.76, "#042032");
    ug.addColorStop(1.0, "#01070d");
    tCtx.fillStyle = ug;
    tCtx.fillRect(0, 0, w, h);

    // Delicate surface moonlight shimmer band at top
    const sg = tCtx.createRadialGradient(w * 0.5, -h * 0.1, w * 0.05, w * 0.5, h * 0.0, w * 0.58);
    sg.addColorStop(0.0, "rgba(104, 224, 236, 0.20)");
    sg.addColorStop(0.55, "rgba(24, 118, 152, 0.08)");
    sg.addColorStop(1.0, "rgba(0,0,0,0)");
    tCtx.fillStyle = sg;
    tCtx.fillRect(0, 0, w, h * 0.46);

    // Feathered volumetric caustic light curtain (7 soft sine-modulated shafts)
    tCtx.save();
    tCtx.globalCompositeOperation = "screen";
    for (let i = 0; i < 7; i++) {
      const bx = w * (0.10 + i * 0.135) + Math.sin(t * 0.24 + i * 1.3) * w * 0.04;
      const spread = w * (0.095 + (i % 3) * 0.022);
      const drift = w * 0.04 + Math.cos(t * 0.2 + i) * w * 0.02;
      const a = 0.048 + 0.032 * (0.5 + 0.5 * Math.sin(t * 0.52 + i * 1.6));
      const rg = tCtx.createLinearGradient(bx, 0, bx + drift, h * 0.88);
      rg.addColorStop(0.0, "rgba(96, 228, 240, " + a.toFixed(3) + ")");
      rg.addColorStop(0.52, "rgba(30, 148, 182, " + (a * 0.36).toFixed(3) + ")");
      rg.addColorStop(1.0, "rgba(0,0,0,0)");
      tCtx.fillStyle = rg;
      tCtx.beginPath();
      tCtx.moveTo(bx - spread * 0.28, 0);
      tCtx.lineTo(bx + spread * 0.28, 0);
      tCtx.lineTo(bx + spread + drift, h * 0.90);
      tCtx.lineTo(bx - spread * 0.55 + drift, h * 0.90);
      tCtx.closePath(); tCtx.fill();
    }

    // Subtle undulating abyssal floor caustic shimmer beneath stem
    const fg = tCtx.createRadialGradient(w * 0.5, h * 0.86, w * 0.03, w * 0.5, h * 0.86, w * 0.45);
    fg.addColorStop(0.0, "rgba(52, 200, 218, " + (0.09 + 0.03 * Math.sin(t * 1.1)).toFixed(3) + ")");
    fg.addColorStop(0.6, "rgba(16, 86, 118, 0.04)");
    fg.addColorStop(1.0, "rgba(0,0,0,0)");
    tCtx.fillStyle = fg;
    tCtx.fillRect(0, h * 0.65, w, h * 0.35);
    tCtx.restore();

    // 22 delicate refractive micro-bubbles with crescent specular highlight
    tCtx.save();
    for (let i = 0; i < 22; i++) {
      const s = WORLD_SEEDS[i % WORLD_SEEDS.length];
      const by = (1 - ((s.y + t * (0.022 + s.sp * 0.034)) % 1.06) + 0.03) * h;
      const bx = (s.x + Math.sin(t * 0.65 + s.ph) * 0.022) * w;
      const br = 2.0 + s.r * 3.0;
      const bg = tCtx.createRadialGradient(bx - br * 0.25, by - br * 0.25, br * 0.1, bx, by, br);
      bg.addColorStop(0.0, "rgba(210, 255, 255, 0.12)");
      bg.addColorStop(0.82, "rgba(54, 178, 212, 0.06)");
      bg.addColorStop(1.0, "rgba(148, 238, 250, 0.32)");
      tCtx.fillStyle = bg;
      tCtx.beginPath(); tCtx.arc(bx, by, br, 0, TAU); tCtx.fill();
      tCtx.strokeStyle = "rgba(176, 244, 255, 0.26)";
      tCtx.lineWidth = 0.75;
      tCtx.beginPath(); tCtx.arc(bx, by, br, 0, TAU); tCtx.stroke();
      tCtx.fillStyle = "rgba(235, 255, 255, 0.68)";
      tCtx.beginPath(); tCtx.arc(bx - br * 0.34, by - br * 0.34, Math.max(0.7, br * 0.18), 0, TAU); tCtx.fill();
    }

    // 30 pulsing cyan-sapphire bioluminescent plankton motes
    tCtx.globalCompositeOperation = "screen";
    for (let i = 0; i < 30; i++) {
      const s = WORLD_SEEDS[(i + 9) % WORLD_SEEDS.length];
      const px = ((s.x + Math.sin(t * 0.20 + s.ph * 1.1) * 0.045 + 1) % 1) * w;
      const py = (0.1 + s.y * 0.84 + Math.cos(t * 0.28 + s.ph) * 0.032) * h;
      const tw = 0.20 + 0.80 * (0.5 + 0.5 * Math.sin(t * (1.7 + s.sp) + s.ph));
      const pr = 1.1 + s.r * 1.2;
      const pg = tCtx.createRadialGradient(px, py, 0, px, py, pr * 4.2);
      pg.addColorStop(0.0, "rgba(92, 248, 236, " + (tw * 0.78).toFixed(2) + ")");
      pg.addColorStop(0.42, "rgba(32, 162, 224, " + (tw * 0.24).toFixed(2) + ")");
      pg.addColorStop(1.0, "rgba(0,0,0,0)");
      tCtx.fillStyle = pg;
      tCtx.beginPath(); tCtx.arc(px, py, pr * 4.2, 0, TAU); tCtx.fill();
    }
    tCtx.restore();
  }

  const EXTRA_MOMENTS = [
    {
      id: "self_love", emoji: "🕊️", name: "Self-Love", desc: "Untuk dirimu sendiri",
      flower: "silk_peonies", secondaryFlower: "babys_breath", stemCount: 7,
      arrangement: "bouquet", wrapPaper: "ivory_silk", ribbonColor: "blush",
      theme: "rose_gold_dawn", color: "default", effect: "petals", world: "land",
      word: "GRACE", audio: "rain_piano",
      greeting: "Terima kasih telah bertahan sejauh ini. Semoga hatimu selalu lembut, hangat, dan penuh cahaya.",
    },
    {
      id: "friendship", emoji: "🌻", name: "Persahabatan", desc: "Sunflowers & cahaya",
      flower: "golden_sunflower", secondaryFlower: "daisy_bouquet", stemCount: 7,
      arrangement: "bouquet", wrapPaper: "vintage_kraft", ribbonColor: "gold",
      theme: "golden_hour", color: "default", effect: "petals", world: "land",
      word: "WARMTH", audio: "music_box",
      greeting: "Untuk sahabat terbaik — terima kasih atas setiap tawa, cerita larut malam, dan dukungan tanpa syarat.",
    },
    {
      id: "royal_maison", emoji: "👑", name: "Royal Maison", desc: "Signature Maison de Sang",
      flower: "peony_higanbana", secondaryFlower: "velvet_rose", stemCount: 12,
      arrangement: "gift_box", wrapPaper: "obsidian_gold", ribbonColor: "gold",
      theme: "blood_moon", color: "default", effect: "blood", world: "sky",
      word: "MAISON", audio: "unethical",
      greeting: "Keanggunan abadi dari Maison de Sang — buket merah tua yang tak akan pernah layu.",
    },
  ];
  function getAllMomentCollections() {
    return (Array.isArray(HOLIDAY_COLLECTIONS) ? HOLIDAY_COLLECTIONS : []).concat(EXTRA_MOMENTS);
  }

  const HAUTE_COUTURE_EDITIONS = [
    { id: "starlit-roses", title: "Starlit Roses", badge: "Best Seller", price: "Rp25.000", img: "./haute/starlit-roses.jpg", desc: "Buket mawar berkilau dengan detail kelopak berlapis, pita satin, dan pencahayaan berkualitas sinematik Ultra-HD." },
    { id: "peony-bouquet", title: "Peony Bouquet", badge: "Limited", price: "Rp25.000", img: "./haute/peony-bouquet.jpg", desc: "Rangkaian peony merah muda dengan tekstur kertas lipat butik dan gerak lembut 60fps siap kirim Reels atau WhatsApp." },
    { id: "moonlit-sakura", title: "Moonlit Sakura", badge: "Poétique", price: "Rp25.000", img: "./haute/moonlit-sakura.jpg", desc: "Ranting sakura di bawah cahaya bulan perak dengan kelopak gugur halus dalam kualitas sinematik tajam." },
    { id: "lavender-mist", title: "Lavender Mist", badge: "Serenity", price: "Rp25.000", img: "./haute/lavender-mist.jpg", desc: "Buket lavender bercahaya ungu-indigo dengan nuansa tenang dan kilau pembungkus satin untuk hadiah bermakna." },
    { id: "opal-tulips", title: "Opal Tulips", badge: "Signature", price: "Rp25.000", img: "./haute/opal-tulips.jpg", desc: "Tulip opal iridescent dengan gradasi mutiara-persik hangat, cocok untuk ulang tahun, wisuda, dan perayaan spesial." },
    { id: "kokina-winter", title: "Kokina Winter", badge: "Holiday", price: "Rp25.000", img: "./haute/kokina-winter.jpg", desc: "Buket musim dingin merah-emas ikonik dengan detail daun runcing dan pendar cahaya hangat khas butik Eropa." },
  ];
  const HC_VOUCHERS = new Set(["ODYSSIA-VIP", "COUTURE2026", "MAISONVIP"]);
  let activeHcId = HAUTE_COUTURE_EDITIONS[0].id;
  let activeHcTier = "reel";
  let hcMotionPaused = false;

  function updateHcOrderHref() {
    if (!hcBtnOrder) return;
    const ed = HAUTE_COUTURE_EDITIONS.find((x) => x.id === activeHcId) || HAUTE_COUTURE_EDITIONS[0];
    const tierLabel = activeHcTier === "royal" ? "Royal Bespoke Suite (Rp50.000)" : "Couture Reel (Rp25.000)";
    const fm = getFlowerMeta(state.flower);
    const lines = [
      "Halo Florist Odyssia! Saya ingin memesan *Edisi Haute Couture (Video HD)*:",
      "• Edisi Couture: " + ed.title,
      "• Paket: " + tierLabel,
      "• Referensi Bunga 3D: " + fm.name,
      "• Dunia Latar: " + state.world,
      "• Penerima: " + ((state.recipient || "").trim() || "(belum diisi)"),
      "• Pesan: " + ((state.message || "").trim() || "(menyusul)"),
    ];
    hcBtnOrder.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  }
  function openHcModal(editionId) {
    const ed = HAUTE_COUTURE_EDITIONS.find((x) => x.id === editionId) || HAUTE_COUTURE_EDITIONS[0];
    activeHcId = ed.id;
    if (hcPreviewImg) hcPreviewImg.src = ed.img;
    if (hcModalTitle) hcModalTitle.textContent = ed.title;
    if (hcBadge) hcBadge.textContent = ed.badge + " · Kualitas Sinematik";
    if (hcDesc) hcDesc.textContent = ed.desc;
    if (hcDownloadPoster) {
      hcDownloadPoster.href = ed.img;
      hcDownloadPoster.download = "Florist-Odyssia-" + ed.id + ".jpg";
    }
    if (hcThumbs) hcThumbs.querySelectorAll(".hc-thumb-btn").forEach((b) => b.classList.toggle("active", b.dataset.hc === ed.id));
    updateHcOrderHref();
    if (hauteCoutureModal) {
      hauteCoutureModal.hidden = false;
      hauteCoutureModal.classList.remove("hidden");
    }
  }
  function closeHcModal() {
    if (hauteCoutureModal) {
      hauteCoutureModal.classList.add("hidden");
      hauteCoutureModal.hidden = true;
    }
  }
  if (hauteCoutureTrack) {
    hauteCoutureTrack.innerHTML = "";
    HAUTE_COUTURE_EDITIONS.forEach((ed) => {
      const card = document.createElement("button");
      card.type = "button"; card.className = "hc-card"; card.dataset.hc = ed.id;
      card.innerHTML = '<div class="hc-card-thumb"><img src="' + ed.img + '" alt="' + escapeHTML(ed.title) + '" loading="lazy" /><span class="hc-card-pill">HD</span></div><div class="hc-card-meta"><div class="hc-card-name">' + escapeHTML(ed.title) + '</div><div class="hc-card-price">' + ed.price + '</div></div>';
      card.addEventListener("click", () => openHcModal(ed.id));
      hauteCoutureTrack.appendChild(card);
    });
  }
  if (hcThumbs) {
    hcThumbs.innerHTML = "";
    HAUTE_COUTURE_EDITIONS.forEach((ed) => {
      const tb = document.createElement("button");
      tb.type = "button"; tb.className = "hc-thumb-btn"; tb.dataset.hc = ed.id;
      tb.innerHTML = '<img src="' + ed.img + '" alt="' + escapeHTML(ed.title) + '" loading="lazy" />';
      tb.addEventListener("click", () => openHcModal(ed.id));
      hcThumbs.appendChild(tb);
    });
  }
  if (btnHcClose) btnHcClose.addEventListener("click", closeHcModal);
  if (hauteCoutureModal) hauteCoutureModal.addEventListener("click", (e) => { if (e.target === hauteCoutureModal) closeHcModal(); });
  if (hcBtnPlayMotion) hcBtnPlayMotion.addEventListener("click", () => {
    hcMotionPaused = !hcMotionPaused;
    const frameEl = hcPreviewImg ? hcPreviewImg.closest(".hc-cinema-frame") : null;
    if (frameEl) frameEl.classList.toggle("is-paused", hcMotionPaused);
    hcBtnPlayMotion.textContent = hcMotionPaused ? "▶ HD Motion" : "❚❚ HD Motion";
  });
  if (hcTierGroup) hcTierGroup.querySelectorAll(".hc-tier-btn").forEach((b) => {
    b.addEventListener("click", () => {
      activeHcTier = b.dataset.tier === "royal" ? "royal" : "reel";
      hcTierGroup.querySelectorAll(".hc-tier-btn").forEach((x) => x.classList.toggle("active", x === b));
      updateHcOrderHref();
    });
  });
  if (hcBtnUnlock && hcVoucherInput) hcBtnUnlock.addEventListener("click", () => {
    const code = (hcVoucherInput.value || "").trim().toUpperCase();
    if (!hcUnlockMsg) return;
    if (HC_VOUCHERS.has(code)) {
      hcUnlockMsg.textContent = "✓ Akses VIP terbuka! Kamu dapat mengunduh Poster HD di bawah.";
      hcUnlockMsg.classList.remove("hidden", "is-err");
      if (hcDownloadPoster) hcDownloadPoster.classList.remove("hidden");
    } else {
      hcUnlockMsg.textContent = "Kode voucher belum valid. Gunakan kode VIP atau pesan via WhatsApp.";
      hcUnlockMsg.classList.remove("hidden");
      hcUnlockMsg.classList.add("is-err");
      if (hcDownloadPoster) hcDownloadPoster.classList.add("hidden");
    }
  });

  if (btnHeaderSend) btnHeaderSend.addEventListener("click", () => {
    if (typeof closeHeaderPopovers === "function") closeHeaderPopovers();
    const gwBanner = document.getElementById("gardenWhisperBanner");
    if (gwBanner) gwBanner.classList.add("hidden");
    switchTab("share");
    if (isMobile()) setSheetState("half");
    if (drawerBodyEl) drawerBodyEl.scrollTo({ top: 0, behavior: "smooth" });
  });

  if (worldThemeGrid) worldThemeGrid.querySelectorAll(".world-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.world = btn.dataset.world === "land" || btn.dataset.world === "underwater" ? btn.dataset.world : "sky";
      if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
      syncActiveUI(); updateShareOutputs();
      const labels = { sky: "Langit · Celestial Sky", land: "Darat · Enchanted Garden", underwater: "Underwater · Abyssal Biolume" };
      showToast("Dunia latar: " + labels[state.world]);
    });
  });

  const COMP_MAP = {
    petite: { scale: 0.84, stems: 1 },
    signature: { scale: 1.0, stems: 3 },
    grand: { scale: 1.18, stems: 7 },
  };
  if (compSizeGrid) compSizeGrid.querySelectorAll("[data-comp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = COMP_MAP[btn.dataset.comp] ? btn.dataset.comp : "signature";
      state.compSize = key;
      state.dnaScale = COMP_MAP[key].scale;
      if (state.arrangement === "bouquet" || state.arrangement === "vase") state.stemCount = COMP_MAP[key].stems;
      rebuildGeometry();
      syncActiveUI(); updateShareOutputs();
    });
  });

  if (sliderBloom) sliderBloom.addEventListener("input", () => {
    const pct = Number(sliderBloom.value);
    state.bloomGain = clamp(pct / 100, 0.5, 1.6);
    if (valBloom) valBloom.textContent = pct + "%";
    updateShareOutputs();
  });
  if (sliderOrbitSpeed) sliderOrbitSpeed.addEventListener("input", () => {
    const pct = Number(sliderOrbitSpeed.value);
    state.orbitSpeed = clamp(pct / 100, 0.0, 2.0);
    if (valOrbitSpeed) valOrbitSpeed.textContent = pct + "%";
    updateShareOutputs();
  });
  if (btnQuickPetalRain) btnQuickPetalRain.addEventListener("click", () => {
    state.effect = "petals";
    resetEffects();
    syncActiveUI(); updateShareOutputs();
    showToast("🌸 Hujan kelopak aktif");
  });
  if (btnQuickLantern) btnQuickLantern.addEventListener("click", () => {
    if (typeof spawnLanternBurst === "function") spawnLanternBurst(viewW * 0.45, viewH * 0.62, 8);
    showToast("🏮 Lentera harapan dilepaskan");
  });


  // Lightweight Pure-JS 5-Language i18n (ID | EN | FR | JP | AR RTL)
  var I18N = {
    id: {
      audio: "Audio", hideUi: "Hide UI", sendBouquet: "Kirim",
      lantern: "Lentera", record: "Rekam", pause: "Pause", replay: "Replay", replayShort: "Ulang",
      customize: "Kustomisasi", makeOwnFree: "Balas dengan Bunga (Gratis)", openRoyalLetter: "Buka Surat & Detail", closeLetter: "Lipat Surat",
      studioTitle: "Studio Kustomisasi", studioSub: "Maison de Sang · Atelier Botani",
      tabFlower: "Bunga", tabTheme: "Tema", tabMessage: "Pesan & Lagu", tabShare: "Kirim",
      hcSectionTitle: "Haute Couture · Edisi Video", hcPaidBadge: "Eksklusif",
      hcSectionSub: "Video berkualitas sinematik siap dikirim ke WhatsApp & IG Reels.",
      hcPerk1: "Video 60fps Kualitas Sinematik (Ultra-HD)", hcPerk2: "Custom Nama Penerima & Musik Pilihan",
      hcPerk3: "Tanpa Watermark · Koleksi Pribadi", hcPerk4: "Siap Dikirim ke WhatsApp & IG Reels",
      hcTierReel: "Couture Reel", hcTierRoyal: "Royal Bespoke Suite",
      hcVoucherPh: "Kode voucher (opsional)", hcUnlockBtn: "Buka", hcDownloadBtn: "Unduh Poster HD",
      hcOrderBtn: "Pesan Edisi Haute Couture",
      colModeMoments: "Momen & Hari Besar (13)", colModeBest: "Koleksi Terlaris (24)", hcTry3DBtn: "Coba Nuansa di Studio",
      holidaysTitle: "Koleksi Momen & Hari Besar (13)", seeAll: "Lihat Semua ›",
      bestsellersTitle: "Koleksi Terlaris · 1 Klik + Musik", flowersTitle: "Jenis Bunga 3D Klasik (24)",
      seeAllFlowers: "Lihat Semua (24) ›", florioKicker: "Filosofi Bunga", pairBtn: "Pasangkan",
      compSizeTitle: "Ukuran Rangkaian", vesselsTitle: "Wadah & Rangkaian (6)",
      worldTitle: "Tema Dunia Latar Hidup (3)",
      worldSky: "Langit", worldSkySub: "Celestial Sky", worldLand: "Darat", worldLandSub: "Enchanted Garden",
      worldWater: "Underwater", worldWaterSub: "Abyssal Biolume",
      fxDramaticTitle: "Kontrol Efek Dramatis", bloomLabel: "Intensitas Kilau / Bloom",
      orbitSpeedLabel: "Kecepatan Orbit 360°", petalRainBtn: "Hujan Kelopak", releaseLanternBtn: "Lepas Lentera",
      atmosTitle: "Atmosfer Sinematik (14 Tema)", cardPreviewTitle: "Kartu Ucapan & Teks Kelopak",
      paperColorTitle: "Warna Kertas Kartu", cardFontTitle: "Gaya Font Kartu",
      lblRecipient: "Nama Penerima", phRecipient: "Misal: Untuk Kamu",
      lblSender: "Nama Pengirim (Opsional)", phSender: "Misal: Odyssia / Florist Odyssia / Pengagum Rahasia",
      lblMessage: "Kartu Pesan / Kutipan", phMessage: "Tulis pesan hangat atau puisi singkat...",
      inspireBtn: "Inspirasi Kalimat", lblWord: "Teks / Kata Pembentuk Kelopak 3D",
      quotes: [
        "Tidak ada alasan khusus, aku hanya ingin kamu tahu betapa berharganya kehadiranmu.",
        "Terima kasih sudah menemani hari-hariku dengan tenang dan tanpa banyak tuntutan.",
        "Semoga malam ini membawa istirahat yang nyaman dan pagi esok terasa sedikit lebih ringan.",
        "Simpan bunga ini baik-baik—sebagai pengingat bahwa ada seseorang yang selalu mendoakanmu.",
      ],
      entranceTitle: "Abadikan Perasaan dalam Kelopak yang Tak Pernah Layu",
      entranceSub: "Susun rangkaian bunga 3D bersama melodi, rawat taman harian berdua, atau pilih edisi video Haute Couture.",
      doorStudioBadge: "Gratis · 3D Interaktif", doorStudioTitle: "Rangkai & Kirim Buket",
      doorStudioDesc: "Susun rangkaian bunga 3D bersama lagu, foto kenangan & tautan pribadi.",
      doorGardenBadge: "Taman Harian Pasangan", doorGardenTitle: "Taman Berdua",
      doorGardenDesc: "Tanam benih bunga bersama pasangan dan rawat setiap hari hingga mekar sempurna.",
      doorHauteBadge: "Kualitas Sinematik", doorHauteTitle: "Haute Couture",
      doorHauteDesc: "Galeri pratinjau video 60fps eksklusif & pemesanan rangkaian khusus.",
      doorConsBadge: "Arsip Pribadi", doorConsTitle: "Koleksiku",
      doorConsDesc: "Simpan kembali buket yang pernah diterima & taman berdua yang aktif dirawat.",
      doorGroupBadge: "Kolaborasi Grup", doorGroupTitle: "Buket Rame-Rame",
      doorGroupDesc: "Rangkai 1 buket bersama sahabat untuk Wisuda, Ulang Tahun & Perpisahan.",
      doorOracleBadge: "Story 9:16 · AI", doorOracleTitle: "Takdir Bunga Hari Ini",
      doorOracleDesc: "Tarik 1 kartu bunga 3D harian + refleksi AI & unduh Story IG/TikTok.",
      doorWishesBadge: "Lentera Publik 3D", doorWishesTitle: "Langit Harapan Publik",
      doorWishesDesc: "Sentuh lentera doa anonim di langit malam & ikut menerbangkan harapanmu.",
      doorComboBadge: "Galeri & Arsip", doorComboTitle: "Haute Couture & Koleksiku",
      doorComboDesc: "Video sinematik 60fps & arsip tersinkron Google (buket, grup, takdir & taman).",
      doorHauteBtn: "Haute Couture", doorConsBtn: "Koleksiku",
      loginGoogle: "Masuk Google", weeklyBloomPrefix: "Bunga Tema Minggu Ini:",
      menuWishes: "Langit Harapan", oracleTitle: "Takdir Bunga Hari Ini",
      oracleSaveStory: "Simpan Kartu Story (9:16)", oracleToStudio: "Rangkai Bunga Ini untuk Seseorang",
      gardenModalTitle: "Taman Berdua", gardenPlantBtn: "Tanam Benih Berdua", gardenAiBtn: "✨ Tafsirkan Benih",
      groupCreateTitle: "Buat Buket Rame-Rame", groupCreateBtn: "Buat Link Kolaborasi",
      consModalTitle: "Koleksi Buket Diterima", mmModalTitle: "Temukan Bunga Paling Bermakna",
      wishesTitle: "Langit Harapan", wishesSub: "Lentera Doa Anonim 3D", wishesLaunchBtn: "Terbangkan Lenteraku",
      wishComposeTitle: "Terbangkan Lentera Doamu", aiLetterToggle: "✨ Rangkai Kata",
      sommelierPill: "✨ Ceritakan Momen", matchmakerBtn: "Bantu Pilih", fillSampleBtn: "Isi Contoh",
    },
    en: {
      audio: "Audio", hideUi: "Hide UI", sendBouquet: "Send",
      lantern: "Lanterns", record: "Record", pause: "Pause", replay: "Replay", replayShort: "Replay",
      customize: "Customize", makeOwnFree: "Reply with Flowers (Free)", openRoyalLetter: "Open Letter & Details", closeLetter: "Close Letter",
      studioTitle: "Bespoke Studio", studioSub: "Maison de Sang · Botanical Atelier",
      tabFlower: "Florals", tabTheme: "World", tabMessage: "Card & Music", tabShare: "Send",
      hcSectionTitle: "Haute Couture · Video Edition", hcPaidBadge: "Exclusive",
      hcSectionSub: "Cinema-quality films ready for Reels & WhatsApp.",
      hcPerk1: "Cinema-Quality 60fps Video (Ultra-HD)", hcPerk2: "Custom Recipient Name & Curated Music",
      hcPerk3: "Watermark-Free Personal Keepsake", hcPerk4: "Ready to Share on WhatsApp & IG Reels",
      hcTierReel: "Couture Reel", hcTierRoyal: "Royal Bespoke Suite",
      hcVoucherPh: "Voucher code (optional)", hcUnlockBtn: "Unlock", hcDownloadBtn: "Download HD Poster",
      hcOrderBtn: "Order Haute Couture",
      colModeMoments: "Occasions (13)", colModeBest: "Bestsellers (24)", hcTry3DBtn: "Try Look in Studio",
      holidaysTitle: "Moments & Occasions (13)", seeAll: "See All ›",
      bestsellersTitle: "Bestsellers · 1-Click + Music", flowersTitle: "Classic 3D Botanicals (24)",
      seeAllFlowers: "See All (24) ›", florioKicker: "Floriography", pairBtn: "Pair",
      compSizeTitle: "Arrangement Size", vesselsTitle: "Vessels & Wraps (6)",
      worldTitle: "Living World Backdrops (3)",
      worldSky: "Sky", worldSkySub: "Celestial Sky", worldLand: "Garden", worldLandSub: "Enchanted Garden",
      worldWater: "Underwater", worldWaterSub: "Abyssal Biolume",
      fxDramaticTitle: "Dramatic FX Controls", bloomLabel: "Bloom / Glow Intensity",
      orbitSpeedLabel: "360° Orbit Speed", petalRainBtn: "Petal Rain", releaseLanternBtn: "Release Lantern",
      atmosTitle: "Cinematic Atmospheres (14)", cardPreviewTitle: "Greeting Card & Petal Word",
      paperColorTitle: "Card Paper Finish", cardFontTitle: "Typography Style",
      lblRecipient: "Recipient Name", phRecipient: "e.g., Dearest You",
      lblSender: "Sender Name (Optional)", phSender: "e.g., Secret Admirer",
      lblMessage: "Card Message / Note", phMessage: "Write a personal note...",
      inspireBtn: "Suggest a Note", lblWord: "Word / Text Woven Into 3D Petals",
      quotes: [
        "No occasion needed—I just wanted you to have something lovely waiting for you today.",
        "Thank you for being a steady, quiet kindness in my days.",
        "I hope tonight brings real rest, and that tomorrow feels a little lighter.",
        "Keep this close whenever you need a reminder that someone is cheering for you.",
      ],
      entranceTitle: "Keep What Matters in Petals That Never Fade",
      entranceSub: "Compose interactive 3D word-art bouquets with music, tend a daily garden together, or explore our Haute Couture films.",
      doorStudioBadge: "Free · 3D Interactive", doorStudioTitle: "Craft & Send Bouquet",
      doorStudioDesc: "Design an interactive 3D bouquet complete with melody, memory frame & private link.",
      doorGardenBadge: "Shared Daily Garden", doorGardenTitle: "Couple Garden",
      doorGardenDesc: "Plant a shared seed together and tend it with light every day as it blooms.",
      doorHauteBadge: "Cinema Quality", doorHauteTitle: "Haute Couture",
      doorHauteDesc: "Exclusive 60fps cinema-quality films & bespoke commissions.",
      doorConsBadge: "Private Archive", doorConsTitle: "My Collection",
      doorConsDesc: "Archive of received bouquets & active shared gardens you tend together.",
      doorGroupBadge: "Group Collab", doorGroupTitle: "Group Bouquet",
      doorGroupDesc: "Gather stems & notes from friends for graduations, birthdays & farewells.",
      doorOracleBadge: "Story 9:16 · AI", doorOracleTitle: "Daily Floral Oracle",
      doorOracleDesc: "Draw 1 daily 3D flower card with AI reflection & save a 9:16 Story.",
      doorWishesBadge: "Public 3D Lanterns", doorWishesTitle: "Sky of Wishes",
      doorWishesDesc: "Tap drifting anonymous wish lanterns & launch a warm prayer into the night sky.",
      doorComboBadge: "Gallery & Archive", doorComboTitle: "Haute Couture & Collection",
      doorComboDesc: "Cinema-grade 60fps films & Google-synced archive (gifts, groups, oracle & gardens).",
      doorHauteBtn: "Haute Couture", doorConsBtn: "My Collection",
      loginGoogle: "Sign in with Google", weeklyBloomPrefix: "Weekly Sanctuary Bloom:",
      menuWishes: "Sky of Wishes", oracleTitle: "Daily Floral Oracle",
      oracleSaveStory: "Save Story Card (9:16)", oracleToStudio: "Craft This Bloom for Someone",
      gardenModalTitle: "Couple Garden", gardenPlantBtn: "Plant Shared Seed", gardenAiBtn: "✨ Interpret Seed",
      groupCreateTitle: "Create Group Bouquet", groupCreateBtn: "Create Collab Link",
      consModalTitle: "My Botanical Archive", mmModalTitle: "Find the Right Bloom",
      wishesTitle: "Sky of Wishes", wishesSub: "Public 3D Wish Lanterns", wishesLaunchBtn: "Release My Lantern",
      wishComposeTitle: "Launch Your Wish Lantern", aiLetterToggle: "✨ Compose Note",
      sommelierPill: "✨ Share a Moment", matchmakerBtn: "Guide Me", fillSampleBtn: "Fill Sample",
    },
    fr: {
      audio: "Audio", hideUi: "Masquer", sendBouquet: "Offrir",
      lantern: "Lanternes", record: "Filmer", pause: "Pause", replay: "Revoir", replayShort: "Revoir",
      customize: "Atelier", makeOwnFree: "Offrir en Retour (Gratuit)", openRoyalLetter: "Ouvrir la Lettre", closeLetter: "Fermer",
      studioTitle: "Atelier Maison de Sang", studioSub: "Maison de Sang · Atelier Botanique",
      tabFlower: "Fleurs", tabTheme: "Univers", tabMessage: "Carte & Son", tabShare: "Offrir",
      hcSectionTitle: "Haute Couture · Édition Vidéo", hcPaidBadge: "Exclusif",
      hcSectionSub: "Films de qualité cinématographique prêts pour Reels & WhatsApp.",
      hcPerk1: "Qualité Cinématographique 60fps (Ultra-HD)", hcPerk2: "Nom Personnalisé & Musique Choisie",
      hcPerk3: "Sans Filigrane · Édition Privée", hcPerk4: "Format Idéal WhatsApp & IG Reels",
      hcTierReel: "Couture Reel", hcTierRoyal: "Suite Royale Sur-Mesure",
      hcVoucherPh: "Code privilège", hcUnlockBtn: "Ouvrir", hcDownloadBtn: "Télécharger l'Affiche HD",
      hcOrderBtn: "Commander Haute Couture",
      colModeMoments: "Moments (13)", colModeBest: "Coups de Cœur (24)", hcTry3DBtn: "Essayer en Studio",
      holidaysTitle: "Collections & Moments (13)", seeAll: "Tout voir ›",
      bestsellersTitle: "Coups de Cœur · 1 Clic", flowersTitle: "Fleurs 3D Classiques (24)",
      seeAllFlowers: "Tout voir (24) ›", florioKicker: "Langage des Fleurs", pairBtn: "Associer",
      compSizeTitle: "Taille du Bouquet", vesselsTitle: "Vases & Écrins (6)",
      worldTitle: "Décors Vivants (3)",
      worldSky: "Ciel", worldSkySub: "Voûte Céleste", worldLand: "Jardin", worldLandSub: "Jardin Enchanté",
      worldWater: "Abysses", worldWaterSub: "Bioluminescence",
      fxDramaticTitle: "Effets Cinématiques", bloomLabel: "Intensité Lumineuse / Bloom",
      orbitSpeedLabel: "Vitesse Orbite 360°", petalRainBtn: "Pluie de Pétales", releaseLanternBtn: "Lanterne",
      atmosTitle: "Atmosphères (14 Thèmes)", cardPreviewTitle: "Carte Parfumée & Mot",
      paperColorTitle: "Papier de la Carte", cardFontTitle: "Typographie",
      lblRecipient: "Destinataire", phRecipient: "ex., Pour Vous",
      lblSender: "Expéditeur (Optionnel)", phSender: "ex., Avec Tendresse",
      lblMessage: "Message Poétique", phMessage: "Écrivez quelques mots...",
      inspireBtn: "Idée de Mot", lblWord: "Mot Tissé dans les Pétales 3D",
      quotes: [
        "Sans occasion particulière—je voulais simplement vous laisser un peu de douceur aujourd'hui.",
        "Merci pour votre présence apaisante dans les jours ordinaires.",
        "Je vous souhaite une nuit paisible et un lendemain plus léger.",
      ],
      entranceTitle: "Éternisez vos Sentiments dans des Pétales de Lumière",
      entranceSub: "Composez un bouquet 3D poétique en musique, cultivez un jardin quotidien à deux ou commandez une édition Haute Couture.",
      doorStudioBadge: "Gratuit · 3D Interactif", doorStudioTitle: "Composer & Offrir",
      doorStudioDesc: "Créez un bouquet 3D interactif avec musique, Polaroid et lien cadeau.",
      doorGardenBadge: "Série Botanique à Deux", doorGardenTitle: "Jardin Partagé",
      doorGardenDesc: "Plantez une graine ensemble et arrosez-la de lumière chaque jour.",
      doorHauteBadge: "Rendu Vidéo Ultra-HD", doorHauteTitle: "Haute Couture",
      doorHauteDesc: "Galerie de vidéos 60fps exclusives et créations sur mesure.",
      doorConsBadge: "Mon Conservatoire", doorConsTitle: "Ma Collection",
      doorConsDesc: "Archive de vos bouquets reçus et de vos jardins partagés actifs.",
      doorGroupBadge: "Collectif", doorGroupTitle: "Bouquet de Groupe",
      doorGroupDesc: "Réunissez les fleurs & messages de vos proches pour fêter un grand moment.",
      doorOracleBadge: "Story 9:16 · IA", doorOracleTitle: "Oracle Floral du Jour",
      doorOracleDesc: "Tirez 1 carte florale 3D quotidienne avec réflexion IA & Story 9:16.",
      doorWishesBadge: "Lanternes 3D", doorWishesTitle: "Ciel des Vœux",
      doorWishesDesc: "Touchez les lanternes anonymes dérivantes & envoyez un vœu dans la nuit.",
      doorComboBadge: "Galerie & Archive", doorComboTitle: "Haute Couture & Collection",
      doorComboDesc: "Films 60fps exclusifs & archive synchronisée (bouquets, groupes, oracles).",
      doorHauteBtn: "Haute Couture", doorConsBtn: "Ma Collection",
      loginGoogle: "Connexion Google", weeklyBloomPrefix: "Fleur de la Semaine :",
      menuWishes: "Ciel des Vœux", oracleTitle: "Oracle Floral du Jour",
      oracleSaveStory: "Enregistrer la Story (9:16)", oracleToStudio: "Composer cette Fleur",
      gardenModalTitle: "Jardin Partagé", gardenPlantBtn: "Planter la Graine", gardenAiBtn: "✨ Interpréter",
      groupCreateTitle: "Créer un Bouquet Collectif", groupCreateBtn: "Créer le Lien",
      consModalTitle: "Ma Collection Botanique", mmModalTitle: "Trouver la Fleur Idéale",
      wishesTitle: "Ciel des Vœux", wishesSub: "Lanternes Anonymes 3D", wishesLaunchBtn: "Lancer ma Lanterne",
      wishComposeTitle: "Lancer un Vœu Anonyme", aiLetterToggle: "✨ Rédiger",
      sommelierPill: "✨ Raconter un Moment", matchmakerBtn: "Me Guider", fillSampleBtn: "Exemple",
    },
    jp: {
      audio: "音楽", hideUi: "UI非表示", sendBouquet: "贈る",
      lantern: "灯籠", record: "録画", pause: "停止", replay: "再生", replayShort: "再生",
      customize: "カスタマイズ", makeOwnFree: "お返しに花を贈る（無料）", openRoyalLetter: "手紙と詳細を開く", closeLetter: "閉じる",
      studioTitle: "アトリエ設定", studioSub: "Maison de Sang · ボタニカルアトリエ",
      tabFlower: "花", tabTheme: "世界", tabMessage: "手紙・音楽", tabShare: "贈る",
      hcSectionTitle: "オートクチュール・映像版", hcPaidBadge: "限定",
      hcSectionSub: "シネマ品質の映像をReelsやWhatsAppでお届けできます。",
      hcPerk1: "シネマ品質 60fps（Ultra-HD）", hcPerk2: "お名前＆専用BGMカスタマイズ",
      hcPerk3: "透かしなし・特別な贈り物", hcPerk4: "SNS・メッセージ送信対応",
      hcTierReel: "クチュール・リール", hcTierRoyal: "ロイヤル特別版",
      hcVoucherPh: "招待コード（任意）", hcUnlockBtn: "解除", hcDownloadBtn: "HDポスター保存",
      hcOrderBtn: "オートクチュールを注文",
      colModeMoments: "記念日 (13)", colModeBest: "人気作 (24)", hcTry3DBtn: "スタジオで試す",
      holidaysTitle: "季節・記念日コレクション (13)", seeAll: "すべて見る ›",
      bestsellersTitle: "人気コレクション · ワンクリック", flowersTitle: "3Dクラシック花材 (24)",
      seeAllFlowers: "すべて見る (24) ›", florioKicker: "花言葉", pairBtn: "合わせる",
      compSizeTitle: "サイズ", vesselsTitle: "花器・ラッピング (6)",
      worldTitle: "背景ワールド (3)",
      worldSky: "夜空", worldSkySub: "セレスティアル", worldLand: "庭園", worldLandSub: "幻想の庭",
      worldWater: "深海", worldWaterSub: "発光アクア",
      fxDramaticTitle: "演出エフェクト", bloomLabel: "光の強さ / Bloom",
      orbitSpeedLabel: "360°回転速度", petalRainBtn: "花びら吹雪", releaseLanternBtn: "灯籠を飛ばす",
      atmosTitle: "シネマティック空 (14)", cardPreviewTitle: "メッセージカード",
      paperColorTitle: "紙の質感", cardFontTitle: "書体",
      lblRecipient: "お相手の名前", phRecipient: "例：大切なあなたへ",
      lblSender: "差出人（任意）", phSender: "例：いつも見守る人",
      lblMessage: "メッセージ", phMessage: "心を込めた言葉を...",
      inspireBtn: "文例を提案", lblWord: "3Dの花びらを作る言葉",
      quotes: [
        "特別な理由はないけれど、今日あなたを思い浮かべてこの花を贈ります。",
        "いつも変わらずそばにいてくれる優しさに、心からありがとう。",
        "今夜はゆっくり休んで、明日が少しだけ軽い一日になりますように。",
      ],
      entranceTitle: "決して枯れない光の言葉の花びらに、想いを永遠に",
      entranceSub: "音楽とともに3D花束を紡ぐか、大切な人と毎日の庭を育てるか、オートクチュール映像をご覧ください。",
      doorStudioBadge: "無料・3Dインタラクティブ", doorStudioTitle: "花束を作って贈る",
      doorStudioDesc: "音楽・ポラロイド・秘密のメッセージ付きの3D花束を自由に制作。",
      doorGardenBadge: "カップルの育成記録", doorGardenTitle: "ふたりの庭園",
      doorGardenDesc: "一緒に種を植え、毎日光のしずくで育てて永遠の開花へ。",
      doorHauteBadge: "Ultra-HD 映像作品", doorHauteTitle: "オートクチュール",
      doorHauteDesc: "限定60fps高精細レンダリング映像とオーダーメイド制作。",
      doorConsBadge: "マイコレクション", doorConsTitle: "コレクション",
      doorConsDesc: "受け取った花束と育てている庭園のアーカイブ。",
      doorGroupBadge: "寄せ書き花束", doorGroupTitle: "グループ花束",
      doorGroupDesc: "卒業・誕生日・送別に、友達みんなで1輪とメッセージを寄せ合おう。",
      doorOracleBadge: "Story 9:16・AI", doorOracleTitle: "今日の運命の花",
      doorOracleDesc: "1日1枚の3D花カードとAIメッセージを引いて9:16 Storyを保存。",
      doorWishesBadge: "3D灯籠スカイ", doorWishesTitle: "願いの夜空",
      doorWishesDesc: "夜空に浮かぶ灯籠をタップして匿名の祈りを読み、自分の願いも飛ばそう。",
      doorComboBadge: "映像＆保管庫", doorComboTitle: "オートクチュール＆保管庫",
      doorComboDesc: "限定60fps映像とGoogle同期アーカイブ（花束・グループ・占い・庭園）。",
      doorHauteBtn: "オートクチュール", doorConsBtn: "コレクション",
      loginGoogle: "Googleログイン", weeklyBloomPrefix: "今週のテーマ花：",
      menuWishes: "願いの夜空", oracleTitle: "今日の運命の花",
      oracleSaveStory: "Storyカード保存 (9:16)", oracleToStudio: "この花を誰かに贈る",
      gardenModalTitle: "ふたりの庭園", gardenPlantBtn: "種を植える", gardenAiBtn: "✨ 花言葉を読む",
      groupCreateTitle: "グループ花束を作成", groupCreateBtn: "共有リンクを作成",
      consModalTitle: "マイボタニカル保管庫", mmModalTitle: "ぴったりの花を探す",
      wishesTitle: "願いの夜空", wishesSub: "3D匿名灯籠スカイ", wishesLaunchBtn: "灯籠を飛ばす",
      wishComposeTitle: "願いの灯籠を飛ばす", aiLetterToggle: "✨ AIで綴る",
      sommelierPill: "✨ 想いを話す", matchmakerBtn: "案内する", fillSampleBtn: "例文を入力",
    },
    ar: {
      audio: "صوت", hideUi: "إخفاء", sendBouquet: "إرسال",
      lantern: "فوانيس", record: "تسجيل", pause: "إيقاف", replay: "إعادة", replayShort: "إعادة",
      customize: "تخصيص", makeOwnFree: "أهدِ باقة بالمثل (مجاناً)", openRoyalLetter: "افتح الرسالة والتفاصيل", closeLetter: "إغلاق",
      studioTitle: "استوديو ميزون دو سانغ", studioSub: "ميزون دو سانغ · أتيليه نباتي",
      tabFlower: "الزهور", tabTheme: "العالم", tabMessage: "البطاقة والموسيقى", tabShare: "إرسال",
      hcSectionTitle: "هوت كوتور · إصدار الفيديو", hcPaidBadge: "حصري",
      hcSectionSub: "فيديو بجودة سينمائية جاهز للمشاركة عبر واتساب وريلز.",
      hcPerk1: "جودة سينمائية 60 إطاراً (Ultra-HD)", hcPerk2: "اسم مخصص وموسيقى مختارة",
      hcPerk3: "بدون علامة مائية · هدية خاصة", hcPerk4: "جاهز للإرسال عبر واتساب وإنستغرام",
      hcTierReel: "ريل الكوتور", hcTierRoyal: "الباقة الملكية الخاصة",
      hcVoucherPh: "رمز الدعوة (اختياري)", hcUnlockBtn: "فتح", hcDownloadBtn: "تحميل البوستر HD",
      hcOrderBtn: "اطلب هوت كوتور",
      colModeMoments: "المناسبات (13)", colModeBest: "الأكثر طلباً (24)", hcTry3DBtn: "جرّب التنسيق في الاستوديو",
      holidaysTitle: "مجموعات المناسبات (13)", seeAll: "عرض الكل ›",
      bestsellersTitle: "الأكثر طلباً · نقرة واحدة", flowersTitle: "زهور ثلاثية الأبعاد (24)",
      seeAllFlowers: "عرض الكل (24) ›", florioKicker: "فلسفة الزهور", pairBtn: "تنسيق",
      compSizeTitle: "حجم الباقة", vesselsTitle: "الأواني والتغليف (6)",
      worldTitle: "العوالم الحية (3)",
      worldSky: "السماء", worldSkySub: "سماء سماوية", worldLand: "الحديقة", worldLandSub: "حديقة مسحورة",
      worldWater: "الأعماق", worldWaterSub: "إضاءة بحرية",
      fxDramaticTitle: "التأثيرات السينمائية", bloomLabel: "شدة التوهج / Bloom",
      orbitSpeedLabel: "سرعة الدوران 360°", petalRainBtn: "مطر البتلات", releaseLanternBtn: "إطلاق فانوس",
      atmosTitle: "الأجواء السينمائية (14)", cardPreviewTitle: "بطاقة الإهداء",
      paperColorTitle: "لون الورق", cardFontTitle: "نمط الخط",
      lblRecipient: "اسم المستلم", phRecipient: "مثال: إلى من أحب",
      lblSender: "اسم المرسل (اختياري)", phSender: "مثال: مع كل الود",
      lblMessage: "رسالة البطاقة", phMessage: "اكتب رسالة دافئة...",
      inspireBtn: "اقتراح عبارة", lblWord: "الكلمة التي تشكّل البتلات ثلاثية الأبعاد",
      quotes: [
        "لا مناسبة معينة، أردت فقط أن أترك لك شيئاً لطيفاً يُسعد يومك.",
        "شكراً لوجودك الهادئ الذي يمنح الأيام العادية دفئاً خاصاً.",
        "أتمنى لك ليلة مريحة وغداً أخفّ وطمأنينةً على قلبك.",
      ],
      entranceTitle: "خلّد مشاعرك في بتلات مضيئة لا تذبل أبداً",
      entranceSub: "صمّم باقة ثلاثية الأبعاد مع الموسيقى، أو اعتنِ بحديقة يومية مع شريكك، أو اطلب إصدار هوت كوتور الحصري.",
      doorStudioBadge: "مجاني · تفاعلي 3D", doorStudioTitle: "تصميم وإرسال باقة",
      doorStudioDesc: "أنشئ باقة ثلاثية الأبعاد مع موسيقى وصورة بولارويد ورابط هدية.",
      doorGardenBadge: "سلسلة العناية الثنائية", doorGardenTitle: "حديقة الثنائي",
      doorGardenDesc: "ازرع بذرة مع شريكك واسقِها بالنور يومياً حتى الإزهار الأبدي.",
      doorHauteBadge: "فيديو Ultra-HD", doorHauteTitle: "هوت كوتور",
      doorHauteDesc: "معرض فيديوهات حصرية بدقة 60 إطاراً وطلبات خاصة.",
      doorConsBadge: "أرشيفي الخاص", doorConsTitle: "مجموعتي",
      doorConsDesc: "أرشيف الباقات المستلمة والحدائق الثنائية النشطة.",
      doorGroupBadge: "باقة جماعية", doorGroupTitle: "باقة الأصدقاء",
      doorGroupDesc: "اجمع زهرة ورسالة من كل صديق للتخرج أو أعياد الميلاد أو الوداع.",
      doorOracleBadge: "ستوري 9:16 · AI", doorOracleTitle: "زهرة اليوم",
      doorOracleDesc: "اسحب بطاقة زهرة 3D يومية مع تأمل AI واحفظ بطاقة ستوري 9:16.",
      doorWishesBadge: "فوانيس 3D عامة", doorWishesTitle: "سماء الأمنيات",
      doorWishesDesc: "المس الفوانيس المضيئة لقراءة أمنيات الزوار وأطلق أمنيتك في السماء.",
      doorComboBadge: "المعرض والأرشيف", doorComboTitle: "هوت كوتور ومجموعتي",
      doorComboDesc: "فيديوهات سينمائية 60fps وأرشيف متزامن مع Google لجميع ذكرياتك.",
      doorHauteBtn: "هوت كوتور", doorConsBtn: "مجموعتي",
      loginGoogle: "دخول Google", weeklyBloomPrefix: "زهرة الأسبوع:",
      menuWishes: "سماء الأمنيات", oracleTitle: "زهرة اليوم",
      oracleSaveStory: "حفظ بطاقة ستوري (9:16)", oracleToStudio: "أهدِ هذه الزهرة لشخص ما",
      gardenModalTitle: "حديقة الثنائي", gardenPlantBtn: "ازرع البذرة معاً", gardenAiBtn: "✨ تفسير البذرة",
      groupCreateTitle: "إنشاء باقة جماعية", groupCreateBtn: "إنشاء رابط المشاركة",
      consModalTitle: "أرشيف الزهور الخاص", mmModalTitle: "اختر الزهرة الأنسب",
      wishesTitle: "سماء الأمنيات", wishesSub: "فوانيس أمنيات 3D عامة", wishesLaunchBtn: "أطلق فانوسي",
      wishComposeTitle: "أطلق فانوس أمنيتك", aiLetterToggle: "✨ صياغة بالذكاء",
      sommelierPill: "✨ احكِ اللحظة", matchmakerBtn: "ساعدني", fillSampleBtn: "مثال جاهز",
    },
  };

  // Automatic Weekly Sanctuary Bloom Rotation (ISO-8601 week number)
  var WEEKLY_SANCTUARY_BLOOMS = [
    { name: "Starlit Crimson Rose", flower: "velvet_rose", color: "default", theme: "blood_moon", world: "sky", word: "STARLIT" },
    { name: "Blue Dandelion & Moonlight", flower: "blue_dandelion", color: "twilight_blue", theme: "midnight_starlight", world: "sky", word: "MOONLIGHT" },
    { name: "Opal Midnight Tulip", flower: "midnight_tulip", color: "midnight_violet", theme: "violet_dusk", world: "sky", word: "SERENITY" },
    { name: "Golden Sunflower & Dawn", flower: "golden_sunflower", color: "royal_gold", theme: "golden_hour", world: "land", word: "RADIANCE" },
    { name: "Moonlit Sakura", flower: "sakura", color: "blush_pink", theme: "sakura_night", world: "land", word: "CHERRY" },
    { name: "Sacred Biolume Lotus", flower: "sacred_lotus", color: "ivory_white", theme: "aurora_night", world: "underwater", word: "ETERNAL" },
    { name: "Celestial Moonlight Orchid", flower: "moonlight_orchid", color: "champagne_pearl", theme: "celestial_nebula", world: "sky", word: "GRACE" },
    { name: "Velvet Cathedral Peony", flower: "silk_peonies", color: "blood_maroon", theme: "candlelight_cathedral", world: "land", word: "DEVOTION" },
  ];
  function getISOWeekNumber(date = new Date()) {
    const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  }
  let remoteWeeklyBloomOverride = null;
  function getWeeklySanctuaryBloom() {
    const wk = getISOWeekNumber();
    if (remoteWeeklyBloomOverride && typeof remoteWeeklyBloomOverride === "object") {
      const ovIdx = Number(remoteWeeklyBloomOverride.index);
      if (Number.isInteger(ovIdx) && ovIdx >= 0 && ovIdx < WEEKLY_SANCTUARY_BLOOMS.length) {
        return Object.assign({ week: wk, isOverride: true, overrideIndex: ovIdx }, WEEKLY_SANCTUARY_BLOOMS[ovIdx]);
      }
      if (remoteWeeklyBloomOverride.name && remoteWeeklyBloomOverride.flower) {
        return Object.assign({ week: wk, isOverride: true, overrideIndex: -1 }, remoteWeeklyBloomOverride);
      }
    }
    return Object.assign({ week: wk, isOverride: false, overrideIndex: -1 }, WEEKLY_SANCTUARY_BLOOMS[(wk - 1) % WEEKLY_SANCTUARY_BLOOMS.length]);
  }
  async function loadRemoteSiteSettings() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("/api/bouquet?type=settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok && data.weeklyBloomOverride && typeof data.weeklyBloomOverride === "object") {
        remoteWeeklyBloomOverride = data.weeklyBloomOverride;
        updateWeeklyBloomBadges();
        if (landingMode && !state.giftMode && !state.recipient) {
          const wb = getWeeklySanctuaryBloom();
          state.flower = validId(wb.flower, FLOWER_META, DEFAULT_STATE.flower);
          state.color = validId(wb.color, COLOR_META, "default");
          state.theme = validId(wb.theme, THEME_META, DEFAULT_STATE.theme);
          state.world = wb.world || "sky";
          state.word = wb.word || "CRIMSON";
          if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
          rebuildGeometry();
          rebuildThemeAssets();
        }
      }
    } catch (_) {}
  }
  function updateWeeklyBloomBadges() {
    const wb = getWeeklySanctuaryBloom();
    const dict = I18N[state.lang] || I18N.id;
    const pref = dict.weeklyBloomPrefix || "Bunga Tema Minggu Ini:";
    const nameEl = document.getElementById("weeklyBloomName");
    if (nameEl) nameEl.textContent = wb.name;
    const wPill = document.getElementById("wishesWeeklyBadge");
    if (wPill) {
      wPill.textContent = `${pref} ${wb.name}`;
      wPill.classList.remove("hidden");
    }
  }

  var quoteIdx = 0;
  function applyLanguage(lang, save = true) {
    const safeLang = I18N[lang] ? lang : "id";
    state.lang = safeLang;
    const dict = I18N[safeLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k && dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      if (k && dict[k]) el.setAttribute("placeholder", dict[k]);
    });
    if (langSwitcher) langSwitcher.querySelectorAll(".lang-btn").forEach((el) => el.classList.toggle("active", el.dataset.lang === safeLang));
    if (landingLangSwitcher) landingLangSwitcher.querySelectorAll(".lang-btn").forEach((el) => el.classList.toggle("active", el.dataset.lang === safeLang));
    const isRtl = safeLang === "ar";
    [
      liveCardPreview, dedicationCard, giftCurtainCard, maisonEntrance, gardenHud,
      document.getElementById("oracleModal"),
      document.getElementById("groupCreateModal"),
      document.getElementById("groupHud"),
      document.getElementById("wishesHud"),
      document.getElementById("conservatoryModal"),
      document.getElementById("matchmakerModal"),
    ].forEach((c) => {
      if (c) c.setAttribute("dir", isRtl ? "rtl" : "ltr");
    });
    if (save) {
      try { localStorage.setItem("fo_lang_v1", safeLang); } catch (_) {}
      updateShareOutputs();
    }
    updateLiveCardPreview();
    updateWeeklyBloomBadges();
    if (typeof syncFloriographyI18n === "function") syncFloriographyI18n(safeLang);
  }
  if (langSwitcher) langSwitcher.querySelectorAll(".lang-btn").forEach((b) => {
    b.addEventListener("click", () => applyLanguage(b.dataset.lang, true));
  });
  if (landingLangSwitcher) landingLangSwitcher.querySelectorAll(".lang-btn").forEach((b) => {
    b.addEventListener("click", () => applyLanguage(b.dataset.lang, true));
  });

  function updateLiveCardPreview() {
    if (!liveCardPreview) return;
    liveCardPreview.classList.remove("paper-ivory", "paper-blush", "paper-velvet", "paper-gold", "font-serif", "font-italic", "font-clean");
    liveCardPreview.classList.add("paper-" + (state.cardPaper || "ivory"), "font-" + (state.cardFont || "serif"));
    const dict = I18N[state.lang] || I18N.id;
    const rec = (state.recipient || "").trim() || (state.lang === "ar" ? "إلى شخص مميز" : state.lang === "fr" ? "Pour Vous" : state.lang === "jp" ? "大切なあなたへ" : state.lang === "en" ? "For You" : "Untuk Kamu");
    const msg = (state.message || "").trim() || (dict.quotes ? dict.quotes[0] : "");
    const snd = (state.sender || "").trim() || (state.lang === "ar" ? "ميزون دو سانغ" : "Maison de Sang");
    if (lcpRecipient) lcpRecipient.textContent = rec;
    if (lcpMessage) lcpMessage.textContent = msg;
    if (lcpSender) lcpSender.textContent = "— " + snd;
    if (dedicationCard) {
      dedicationCard.classList.remove("paper-ivory", "paper-blush", "paper-velvet", "paper-gold", "font-serif", "font-italic", "font-clean");
      dedicationCard.classList.add("paper-" + (state.cardPaper || "ivory"), "font-" + (state.cardFont || "serif"));
    }
  }
  if (cardPaperGrid) cardPaperGrid.querySelectorAll("[data-paper]").forEach((b) => {
    b.addEventListener("click", () => { state.cardPaper = b.dataset.paper; syncActiveUI(); updateShareOutputs(); });
  });
  if (cardFontGrid) cardFontGrid.querySelectorAll("[data-font]").forEach((b) => {
    b.addEventListener("click", () => { state.cardFont = b.dataset.font; syncActiveUI(); updateShareOutputs(); });
  });
  if (btnInspireQuote) btnInspireQuote.addEventListener("click", () => {
    const dict = I18N[state.lang] || I18N.id;
    const list = dict.quotes || I18N.id.quotes;
    const q = list[quoteIdx % list.length];
    quoteIdx++;
    state.message = q;
    if (inputMessage) inputMessage.value = q;
    updateLiveCardPreview(); updateDedicationCard(); updateShareOutputs();
  });
  if (inputRecipient) inputRecipient.addEventListener("input", updateLiveCardPreview);
  if (inputSender) inputSender.addEventListener("input", updateLiveCardPreview);
  if (inputMessage) inputMessage.addEventListener("input", updateLiveCardPreview);

  try {
    const savedLang = localStorage.getItem("fo_lang_v1");
    if (savedLang && I18N[savedLang]) state.lang = savedLang;
  } catch (_) {}
  applyLanguage(state.lang, false);



  // Cross-Feature Integration: Live Recipe Bar, Collection Switch & Haute Couture -> 3D Studio
  function updateRecipeSummaryBar() {
    if (!recipeSummaryBar) return;
    const fm = getFlowerMeta(state.flower);
    const wIcon = state.world === "land" ? "🌿" : state.world === "underwater" ? "🌊" : "🌌";
    const wLbl = state.world === "land" ? "Darat" : state.world === "underwater" ? "Laut" : "Langit";
    if (rcpFlower) rcpFlower.textContent = fm.short || state.flower;
    if (rcpWorld) rcpWorld.textContent = wLbl;
    if (rcpAudio) {
      const audioShort = state.musicType === "youtube"
        ? "YouTube"
        : state.musicType === "url"
          ? "URL"
          : (audio.currentId === "lana_yb" ? "Lana" : (audio.currentId === "unethical" ? "Unethical" : audio.getTrackLabel().split(" ")[0]));
      rcpAudio.textContent = (audio.muted ? "🔇 " : "♪ ") + audioShort;
    }
    if (rcpCard) rcpCard.textContent = (state.recipient || "").trim() ? "💌 " + state.recipient.trim().slice(0, 10) : "✦ Kirim";
  }
  if (recipeSummaryBar) recipeSummaryBar.querySelectorAll("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.jumpTab);
      if (isMobile()) setSheetState("half");
    });
  });

  if (collectionModeSwitch) collectionModeSwitch.querySelectorAll("[data-col-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.colMode === "bestseller" ? "bestseller" : "holiday";
      collectionModeSwitch.querySelectorAll("[data-col-mode]").forEach((x) => {
        const on = x === btn;
        x.classList.toggle("active", on);
        x.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (holidaySectionWrap) holidaySectionWrap.classList.toggle("hidden", mode !== "holiday");
      if (bestsellerSectionWrap) bestsellerSectionWrap.classList.toggle("hidden", mode !== "bestseller");
      setTimeout(refreshAllScrollArrows, 40);
    });
  });

  const HC_3D_MAP = {
    "starlit-roses":   { flower: "velvet_rose",        arrangement: "bouquet", wrapPaper: "ivory_silk",    ribbonColor: "gold",    theme: "blood_moon",         world: "sky",        color: "default",    effect: "petals" },
    "peony-bouquet":   { flower: "silk_peonies",       arrangement: "bouquet", wrapPaper: "frosted",       ribbonColor: "blush",   theme: "rose_gold_dawn",     world: "land",       color: "blush_pink", effect: "petals" },
    "moonlit-sakura":  { flower: "sakura",             arrangement: "bouquet", wrapPaper: "lace_tulle",    ribbonColor: "ivory",   theme: "sakura_night",       world: "sky",        color: "blush_pink", effect: "petals" },
    "lavender-mist":   { flower: "lavender_sprigs",    arrangement: "bouquet", wrapPaper: "frosted",       ribbonColor: "midnight",theme: "violet_dusk",        world: "sky",        color: "default",    effect: "dew" },
    "opal-tulips":     { flower: "midnight_tulip",     arrangement: "bouquet", wrapPaper: "obsidian_gold", ribbonColor: "gold",    theme: "aurora_night",       world: "underwater", color: "default",    effect: "dew" },
    "kokina-winter":   { flower: "kokina_bouquet",     arrangement: "gift_box",wrapPaper: "velvet_maroon", ribbonColor: "gold",    theme: "candlelight_cathedral", world: "land",    color: "default",    effect: "blood" },
  };
  if (hcBtnTry3D) hcBtnTry3D.addEventListener("click", () => {
    const cfg = HC_3D_MAP[activeHcId];
    if (landingMode || gardenMode) enterStudioMode();
    if (cfg) {
      Object.assign(state, cfg);
      state.stemCount = cfg.arrangement === "bouquet" ? 7 : state.stemCount;
      rebuildGeometry(); rebuildThemeAssets(); resetEffects();
      simTime = Math.max(simTime, 3.2);
      syncActiveUI(); updateShareOutputs();
      showToast("✨ Nuansa " + activeHcId + " diterapkan ke Studio 3D");
    }
    closeHcModal();
  });


  // Global Error Boundary (never blank/crash on unexpected errors)
  window.addEventListener("error", (ev) => {
    console.error("Runtime error:", ev.message || ev.error);
  });
  window.addEventListener("unhandledrejection", (ev) => {
    console.error("Unhandled promise rejection:", ev.reason);
  });

  // -------------------------------------------------------------------------
  // Main Adaptive 60 / 90 / 120+ Hz Animation Loop (Smart LOD, Zero DPR Drop)
  // -------------------------------------------------------------------------
  let lastNow = performance.now(), hudAccum = 0, frameErrCount = 0;

  function frame(now) {
    try {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt, 0, 0.05);
    if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;

    const mob = isMobile();
    if (mob) {
      if (fpsSmooth < 22) smartLodStride = 2;
      else if (fpsSmooth > 34) smartLodStride = 1;
    } else {
      smartLodStride = 1;
    }
    const ambMax = mob ? 28 : ambient.length;
    const starCap = mob ? 160 : skyStars.length;

    if (heavyModalOpen && !(typeof mediaRecorder !== "undefined" && mediaRecorder && mediaRecorder.state === "recording")) {
      audio.update(dt);
      if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove("visible"); }
      if (now - lastThrottledRenderMs < 95) {
        requestAnimationFrame(frame);
        return;
      }
      lastThrottledRenderMs = now;
    }

    if (!paused && !heavyModalOpen) {
      simTime += dt;
      if (!dragging) {
        autoYaw += AUTO_YAW_SPEED * (Number.isFinite(state.orbitSpeed) ? state.orbitSpeed : 1.0) * dt;
        if (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002) {
          userYaw += velYaw * dt;
          pitch = clamp(pitch + velPitch * dt, MIN_PITCH, MAX_PITCH);
          const damp = Math.exp(-5.5 * dt);
          velYaw *= damp;
          velPitch *= damp;
        }
      }
      if (holdActive && !holdTriggered) {
        holdElapsed += dt;
        if (holdElapsed >= 1.5) {
          holdTriggered = true;
          holdActive = false;
          triggerWishShockwave(holdX, holdY);
        }
      }
      mistMoonX = (mistMoonX + dt * 20) % 240;
      mistFloorX = (mistFloorX - dt * 15) % 1280;
      if (mistFloorX < 0) mistFloorX += 1280;

      if (currentTheme.lightning) {
        lightTimer -= dt;
        if (lightTimer <= 0) { lightFlash = 0.85; lightSub = 0.24; lightTimer = 6.5 + Math.random() * 5.0; }
        if (lightFlash > 0) lightFlash = Math.max(0, lightFlash - dt * 2.4);
        if (lightSub > 0) { lightSub -= dt; if (lightSub <= 0) lightFlash = Math.max(lightFlash, 0.48); }
      } else lightFlash = 0;

      for (let i = 0; i < ambMax; i++) {
        const p = ambient[i]; p.phase += dt * (p.fg ? 1.8 : 1.2);
        p.x += (p.vx + Math.sin(p.phase) * p.amp) * dt; p.y += p.vy * dt;
        if (p.y > 1.03) { p.y = -0.03; p.x = Math.random() * 1.06; }
        if (p.x < -0.03) p.x = 1.03; else if (p.x > 1.04) p.x = -0.02;
      }
      for (let i = 0; i < pollenDust.length; i++) {
        const pd = pollenDust[i];
        pd.phase += dt * 1.15;
        pd.yFrac -= pd.speed * dt;
        if (pd.yFrac < -0.08) {
          pd.yFrac = 0.72 + Math.random() * 0.16;
          pd.xOff = (Math.random() - 0.5) * 0.52;
        }
      }
    }

    audio.update(dt);
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove("visible"); }

    const t = simTime;
    const fState = flower.update(t);
    if (!paused) updateEffects(t, dt, flower.dripWorld);

    const centered = uiHidden || state.giftMode || landingMode || gardenMode || groupMode || wishesMode || mob;
    let targetFrac = 0.50;
    if (!centered && studioDrawer) {
      const dRect = studioDrawer.getBoundingClientRect();
      const leftAreaW = dRect.width > 0 && dRect.left > 120 ? dRect.left : viewW;
      targetFrac = clamp((leftAreaW * 0.5) / Math.max(1, viewW), 0.28, 0.50);
    }
    curCxFrac += (targetFrac - curCxFrac) * Math.min(1, dt * 7);
    const scaleFit = Math.min(viewW / 1280, viewH / 800) * flower.camScale;
    let mobFovMul = 0.88;
    let deskFovMul = 1.02;
    let targetCy = viewH * 0.52;
    if (landingMode) {
      targetCy = viewH * (mob ? 0.44 : 0.48);
      mobFovMul = 0.94;
    } else if (groupMode) {
      targetCy = viewH * (mob ? 0.37 : 0.41);
      mobFovMul = 0.78;
      deskFovMul = 0.86;
    } else if (gardenMode) {
      const gBotEl = document.getElementById("gardenBottomControls");
      const dockH = (gBotEl && gBotEl.offsetHeight) ? gBotEl.offsetHeight : (mob ? 236 : 210);
      const topH = mob ? 76 : 74;
      const clearTop = topH;
      const clearBottom = Math.max(clearTop + 170, viewH - dockH - 12);
      targetCy = clamp((clearTop + clearBottom) * 0.50, viewH * 0.28, viewH * 0.44);
      mobFovMul = 0.72;
      deskFovMul = 0.84;
      const gHl = (activeGarden && typeof computeGardenHealth === "function")
        ? computeGardenHealth(activeGarden, activeGardenToday)
        : { state: "healthy" };
      if (!paused && activeGarden && gHl.state === "healthy") {
        const gStreak = Math.max(1, Number(activeGarden.streak_count) || 1);
        if (gStreak >= 14) {
          gardenEternalTimer += dt;
          if (gardenEternalTimer >= 5.5) {
            gardenEternalTimer = 0;
            spawnLanternBurst(curCx + (Math.random() - 0.5) * viewW * 0.34, curCy + viewH * 0.14, 2);
          }
        }
        if (gStreak >= 7) {
          gardenSparkTimer += dt;
          if (gardenSparkTimer >= (gStreak >= 21 ? 1.8 : 2.6) && typeof spawnStardustRipple === "function") {
            gardenSparkTimer = 0;
            spawnStardustRipple(curCx + (Math.random() - 0.5) * 160, curCy + (Math.random() - 0.5) * 110, false);
          }
        }
      }
      if (!paused && activeGarden) {
        for (let i = gardenPulseWaves.length - 1; i >= 0; i--) {
          gardenPulseWaves[i].age += dt;
          if (gardenPulseWaves[i].age >= 1.8) gardenPulseWaves.splice(i, 1);
        }
      }
    } else if (mob) {
      if (!uiHidden && !state.giftMode) {
        if (sheetState === "minimized") {
          targetCy = viewH * 0.46;
          mobFovMul = 0.92;
        } else if (sheetState === "half") {
          targetCy = viewH * 0.23;
          mobFovMul = 0.72;
        } else {
          targetCy = viewH * 0.14;
          mobFovMul = 0.56;
        }
      } else if (state.giftMode) {
        const cardOpen = dedicationCard && !dedicationCard.classList.contains("hidden") && !dedicationCard.classList.contains("collapsed");
        targetCy = viewH * 0.40;
        mobFovMul = cardOpen ? 0.76 : 0.86;
      }
    } else if (state.giftMode) {
      const cardOpen = dedicationCard && !dedicationCard.classList.contains("hidden") && !dedicationCard.classList.contains("collapsed");
      targetCy = viewH * 0.44;
    }
    const targetFov = 860 * Math.max(0.46, scaleFit * (mob ? mobFovMul : deskFovMul));
    curFov += (targetFov - curFov) * Math.min(1, dt * 8);
    curCx = viewW * curCxFrac;
    curCy += (targetCy - curCy) * Math.min(1, dt * 8);
    if (gardenMode) {
      const auraRingEl = document.getElementById("gardenAuraRing");
      if (auraRingEl) auraRingEl.style.top = `${Math.round(curCy)}px`;
    }

    // Smoothly steer camera yaw toward focused group contributor bloom when spotlighting
    if (groupMode && activeGroupFocusIdx >= 0 && typeof targetGroupYaw === "number") {
      const diff = Math.atan2(Math.sin(targetGroupYaw - autoYaw), Math.cos(targetGroupYaw - autoYaw));
      autoYaw += diff * Math.min(1, dt * 3.6);
      userYaw *= Math.exp(-3.2 * dt);
    }

    const totalYaw = autoYaw + userYaw;
    const roll = Math.sin(t * 1.1) * 0.032 * smoothstep(1.1, 3.0, t);
    buildRotMatrix(pitch, totalYaw, roll, rotM);
    if (state.camMode === "orbit") skyRotM.set(rotM);
    else buildRotMatrix(pitch, 0, roll, skyRotM);

    if (recCanvas && recCtx && recZbuf && recPreset && mediaRecorder && mediaRecorder.state === "recording") {
      const minInterval = 1000 / Math.max(24, recFps);
      if (now - recLastFrameMs >= minInterval - 2) {
        recLastFrameMs = now;
        const rw = recPreset.w, rh = recPreset.h;
        const recElapsed = Math.max(0, (now - recStartMs) / 1000);
        const recSimT = recElapsed <= recGrowthDur
          ? (recElapsed / Math.max(0.5, recGrowthDur)) * 5.2
          : 5.2 + (recElapsed - recGrowthDur);
        const recFState = flower.update(recSimT);
        const recCamEase = 1 - smoothstep(0, recGrowthDur * 0.85, recElapsed);
        const recStride = (mob && fpsSmooth < 24) ? 2 : 1;
        const hasCaptionData = Boolean(state.recipient.trim() || state.message.trim() || state.signature);
        const useVideoOverlay = videoShowCaption && hasCaptionData;
        renderSceneToTarget(recCtx, rw, rh, recZbuf, {
          t: recSimT, fState: recFState, cellW: 7, cellH: 9,
          fontSpec: '9px "JetBrains Mono", Consolas, "Courier New", monospace',
          cx: rw * 0.5, cy: useVideoOverlay ? rh * 0.43 : rh * 0.50,
          fov: recPreset.fov,
          camDistOverride: Math.max(MIN_CAM_DIST - 0.15, recPreset.camDist + 0.28 * recCamEase - audio.beatPulse * 0.12),
          curRotM: rotM, curSkyRotM: skyRotM, starCap, ambMax, stride: recStride,
          bakeWatermark: true, centerWatermark: true,
          watermarkScale: clamp(rh / 800, 1.0, 2.0),
          showRecipientCaption: !useVideoOverlay,
          showVideoOverlay: useVideoOverlay,
          videoOverlayAlpha: smoothstep(recGrowthDur * 0.45, recGrowthDur * 0.9, recElapsed),
          videoSigProgress: smoothstep(recGrowthDur * 0.65, recGrowthDur * 1.15, recElapsed),
        });
      }
    } else {
      renderSceneToTarget(ctx, viewW, viewH, liveZbuf, {
        t, fState, cellW: liveCellW, cellH: liveCellH, fontSpec: liveFontSpec,
        cx: curCx, cy: curCy, fov: curFov,
        camDistOverride: Math.max(MIN_CAM_DIST - 0.15, camDist - audio.beatPulse * 0.14),
        curRotM: rotM, curSkyRotM: skyRotM, starCap, ambMax, stride: smartLodStride,
        bakeWatermark: uiHidden || state.giftMode,
        centerWatermark: false, watermarkScale: 1.0,
        showRecipientCaption: false,
        showLiveFX: true,
        isLiveMobile: mob,
      });
    }

    drawVisualizer(miniVizCtx, miniViz.width, miniViz.height, audio.bars);
    drawVisualizer(drawerVizCtx, drawerViz.width, drawerViz.height, audio.bars);

    hudAccum += dt;
    if (hudAccum >= 0.24) {
      hudAccum = 0;
      if (state.giftMode && !state.permanent) updateCountdownBadge();
    }

    frameErrCount = 0;
      requestAnimationFrame(frame);
    } catch (err) {
      frameErrCount++;
      if (frameErrCount <= 3) console.error("Render frame error:", err);
      if (frameErrCount <= 10) {
          requestAnimationFrame(frame);
      } else {
        showToast("Animasi dijeda karena kendala grafis — muat ulang halaman");
      }
    }
  }

  // Header Pop-overs (Audio Volume & Menu ⋯)
  function closeHeaderPopovers() {
    if (audioPopover) setModalOpen(audioPopover, false);
    if (headerMenuPopover) setModalOpen(headerMenuPopover, false);
    if (authMenuPopover) setModalOpen(authMenuPopover, false);
    if (btnAudioPopover) btnAudioPopover.setAttribute("aria-expanded", "false");
    if (btnHeaderMenu) btnHeaderMenu.setAttribute("aria-expanded", "false");
    if (btnAuthProfile) btnAuthProfile.setAttribute("aria-expanded", "false");
  }
  if (btnAudioPopover && audioPopover) {
    btnAudioPopover.addEventListener("click", (e) => {
      e.stopPropagation();
      if (window.innerWidth <= 640) {
        closeHeaderPopovers();
        toggleMute();
        return;
      }
      const willOpen = audioPopover.classList.contains("hidden");
      closeHeaderPopovers();
      if (willOpen) {
        setModalOpen(audioPopover, true);
        btnAudioPopover.setAttribute("aria-expanded", "true");
      }
    });
  }
  if (btnHeaderMenu && headerMenuPopover) {
    btnHeaderMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = headerMenuPopover.classList.contains("hidden");
      closeHeaderPopovers();
      if (willOpen) {
        setModalOpen(headerMenuPopover, true);
        btnHeaderMenu.setAttribute("aria-expanded", "true");
      }
    });
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest(".header-popover-wrap")) closeHeaderPopovers();
  });
  [btnReset, btnPause, btnToggleUI, btnInstallApp].forEach((el) => {
    if (el) el.addEventListener("click", () => closeHeaderPopovers());
  });

  // Silent Local Draft Auto-Save (localStorage, never stores plaintext PIN!)
  let draftTimer = null;
  function clearStudioDraft() {
    if (draftTimer) { clearTimeout(draftTimer); draftTimer = null; }
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }
  function saveStudioDraftNow() {
    if (state.giftMode) return;
    try {
      const safePh = sanitizePhotoSource(state.photoUrl);
      const draft = {
        flower: state.flower, arrangement: state.arrangement, addon: state.addon,
        stemCount: state.stemCount, secondaryFlower: state.secondaryFlower, filler: state.filler,
        wrapPaper: state.wrapPaper, ribbonColor: state.ribbonColor, ribbonStyle: state.ribbonStyle,
        dnaOpen: state.dnaOpen, dnaDroop: state.dnaDroop, dnaDensity: state.dnaDensity, dnaScale: state.dnaScale,
        dualTone: state.dualTone, coreColor: state.coreColor, tipColor: state.tipColor,
        theme: state.theme, color: state.color, effect: state.effect, camMode: state.camMode,
        world: state.world, lang: state.lang, cardFont: state.cardFont, cardPaper: state.cardPaper,
        compSize: state.compSize, bloomGain: state.bloomGain, orbitSpeed: state.orbitSpeed,
        recipient: state.recipient, sender: state.sender, message: state.message, word: state.word,
        signature: state.signature, pinQuestion: state.pinQuestion, unlockAt: state.unlockAt,
        musicType: state.musicType, musicSource: state.musicSource, musicStart: state.musicStart,
        audio: state.audio === "custom" ? DEFAULT_STATE.audio : state.audio,
        photoUrl: safePh && safePh.length <= 24576 ? safePh : "",
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (_) {}
  }
  function scheduleDraftSave() {
    if (state.giftMode) return;
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(saveStudioDraftNow, 500);
  }
  function restoreStudioDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object") return false;
      state.flower = validId(d.flower, FLOWER_META, DEFAULT_STATE.flower);
      state.arrangement = validId(d.arrangement, ARRANGEMENT_META, DEFAULT_STATE.arrangement);
      state.addon = validId(d.addon, ADDON_META, DEFAULT_STATE.addon);
      state.theme = validId(d.theme, THEME_META, DEFAULT_STATE.theme);
      state.color = validId(d.color, COLOR_META, DEFAULT_STATE.color);
      state.effect = validId(d.effect, EFFECT_META, DEFAULT_STATE.effect);
      state.camMode = d.camMode === "spin" ? "spin" : "orbit";
      state.world = d.world === "land" || d.world === "underwater" ? d.world : "sky";
      state.lang = ["id", "en", "fr", "jp", "ar"].includes(d.lang) ? d.lang : "id";
      state.cardFont = ["serif", "italic", "clean"].includes(d.cardFont) ? d.cardFont : "serif";
      state.cardPaper = ["ivory", "blush", "velvet", "gold"].includes(d.cardPaper) ? d.cardPaper : "ivory";
      state.compSize = ["petite", "signature", "grand"].includes(d.compSize) ? d.compSize : "signature";
      state.bloomGain = Number.isFinite(d.bloomGain) ? clamp(d.bloomGain, 0.5, 1.6) : 1.0;
      state.orbitSpeed = Number.isFinite(d.orbitSpeed) ? clamp(d.orbitSpeed, 0.0, 2.0) : 1.0;
      state.stemCount = [1, 3, 7, 12].includes(Number(d.stemCount)) ? Number(d.stemCount) : 1;
      state.secondaryFlower = d.secondaryFlower === "none" ? "none" : validId(d.secondaryFlower, FLOWER_META, "none");
      state.filler = validId(d.filler, FILLER_META, "none");
      state.wrapPaper = validId(d.wrapPaper, WRAP_META, "velvet_maroon");
      state.ribbonColor = validId(d.ribbonColor, RIBBON_COLOR_META, "gold");
      state.ribbonStyle = validId(d.ribbonStyle, RIBBON_STYLE_META, "classic_bow");
      state.dnaOpen = Number.isFinite(d.dnaOpen) ? clamp(d.dnaOpen, 0.2, 1.0) : 1.0;
      state.dnaDroop = Number.isFinite(d.dnaDroop) ? clamp(d.dnaDroop, 0.0, 1.0) : 0.5;
      state.dnaDensity = Number.isFinite(d.dnaDensity) ? clamp(d.dnaDensity, 0.5, 1.5) : 1.0;
      state.dnaScale = Number.isFinite(d.dnaScale) ? clamp(d.dnaScale, 0.65, 1.35) : 1.0;
      state.dualTone = Boolean(d.dualTone);
      state.coreColor = typeof d.coreColor === "string" && /^#[0-9a-f]{6}$/i.test(d.coreColor) ? d.coreColor : "#1E0308";
      state.tipColor = typeof d.tipColor === "string" && /^#[0-9a-f]{6}$/i.test(d.tipColor) ? d.tipColor : "#FF2A55";
      state.recipient = clampText(d.recipient, 48);
      state.sender = clampText(d.sender, 40);
      state.message = clampText(d.message, 220);
      state.word = clampText(d.word, 16).toUpperCase() || "CRIMSON";
      state.signature = clampText(d.signature, 240);
      state.pinQuestion = clampText(d.pinQuestion, 80);
      state.unlockAt = Number.isFinite(Number(d.unlockAt)) && Number(d.unlockAt) > 0 ? Number(d.unlockAt) : null;
      state.photoUrl = sanitizePhotoSource(d.photoUrl || "");

      if (d.musicType === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(String(d.musicSource || ""))) {
        state.musicType = "youtube"; state.musicSource = String(d.musicSource);
        state.musicStart = clamp(Math.floor(Number(d.musicStart) || 0), 0, 3600); state.audio = "youtube";
        audio.setOnlineMusic("youtube", state.musicSource, state.musicStart, { autoPlay: false });
      } else if (d.musicType === "url" && /^https:\/\//i.test(String(d.musicSource || ""))) {
        state.musicType = "url"; state.musicSource = String(d.musicSource);
        state.musicStart = clamp(Math.floor(Number(d.musicStart) || 0), 0, 3600); state.audio = "url";
        audio.setOnlineMusic("url", state.musicSource, state.musicStart, { autoPlay: false });
      } else {
        state.audio = validId(d.audio, window.AudioStudio.TRACKS, DEFAULT_STATE.audio);
        state.musicType = state.audio === DEFAULT_STATE.audio ? "default" : "preset";
        state.musicSource = state.audio === DEFAULT_STATE.audio ? "default" : state.audio;
        state.musicStart = 0;
        audio.selectTrack(state.audio, false);
      }

      if (inputRecipient) inputRecipient.value = state.recipient;
      if (inputSender) inputSender.value = state.sender;
      if (inputMessage) inputMessage.value = state.message;
      if (inputWord) inputWord.value = state.word;
      if (inputPinQuestion) inputPinQuestion.value = state.pinQuestion;
      if (inputMusicUrl) inputMusicUrl.value = state.musicType === "youtube" ? `https://youtu.be/${state.musicSource}` : (state.musicType === "url" ? state.musicSource : "");
      if (inputMusicStart) inputMusicStart.value = String(state.musicStart || 0);
      if (inputUnlockAt) inputUnlockAt.value = state.unlockAt ? new Date(state.unlockAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
      applyLanguage(state.lang, false);
      loadSigPadFromState();
      syncMediaPreviews();
      rebuildGeometry(); rebuildThemeAssets(); resetEffects();
      syncActiveUI(); updateShareOutputs();
      showToast("✓ Racikan terakhir dipulihkan");
      return true;
    } catch (_) {
      return false;
    }
  }

  // Master Volume Sync (0%–100% + localStorage + Lana Del Rey / YouTube / URL Audio)
  const menuVolumeSlider = document.getElementById("menuVolumeSlider");
  const menuVolumeVal = document.getElementById("menuVolumeVal");
  function syncVolumeUI() {
    const pct = audio.muted ? 0 : Math.round((audio.getMasterVolume ? audio.getMasterVolume() : 1) * 100);
    if (headerVolumeSlider) headerVolumeSlider.value = String(pct);
    if (headerVolumeVal) headerVolumeVal.textContent = `${pct}%`;
    if (menuVolumeSlider) menuVolumeSlider.value = String(pct);
    if (menuVolumeVal) menuVolumeVal.textContent = `${pct}%`;
    if (drawerVolumeSlider) drawerVolumeSlider.value = String(pct);
    if (drawerVolumeVal) drawerVolumeVal.textContent = `${pct}%`;
    if (btnAudioPopover) btnAudioPopover.classList.toggle("is-muted", Boolean(audio.muted || pct === 0));
  }
  function handleMasterVolumeInput(el) {
    const pct = clamp(Math.round(Number(el.value) || 0), 0, 100);
    if (audio.setMasterVolume) audio.setMasterVolume(pct / 100);
    if (!audio.started && pct > 0) audio.startActiveMusic({ fadeIn: false });
    syncActiveUI();
  }
  if (headerVolumeSlider) headerVolumeSlider.addEventListener("input", () => handleMasterVolumeInput(headerVolumeSlider));
  if (menuVolumeSlider) menuVolumeSlider.addEventListener("input", () => handleMasterVolumeInput(menuVolumeSlider));
  if (drawerVolumeSlider) drawerVolumeSlider.addEventListener("input", () => handleMasterVolumeInput(drawerVolumeSlider));
  syncVolumeUI();

  // PWA Service Worker (Network-First) & Install App Button + iOS Safari Guide
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
  let deferredInstallPrompt = null;
  const isStandaloneApp = Boolean(
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true
  );
  const isIosSafari = /iPad|iPhone|iPod/.test(navigator.userAgent || "") && !window.MSStream;
  if (isIosSafari && !isStandaloneApp && btnInstallApp) setModalOpen(btnInstallApp, true);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandaloneApp && btnInstallApp) setModalOpen(btnInstallApp, true);
  });
  if (btnInstallApp) {
    btnInstallApp.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try {
          const choice = await deferredInstallPrompt.userChoice;
          if (choice && choice.outcome === "accepted") setModalOpen(btnInstallApp, false);
        } catch (_) {}
        deferredInstallPrompt = null;
      } else if (isIosSafari && iosInstallModal) {
        setModalOpen(iosInstallModal, true);
      }
    });
  }
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (btnInstallApp) setModalOpen(btnInstallApp, false);
    showToast("✦ Florist Odyssia berhasil dipasang sebagai Aplikasi!");
  });
  if (btnIosInstallClose) btnIosInstallClose.addEventListener("click", () => setModalOpen(iosInstallModal, false));
  if (iosInstallModal) iosInstallModal.addEventListener("click", (e) => { if (e.target === iosInstallModal) setModalOpen(iosInstallModal, false); });

  // =========================================================================
  // 7 Final-Polish Modules: Dynamic OG Client Sync, Reactions, My Conservatory,
  // Ambient Soundscape Toggle, Seasonal Spotlight, Floriography Matchmaker
  // =========================================================================
  const btnAmbientToggle = document.getElementById("btnAmbientToggle");
  const btnOpenConservatory = document.getElementById("btnOpenConservatory");
  const conservatoryModal = document.getElementById("conservatoryModal");
  const btnConservatoryClose = document.getElementById("btnConservatoryClose");
  const conservatoryList = document.getElementById("conservatoryList");
  const conservatoryEmpty = document.getElementById("conservatoryEmpty");

  const reactionBox = document.getElementById("reactionBox");
  const inputGiftReply = document.getElementById("inputGiftReply");
  const btnSendReaction = document.getElementById("btnSendReaction");
  const reactionStatus = document.getElementById("reactionStatus");
  const reactionSavedDisplay = document.getElementById("reactionSavedDisplay");

  const seasonalBadge = document.getElementById("seasonalBadge");
  const seasonalTitle = document.getElementById("seasonalTitle");
  const seasonalDesc = document.getElementById("seasonalDesc");
  const btnTrySeasonal = document.getElementById("btnTrySeasonal");

  const btnOpenMatchmaker = document.getElementById("btnOpenMatchmaker");
  const matchmakerModal = document.getElementById("matchmakerModal");
  const btnMatchmakerClose = document.getElementById("btnMatchmakerClose");
  const mmStep1 = document.getElementById("mmStep1");
  const mmStep2 = document.getElementById("mmStep2");
  const mmResult = document.getElementById("mmResult");
  const mmResultFlower = document.getElementById("mmResultFlower");
  const mmResultWhy = document.getElementById("mmResultWhy");
  const mmApplyBtn = document.getElementById("mmApplyBtn");
  const mmResetBtn = document.getElementById("mmResetBtn");

  // 1. Dynamic OG Metadata Client Sync
  function updateDynamicOgClientMeta() {
    const fm = getFlowerMeta(state.flower);
    const rec = state.recipient.trim() || "Kamu";
    const title = `Untuk ${rec} — Florist Odyssia`;
    const desc = state.sender.trim()
      ? `${state.sender.trim()} mengirimkan ${fm.name} 3D interaktif.`
      : `Hadiah ${fm.name} 3D interaktif dari Maison de Sang.`;
    document.title = title;
    const setMeta = (sel, val) => { const el = document.querySelector(sel); if (el) el.setAttribute("content", val); };
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', desc);
    if (activeGiftShortId) setMeta('meta[property="og:image"]', `${CANONICAL_ORIGIN}/api/og?id=${encodeURIComponent(activeGiftShortId)}`);
  }

  // 2. Ambient Soundscape Toggle (Pop-over Audio)
  function syncAmbientBtnUI() {
    if (!btnAmbientToggle) return;
    const on = Boolean(audio.isAmbientEnabled && audio.isAmbientEnabled());
    btnAmbientToggle.setAttribute("aria-pressed", String(on));
    btnAmbientToggle.textContent = on ? "🌌 Suara Alam: Aktif" : "🌌 Suara Alam: Off";
  }
  if (btnAmbientToggle) {
    btnAmbientToggle.addEventListener("click", () => {
      const next = !(audio.isAmbientEnabled && audio.isAmbientEnabled());
      if (audio.setAmbientSoundscape) audio.setAmbientSoundscape(next, state.world);
      syncAmbientBtnUI();
      showToast(next ? "✓ Suara alam diaktifkan" : "Suara alam dimatikan");
    });
  }
  syncAmbientBtnUI();

  // 3. Secret Reaction & Instant Reply (Supabase POST action=react)
  const REACT_LABELS = { terharu: "❤️ Terharu", bahagia: "🥹 Bahagia", simpan: "✨ Simpan di Hati" };
  function renderGiftReactions() {
    if (!reactionSavedDisplay) return;
    if (!Array.isArray(giftReactions) || giftReactions.length === 0) {
      reactionSavedDisplay.classList.add("hidden");
      reactionSavedDisplay.textContent = "";
      return;
    }
    const lines = giftReactions.slice(-4).map((r) => {
      const lbl = REACT_LABELS[r.reaction] || "✨ Reaksi";
      return r.reply ? `${lbl} — "${r.reply}"` : lbl;
    });
    reactionSavedDisplay.textContent = `Tersimpan:\n${lines.join("\n")}`;
    reactionSavedDisplay.classList.remove("hidden");
  }
  if (reactionBox) {
    reactionBox.querySelectorAll(".reaction-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        selectedReaction = pill.dataset.react || "";
        reactionBox.querySelectorAll(".reaction-pill").forEach((el) => el.classList.toggle("active", el === pill));
      });
    });
  }
  if (btnSendReaction) {
    btnSendReaction.addEventListener("click", async () => {
      if (!selectedReaction) { showToast("Pilih reaksi emosi terlebih dahulu"); return; }
      const reply = inputGiftReply ? inputGiftReply.value.trim().slice(0, 120) : "";
      btnSendReaction.disabled = true;
      btnSendReaction.textContent = "...";
      try {
        if (activeGiftShortId) {
          const res = await fetch("/api/bouquet", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "react", id: activeGiftShortId, reaction: selectedReaction, reply }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data && Array.isArray(data.reactions)) {
            giftReactions = data.reactions;
          } else {
            giftReactions = giftReactions.slice(-9).concat([{ reaction: selectedReaction, reply, at: new Date().toISOString() }]);
          }
        } else {
          giftReactions = giftReactions.slice(-9).concat([{ reaction: selectedReaction, reply, at: new Date().toISOString() }]);
        }
        renderGiftReactions();
        if (inputGiftReply) inputGiftReply.value = "";
        if (reactionStatus) {
          reactionStatus.textContent = "✓ Reaksi & balasan tersimpan";
          reactionStatus.classList.remove("hidden");
        }
        showToast("✓ Reaksi tersimpan!");
      } catch (_) {
        showToast("Gagal mengirim reaksi — coba lagi");
      } finally {
        btnSendReaction.disabled = false;
        btnSendReaction.textContent = "Kirim";
      }
    });
  }

  // 4. My Conservatory Archive (localStorage: odyssia_conservatory + odyssia_sent_bouquets)
  function loadConservatory() {
    try {
      const arr = JSON.parse(localStorage.getItem(CONSERVATORY_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function loadSentBouquets() {
    try {
      const arr = JSON.parse(localStorage.getItem(SENT_BOUQUETS_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveSentBouquet(entry) {
    if (!entry || !entry.url) return;
    try {
      const list = loadSentBouquets().filter((x) => x && x.url !== entry.url);
      list.unshift(entry);
      localStorage.setItem(SENT_BOUQUETS_KEY, JSON.stringify(list.slice(0, 30)));
      upsertCloudConservatoryItem("sent", entry.id || entry.url, {
        title: entry.title || "Buket 3D",
        sender: entry.recipient || "Seseorang",
        saved_date: entry.date || todayIsoDate(),
        url: entry.url,
        meta: { id: entry.id || "", recipient: entry.recipient || "", poeticTitle: entry.poeticTitle || "", meaning: entry.meaning || "" },
      });
    } catch (_) {}
    updateLandingConservatoryBadge();
  }
  function saveSelfLoveToConservatory(id, url) {
    try {
      const href = /^https:\/\//i.test(String(url || "")) ? String(url) : `${CANONICAL_ORIGIN}/g/${id}`;
      const list = loadConservatory().filter((item) => item && item.url !== href);
      const fm = getFlowerMeta(state.flower);
      const entry = {
        id: id || "",
        title: `Self-Love · ${fm.short || fm.name}`,
        poeticTitle: (state.floriographyMeaning && state.floriographyMeaning.poetic_title) || "Surat untuk Diri Sendiri",
        meaning: (state.floriographyMeaning && state.floriographyMeaning.botanical_note) || fm.meaning || "",
        sender: state.sender.trim() || "Diriku Sendiri",
        date: todayIsoDate(),
        url: href,
      };
      list.unshift(entry);
      localStorage.setItem(CONSERVATORY_KEY, JSON.stringify(list.slice(0, 30)));
      upsertCloudConservatoryItem("bouquet", entry.id || entry.url, {
        title: entry.title,
        sender: entry.sender,
        saved_date: entry.date,
        url: entry.url,
        meta: { id: entry.id, poeticTitle: entry.poeticTitle, meaning: entry.meaning, selfLove: true },
      });
      updateLandingConservatoryBadge();
    } catch (_) {}
  }

  function saveCurrentGiftToConservatory() {
    try {
      const href = activeGiftShortId ? `${CANONICAL_ORIGIN}/g/${activeGiftShortId}` : window.location.href;
      const list = loadConservatory().filter((item) => item && item.url !== href);
      const fm = getFlowerMeta(state.flower);
      const aiFm = state.floriographyMeaning;
      const entry = {
        id: activeGiftShortId || "",
        title: (aiFm && aiFm.poetic_title) || fm.short || fm.name,
        poeticTitle: (aiFm && aiFm.poetic_title) || "",
        meaning: (aiFm && aiFm.botanical_note) || fm.meaning || "",
        sender: state.sender.trim() || "Pengirim Rahasia",
        date: new Date().toISOString().slice(0, 10),
        url: href,
      };
      list.unshift(entry);
      localStorage.setItem(CONSERVATORY_KEY, JSON.stringify(list.slice(0, 30)));
      upsertCloudConservatoryItem("bouquet", entry.id || entry.url, {
        title: entry.title,
        sender: entry.sender,
        saved_date: entry.date,
        url: entry.url,
        meta: { id: entry.id, poeticTitle: entry.poeticTitle, meaning: entry.meaning },
      });
    } catch (_) {}
  }
  function renderConservatoryModal() {
    if (!conservatoryList || !conservatoryEmpty) return;
    conservatoryList.innerHTML = "";
    const gardens = loadGardenArchive();
    const list = loadConservatory();
    const sentList = loadSentBouquets();
    const groupList = loadLocalGroups();
    const oracleList = typeof loadOracleHistory === "function" ? loadOracleHistory() : [];
    const consGroupsWrap = document.getElementById("conservatoryGroupsWrap");
    const consGroupListEl = document.getElementById("conservatoryGroupList");
    const consOracleWrap = document.getElementById("conservatoryOracleWrap");
    const consOracleListEl = document.getElementById("conservatoryOracleList");
    if (consGroupsWrap && consGroupListEl) {
      consGroupListEl.innerHTML = "";
      consGroupsWrap.classList.toggle("hidden", groupList.length === 0);
      groupList.forEach((grp) => {
        const count = Array.isArray(grp.contributions) ? grp.contributions.length : 0;
        const row = document.createElement("div");
        row.className = "conservatory-item";
        const meta = document.createElement("div");
        meta.className = "cons-meta";
        const t = document.createElement("div");
        t.className = "cons-title";
        t.textContent = grp.title || `Buket ${grp.recipient || "Grup"}`;
        const s = document.createElement("div");
        s.className = "cons-sub";
        s.textContent = `Untuk ${grp.recipient || "Sahabat"} · ${count} kuntum${grp.is_delivered ? " · Terkirim" : ""}`;
        meta.appendChild(t); meta.appendChild(s);
        const acts = document.createElement("div");
        acts.className = "cons-actions";
        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "cons-open";
        openBtn.textContent = "Buka";
        openBtn.addEventListener("click", async () => {
          setModalOpen(conservatoryModal, false);
          await loadAndOpenGroup(grp.id, false);
        });
        acts.appendChild(openBtn);
        row.appendChild(meta); row.appendChild(acts);
        consGroupListEl.appendChild(row);
      });
    }
    if (consOracleWrap && consOracleListEl) {
      consOracleListEl.innerHTML = "";
      consOracleWrap.classList.toggle("hidden", oracleList.length === 0);
      oracleList.forEach((o) => {
        const row = document.createElement("div");
        row.className = "conservatory-item";
        const meta = document.createElement("div");
        meta.className = "cons-meta";
        const t = document.createElement("div");
        t.className = "cons-title";
        t.textContent = o.flowerName || "Bunga Takdir";
        const s = document.createElement("div");
        s.className = "cons-sub";
        s.textContent = `${o.date || ""} · ${o.energyWord || ""}`;
        meta.appendChild(t); meta.appendChild(s);
        const acts = document.createElement("div");
        acts.className = "cons-actions";
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "cons-open";
        useBtn.textContent = "Rangkai";
        useBtn.addEventListener("click", () => {
          setModalOpen(conservatoryModal, false);
          applyOracleToScene(o);
          enterStudioMode();
        });
        acts.appendChild(useBtn);
        row.appendChild(meta); row.appendChild(acts);
        consOracleListEl.appendChild(row);
      });
    }
    if (conservatoryGardensWrap && conservatoryGardenList) {
      conservatoryGardenList.innerHTML = "";
      conservatoryGardensWrap.classList.toggle("hidden", gardens.length === 0);
      gardens.forEach((g) => {
        const st = getGardenStage(g.streak_count || 1);
        const row = document.createElement("div");
        row.className = "conservatory-item";
        const meta = document.createElement("div");
        meta.className = "cons-meta";
        const t = document.createElement("div");
        t.className = "cons-title";
        t.textContent = `${g.partner_a} & ${g.partner_b}`;
        const s = document.createElement("div");
        s.className = "cons-sub";
        s.textContent = `Streak ${Math.max(1, Number(g.streak_count) || 1)} hari · ${st.name}`;
        meta.appendChild(t); meta.appendChild(s);

        const acts = document.createElement("div");
        acts.className = "cons-actions";
        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "cons-open";
        openBtn.textContent = "Rawat";
        openBtn.addEventListener("click", async () => {
          setModalOpen(conservatoryModal, false);
          await loadAndOpenGarden(g.id, false);
        });
        const del = document.createElement("button");
        del.type = "button";
        del.className = "cons-del";
        del.textContent = "✕";
        del.setAttribute("aria-label", "Hapus taman dari arsip");
        del.addEventListener("click", () => {
          removeGardenFromArchive(g.id);
          renderConservatoryModal();
          updateLandingConservatoryBadge();
        });
        acts.appendChild(openBtn); acts.appendChild(del);
        row.appendChild(meta); row.appendChild(acts);
        conservatoryGardenList.appendChild(row);
      });
    }
    if (conservatorySentWrap && conservatorySentList) {
      conservatorySentList.innerHTML = "";
      conservatorySentWrap.classList.toggle("hidden", sentList.length === 0);
      sentList.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className = "conservatory-item";
        const meta = document.createElement("div");
        meta.className = "cons-meta";
        const t = document.createElement("div");
        t.className = "cons-title";
        t.textContent = item.title || "Buket 3D";
        const s = document.createElement("div");
        s.className = "cons-sub";
        s.textContent = `Untuk ${item.recipient || "Seseorang"} · ${item.date || ""}`;
        meta.appendChild(t); meta.appendChild(s);
        if (item.meaning) {
          const dn = document.createElement("div");
          dn.className = "cons-diary-note";
          dn.textContent = item.meaning;
          meta.appendChild(dn);
        }

        const acts = document.createElement("div");
        acts.className = "cons-actions";
        const a = document.createElement("a");
        a.className = "cons-open";
        a.textContent = "Buka";
        a.href = /^https:\/\//i.test(String(item.url || "")) ? item.url : "/";
        const del = document.createElement("button");
        del.type = "button";
        del.className = "cons-del";
        del.textContent = "✕";
        del.setAttribute("aria-label", "Hapus buket terkirim");
        del.addEventListener("click", () => {
          const next = loadSentBouquets().filter((_, i) => i !== idx);
          try { localStorage.setItem(SENT_BOUQUETS_KEY, JSON.stringify(next)); } catch (_) {}
          deleteCloudConservatoryItem("sent", item.id || item.url);
          renderConservatoryModal();
          updateLandingConservatoryBadge();
        });
        acts.appendChild(a); acts.appendChild(del);
        row.appendChild(meta); row.appendChild(acts);
        conservatorySentList.appendChild(row);
      });
    }
    conservatoryEmpty.classList.toggle("hidden", list.length > 0 || gardens.length > 0 || sentList.length > 0 || groupList.length > 0 || oracleList.length > 0);
    list.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "conservatory-item";
      const meta = document.createElement("div");
      meta.className = "cons-meta";
      const t = document.createElement("div");
      t.className = "cons-title";
      t.textContent = item.title || "Buket 3D";
      const s = document.createElement("div");
      s.className = "cons-sub";
      s.textContent = `Dari ${item.sender || "Anonim"} · ${item.date || ""}`;
      meta.appendChild(t); meta.appendChild(s);
      if (item.meaning) {
        const dn = document.createElement("div");
        dn.className = "cons-diary-note";
        dn.textContent = item.meaning;
        meta.appendChild(dn);
      }

      const acts = document.createElement("div");
      acts.className = "cons-actions";
      const a = document.createElement("a");
      a.className = "cons-open";
      a.textContent = "Buka";
      const safeHref = /^https:\/\//i.test(String(item.url || "")) ? item.url : "/";
      a.href = safeHref;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "cons-del";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Hapus dari arsip");
      del.addEventListener("click", () => {
        const next = loadConservatory().filter((_, i) => i !== idx);
        try { localStorage.setItem(CONSERVATORY_KEY, JSON.stringify(next)); } catch (_) {}
        deleteCloudConservatoryItem("bouquet", item.id || item.url);
        renderConservatoryModal();
        updateLandingConservatoryBadge();
      });
      acts.appendChild(a); acts.appendChild(del);
      row.appendChild(meta); row.appendChild(acts);
      conservatoryList.appendChild(row);
    });
  }
  if (btnOpenConservatory) {
    btnOpenConservatory.addEventListener("click", () => {
      if (typeof closeHeaderPopovers === "function") closeHeaderPopovers();
    const gwBanner = document.getElementById("gardenWhisperBanner");
    if (gwBanner) gwBanner.classList.add("hidden");
      renderConservatoryModal();
      setModalOpen(conservatoryModal, true);
    });
  }
  if (btnConservatoryClose) btnConservatoryClose.addEventListener("click", () => setModalOpen(conservatoryModal, false));
  if (conservatoryModal) conservatoryModal.addEventListener("click", (e) => { if (e.target === conservatoryModal) setModalOpen(conservatoryModal, false); });

  // 5. Automatic Seasonal Spotlight (Calendar-Aware)
  function getActiveSeasonalEdition() {
    const now = new Date();
    const m = now.getMonth() + 1, d = now.getDate();
    if ((m === 12 && d >= 26) || (m === 1 && d <= 7)) {
      return { badge: "Edisi Tahun Baru", title: "Edisi Spesial Tahun Baru 2027", desc: "Kembang api emas lembut & bunga pembuka tahun.", flower: "midnight_tulip", theme: "aurora_night", world: "sky", word: "2027", greeting: "Selamat menyambut 2027—semoga tahun ini membawa kesehatan, kabar baik, dan hari-hari yang lebih tenang.", firework: true };
    }
    if (m === 2 && d >= 1 && d <= 16) {
      return { badge: "Edisi Valentine", title: "Crimson Velvet Valentine", desc: "Mawar merah tua & rasi bintang untuk orang tersayang.", flower: "velvet_rose", theme: "blood_moon", world: "sky", word: "LOVE", greeting: "Tidak perlu banyak alasan—aku hanya ingin bilang terima kasih sudah selalu ada.", firework: false };
    }
    if (m === 12 && d >= 15 && d <= 25) {
      return { badge: "Edisi Natal", title: "Winter Kokina & Gold", desc: "Rangkaian hangat merah-emas malam Natal.", flower: "kokina_bouquet", theme: "candlelight_cathedral", world: "land", word: "NOEL", greeting: "Selamat Natal. Semoga rumahmu selalu hangat, damai, dan dipenuhi tawa.", firework: false };
    }
    if (m === 12 && d >= 1 && d <= 14) {
      return { badge: "Edisi Hari Ibu", title: "Grace & Gratitude Peony", desc: "Peony lembut penuh syukur untuk sosok terkasih.", flower: "silk_peonies", theme: "rose_gold_dawn", world: "land", word: "GRACE", greeting: "Terima kasih atas kesabaran, doa, dan kasih yang tak pernah putus.", firework: false };
    }
    return { badge: "Kurasi Musiman", title: "Midnight Atelier Edition", desc: "Perpaduan Crimson Peony & lentera langit malam.", flower: "peony_higanbana", theme: "blood_moon", world: "sky", word: "CRIMSON", greeting: "Simpan bunga ini baik-baik—sebagai pengingat bahwa ada seseorang yang selalu mendoakanmu.", firework: true };
  }
  const activeSeasonal = getActiveSeasonalEdition();
  if (seasonalBadge) seasonalBadge.textContent = activeSeasonal.badge;
  if (seasonalTitle) seasonalTitle.textContent = activeSeasonal.title;
  if (seasonalDesc) seasonalDesc.textContent = activeSeasonal.desc;
  if (btnTrySeasonal) {
    btnTrySeasonal.addEventListener("click", () => {
      state.flower = validId(activeSeasonal.flower, FLOWER_META, DEFAULT_STATE.flower);
      state.theme = validId(activeSeasonal.theme, THEME_META, DEFAULT_STATE.theme);
      state.world = activeSeasonal.world;
      state.word = activeSeasonal.word;
      state.message = activeSeasonal.greeting;
      if (inputWord) inputWord.value = state.word;
      if (inputMessage) inputMessage.value = state.message;
      if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
      rebuildGeometry(); rebuildThemeAssets(); resetEffects();
      syncActiveUI(); updateShareOutputs();
      if (activeSeasonal.firework) {
        spawnFireworkBurst();
        setTimeout(() => spawnFireworkBurst(), 420);
      }
      spawnLanternBurst(curCx, curCy, 5);
      showToast(`✓ ${activeSeasonal.title} diterapkan`);
    });
  }

  // 6. Floriography Matchmaker (2-Step Guided Quiz)
  let mmWho = "", mmMood = "", mmRec = null;
  const MM_MAP = {
    "partner:love": { flower: "velvet_rose", word: "FOREVER", world: "sky", theme: "blood_moon", color: "default", why: "Mawar beludru merah tua melambangkan cinta mendalam yang tak pernah pudar di bawah langit malam." },
    "partner:sorry": { flower: "sacred_lotus", word: "PEACE", world: "underwater", theme: "aurora_night", color: "default", why: "Teratai suci di lautan bioluminesensi melambangkan ketulusan, penyesalan lembut, dan awal baru." },
    "friend:thanks": { flower: "sakura", word: "GRACE", world: "land", theme: "sakura_night", color: "blush_pink", why: "Sakura di taman malam memancarkan rasa syukur atas kehadiran sahabat yang selalu hangat." },
    "friend:celebrate": { flower: "stargazer_lily", word: "SHINE", world: "sky", theme: "rose_gold_dawn", color: "default", why: "Stargazer Lily melambangkan ambisi dan perayaan atas pencapaian luar biasa." },
    "family:thanks": { flower: "silk_peonies", word: "WARMTH", world: "land", theme: "rose_gold_dawn", color: "blush_pink", why: "Peony sutra adalah simbol kehormatan, kasih keluarga, dan terima kasih yang tulus." },
    "self:celebrate": { flower: "royal_iris", word: "BLOOM", world: "sky", theme: "violet_dusk", color: "default", why: "Royal Iris mengingatkan kekuatan, keteguhan, dan keindahan bertumbuh dengan caramu sendiri." },
  };
  function showMmStep(step) {
    if (mmStep1) mmStep1.classList.toggle("hidden", step !== 1);
    if (mmStep2) mmStep2.classList.toggle("hidden", step !== 2);
    if (mmResult) mmResult.classList.toggle("hidden", step !== 3);
    const metaEl = document.getElementById("mmResultMeta");
    const draftEl = document.getElementById("mmResultDraft");
    if (step !== 3) {
      if (metaEl) metaEl.classList.add("hidden");
      if (draftEl) draftEl.classList.add("hidden");
    }
  }
  if (btnOpenMatchmaker) {
    btnOpenMatchmaker.addEventListener("click", () => {
      mmWho = ""; mmMood = ""; mmRec = null;
      showMmStep(1);
      setModalOpen(matchmakerModal, true);
    });
  }
  if (btnMatchmakerClose) btnMatchmakerClose.addEventListener("click", () => setModalOpen(matchmakerModal, false));
  if (matchmakerModal) matchmakerModal.addEventListener("click", (e) => { if (e.target === matchmakerModal) setModalOpen(matchmakerModal, false); });
  if (mmStep1) mmStep1.querySelectorAll(".mm-choice").forEach((b) => {
    b.addEventListener("click", () => { mmWho = b.dataset.mmWho || "partner"; showMmStep(2); });
  });
  if (mmStep2) mmStep2.querySelectorAll(".mm-choice").forEach((b) => {
    b.addEventListener("click", () => {
      mmMood = b.dataset.mmMood || "love";
      mmRec = MM_MAP[`${mmWho}:${mmMood}`] || (mmMood === "celebrate" ? MM_MAP["friend:celebrate"] : (mmMood === "sorry" ? MM_MAP["partner:sorry"] : (mmMood === "thanks" ? MM_MAP["family:thanks"] : MM_MAP["partner:love"])));
      const fm = getFlowerMeta(mmRec.flower);
      if (mmResultFlower) mmResultFlower.textContent = fm.name;
      if (mmResultWhy) mmResultWhy.textContent = `${mmRec.why} (Kata kelopak: ${mmRec.word})`;
      showMmStep(3);
    });
  });
  if (mmResetBtn) mmResetBtn.addEventListener("click", () => showMmStep(1));
  if (mmApplyBtn) mmApplyBtn.addEventListener("click", () => {
    if (!mmRec) return;
    state.flower = validId(mmRec.flower, FLOWER_META, DEFAULT_STATE.flower);
    if (mmRec.secondaryFlower && mmRec.secondaryFlower !== "none") {
      state.secondaryFlower = validId(mmRec.secondaryFlower, FLOWER_META, "none");
      state.arrangement = "bouquet";
      if (state.stemCount < 3) state.stemCount = 3;
    }
    state.word = String(mmRec.word || "BLOOM").toUpperCase().slice(0, 14);
    state.world = ["sky", "land", "underwater"].includes(mmRec.world) ? mmRec.world : "sky";
    state.theme = validId(mmRec.theme, THEME_META, DEFAULT_STATE.theme);
    state.color = validId(mmRec.color, COLOR_META, "default");
    if (inputWord) { inputWord.value = state.word; inputWord.dataset.dirty = "1"; }
    if (mmRec.draftMessage) {
      state.message = String(mmRec.draftMessage).slice(0, 220);
      if (inputMessage) inputMessage.value = state.message;
      updateLiveCardPreview();
      updateDedicationCard();
    }
    if (mmRec.poetic_title || mmRec.reason || mmRec.botanical_note) {
      state.floriographyMeaning = {
        poetic_title: String(mmRec.poetic_title || getFlowerMeta(state.flower).name).slice(0, 72),
        deep_meaning: String(mmRec.reason || getFlowerMeta(state.flower).philosophy || "").slice(0, 280),
        botanical_note: String(mmRec.botanical_note || getFlowerMeta(state.flower).meaning || "").slice(0, 160),
        letter_opening: String(mmRec.draftMessage || "").slice(0, 180),
      };
      if (typeof renderFlorioAiBox === "function") renderFlorioAiBox();
    }
    if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
    rebuildGeometry(); rebuildThemeAssets(); resetEffects();
    syncActiveUI(); updateShareOutputs();
    setModalOpen(matchmakerModal, false);
    showToast("✦ Rekomendasi Atelier diterapkan");
  });

  // =========================================================================
  // 7. Royal Landing Page ("Maison Entrance") & Couple Botanical Streak
  // =========================================================================
  function getClientWibDateStr(offsetDays = 0) {
    return new Date(Date.now() + 7 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
  }

  function getGardenStage(streakRaw) {
    const s = Math.max(1, Number(streakRaw) || 1);
    if (s <= 2) return { stage: 1, name: "Benih & Kecambah", scalePct: 22, dnaScale: 0.46, dnaOpen: 0.12, stemHeightScale: 0.36, seedMound: true, goldSpark: false, eternal: false };
    if (s <= 6) return { stage: 2, name: "Tunas Remaja", scalePct: 52, dnaScale: 0.70, dnaOpen: 0.45, stemHeightScale: 0.64, seedMound: true, goldSpark: false, eternal: false };
    if (s <= 13) return { stage: 3, name: "Mekar Indah", scalePct: 84, dnaScale: 0.90, dnaOpen: 0.82, stemHeightScale: 0.88, seedMound: false, goldSpark: true, eternal: false };
    if (s <= 29) return { stage: 4, name: "Mekar Dewasa Abadi", scalePct: 100, dnaScale: 1.02, dnaOpen: 1.0, stemHeightScale: 1.0, seedMound: false, goldSpark: true, eternal: true };
    return { stage: 6, name: "Mekar Dewasa Abadi", scalePct: 100, dnaScale: 1.08, dnaOpen: 1.0, stemHeightScale: 1.02, seedMound: false, goldSpark: true, eternal: true };
  }

  function computeGardenHealth(garden, todayStr) {
    if (!garden) return { state: "healthy", wilt: 0, hoursSince: 0, pill: "🌿 Segar & Tumbuh", banner: "" };
    const today = todayStr || activeGardenToday || getClientWibDateStr();
    const meta = (garden.meta && typeof garden.meta === "object") ? garden.meta : {};
    let hours = 0;

    if (garden.last_watered_a === today || garden.last_watered_b === today) {
      hours = 0;
    } else {
      const explicitIso = garden.last_watered_at || meta.lastWateredAt || "";
      const explicitMs = explicitIso ? Date.parse(explicitIso) : NaN;
      if (Number.isFinite(explicitMs)) {
        hours = Math.max(0, (Date.now() - explicitMs) / 3600000);
      } else {
        const lastDate = [garden.last_watered_a, garden.last_watered_b]
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")))
          .sort()
          .pop();
        if (lastDate) {
          const dayDiff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${lastDate}T00:00:00Z`)) / 86400000);
          hours = Math.max(0, dayDiff * 24);
        } else {
          const fallbackIso = garden.updated_at || garden.created_at || "";
          const fbMs = fallbackIso ? Date.parse(fallbackIso) : NaN;
          hours = Number.isFinite(fbMs) ? Math.max(0, (Date.now() - fbMs) / 3600000) : 0;
        }
      }
    }

    if (hours >= 72) {
      return {
        state: "dead",
        wilt: 1.0,
        hoursSince: hours,
        pill: "💀 Tanaman Mati (3 Hari)",
        banner: "💀 Tanaman Mati (3 Hari Tidak Dirawat)",
      };
    }
    if (hours >= 24) {
      return {
        state: "wilted",
        wilt: 0.78,
        hoursSince: hours,
        pill: "🥀 Layu · Perlu Disiram",
        banner: "🥀 Tanaman mulai layu! Siram hari ini agar segar kembali.",
      };
    }
    return {
      state: "healthy",
      wilt: 0,
      hoursSince: hours,
      pill: "🌿 Segar & Tumbuh",
      banner: "",
    };
  }

  function ensureGardenMeta(g) {
    if (!g) return {};
    if (!g.meta || typeof g.meta !== "object" || Array.isArray(g.meta)) g.meta = {};
    const m = g.meta;
    const extra = (g.extra_data && typeof g.extra_data === "object" && !Array.isArray(g.extra_data)) ? g.extra_data : {};
    if (typeof g.anniversary_date === "string" && g.anniversary_date.trim() && !m.anniversary) {
      m.anniversary = g.anniversary_date.trim().slice(0, 10);
    }
    if (typeof g.capsule_7_msg === "string" && g.capsule_7_msg.length > 0 && !m.capsule7) {
      m.capsule7 = g.capsule_7_msg;
    }
    if (typeof g.capsule_30_msg === "string" && g.capsule_30_msg.length > 0 && !m.capsule30) {
      m.capsule30 = g.capsule_30_msg;
    }
    if (!m.music || typeof m.music !== "object") {
      if ((typeof g.music_type === "string" && g.music_type !== "default") || (typeof g.music_source === "string" && g.music_source.length > 0)) {
        m.music = {
          type: g.music_type || "default",
          source: g.music_source || "default",
          label: extra.musicLabel || g.music_source || "Lana Del Rey",
        };
      }
    }
    if (typeof g.shared_photo === "string" && g.shared_photo.length > 0 && !m.photo) {
      m.photo = g.shared_photo;
    }
    if (Array.isArray(g.memory_logs) && g.memory_logs.length > 0 && (!Array.isArray(m.notes) || m.notes.length === 0)) {
      m.notes = g.memory_logs;
    }
    if (g.last_pulse_at && !m.lastLovePulse) {
      m.lastLovePulse = {
        by: g.last_pulse_by === g.partner_b ? "b" : "a",
        name: g.last_pulse_by || "",
        at: g.last_pulse_at,
      };
    }
    if (g.shield_count !== undefined && g.shield_count !== null && g.shield_count !== "" && Number.isFinite(Number(g.shield_count))) {
      m.shields = Math.max(0, Math.min(3, Number(g.shield_count)));
    } else if (m.shields === undefined || m.shields === null || m.shields === "" || !Number.isFinite(Number(m.shields))) {
      m.shields = 1;
    }
    if (extra.shieldUsedAt && !m.shieldUsedAt) m.shieldUsedAt = extra.shieldUsedAt;
    return m;
  }

  function spawnLovePulseWaves(count = 1) {
    for (let i = 0; i < count; i++) {
      gardenPulseWaves.push({ age: -i * 0.22, x: curCx, y: curCy - viewH * 0.02 });
    }
  }

  function triggerCoupleHarmonyFX() {
    spawnLovePulseWaves(3);
    if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
    if (typeof spawnLanternBurst === "function") spawnLanternBurst(curCx, curCy + viewH * 0.1, 9);
    if (typeof spawnFireworkBurst === "function") spawnFireworkBurst(curCx, curCy - viewH * 0.16);
    if (audio.playWaxSealSfx) audio.playWaxSealSfx();
  }

  function drawGardenAtmosphereFX(tCtx, w, h, cx, cy, t) {
    const g = activeGarden;
    if (!g) return;
    const today = activeGardenToday || getClientWibDateStr();
    const streak = Math.max(1, Number(g.streak_count) || 1);
    const st = getGardenStage(streak);
    const hl = computeGardenHealth(g, today);
    const doneA = g.last_watered_a === today;
    const doneB = g.last_watered_b === today;
    const minDim = Math.min(w, h);
    const baseR = minDim * 0.25;

    tCtx.save();
    tCtx.globalCompositeOperation = "screen";

    if (hl.state === "dead") {
      // Muted dry ash ring only — zero sparkles or happy aura
      tCtx.strokeStyle = "rgba(130, 114, 106, 0.22)";
      tCtx.lineWidth = 1.4;
      tCtx.beginPath();
      tCtx.arc(cx, cy, baseR * 0.94, 0, TAU);
      tCtx.stroke();
      tCtx.restore();
      return;
    }

    if (hl.state === "wilted") {
      // Dim amber warning halo — no bright fireflies or crowns
      const wg = tCtx.createRadialGradient(cx, cy, 4, cx, cy, baseR * 1.12);
      wg.addColorStop(0, "rgba(168, 114, 58, 0.16)");
      wg.addColorStop(1, "rgba(0,0,0,0)");
      tCtx.fillStyle = wg;
      tCtx.beginPath();
      tCtx.arc(cx, cy, baseR * 1.12, 0, TAU);
      tCtx.fill();
      tCtx.strokeStyle = "rgba(214, 152, 78, 0.34)";
      tCtx.lineWidth = 1.6;
      tCtx.beginPath();
      tCtx.arc(cx, cy, baseR * (0.98 + 0.015 * Math.sin(t * 1.4)), 0, TAU);
      tCtx.stroke();
      tCtx.restore();
      return;
    }

    // Healthy centered single-flower harmony halo
    const hg = tCtx.createRadialGradient(cx, cy, 4, cx, cy, baseR * 1.24);
    hg.addColorStop(0, "rgba(255, 224, 174, 0.18)");
    hg.addColorStop(0.55, "rgba(255, 132, 168, 0.10)");
    hg.addColorStop(1, "rgba(0,0,0,0)");
    tCtx.fillStyle = hg;
    tCtx.beginPath();
    tCtx.arc(cx, cy, baseR * 1.24, 0, TAU);
    tCtx.fill();

    // Synchronization Ring (half-circle waiting vs full harmony)
    if (doneA || doneB) {
      const both = doneA && doneB;
      const ringR = baseR * (1.02 + 0.025 * Math.sin(t * 2.0));
      const startA = both ? 0 : (t * 0.45);
      const endA = both ? TAU : (startA + Math.PI);
      const grad = tCtx.createLinearGradient(cx - ringR, cy - ringR, cx + ringR, cy + ringR);
      grad.addColorStop(0, both ? "rgba(255, 224, 152, 0.72)" : "rgba(255, 168, 188, 0.46)");
      grad.addColorStop(1, both ? "rgba(255, 112, 148, 0.62)" : "rgba(243, 201, 139, 0.34)");
      tCtx.strokeStyle = grad;
      tCtx.lineWidth = both ? 2.5 : 1.8;
      tCtx.beginPath();
      tCtx.arc(cx, cy, ringR, startA, endA);
      tCtx.stroke();
    }

    // Streak-scaled golden fireflies around the shared bloom
    const fireflyCount = st.stage >= 6 ? 26 : st.stage >= 4 ? 18 : st.stage >= 3 ? 14 : st.stage >= 2 ? 9 : 6;
    for (let i = 0; i < fireflyCount; i++) {
      const fx = cx + Math.sin(t * (0.42 + (i % 5) * 0.06) + i * 1.7) * (baseR * (0.58 + (i % 4) * 0.2));
      const fy = cy + Math.cos(t * (0.52 + (i % 4) * 0.05) + i * 2.1) * (baseR * 0.56);
      const tw = 0.35 + 0.65 * Math.sin(t * 2.4 + i * 1.3);
      tCtx.fillStyle = `rgba(255, 222, 148, ${(tw * 0.68).toFixed(2)})`;
      tCtx.beginPath(); tCtx.arc(fx, fy, 1.5 + tw * 1.4, 0, TAU); tCtx.fill();
    }

    // Stage 6 (30+): Royal Eternal Crown gently floating above the shared bloom
    if (st.stage >= 6) {
      const crownY = cy - baseR * 0.88 + Math.sin(t * 1.4) * 5;
      const cw = minDim * 0.082;
      const ch = minDim * 0.04;
      tCtx.strokeStyle = "rgba(255, 224, 152, 0.88)";
      tCtx.fillStyle = "rgba(243, 201, 139, 0.22)";
      tCtx.lineWidth = 2;
      tCtx.beginPath();
      tCtx.moveTo(cx - cw * 0.5, crownY);
      tCtx.lineTo(cx - cw * 0.6, crownY - ch * 0.72);
      tCtx.lineTo(cx - cw * 0.22, crownY - ch * 0.36);
      tCtx.lineTo(cx, crownY - ch * 1.08);
      tCtx.lineTo(cx + cw * 0.22, crownY - ch * 0.36);
      tCtx.lineTo(cx + cw * 0.6, crownY - ch * 0.72);
      tCtx.lineTo(cx + cw * 0.5, crownY);
      tCtx.closePath();
      tCtx.fill();
      tCtx.stroke();
    }

    // Love Pulse expanding pink-gold waves
    for (let i = 0; i < gardenPulseWaves.length; i++) {
      const pw = gardenPulseWaves[i];
      if (pw.age < 0) continue;
      const p = clamp(pw.age / 1.8, 0, 1);
      const fade = 1 - p;
      const rad = 18 + p * minDim * 0.56;
      tCtx.strokeStyle = `rgba(255, 168, 198, ${(fade * 0.82).toFixed(2)})`;
      tCtx.lineWidth = Math.max(1, 4.2 * fade);
      tCtx.beginPath(); tCtx.arc(pw.x, pw.y, rad, 0, TAU); tCtx.stroke();
      tCtx.strokeStyle = `rgba(243, 201, 139, ${(fade * 0.6).toFixed(2)})`;
      tCtx.lineWidth = Math.max(0.8, 2.2 * fade);
      tCtx.beginPath(); tCtx.arc(pw.x, pw.y, rad * 0.76, 0, TAU); tCtx.stroke();
    }
    tCtx.restore();
  }

  function computeAnnivStats(annivStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(annivStr || ""))) return null;
    const today = getClientWibDateStr();
    const tMs = Date.parse(`${today}T00:00:00Z`);
    const aMs = Date.parse(`${annivStr}T00:00:00Z`);
    if (!Number.isFinite(tMs) || !Number.isFinite(aMs)) return null;
    const daysTogether = Math.max(0, Math.round((tMs - aMs) / 86400000));
    const yr = Number(today.slice(0, 4));
    const mmdd = annivStr.slice(5);
    let nextMs = Date.parse(`${yr}-${mmdd}T00:00:00Z`);
    if (!Number.isFinite(nextMs) || nextMs < tMs) nextMs = Date.parse(`${yr + 1}-${mmdd}T00:00:00Z`);
    const daysToNext = Math.max(0, Math.round((nextMs - tMs) / 86400000));
    return { daysTogether, daysToNext };
  }

  function formatRelativeTimeId(iso) {
    const ms = Date.parse(String(iso || ""));
    if (!Number.isFinite(ms)) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return "baru saja";
    const min = Math.floor(diffSec / 60);
    if (min < 60) return `${min} menit lalu`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} jam lalu`;
    return `${Math.floor(hr / 24)} hari lalu`;
  }

  function applyGardenMusic(garden) {
    const meta = ensureGardenMeta(garden);
    const m = meta.music;
    if (!m || !m.type || m.type === "default") {
      if (gardenMusicStatus) gardenMusicStatus.textContent = "Lagu aktif: Lana Del Rey (Default)";
      return;
    }
    if (m.type === "track" && m.source && audio.selectTrack) {
      audio.selectTrack(m.source, true, { fadeIn: true });
      if (gardenMusicStatus) gardenMusicStatus.textContent = `Lagu aktif: ${m.label || m.source}`;
      return;
    }
    if ((m.type === "youtube" || m.type === "url") && m.source && audio.setOnlineMusic) {
      audio.setOnlineMusic(m.type, m.source, 0, { autoPlay: true, label: m.label || m.source });
      if (gardenMusicStatus) gardenMusicStatus.textContent = `Lagu aktif: ${m.label || m.source}`;
    }
  }

  function openGardenInviteModal(garden) {
    if (!garden || !gardenInviteModal) return;
    const fm = getFlowerMeta(garden.flower_type);
    const url = garden.localOnly
      ? `${CANONICAL_ORIGIN}/#garden=${encodeGiftPayload(garden)}`
      : `${CANONICAL_ORIGIN}/?garden=${encodeURIComponent(garden.id)}`;
    if (inviteCoupleNames) inviteCoupleNames.textContent = `${garden.partner_a} & ${garden.partner_b}`;
    if (inviteFlowerInfo) inviteFlowerInfo.textContent = `${fm.name} — ${fm.meaning || ""}`;
    const invPhilEl = document.getElementById("invitePhilosophyText");
    if (invPhilEl) {
      const gm = ensureGardenMeta(garden);
      const lp = gm.lovePhilosophy || pendingGardenPhilosophy;
      if (lp && (lp.deep_meaning || lp.poetic_title)) {
        invPhilEl.textContent = lp.poetic_title ? `“${lp.poetic_title} — ${lp.deep_meaning || ""}”` : `“${lp.deep_meaning}”`;
        invPhilEl.classList.remove("hidden");
      } else {
        invPhilEl.classList.add("hidden");
      }
    }
    if (inviteCodeBadge) inviteCodeBadge.textContent = String(garden.id || "------").toUpperCase();
    if (inviteUrlText) inviteUrlText.textContent = url;
    if (btnInviteWA) {
      const msg = `Aku baru saja menanam Taman Berdua "${garden.partner_a} & ${garden.partner_b}" (${fm.name}) di Florist Odyssia. Yuk siram cahaya setiap hari bersamaku:\n${url}`;
      btnInviteWA.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }
    setModalOpen(gardenInviteModal, true);
  }

  function renderGardenDrawerContent(garden) {
    if (!garden) return;
    const meta = ensureGardenMeta(garden);
    const streak = Math.max(1, Number(garden.streak_count) || 1);

    // Polaroid Shared Photo
    const photoSrc = sanitizePhotoSource(meta.photo || "");
    if (gardenPolaroidWrap && gardenPolaroidImg && gardenPolaroidEmpty) {
      if (photoSrc) {
        gardenPolaroidImg.src = photoSrc;
        gardenPolaroidWrap.classList.remove("hidden");
        gardenPolaroidEmpty.classList.add("hidden");
        if (btnGardenClearPhoto) btnGardenClearPhoto.classList.remove("hidden");
      } else {
        gardenPolaroidWrap.classList.add("hidden");
        gardenPolaroidEmpty.classList.remove("hidden");
        if (btnGardenClearPhoto) btnGardenClearPhoto.classList.add("hidden");
      }
    }

    // 10-entry Journal Notes
    if (gardenJournalList) {
      gardenJournalList.innerHTML = "";
      const notes = Array.isArray(meta.notes) ? meta.notes.slice().reverse() : [];
      if (notes.length === 0 && garden.daily_note) {
        notes.push({ name: garden.partner_a || "Pasangan", text: garden.daily_note, at: "" });
      }
      if (notes.length === 0) {
        const empty = document.createElement("div");
        empty.className = "garden-polaroid-empty";
        empty.textContent = "Belum ada catatan. Siram cahaya hari ini untuk meninggalkan jejak pertama.";
        gardenJournalList.appendChild(empty);
      } else {
        notes.slice(0, 10).forEach((entry) => {
          const item = document.createElement("div");
          item.className = "garden-journal-item";
          const m = document.createElement("div");
          m.className = "garden-journal-meta";
          const rel = entry.at ? ` · ${formatRelativeTimeId(entry.at)}` : "";
          m.textContent = `${entry.name || "Pasangan"}${rel}`;
          const tx = document.createElement("div");
          tx.className = "garden-journal-text";
          tx.textContent = String(entry.text || "");
          item.appendChild(m); item.appendChild(tx);
          gardenJournalList.appendChild(item);
        });
      }
    }

    // Time Capsules (Day 7 & Day 30)
    const renderCap = (card, statusEl, textEl, unlockDay, rawMsg) => {
      if (!card || !statusEl || !textEl) return;
      const unlocked = streak >= unlockDay;
      card.classList.toggle("is-unlocked", unlocked);
      card.classList.toggle("is-locked", !unlocked);
      if (unlocked) {
        statusEl.textContent = `Terbuka · Streak Hari ke-${unlockDay} Tercapai`;
        textEl.textContent = rawMsg ? `"${rawMsg}"` : "(Tidak ada pesan rahasia yang disimpan untuk kapsul ini.)";
      } else {
        statusEl.textContent = `Terkunci Segel Emas · Sisa ${unlockDay - streak} hari lagi`;
        textEl.textContent = rawMsg ? "Pesan rahasia tersimpan rapat. Jaga streak bersama untuk membukanya." : "Belum ada pesan rahasia.";
      }
    };
    renderCap(capsuleCard7, capsuleStatus7, capsuleText7, 7, String(meta.capsule7 || "").trim());
    renderCap(capsuleCard30, capsuleStatus30, capsuleText30, 30, String(meta.capsule30 || "").trim());

    // Anniversary & Dew Shield details
    const anniv = computeAnnivStats(meta.anniversary);
    if (gardenAnnivDetail) {
      gardenAnnivDetail.textContent = anniv
        ? `Hari kebersamaan: ${anniv.daysTogether} hari · Menuju anniversary berikutnya: ${anniv.daysToNext} hari lagi (${meta.anniversary}).`
        : "Belum ada tanggal anniversary yang diatur pada taman ini.";
    }
    const shields = Math.max(0, Number(meta.shields) || 0);
    if (gardenShieldDetail) {
      gardenShieldDetail.textContent = `Perisai Embun (Dew Shield): ${shields} aktif. Setiap kelipatan 7 hari streak menghadiahkan 1 perisai otomatis untuk menyelamatkan streak jika suatu hari lupa menyiram.`;
    }
  }

  function loadGardenArchive() {
    try {
      const arr = JSON.parse(localStorage.getItem(GARDEN_ARCHIVE_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function saveGardenToArchive(g) {
    if (!g || !g.id) return;
    try {
      const list = loadGardenArchive().filter((x) => x && x.id !== g.id);
      list.unshift(g);
      localStorage.setItem(GARDEN_ARCHIVE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (_) {}
    updateLandingConservatoryBadge();
    upsertCloudConservatoryItem("garden", g.id, {
      title: `${g.partner_a || "Pasangan A"} & ${g.partner_b || "Pasangan B"}`,
      sender: `Streak ${Math.max(1, Number(g.streak_count) || 1)} hari`,
      saved_date: g.last_watered_a || g.last_watered_b || getClientWibDateStr(),
      url: `${CANONICAL_ORIGIN}/?garden=${encodeURIComponent(g.id)}`,
      meta: g,
    });
  }

  function removeGardenFromArchive(id) {
    try {
      const list = loadGardenArchive().filter((x) => x && x.id !== id);
      localStorage.setItem(GARDEN_ARCHIVE_KEY, JSON.stringify(list));
    } catch (_) {}
    deleteCloudConservatoryItem("garden", id);
  }

  function updateLandingConservatoryBadge() {
    if (!landingConservatoryBadge) return;
    const oLen = typeof loadOracleHistory === "function" ? loadOracleHistory().length : 0;
    const total = loadConservatory().length + loadSentBouquets().length + loadGardenArchive().length + loadLocalGroups().length + oLen;
    landingConservatoryBadge.textContent = String(total);
    landingConservatoryBadge.classList.toggle("hidden", total <= 0);
  }

  function syncGothicBackdropState() {
    const bd = document.getElementById("gothicBackdrop");
    if (!bd) return;
    const hideBackdrop = landingMode || wishesMode || uiHidden;
    bd.classList.toggle("is-dimmed", !hideBackdrop);
    bd.setAttribute("aria-hidden", "true");
  }

  function enterLandingMode() {
    if (state.giftMode) return;
    const wasGarden = gardenMode;
    const wasGroup = groupMode;
    const wasWishes = wishesMode;
    if (typeof stopWishesPolling === "function") stopWishesPolling();
    landingMode = true;
    gardenMode = false;
    groupMode = false;
    wishesMode = false;
    activeGarden = null;
    activeGroup = null;
    document.body.classList.add("landing-mode");
    document.body.classList.remove("garden-mode", "group-mode", "wishes-mode");
    syncGothicBackdropState();
    setModalOpen(maisonEntrance, true);
    setModalOpen(gardenHud, false);
    const gHud = document.getElementById("groupHud");
    const wHud = document.getElementById("wishesHud");
    const wCard = document.getElementById("wishReaderCard");
    if (gHud) setModalOpen(gHud, false);
    if (wHud) setModalOpen(wHud, false);
    if (wCard) setModalOpen(wCard, false);
    if (typeof closeHeaderPopovers === "function") closeHeaderPopovers();
    const gwBanner = document.getElementById("gardenWhisperBanner");
    if (gwBanner) gwBanner.classList.add("hidden");

    if (wasGarden || wasGroup || wasWishes) {
      const saved = wasGarden ? gardenSavedDraft : (wasGroup ? groupSavedDraft : wishesSavedDraft);
      if (saved) {
        Object.assign(state, saved);
        gardenSavedDraft = null;
        groupSavedDraft = null;
        wishesSavedDraft = null;
      } else {
        state.flower = "peony_higanbana";
        state.word = "CRIMSON";
        state.world = "sky";
        state.theme = "blood_moon";
        state.color = "default";
        state.effect = "blood";
        state.arrangement = "single";
        state.dnaScale = 1.0;
        state.dnaOpen = 1.0;
        state.recipient = "";
      }
      if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
      rebuildGeometry();
      rebuildThemeAssets();
      resetEffects();
      try {
        if (window.location.protocol !== "file:") {
          const clean = new URL(window.location.href);
          if (clean.searchParams.has("garden") || clean.searchParams.has("group") || clean.searchParams.has("wishes") || /^\/(?:garden|group)\//.test(clean.pathname)) {
            window.history.replaceState({}, "", "/");
          }
        }
      } catch (_) {}
    }
    // Apply Weekly Sanctuary Bloom rotation on Beranda landing scene
    const wb = getWeeklySanctuaryBloom();
    if (state.flower === DEFAULT_STATE.flower && state.recipient === "") {
      state.flower = validId(wb.flower, FLOWER_META, DEFAULT_STATE.flower);
      state.color = validId(wb.color, COLOR_META, "default");
      state.theme = validId(wb.theme, THEME_META, DEFAULT_STATE.theme);
      state.world = wb.world || "sky";
      state.word = wb.word || "CRIMSON";
      if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
      rebuildGeometry();
      rebuildThemeAssets();
    }
    updateWeeklyBloomBadges();
    // Always ensure the 3D Word-Art flower is fully bloomed on frame 1
    simTime = Math.max(simTime, 4.6);
    if (maisonEntrance) maisonEntrance.classList.remove("is-leaving");
    updateLandingConservatoryBadge();
    resize();
  }

  function enterStudioMode() {
    const wasGarden = gardenMode;
    const wasGroup = groupMode;
    const wasWishes = wishesMode;
    if (typeof stopWishesPolling === "function") stopWishesPolling();
    landingMode = false;
    gardenMode = false;
    groupMode = false;
    wishesMode = false;
    activeGarden = null;
    activeGroup = null;
    document.body.classList.remove("landing-mode", "garden-mode", "group-mode", "wishes-mode");
    syncGothicBackdropState();
    if (maisonEntrance && !maisonEntrance.classList.contains("hidden")) {
      maisonEntrance.classList.add("is-leaving");
      setTimeout(() => {
        if (!landingMode) {
          setModalOpen(maisonEntrance, false);
          maisonEntrance.classList.remove("is-leaving");
        }
      }, 280);
    } else {
      setModalOpen(maisonEntrance, false);
    }
    setModalOpen(gardenHud, false);
    setModalOpen(gardenCreateModal, false);
    setModalOpen(gardenWaterModal, false);
    const gwBanner = document.getElementById("gardenWhisperBanner");
    if (gwBanner) gwBanner.classList.add("hidden");
    const gHud = document.getElementById("groupHud");
    const wHud = document.getElementById("wishesHud");
    const gCreate = document.getElementById("groupCreateModal");
    if (gHud) setModalOpen(gHud, false);
    if (wHud) setModalOpen(wHud, false);
    if (gCreate) setModalOpen(gCreate, false);
    if (wasGarden || wasGroup || wasWishes) {
      const saved = wasGarden ? gardenSavedDraft : (wasGroup ? groupSavedDraft : wishesSavedDraft);
      if (saved) {
        Object.assign(state, saved);
        gardenSavedDraft = null;
        groupSavedDraft = null;
        wishesSavedDraft = null;
      } else {
        state.dnaScale = 1.0;
        state.dnaOpen = 1.0;
      }
      if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
      rebuildGeometry();
      rebuildThemeAssets();
      resetEffects();
      try {
        if (window.location.protocol !== "file:") {
          window.history.replaceState({}, "", "/");
        }
      } catch (_) {}
    }
    simTime = Math.max(simTime, 4.6);
    syncActiveUI();
    updateShareOutputs();
    resize();
  }

  function renderGardenHud(garden, todayStr) {
    if (!garden) return;
    const today = todayStr || activeGardenToday || getClientWibDateStr();
    const streak = Math.max(1, Number(garden.streak_count) || 1);
    const stage = getGardenStage(streak);
    const hl = computeGardenHealth(garden, today);
    const nameA = clampText(garden.partner_a || "Pasangan A", 40);
    const nameB = clampText(garden.partner_b || "Pasangan B", 40);
    const doneA = garden.last_watered_a === today;
    const doneB = garden.last_watered_b === today;

    if (gardenCoupleNames) gardenCoupleNames.textContent = `${nameA} & ${nameB}`;
    if (gardenStreakTitle) gardenStreakTitle.textContent = `Streak ${streak} Hari`;
    if (gardenStageBadge) gardenStageBadge.textContent = `${stage.name} · ${stage.scalePct}%`;

    const healthPillEl = document.getElementById("gardenHealthPill");
    if (healthPillEl) {
      healthPillEl.textContent = hl.pill;
      healthPillEl.classList.remove("is-healthy", "is-wilted", "is-dead");
      healthPillEl.classList.add(`is-${hl.state}`);
    }
    const auraRingEl = document.getElementById("gardenAuraRing");
    if (auraRingEl) {
      auraRingEl.classList.remove("is-healthy", "is-wilted", "is-dead");
      auraRingEl.classList.add(`is-${hl.state}`);
    }
    if (gardenStatusA) {
      gardenStatusA.textContent = `${nameA} ${doneA ? "✓" : "⏳"}`;
      gardenStatusA.classList.toggle("is-done", doneA);
    }
    if (gardenStatusB) {
      gardenStatusB.textContent = `${nameB} ${doneB ? "✓" : "⏳"}`;
      gardenStatusB.classList.toggle("is-done", doneB);
    }
    const meta = ensureGardenMeta(garden);
    const anniv = computeAnnivStats(meta.anniversary);
    if (gardenAnnivBadge) {
      gardenAnnivBadge.classList.toggle("hidden", !anniv);
      if (anniv) gardenAnnivBadge.textContent = `H+${anniv.daysTogether}`;
    }
    const shields = Math.max(0, Number(meta.shields) || 0);
    if (gardenShieldBadge) {
      gardenShieldBadge.classList.toggle("hidden", shields <= 0);
      if (shields > 0) gardenShieldBadge.textContent = `🛡 ${shields}`;
    }
    if (gardenSyncBanner) {
      const pulse = meta.lastLovePulse;
      const pulseRecent = pulse && pulse.at && (Date.now() - Date.parse(pulse.at)) < 3600000;
      gardenSyncBanner.classList.remove("is-harmony", "is-wilted", "is-dead");
      if (hl.state === "dead") {
        gardenSyncBanner.textContent = hl.banner;
        gardenSyncBanner.classList.add("is-dead");
        gardenSyncBanner.classList.remove("hidden");
      } else if (hl.state === "wilted") {
        gardenSyncBanner.textContent = hl.banner;
        gardenSyncBanner.classList.add("is-wilted");
        gardenSyncBanner.classList.remove("hidden");
      } else {
        gardenSyncBanner.classList.toggle("is-harmony", doneA && doneB);
        if (pulseRecent) {
          gardenSyncBanner.textContent = `${pulse.name || "Pasangan"} baru saja mengirim rindu · ${formatRelativeTimeId(pulse.at)}`;
          gardenSyncBanner.classList.remove("hidden");
        } else if (doneA && doneB) {
          gardenSyncBanner.textContent = "Harmoni Cahaya Berdua aktif hari ini";
          gardenSyncBanner.classList.remove("hidden");
        } else if (doneA || doneB) {
          gardenSyncBanner.textContent = "Menunggu pasanganmu menyiram hari ini...";
          gardenSyncBanner.classList.remove("hidden");
        } else {
          gardenSyncBanner.classList.add("hidden");
        }
      }
    }
    if (btnGardenRoleA) {
      btnGardenRoleA.textContent = nameA;
      btnGardenRoleA.classList.toggle("active", activeGardenRole === "a");
    }
    if (btnGardenRoleB) {
      btnGardenRoleB.textContent = nameB;
      btnGardenRoleB.classList.toggle("active", activeGardenRole === "b");
    }
    const note = String(garden.daily_note || "").trim();
    if (gardenNoteBox && gardenNoteText) {
      gardenNoteText.textContent = note;
      gardenNoteBox.classList.toggle("hidden", !note);
    }
    if (btnGardenWater) {
      const myDone = activeGardenRole === "a" ? doneA : doneB;
      if (hl.state === "dead") {
        btnGardenWater.textContent = "🌱 Tanam Benih Baru Bersama";
        btnGardenWater.classList.add("is-replant");
        btnGardenWater.dataset.deadReplant = "1";
      } else if (hl.state === "wilted") {
        btnGardenWater.textContent = "💧 Siram Sekarang";
        btnGardenWater.classList.remove("is-replant");
        btnGardenWater.dataset.deadReplant = "0";
      } else {
        btnGardenWater.textContent = myDone ? "💧 Perbarui" : "💧 Siram";
        btnGardenWater.classList.remove("is-replant");
        btnGardenWater.dataset.deadReplant = "0";
      }
    }
    renderGardenDrawerContent(garden);
  }

  function applyGardenVisuals(garden) {
    const streak = Math.max(1, Number(garden.streak_count) || 1);
    const stage = getGardenStage(streak);
    const hl = computeGardenHealth(garden, activeGardenToday);
    state.flower = validId(garden.flower_type, FLOWER_META, "peony_higanbana");
    state.word = clampText(garden.flower_words || "FOREVER", 24).toUpperCase() || "FOREVER";
    state.world = ["sky", "land", "underwater"].includes(garden.world_theme) ? garden.world_theme : "sky";
    state.color = validId(garden.tint, COLOR_META, "default");
    state.arrangement = "single";
    state.dnaScale = hl.state === "dead" ? Math.max(0.36, stage.dnaScale * 0.76) : stage.dnaScale;
    state.dnaOpen = hl.state === "dead" ? Math.max(0.12, stage.dnaOpen * 0.65) : (hl.state === "wilted" ? Math.max(0.15, stage.dnaOpen * 0.86) : stage.dnaOpen);
    state.effect = (hl.state === "healthy" && stage.goldSpark) ? "petals" : "none";
    state.theme = state.world === "land" ? "rose_gold_dawn" : state.world === "underwater" ? "aurora_night" : "blood_moon";
    state.recipient = (hl.state === "healthy" && stage.stage >= 4) ? `${garden.partner_a} ✦ ${garden.partner_b}` : "";
    if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
    rebuildGeometry();
    rebuildThemeAssets();
    resetEffects();
    simTime = Math.max(simTime, 4.6);
    if (hl.state === "healthy") {
      if (stage.stage >= 6 && typeof spawnFireworkBurst === "function") {
        spawnFireworkBurst(curCx, curCy - viewH * 0.16);
        setTimeout(() => { if (gardenMode) spawnFireworkBurst(curCx + 80, curCy - viewH * 0.12); }, 420);
      } else if (stage.stage >= 4 && typeof spawnLanternBurst === "function") {
        spawnLanternBurst(curCx, curCy, 5);
      }
    }
  }

  function enterGardenMode(garden, todayStr) {
    if (!garden) return;
    if (!gardenMode) {
      gardenSavedDraft = {
        flower: state.flower,
        arrangement: state.arrangement,
        world: state.world,
        theme: state.theme,
        color: state.color,
        effect: state.effect,
        word: state.word,
        dnaScale: state.dnaScale,
        dnaOpen: state.dnaOpen,
        recipient: state.recipient,
      };
    }
    if (typeof stopWishesPolling === "function") stopWishesPolling();
    landingMode = false;
    gardenMode = true;
    activeGarden = Object.assign({}, garden);
    activeGardenToday = todayStr || getClientWibDateStr();
    gardenEternalTimer = 0;
    gardenSparkTimer = 0;

    document.body.classList.remove("landing-mode");
    document.body.classList.add("garden-mode");
    setModalOpen(maisonEntrance, false);
    if (typeof stopGardenStudioPreview === "function") stopGardenStudioPreview();
    setModalOpen(gardenCreateModal, false);
    setModalOpen(gardenHud, true);

    applyGardenVisuals(activeGarden);
    applyGardenMusic(activeGarden);
    renderGardenHud(activeGarden, activeGardenToday);
    saveGardenToArchive(activeGarden);

    try {
      if (window.location.protocol !== "file:" && activeGarden.id) {
        window.history.replaceState({}, "", `/?garden=${encodeURIComponent(activeGarden.id)}`);
      }
    } catch (_) {}
    resize();
  }

  function makeLocalGardenId() {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let id = "lg";
    for (let i = 0; i < 4; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return id;
  }

  async function loadAndOpenGarden(gardenId, silent = false) {
    const id = String(gardenId || "").trim();
    if (!/^[A-Za-z0-9_-]{5,16}$/.test(id)) {
      if (!silent) showToast("Kode taman tidak valid");
      return false;
    }
    try {
      const res = await fetch(`/api/bouquet?type=garden&id=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok && data.garden) {
          enterGardenMode(data.garden, data.today);
          return true;
        }
      }
    } catch (_) {}
    const localHit = loadGardenArchive().find((x) => x && x.id === id);
    if (localHit) {
      enterGardenMode(localHit, getClientWibDateStr());
      showToast("Membuka Taman Berdua dari arsip lokal");
      return true;
    }
    if (!silent) showToast("Taman Berdua tidak ditemukan");
    return false;
  }

  // --- Split-Studio Interactive 3D Preview Engine (shared by Taman Berdua & Buket Rame-Rame) ---
  let gardenStudioPreview = null;
  let groupStudioPreview = null;
  function stopGardenStudioPreview() {
    if (gardenStudioPreview) gardenStudioPreview.stop();
  }
  function stopGroupStudioPreview() {
    if (groupStudioPreview) groupStudioPreview.stop();
  }

  const SPLIT_WORLD_LABELS = {
    sky: "Langit Senja",
    land: "Taman Darat",
    underwater: "Laut Biolume",
  };

  function getWorldBackdropStops(worldId) {
    if (worldId === "land") return ["rgba(104, 168, 112, 0.24)", "rgba(232, 188, 108, 0.14)", "rgba(8, 10, 6, 0)"];
    if (worldId === "underwater") return ["rgba(48, 178, 224, 0.28)", "rgba(112, 232, 240, 0.14)", "rgba(4, 12, 22, 0)"];
    return ["rgba(224, 94, 128, 0.24)", "rgba(243, 201, 139, 0.16)", "rgba(10, 4, 8, 0)"];
  }

  function createInteractiveStudioPreview(opts) {
    const { canvasEl, modalEl, auraEl, getConfig, onOverlayDraw } = opts;
    let rafId = 0;
    let running = false;
    let yaw = 0.34;
    let pitch = -0.18;
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;
    let sceneCache = null;
    let startTime = 0;
    const rMat = new Float32Array(9);

    function bindDrag() {
      if (!canvasEl || canvasEl.dataset.splitDragBound === "1") return;
      canvasEl.dataset.splitDragBound = "1";
      canvasEl.addEventListener("pointerdown", (e) => {
        dragging = true;
        lastPx = e.clientX;
        lastPy = e.clientY;
        try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
      });
      canvasEl.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastPx;
        const dy = e.clientY - lastPy;
        lastPx = e.clientX;
        lastPy = e.clientY;
        yaw += dx * 0.011;
        pitch = clamp(pitch + dy * 0.008, -0.65, 0.45);
      });
      const endDrag = () => { dragging = false; };
      canvasEl.addEventListener("pointerup", endDrag);
      canvasEl.addEventListener("pointercancel", endDrag);
    }

    function buildScene() {
      const cfg = getConfig();
      const flId = validId(cfg.flowerId, FLOWER_META, "peony_higanbana");
      const clId = validId(cfg.colorId || "default", COLOR_META, "default");
      const arrId = cfg.arrangementId || "single";
      const wrapPaper = cfg.wrapPaper || "velvet_maroon";
      const worldId = cfg.worldId || "sky";
      const wordStr = String(cfg.word || "BLOOM").trim().toUpperCase().slice(0, 16) || "BLOOM";
      const flObj = buildSceneGeometry(flId, arrId, "none", {
        wrapPaper,
        ribbonColor: cfg.ribbonColor || "gold",
        ribbonStyle: cfg.ribbonStyle || "classic",
        stemCount: cfg.stemCount || 1,
        secondaryFlower: cfg.secondaryFlower || "none",
        filler: cfg.filler || "none",
        dna: cfg.dna || { open: 1.0, scale: 1.0 },
      });
      const palBuilt = buildPalettes(flId, clId, "blood_moon", arrId, "none", {
        wrapPaper,
        ribbonColor: cfg.ribbonColor || "gold",
        secondaryFlower: cfg.secondaryFlower || "none",
      });
      const pals = palBuilt.palettes || palBuilt;
      const palMax = palBuilt.palMax || pals.map((arr) => (arr ? arr.length - 1 : 0));
      const fSt = flObj.update(5.4);
      const bounds = computeFlowerBounds(flObj, fSt);
      const cm = getColorMeta(clId);
      const accentHex = (cfg.accentHex) || (cm && cm.swatch) || "#e87896";
      if (auraEl) {
        const wStops = getWorldBackdropStops(worldId);
        auraEl.style.background = `radial-gradient(circle, ${accentHex}90 0%, ${wStops[1]} 48%, transparent 74%)`;
      }
      sceneCache = { flObj, fSt, pals, palMax, bounds, worldId, wordStr, accentHex };
    }

    function stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function start() {
      if (!canvasEl || typeof canvasEl.getContext !== "function") return;
      const pCtx = canvasEl.getContext("2d");
      if (!pCtx) return;
      bindDrag();
      buildScene();
      if (running) return;
      running = true;
      startTime = performance.now();

      const mob = isMobile();
      const dpr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2);
      const baseW = mob ? 300 : 420;
      const pxSize = Math.max(300, Math.round(baseW * dpr));
      canvasEl.width = pxSize;
      canvasEl.height = pxSize;
      const drawScale = pxSize / baseW;

      const cw = mob ? 5.2 : 4.8;
      const ch = mob ? 6.8 : 6.4;
      const cols = Math.max(24, Math.floor(baseW / cw));
      const rows = Math.max(24, Math.floor(baseW / ch));
      const zb = createZBuffer(cols, rows);
      const gridOx = Math.floor((baseW - cols * cw) * 0.5);
      const gridOy = Math.floor((baseW - rows * ch) * 0.5);
      const dlx = -0.35, dly = 0.65, dlz = -0.66;

      function tick(now) {
        if (!running) return;
        if (modalEl && modalEl.classList.contains("hidden")) {
          stop();
          return;
        }
        if (!sceneCache) buildScene();
        const { flObj, fSt, pals, palMax, bounds, worldId, wordStr } = sceneCache;
        const tSec = (now - startTime) * 0.001;
        if (!dragging) yaw += 0.011;

        pCtx.setTransform(drawScale, 0, 0, drawScale, 0, 0);
        pCtx.clearRect(0, 0, baseW, baseW);

        // Soft world-tinted radial backdrop
        const wStops = getWorldBackdropStops(worldId);
        const bgGrad = pCtx.createRadialGradient(baseW * 0.5, baseW * 0.48, 8, baseW * 0.5, baseW * 0.5, baseW * 0.49);
        bgGrad.addColorStop(0, wStops[0]);
        bgGrad.addColorStop(0.55, wStops[1]);
        bgGrad.addColorStop(1, wStops[2]);
        pCtx.fillStyle = bgGrad;
        pCtx.fillRect(0, 0, baseW, baseW);

        buildRotMatrix(pitch, yaw, 0, rMat);
        const safeR = clamp(bounds.maxRadius, 0.8, 5.8);
        const autoCamDist = Math.max(4.6, safeR * 3.05);
        const autoFov = (baseW * 0.36 * autoCamDist) / safeR;

        beginZBufferFrame(zb);
        const cam = {
          rotM: rMat,
          fov: autoFov,
          cx: baseW * 0.5,
          cy: baseW * 0.5,
          targetX: bounds.centerX,
          targetY: bounds.centerY,
          targetZ: bounds.centerZ,
          gridOx,
          gridOy,
          cellW: cw,
          cellH: ch,
          camDist: autoCamDist,
        };

        const fol = flObj.foliage;
        const folStride = (mob && fol.count > 5500) ? 2 : 1;
        for (let i = 0; i < fol.count; i += folStride) {
          const k = i * 3;
          plotPointToBuf(zb, cam, fol.pts[k], fol.pts[k + 1], fol.pts[k + 2], fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], fol.mat[i], fol.rim[i], fol.ao[i], fol.ov[i], fol.mat[i] === MAT_GOLD);
        }
        const pp = flObj.petalPool;
        if (fSt.hasPetals && pp) {
          const pStride = (mob && pp.pCount > 4500) ? 2 : 1;
          for (let i = 0; i < pp.pCount; i += pStride) {
            const k = i * 3;
            plotPointToBuf(zb, cam, pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2], pp.pMat[i], pp.pRim[i], pp.pAo[i], null, false);
          }
        }
        if (fSt.hasFil) {
          for (let i = 0; i < flObj.fCount; i++) {
            const k = i * 3;
            plotPointToBuf(zb, cam, flObj.fDynPts[k], flObj.fDynPts[k + 1], flObj.fDynPts[k + 2], flObj.fRestNrm[k], flObj.fRestNrm[k + 1], flObj.fRestNrm[k + 2], MAT_FILAMENT, flObj.fRim[i], 1.0, null, false);
          }
        }
        if (fSt.hasTip) {
          for (let i = 0; i < flObj.tCount; i++) {
            const k = i * 3;
            plotPointToBuf(zb, cam, flObj.tDynPts[k], flObj.tDynPts[k + 1], flObj.tDynPts[k + 2], flObj.tRestNrm[k], flObj.tRestNrm[k + 1], flObj.tRestNrm[k + 2], MAT_TIP, 1.0, 1.0, "*", true);
          }
        }

        const wordLen = wordStr.length;
        pCtx.font = `${mob ? 6.6 : 6.4}px "JetBrains Mono", Consolas, monospace`;
        pCtx.textAlign = "center";
        pCtx.textBaseline = "middle";
        let lastCol = "";
        for (let j = 0; j < zb.occCount; j++) {
          const idx = zb.occList[j];
          const mat = zb.cellMat[idx], rim = zb.cellRim[idx], ao = zb.cellAo[idx];
          const nx = zb.cellNx[idx], ny = zb.cellNy[idx], nz = zb.cellNz[idx];
          const ndotl = nx * dlx + ny * dly + nz * dlz;
          const isP = mat === MAT_PETAL || mat === MAT_PETAL_ALT;
          const lum = clamp((isP
            ? (0.30 + 0.56 * Math.max(Math.abs(ndotl) * 0.45, ndotl)) * ao + 0.72 * rim
            : (0.28 + 0.56 * Math.max(ndotl, 0.22) + 0.34 * rim) * ao) * 1.18 + 0.08, 0, 1);
          const pal = pals[mat] || pals[MAT_PETAL];
          if (!pal || !pal.length) continue;
          const sIdx = clamp(Math.round(lum * (palMax[mat] ?? (pal.length - 1))), 0, pal.length - 1);
          const col = pal[sIdx];
          if (col !== lastCol) { pCtx.fillStyle = col; lastCol = col; }
          const gx = idx % cols, gy = (idx / cols) | 0;
          let chGlyph = zb.cellOv[idx];
          if (chGlyph === null) {
            if (isP && lum >= 0.46) {
              const wp = (gx + gy) % (wordLen + 2);
              chGlyph = wp < wordLen ? wordStr[wp] : ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
            } else {
              chGlyph = ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
            }
          }
          pCtx.fillText(chGlyph, gridOx + gx * cw + cw * 0.5, gridOy + gy * ch + ch * 0.5);
        }

        if (typeof onOverlayDraw === "function") {
          onOverlayDraw(pCtx, baseW, flObj, cam, tSec, sceneCache);
        }

        rafId = requestAnimationFrame(tick);
      }
      rafId = requestAnimationFrame(tick);
    }

    return {
      start,
      stop,
      refresh() {
        buildScene();
        if (!running && modalEl && !modalEl.classList.contains("hidden")) start();
      },
    };
  }

  function switchGardenTab(step) {
    const target = String(step) === "2" ? "2" : "1";
    document.querySelectorAll("[data-garden-tab]").forEach((b) => {
      const act = b.dataset.gardenTab === target;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    const p1 = document.getElementById("gardenTabPanel1");
    const p2 = document.getElementById("gardenTabPanel2");
    if (p1) { p1.classList.toggle("hidden", target !== "1"); p1.classList.toggle("active", target === "1"); }
    if (p2) { p2.classList.toggle("hidden", target !== "2"); p2.classList.toggle("active", target === "2"); }
  }

  function updateGardenLiveSummary() {
    const pA = clampText(inputGardenPartnerA ? inputGardenPartnerA.value : "", 24) || "Kamu";
    const pB = clampText(inputGardenPartnerB ? inputGardenPartnerB.value : "", 24) || "Pasangan";
    const fid = validId(gardenFlowerSelect ? gardenFlowerSelect.value : "peony_higanbana", FLOWER_META, "peony_higanbana");
    const fm = getFlowerMeta(fid);
    const tn = GARDEN_TINTS.find((x) => x.id === selectedGardenTint) || GARDEN_TINTS[0];
    const wd = gardenWorldSelect ? gardenWorldSelect.value : "sky";
    const word = clampText(inputGardenWord ? inputGardenWord.value : "FOREVER", 18).toUpperCase() || "FOREVER";

    const pairEl = document.getElementById("gardenSumPair");
    const wordEl = document.getElementById("gardenSumWord");
    const flEl = document.getElementById("gardenSumFlower");
    const wdEl = document.getElementById("gardenSumWorld");
    const stageEl = document.getElementById("gardenPreviewStage");
    if (pairEl) pairEl.textContent = `${pA} & ${pB}`;
    if (wordEl) wordEl.textContent = word;
    if (flEl) flEl.textContent = `${fm.short || fm.name} · ${tn ? tn.name : "Velvet"}`;
    if (wdEl) wdEl.textContent = SPLIT_WORLD_LABELS[wd] || "Langit Senja";
    if (stageEl) stageEl.setAttribute("data-world", wd);
  }

  function ensureGardenStudioPreview() {
    if (gardenStudioPreview) return gardenStudioPreview;
    const canvasEl = document.getElementById("gardenStudioCanvas");
    const auraEl = document.getElementById("gardenStudioAura");
    gardenStudioPreview = createInteractiveStudioPreview({
      canvasEl,
      modalEl: gardenCreateModal,
      auraEl,
      getConfig: () => ({
        flowerId: gardenFlowerSelect ? gardenFlowerSelect.value : "peony_higanbana",
        colorId: selectedGardenTint || "default",
        worldId: gardenWorldSelect ? gardenWorldSelect.value : "sky",
        word: inputGardenWord ? inputGardenWord.value : "FOREVER",
        arrangementId: "single",
        dna: { open: 1.0, scale: 1.0 },
      }),
      onOverlayDraw: (ctx, baseW, flObj, cam, tSec) => {
        const ringR = baseW * 0.34;
        ctx.save();
        ctx.strokeStyle = "rgba(243, 206, 145, 0.30)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(baseW * 0.5, baseW * 0.5, ringR, 0, TAU);
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 6; i++) {
          const a = tSec * 0.45 + (TAU * i) / 6;
          const fx = baseW * 0.5 + Math.cos(a) * ringR;
          const fy = baseW * 0.5 + Math.sin(a) * ringR;
          ctx.fillStyle = "rgba(255, 224, 168, 0.68)";
          ctx.beginPath();
          ctx.arc(fx, fy, 1.9, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      },
    });
    return gardenStudioPreview;
  }

  document.querySelectorAll("[data-garden-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchGardenTab(btn.dataset.gardenTab));
  });
  const btnGardenTabNext = document.getElementById("btnGardenTabNext");
  if (btnGardenTabNext) btnGardenTabNext.addEventListener("click", () => switchGardenTab("2"));
  if (gardenWorldSelect) gardenWorldSelect.addEventListener("change", () => {
    updateGardenLiveSummary();
    if (gardenStudioPreview) gardenStudioPreview.refresh();
  });
  if (inputGardenPartnerA) inputGardenPartnerA.addEventListener("input", updateGardenLiveSummary);
  if (inputGardenPartnerB) inputGardenPartnerB.addEventListener("input", updateGardenLiveSummary);
  if (inputGardenWord) inputGardenWord.addEventListener("input", () => {
    updateGardenLiveSummary();
    if (gardenStudioPreview) gardenStudioPreview.refresh();
  });

  const GARDEN_VOW_TEMPLATES = [
    { label: "💍 Anniversary", word: "FOREVER", note: "Selamat anniversary, sayang. Terima kasih sudah selalu tumbuh bersamaku." },
    { label: "🌙 LDR Rindu", word: "ALWAYS", note: "Walau jarak memisahkan kota kita, setiap siraman cahaya ini adalah rinduku." },
    { label: "🌱 Janji Harian", word: "HOME", note: "Mari rawat cinta kecil kita setiap hari agar selalu hangat dan mekar abadi." },
  ];

  function renderGardenTemplateChips() {
    const wrap = document.getElementById("gardenTemplateChips");
    if (!wrap) return;
    wrap.innerHTML = "";
    GARDEN_VOW_TEMPLATES.forEach((tpl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "split-template-chip";
      btn.textContent = tpl.label;
      btn.addEventListener("click", () => {
        if (inputGardenWord) inputGardenWord.value = tpl.word;
        if (inputGardenInitNote) inputGardenInitNote.value = tpl.note;
        wrap.querySelectorAll(".split-template-chip").forEach((c) => c.classList.toggle("active", c === btn));
        updateGardenLiveSummary();
        if (gardenStudioPreview) gardenStudioPreview.refresh();
      });
      wrap.appendChild(btn);
    });
  }

  function openGardenCreateModal() {
    if (inputGardenPartnerA && !inputGardenPartnerA.value.trim() && currentAuthUser) {
      const meta = currentAuthUser.user_metadata || {};
      const nm = clampText(meta.full_name || meta.name || "", 40);
      if (nm) inputGardenPartnerA.value = nm;
    }
    if (gardenSeedGrid) {
      gardenSeedGrid.innerHTML = "";
      const curFid = gardenFlowerSelect ? gardenFlowerSelect.value : "peony_higanbana";
      GARDEN_SEED_IDS.forEach((fid) => {
        const fm = getFlowerMeta(fid);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "garden-seed-card" + (fid === curFid ? " active" : "");
        const n = document.createElement("span");
        n.className = "garden-seed-name";
        n.textContent = fm.short || fm.name;
        const m = document.createElement("span");
        m.className = "garden-seed-meaning";
        m.textContent = fm.meaning || "";
        btn.appendChild(n); btn.appendChild(m);
        btn.addEventListener("click", () => {
          if (gardenFlowerSelect) gardenFlowerSelect.value = fid;
          gardenSeedGrid.querySelectorAll(".garden-seed-card").forEach((c) => c.classList.toggle("active", c === btn));
          if (typeof updateGardenSeedPhilosophy === "function") updateGardenSeedPhilosophy(false);
          updateGardenLiveSummary();
          if (gardenStudioPreview) gardenStudioPreview.refresh();
        });
        gardenSeedGrid.appendChild(btn);
      });
    }
    if (gardenTintGrid) {
      gardenTintGrid.innerHTML = "";
      GARDEN_TINTS.forEach((tn) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "garden-tint-dot" + (tn.id === selectedGardenTint ? " active" : "");
        dot.style.background = tn.bg;
        dot.title = tn.name;
        dot.setAttribute("aria-label", tn.name);
        dot.addEventListener("click", () => {
          selectedGardenTint = tn.id;
          gardenTintGrid.querySelectorAll(".garden-tint-dot").forEach((c) => c.classList.toggle("active", c === dot));
          if (typeof updateGardenSeedPhilosophy === "function") updateGardenSeedPhilosophy(false);
          updateGardenLiveSummary();
          if (gardenStudioPreview) gardenStudioPreview.refresh();
        });
        gardenTintGrid.appendChild(dot);
      });
    }
    if (gardenExistingList) {
      gardenExistingList.innerHTML = "";
      const saved = loadGardenArchive();
      gardenExistingList.classList.toggle("hidden", saved.length === 0);
      saved.slice(0, 3).forEach((g) => {
        const st = getGardenStage(g.streak_count || 1);
        const row = document.createElement("div");
        row.className = "conservatory-item";
        const meta = document.createElement("div");
        meta.className = "cons-meta";
        const t = document.createElement("div");
        t.className = "cons-title";
        t.textContent = `${g.partner_a} & ${g.partner_b}`;
        const s = document.createElement("div");
        s.className = "cons-sub";
        s.textContent = `Streak ${Math.max(1, Number(g.streak_count) || 1)} hari · ${st.name}`;
        meta.appendChild(t); meta.appendChild(s);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cons-open";
        btn.textContent = "Lanjutkan";
        btn.addEventListener("click", async () => {
          setBtnLoading(btn, true, "Memasuki Taman...");
          try {
            await loadAndOpenGarden(g.id, false);
          } finally {
            setBtnLoading(btn, false);
          }
        });
        row.appendChild(meta); row.appendChild(btn);
        gardenExistingList.appendChild(row);
      });
    }
    switchGardenTab("1");
    renderGardenTemplateChips();
    updateGardenLiveSummary();
    if (typeof updateGardenSeedPhilosophy === "function") updateGardenSeedPhilosophy(false);
    setModalOpen(gardenCreateModal, true);
    ensureGardenStudioPreview().start();
  }
  document.querySelectorAll("[data-gword]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (inputGardenWord) inputGardenWord.value = btn.dataset.gword || "FOREVER";
      if (typeof updateGardenSeedPhilosophy === "function") updateGardenSeedPhilosophy(false);
      updateGardenLiveSummary();
      if (gardenStudioPreview) gardenStudioPreview.refresh();
    });
  });

  if (btnGardenModalClose) btnGardenModalClose.addEventListener("click", () => { stopGardenStudioPreview(); setModalOpen(gardenCreateModal, false); });
  if (gardenCreateModal) gardenCreateModal.addEventListener("click", (e) => { if (e.target === gardenCreateModal) { stopGardenStudioPreview(); setModalOpen(gardenCreateModal, false); } });

  if (doorStudio) doorStudio.addEventListener("click", enterStudioMode);
  if (doorGarden) doorGarden.addEventListener("click", openGardenCreateModal);
  if (doorHaute) doorHaute.addEventListener("click", () => openHcModal("starlit_roses"));
  if (doorConservatory) doorConservatory.addEventListener("click", () => {
    renderConservatoryModal();
    setModalOpen(conservatoryModal, true);
  });

  if (brandHud) {
    const goHome = () => {
      if (state.giftMode || landingMode) return;
      enterLandingMode();
    };
    brandHud.addEventListener("click", goHome);
    brandHud.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goHome();
      }
    });
  }

  if (btnGardenRoleA) btnGardenRoleA.addEventListener("click", () => {
    activeGardenRole = "a";
    if (activeGarden) renderGardenHud(activeGarden, activeGardenToday);
  });
  if (btnGardenRoleB) btnGardenRoleB.addEventListener("click", () => {
    activeGardenRole = "b";
    if (activeGarden) renderGardenHud(activeGarden, activeGardenToday);
  });
  if (btnGardenNew) btnGardenNew.addEventListener("click", openGardenCreateModal);

  if (btnGardenPlant) btnGardenPlant.addEventListener("click", async () => {
    const partnerA = clampText(inputGardenPartnerA ? inputGardenPartnerA.value : "", 40);
    const partnerB = clampText(inputGardenPartnerB ? inputGardenPartnerB.value : "", 40);
    if (!partnerA || !partnerB) {
      showToast("Isi nama kamu & pasangan terlebih dahulu");
      return;
    }
    const flowerType = gardenFlowerSelect ? gardenFlowerSelect.value : "peony_higanbana";
    const flowerWords = clampText(inputGardenWord ? inputGardenWord.value : "FOREVER", 24).toUpperCase() || "FOREVER";
    const worldTheme = gardenWorldSelect ? gardenWorldSelect.value : "sky";
    const dailyNote = clampText(inputGardenInitNote ? inputGardenInitNote.value : "", 140);
    const anniversary = inputGardenAnniversary ? String(inputGardenAnniversary.value || "").trim() : "";
    const capsule7 = clampText(inputGardenCapsule7 ? inputGardenCapsule7.value : "", 240);
    const capsule30 = clampText(inputGardenCapsule30 ? inputGardenCapsule30.value : "", 240);
    const tint = selectedGardenTint || "default";

    setBtnLoading(btnGardenPlant, true, "Menanam Benih...");
    let garden = null;
    let today = getClientWibDateStr();
    try {
      const res = await fetch("/api/bouquet", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
        body: JSON.stringify({
          type: "garden",
          partner_a: partnerA,
          partner_b: partnerB,
          flower_type: flowerType,
          flower_words: flowerWords,
          world_theme: worldTheme,
          tint,
          daily_note: dailyNote,
          anniversary,
          capsule7,
          capsule30,
          lovePhilosophy: pendingGardenPhilosophy,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data && data.ok && data.garden) {
        garden = data.garden;
        today = data.today || today;
      }
    } catch (_) {}

    if (!garden) {
      garden = {
        id: makeLocalGardenId(),
        partner_a: partnerA,
        partner_b: partnerB,
        flower_type: flowerType,
        flower_words: flowerWords,
        world_theme: worldTheme,
        tint,
        streak_count: 1,
        last_watered_a: today,
        last_watered_b: null,
        last_watered_at: new Date().toISOString(),
        daily_note: dailyNote,
        shield_count: 1,
        anniversary_date: anniversary || null,
        capsule_7_msg: capsule7,
        capsule_30_msg: capsule30,
        music_type: "default",
        music_source: "default",
        shared_photo: "",
        memory_logs: dailyNote ? [{ by: "a", name: partnerA, text: dailyNote, at: new Date().toISOString() }] : [],
        meta: {
          anniversary, capsule7, capsule30, shields: 1, shieldUsedAt: null,
          lastWateredAt: new Date().toISOString(),
          lastLovePulse: null, music: { type: "default", source: "default", label: "Lana Del Rey" },
          photo: "", notes: dailyNote ? [{ by: "a", name: partnerA, text: dailyNote, at: new Date().toISOString() }] : [],
          lovePhilosophy: pendingGardenPhilosophy,
        },
        localOnly: true,
      };
      showToast("Taman disimpan lokal (sinkron cloud aktif setelah migrasi SQL)");
    } else {
      showToast("Taman Berdua berhasil ditanam");
    }

    setBtnLoading(btnGardenPlant, false);
    activeGardenRole = "a";
    enterGardenMode(garden, today);
    openGardenInviteModal(garden);
  });

  if (btnGardenJoin) btnGardenJoin.addEventListener("click", async () => {
    const raw = String(inputGardenJoinCode ? inputGardenJoinCode.value : "").trim();
    const match = raw.match(/garden=([A-Za-z0-9_-]{5,16})/i) || raw.match(/\/garden\/([A-Za-z0-9_-]{5,16})/i);
    const code = match ? match[1] : raw;
    setBtnLoading(btnGardenJoin, true, "Memasuki Taman...");
    try {
      await loadAndOpenGarden(code, false);
    } finally {
      setBtnLoading(btnGardenJoin, false);
    }
  });

  if (btnGardenHome) btnGardenHome.addEventListener("click", enterLandingMode);
  if (btnGardenWater) btnGardenWater.addEventListener("click", () => {
    if (!activeGarden) return;
    if (btnGardenWater.dataset.deadReplant === "1") {
      if (inputGardenPartnerA) inputGardenPartnerA.value = activeGarden.partner_a || "";
      if (inputGardenPartnerB) inputGardenPartnerB.value = activeGarden.partner_b || "";
      setModalOpen(gardenDrawer, false);
      openGardenCreateModal();
      return;
    }
    renderGardenHud(activeGarden, activeGardenToday);
    setModalOpen(gardenWaterModal, true);
    if (gardenNoteInput) setTimeout(() => { try { gardenNoteInput.focus(); } catch (_) {} }, 80);
  });
  if (btnGardenWaterCancel) btnGardenWaterCancel.addEventListener("click", () => setModalOpen(gardenWaterModal, false));
  if (gardenWaterModal) gardenWaterModal.addEventListener("click", (e) => { if (e.target === gardenWaterModal) setModalOpen(gardenWaterModal, false); });

  if (btnGardenWaterConfirm) btnGardenWaterConfirm.addEventListener("click", async () => {
    if (!activeGarden) return;
    const note = clampText(gardenNoteInput ? gardenNoteInput.value : "", 140);
    setBtnLoading(btnGardenWaterConfirm, true, "Menyiram...");
    let updated = null;
    let today = activeGardenToday || getClientWibDateStr();
    let streakIncreased = false;

    const wasBoth = activeGarden.last_watered_a === today && activeGarden.last_watered_b === today;
    let shieldUsed = false;
    let shieldEarned = false;

    if (!activeGarden.localOnly) {
      try {
        const res = await fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({
            type: "garden",
            action: "water",
            id: activeGarden.id,
            partner: activeGardenRole,
            note,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.garden) {
          updated = data.garden;
          today = data.today || today;
          streakIncreased = Boolean(data.streakIncreased);
          shieldUsed = Boolean(data.shieldUsed);
          shieldEarned = Boolean(data.shieldEarned);
        }
      } catch (_) {}
    }

    if (!updated) {
      const yesterday = getClientWibDateStr(-1);
      const twoDaysAgo = getClientWibDateStr(-2);
      const prevA = activeGarden.last_watered_a || null;
      const prevB = activeGarden.last_watered_b || null;
      const prevStreak = Math.max(1, Number(activeGarden.streak_count) || 1);
      const prevMeta = Object.assign({}, ensureGardenMeta(activeGarden));
      let shields = Math.max(0, Number(prevMeta.shields) || 0);
      const already = (activeGardenRole === "a" && prevA === today) || (activeGardenRole === "b" && prevB === today);
      const nextA = activeGardenRole === "a" ? today : prevA;
      const nextB = activeGardenRole === "b" ? today : prevB;
      const lastMax = [prevA, prevB].filter(Boolean).sort().pop() || null;
      let nextStreak = prevStreak;
      if (!already) {
        if (prevA !== today && prevB !== today) {
          if (lastMax === yesterday) nextStreak = prevStreak + 1;
          else if (lastMax === twoDaysAgo && shields > 0) { nextStreak = prevStreak + 1; shields -= 1; shieldUsed = true; }
          else nextStreak = 1;
        } else {
          nextStreak = prevStreak === 1 ? 2 : prevStreak;
        }
      }
      if (nextStreak > prevStreak && nextStreak % 7 === 0) { shields = Math.min(3, shields + 1); shieldEarned = true; }
      prevMeta.shields = shields;
      const notes = Array.isArray(prevMeta.notes) ? prevMeta.notes.slice(-9) : [];
      if (note) notes.push({ by: activeGardenRole, name: activeGardenRole === "a" ? activeGarden.partner_a : activeGarden.partner_b, text: note, at: new Date().toISOString() });
      prevMeta.notes = notes.slice(-10);
      streakIncreased = nextStreak > prevStreak;
      updated = Object.assign({}, activeGarden, {
        streak_count: nextStreak,
        last_watered_a: nextA,
        last_watered_b: nextB,
        daily_note: note || activeGarden.daily_note || "",
        meta: prevMeta,
      });
    }

    const prevHealth = computeGardenHealth(activeGarden, today);
    const waterIsoNow = new Date().toISOString();
    const updatedMeta = ensureGardenMeta(updated);
    updated.last_watered_at = waterIsoNow;
    updatedMeta.lastWateredAt = waterIsoNow;

    const nowBoth = updated.last_watered_a === today && updated.last_watered_b === today;
    activeGarden = updated;
    activeGardenToday = today;
    saveGardenToArchive(activeGarden);
    applyGardenVisuals(activeGarden);
    renderGardenHud(activeGarden, today);
    if (gardenNoteInput) gardenNoteInput.value = "";
    setModalOpen(gardenWaterModal, false);
    const st = getGardenStage(activeGarden.streak_count);
    if (prevHealth.state === "wilted") {
      if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
      if (audio.playWaxSealSfx) audio.playWaxSealSfx();
      showToast("🌿 Tanaman kembali segar & bercahaya!");
    } else if (nowBoth && !wasBoth) {
      triggerCoupleHarmonyFX();
      showToast("Harmoni Cahaya Berdua tercapai! Lentera naik ke langit");
    } else {
      if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
      if (audio.playWaxSealSfx) audio.playWaxSealSfx();
      const extra = shieldUsed ? " · Diselamatkan Perisai Embun" : (shieldEarned ? " · +1 Perisai Embun!" : "");
      showToast(streakIncreased ? `Streak naik ke Hari ${activeGarden.streak_count} (${st.name})${extra}` : `Cahaya & catatan hari ini tersimpan${extra}`);
    }
    if (typeof triggerGardenAiWhisper === "function") {
      triggerGardenAiWhisper({
        partnerA: activeGarden.partner_a,
        partnerB: activeGarden.partner_b,
        actorName: activeGardenRole === "a" ? activeGarden.partner_a : activeGarden.partner_b,
        streak: activeGarden.streak_count,
        stageName: st.name,
        bothWatered: nowBoth,
        note,
      });
    }
    setBtnLoading(btnGardenWaterConfirm, false);
  });

  // Love Pulse ("🤍 Kirim Rindu"), Sanctuary Drawer, Memory Wall, Couple Song, Invite & .ics
  if (btnGardenPulse) btnGardenPulse.addEventListener("click", async () => {
    if (!activeGarden) return;
    spawnLovePulseWaves(2);
    if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
    if (audio.playWaxSealSfx) audio.playWaxSealSfx();
    const senderName = activeGardenRole === "a" ? activeGarden.partner_a : activeGarden.partner_b;
    const pulse = { by: activeGardenRole, name: senderName, at: new Date().toISOString() };
    const nextMeta = Object.assign({}, ensureGardenMeta(activeGarden), { lastLovePulse: pulse });
    activeGarden = Object.assign({}, activeGarden, { meta: nextMeta });
    if (!activeGarden.localOnly) {
      try {
        const res = await fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({ type: "garden", action: "pulse", id: activeGarden.id, partner: activeGardenRole }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.garden) activeGarden = data.garden;
      } catch (_) {}
    }
    saveGardenToArchive(activeGarden);
    renderGardenHud(activeGarden, activeGardenToday);
    if (typeof triggerGardenAiWhisper === "function") {
      triggerGardenAiWhisper({
        partnerA: activeGarden.partner_a,
        partnerB: activeGarden.partner_b,
        actorName: senderName,
        streak: activeGarden.streak_count,
        stageName: getGardenStage(activeGarden.streak_count).name,
        bothWatered: false,
        note: "",
        isPulse: true,
      });
    }
    showToast(`${senderName} mengirim denyut rindu ke taman ini`);
  });

  if (btnGardenDrawerToggle && gardenDrawer) {
    btnGardenDrawerToggle.addEventListener("click", () => {
      const open = gardenDrawer.classList.contains("hidden");
      setModalOpen(gardenDrawer, open);
      if (open && activeGarden) renderGardenDrawerContent(activeGarden);
    });
  }
  if (btnGardenDrawerClose && gardenDrawer) btnGardenDrawerClose.addEventListener("click", () => setModalOpen(gardenDrawer, false));
  document.querySelectorAll(".garden-dtab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.gdtab || "journal";
      document.querySelectorAll(".garden-dtab").forEach((t) => {
        const on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".garden-dpanel").forEach((p) => {
        const on = p.dataset.gdpanel === target;
        p.classList.toggle("active", on);
        p.classList.toggle("hidden", !on);
      });
    });
  });

  if (btnGardenUploadPhoto && inputGardenPhotoFile) {
    btnGardenUploadPhoto.addEventListener("click", () => inputGardenPhotoFile.click());
    inputGardenPhotoFile.addEventListener("change", async () => {
      const file = inputGardenPhotoFile.files && inputGardenPhotoFile.files[0];
      if (!file || !activeGarden) return;
      try {
        const dataUrl = await compressPhotoToDataUrl(file);
        if (!dataUrl) { showToast("Gagal memproses foto"); return; }
        const nextMeta = Object.assign({}, ensureGardenMeta(activeGarden), { photo: dataUrl });
        activeGarden = Object.assign({}, activeGarden, { meta: nextMeta });
        if (!activeGarden.localOnly) {
          await fetch("/api/bouquet", {
            method: "PATCH",
            headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
            body: JSON.stringify({ type: "garden", action: "photo", id: activeGarden.id, photo: dataUrl }),
          }).catch(() => {});
        }
        saveGardenToArchive(activeGarden);
        renderGardenDrawerContent(activeGarden);
        showToast("Foto Polaroid berdua diperbarui");
      } catch (_) {
        showToast("Ukuran foto terlalu besar — coba foto lain");
      } finally {
        inputGardenPhotoFile.value = "";
      }
    });
  }
  if (btnGardenClearPhoto) {
    btnGardenClearPhoto.addEventListener("click", async () => {
      if (!activeGarden) return;
      const nextMeta = Object.assign({}, ensureGardenMeta(activeGarden), { photo: "" });
      activeGarden = Object.assign({}, activeGarden, { meta: nextMeta });
      if (!activeGarden.localOnly) {
        fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({ type: "garden", action: "photo", id: activeGarden.id, photo: "" }),
        }).catch(() => {});
      }
      saveGardenToArchive(activeGarden);
      renderGardenDrawerContent(activeGarden);
      showToast("Foto Polaroid dihapus");
    });
  }

  async function saveGardenMusicChoice(music) {
    if (!activeGarden || !music) return;
    const nextMeta = Object.assign({}, ensureGardenMeta(activeGarden), { music });
    activeGarden = Object.assign({}, activeGarden, { meta: nextMeta });
    applyGardenMusic(activeGarden);
    if (!activeGarden.localOnly) {
      fetch("/api/bouquet", {
        method: "PATCH",
        headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
        body: JSON.stringify({ type: "garden", action: "song", id: activeGarden.id, music }),
      }).catch(() => {});
    }
    saveGardenToArchive(activeGarden);
  }
  if (gardenMusicPresets) {
    gardenMusicPresets.querySelectorAll("[data-gtrack]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.gtrack || "lana_yb";
        saveGardenMusicChoice({ type: "track", source: id, label: btn.textContent || id });
        showToast(`Lagu taman diatur ke ${btn.textContent || id}`);
      });
    });
  }
  if (btnGardenSaveMusic && inputGardenMusicUrl) {
    btnGardenSaveMusic.addEventListener("click", () => {
      if (!window.AudioStudio.parseOnlineMusicInput) return;
      const parsed = window.AudioStudio.parseOnlineMusicInput(inputGardenMusicUrl.value);
      if (!parsed.ok) { showToast(parsed.error || "Link lagu tidak valid"); return; }
      saveGardenMusicChoice({ type: parsed.type, source: parsed.source, label: parsed.label });
      inputGardenMusicUrl.value = "";
      showToast("Lagu khusus taman berdua disimpan");
    });
  }

  if (btnGardenIcs) btnGardenIcs.addEventListener("click", () => {
    if (!activeGarden) return;
    const url = `${CANONICAL_ORIGIN}/?garden=${encodeURIComponent(activeGarden.id)}`;
    const todayCompact = getClientWibDateStr().replace(/-/g, "");
    const title = `Siram Taman Berdua: ${activeGarden.partner_a} & ${activeGarden.partner_b}`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Florist Odyssia//Taman Berdua//ID",
      "BEGIN:VEVENT",
      `UID:garden-${activeGarden.id}@floristodyssia.vercel.app`,
      `DTSTAMP:${todayCompact}T130000Z`,
      `DTSTART;TZID=Asia/Jakarta:${todayCompact}T200000`,
      `DTEND;TZID=Asia/Jakarta:${todayCompact}T201000`,
      "RRULE:FREQ=DAILY",
      `SUMMARY:${title.replace(/[\r\n,;]/g, " ")}`,
      `DESCRIPTION:Buka tautan untuk menyiram cahaya hari ini: ${url}`,
      `URL:${url}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT0M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Saatnya menyiram Taman Berdua!",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Florist-Odyssia-Taman-Berdua.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast("Pengingat harian 20.00 WIB diunduh");
  });

  if (btnGardenShowInvite) btnGardenShowInvite.addEventListener("click", () => { if (activeGarden) openGardenInviteModal(activeGarden); });
  if (btnInviteEnter) btnInviteEnter.addEventListener("click", () => setModalOpen(gardenInviteModal, false));
  if (gardenInviteModal) gardenInviteModal.addEventListener("click", (e) => { if (e.target === gardenInviteModal) setModalOpen(gardenInviteModal, false); });
  if (btnInviteCopy) btnInviteCopy.addEventListener("click", async () => {
    const txt = inviteUrlText ? inviteUrlText.textContent : "";
    if (!txt) return;
    try { await navigator.clipboard.writeText(txt); showToast("Tautan undangan disalin"); }
    catch (_) { showToast(txt); }
  });

  if (btnGardenShare) btnGardenShare.addEventListener("click", async () => {
    if (!activeGarden) return;
    let shareUrl = `${CANONICAL_ORIGIN}/?garden=${encodeURIComponent(activeGarden.id)}`;
    if (activeGarden.localOnly) {
      shareUrl = `${CANONICAL_ORIGIN}/#garden=${encodeGiftPayload(activeGarden)}`;
    }
    const shareText = `Rawat Taman Berdua "${activeGarden.partner_a} & ${activeGarden.partner_b}" (🔥 Streak ${Math.max(1, Number(activeGarden.streak_count) || 1)} hari) di Florist Odyssia:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Taman Berdua — ${activeGarden.partner_a} & ${activeGarden.partner_b}`, text: shareText, url: shareUrl });
        return;
      }
    } catch (_) {}
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("✓ Link Taman Berdua disalin!");
    } catch (_) {
      showToast(shareUrl);
    }
  });

  // =========================================================================
  // 8. Optional Google Login (Supabase OAuth) & Cloud Sync
  // =========================================================================
  function getAuthHeaders() {
    if (currentAuthSession && typeof currentAuthSession.access_token === "string" && currentAuthSession.access_token.length > 20) {
      return { Authorization: `Bearer ${currentAuthSession.access_token}` };
    }
    return {};
  }

  function isDeveloperUser(user) {
    return Boolean(user && typeof user.email === "string" && user.email.trim().toLowerCase() === DEV_ADMIN_EMAIL);
  }

  function syncDevAccessUI(user) {
    const isDev = isDeveloperUser(user);
    if (btnDevStudio) {
      btnDevStudio.hidden = !isDev;
      btnDevStudio.classList.toggle("hidden", !isDev);
    }
    if (btnAuthDevStudio) {
      btnAuthDevStudio.hidden = !isDev;
      btnAuthDevStudio.classList.toggle("hidden", !isDev);
    }
    if (!isDev && devSuiteModal && !devSuiteModal.classList.contains("hidden")) {
      setModalOpen(devSuiteModal, false);
    }
  }

  function renderAuthUI(user) {
    syncDevAccessUI(user);
    if (btnUseGoogleEmail) {
      const hasEmail = Boolean(user && typeof user.email === "string" && user.email.includes("@"));
      btnUseGoogleEmail.classList.toggle("hidden", !hasEmail);
      if (hasEmail) {
        btnUseGoogleEmail.textContent = `Gunakan ${user.email.trim()}`;
        if (state.selfLoveMode && !state.capsuleEmail) {
          state.capsuleEmail = user.email.trim();
          if (inputCapsuleEmail) inputCapsuleEmail.value = state.capsuleEmail;
        }
      }
    }
    if (!btnGoogleLogin || !btnAuthProfile) return;
    if (!user) {
      btnGoogleLogin.hidden = false;
      btnGoogleLogin.classList.remove("hidden");
      btnAuthProfile.hidden = true;
      btnAuthProfile.classList.add("hidden");
      btnAuthProfile.setAttribute("aria-expanded", "false");
      if (authMenuPopover) setModalOpen(authMenuPopover, false);
      return;
    }
    const meta = user.user_metadata || {};
    const fullName = clampText(meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Tamu"), 48) || "Tamu";
    const firstName = fullName.split(/\s+/)[0] || fullName;
    const initial = (firstName[0] || "F").toUpperCase();
    const avatarUrl = typeof meta.avatar_url === "string" && /^https:\/\//i.test(meta.avatar_url)
      ? meta.avatar_url
      : (typeof meta.picture === "string" && /^https:\/\//i.test(meta.picture) ? meta.picture : "");

    if (authUserName) authUserName.textContent = firstName;
    if (authMenuName) authMenuName.textContent = fullName;
    if (authMenuEmail) authMenuEmail.textContent = user.email || "";
    if (authAvatarFallback) authAvatarFallback.textContent = initial;

    if (authAvatarImg && authAvatarFallback) {
      if (avatarUrl) {
        authAvatarImg.onload = () => {
          authAvatarImg.classList.remove("hidden");
          authAvatarFallback.classList.add("hidden");
        };
        authAvatarImg.onerror = () => {
          authAvatarImg.classList.add("hidden");
          authAvatarFallback.classList.remove("hidden");
        };
        if (authAvatarImg.getAttribute("src") !== avatarUrl) authAvatarImg.src = avatarUrl;
      } else {
        authAvatarImg.classList.add("hidden");
        authAvatarFallback.classList.remove("hidden");
      }
    }

    btnGoogleLogin.hidden = true;
    btnGoogleLogin.classList.add("hidden");
    btnAuthProfile.hidden = false;
    btnAuthProfile.classList.remove("hidden");
  }

  async function upsertCloudConservatoryItem(itemType, itemKey, fields) {
    if (!supabaseClient || !currentAuthUser || !itemKey) return;
    try {
      const safeKey = String(itemKey).slice(0, 240);
      const safeUrl = /^https:\/\//i.test(String(fields.url || "")) ? String(fields.url).slice(0, 512) : `${CANONICAL_ORIGIN}/`;
      await supabaseClient.from("user_conservatory").upsert({
        user_id: currentAuthUser.id,
        item_type: itemType === "garden" ? "garden" : "bouquet",
        item_key: safeKey,
        title: String(fields.title || "").slice(0, 120),
        sender: String(fields.sender || "").slice(0, 80),
        saved_date: String(fields.saved_date || "").slice(0, 32),
        url: safeUrl,
        meta: fields.meta && typeof fields.meta === "object" ? fields.meta : {},
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,item_type,item_key" });
    } catch (_) {}
  }

  async function deleteCloudConservatoryItem(itemType, itemKey) {
    if (!supabaseClient || !currentAuthUser || !itemKey) return;
    try {
      await supabaseClient
        .from("user_conservatory")
        .delete()
        .eq("user_id", currentAuthUser.id)
        .eq("item_type", itemType === "garden" ? "garden" : "bouquet")
        .eq("item_key", String(itemKey).slice(0, 240));
    } catch (_) {}
  }

  async function syncCloudConservatoryAndGardens() {
    if (!supabaseClient || !currentAuthUser || cloudSyncInFlight) return;
    cloudSyncInFlight = true;
    try {
      const uid = currentAuthUser.id;
      const localBouquets = loadConservatory();
      const localSent = loadSentBouquets();
      const localGardens = loadGardenArchive();
      const localPresets = loadMyPresets();
      const batch = [];
      localBouquets.forEach((b) => {
        if (!b || !b.url) return;
        const safeUrl = /^https:\/\//i.test(String(b.url)) ? String(b.url).slice(0, 512) : "";
        if (!safeUrl) return;
        batch.push({
          user_id: uid,
          item_type: "bouquet",
          item_key: String(b.id || safeUrl).slice(0, 240),
          title: String(b.title || "Buket 3D").slice(0, 120),
          sender: String(b.sender || "").slice(0, 80),
          saved_date: String(b.date || "").slice(0, 32),
          url: safeUrl,
          meta: { id: b.id || "" },
          updated_at: new Date().toISOString(),
        });
      });
      localSent.forEach((s) => {
        if (!s || !s.url) return;
        const safeUrl = /^https:\/\//i.test(String(s.url)) ? String(s.url).slice(0, 512) : "";
        if (!safeUrl) return;
        batch.push({
          user_id: uid,
          item_type: "sent",
          item_key: String(s.id || safeUrl).slice(0, 240),
          title: String(s.title || "Buket 3D").slice(0, 120),
          sender: String(s.recipient || "Seseorang").slice(0, 80),
          saved_date: String(s.date || "").slice(0, 32),
          url: safeUrl,
          meta: { id: s.id || "", recipient: s.recipient || "" },
          updated_at: new Date().toISOString(),
        });
      });
      localGardens.forEach((g) => {
        if (!g || !g.id || g.localOnly) return;
        const gm = Object.assign({}, ensureGardenMeta(g));
        delete gm.photo;
        const gSummary = {
          id: g.id,
          partner_a: g.partner_a,
          partner_b: g.partner_b,
          flower_type: g.flower_type,
          flower_words: g.flower_words,
          world_theme: g.world_theme,
          tint: g.tint,
          streak_count: g.streak_count,
          last_watered_a: g.last_watered_a,
          last_watered_b: g.last_watered_b,
          daily_note: g.daily_note,
          anniversary_date: g.anniversary_date || gm.anniversary || null,
          capsule_7_msg: g.capsule_7_msg || gm.capsule7 || "",
          capsule_30_msg: g.capsule_30_msg || gm.capsule30 || "",
          music_type: g.music_type || (gm.music && gm.music.type) || "default",
          music_source: g.music_source || (gm.music && gm.music.source) || "default",
          shield_count: Number.isFinite(Number(gm.shields)) ? Number(gm.shields) : 1,
          last_pulse_by: g.last_pulse_by || (gm.lastLovePulse && gm.lastLovePulse.name) || "",
          last_pulse_at: g.last_pulse_at || (gm.lastLovePulse && gm.lastLovePulse.at) || null,
          created_at: g.created_at || null,
          meta: gm,
        };
        batch.push({
          user_id: uid,
          item_type: "garden",
          item_key: String(g.id).slice(0, 240),
          title: `${g.partner_a || "A"} & ${g.partner_b || "B"}`.slice(0, 120),
          sender: `Streak ${Math.max(1, Number(g.streak_count) || 1)} hari`,
          saved_date: String(g.last_watered_a || g.last_watered_b || getClientWibDateStr()).slice(0, 32),
          url: `${CANONICAL_ORIGIN}/?garden=${encodeURIComponent(g.id)}`,
          meta: gSummary,
          updated_at: new Date().toISOString(),
        });
      });
      localPresets.forEach((pr) => {
        if (!pr || !pr.id) return;
        batch.push({
          user_id: uid,
          item_type: "preset",
          item_key: String(pr.id).slice(0, 240),
          title: String(pr.label || "Racikan").slice(0, 120),
          sender: "Racikanku",
          saved_date: todayIsoDate(),
          url: `${CANONICAL_ORIGIN}/`,
          meta: pr,
          updated_at: new Date().toISOString(),
        });
      });

      if (batch.length > 0) {
        await supabaseClient
          .from("user_conservatory")
          .upsert(batch, { onConflict: "user_id,item_type,item_key" });
      }

      const { data: cloudRows, error: cloudErr } = await supabaseClient
        .from("user_conservatory")
        .select("item_type,item_key,title,sender,saved_date,url,meta")
        .eq("user_id", uid)
        .order("updated_at", { ascending: false })
        .limit(100);

      if (!cloudErr && Array.isArray(cloudRows)) {
        const mergedBouquets = new Map();
        cloudRows.filter((r) => r.item_type === "bouquet").forEach((r) => {
          const u = /^https:\/\//i.test(String(r.url || "")) ? r.url : "";
          if (!u) return;
          mergedBouquets.set(u, {
            id: (r.meta && r.meta.id) || "",
            title: r.title || "Buket 3D",
            sender: r.sender || "Pengirim Rahasia",
            date: r.saved_date || "",
            url: u,
          });
        });
        localBouquets.forEach((b) => {
          if (b && b.url && !mergedBouquets.has(b.url)) mergedBouquets.set(b.url, b);
        });
        try {
          localStorage.setItem(CONSERVATORY_KEY, JSON.stringify([...mergedBouquets.values()].slice(0, 30)));
        } catch (_) {}

        const mergedSent = new Map();
        cloudRows.filter((r) => r.item_type === "sent").forEach((r) => {
          const u = /^https:\/\//i.test(String(r.url || "")) ? r.url : "";
          if (!u) return;
          mergedSent.set(u, {
            id: (r.meta && r.meta.id) || "",
            title: r.title || "Buket 3D",
            recipient: (r.meta && r.meta.recipient) || r.sender || "Seseorang",
            date: r.saved_date || "",
            url: u,
          });
        });
        localSent.forEach((s) => {
          if (s && s.url && !mergedSent.has(s.url)) mergedSent.set(s.url, s);
        });
        try {
          const { data: mySentRows, error: msErr } = await supabaseClient
            .from("bouquets")
            .select("id,payload,created_at")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(20);
          if (!msErr && Array.isArray(mySentRows)) {
            mySentRows.forEach((b) => {
              if (!b || !b.id) return;
              const u = `${CANONICAL_ORIGIN}/g/${b.id}`;
              if (mergedSent.has(u)) return;
              const pl = b.payload || {};
              const fmB = getFlowerMeta(pl.f || pl.flower || "peony_higanbana");
              mergedSent.set(u, {
                id: b.id,
                title: fmB.short || fmB.name,
                recipient: pl.r || pl.recipient || "Seseorang",
                date: String(b.created_at || "").slice(0, 10),
                url: u,
              });
            });
          }
        } catch (_) {}
        try {
          localStorage.setItem(SENT_BOUQUETS_KEY, JSON.stringify([...mergedSent.values()].slice(0, 30)));
        } catch (_) {}

        const mergedGardens = new Map();
        const mergeGardenRow = (g) => {
          if (!g || !g.id) return;
          const prev = mergedGardens.get(g.id);
          if (!prev || (Number(g.streak_count) || 1) >= (Number(prev.streak_count) || 1)) {
            mergedGardens.set(g.id, g);
          }
        };
        cloudRows.filter((r) => r.item_type === "garden" && r.meta && r.meta.id).forEach((r) => mergeGardenRow(r.meta));
        localGardens.forEach(mergeGardenRow);

        try {
          let { data: linkedGardens, error: lgErr } = await supabaseClient
            .from("couple_gardens")
            .select("id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,anniversary_date,capsule_7_msg,capsule_30_msg,music_type,music_source,shared_photo,memory_logs,last_pulse_by,last_pulse_at,shield_count,extra_data,meta,owner_a_id,owner_b_id,created_at")
            .or(`owner_a_id.eq.${uid},owner_b_id.eq.${uid},user_id.eq.${uid},partner_b_user_id.eq.${uid}`)
            .limit(20);
          if (lgErr) {
            const fbMeta = await supabaseClient
              .from("couple_gardens")
              .select("id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,meta,created_at")
              .or(`owner_a_id.eq.${uid},owner_b_id.eq.${uid},user_id.eq.${uid},partner_b_user_id.eq.${uid}`)
              .limit(20);
            linkedGardens = fbMeta.data;
            lgErr = fbMeta.error;
          }
          if (lgErr) {
            const fb = await supabaseClient
              .from("couple_gardens")
              .select("id,partner_a,partner_b,flower_type,flower_words,world_theme,tint,streak_count,last_watered_a,last_watered_b,daily_note,created_at")
              .or(`user_id.eq.${uid},partner_b_user_id.eq.${uid}`)
              .limit(20);
            linkedGardens = fb.data;
            lgErr = fb.error;
          }
          if (!lgErr && Array.isArray(linkedGardens)) {
            linkedGardens.forEach((lg) => {
              ensureGardenMeta(lg);
              mergeGardenRow(lg);
            });
          }
        } catch (_) {}

        try {
          localStorage.setItem(GARDEN_ARCHIVE_KEY, JSON.stringify([...mergedGardens.values()].slice(0, 20)));
        } catch (_) {}

        // Sync extended types (group & oracle) separately so core sync never fails if SQL constraint not yet migrated
        try {
          const extBatch = [];
          loadLocalGroups().forEach((grp) => {
            if (!grp || !grp.id || grp.localOnly) return;
            extBatch.push({
              user_id: uid,
              item_type: "group",
              item_key: String(grp.id).slice(0, 240),
              title: String(grp.title || "Buket Grup").slice(0, 120),
              sender: String(grp.recipient || "Sahabat").slice(0, 80),
              saved_date: todayIsoDate(),
              url: `${CANONICAL_ORIGIN}/?group=${encodeURIComponent(grp.id)}`,
              meta: { id: grp.id, title: grp.title, recipient: grp.recipient, occasion: grp.occasion, is_delivered: Boolean(grp.is_delivered), count: Array.isArray(grp.contributions) ? grp.contributions.length : 0 },
              updated_at: new Date().toISOString(),
            });
          });
          loadOracleHistory().forEach((o) => {
            if (!o || !o.date) return;
            extBatch.push({
              user_id: uid,
              item_type: "oracle",
              item_key: String(o.date).slice(0, 240),
              title: String(o.flowerName || "Bunga Takdir").slice(0, 120),
              sender: String(o.energyWord || "").slice(0, 80),
              saved_date: String(o.date).slice(0, 32),
              url: `${CANONICAL_ORIGIN}/`,
              meta: { date: o.date, flowerId: o.flowerId, flowerName: o.flowerName, latin: o.latin, luckyColorId: o.luckyColorId, luckyColorName: o.luckyColorName, luckyHex: o.luckyHex, energyWord: o.energyWord, philosophy: String(o.philosophy || "").slice(0, 220), reflection: String(o.reflection || "").slice(0, 220) },
              updated_at: new Date().toISOString(),
            });
          });
          if (extBatch.length > 0) {
            await supabaseClient.from("user_conservatory").upsert(extBatch, { onConflict: "user_id,item_type,item_key" });
          }
          const mergedGroups = new Map();
          loadLocalGroups().forEach((g) => { if (g && g.id) mergedGroups.set(g.id, g); });
          cloudRows.filter((r) => r.item_type === "group" && r.meta && r.meta.id).forEach((r) => {
            if (!mergedGroups.has(r.meta.id)) {
              mergedGroups.set(r.meta.id, {
                id: r.meta.id, title: r.meta.title || r.title, recipient: r.meta.recipient || r.sender,
                occasion: r.meta.occasion || "wisuda", is_delivered: Boolean(r.meta.is_delivered), contributions: [],
              });
            }
          });
          try {
            const { data: myGroups, error: mgErr } = await supabaseClient
              .from("group_bouquets")
              .select("id,title,recipient,occasion,creator_name,wrap_paper,world_theme,contributions,is_delivered,delivered_bouquet_id,created_at")
              .eq("creator_user_id", uid)
              .limit(15);
            if (!mgErr && Array.isArray(myGroups)) {
              myGroups.forEach((mg) => { if (mg && mg.id) mergedGroups.set(mg.id, mg); });
            }
          } catch (_) {}
          localStorage.setItem(GROUP_ARCHIVE_KEY, JSON.stringify([...mergedGroups.values()].slice(0, 15)));

          const mergedOracles = new Map();
          loadOracleHistory().forEach((o) => { if (o && o.date) mergedOracles.set(o.date, o); });
          cloudRows.filter((r) => r.item_type === "oracle" && r.meta && r.meta.date).forEach((r) => {
            if (!mergedOracles.has(r.meta.date)) mergedOracles.set(r.meta.date, r.meta);
          });
          localStorage.setItem(ORACLE_HISTORY_KEY, JSON.stringify([...mergedOracles.values()].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 14)));
        } catch (_) {}

        const mergedPresets = new Map();
        cloudRows.filter((r) => r.item_type === "preset" && r.meta && r.meta.id).forEach((r) => {
          mergedPresets.set(r.meta.id, r.meta);
        });
        localPresets.forEach((pr) => {
          if (pr && pr.id && !mergedPresets.has(pr.id)) mergedPresets.set(pr.id, pr);
        });
        saveMyPresetsList([...mergedPresets.values()]);
        renderMyPresets();
      }

      updateLandingConservatoryBadge();
      if (conservatoryModal && !conservatoryModal.classList.contains("hidden")) {
        renderConservatoryModal();
      }
    } catch (_) {
    } finally {
      cloudSyncInFlight = false;
    }
  }

  async function waitForSupabaseGlobal(maxMs = 4500) {
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      if (window.supabase && typeof window.supabase.createClient === "function") return true;
      await new Promise((r) => setTimeout(r, 120));
    }
    return false;
  }

  async function initSupabaseAuth() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("/api/bouquet?config=1", { cache: "no-store" });
      if (!res.ok) return;
      const cfg = await res.json();
      if (!cfg || !cfg.configured || !cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
      const ready = await waitForSupabaseGlobal();
      if (!ready) return;

      supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });

      const { data } = await supabaseClient.auth.getSession();
      currentAuthSession = data && data.session ? data.session : null;
      currentAuthUser = currentAuthSession && currentAuthSession.user ? currentAuthSession.user : null;
      renderAuthUI(currentAuthUser);
      if (currentAuthUser) syncCloudConservatoryAndGardens();

      supabaseClient.auth.onAuthStateChange((event, session) => {
        currentAuthSession = session || null;
        currentAuthUser = session && session.user ? session.user : null;
        renderAuthUI(currentAuthUser);
        if (event === "SIGNED_IN" && currentAuthUser) {
          try {
            const cleanUrl = new URL(window.location.href);
            if (cleanUrl.searchParams.has("code")) {
              cleanUrl.searchParams.delete("code");
              window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
            }
          } catch (_) {}
          syncCloudConservatoryAndGardens();
          const meta = currentAuthUser.user_metadata || {};
          const nm = clampText(meta.full_name || meta.name || "Tamu", 32).split(/\s+/)[0] || "Tamu";
          showToast(`Masuk sebagai ${nm} · Koleksi tersinkron`);
        } else if (event === "SIGNED_OUT") {
          showToast("Anda telah keluar dari akun Google");
        }
      });
    } catch (_) {}
  }

  if (btnGoogleLogin) {
    btnGoogleLogin.addEventListener("click", async () => {
      if (!supabaseClient) {
        showToast("Login Google sedang disiapkan — coba sebentar lagi");
        return;
      }
      btnGoogleLogin.disabled = true;
      try {
        const isLocalHost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        const redirectTo = isLocalHost ? window.location.origin : "https://floristodyssia.vercel.app/";
        const { error } = await supabaseClient.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) {
          console.error("[Auth] Google OAuth error:", error.message || error);
          showToast("Gagal membuka login Google");
        }
      } catch (_) {
        showToast("Gagal membuka login Google");
      } finally {
        btnGoogleLogin.disabled = false;
      }
    });
  }
  if (btnAuthProfile && authMenuPopover) {
    btnAuthProfile.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = authMenuPopover.classList.contains("hidden");
      closeHeaderPopovers();
      if (willOpen) {
        setModalOpen(authMenuPopover, true);
        btnAuthProfile.setAttribute("aria-expanded", "true");
      }
    });
  }
  if (btnAuthConservatory) {
    btnAuthConservatory.addEventListener("click", () => {
      closeHeaderPopovers();
      if (currentAuthUser) syncCloudConservatoryAndGardens();
      renderConservatoryModal();
      setModalOpen(conservatoryModal, true);
    });
  }
  if (btnAuthGardens) {
    btnAuthGardens.addEventListener("click", () => {
      closeHeaderPopovers();
      openGardenCreateModal();
    });
  }
  if (btnAuthSignOut) {
    btnAuthSignOut.addEventListener("click", async () => {
      closeHeaderPopovers();
      if (!supabaseClient) return;
      try { await supabaseClient.auth.signOut(); } catch (_) {}
    });
  }

  // =========================================================================
  // 8B. Maison Developer Suite (strictly for verified odyssiaaa@gmail.com)
  // =========================================================================
  let devSelectedTier = "perm_basic";
  let devRadarMode = "bouquets";
  let devRadarQuery = "";
  let devRadarStatus = "all";
  let devWishFilter = "all";
  let devEditingBouquetId = "";
  let devPreviewTimer = null;
  let devPreviewReqId = 0;
  let devCachedBouquets = [];
  let devCachedGroups = [];
  let devCachedWishes = [];

  function formatIdr(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    return "Rp" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function buildWaConfirmationReply({ recipient, shortUrl, tier }) {
    const rec = String(recipient || "Kak").trim() || "Kak";
    const pkgLabel = tier === "vip_custom"
      ? "VIP Bespoke"
      : (tier === "perm_melodi" ? "Melodi & Kenangan" : "Basic Permanen");
    return [
      `Halo Kak, terima kasih banyak sudah memesan di Florist Odyssia — Maison de Sang ✨`,
      ``,
      `Buket digital untuk *${rec}* sudah resmi kami aktifkan dengan status *✦ Abadi · Permanen* (Paket ${pkgLabel}).`,
      `Tautan berikut akan aktif selamanya dan dapat dibuka kapan saja beserta musik & surat kenangannya:`,
      `${shortUrl}`,
      ``,
      `Bila ada salah ketik nama/pesan atau ingin penyesuaian lagu, silakan kabari kami ya. Semoga hadiahnya membawa kehangatan 🌹`,
    ].join("\n");
  }

  function extractDevCode(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (/^[A-Za-z0-9_-]{5,16}$/.test(s)) return s;
    const m = s.match(/(?:\/g\/|[?&]g=)([A-Za-z0-9_-]{5,16})(?:[/?#&]|$)/);
    return m ? m[1] : "";
  }

  async function callDevApi(payload) {
    if (!isDeveloperUser(currentAuthUser)) {
      throw new Error("Akses khusus developer Florist Odyssia");
    }
    let token = currentAuthSession && typeof currentAuthSession.access_token === "string"
      ? currentAuthSession.access_token
      : "";
    if (supabaseClient && supabaseClient.auth && typeof supabaseClient.auth.getSession === "function") {
      try {
        const sess = await supabaseClient.auth.getSession();
        if (sess && sess.data && sess.data.session && sess.data.session.access_token) {
          currentAuthSession = sess.data.session;
          token = sess.data.session.access_token;
        }
      } catch (_) {}
    }
    if (!token || token.length < 20) {
      throw new Error("Sesi login Google kedaluwarsa — silakan login ulang");
    }
    const res = await fetch("/api/bouquet", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const msg = (data && data.error) || (res.status === 403 ? "HTTP 403: Akses developer ditolak" : `Permintaan gagal (${res.status})`);
      throw new Error(msg);
    }
    return data;
  }

  function devFormatDate(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    } catch (_) {
      return String(iso).slice(0, 10);
    }
  }

  function devTierLabel(tier) {
    if (tier === "perm_melodi") return "Melodi 15k";
    if (tier === "vip_custom") return "VIP Bespoke";
    if (tier === "perm_basic" || tier === "permanent") return "Basic 5k";
    return "Gratis 7H";
  }

  function makeDevBtn(label, className, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  }

  function populateDevWeeklySelect() {
    if (!devWeeklyThemeSelect) return;
    devWeeklyThemeSelect.textContent = "";
    const autoOpt = document.createElement("option");
    autoOpt.value = "auto";
    autoOpt.textContent = "↺ Rotasi Otomatis (Sesuai Minggu ISO)";
    devWeeklyThemeSelect.appendChild(autoOpt);
    WEEKLY_SANCTUARY_BLOOMS.forEach((b, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${idx + 1}. ${b.name} (${b.world})`;
      devWeeklyThemeSelect.appendChild(opt);
    });
    const wb = getWeeklySanctuaryBloom();
    devWeeklyThemeSelect.value = wb.isOverride && wb.overrideIndex >= 0 ? String(wb.overrideIndex) : "auto";
    if (devWeeklyCurrentStatus) {
      devWeeklyCurrentStatus.textContent = wb.isOverride
        ? `Manual Override aktif: ${wb.name}`
        : `Rotasi Otomatis (Minggu ${wb.week}): ${wb.name}`;
    }
  }

  function closeDevQuickEdit() {
    devEditingBouquetId = "";
    if (devQuickEditBox) {
      devQuickEditBox.hidden = true;
      devQuickEditBox.classList.add("hidden");
    }
  }

  function openDevQuickEdit(item) {
    if (!devQuickEditBox || !item) return;
    devEditingBouquetId = item.id;
    if (devEditCodeBadge) devEditCodeBadge.textContent = item.id;
    if (devEditRecipient) devEditRecipient.value = item.recipient === "Tanpa Nama" ? "" : (item.recipient || "");
    if (devEditSender) devEditSender.value = item.sender || "";
    if (devEditWord) devEditWord.value = item.word || "";
    if (devEditMessage) devEditMessage.value = item.message || "";
    if (devEditMusicUrl) {
      if (item.musicType === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(String(item.musicSource || ""))) {
        devEditMusicUrl.value = `https://youtu.be/${item.musicSource}`;
      } else if (item.musicType === "url" && /^https:\/\//i.test(String(item.musicSource || ""))) {
        devEditMusicUrl.value = item.musicSource;
      } else {
        devEditMusicUrl.value = "";
      }
    }
    devQuickEditBox.hidden = false;
    devQuickEditBox.classList.remove("hidden");
    try { devQuickEditBox.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
  }

  function renderDevBouquetList() {
    if (!devBouquetList) return;
    devBouquetList.textContent = "";
    const q = devRadarQuery.trim().toLowerCase();
    const filtered = devCachedBouquets.filter((item) => {
      if (devRadarStatus === "permanent" && !item.is_permanent) return false;
      if (devRadarStatus === "active" && item.status !== "active") return false;
      if (devRadarStatus === "expired" && item.status !== "expired") return false;
      if (devRadarStatus === "capsule" && !item.is_capsule) return false;
      if (q) {
        const hay = `${item.id || ""} ${item.recipient || ""} ${item.sender || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "dev-empty-state";
      empty.textContent = devCachedBouquets.length
        ? "Tidak ada buket yang cocok dengan pencarian/filter ini."
        : "Belum ada buket di database.";
      devBouquetList.appendChild(empty);
      return;
    }
    filtered.forEach((item) => {
      const row = document.createElement("div");
      row.className = "dev-radar-row";

      const top = document.createElement("div");
      top.className = "dev-row-top";

      const info = document.createElement("div");
      info.className = "dev-row-info";
      const nameEl = document.createElement("strong");
      nameEl.className = "dev-row-title";
      nameEl.textContent = item.recipient || "Tanpa Nama";
      const codeEl = document.createElement("span");
      codeEl.className = "dev-code-pill";
      codeEl.textContent = item.id;
      info.appendChild(nameEl);
      info.appendChild(codeEl);
      if (item.is_capsule) {
        const capTag = document.createElement("span");
        capTag.className = "dev-capsule-chip";
        capTag.textContent = item.capsule_notified ? "✉ Kapsul Terkirim" : "⏳ Kapsul";
        info.appendChild(capTag);
      }

      const badge = document.createElement("span");
      badge.className = "dev-status-badge " + (item.is_permanent ? "is-perm" : (item.status === "expired" ? "is-expired" : "is-active"));
      if (item.is_permanent) {
        badge.textContent = "✦ Permanen";
      } else if (item.status === "expired") {
        badge.textContent = "✕ Kedaluwarsa";
      } else {
        const expMs = item.expires_at ? Date.parse(item.expires_at) : 0;
        const dLeft = expMs ? Math.max(0, Math.ceil((expMs - Date.now()) / 86400000)) : 7;
        badge.textContent = `◷ Aktif ${dLeft}H`;
      }
      top.appendChild(info);
      top.appendChild(badge);

      const meta = document.createElement("div");
      meta.className = "dev-row-meta";
      const parts = [
        item.sender ? `Dari ${item.sender}` : "",
        devTierLabel(item.tier),
        item.word ? `Word: ${item.word}` : "",
        devFormatDate(item.created_at),
      ].filter(Boolean);
      meta.textContent = parts.join(" · ");

      const actions = document.createElement("div");
      actions.className = "dev-row-actions";
      const btnEdit = makeDevBtn("✎ Edit Cepat", "dev-action-btn is-edit", () => openDevQuickEdit(item));
      actions.appendChild(btnEdit);
      if (!item.is_permanent) {
        const btnPerm = makeDevBtn("✦ Jadikan Permanen", "dev-action-btn is-gold", async () => {
          btnPerm.classList.add("is-loading");
          try {
            await callDevApi({ action: "dev_make_permanent", code: item.id, tier: "perm_basic" });
            showToast(`✦ ${item.id} diaktifkan permanen!`);
            await Promise.all([loadDevLists(), loadDevStats()]);
          } catch (err) {
            showToast(err.message || "Gagal mengaktifkan permanen");
          } finally {
            btnPerm.classList.remove("is-loading");
          }
        });
        actions.appendChild(btnPerm);
      }
      const btnExt = makeDevBtn("+7 Hari", "dev-action-btn", async () => {
        btnExt.classList.add("is-loading");
        try {
          await callDevApi({ action: "dev_update_bouquet", code: item.id, mode: "extend_7d" });
          showToast(`◷ ${item.id} diperpanjang +7 hari`);
          await Promise.all([loadDevLists(), loadDevStats()]);
        } catch (err) {
          showToast(err.message || "Gagal memperpanjang");
        } finally {
          btnExt.classList.remove("is-loading");
        }
      });
      const btnPrev = makeDevBtn("↗ Pratinjau", "dev-action-btn", () => {
        window.open(`${CANONICAL_ORIGIN}/g/${encodeURIComponent(item.id)}`, "_blank", "noopener,noreferrer");
      });
      const btnCopy = makeDevBtn("⧉ Salin", "dev-action-btn", async () => {
        const url = `${CANONICAL_ORIGIN}/g/${item.id}`;
        try {
          await navigator.clipboard.writeText(url);
          showToast(`Link disalin: ${url}`);
        } catch (_) {
          showToast(url);
        }
      });
      actions.appendChild(btnExt);
      actions.appendChild(btnPrev);
      actions.appendChild(btnCopy);

      row.appendChild(top);
      row.appendChild(meta);
      row.appendChild(actions);
      devBouquetList.appendChild(row);
    });
  }

  function renderDevGroupList() {
    if (!devGroupList) return;
    devGroupList.textContent = "";
    if (!devCachedGroups.length) {
      const empty = document.createElement("div");
      empty.className = "dev-empty-state";
      empty.textContent = "Belum ada buket grup di database.";
      devGroupList.appendChild(empty);
      return;
    }
    devCachedGroups.forEach((g) => {
      const row = document.createElement("div");
      row.className = "dev-radar-row";

      const top = document.createElement("div");
      top.className = "dev-row-top";
      const info = document.createElement("div");
      info.className = "dev-row-info";
      const title = document.createElement("strong");
      title.className = "dev-row-title";
      title.textContent = g.recipient || "Sahabat";
      const code = document.createElement("span");
      code.className = "dev-code-pill";
      code.textContent = g.code;
      info.appendChild(title);
      info.appendChild(code);

      const badge = document.createElement("span");
      badge.className = "dev-status-badge " + (g.finalized ? "is-perm" : "is-active");
      badge.textContent = g.finalized ? "✦ Terkirim" : `✿ ${g.stem_count || 0} kuntum`;
      top.appendChild(info);
      top.appendChild(badge);

      const meta = document.createElement("div");
      meta.className = "dev-row-meta";
      meta.textContent = [g.creator_name ? `Oleh ${g.creator_name}` : "", g.occasion || "", devFormatDate(g.created_at)].filter(Boolean).join(" · ");

      const targetUrl = g.final_short_code
        ? `${CANONICAL_ORIGIN}/g/${encodeURIComponent(g.final_short_code)}`
        : `${CANONICAL_ORIGIN}/?group=${encodeURIComponent(g.code)}`;
      const actions = document.createElement("div");
      actions.className = "dev-row-actions";
      actions.appendChild(makeDevBtn("↗ Pratinjau", "dev-action-btn", () => window.open(targetUrl, "_blank", "noopener,noreferrer")));
      actions.appendChild(makeDevBtn("⧉ Salin Link", "dev-action-btn", async () => {
        try {
          await navigator.clipboard.writeText(targetUrl);
          showToast(`Link disalin: ${targetUrl}`);
        } catch (_) {
          showToast(targetUrl);
        }
      }));

      row.appendChild(top);
      row.appendChild(meta);
      row.appendChild(actions);
      devGroupList.appendChild(row);
    });
  }

  function renderDevWishesList() {
    if (!devWishesList) return;
    devWishesList.textContent = "";
    const filtered = devCachedWishes.filter((w) => devWishFilter === "all" || (w.intent_tag || "doa") === devWishFilter);
    if (devWishesCountLabel) {
      devWishesCountLabel.textContent = devWishFilter === "all"
        ? `${filtered.length} lentera terbaru di public_wishes`
        : `${filtered.length} dari ${devCachedWishes.length} lentera (${devWishFilter})`;
    }
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "dev-empty-state";
      empty.textContent = devCachedWishes.length ? "Tidak ada lentera pada kategori ini." : "Langit harapan masih kosong.";
      devWishesList.appendChild(empty);
      return;
    }
    filtered.forEach((w) => {
      const row = document.createElement("div");
      row.className = "dev-radar-row dev-wish-row";

      const top = document.createElement("div");
      top.className = "dev-row-top";
      const info = document.createElement("div");
      info.className = "dev-row-info";
      const author = document.createElement("strong");
      author.className = "dev-row-title";
      author.textContent = w.initials || w.alias || "Anonim";
      const tag = document.createElement("span");
      tag.className = "dev-code-pill";
      tag.textContent = w.intent_tag || "doa";
      info.appendChild(author);
      info.appendChild(tag);
      if (w.social_handle) {
        const handle = document.createElement("span");
        handle.className = "dev-meta-label";
        handle.textContent = w.social_handle;
        info.appendChild(handle);
      }
      const dateEl = document.createElement("span");
      dateEl.className = "dev-meta-label";
      dateEl.textContent = devFormatDate(w.created_at);
      top.appendChild(info);
      top.appendChild(dateEl);

      const msg = document.createElement("p");
      msg.className = "dev-wish-msg";
      msg.textContent = w.wish_text || w.message || "";

      const actions = document.createElement("div");
      actions.className = "dev-row-actions";
      const btnDel = makeDevBtn("🗑 Hapus Lentera", "dev-action-btn is-danger", async () => {
        btnDel.classList.add("is-loading");
        try {
          await callDevApi({ action: "dev_delete_wish", id: w.id });
          devCachedWishes = devCachedWishes.filter((x) => x.id !== w.id);
          renderDevWishesList();
          showToast("Lentera berhasil dihapus");
          loadDevStats();
        } catch (err) {
          showToast(err.message || "Gagal menghapus lentera");
          btnDel.classList.remove("is-loading");
        }
      });
      actions.appendChild(btnDel);

      row.appendChild(top);
      row.appendChild(msg);

      const reps = Array.isArray(w.replies) ? w.replies : [];
      if (reps.length > 0) {
        const repWrap = document.createElement("div");
        repWrap.className = "dev-wish-replies";
        reps.forEach((rep) => {
          const repRow = document.createElement("div");
          repRow.className = "dev-wish-reply-item";
          const repTxt = document.createElement("span");
          repTxt.className = "dev-wish-reply-text";
          repTxt.textContent = `${rep.name || "Anonim"}: ${rep.text || ""}`;
          const btnDelRep = makeDevBtn("✕ Hapus Balasan", "dev-action-btn is-danger is-xs", async () => {
            btnDelRep.classList.add("is-loading");
            try {
              const out = await callDevApi({ action: "dev_delete_wish_reply", wishId: w.id, replyId: rep.id });
              w.replies = Array.isArray(out.replies) ? out.replies : reps.filter((x) => x.id !== rep.id);
              renderDevWishesList();
              showToast("Balasan lentera dihapus");
            } catch (err) {
              showToast(err.message || "Gagal menghapus balasan");
              btnDelRep.classList.remove("is-loading");
            }
          });
          repRow.appendChild(repTxt);
          repRow.appendChild(btnDelRep);
          repWrap.appendChild(repRow);
        });
        row.appendChild(repWrap);
      }

      row.appendChild(actions);
      devWishesList.appendChild(row);
    });
  }

  function renderDevScheduledCapsules(list) {
    if (!devScheduledCapsulesList) return;
    devScheduledCapsulesList.textContent = "";
    const items = Array.isArray(list) ? list : [];
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "dev-empty-state";
      empty.textContent = "Belum ada Kapsul Waktu terjadwal.";
      devScheduledCapsulesList.appendChild(empty);
      return;
    }
    items.forEach((c) => {
      const row = document.createElement("div");
      row.className = "dev-capsule-row";
      const left = document.createElement("div");
      left.className = "dev-row-info";
      const nm = document.createElement("strong");
      nm.className = "dev-row-title";
      nm.textContent = c.recipient || "Kamu";
      const code = document.createElement("span");
      code.className = "dev-code-pill";
      code.textContent = c.id;
      left.appendChild(nm);
      left.appendChild(code);

      const right = document.createElement("div");
      right.className = "dev-capsule-right";
      const dt = document.createElement("span");
      dt.className = "dev-meta-label";
      dt.textContent = devFormatDate(c.capsule_open_at);
      const st = document.createElement("span");
      st.className = "dev-status-badge " + (c.capsule_notified ? "is-perm" : "is-active");
      st.textContent = c.capsule_notified ? "✓ Terkirim" : (c.hasEmail ? "✉ Menunggu" : "⏳ Tanpa Email");
      right.appendChild(dt);
      right.appendChild(st);

      row.appendChild(left);
      row.appendChild(right);
      devScheduledCapsulesList.appendChild(row);
    });
  }

  function renderDevCodePreview(code) {
    if (!devCodePreviewCard) return;
    if (!code) {
      devCodePreviewCard.classList.add("hidden");
      devCodePreviewCard.textContent = "";
      return;
    }
    const reqId = ++devPreviewReqId;
    devCodePreviewCard.textContent = "";
    const loading = document.createElement("div");
    loading.className = "dev-meta-label";
    loading.textContent = `Memeriksa buket ${code}...`;
    devCodePreviewCard.appendChild(loading);
    devCodePreviewCard.classList.remove("hidden");

    fetch(`/api/bouquet?id=${encodeURIComponent(code)}`, { cache: "no-store" })
      .then((r) => r.json().then((d) => ({ ok: r.ok, status: r.status, data: d })))
      .then(({ ok, data }) => {
        if (reqId !== devPreviewReqId) return;
        devCodePreviewCard.textContent = "";
        if (!ok || !data || !data.ok || !data.payload) {
          const err = document.createElement("div");
          err.className = "dev-meta-label";
          err.textContent = `✕ Buket "${code}" tidak ditemukan di database.`;
          devCodePreviewCard.appendChild(err);
          return;
        }
        const pl = data.payload;
        const isPerm = Boolean(data.is_permanent === true || !data.expires_at || pl.is_permanent === true);
        const top = document.createElement("div");
        top.className = "dev-row-top";
        const info = document.createElement("div");
        info.className = "dev-row-info";
        const rec = document.createElement("strong");
        rec.className = "dev-row-title";
        rec.textContent = pl.r || pl.recipient || "Tanpa Nama";
        const cp = document.createElement("span");
        cp.className = "dev-code-pill";
        cp.textContent = data.id;
        info.appendChild(rec);
        info.appendChild(cp);
        const b = document.createElement("span");
        b.className = "dev-status-badge " + (isPerm ? "is-perm" : "is-active");
        b.textContent = isPerm ? "✦ Abadi · Permanen" : "◷ Aktif 7H";
        top.appendChild(info);
        top.appendChild(b);

        const meta = document.createElement("div");
        meta.className = "dev-row-meta";
        const fm = getFlowerMeta(pl.f || pl.flower || "peony_higanbana");
        const parts = [
          pl.fr || pl.sender ? `Dari ${pl.fr || pl.sender}` : "Pengirim Rahasia",
          fm.short || fm.name,
          pl.w || pl.word ? `Word: ${String(pl.w || pl.word).toUpperCase()}` : "",
        ].filter(Boolean);
        meta.textContent = parts.join(" · ");
        devCodePreviewCard.appendChild(top);
        devCodePreviewCard.appendChild(meta);
      })
      .catch(() => {
        if (reqId !== devPreviewReqId) return;
        devCodePreviewCard.classList.add("hidden");
      });
  }

  async function loadDevLists() {
    if (!devSuiteModal || !isDeveloperUser(currentAuthUser)) return;
    try {
      const data = await callDevApi({ action: "dev_list" });
      devCachedBouquets = Array.isArray(data.bouquets) ? data.bouquets : [];
      devCachedGroups = Array.isArray(data.groups) ? data.groups : [];
      devCachedWishes = Array.isArray(data.wishes) ? data.wishes : [];
      renderDevBouquetList();
      renderDevGroupList();
      renderDevWishesList();
    } catch (err) {
      showToast(err.message || "Gagal memuat data developer");
    }
  }

  async function loadDevStats() {
    if (!devSuiteModal || !isDeveloperUser(currentAuthUser)) return;
    try {
      const data = await callDevApi({ action: "dev_stats" });
      const st = data.stats || {};
      if (devStatBouquets) devStatBouquets.textContent = String(st.totalBouquets ?? 0);
      if (devStatPermanent) devStatPermanent.textContent = String(st.totalPermanent ?? 0);
      if (devStatGardens) devStatGardens.textContent = String(st.totalGardens ?? 0);
      if (devStatWishes) devStatWishes.textContent = String(st.totalWishes ?? 0);
      if (devStatGroupsNote) devStatGroupsNote.textContent = `Buket Grup: ${st.totalGroups ?? 0}`;

      const h = data.health || {};
      if (devHealthDb) {
        devHealthDb.textContent = h.dbOk !== false ? "🟢 Database Live" : "🟠 Database Offline";
        devHealthDb.className = "dev-health-pill " + (h.dbOk !== false ? "is-ok" : "is-warn");
      }
      if (devHealthAi) {
        devHealthAi.textContent = h.aiConfigured ? "✨ AI Engine Aktif" : "✨ AI Engine Fallback";
        devHealthAi.className = "dev-health-pill " + (h.aiConfigured ? "is-ok" : "is-warn");
      }
      if (devHealthMailer) {
        devHealthMailer.textContent = h.mailerConfigured ? "✉ Mailer Resend Siap" : "✉ Mailer Belum Set Key";
        devHealthMailer.className = "dev-health-pill " + (h.mailerConfigured ? "is-ok" : "is-warn");
      }

      const rev = data.revenue || {};
      if (devRevTotal) devRevTotal.textContent = formatIdr(rev.totalRevenue || 0);
      if (devRevBasic) devRevBasic.textContent = String(rev.basicCount ?? 0);
      if (devRevMelodi) devRevMelodi.textContent = String(rev.melodiCount ?? 0);
      if (devRevVip) devRevVip.textContent = String(rev.vipCount ?? 0);
      renderDevScheduledCapsules(data.scheduledCapsules);

      remoteWeeklyBloomOverride = data.weeklyBloomOverride || null;
      populateDevWeeklySelect();
      updateWeeklyBloomBadges();
    } catch (err) {
      showToast(err.message || "Gagal memuat statistik");
    }
  }

  function switchDevTab(tabName) {
    if (!devSuiteModal) return;
    const panels = {
      activator: document.getElementById("devPanelActivator"),
      radar: document.getElementById("devPanelRadar"),
      wishes: document.getElementById("devPanelWishes"),
      stats: document.getElementById("devPanelStats"),
    };
    devSuiteModal.querySelectorAll(".dev-tab-btn").forEach((btn) => {
      const active = btn.dataset.devTab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    Object.keys(panels).forEach((k) => {
      const el = panels[k];
      if (!el) return;
      const show = k === tabName;
      el.hidden = !show;
      el.classList.toggle("hidden", !show);
    });
    if (tabName === "radar" && !devCachedBouquets.length) loadDevLists();
    if (tabName === "wishes" && !devCachedWishes.length) loadDevLists();
    if (tabName === "stats") loadDevStats();
  }

  function openDevSuiteModal() {
    if (!isDeveloperUser(currentAuthUser) || !devSuiteModal) {
      showToast("Akses khusus akun developer Florist Odyssia");
      return;
    }
    closeHeaderPopovers();
    populateDevWeeklySelect();
    switchDevTab("activator");
    setModalOpen(devSuiteModal, true);
    loadDevLists();
    loadDevStats();
  }

  if (btnDevStudio) btnDevStudio.addEventListener("click", openDevSuiteModal);
  if (btnAuthDevStudio) btnAuthDevStudio.addEventListener("click", openDevSuiteModal);
  if (btnDevSuiteClose) btnDevSuiteClose.addEventListener("click", () => setModalOpen(devSuiteModal, false));
  if (devSuiteModal) {
    devSuiteModal.addEventListener("click", (e) => {
      if (e.target === devSuiteModal) setModalOpen(devSuiteModal, false);
    });
    devSuiteModal.querySelectorAll(".dev-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchDevTab(btn.dataset.devTab || "activator"));
    });
  }
  if (btnDevTestCron) {
    btnDevTestCron.addEventListener("click", async () => {
      btnDevTestCron.classList.add("is-loading");
      btnDevTestCron.disabled = true;
      try {
        const res = await callDevApi({ action: "dev_trigger_cron" });
        showToast(`✉ Cron selesai · Diperiksa: ${res.checked ?? 0}, Terkirim: ${res.sent ?? 0}, Gagal: ${res.failed ?? 0}`);
        loadDevStats();
      } catch (err) {
        showToast(err.message || "Gagal menjalankan cron kapsul");
      } finally {
        btnDevTestCron.classList.remove("is-loading");
        btnDevTestCron.disabled = false;
      }
    });
  }
  if (devInputCode && devParsedCodeBadge) {
    devInputCode.addEventListener("input", () => {
      const parsed = extractDevCode(devInputCode.value);
      if (devPreviewTimer) clearTimeout(devPreviewTimer);
      if (parsed) {
        devParsedCodeBadge.textContent = `Kode terdeteksi: ${parsed}`;
        devParsedCodeBadge.classList.remove("hidden");
        devPreviewTimer = setTimeout(() => renderDevCodePreview(parsed), 240);
      } else {
        devParsedCodeBadge.classList.add("hidden");
        renderDevCodePreview("");
      }
    });
  }
  if (devTierGrid) {
    devTierGrid.querySelectorAll(".dev-tier-card").forEach((card) => {
      card.addEventListener("click", () => {
        devSelectedTier = card.dataset.devTier || "perm_basic";
        devTierGrid.querySelectorAll(".dev-tier-card").forEach((c) => {
          const isAct = c === card;
          c.classList.toggle("active", isAct);
          c.setAttribute("aria-checked", isAct ? "true" : "false");
        });
      });
    });
  }
  if (btnDevActivatePerm) {
    btnDevActivatePerm.addEventListener("click", async () => {
      const rawCode = devInputCode ? devInputCode.value : "";
      const code = extractDevCode(rawCode);
      if (!code) {
        showToast("Masukkan URL penuh atau kode buket 5–16 karakter yang valid");
        return;
      }
      const musicUrl = devInputMusicUrl ? devInputMusicUrl.value.trim() : "";
      btnDevActivatePerm.classList.add("is-loading");
      btnDevActivatePerm.disabled = true;
      if (devActivateResult) devActivateResult.classList.add("hidden");
      try {
        const res = await callDevApi({
          action: "dev_make_permanent",
          code,
          tier: devSelectedTier,
          musicUrl,
        });
        if (devActivateResult) {
          devActivateResult.textContent = "";
          const head = document.createElement("div");
          head.className = "dev-result-title";
          head.textContent = `✦ ${res.id} Aktif Permanen (${devTierLabel(res.tier)})`;
          const sub = document.createElement("div");
          sub.className = "dev-result-sub";
          sub.textContent = res.musicUpdated
            ? `${res.shortUrl} · Lagu custom diperbarui`
            : res.shortUrl;
          const actRow = document.createElement("div");
          actRow.className = "dev-row-actions";
          actRow.appendChild(makeDevBtn("📋 Salin Link Permanen", "dev-action-btn is-gold", async () => {
            try {
              await navigator.clipboard.writeText(res.shortUrl);
              showToast(`Link disalin: ${res.shortUrl}`);
            } catch (_) {
              showToast(res.shortUrl);
            }
          }));
          actRow.appendChild(makeDevBtn("💬 Salin Balasan Konfirmasi WA", "dev-action-btn is-wa", async () => {
            const waMsg = buildWaConfirmationReply({ recipient: res.recipient, shortUrl: res.shortUrl, tier: res.tier });
            try {
              await navigator.clipboard.writeText(waMsg);
              showToast("💬 Pesan konfirmasi WA siap ditempel ke chat pembeli!");
            } catch (_) {
              showToast("Gagal menyalin pesan WA");
            }
          }));
          actRow.appendChild(makeDevBtn("↗ Buka Buket", "dev-action-btn", () => {
            window.open(res.shortUrl, "_blank", "noopener,noreferrer");
          }));
          devActivateResult.appendChild(head);
          devActivateResult.appendChild(sub);
          devActivateResult.appendChild(actRow);
          devActivateResult.classList.remove("hidden");
        }
        showToast(`✦ Kode ${res.id} berhasil diaktifkan permanen!`);
        if (devInputMusicUrl) devInputMusicUrl.value = "";
        await Promise.all([loadDevLists(), loadDevStats()]);
      } catch (err) {
        showToast(err.message || "Gagal mengaktifkan link permanen");
      } finally {
        btnDevActivatePerm.classList.remove("is-loading");
        btnDevActivatePerm.disabled = false;
      }
    });
  }
  if (devRadarFilterBouquets && devRadarFilterGroups && devBouquetList && devGroupList) {
    devRadarFilterBouquets.addEventListener("click", () => {
      devRadarMode = "bouquets";
      devRadarFilterBouquets.classList.add("active");
      devRadarFilterGroups.classList.remove("active");
      if (devRadarControls) { devRadarControls.hidden = false; devRadarControls.classList.remove("hidden"); }
      devBouquetList.hidden = false; devBouquetList.classList.remove("hidden");
      devGroupList.hidden = true; devGroupList.classList.add("hidden");
    });
    devRadarFilterGroups.addEventListener("click", () => {
      devRadarMode = "groups";
      devRadarFilterGroups.classList.add("active");
      devRadarFilterBouquets.classList.remove("active");
      closeDevQuickEdit();
      if (devRadarControls) { devRadarControls.hidden = true; devRadarControls.classList.add("hidden"); }
      devGroupList.hidden = false; devGroupList.classList.remove("hidden");
      devBouquetList.hidden = true; devBouquetList.classList.add("hidden");
    });
  }
  if (devRadarSearch) {
    devRadarSearch.addEventListener("input", () => {
      devRadarQuery = devRadarSearch.value || "";
      renderDevBouquetList();
    });
  }
  if (devRadarStatusFilters) {
    devRadarStatusFilters.querySelectorAll("[data-dev-status]").forEach((pill) => {
      pill.addEventListener("click", () => {
        devRadarStatus = pill.dataset.devStatus || "all";
        devRadarStatusFilters.querySelectorAll("[data-dev-status]").forEach((p) => p.classList.toggle("active", p === pill));
        renderDevBouquetList();
      });
    });
  }
  if (btnDevEditClose) btnDevEditClose.addEventListener("click", closeDevQuickEdit);
  if (btnDevEditCancel) btnDevEditCancel.addEventListener("click", closeDevQuickEdit);
  if (btnDevEditSave) {
    btnDevEditSave.addEventListener("click", async () => {
      if (!devEditingBouquetId) return;
      btnDevEditSave.classList.add("is-loading");
      btnDevEditSave.disabled = true;
      try {
        await callDevApi({
          action: "dev_edit_bouquet",
          code: devEditingBouquetId,
          recipient: devEditRecipient ? devEditRecipient.value : "",
          sender: devEditSender ? devEditSender.value : "",
          word: devEditWord ? devEditWord.value : "",
          message: devEditMessage ? devEditMessage.value : "",
          musicUrl: devEditMusicUrl && devEditMusicUrl.value.trim() ? devEditMusicUrl.value.trim() : undefined,
        });
        const savedId = devEditingBouquetId;
        closeDevQuickEdit();
        showToast(`✦ Pesanan ${savedId} berhasil diperbarui!`);
        await loadDevLists();
      } catch (err) {
        showToast(err.message || "Gagal menyimpan perubahan pesanan");
      } finally {
        btnDevEditSave.classList.remove("is-loading");
        btnDevEditSave.disabled = false;
      }
    });
  }
  if (devWishFilters) {
    devWishFilters.querySelectorAll("[data-dev-wfilter]").forEach((pill) => {
      pill.addEventListener("click", () => {
        devWishFilter = pill.dataset.devWfilter || "all";
        devWishFilters.querySelectorAll("[data-dev-wfilter]").forEach((p) => p.classList.toggle("active", p === pill));
        renderDevWishesList();
      });
    });
  }
  if (btnDevRefreshRadar) btnDevRefreshRadar.addEventListener("click", async () => {
    btnDevRefreshRadar.classList.add("is-loading");
    await loadDevLists();
    btnDevRefreshRadar.classList.remove("is-loading");
  });
  if (btnDevRefreshWishes) btnDevRefreshWishes.addEventListener("click", async () => {
    btnDevRefreshWishes.classList.add("is-loading");
    await loadDevLists();
    btnDevRefreshWishes.classList.remove("is-loading");
  });
  if (btnDevApplyWeeklyTheme && devWeeklyThemeSelect) {
    btnDevApplyWeeklyTheme.addEventListener("click", async () => {
      const val = devWeeklyThemeSelect.value;
      btnDevApplyWeeklyTheme.classList.add("is-loading");
      try {
        let payload;
        if (val === "auto") {
          payload = { action: "dev_set_weekly_theme", mode: "auto" };
        } else {
          const idx = Number(val);
          const item = WEEKLY_SANCTUARY_BLOOMS[idx];
          payload = { action: "dev_set_weekly_theme", mode: "override", override: { index: idx, name: item ? item.name : "" } };
        }
        const res = await callDevApi(payload);
        remoteWeeklyBloomOverride = res.weeklyBloomOverride || null;
        populateDevWeeklySelect();
        updateWeeklyBloomBadges();
        const wb = getWeeklySanctuaryBloom();
        if (landingMode && !state.giftMode && !state.recipient) {
          state.flower = validId(wb.flower, FLOWER_META, DEFAULT_STATE.flower);
          state.color = validId(wb.color, COLOR_META, "default");
          state.theme = validId(wb.theme, THEME_META, DEFAULT_STATE.theme);
          state.world = wb.world || "sky";
          state.word = wb.word || "CRIMSON";
          if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
          rebuildGeometry();
          rebuildThemeAssets();
        }
        showToast(val === "auto" ? "↺ Kembali ke rotasi otomatis" : `✦ Tema mingguan diubah ke ${wb.name}`);
      } catch (err) {
        showToast(err.message || "Gagal memperbarui tema mingguan");
      } finally {
        btnDevApplyWeeklyTheme.classList.remove("is-loading");
      }
    });
  }
  if (btnDevResetWeeklyTheme) {
    btnDevResetWeeklyTheme.addEventListener("click", async () => {
      btnDevResetWeeklyTheme.classList.add("is-loading");
      try {
        await callDevApi({ action: "dev_set_weekly_theme", mode: "auto" });
        remoteWeeklyBloomOverride = null;
        populateDevWeeklySelect();
        updateWeeklyBloomBadges();
        showToast("↺ Tema mingguan dikembalikan ke rotasi otomatis");
      } catch (err) {
        showToast(err.message || "Gagal mereset tema mingguan");
      } finally {
        btnDevResetWeeklyTheme.classList.remove("is-loading");
      }
    });
  }

  function cleanupOAuthErrorParams() {
    try {
      const qParams = new URLSearchParams(window.location.search);
      const rawHash = window.location.hash || "";
      const hashHasError = /(?:^|[#&])(?:error|error_code)=/.test(rawHash);
      const hParams = hashHasError ? new URLSearchParams(rawHash.replace(/^#/, "")) : null;
      const errVal = qParams.get("error") || (hParams ? hParams.get("error") : "");
      const codeVal = qParams.get("error_code") || (hParams ? hParams.get("error_code") : "");
      if (errVal === "invalid_request" || codeVal === "bad_oauth_state") {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("error");
        cleanUrl.searchParams.delete("error_code");
        cleanUrl.searchParams.delete("error_description");
        const nextHash = hashHasError ? "" : cleanUrl.hash;
        window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + nextHash);
        showToast("Sesi login kedaluwarsa, silakan coba Masuk Google kembali");
      }
    } catch (_) {}
  }

  // =========================================================================
  // WAVE 2: 3-Question Trivia Seal, Daily Floral Oracle, Group Bouquet
  //         (?group=XXXXXX) & Public Sky of Wishes (3D Interactive Lanterns)
  // =========================================================================

  // --- 1. 3-Question Love & Friendship Trivia Seal ---
  const lockModeGrid = document.getElementById("lockModeGrid");
  const pinConfigWrap = document.getElementById("pinConfigWrap");
  const triviaConfigWrap = document.getElementById("triviaConfigWrap");
  const btnFillTriviaSample = document.getElementById("btnFillTriviaSample");
  const triviaInputs = [
    [document.getElementById("inputTriviaQ1"), document.getElementById("inputTriviaA1")],
    [document.getElementById("inputTriviaQ2"), document.getElementById("inputTriviaA2")],
    [document.getElementById("inputTriviaQ3"), document.getElementById("inputTriviaA3")],
  ];
  const triviaGateEl = document.getElementById("triviaGate");
  const triviaStepBadge = document.getElementById("triviaStepBadge");
  const triviaQuestionText = document.getElementById("triviaQuestionText");
  const inputTriviaGuess = document.getElementById("inputTriviaGuess");
  const btnSubmitTrivia = document.getElementById("btnSubmitTrivia");
  const triviaFeedback = document.getElementById("triviaFeedback");
  const btnRetryTrivia = document.getElementById("btnRetryTrivia");
  const certTriviaRow = document.getElementById("certTriviaRow");
  const certTriviaScore = document.getElementById("certTriviaScore");

  function syncLockModeUI() {
    const isTrivia = state.lockMode === "trivia";
    if (lockModeGrid) {
      lockModeGrid.querySelectorAll("[data-lock-mode]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.lockMode === (isTrivia ? "trivia" : "pin"));
      });
    }
    if (pinConfigWrap) pinConfigWrap.classList.toggle("hidden", isTrivia);
    if (triviaConfigWrap) triviaConfigWrap.classList.toggle("hidden", !isTrivia);
  }

  function clearTriviaInputs() {
    triviaInputs.forEach(([qEl, aEl]) => {
      if (qEl) qEl.value = "";
      if (aEl) aEl.value = "";
    });
  }

  function refreshTriviaHashes() {
    const pairs = triviaInputs.map(([qEl, aEl]) => ({
      q: String(qEl ? qEl.value : "").trim().slice(0, 90),
      a: String(aEl ? aEl.value : "").trim().toLowerCase().slice(0, 40),
    }));
    const allFilled = pairs.every((p) => p.q && p.a);
    if (!allFilled) {
      state.trivia = [];
      triviaHashPending = Promise.resolve();
      updateShareOutputs();
      return;
    }
    const snap = JSON.stringify(pairs);
    triviaHashPending = Promise.all(
      pairs.map((p) => sha256Hex("fo-trivia-v1:" + p.a).then((hex) => ({ q: p.q, h: "sha256:" + hex })))
    ).then((hashed) => {
      const curPairs = triviaInputs.map(([qEl, aEl]) => ({
        q: String(qEl ? qEl.value : "").trim().slice(0, 90),
        a: String(aEl ? aEl.value : "").trim().toLowerCase().slice(0, 40),
      }));
      if (JSON.stringify(curPairs) === snap) {
        state.trivia = hashed;
        updateShareOutputs();
      }
    }).catch(() => {});
  }

  if (lockModeGrid) {
    lockModeGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lock-mode]");
      if (!btn) return;
      state.lockMode = btn.dataset.lockMode === "trivia" ? "trivia" : "pin";
      syncLockModeUI();
      if (state.lockMode === "trivia") refreshTriviaHashes();
      updateShareOutputs();
    });
  }

  triviaInputs.forEach(([qEl, aEl]) => {
    if (qEl) qEl.addEventListener("input", refreshTriviaHashes);
    if (aEl) aEl.addEventListener("input", refreshTriviaHashes);
  });

  if (btnFillTriviaSample) {
    btnFillTriviaSample.addEventListener("click", () => {
      const samples = [
        ["Kota atau tempat pertama kita mengobrol lama?", "jakarta"],
        ["Minuman favoritku saat malam?", "matcha"],
        ["Bulan yang paling berarti buat kita?", "februari"],
      ];
      triviaInputs.forEach(([qEl, aEl], i) => {
        if (qEl) qEl.value = samples[i][0];
        if (aEl) aEl.value = samples[i][1];
      });
      state.lockMode = "trivia";
      syncLockModeUI();
      refreshTriviaHashes();
      showToast("Contoh 3 pertanyaan diisi — silakan ubah sesuai ceritamu");
    });
  }

  function renderTriviaStep() {
    if (!triviaGateEl || !Array.isArray(state.trivia) || state.trivia.length !== 3) return;
    if (triviaStep >= 3) {
      if (triviaStepBadge) triviaStepBadge.textContent = "Selesai";
      if (triviaQuestionText) triviaQuestionText.textContent = `Skor akhir: ${triviaCorrectCount} / 3 benar.`;
      if (inputTriviaGuess) inputTriviaGuess.disabled = true;
      if (btnSubmitTrivia) btnSubmitTrivia.disabled = true;
      if (btnRetryTrivia) btnRetryTrivia.classList.remove("hidden");
      return;
    }
    if (triviaStepBadge) triviaStepBadge.textContent = `Pertanyaan ${triviaStep + 1} / 3`;
    if (triviaQuestionText) triviaQuestionText.textContent = state.trivia[triviaStep].q;
    if (inputTriviaGuess) { inputTriviaGuess.disabled = false; inputTriviaGuess.value = ""; }
    if (btnSubmitTrivia) btnSubmitTrivia.disabled = false;
    if (btnRetryTrivia) btnRetryTrivia.classList.add("hidden");
  }

  async function submitTriviaAnswer() {
    if (!Array.isArray(state.trivia) || state.trivia.length !== 3 || triviaStep >= 3) return;
    const raw = String(inputTriviaGuess ? inputTriviaGuess.value : "").trim().toLowerCase();
    if (!raw) {
      if (triviaFeedback) {
        triviaFeedback.textContent = "Tulis jawabanmu dulu ya...";
        triviaFeedback.classList.remove("hidden");
      }
      return;
    }
    const guessHash = "sha256:" + await sha256Hex("fo-trivia-v1:" + raw);
    const ok = safeEqual(guessHash, state.trivia[triviaStep].h);
    if (ok) triviaCorrectCount += 1;
    if (triviaFeedback) {
      triviaFeedback.textContent = ok
        ? "✦ Tepat sekali! Lanjut ke pertanyaan berikutnya."
        : "Belum tepat, tidak apa-apa — lanjut dulu ya.";
      triviaFeedback.classList.remove("hidden");
    }
    triviaStep += 1;
    if (triviaStep < 3) {
      setTimeout(() => { renderTriviaStep(); }, 420);
      return;
    }
    const pct = Math.round((triviaCorrectCount / 3) * 100);
    state.triviaScore = { correct: triviaCorrectCount, total: 3, pct };
    if (triviaCorrectCount >= 1) {
      pinUnlocked = true;
      refreshGiftCurtainLocks();
      updateCertificateCard();
      showToast(`✦ Skor Kecocokan ${triviaCorrectCount}/3 (${pct}%)! Segel lilin terbuka`);
    } else {
      if (triviaFeedback) {
        triviaFeedback.textContent = "Skor 0/3 — yuk coba ulangi kuis untuk membuka segel!";
        triviaFeedback.classList.remove("hidden");
      }
      renderTriviaStep();
      if (triviaGateEl) {
        triviaGateEl.classList.remove("shake");
        void triviaGateEl.offsetWidth;
        triviaGateEl.classList.add("shake");
      }
    }
  }

  if (btnSubmitTrivia) btnSubmitTrivia.addEventListener("click", submitTriviaAnswer);
  if (inputTriviaGuess) {
    inputTriviaGuess.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); submitTriviaAnswer(); }
    });
  }
  if (btnRetryTrivia) {
    btnRetryTrivia.addEventListener("click", () => {
      triviaStep = 0;
      triviaCorrectCount = 0;
      if (triviaFeedback) triviaFeedback.classList.add("hidden");
      renderTriviaStep();
    });
  }

  function updateCertTriviaDisplay() {
    const rowEl = document.getElementById("certTriviaRow");
    const scoreEl = document.getElementById("certTriviaScore");
    if (!rowEl || !scoreEl) return;
    if (state.triviaScore && Number.isFinite(state.triviaScore.correct)) {
      const c = state.triviaScore.correct;
      const pct = Math.round((c / 3) * 100);
      const label = c === 3 ? "Jiwa yang Sepaham" : c === 2 ? "Sangat Dekat" : "Kenangan Hangat";
      scoreEl.textContent = `${c}/3 (${pct}%) — ${label}`;
      rowEl.classList.remove("hidden");
    } else {
      rowEl.classList.add("hidden");
    }
  }

  // --- 2. Daily Floral Oracle ("Takdir Bunga Hari Ini") ---
  const ORACLE_REFLECTIONS = [
    "Tidak semua yang tumbuh pelan sedang tertinggal; sebagian akar memang butuh sunyi agar kelopaknya tahan angin.",
    "Hari ini izinkan dirimu memilih hal yang menenangkan, bukan sekadar yang paling cepat selesai.",
    "Ada kebaikan kecil yang sedang mendekat dengan langkah paling pelan — tetap buka ruang untuk menerimanya.",
    "Sama seperti embun yang pergi tanpa suara, hal-hal yang melelahkan juga boleh kamu lepaskan hari ini.",
    "Kelembutanmu bukan kelemahan; itu adalah cara paling berani untuk tetap utuh di dunia yang tergesa.",
    "Satu percakapan jujur hari ini bisa menghangatkan musim yang sempat terasa panjang.",
    "Jika hari ini terasa berat, cukup selesaikan satu langkah kecil dan biarkan malam merawat sisanya.",
    "Kamu sudah melewati versi tersulit dari tahun-tahun sebelumnya; beri ruang bagi dirimu untuk bangga.",
    "Cahaya tidak pernah meminta izin kepada gelap — cukup jaga nyala kecil di dalam dadamu.",
    "Beberapa jawaban baru terdengar jelas setelah kamu berhenti memaksa semuanya terjawab sekarang.",
    "Hari ini cocok untuk mengirim kabar singkat kepada seseorang yang sering muncul dalam doamu.",
    "Keindahan paling awet selalu tumbuh dari kebiasaan kecil yang dijalani dengan tulus.",
    "Istirahat yang kamu ambil tanpa rasa bersalah adalah bagian dari pertumbuhanmu.",
    "Bila ada pintu yang belum terbuka, mungkin tamannya memang sedang disiram untuk menyambutmu nanti.",
    "Jangan meremehkan senyum tipis yang kamu bagikan; ia mungkin menyelamatkan hari seseorang.",
    "Fokuslah pada hal yang bisa kamu peluk dengan dua tangan hari ini — sisanya titipkan pada waktu.",
    "Perasaan yang rumit tidak perlu segera dirapikan; kadang cukup ditemani sampai ia tenang sendiri.",
    "Kejutan paling manis sering hadir justru ketika kamu berhenti menghitung menit.",
    "Pilih kata-kata yang lembut hari ini, terutama saat berbicara kepada dirimu sendiri.",
    "Setiap babak baru selalu dimulai dengan keberanian kecil untuk menutup halaman yang sudah selesai.",
    "Hari ini adalah pengingat lembut bahwa kamu tidak perlu sempurna untuk layak dicintai.",
    "Aroma kenangan baik tidak pernah benar-benar hilang; ia hanya menunggu momen yang tepat untuk menyapa.",
    "Bila langkahmu ragu, dengarkan bagian paling tenang di dalam hatimu — biasanya ia paling jujur.",
    "Semoga hari ini membawa satu alasan sederhana yang membuatmu ingin tersenyum sebelum tidur.",
  ];
  const ORACLE_LUCKY_COLORS = [
    { id: "default", name: "Velvet Crimson", hex: "#B81D3A", word: "PASSION" },
    { id: "royal_gold", name: "Champagne Gold", hex: "#E6C17A", word: "RADIANCE" },
    { id: "blush_pink", name: "Antique Rose", hex: "#E28FA3", word: "TENDERNESS" },
    { id: "twilight_blue", name: "Midnight Blue", hex: "#5C89D6", word: "SERENITY" },
    { id: "midnight_violet", name: "Amethyst Mist", hex: "#9E77D9", word: "INTUITION" },
    { id: "ivory_white", name: "Moonlight Ivory", hex: "#F0E6DC", word: "CLARITY" },
    { id: "emerald_velvet", name: "Forest Emerald", hex: "#4FA87B", word: "RENEWAL" },
    { id: "sunset_coral", name: "Twilight Blush", hex: "#E9A28C", word: "WARMTH" },
  ];

  const doorOracle = document.getElementById("doorOracle");
  const oracleModal = document.getElementById("oracleModal");
  const btnOracleClose = document.getElementById("btnOracleClose");
  const oracleSealedStage = document.getElementById("oracleSealedStage");
  const oracleDateEyebrow = document.getElementById("oracleDateEyebrow");
  const btnOracleDraw = document.getElementById("btnOracleDraw");
  const oracleResultStage = document.getElementById("oracleResultStage");
  const oracleArcanaBadge = document.getElementById("oracleArcanaBadge");
  const oracleFlowerName = document.getElementById("oracleFlowerName");
  const oracleFlowerLatin = document.getElementById("oracleFlowerLatin");
  const oraclePhilosophy = document.getElementById("oraclePhilosophy");
  const oracleReflection = document.getElementById("oracleReflection");
  const oracleLuckySwatch = document.getElementById("oracleLuckySwatch");
  const oracleLuckyColorName = document.getElementById("oracleLuckyColorName");
  const oracleEnergyWord = document.getElementById("oracleEnergyWord");
  const btnOracleSaveStory = document.getElementById("btnOracleSaveStory");
  const btnOracleToStudio = document.getElementById("btnOracleToStudio");

  function hashOracleSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function getOrCreateOracleSalt() {
    try {
      const k = "odyssia_oracle_salt_v1";
      let s = localStorage.getItem(k);
      if (!s) {
        s = Math.random().toString(36).slice(2, 10);
        localStorage.setItem(k, s);
      }
      return s;
    } catch (_) { return "atelier"; }
  }

  function getDailyOracleObject(dateStr) {
    const h = hashOracleSeed(`${dateStr}|${getOrCreateOracleSalt()}`);
    const flowers = window.BotanicalLibrary.FLOWER_META;
    const fl = flowers[h % flowers.length];
    const ref = ORACLE_REFLECTIONS[(h >>> 4) % ORACLE_REFLECTIONS.length];
    const lc = ORACLE_LUCKY_COLORS[(h >>> 9) % ORACLE_LUCKY_COLORS.length];
    return {
      date: dateStr,
      flowerId: fl.id,
      flowerName: fl.name,
      latin: fl.latin || "Botanica 3D",
      meaning: fl.meaning || "",
      philosophy: fl.philosophy || fl.meaning || "",
      reflection: ref,
      luckyColorId: lc.id,
      luckyColorName: lc.name,
      luckyHex: lc.hex,
      energyWord: lc.word,
    };
  }

  function loadOracleHistory() {
    try {
      const raw = localStorage.getItem(ORACLE_HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveOracleToHistory(o) {
    if (!o || !o.date) return;
    try {
      const list = loadOracleHistory().filter((x) => x && x.date !== o.date);
      list.unshift(o);
      localStorage.setItem(ORACLE_HISTORY_KEY, JSON.stringify(list.slice(0, 14)));
    } catch (_) {}
    if (typeof updateLandingConservatoryBadge === "function") updateLandingConservatoryBadge();
    if (currentAuthUser && typeof upsertCloudConservatoryItem === "function") {
      try {
        upsertCloudConservatoryItem({
          item_type: "oracle",
          item_key: String(o.date).slice(0, 240),
          title: String(o.flowerName || "Bunga Takdir").slice(0, 120),
          sender: String(o.energyWord || "").slice(0, 80),
          saved_date: String(o.date).slice(0, 32),
          url: `${CANONICAL_ORIGIN}/`,
          meta: { date: o.date, flowerId: o.flowerId, flowerName: o.flowerName, latin: o.latin, luckyColorId: o.luckyColorId, luckyColorName: o.luckyColorName, luckyHex: o.luckyHex, energyWord: o.energyWord, philosophy: String(o.philosophy || "").slice(0, 220), reflection: String(o.reflection || "").slice(0, 220) },
        });
      } catch (_) {}
    }
  }

  function loadSavedOracleToday() {
    const today = getClientWibDateStr();
    try {
      const raw = localStorage.getItem(ORACLE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.date === today ? parsed : null;
    } catch (_) { return null; }
  }

  function stopOraclePreview() {
    if (oraclePreviewRaf) {
      cancelAnimationFrame(oraclePreviewRaf);
      oraclePreviewRaf = 0;
    }
    oraclePreviewState = null;
  }

  function computeFlowerBounds(flObj, fSt) {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    const expand = (arr, count) => {
      if (!arr || !count) return;
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        const x = arr[k], y = arr[k + 1], z = arr[k + 2];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    };
    if (flObj && flObj.foliage) expand(flObj.foliage.pts, flObj.foliage.count);
    if (fSt && fSt.hasPetals && flObj && flObj.petalPool) expand(flObj.petalPool.pPts, flObj.petalPool.pCount);
    if (fSt && fSt.hasFil && flObj && flObj.fDynPts) expand(flObj.fDynPts, flObj.fCount);
    if (fSt && fSt.hasTip && flObj && flObj.tDynPts) expand(flObj.tDynPts, flObj.tCount);
    if (!Number.isFinite(minX)) {
      return { centerX: 0, centerY: -0.25, centerZ: 0, maxRadius: 1.8 };
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const dx = (maxX - minX) * 0.5;
    const dy = (maxY - minY) * 0.5;
    const dz = (maxZ - minZ) * 0.5;
    const maxRadius = Math.max(0.7, Math.hypot(dx, dy, dz) * 0.88, Math.max(dx, dy, dz));
    return { centerX: cx, centerY: cy, centerZ: cz, maxRadius };
  }

  const oracleGlowSpriteCache = new Map();
  function getOracleGlowSprite(rgbStr) {
    let sp = oracleGlowSpriteCache.get(rgbStr);
    if (sp) return sp;
    sp = document.createElement("canvas");
    sp.width = 48;
    sp.height = 48;
    const sctx = sp.getContext("2d");
    const g = sctx.createRadialGradient(24, 24, 1, 24, 24, 23);
    g.addColorStop(0, `rgba(${rgbStr}, 1.0)`);
    g.addColorStop(0.28, `rgba(${rgbStr}, 0.72)`);
    g.addColorStop(0.62, `rgba(${rgbStr}, 0.20)`);
    g.addColorStop(1, `rgba(${rgbStr}, 0.0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 48, 48);
    if (oracleGlowSpriteCache.size > 64) oracleGlowSpriteCache.clear();
    oracleGlowSpriteCache.set(rgbStr, sp);
    return sp;
  }

  function hexToRgbTriplet(hexStr, fallback) {
    const s = String(hexStr || "").trim();
    if (s.startsWith("#") && s.length === 7) {
      const r = parseInt(s.slice(1, 3), 16);
      const g = parseInt(s.slice(3, 5), 16);
      const b = parseInt(s.slice(5, 7), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
    }
    const m = s.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    return fallback || [240, 128, 152];
  }

  function buildNormalizedOracleModel(o) {
    const oFlowerId = validId(o.flowerId, FLOWER_META, "peony_higanbana");
    const oColorId = validId(o.luckyColorId, COLOR_META, "default");
    const accentHex = /^#[0-9a-f]{6}$/i.test(String(o.luckyHex || "")) ? o.luckyHex : "#ff4d6d";
    const oFlower = buildSceneGeometry(oFlowerId, "single", "ring", { dna: { open: 1.0, scale: 1.05 } });
    const oPalBuilt = buildPalettes(oFlowerId, oColorId, "blood_moon", "single", "ring");
    const oPals = oPalBuilt.palettes || oPalBuilt;
    const oPalMax = oPalBuilt.palMax || oPals.map((arr) => (arr ? arr.length - 1 : 0));
    const fSt = oFlower.update(5.4);
    const fol = oFlower.foliage;
    const pp = fSt.hasPetals ? oFlower.petalPool : null;

    // Collect true bounds across ALL generated geometry points (stem, leaves, petals, berries, filaments, tips)
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    const scanBounds = (arr, cnt) => {
      if (!arr || !cnt) return;
      for (let i = 0; i < cnt; i++) {
        const k = i * 3;
        const x = arr[k], y = arr[k + 1], z = arr[k + 2];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    };
    scanBounds(fol && fol.pts, fol ? fol.count : 0);
    scanBounds(pp && pp.pPts, pp ? pp.pCount : 0);
    scanBounds(fSt.hasFil ? oFlower.fDynPts : null, fSt.hasFil ? oFlower.fCount : 0);
    scanBounds(fSt.hasTip ? oFlower.tDynPts : null, fSt.hasTip ? oFlower.tCount : 0);

    if (!Number.isFinite(minX)) {
      minX = -1; maxX = 1; minY = -1; maxY = 1; minZ = -1; maxZ = 1;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Subsample gently if huge so mobile stays 60fps
    const folStride = (fol && fol.count > 4200) ? Math.ceil(fol.count / 3600) : 1;
    const pStride = (pp && pp.pCount > 4500) ? Math.ceil(pp.pCount / 4000) : 1;
    const filStride = (fSt.hasFil && oFlower.fCount > 900) ? 2 : 1;
    const tipStride = 1;

    const pxArr = [], pyArr = [], pzArr = [], nxArr = [], nyArr = [], nzArr = [], matArr = [], rimArr = [], aoArr = [];
    const pushArr = (pts, nrm, mat, rim, ao, cnt, stride, fixedMat, fixedRim, fixedAo) => {
      if (!pts || !cnt) return;
      for (let i = 0; i < cnt; i += stride) {
        const k = i * 3;
        const x = pts[k], y = pts[k + 1], z = pts[k + 2];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
        pxArr.push(x - cx); pyArr.push(y - cy); pzArr.push(z - cz);
        nxArr.push(nrm ? nrm[k] : 0); nyArr.push(nrm ? nrm[k + 1] : 1); nzArr.push(nrm ? nrm[k + 2] : 0);
        matArr.push(fixedMat !== null ? fixedMat : mat[i]);
        rimArr.push(fixedRim !== null ? fixedRim : rim[i]);
        aoArr.push(fixedAo !== null ? fixedAo : ao[i]);
      }
    };
    if (fol) pushArr(fol.pts, fol.nrm, fol.mat, fol.rim, fol.ao, fol.count, folStride, null, null, null);
    if (pp) pushArr(pp.pPts, pp.pNrm, pp.pMat, pp.pRim, pp.pAo, pp.pCount, pStride, null, null, null);
    if (fSt.hasFil) pushArr(oFlower.fDynPts, oFlower.fRestNrm, null, oFlower.fRim, null, oFlower.fCount, filStride, MAT_FILAMENT, null, 1.0);
    if (fSt.hasTip) pushArr(oFlower.tDynPts, oFlower.tRestNrm, null, null, null, oFlower.tCount, tipStride, MAT_TIP, 1.0, 1.0);

    // Exact maximum Euclidean radius so EVERY point normalizes inside r <= 1.0
    let maxRadius = 0.42;
    for (let i = 0; i < pxArr.length; i++) {
      const r = Math.hypot(pxArr[i], pyArr[i], pzArr[i]);
      if (r > maxRadius) maxRadius = r;
    }
    const invR = 1.0 / maxRadius;
    const count = pxArr.length;
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const pz = new Float32Array(count);
    const nx = new Float32Array(count);
    const ny = new Float32Array(count);
    const nz = new Float32Array(count);
    const mat = new Uint8Array(count);
    const rim = new Float32Array(count);
    const ao = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      px[i] = pxArr[i] * invR;
      py[i] = pyArr[i] * invR;
      pz[i] = pzArr[i] * invR;
      nx[i] = nxArr[i];
      ny[i] = nyArr[i];
      nz[i] = nzArr[i];
      mat[i] = matArr[i];
      rim[i] = rimArr[i];
      ao[i] = aoArr[i];
    }

    // Pre-parse palette RGB strings for ultra-fast bright sprite rendering
    const palRgb = oPals.map((arr) =>
      Array.isArray(arr) ? arr.map((hex) => hexToRgbTriplet(hex, [255, 198, 210])) : [[255, 198, 210]]
    );
    const isKokina = oFlowerId === "kokina_bouquet";
    return { count, px, py, pz, nx, ny, nz, mat, rim, ao, pals: oPals, palRgb, palMax: oPalMax, accentHex, isKokina, flowerId: oFlowerId };
  }

  function renderNormalizedOracleFlower(ctx, size, model, yaw, opts = {}) {
    if (!ctx || !model) return;
    const transparentBg = Boolean(opts.transparentBg);
    const half = size * 0.5;
    const scaleRatio = size / 360;
    const targetRadius = 125 * scaleRatio;
    const accentHex = model.accentHex || "#ff4d6d";
    const pitch = -0.20;
    const rMat = new Float32Array(9);
    buildRotMatrix(pitch, yaw, 0, rMat);

    ctx.clearRect(0, 0, size, size);

    // 1. Deep backdrop & soft golden aura ring behind the flower
    if (!transparentBg) {
      const bg = ctx.createRadialGradient(half, half, 4 * scaleRatio, half, half, half * 0.98);
      bg.addColorStop(0, "rgba(44, 18, 28, 0.90)");
      bg.addColorStop(0.54, "rgba(18, 7, 13, 0.96)");
      bg.addColorStop(1, "rgba(8, 3, 6, 0.0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.98, 0, TAU);
      ctx.fill();
    }

    // Soft glowing colored aura behind petals
    const aura = ctx.createRadialGradient(half, half * 0.94, 6 * scaleRatio, half, half, targetRadius * 1.24);
    aura.addColorStop(0, "rgba(255, 224, 172, 0.30)");
    aura.addColorStop(0.38, `${accentHex}52`);
    aura.addColorStop(0.75, "rgba(243, 201, 139, 0.10)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(half, half, targetRadius * 1.24, 0, TAU);
    ctx.fill();

    // Champagne-gold halo rings
    ctx.save();
    ctx.strokeStyle = "rgba(243, 206, 145, 0.38)";
    ctx.lineWidth = Math.max(1.2, 1.5 * scaleRatio);
    ctx.beginPath();
    ctx.arc(half, half, targetRadius * 1.12, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(243, 206, 145, 0.16)";
    ctx.lineWidth = Math.max(1, 1.0 * scaleRatio);
    ctx.beginPath();
    ctx.arc(half, half, targetRadius * 0.96, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 2. Project & bucket into 24 depth slices for O(N) back-to-front draw
    const NUM_BINS = 24;
    const bins = Array.from({ length: NUM_BINS }, () => []);
    const { count, px, py, pz, nx, ny, nz, mat, rim, ao, palRgb, palMax, isKokina } = model;
    const dlx = -0.35, dly = 0.68, dlz = -0.64;

    const sxArr = new Float32Array(count);
    const syArr = new Float32Array(count);
    const lumArr = new Float32Array(count);
    const szArr = new Float32Array(count);
    const perspArr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = px[i], y = py[i], z = pz[i];
      const rx = rMat[0] * x + rMat[1] * y + rMat[2] * z;
      const ry = rMat[3] * x + rMat[4] * y + rMat[5] * z;
      const rz = rMat[6] * x + rMat[7] * y + rMat[8] * z;
      const persp = 1.0 / (1.0 - rz * 0.22);
      sxArr[i] = half + rx * targetRadius * persp;
      syArr[i] = half - ry * targetRadius * persp; // Y-up: stem bottom, bloom top
      perspArr[i] = persp;
      szArr[i] = rz;

      const rnx = rMat[0] * nx[i] + rMat[1] * ny[i] + rMat[2] * nz[i];
      const rny = rMat[3] * nx[i] + rMat[4] * ny[i] + rMat[5] * nz[i];
      const rnz = rMat[6] * nx[i] + rMat[7] * ny[i] + rMat[8] * nz[i];
      const ndotl = rnx * dlx + rny * dly + rnz * dlz;
      const m = mat[i];
      const isPetal = m === MAT_PETAL || m === MAT_PETAL_ALT || m === MAT_TIP || m === MAT_GOLD;
      const rawLum = isPetal
        ? (0.42 + 0.56 * Math.max(Math.abs(ndotl) * 0.55, ndotl)) * ao[i] + 0.52 * rim[i]
        : (0.34 + 0.54 * Math.max(ndotl, 0.26) + 0.36 * rim[i]) * ao[i];
      lumArr[i] = clamp(rawLum * (isKokina && isPetal ? 1.32 : 1.18) + 0.10, 0, 1);

      const bi = clamp(Math.floor(((rz + 1.05) / 2.10) * NUM_BINS), 0, NUM_BINS - 1);
      bins[bi].push(i);
    }

    // 3. Pass A — Rich foliage, stem, and solid base dots back-to-front
    for (let b = 0; b < NUM_BINS; b++) {
      const bucket = bins[b];
      for (let j = 0; j < bucket.length; j++) {
        const i = bucket[j];
        const m = mat[i];
        const rgbList = palRgb[m] || palRgb[MAT_PETAL];
        if (!rgbList || !rgbList.length) continue;
        const pMax = palMax[m] ?? (rgbList.length - 1);
        const lum = lumArr[i];
        const sIdx = clamp(Math.round(lum * pMax), 0, rgbList.length - 1);
        const c = rgbList[sIdx];
        const isBrightPetal = m === MAT_PETAL || m === MAT_PETAL_ALT;
        const isStemOrLeaf = m === MAT_STEM || m === MAT_LEAF;
        const pScale = perspArr[i];
        let rad = (isStemOrLeaf ? 2.5 : isBrightPetal ? (isKokina ? 3.6 : 2.9) : 2.2) * scaleRatio * pScale;
        let r = c[0], g = c[1], bl = c[2];
        if (isStemOrLeaf) {
          // Lift emerald slightly so dark ruscus/leaves stay crisp against dark obsidian
          r = Math.min(255, Math.round(r * 1.18 + 18));
          g = Math.min(255, Math.round(g * 1.32 + 34));
          bl = Math.min(255, Math.round(bl * 1.18 + 20));
        } else if (isBrightPetal && isKokina) {
          // Luminous crimson-scarlet winter kokina berries / petals
          r = Math.min(255, Math.round(r * 1.25 + 48));
          g = Math.min(255, Math.round(g * 1.05 + 22));
          bl = Math.min(255, Math.round(bl * 1.08 + 28));
        }
        ctx.fillStyle = `rgb(${r},${g},${bl})`;
        ctx.beginPath();
        ctx.arc(sxArr[i], syArr[i], rad, 0, TAU);
        ctx.fill();
      }
    }

    // 4. Pass B — Additive luminous radial gradients for petals, berries, gold & glowing stamen tips
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glowStride = count > 3600 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const m = mat[i];
      const isTip = m === MAT_TIP || m === MAT_GOLD;
      const isPetal = m === MAT_PETAL || m === MAT_PETAL_ALT;
      if (!isTip && (!isPetal || (i % glowStride !== 0))) continue;
      const lum = lumArr[i];
      if (!isTip && lum < 0.44) continue;
      const rgbList = palRgb[m] || palRgb[MAT_PETAL];
      const pMax = palMax[m] ?? (rgbList.length - 1);
      const c = rgbList[clamp(Math.round(lum * pMax), 0, rgbList.length - 1)];
      // Quantize RGB slightly so cached radial sprites maximize reuse & speed
      const qr = Math.min(255, (Math.round(c[0] * 1.15) >> 4) << 4);
      const qg = Math.min(255, (Math.round(c[1] * 1.15) >> 4) << 4);
      const qb = Math.min(255, (Math.round(c[2] * 1.15) >> 4) << 4);
      const sprite = getOracleGlowSprite(`${qr},${qg},${qb}`);
      const gs = (isTip ? 11.5 : isKokina ? 14.5 : 10.5) * scaleRatio * perspArr[i];
      ctx.globalAlpha = isTip ? 0.82 : (isKokina ? 0.28 : 0.18) * lum;
      ctx.drawImage(sprite, sxArr[i] - gs, syArr[i] - gs, gs * 2, gs * 2);
    }

    // Subtle golden sparkle core kiss in upper-center of the bloom
    const core = ctx.createRadialGradient(half, half * 0.90, 2, half, half * 0.90, targetRadius * 0.62);
    core.addColorStop(0, "rgba(255, 234, 188, 0.22)");
    core.addColorStop(0.55, `${accentHex}1c`);
    core.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(half, half * 0.90, targetRadius * 0.62, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function startOraclePreview(o) {
    stopOraclePreview();
    if (!o) return;
    const canvasEl = document.getElementById("oraclePreviewCanvas");
    const auraEl = document.getElementById("oraclePreviewAura");
    const accentHex = /^#[0-9a-f]{6}$/i.test(String(o.luckyHex || "")) ? o.luckyHex : "#ff4d6d";
    if (auraEl) {
      auraEl.style.background = `radial-gradient(circle, ${accentHex}cc 0%, rgba(243, 201, 139, 0.34) 46%, transparent 72%)`;
    }
    if (!canvasEl || typeof canvasEl.getContext !== "function") return;
    const pCtx = canvasEl.getContext("2d");
    if (!pCtx) return;

    // Force crisp 360x360 canvas with zero dependence on uncomputed clientWidth
    const size = 360;
    canvasEl.width = size;
    canvasEl.height = size;
    pCtx.setTransform(1, 0, 0, 1, 0, 0);

    const model = buildNormalizedOracleModel(o);
    oraclePreviewState = { yaw: 0.35 };

    function tickPreview() {
      if (!oraclePreviewState) return;
      const modalEl = document.getElementById("oracleModal");
      if (modalEl && modalEl.classList.contains("hidden")) {
        stopOraclePreview();
        return;
      }
      oraclePreviewState.yaw += 0.015;
      pCtx.setTransform(1, 0, 0, 1, 0, 0);
      renderNormalizedOracleFlower(pCtx, size, model, oraclePreviewState.yaw, { transparentBg: false });
      oraclePreviewRaf = requestAnimationFrame(tickPreview);
    }
    tickPreview();
  }

  function renderOracleResult(o) {
    if (!o) return;
    activeOracle = o;
    if (oracleSealedStage) oracleSealedStage.classList.add("hidden");
    if (oracleResultStage) oracleResultStage.classList.remove("hidden");
    if (oracleArcanaBadge) oracleArcanaBadge.textContent = `Takdir Bunga · ${o.date}`;
    if (oracleFlowerName) oracleFlowerName.textContent = o.flowerName;
    if (oracleFlowerLatin) oracleFlowerLatin.textContent = o.latin;
    if (oraclePhilosophy) oraclePhilosophy.textContent = o.philosophy;
    if (oracleReflection) oracleReflection.textContent = `“${o.reflection}”`;
    if (oracleLuckySwatch) oracleLuckySwatch.style.background = o.luckyHex;
    if (oracleLuckyColorName) oracleLuckyColorName.textContent = o.luckyColorName;
    if (oracleEnergyWord) oracleEnergyWord.textContent = o.energyWord;
    startOraclePreview(o);
  }

  function applyOracleToScene(o) {
    if (!o) return;
    state.flower = validId(o.flowerId, FLOWER_META, "peony_higanbana");
    state.color = validId(o.luckyColorId, COLOR_META, "default");
    state.word = o.energyWord || "SERENITY";
    state.arrangement = "single";
    state.dnaScale = 1.0;
    state.dnaOpen = 1.0;
    rebuildGeometry();
    rebuildThemeAssets();
    resetEffects();
    simTime = Math.max(simTime, 4.6);
  }

  function openOracleModal() {
    const today = getClientWibDateStr();
    if (oracleDateEyebrow) oracleDateEyebrow.textContent = `Oracle Harian · ${today}`;
    const saved = loadSavedOracleToday();
    setModalOpen(oracleModal, true);
    if (saved) {
      renderOracleResult(saved);
    } else {
      stopOraclePreview();
      activeOracle = null;
      if (oracleSealedStage) oracleSealedStage.classList.remove("hidden");
      if (oracleResultStage) oracleResultStage.classList.add("hidden");
      if (btnOracleDraw) btnOracleDraw.classList.remove("breaking");
    }
  }

  async function exportOracleStoryPng(o) {
    if (!o) return;
    const w = 1080, h = 1920;
    showRenderOverlay("Menyiapkan Kartu Story 9:16", "Melukis takdir bunga & segel Florist Odyssia...", 24, false);
    await nextPaint();
    const expCanvas = document.createElement("canvas");
    expCanvas.width = w; expCanvas.height = h;
    const ectx = expCanvas.getContext("2d", { alpha: false });

    // Rich nocturnal obsidian backdrop with glowing accent aura
    const bgGrad = ectx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#0b0408");
    bgGrad.addColorStop(0.45, "#14060d");
    bgGrad.addColorStop(1, "#070204");
    ectx.fillStyle = bgGrad;
    ectx.fillRect(0, 0, w, h);

    const accentHex = /^#[0-9a-f]{6}$/i.test(String(o.luckyHex || "")) ? o.luckyHex : "#ff4d6d";
    const auraGrad = ectx.createRadialGradient(w * 0.5, h * 0.32, 30, w * 0.5, h * 0.32, 460);
    auraGrad.addColorStop(0, `${accentHex}44`);
    auraGrad.addColorStop(0.5, "rgba(243, 201, 139, 0.14)");
    auraGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ectx.fillStyle = auraGrad;
    ectx.fillRect(0, 0, w, h * 0.65);

    // Subtle deterministic starfield
    for (let s = 0; s < 64; s++) {
      const sx = ((s * 173) % 980) + 50;
      const sy = ((s * 293) % 1020) + 40;
      const sr = (s % 3 === 0) ? 2.4 : 1.3;
      ectx.fillStyle = s % 5 === 0 ? "rgba(243, 214, 164, 0.55)" : "rgba(248, 236, 238, 0.32)";
      ectx.beginPath(); ectx.arc(sx, sy, sr, 0, TAU); ectx.fill();
    }

    // Build and render the exact same normalized glowing 3D flower (including Winter Kokina)
    const flowerSize = 720;
    const flowerCanvas = document.createElement("canvas");
    flowerCanvas.width = flowerSize;
    flowerCanvas.height = flowerSize;
    const flowerCtx = flowerCanvas.getContext("2d");
    const oracleModel = buildNormalizedOracleModel(o);
    renderNormalizedOracleFlower(flowerCtx, flowerSize, oracleModel, 0.38, { transparentBg: true });
    ectx.drawImage(flowerCanvas, (w - flowerSize) * 0.5, h * 0.31 - flowerSize * 0.5, flowerSize, flowerSize);

    // Subtle dark vignette at bottom for legible editorial typography
    const vig = ectx.createLinearGradient(0, h * 0.50, 0, h);
    vig.addColorStop(0, "rgba(10,4,7,0)");
    vig.addColorStop(0.42, "rgba(12,4,8,0.84)");
    vig.addColorStop(1, "rgba(8,2,5,0.98)");
    ectx.fillStyle = vig;
    ectx.fillRect(0, h * 0.50, w, h * 0.50);

    // Double champagne-gold editorial border
    ectx.strokeStyle = "rgba(243,201,139,0.52)";
    ectx.lineWidth = 3;
    ectx.strokeRect(42, 42, w - 84, h - 84);
    ectx.strokeStyle = "rgba(243,201,139,0.20)";
    ectx.lineWidth = 1.5;
    ectx.strokeRect(56, 56, w - 112, h - 112);

    ectx.textAlign = "center";
    ectx.fillStyle = "#f3d6a4";
    ectx.font = '500 22px "JetBrains Mono", Consolas, monospace';
    ectx.fillText(`TAKDIR BUNGA HARIAN · ${o.date}`, w * 0.5, 118);

    ectx.fillStyle = "#f8ecee";
    ectx.font = 'italic 500 74px "Cormorant Garamond", Georgia, serif';
    ectx.fillText(o.flowerName, w * 0.5, h * 0.61);

    ectx.fillStyle = "rgba(243,214,164,0.86)";
    ectx.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
    ectx.fillText(o.latin, w * 0.5, h * 0.642);

    ectx.fillStyle = "rgba(248,236,238,0.84)";
    ectx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ectx, o.philosophy, w * 0.5, h * 0.688, w - 190, 40, 3);

    // Reflection card box
    ectx.fillStyle = "rgba(122,16,38,0.26)";
    ectx.strokeStyle = "rgba(243,201,139,0.34)";
    ectx.lineWidth = 2;
    ectx.beginPath();
    if (ectx.roundRect) ectx.roundRect(108, h * 0.752, w - 216, 190, 26);
    else ectx.rect(108, h * 0.752, w - 216, 190);
    ectx.fill(); ectx.stroke();

    ectx.fillStyle = "#f8ecee";
    ectx.font = 'italic 400 35px "Cormorant Garamond", Georgia, serif';
    wrapCanvasText(ectx, `“${o.reflection}”`, w * 0.5, h * 0.794, w - 270, 46, 3);

    // Lucky color pill
    ectx.fillStyle = o.luckyHex;
    ectx.beginPath(); ectx.arc(w * 0.5 - 150, h * 0.878, 12, 0, TAU); ectx.fill();
    ectx.fillStyle = "#f3d6a4";
    ectx.font = '500 23px "JetBrains Mono", Consolas, monospace';
    ectx.fillText(`${o.luckyColorName.toUpperCase()}  ·  ${o.energyWord}`, w * 0.5 + 16, h * 0.883);

    // Emblem stamp
    if (brandLogoImg.complete && brandLogoImg.naturalWidth > 0) {
      ectx.save();
      ectx.beginPath();
      ectx.arc(w * 0.5, h * 0.928, 42, 0, TAU);
      ectx.closePath();
      ectx.clip();
      ectx.drawImage(brandLogoImg, w * 0.5 - 48, h * 0.928 - 48, 96, 96);
      ectx.restore();
      ectx.strokeStyle = "rgba(243,201,139,0.58)";
      ectx.lineWidth = 2;
      ectx.beginPath(); ectx.arc(w * 0.5, h * 0.928, 42, 0, TAU); ectx.stroke();
    }

    ectx.fillStyle = "rgba(248,236,238,0.68)";
    ectx.font = '500 21px "JetBrains Mono", Consolas, monospace';
    ectx.fillText("floristodyssia.vercel.app", w * 0.5, h - 78);

    updateRenderOverlay(90, "Mengunduh kartu Story...");
    expCanvas.toBlob((blob) => {
      updateRenderOverlay(100, "Selesai!");
      setTimeout(hideRenderOverlay, 240);
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Takdir-Bunga-${o.date}.png`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      showToast("✦ Kartu Story 9:16 berhasil disimpan");
    }, "image/png");
  }

  if (doorOracle) doorOracle.addEventListener("click", openOracleModal);
  if (btnOracleClose) btnOracleClose.addEventListener("click", () => { stopOraclePreview(); setModalOpen(oracleModal, false); });
  if (oracleModal) oracleModal.addEventListener("click", (e) => { if (e.target === oracleModal) { stopOraclePreview(); setModalOpen(oracleModal, false); } });
  if (btnOracleDraw) {
    btnOracleDraw.addEventListener("click", () => {
      btnOracleDraw.classList.add("breaking");
      if (audio.playWaxSealSfx) audio.playWaxSealSfx();
      const today = getClientWibDateStr();
      const oracle = getDailyOracleObject(today);
      try { localStorage.setItem(ORACLE_STORAGE_KEY, JSON.stringify(oracle)); } catch (_) {}
      saveOracleToHistory(oracle);
      setTimeout(() => {
        applyOracleToScene(oracle);
        renderOracleResult(oracle);
        if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
        if (typeof enhanceOracleReflectionWithAI === "function") enhanceOracleReflectionWithAI(oracle);
      }, 360);
    });
  }
  if (btnOracleSaveStory) btnOracleSaveStory.addEventListener("click", () => {
    if (!activeOracle) return;
    applyOracleToScene(activeOracle);
    exportOracleStoryPng(activeOracle);
  });
  if (btnOracleToStudio) btnOracleToStudio.addEventListener("click", () => {
    if (activeOracle) {
      applyOracleToScene(activeOracle);
      state.floriographyMeaning = {
        poetic_title: `${activeOracle.flowerName} · ${activeOracle.energyWord}`,
        deep_meaning: `${activeOracle.philosophy || ""} ${activeOracle.reflection || ""}`.trim().slice(0, 280),
        letter_opening: String(activeOracle.reflection || "").slice(0, 180),
        botanical_note: String(activeOracle.philosophy || "").slice(0, 160),
      };
      if (typeof renderFlorioAiBox === "function") renderFlorioAiBox();
    }
    stopOraclePreview();
    setModalOpen(oracleModal, false);
    enterStudioMode();
    showToast("✦ Bunga & makna takdirmu siap dirangkai di Studio");
  });

  // --- 3. Buket Kolaborasi Rame-Rame (?group=XXXXXX) ---
  const doorGroup = document.getElementById("doorGroup");
  const groupCreateModal = document.getElementById("groupCreateModal");
  const btnGroupCreateClose = document.getElementById("btnGroupCreateClose");
  const inputGroupRecipient = document.getElementById("inputGroupRecipient");
  const groupOccasionSelect = document.getElementById("groupOccasionSelect");
  const inputGroupTitle = document.getElementById("inputGroupTitle");
  const inputGroupCreator = document.getElementById("inputGroupCreator");
  const groupWrapSelect = document.getElementById("groupWrapSelect");
  const groupInitFlowerSelect = document.getElementById("groupInitFlowerSelect");
  const groupWorldSelect = document.getElementById("groupWorldSelect");
  const inputGroupInitMsg = document.getElementById("inputGroupInitMsg");
  const btnGroupCreateSubmit = document.getElementById("btnGroupCreateSubmit");
  const inputGroupJoinCode = document.getElementById("inputGroupJoinCode");
  const btnGroupJoinBtn = document.getElementById("btnGroupJoinBtn");
  const groupHud = document.getElementById("groupHud");
  const btnGroupHome = document.getElementById("btnGroupHome");
  const groupHudTitle = document.getElementById("groupHudTitle");
  const groupHudSub = document.getElementById("groupHudSub");
  const groupCountPill = document.getElementById("groupCountPill");
  const groupHudList = document.getElementById("groupHudList");
  const btnGroupAddStem = document.getElementById("btnGroupAddStem");
  const btnGroupShareCollab = document.getElementById("btnGroupShareCollab");
  const btnGroupDeliver = document.getElementById("btnGroupDeliver");
  const groupContribModal = document.getElementById("groupContribModal");
  const inputContribName = document.getElementById("inputContribName");
  const inputContribWord = document.getElementById("inputContribWord");
  const contribFlowerSelect = document.getElementById("contribFlowerSelect");
  const contribColorSelect = document.getElementById("contribColorSelect");
  const inputContribMsg = document.getElementById("inputContribMsg");
  const btnContribCancel = document.getElementById("btnContribCancel");
  const btnContribSubmit = document.getElementById("btnContribSubmit");
  const groupDeliveredModal = document.getElementById("groupDeliveredModal");
  const groupDeliveredInfo = document.getElementById("groupDeliveredInfo");
  const groupDeliveredUrl = document.getElementById("groupDeliveredUrl");
  const btnGroupDeliveredWA = document.getElementById("btnGroupDeliveredWA");
  const btnGroupDeliveredCopy = document.getElementById("btnGroupDeliveredCopy");
  const btnGroupDeliveredPreview = document.getElementById("btnGroupDeliveredPreview");
  const btnGroupDeliveredClose = document.getElementById("btnGroupDeliveredClose");
  const groupContributorsSection = document.getElementById("groupContributorsSection");
  const groupContribHeading = document.getElementById("groupContribHeading");
  const groupContribList = document.getElementById("groupContribList");

  function loadLocalGroups() {
    try {
      const raw = localStorage.getItem(GROUP_ARCHIVE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveLocalGroup(grp) {
    if (!grp || !grp.id) return;
    try {
      const list = loadLocalGroups().filter((x) => x && x.id !== grp.id);
      list.unshift(grp);
      localStorage.setItem(GROUP_ARCHIVE_KEY, JSON.stringify(list.slice(0, 15)));
    } catch (_) {}
    if (typeof updateLandingConservatoryBadge === "function") updateLandingConservatoryBadge();
    if (!grp.localOnly && currentAuthUser && typeof upsertCloudConservatoryItem === "function") {
      try {
        upsertCloudConservatoryItem({
          item_type: "group",
          item_key: String(grp.id).slice(0, 240),
          title: String(grp.title || "Buket Grup").slice(0, 120),
          sender: String(grp.recipient || "Sahabat").slice(0, 80),
          saved_date: todayIsoDate(),
          url: `${CANONICAL_ORIGIN}/?group=${encodeURIComponent(grp.id)}`,
          meta: { id: grp.id, title: grp.title, recipient: grp.recipient, occasion: grp.occasion, is_delivered: Boolean(grp.is_delivered), count: Array.isArray(grp.contributions) ? grp.contributions.length : 0 },
        });
      } catch (_) {}
    }
  }

  function populateGroupSelects() {
    const fls = window.BotanicalLibrary.FLOWER_META;
    const cols = window.BotanicalLibrary.COLOR_META;
    [groupInitFlowerSelect, contribFlowerSelect].forEach((sel) => {
      if (!sel || sel.options.length > 0) return;
      fls.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = f.short || f.name;
        sel.appendChild(opt);
      });
    });
    if (contribColorSelect && contribColorSelect.options.length === 0) {
      cols.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        contribColorSelect.appendChild(opt);
      });
    }
  }

  let targetGroupYaw = null;
  let groupSpotlightTimer = null;
  let contribPreviewRaf = 0;
  let contribPreviewState = null;

  function stopContribPreview() {
    if (contribPreviewRaf) {
      cancelAnimationFrame(contribPreviewRaf);
      contribPreviewRaf = 0;
    }
    contribPreviewState = null;
  }

  function startContribPreview() {
    stopContribPreview();
    const canvasEl = document.getElementById("contribPreviewCanvas");
    const auraEl = document.getElementById("contribPreviewAura");
    const capEl = document.getElementById("contribPreviewCaption");
    if (!canvasEl || typeof canvasEl.getContext !== "function") return;
    const pCtx = canvasEl.getContext("2d");
    if (!pCtx) return;

    const fid = validId(contribFlowerSelect ? contribFlowerSelect.value : "velvet_rose", FLOWER_META, "velvet_rose");
    const cid = validId(contribColorSelect ? contribColorSelect.value : "default", COLOR_META, "default");
    const wordStr = String(inputContribWord && inputContribWord.value ? inputContribWord.value : "BLOOM").trim().toUpperCase().slice(0, 14) || "BLOOM";
    const fm = getFlowerMeta(fid);
    const cm = getColorMeta(cid);
    const accentHex = (cm && cm.swatch) || "#ff4d6d";
    if (auraEl) {
      auraEl.style.background = `radial-gradient(circle, ${accentHex}aa 0%, rgba(243, 201, 139, 0.24) 48%, transparent 72%)`;
    }
    if (capEl) capEl.textContent = `${fm.short || fm.name} · ${wordStr}`;

    const mob = isMobile();
    const dpr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2);
    const cssW = Math.max(140, Math.round(canvasEl.clientWidth || 168));
    const pxSize = Math.max(240, Math.round(cssW * dpr));
    canvasEl.width = pxSize;
    canvasEl.height = pxSize;
    const drawScale = pxSize / cssW;
    pCtx.setTransform(drawScale, 0, 0, drawScale, 0, 0);

    const cFlower = buildSceneGeometry(fid, "single", "ring", { dna: { open: 1.0, scale: 1.0 } });
    const cPalBuilt = buildPalettes(fid, cid, "blood_moon", "single", "ring");
    const cPals = cPalBuilt.palettes || cPalBuilt;
    const cPalMax = cPalBuilt.palMax || cPals.map((arr) => (arr ? arr.length - 1 : 0));
    const fSt = cFlower.update(5.4);
    const bounds = computeFlowerBounds(cFlower, fSt);
    const safeR = clamp(bounds.maxRadius, 0.7, 5.5);
    const autoCamDist = Math.max(4.4, safeR * 3.0);
    const autoFov = (cssW * 0.35 * autoCamDist) / safeR;
    const cw = 4.6, ch = 6.2;
    const cols = Math.max(20, Math.floor(cssW / cw));
    const rows = Math.max(20, Math.floor(cssW / ch));
    const zb = createZBuffer(cols, rows);
    const gridOx = Math.floor((cssW - cols * cw) * 0.5);
    const gridOy = Math.floor((cssW - rows * ch) * 0.5);
    const rMat = new Float32Array(9);
    const wordLen = wordStr.length;
    const dlx = -0.35, dly = 0.65, dlz = -0.66;
    const pp = cFlower.petalPool;
    const petalStride = (mob && pp && pp.pCount > 5000) ? 2 : 1;
    contribPreviewState = { yaw: 0.3 };

    function tickContrib() {
      if (!contribPreviewState) return;
      if (groupContribModal && groupContribModal.classList.contains("hidden")) {
        stopContribPreview();
        return;
      }
      contribPreviewState.yaw += 0.018;
      buildRotMatrix(-0.18, contribPreviewState.yaw, 0, rMat);
      beginZBufferFrame(zb);
      const cam = {
        rotM: rMat, fov: autoFov, cx: cssW * 0.5, cy: cssW * 0.5,
        targetX: bounds.centerX, targetY: bounds.centerY, targetZ: bounds.centerZ,
        gridOx, gridOy, cellW: cw, cellH: ch, camDist: autoCamDist,
      };
      const fol = cFlower.foliage;
      for (let i = 0; i < fol.count; i++) {
        const k = i * 3;
        plotPointToBuf(zb, cam, fol.pts[k], fol.pts[k + 1], fol.pts[k + 2], fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], fol.mat[i], fol.rim[i], fol.ao[i], fol.ov[i], fol.mat[i] === MAT_GOLD);
      }
      if (fSt.hasPetals && pp) {
        for (let i = 0; i < pp.pCount; i += petalStride) {
          const k = i * 3;
          plotPointToBuf(zb, cam, pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2], pp.pMat[i], pp.pRim[i], pp.pAo[i], null, false);
        }
      }
      if (fSt.hasTip) {
        for (let i = 0; i < cFlower.tCount; i++) {
          const k = i * 3;
          plotPointToBuf(zb, cam, cFlower.tDynPts[k], cFlower.tDynPts[k + 1], cFlower.tDynPts[k + 2], cFlower.tRestNrm[k], cFlower.tRestNrm[k + 1], cFlower.tRestNrm[k + 2], MAT_TIP, 1.0, 1.0, "*", true);
        }
      }
      pCtx.clearRect(0, 0, cssW, cssW);
      pCtx.font = '6.4px "JetBrains Mono", Consolas, monospace';
      pCtx.textAlign = "center";
      pCtx.textBaseline = "middle";
      let lastCol = "";
      for (let j = 0; j < zb.occCount; j++) {
        const idx = zb.occList[j];
        const mat = zb.cellMat[idx], rim = zb.cellRim[idx], ao = zb.cellAo[idx];
        const nx = zb.cellNx[idx], ny = zb.cellNy[idx], nz = zb.cellNz[idx];
        const ndotl = nx * dlx + ny * dly + nz * dlz;
        const isP = mat === MAT_PETAL || mat === MAT_PETAL_ALT;
        const lum = clamp((isP ? (0.30 + 0.54 * Math.max(Math.abs(ndotl) * 0.5, ndotl)) * ao + 0.72 * rim : (0.28 + 0.56 * Math.max(ndotl, 0.22) + 0.34 * rim) * ao) * 1.15 + 0.08, 0, 1);
        const pal = cPals[mat] || cPals[MAT_PETAL];
        if (!pal || !pal.length) continue;
        const sIdx = clamp(Math.round(lum * (cPalMax[mat] ?? (pal.length - 1))), 0, pal.length - 1);
        const col = pal[sIdx];
        if (col !== lastCol) { pCtx.fillStyle = col; lastCol = col; }
        const gx = idx % cols, gy = (idx / cols) | 0;
        let ch = zb.cellOv[idx];
        if (ch === null) {
          if (isP && lum >= 0.44) {
            const wp = (gx + gy) % (wordLen + 2);
            ch = wp < wordLen ? wordStr[wp] : ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
          } else {
            ch = ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
          }
        }
        pCtx.fillText(ch, gridOx + gx * cw + cw * 0.5, gridOy + gy * ch + ch * 0.5);
      }
      contribPreviewRaf = requestAnimationFrame(tickContrib);
    }
    tickContrib();
  }

  function renderContribExistingBar(grp) {
    const wrap = document.getElementById("contribExistingWrap");
    const bar = document.getElementById("contribExistingBar");
    if (!wrap || !bar) return;
    bar.textContent = "";
    const contribs = grp && Array.isArray(grp.contributions) ? grp.contributions : [];
    if (!contribs.length) {
      wrap.classList.add("hidden");
      return;
    }
    contribs.forEach((c) => {
      const chip = document.createElement("span");
      chip.className = "contrib-existing-chip";
      const dot = document.createElement("i");
      dot.className = "contrib-existing-dot";
      const cm = getColorMeta(c.color || "default");
      dot.style.background = (cm && cm.swatch) || "#ff4d6d";
      const fm = getFlowerMeta(c.flower || "velvet_rose");
      const txt = document.createElement("span");
      txt.textContent = `${c.name || "Sahabat"} · ${fm.short || fm.name}`;
      chip.appendChild(dot);
      chip.appendChild(txt);
      bar.appendChild(chip);
    });
    wrap.classList.remove("hidden");
  }

  function stopGroupSpotlightTour() {
    if (groupSpotlightTimer) {
      clearInterval(groupSpotlightTimer);
      groupSpotlightTimer = null;
    }
  }

  function updateSpotlightCard(idx) {
    const card = document.getElementById("groupSpotlightCard");
    if (!card || !activeGroup) return;
    const contribs = Array.isArray(activeGroup.contributions) ? activeGroup.contributions : [];
    if (idx < 0 || idx >= contribs.length) {
      card.hidden = true;
      card.classList.add("hidden");
      return;
    }
    const c = contribs[idx];
    const fm = getFlowerMeta(c.flower || "velvet_rose");
    const cntEl = document.getElementById("groupSpotCounter");
    const nmEl = document.getElementById("groupSpotName");
    const metaEl = document.getElementById("groupSpotMeta");
    const msgEl = document.getElementById("groupSpotMsg");
    if (cntEl) cntEl.textContent = `${idx + 1} / ${contribs.length}`;
    if (nmEl) nmEl.textContent = String(c.name || "Sahabat");
    if (metaEl) metaEl.textContent = `${fm.short || fm.name} · ${String(c.word || "BLOOM").toUpperCase()}`;
    if (msgEl) msgEl.textContent = String(c.message || "");
    card.hidden = false;
    card.classList.remove("hidden");
  }

  function applyGroupBouquetVisuals(grp) {
    if (!grp) return;
    const contribs = Array.isArray(grp.contributions) ? grp.contributions : [];
    const n = contribs.length;
    state.arrangement = "bouquet";
    state.wrapPaper = validId(grp.wrap_paper, WRAP_META, "velvet_maroon");
    state.world = grp.world_theme === "land" || grp.world_theme === "underwater" ? grp.world_theme : "sky";
    state.stemCount = Math.max(1, n);
    state.flower = n > 0 ? validId(contribs[0].flower, FLOWER_META, "velvet_rose") : "velvet_rose";
    state.secondaryFlower = n > 1 ? validId(contribs[1].flower, FLOWER_META, "none") : "none";
    state.filler = n > 0 ? "babys_breath" : "none";
    state.color = n > 0 ? validId(contribs[0].color, COLOR_META, "default") : "default";
    state.word = "TOGETHER";
    state.dnaOpen = 1.0;
    state.dnaScale = 1.0;
    if (audio.setAmbientWorld) audio.setAmbientWorld(state.world);
    rebuildGeometry();
    rebuildThemeAssets();
    resetEffects();
    simTime = Math.max(simTime, 4.6);
  }

  function focusGroupContributor(idx, opts = {}) {
    if (!activeGroup) return;
    const contribs = Array.isArray(activeGroup.contributions) ? activeGroup.contributions : [];
    const focusBar = document.getElementById("groupFocusBar");
    const focusLbl = document.getElementById("groupFocusLabel");
    if (idx < 0 || idx >= contribs.length || (!opts.keepOpen && idx === activeGroupFocusIdx)) {
      stopGroupSpotlightTour();
      activeGroupFocusIdx = -1;
      targetGroupYaw = null;
      if (focusBar) focusBar.classList.add("hidden");
      updateSpotlightCard(-1);
      renderGroupHud(activeGroup);
      return;
    }
    activeGroupFocusIdx = idx;
    const c = contribs[idx];
    const fm = getFlowerMeta(c.flower || "velvet_rose");
    // Keep the FULL phyllotaxis bouquet visible & smoothly rotate camera to the spotlighted bloom
    const anchor = flower && Array.isArray(flower.groupAnchors) ? flower.groupAnchors[idx] : null;
    targetGroupYaw = anchor ? -anchor.angle : 0;
    if (typeof spawnStardustRipple === "function") spawnStardustRipple(curCx, curCy, true);
    if (focusLbl) focusLbl.textContent = `Menyorot: ${String(c.name || "Sahabat")} · ${fm.short || fm.name}`;
    if (focusBar) focusBar.classList.remove("hidden");
    updateSpotlightCard(idx);
    renderGroupHud(activeGroup);
  }

  function startGroupSpotlightTour() {
    if (!activeGroup) return;
    const contribs = Array.isArray(activeGroup.contributions) ? activeGroup.contributions : [];
    if (!contribs.length) {
      showToast("Tambahkan kuntum bunga dulu untuk memulai sorotan");
      return;
    }
    stopGroupSpotlightTour();
    const startIdx = activeGroupFocusIdx >= 0 ? (activeGroupFocusIdx + 1) % contribs.length : 0;
    focusGroupContributor(startIdx, { keepOpen: true });
    groupSpotlightTimer = setInterval(() => {
      if (!groupMode || !activeGroup) { stopGroupSpotlightTour(); return; }
      const list = Array.isArray(activeGroup.contributions) ? activeGroup.contributions : [];
      if (!list.length) { stopGroupSpotlightTour(); return; }
      focusGroupContributor((activeGroupFocusIdx + 1) % list.length, { keepOpen: true });
    }, 4200);
  }

  function renderContributorItems(targetEl, contribs, interactive = false) {
    if (!targetEl) return;
    targetEl.innerHTML = "";
    if (!Array.isArray(contribs) || contribs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "group-contrib-msg";
      empty.textContent = "Belum ada kuntum — jadilah teman pertama yang menitipkan bunga!";
      targetEl.appendChild(empty);
      return;
    }
    contribs.forEach((c, idx) => {
      const card = document.createElement(interactive ? "button" : "div");
      card.className = interactive
        ? `group-contrib-item group-contrib-card${activeGroupFocusIdx === idx ? " active" : ""}`
        : "group-contrib-item";
      if (interactive) {
        card.type = "button";
        card.dataset.cidx = String(idx);
        card.setAttribute("aria-pressed", activeGroupFocusIdx === idx ? "true" : "false");
        card.addEventListener("click", () => focusGroupContributor(idx));
      }
      const top = document.createElement("div");
      top.className = "group-contrib-top";
      const nameEl = document.createElement("span");
      nameEl.className = "group-contrib-name";
      nameEl.textContent = String(c.name || "Sahabat");
      const flEl = document.createElement("span");
      flEl.className = "group-contrib-flower";
      const fm = getFlowerMeta(c.flower || "velvet_rose");
      flEl.textContent = fm.short || fm.name;
      top.appendChild(nameEl);
      top.appendChild(flEl);
      const msgEl = document.createElement("div");
      msgEl.className = "group-contrib-msg";
      msgEl.textContent = String(c.message || "");
      card.appendChild(top);
      card.appendChild(msgEl);
      targetEl.appendChild(card);
    });
  }

  function renderGroupContributorsOnCard() {
    const secEl = document.getElementById("groupContributorsSection");
    const listEl = document.getElementById("groupContribList");
    const headEl = document.getElementById("groupContribHeading");
    if (!secEl || !listEl) return;
    const gd = state.groupData;
    if (!gd || !Array.isArray(gd.contributions) || gd.contributions.length === 0) {
      secEl.classList.add("hidden");
      return;
    }
    if (headEl) {
      headEl.textContent = `${gd.title || "Buket Gabungan"} · ${gd.contributions.length} Sahabat`;
    }
    const synBox = document.getElementById("groupSynthesisBox");
    const synTitle = document.getElementById("groupSynthesisTitle");
    const synText = document.getElementById("groupSynthesisText");
    if (synBox && gd.synthesis && (gd.synthesis.synthesis || gd.synthesis.poetic_title)) {
      if (synTitle) synTitle.textContent = gd.synthesis.poetic_title || "";
      if (synText) synText.textContent = gd.synthesis.synthesis || "";
      synBox.classList.remove("hidden");
    } else if (synBox) {
      synBox.classList.add("hidden");
    }
    renderContributorItems(listEl, gd.contributions);
    secEl.classList.remove("hidden");
  }

  function renderGroupHud(grp) {
    if (!grp) return;
    const contribs = Array.isArray(grp.contributions) ? grp.contributions : [];
    if (groupHudTitle) groupHudTitle.textContent = grp.title || "Buket Grup";
    if (groupHudSub) groupHudSub.textContent = `Untuk ${grp.recipient || "Sahabat"} · ${grp.is_delivered ? "Terkirim" : "Mengumpulkan ucapan"}`;
    if (groupCountPill) groupCountPill.textContent = `${contribs.length} Kuntum`;
    renderContributorItems(groupHudList, contribs, true);
    if (btnGroupAddStem) btnGroupAddStem.disabled = Boolean(grp.is_delivered || contribs.length >= 24);
    if (btnGroupDeliver) btnGroupDeliver.textContent = grp.is_delivered ? "Lihat Link Penerima" : "✦ Kirim ke Penerima";
  }

  const btnGroupViewAllEl = document.getElementById("btnGroupViewAll");
  if (btnGroupViewAllEl) btnGroupViewAllEl.addEventListener("click", () => focusGroupContributor(-1));
  const btnGroupSpotlightToggle = document.getElementById("btnGroupSpotlightToggle");
  if (btnGroupSpotlightToggle) btnGroupSpotlightToggle.addEventListener("click", () => {
    if (groupSpotlightTimer) {
      focusGroupContributor(-1);
    } else {
      startGroupSpotlightTour();
    }
  });
  const btnGroupSpotPrev = document.getElementById("btnGroupSpotPrev");
  const btnGroupSpotNext = document.getElementById("btnGroupSpotNext");
  const btnGroupSpotStop = document.getElementById("btnGroupSpotStop");
  if (btnGroupSpotPrev) btnGroupSpotPrev.addEventListener("click", () => {
    if (!activeGroup || !Array.isArray(activeGroup.contributions) || !activeGroup.contributions.length) return;
    stopGroupSpotlightTour();
    const len = activeGroup.contributions.length;
    focusGroupContributor((activeGroupFocusIdx - 1 + len) % len, { keepOpen: true });
  });
  if (btnGroupSpotNext) btnGroupSpotNext.addEventListener("click", () => {
    if (!activeGroup || !Array.isArray(activeGroup.contributions) || !activeGroup.contributions.length) return;
    stopGroupSpotlightTour();
    const len = activeGroup.contributions.length;
    focusGroupContributor((activeGroupFocusIdx + 1) % len, { keepOpen: true });
  });
  if (btnGroupSpotStop) btnGroupSpotStop.addEventListener("click", () => focusGroupContributor(-1));

  function enterGroupMode(grp) {
    if (!grp) return;
    if (!groupMode && !gardenMode && !wishesMode) {
      groupSavedDraft = Object.assign({}, state);
    }
    if (typeof stopWishesPolling === "function") stopWishesPolling();
    activeGroupFocusIdx = -1;
    const focusBar = document.getElementById("groupFocusBar");
    if (focusBar) focusBar.classList.add("hidden");
    landingMode = false;
    gardenMode = false;
    wishesMode = false;
    groupMode = true;
    activeGroup = grp;
    saveLocalGroup(grp);
    document.body.classList.remove("landing-mode", "garden-mode", "wishes-mode");
    document.body.classList.add("group-mode");
    setModalOpen(maisonEntrance, false);
    if (typeof stopGroupStudioPreview === "function") stopGroupStudioPreview();
    setModalOpen(groupCreateModal, false);
    setModalOpen(gardenHud, false);
    const wHud = document.getElementById("wishesHud");
    if (wHud) setModalOpen(wHud, false);
    setModalOpen(groupHud, true);
    applyGroupBouquetVisuals(grp);
    renderGroupHud(grp);
    try {
      if (window.location.protocol !== "file:") {
        window.history.replaceState({}, "", `/?group=${encodeURIComponent(grp.id)}`);
      }
    } catch (_) {}
    resize();
  }

  async function loadAndOpenGroup(id, quietIfMissing = false) {
    const cleanId = String(id || "").trim();
    if (!/^[A-Za-z0-9_-]{5,16}$/.test(cleanId)) {
      if (!quietIfMissing) showToast("Kode grup tidak valid (5–16 karakter)");
      return false;
    }
    try {
      const res = await fetch(`/api/bouquet?group=${encodeURIComponent(cleanId)}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok && data.group) {
          enterGroupMode(data.group);
          return true;
        }
      }
    } catch (_) {}
    const localHit = loadLocalGroups().find((x) => x && x.id === cleanId);
    if (localHit) {
      enterGroupMode(localHit);
      showToast("Membuka buket grup tersimpan lokal");
      return true;
    }
    if (!quietIfMissing) showToast("Buket grup tidak ditemukan — pastikan migrasi SQL sudah aktif");
    return false;
  }

  let lastDeliveredUrl = "";
  function openGroupDeliveredModal(url, grp) {
    lastDeliveredUrl = url;
    const count = Array.isArray(grp.contributions) ? grp.contributions.length : 0;
    if (groupDeliveredInfo) {
      groupDeliveredInfo.textContent = `${grp.title} — berisi ${count} kuntum bunga & ucapan sahabat untuk ${grp.recipient}.`;
    }
    if (groupDeliveredUrl) groupDeliveredUrl.textContent = url;
    if (btnGroupDeliveredWA) {
      const txt = `💐 Halo ${grp.recipient}! Ada Buket Rame-Rame "${grp.title}" dari ${count} sahabatmu di Florist Odyssia:\n${url}`;
      btnGroupDeliveredWA.href = `https://wa.me/?text=${encodeURIComponent(txt)}`;
    }
    setModalOpen(groupDeliveredModal, true);
  }

  // --- Buket Rame-Rame Split-Studio Interactive 3D Preview & Quick Templates ---
  const GROUP_OCCASION_TEMPLATES = {
    wisuda: [
      { label: "🎓 Selamat Wisuda", title: "Buket Wisuda untuk {r}", msg: "Selamat atas gelarmu! Semoga langkah selanjutnya selalu penuh cahaya dan keberkahan." },
      { label: "✨ Bangga Padamu", title: "Bangga Sekali untuk {r}", msg: "Semua begadang dan perjuanganmu akhirnya terbayar indah. Terus bersinar ya!" },
      { label: "🌿 Babak Baru", title: "Babak Baru {r}", msg: "Selamat menempuh perjalanan baru! Doa terbaik dari kami selalu menyertaimu." },
    ],
    ulang_tahun: [
      { label: "🎂 Selamat Ultah", title: "Happy Birthday {r}!", msg: "Selamat ulang tahun! Semoga panjang umur, sehat selalu, dan dikelilingi kebahagiaan." },
      { label: "🥂 Doa Terbaik", title: "Doa Terbaik untuk {r}", msg: "Semoga tahun baru usiamu dipenuhi tawa, cinta, dan semua mimpi yang tercapai." },
      { label: "🌸 Mekar di Usia Baru", title: "Mekar Bahagia, {r}", msg: "Terima kasih sudah hadir dan menghangatkan hari-hari kami. Tetap jadi dirimu yang hebat!" },
    ],
    perpisahan: [
      { label: "🕊 Kenangan Indah", title: "Untuk Kenangan Bersama {r}", msg: "Terima kasih untuk setiap tawa dan cerita. Jarak tak akan menghapus kenangan kita." },
      { label: "🚀 Sukses di Tempat Baru", title: "Sukses Selalu, {r}!", msg: "Selamat terbang lebih tinggi di tempat baru. Kami selalu mendukungmu dari jauh!" },
      { label: "💌 Jangan Lupa Kami", title: "Sampai Jumpa Lagi, {r}", msg: "Ini bukan akhir, hanya jeda menuju pertemuan berikutnya. Kabari kami selalu ya!" },
    ],
    anniversary: [
      { label: "💍 Happy Anniversary", title: "Happy Anniversary, {r}!", msg: "Terima kasih telah berjalan sejauh ini bersama. Semoga cinta dan doa baik selalu mekar." },
      { label: "🌹 Terima Kasih Bertahan", title: "Untuk {r} di Hari Spesial", msg: "Setiap momen bersamamu adalah hadiah terindah. Semoga makin hangat di tahun-tahun depan." },
      { label: "✨ Selamanya Bersama", title: "Rayakan Cinta {r}", msg: "Dari hari pertama hingga hari ini, terima kasih selalu menjadi rumah yang menenangkan." },
    ],
    lainnya: [
      { label: "💐 Terima Kasih", title: "Terima Kasih, {r}", msg: "Sebuket rasa terima kasih dari kami semua atas kebaikan dan ketulusanmu selama ini." },
      { label: "🤍 Semangat Selalu", title: "Peluk Hangat untuk {r}", msg: "Apapun yang sedang kamu hadapi, ingat bahwa kamu tidak sendirian. Semangat terus ya!" },
      { label: "✨ Persahabatan", title: "Buket Persahabatan {r}", msg: "Semoga ikatan persahabatan kita selalu mekar hangat seperti buket ini." },
    ],
  };

  function switchGroupTab(step) {
    const target = String(step) === "2" ? "2" : "1";
    document.querySelectorAll("[data-group-tab]").forEach((b) => {
      const act = b.dataset.groupTab === target;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    const p1 = document.getElementById("groupTabPanel1");
    const p2 = document.getElementById("groupTabPanel2");
    if (p1) { p1.classList.toggle("hidden", target !== "1"); p1.classList.toggle("active", target === "1"); }
    if (p2) { p2.classList.toggle("hidden", target !== "2"); p2.classList.toggle("active", target === "2"); }
  }

  function renderGroupTemplateChips() {
    const wrap = document.getElementById("groupTemplateChips");
    if (!wrap) return;
    wrap.innerHTML = "";
    const occ = groupOccasionSelect ? groupOccasionSelect.value : "wisuda";
    const list = GROUP_OCCASION_TEMPLATES[occ] || GROUP_OCCASION_TEMPLATES.lainnya;
    list.forEach((tpl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "split-template-chip";
      btn.textContent = tpl.label;
      btn.addEventListener("click", () => {
        const recName = clampText(inputGroupRecipient ? inputGroupRecipient.value : "", 32) || "Sahabat";
        if (inputGroupTitle) inputGroupTitle.value = tpl.title.replace("{r}", recName);
        if (inputGroupInitMsg) inputGroupInitMsg.value = tpl.msg;
        wrap.querySelectorAll(".split-template-chip").forEach((c) => c.classList.toggle("active", c === btn));
        updateGroupLiveSummary();
      });
      wrap.appendChild(btn);
    });
  }

  function updateGroupLiveSummary() {
    const rec = clampText(inputGroupRecipient ? inputGroupRecipient.value : "", 36) || "Penerima";
    const ttl = clampText(inputGroupTitle ? inputGroupTitle.value : "", 56) || "Buket Kenangan Bersama";
    const fid = validId(groupInitFlowerSelect ? groupInitFlowerSelect.value : "velvet_rose", FLOWER_META, "velvet_rose");
    const fm = getFlowerMeta(fid);
    const wpId = validId(groupWrapSelect ? groupWrapSelect.value : "velvet_maroon", WRAP_META, "velvet_maroon");
    const wm = getWrapMeta(wpId);
    const wd = groupWorldSelect ? groupWorldSelect.value : "sky";

    const rEl = document.getElementById("groupSumRecipient");
    const tEl = document.getElementById("groupSumTitle");
    const fEl = document.getElementById("groupSumFlower");
    const wpEl = document.getElementById("groupSumWrap");
    const wdEl = document.getElementById("groupSumWorld");
    const stageEl = document.getElementById("groupPreviewStage");
    if (rEl) rEl.textContent = `Untuk ${rec}`;
    if (tEl) tEl.textContent = ttl;
    if (fEl) fEl.textContent = fm.short || fm.name;
    if (wpEl) wpEl.textContent = wm.name || wpId;
    if (wdEl) wdEl.textContent = SPLIT_WORLD_LABELS[wd] || "Langit Senja";
    if (stageEl) stageEl.setAttribute("data-world", wd);
  }

  function ensureGroupStudioPreview() {
    if (groupStudioPreview) return groupStudioPreview;
    const canvasEl = document.getElementById("groupStudioCanvas");
    const auraEl = document.getElementById("groupStudioAura");
    groupStudioPreview = createInteractiveStudioPreview({
      canvasEl,
      modalEl: groupCreateModal,
      auraEl,
      getConfig: () => ({
        flowerId: groupInitFlowerSelect ? groupInitFlowerSelect.value : "velvet_rose",
        colorId: "default",
        arrangementId: "bouquet",
        wrapPaper: groupWrapSelect ? groupWrapSelect.value : "velvet_maroon",
        ribbonColor: "gold",
        ribbonStyle: "classic",
        stemCount: 3,
        filler: "babys_breath",
        worldId: groupWorldSelect ? groupWorldSelect.value : "sky",
        word: "TOGETHER",
        dna: { open: 1.0, scale: 1.0 },
      }),
    });
    return groupStudioPreview;
  }

  document.querySelectorAll("[data-group-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchGroupTab(btn.dataset.groupTab));
  });
  const btnGroupTabNext = document.getElementById("btnGroupTabNext");
  if (btnGroupTabNext) btnGroupTabNext.addEventListener("click", () => switchGroupTab("2"));
  if (groupOccasionSelect) groupOccasionSelect.addEventListener("change", () => {
    renderGroupTemplateChips();
    updateGroupLiveSummary();
  });
  if (inputGroupRecipient) inputGroupRecipient.addEventListener("input", updateGroupLiveSummary);
  if (inputGroupTitle) inputGroupTitle.addEventListener("input", updateGroupLiveSummary);
  if (groupInitFlowerSelect) groupInitFlowerSelect.addEventListener("change", () => {
    updateGroupLiveSummary();
    if (groupStudioPreview) groupStudioPreview.refresh();
  });
  if (groupWrapSelect) groupWrapSelect.addEventListener("change", () => {
    updateGroupLiveSummary();
    if (groupStudioPreview) groupStudioPreview.refresh();
  });
  if (groupWorldSelect) groupWorldSelect.addEventListener("change", () => {
    updateGroupLiveSummary();
    if (groupStudioPreview) groupStudioPreview.refresh();
  });

  if (doorGroup) doorGroup.addEventListener("click", () => {
    populateGroupSelects();
    if (currentAuthUser && inputGroupCreator && !inputGroupCreator.value.trim()) {
      const meta = currentAuthUser.user_metadata || {};
      inputGroupCreator.value = String(meta.full_name || meta.name || "").split(/\s+/)[0].slice(0, 40);
    }
    switchGroupTab("1");
    renderGroupTemplateChips();
    updateGroupLiveSummary();
    setModalOpen(groupCreateModal, true);
    ensureGroupStudioPreview().start();
  });
  if (btnGroupCreateClose) btnGroupCreateClose.addEventListener("click", () => { stopGroupStudioPreview(); setModalOpen(groupCreateModal, false); });
  if (groupCreateModal) groupCreateModal.addEventListener("click", (e) => { if (e.target === groupCreateModal) { stopGroupStudioPreview(); setModalOpen(groupCreateModal, false); } });

  if (btnGroupCreateSubmit) {
    btnGroupCreateSubmit.addEventListener("click", async () => {
      const recipient = String(inputGroupRecipient ? inputGroupRecipient.value : "").trim();
      const title = String(inputGroupTitle ? inputGroupTitle.value : "").trim() || `Untuk ${recipient}`;
      const creatorName = String(inputGroupCreator ? inputGroupCreator.value : "").trim();
      if (!recipient || !creatorName) {
        showToast("Nama penerima dan namamu wajib diisi");
        return;
      }
      setBtnLoading(btnGroupCreateSubmit, true, "Membuat Link...");
      const payload = {
        type: "group",
        title,
        recipient,
        occasion: groupOccasionSelect ? groupOccasionSelect.value : "wisuda",
        creator_name: creatorName,
        wrap_paper: groupWrapSelect ? groupWrapSelect.value : "velvet_maroon",
        world_theme: groupWorldSelect ? groupWorldSelect.value : "sky",
        initialFlower: groupInitFlowerSelect ? groupInitFlowerSelect.value : "velvet_rose",
        initialMessage: String(inputGroupInitMsg ? inputGroupInitMsg.value : "").trim(),
        initialColor: "default",
        initialWord: "BLOOM",
      };
      let grp = null;
      try {
        const res = await fetch("/api/bouquet", {
          method: "POST",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.group) grp = data.group;
        }
      } catch (_) {}
      if (!grp) {
        const lid = makeLocalGardenId();
        grp = {
          id: lid,
          title,
          recipient,
          occasion: payload.occasion,
          creator_name: creatorName,
          wrap_paper: payload.wrap_paper,
          world_theme: payload.world_theme,
          contributions: [{
            id: `c_${Date.now()}`,
            name: creatorName,
            flower: payload.initialFlower,
            color: "default",
            word: "BLOOM",
            message: payload.initialMessage || "Selamat dan bahagia selalu!",
            at: new Date().toISOString(),
          }],
          is_delivered: false,
          delivered_bouquet_id: "",
          localOnly: true,
        };
        showToast("Buket grup dibuat lokal (sinkron cloud aktif setelah migrasi SQL)");
      } else {
        showToast("✦ Link kolaborasi grup siap dibagikan!");
      }
      setBtnLoading(btnGroupCreateSubmit, false);
      enterGroupMode(grp);
    });
  }

  if (btnGroupJoinBtn) btnGroupJoinBtn.addEventListener("click", async () => {
    const raw = String(inputGroupJoinCode ? inputGroupJoinCode.value : "").trim();
    const match = raw.match(/group=([A-Za-z0-9_-]{5,16})/i) || raw.match(/\/group\/([A-Za-z0-9_-]{5,16})/i);
    setBtnLoading(btnGroupJoinBtn, true, "Memasuki Grup...");
    try {
      await loadAndOpenGroup(match ? match[1] : raw, false);
    } finally {
      setBtnLoading(btnGroupJoinBtn, false);
    }
  });

  if (btnGroupHome) btnGroupHome.addEventListener("click", () => { stopGroupSpotlightTour(); stopContribPreview(); enterLandingMode(); });
  if (btnGroupAddStem) btnGroupAddStem.addEventListener("click", () => {
    if (!activeGroup) return;
    populateGroupSelects();
    if (inputContribMsg) inputContribMsg.value = "";
    if (typeof updateContribFlowerMeaning === "function") updateContribFlowerMeaning();
    renderContribExistingBar(activeGroup);
    setModalOpen(groupContribModal, true);
    startContribPreview();
  });
  if (contribFlowerSelect) contribFlowerSelect.addEventListener("change", () => {
    if (groupContribModal && !groupContribModal.classList.contains("hidden")) startContribPreview();
  });
  if (contribColorSelect) contribColorSelect.addEventListener("change", () => {
    if (groupContribModal && !groupContribModal.classList.contains("hidden")) startContribPreview();
  });
  if (inputContribWord) inputContribWord.addEventListener("input", () => {
    if (groupContribModal && !groupContribModal.classList.contains("hidden")) startContribPreview();
  });
  if (btnContribCancel) btnContribCancel.addEventListener("click", () => { stopContribPreview(); setModalOpen(groupContribModal, false); });
  if (groupContribModal) groupContribModal.addEventListener("click", (e) => { if (e.target === groupContribModal) { stopContribPreview(); setModalOpen(groupContribModal, false); } });

  if (btnContribSubmit) btnContribSubmit.addEventListener("click", async () => {
    if (!activeGroup) return;
    const name = String(inputContribName ? inputContribName.value : "").trim();
    const message = String(inputContribMsg ? inputContribMsg.value : "").trim();
    if (!name || !message) {
      showToast("Nama dan pesan singkat wajib diisi");
      return;
    }
    const flowerId = contribFlowerSelect ? contribFlowerSelect.value : "velvet_rose";
    const colorId = contribColorSelect ? contribColorSelect.value : "default";
    const word = String(inputContribWord ? inputContribWord.value : "").trim().toUpperCase() || "BLOOM";
    setBtnLoading(btnContribSubmit, true, "Menambahkan...");
    let updated = null;
    if (!activeGroup.localOnly) {
      try {
        const res = await fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({
            type: "group",
            action: "contribute",
            id: activeGroup.id,
            name,
            flower: flowerId,
            color: colorId,
            word,
            message,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.group) updated = data.group;
        }
      } catch (_) {}
    }
    if (!updated) {
      const nextContribs = Array.isArray(activeGroup.contributions) ? activeGroup.contributions.slice() : [];
      nextContribs.push({ id: `c_${Date.now()}`, name, flower: flowerId, color: colorId, word, message, at: new Date().toISOString() });
      updated = Object.assign({}, activeGroup, { contributions: nextContribs });
    }
    activeGroup = updated;
    saveLocalGroup(updated);
    applyGroupBouquetVisuals(updated);
    renderGroupHud(updated);
    stopContribPreview();
    setModalOpen(groupContribModal, false);
    setBtnLoading(btnContribSubmit, false);
    if (typeof spawnLanternBurst === "function") spawnLanternBurst(curCx, curCy, 6);
    showToast(`✦ Kuntum bunga dari ${name} berhasil ditambahkan!`);
  });

  if (btnGroupShareCollab) btnGroupShareCollab.addEventListener("click", async () => {
    if (!activeGroup) return;
    const collabUrl = `${CANONICAL_ORIGIN}/?group=${encodeURIComponent(activeGroup.id)}`;
    try { await navigator.clipboard.writeText(collabUrl); showToast("Link kolaborasi grup disalin!"); }
    catch (_) { showToast(collabUrl); }
  });

  if (btnGroupDeliver) btnGroupDeliver.addEventListener("click", async () => {
    if (!activeGroup) return;
    if (activeGroup.is_delivered && activeGroup.delivered_bouquet_id) {
      openGroupDeliveredModal(`${CANONICAL_ORIGIN}/g/${activeGroup.delivered_bouquet_id}`, activeGroup);
      return;
    }
    const contribs = Array.isArray(activeGroup.contributions) ? activeGroup.contributions : [];
    if (contribs.length === 0) {
      showToast("Tambahkan minimal 1 kuntum bunga dulu ya");
      return;
    }
    setBtnLoading(btnGroupDeliver, true, "Merangkai Makna...");
    const grpSyn = await requestAtelierAI({
      mode: "group_synthesis",
      title: activeGroup.title,
      recipient: activeGroup.recipient,
      occasion: activeGroup.occasion,
      lang: state.lang,
      contributions: contribs.map((x) => ({
        name: x.name,
        flower: x.flower,
        flowerName: getFlowerMeta(x.flower).short || getFlowerMeta(x.flower).name,
        message: x.message,
      })),
    }, null);
    btnGroupDeliver.textContent = "Menyegel...";
    const giftPayload = {
      f: validId(contribs[0].flower, FLOWER_META, "velvet_rose"),
      ar: "bouquet",
      sc: contribs.length >= 8 ? 12 : contribs.length >= 4 ? 7 : contribs.length >= 2 ? 3 : 1,
      sf: contribs.length > 1 ? validId(contribs[1].flower, FLOWER_META, "none") : "none",
      fl: "babys_breath",
      wp: validId(activeGroup.wrap_paper, WRAP_META, "velvet_maroon"),
      wd: activeGroup.world_theme || "sky",
      c: validId(contribs[contribs.length - 1].color, COLOR_META, "default"),
      w: "TOGETHER",
      r: activeGroup.recipient,
      fr: `${contribs.length} Sahabat (${activeGroup.creator_name})`,
      m: `${activeGroup.title} — dirangkai bersama oleh ${contribs.map((x) => x.name).slice(0, 6).join(", ")}${contribs.length > 6 ? " & lainnya" : ""}.`,
      grp: {
        title: activeGroup.title,
        recipient: activeGroup.recipient,
        occasion: activeGroup.occasion,
        synthesis: grpSyn ? { poetic_title: grpSyn.poetic_title, synthesis: grpSyn.synthesis, botanical_note: grpSyn.botanical_note } : null,
        contributions: contribs,
      },
      ...(grpSyn && grpSyn.poetic_title ? { fm: { pt: grpSyn.poetic_title, dm: grpSyn.synthesis || "", bn: grpSyn.botanical_note || "" } } : {}),
      dt: todayIsoDate(),
    };
    let deliveredId = "";
    let finalUrl = `${CANONICAL_ORIGIN}/#g=${encodeGiftPayload(giftPayload)}`;
    try {
      const bRes = await fetch("/api/bouquet", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
        body: JSON.stringify({ payload: giftPayload }),
      });
      if (bRes.ok) {
        const bData = await bRes.json();
        if (bData && bData.ok && bData.id) {
          deliveredId = bData.id;
          finalUrl = bData.shortUrl || `${CANONICAL_ORIGIN}/g/${deliveredId}`;
        }
      }
      if (!activeGroup.localOnly) {
        const pRes = await fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({ type: "group", action: "deliver", id: activeGroup.id, delivered_bouquet_id: deliveredId }),
        });
        if (pRes.ok) {
          const pData = await pRes.json();
          if (pData && pData.ok && pData.group) activeGroup = pData.group;
        }
      }
    } catch (_) {}
    activeGroup = Object.assign({}, activeGroup, { is_delivered: true, delivered_bouquet_id: deliveredId });
    saveLocalGroup(activeGroup);
    renderGroupHud(activeGroup);
    setBtnLoading(btnGroupDeliver, false);
    openGroupDeliveredModal(finalUrl, activeGroup);
  });

  if (btnGroupDeliveredCopy) btnGroupDeliveredCopy.addEventListener("click", async () => {
    if (!lastDeliveredUrl) return;
    try { await navigator.clipboard.writeText(lastDeliveredUrl); showToast("Tautan buket gabungan disalin!"); }
    catch (_) { showToast("Gagal menyalin tautan"); }
  });
  if (btnGroupDeliveredPreview) btnGroupDeliveredPreview.addEventListener("click", () => {
    if (lastDeliveredUrl) window.location.href = lastDeliveredUrl;
  });
  if (btnGroupDeliveredClose) btnGroupDeliveredClose.addEventListener("click", () => setModalOpen(groupDeliveredModal, false));

  // --- 4. Langit Harapan Publik ("Sky of Wishes" — Social Interactive 3D Lanterns) ---
  const WISH_INTENT_META = {
    doa: { icon: "🕊", label: "Titip Doa", short: "Doa" },
    friend: { icon: "🤝", label: "Cari Teman", short: "Teman" },
    romance: { icon: "💘", label: "Cari Pasangan", short: "Pasangan" },
    confess: { icon: "💌", label: "Ungkapan Rahasia", short: "Ungkapan" },
  };
  const SEED_WISH_LANTERNS = [
    { id: "seed-1", message: "Semoga hati yang sedang lelah menemukan tempat pulang yang tenang malam ini.", flower_type: "sacred_lotus", color_tone: "gold", alias: "Bintang Utara", intent_tag: "doa", social_handle: "", replies: [{ id: "sr1", name: "Rani", text: "Aamiin, semangat terus ya malam ini.", at: "" }] },
    { id: "seed-2", message: "Lagi pengen kenal teman baru yang suka buku, musik malam, dan kopi hangat.", flower_type: "lavender_sprigs", color_tone: "azure", alias: "Senja", intent_tag: "friend", social_handle: "", replies: [] },
    { id: "seed-3", message: "Kalau kamu juga sedang mencari pasangan yang tulus & dewasa, semoga lentera ini mempertemukan kita.", flower_type: "velvet_rose", color_tone: "crimson", alias: "Ardi", intent_tag: "romance", social_handle: "", replies: [{ id: "sr2", name: "Nadia", text: "Manis sekali harapannya, semoga segera bertemu.", at: "" }] },
    { id: "seed-4", message: "Untuk kamu yang diam-diam masih kusimpan di doa, semoga harimu selalu lembut.", flower_type: "peony_higanbana", color_tone: "rose", alias: "Rahasia", intent_tag: "confess", social_handle: "", replies: [] },
    { id: "seed-5", message: "Untuk semua yang sedang berjuang diam-diam, langkah kecilmu sangat berarti.", flower_type: "golden_sunflower", color_tone: "amber", alias: "Pengembara", intent_tag: "doa", social_handle: "", replies: [] },
    { id: "seed-6", message: "Semoga mimpi baik yang kamu rawat segera mekar pada musim paling tepat.", flower_type: "sakura", color_tone: "rose", alias: "Anonim", intent_tag: "doa", social_handle: "", replies: [] },
    { id: "seed-7", message: "Cari circle positif buat ngobrol santai soal seni, coding, dan desain.", flower_type: "hydrangea", color_tone: "azure", alias: "Teman Lama", intent_tag: "friend", social_handle: "", replies: [] },
    { id: "seed-8", message: "Terima kasih sudah tetap bertahan sejauh ini. Dunia butuh kelembutanmu.", flower_type: "lily_of_the_valley", color_tone: "emerald", alias: "Doa Kecil", intent_tag: "doa", social_handle: "", replies: [] },
    { id: "seed-9", message: "Siapa tahu di bawah langit ini ada seseorang yang punya frekuensi sama dan ingin memulai cerita baru.", flower_type: "moonlight_orchid", color_tone: "gold", alias: "Penjaga Lentera", intent_tag: "romance", social_handle: "", replies: [] },
    { id: "seed-10", message: "Sebenarnya aku masih suka memperhatikan caramu tersenyum setiap kali bicara tentang mimpimu.", flower_type: "midnight_tulip", color_tone: "rose", alias: "Cahaya Malam", intent_tag: "confess", social_handle: "", replies: [] },
    { id: "seed-11", message: "Semoga setiap doa baik kembali sebagai pelukan hangat saat kamu membutuhkannya.", flower_type: "camellia", color_tone: "gold", alias: "Anonim", intent_tag: "doa", social_handle: "", replies: [] },
    { id: "seed-12", message: "Mari tumbuh pelan namun pasti, seperti bunga yang percaya pada fajar.", flower_type: "blue_dandelion", color_tone: "emerald", alias: "Fajar", intent_tag: "friend", social_handle: "", replies: [] },
  ];
  const WISH_TONE_RGB = {
    gold: [246, 201, 120],
    crimson: [255, 77, 109],
    rose: [255, 158, 181],
    azure: [116, 192, 252],
    emerald: [105, 219, 124],
    amber: [255, 192, 110],
  };

  const doorWishes = document.getElementById("doorWishes");
  const btnHeaderWishes = document.getElementById("btnHeaderWishes");
  const wishesHud = document.getElementById("wishesHud");
  const btnWishesHome = document.getElementById("btnWishesHome");
  const wishesCountPill = document.getElementById("wishesCountPill");
  const wishesTapHint = document.getElementById("wishesTapHint");
  const wishesFilterBar = document.getElementById("wishesFilterBar");
  const wishReaderCard = document.getElementById("wishReaderCard");
  const btnWishReaderClose = document.getElementById("btnWishReaderClose");
  const wishReaderIntentBadge = document.getElementById("wishReaderIntentBadge");
  const wishReaderFlower = document.getElementById("wishReaderFlower");
  const wishReaderMsg = document.getElementById("wishReaderMsg");
  const wishReaderMeta = document.getElementById("wishReaderMeta");
  const wishReaderHandle = document.getElementById("wishReaderHandle");
  const wishRepliesHeading = document.getElementById("wishRepliesHeading");
  const wishRepliesList = document.getElementById("wishRepliesList");
  const inputWishReplyName = document.getElementById("inputWishReplyName");
  const inputWishReplyText = document.getElementById("inputWishReplyText");
  const btnWishReplySubmit = document.getElementById("btnWishReplySubmit");
  const btnWishReaderNext = document.getElementById("btnWishReaderNext");
  const btnWishReaderCompose = document.getElementById("btnWishReaderCompose");
  const btnOpenWishComposer = document.getElementById("btnOpenWishComposer");
  const wishComposeModal = document.getElementById("wishComposeModal");
  const wishIntentGrid = document.getElementById("wishIntentGrid");
  const inputWishMsg = document.getElementById("inputWishMsg");
  const inputWishAlias = document.getElementById("inputWishAlias");
  const inputWishHandle = document.getElementById("inputWishHandle");
  const wishToneGrid = document.getElementById("wishToneGrid");
  const btnWishCancel = document.getElementById("btnWishCancel");
  const btnWishSubmit = document.getElementById("btnWishSubmit");
  const chkSharePublicWish = document.getElementById("chkSharePublicWish");

  function stopWishesPolling() {
    if (wishesPollTimer) {
      clearInterval(wishesPollTimer);
      wishesPollTimer = null;
    }
  }

  function startWishesPolling() {
    stopWishesPolling();
    wishesPollTimer = setInterval(async () => {
      if (!wishesMode) { stopWishesPolling(); return; }
      try {
        const res = await fetch("/api/bouquet?type=wishes", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !data.ok || !Array.isArray(data.wishes)) return;
        const prevKeys = new Set(allWishesRaw.map((w) => String(w.id || w.message || "").trim().toLowerCase()));
        let added = 0;
        const openWishBefore = (activeWishIdx >= 0 && wishLanterns[activeWishIdx]) ? wishLanterns[activeWishIdx].wish : null;
        const byId = new Map();
        data.wishes.forEach((rw) => {
          if (!rw || !rw.message) return;
          if (rw.id) byId.set(String(rw.id), rw);
          const k = String(rw.id || rw.message).trim().toLowerCase();
          if (!prevKeys.has(k)) {
            allWishesRaw.unshift(rw);
            prevKeys.add(k);
            added++;
            if (activeWishFilter === "all" || (rw.intent_tag || "doa") === activeWishFilter) {
              wishLanterns.unshift({
                wish: rw,
                ang: Math.random() * TAU,
                rad: 2.1 + Math.random() * 1.6,
                baseY: 0.6,
                speed: 0.08,
                drift: 0.07,
                phase: Math.random() * 4,
                heroBoost: 1.0,
              });
              if (wishLanterns.length > 36) wishLanterns.pop();
            }
          }
        });
        // Sync replies on currently open wish reader without disrupting user typing
        if (openWishBefore && openWishBefore.id && byId.has(String(openWishBefore.id))) {
          const updated = byId.get(String(openWishBefore.id));
          if (Array.isArray(updated.replies) && updated.replies.length !== (Array.isArray(openWishBefore.replies) ? openWishBefore.replies.length : 0)) {
            openWishBefore.replies = updated.replies;
            if (wishReaderCard && !wishReaderCard.classList.contains("hidden")) {
              renderWishReplies(openWishBefore);
            }
          }
        }
        if (added > 0) {
          if (wishesCountPill) wishesCountPill.textContent = `${wishLanterns.length} Lentera`;
        }
      } catch (_) {}
    }, 8000);
  }

  function loadLocalWishes() {
    try {
      const raw = localStorage.getItem(LOCAL_WISHES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveLocalWish(w) {
    if (!w || !w.message) return;
    try {
      const list = loadLocalWishes();
      const filtered = list.filter((x) => !(x && x.message === w.message && x.alias === w.alias));
      filtered.unshift(w);
      localStorage.setItem(LOCAL_WISHES_KEY, JSON.stringify(filtered.slice(0, 24)));
    } catch (_) {}
  }

  function renderWishReplies(w) {
    if (!wishRepliesList) return;
    while (wishRepliesList.firstChild) wishRepliesList.removeChild(wishRepliesList.firstChild);
    const replies = Array.isArray(w && w.replies) ? w.replies : [];
    if (wishRepliesHeading) {
      wishRepliesHeading.textContent = replies.length ? `Balasan Hangat (${replies.length})` : "Balasan Hangat";
    }
    if (!replies.length) {
      const empty = document.createElement("div");
      empty.className = "wish-reply-empty";
      empty.textContent = "Belum ada balasan. Jadilah yang pertama mengirim semangat!";
      wishRepliesList.appendChild(empty);
      return;
    }
    replies.forEach((rep) => {
      if (!rep || !rep.text) return;
      const item = document.createElement("div");
      item.className = "wish-reply-item";
      const author = document.createElement("div");
      author.className = "wish-reply-author";
      author.textContent = `${String(rep.name || "Anonim")}${rep.handle ? ` · ${String(rep.handle)}` : ""}`;
      const body = document.createElement("div");
      body.className = "wish-reply-text";
      body.textContent = String(rep.text);
      item.appendChild(author);
      item.appendChild(body);
      wishRepliesList.appendChild(item);
    });
    wishRepliesList.scrollTop = wishRepliesList.scrollHeight;
  }

  function applyWishFilter(filterKey) {
    activeWishFilter = WISH_INTENT_META[filterKey] ? filterKey : "all";
    if (wishesFilterBar) {
      wishesFilterBar.querySelectorAll("[data-wfilter]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.wfilter === activeWishFilter);
      });
    }
    const filtered = activeWishFilter === "all"
      ? allWishesRaw
      : allWishesRaw.filter((w) => (w.intent_tag || "doa") === activeWishFilter);
    const list = filtered.slice(0, 36);
    wishLanterns = list.map((w, i) => {
      const ang = (i / Math.max(1, list.length)) * Math.PI * 2 + (i * 0.618);
      const rad = 2.0 + (i % 4) * 0.92;
      return {
        wish: w,
        ang,
        rad,
        baseY: -1.6 + ((i * 0.73) % 3.5),
        speed: 0.06 + (i % 5) * 0.018,
        drift: 0.06 + (i % 3) * 0.025,
        phase: i * 1.41,
        heroBoost: 0,
      };
    });
    activeWishIdx = -1;
    if (wishesCountPill) wishesCountPill.textContent = `${wishLanterns.length} Lentera`;
    setModalOpen(wishReaderCard, false);
    if (wishesTapHint) wishesTapHint.classList.remove("hidden");
  }

  function initWishLanternScene(items) {
    const merged = [];
    const seen = new Set();
    items.concat(loadLocalWishes()).concat(SEED_WISH_LANTERNS).forEach((w) => {
      if (!w || !w.message) return;
      const key = String(w.message).trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(Object.assign({
        intent_tag: "doa",
        social_handle: "",
        replies: [],
      }, w));
    });
    allWishesRaw = merged.slice(0, 48);
    applyWishFilter(activeWishFilter || "all");
  }

  function drawWishLanterns3D(tCtx, w, h, t) {
    if (!wishLanterns.length) return;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const fov = Math.min(w, h) * 0.85;
    const yaw = userYaw + t * 0.08;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const hits = [];
    const proj = [];

    for (let i = 0; i < wishLanterns.length; i++) {
      const l = wishLanterns[i];
      if (l.heroBoost > 0) l.heroBoost = Math.max(0, l.heroBoost - 0.008);
      const lx = Math.cos(l.ang + t * l.speed * 0.45) * l.rad;
      const lz = Math.sin(l.ang + t * l.speed * 0.45) * l.rad;
      const ly = l.baseY + Math.sin(t * 0.7 + l.phase) * 0.24 - l.heroBoost * 1.2;
      const rx = lx * cosY - lz * sinY;
      const rz = lx * sinY + lz * cosY + 6.4;
      if (rz <= 1.2) continue;
      const sc = fov / rz;
      const sx = cx + rx * sc;
      const sy = cy - ly * sc;
      const size = clamp(sc * 0.16, 10, 34);
      proj.push({ idx: i, sx, sy, rz, size, l });
    }
    proj.sort((a, b) => b.rz - a.rz);

    tCtx.save();
    for (let k = 0; k < proj.length; k++) {
      const p = proj[k];
      const rgb = WISH_TONE_RGB[p.l.wish.color_tone] || WISH_TONE_RGB.gold;
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.2 + p.l.phase);
      const isSelected = p.idx === activeWishIdx;
      const rGlow = p.size * (isSelected ? 3.2 : 2.3) * pulse;
      const g = tCtx.createRadialGradient(p.sx, p.sy, 1, p.sx, p.sy, rGlow);
      g.addColorStop(0, `rgba(255,248,232,${isSelected ? 0.95 : 0.78})`);
      g.addColorStop(0.32, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${isSelected ? 0.70 : 0.46})`);
      g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      tCtx.globalCompositeOperation = "screen";
      tCtx.fillStyle = g;
      tCtx.beginPath(); tCtx.arc(p.sx, p.sy, rGlow, 0, TAU); tCtx.fill();

      // Lantern body silhouette
      tCtx.globalCompositeOperation = "source-over";
      tCtx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.90)`;
      tCtx.strokeStyle = isSelected ? "rgba(255,248,220,0.95)" : "rgba(255,235,190,0.55)";
      tCtx.lineWidth = isSelected ? 2 : 1;
      const bw = p.size * 0.74;
      const bh = p.size * 1.02;
      tCtx.beginPath();
      if (tCtx.roundRect) tCtx.roundRect(p.sx - bw * 0.5, p.sy - bh * 0.5, bw, bh, bw * 0.32);
      else tCtx.rect(p.sx - bw * 0.5, p.sy - bh * 0.5, bw, bh);
      tCtx.fill(); tCtx.stroke();

      // Warm core flame
      tCtx.fillStyle = "rgba(255,252,235,0.95)";
      tCtx.beginPath(); tCtx.arc(p.sx, p.sy + bh * 0.12, p.size * 0.14 * pulse, 0, TAU); tCtx.fill();

      // Subtle floating flower meaning tag on selected or closest 2 lanterns
      if (isSelected || k >= proj.length - 2) {
        const wfm = getFlowerMeta(p.l.wish.flower_type || p.l.wish.flower_id || "peony_higanbana");
        const tag = wfm.meaning ? `${wfm.short || wfm.name} · ${String(wfm.meaning).split(",")[0].slice(0, 22)}` : (wfm.short || wfm.name);
        tCtx.font = `500 ${isSelected ? 10.5 : 9.5}px "JetBrains Mono", Consolas, monospace`;
        tCtx.textAlign = "center";
        tCtx.fillStyle = isSelected ? "rgba(255,244,214,0.94)" : "rgba(243,214,164,0.72)";
        tCtx.fillText(tag, p.sx, p.sy + bh * 0.5 + 14);
      }

      hits.push({ idx: p.idx, sx: p.sx, sy: p.sy, r: Math.max(26, p.size * 1.65) });
    }
    tCtx.restore();
    wishLanternHits = hits.reverse();
  }

  function openWishReader(idx) {
    if (!wishLanterns.length) return;
    const safeIdx = ((idx % wishLanterns.length) + wishLanterns.length) % wishLanterns.length;
    activeWishIdx = safeIdx;
    const w = wishLanterns[safeIdx].wish;
    const fm = getFlowerMeta(w.flower_type || w.flower_id || "peony_higanbana");
    const intentKey = WISH_INTENT_META[w.intent_tag] ? w.intent_tag : "doa";
    const im = WISH_INTENT_META[intentKey];
    if (wishReaderIntentBadge) {
      wishReaderIntentBadge.textContent = `${im.icon} ${im.label}`;
      wishReaderIntentBadge.setAttribute("data-intent", intentKey);
    }
    if (wishReaderFlower) wishReaderFlower.textContent = `${fm.short || fm.name} · Lentera ${(w.color_tone || "gold").toUpperCase()}`;
    const wrMeaning = document.getElementById("wishReaderMeaning");
    if (wrMeaning) wrMeaning.textContent = fm.meaning ? `Makna bunga: ${fm.meaning}` : "";
    if (wishReaderMsg) wishReaderMsg.textContent = `“${String(w.message || "")}”`;
    if (wishReaderMeta) wishReaderMeta.textContent = `— ${String(w.alias || "Anonim")}`;
    if (wishReaderHandle) {
      const handleTxt = String(w.social_handle || "").trim();
      if (handleTxt) {
        wishReaderHandle.textContent = `✦ Kontak: ${handleTxt}`;
        wishReaderHandle.classList.remove("hidden");
      } else {
        wishReaderHandle.textContent = "";
        wishReaderHandle.classList.add("hidden");
      }
    }
    renderWishReplies(w);
    if (wishesTapHint) wishesTapHint.classList.add("hidden");
    setModalOpen(wishReaderCard, true);
  }

  function handleWishCanvasTap(x, y) {
    for (let i = 0; i < wishLanternHits.length; i++) {
      const h = wishLanternHits[i];
      if (Math.hypot(x - h.sx, y - h.sy) <= h.r) {
        openWishReader(h.idx);
        if (typeof spawnStardustRipple === "function") spawnStardustRipple(h.sx, h.sy, true);
        return;
      }
    }
  }

  async function enterWishesMode() {
    if (!wishesMode && !gardenMode && !groupMode) {
      wishesSavedDraft = Object.assign({}, state);
    }
    landingMode = false;
    gardenMode = false;
    groupMode = false;
    wishesMode = true;
    activeWishIdx = -1;
    document.body.classList.remove("landing-mode", "garden-mode", "group-mode");
    document.body.classList.add("wishes-mode");
    syncGothicBackdropState();
    setModalOpen(maisonEntrance, false);
    setModalOpen(gardenHud, false);
    setModalOpen(groupHud, false);
    setModalOpen(wishReaderCard, false);
    if (wishesTapHint) wishesTapHint.classList.remove("hidden");
    setModalOpen(wishesHud, true);
    const wbWish = getWeeklySanctuaryBloom();
    state.flower = validId(wbWish.flower, FLOWER_META, DEFAULT_STATE.flower);
    state.color = validId(wbWish.color, COLOR_META, "default");
    state.world = wbWish.world || "sky";
    state.theme = validId(wbWish.theme, THEME_META, "blood_moon");
    state.word = wbWish.word || "WISHES";
    state.dnaScale = 0.68;
    updateWeeklyBloomBadges();
    rebuildGeometry();
    rebuildThemeAssets();
    resetEffects();
    simTime = Math.max(simTime, 4.6);
    initWishLanternScene([]);
    resize();
    startWishesPolling();
    try {
      const res = await fetch("/api/bouquet?type=wishes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.wishes)) {
          initWishLanternScene(data.wishes);
        }
      }
    } catch (_) {}
  }

  async function maybePublishOptInWish() {
    if (!chkSharePublicWish || !chkSharePublicWish.checked) return;
    const msg = String(state.message || "").trim().slice(0, 160);
    if (msg.length < 3 || msg === lastPostedWishSig) return;
    lastPostedWishSig = msg;
    const initials = state.sender.trim() ? state.sender.trim().slice(0, 32) : "Anonim";
    const wish = {
      type: "wish",
      message: msg,
      wish_text: msg,
      flower_type: state.flower,
      flower_id: state.flower,
      color_tone: "gold",
      color_hex: "#F6C978",
      alias: initials,
      initials,
    };
    saveLocalWish(wish);
    try {
      const r = await fetch("/api/bouquet", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
        body: JSON.stringify(wish),
      });
      if (r.ok) showToast("🏮 Lentera doamu ikut mengudara di Langit Harapan");
    } catch (_) {}
  }

  if (doorWishes) doorWishes.addEventListener("click", enterWishesMode);
  if (btnHeaderWishes) btnHeaderWishes.addEventListener("click", () => { closeHeaderPopovers(); enterWishesMode(); });
  if (btnWishesHome) btnWishesHome.addEventListener("click", enterLandingMode);
  if (btnWishReaderClose) btnWishReaderClose.addEventListener("click", () => {
    setModalOpen(wishReaderCard, false);
    if (wishesTapHint) wishesTapHint.classList.remove("hidden");
  });
  if (btnWishReaderNext) btnWishReaderNext.addEventListener("click", () => openWishReader(activeWishIdx + 1));
  if (btnWishReaderCompose) btnWishReaderCompose.addEventListener("click", () => {
    setModalOpen(wishReaderCard, false);
    if (typeof populateWishFlowerSelect === "function") populateWishFlowerSelect();
    setModalOpen(wishComposeModal, true);
  });
  if (btnOpenWishComposer) btnOpenWishComposer.addEventListener("click", () => {
    if (typeof populateWishFlowerSelect === "function") populateWishFlowerSelect();
    setModalOpen(wishComposeModal, true);
  });
  if (btnWishCancel) btnWishCancel.addEventListener("click", () => setModalOpen(wishComposeModal, false));
  if (wishComposeModal) wishComposeModal.addEventListener("click", (e) => { if (e.target === wishComposeModal) setModalOpen(wishComposeModal, false); });

  if (wishesFilterBar) {
    wishesFilterBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wfilter]");
      if (!btn) return;
      applyWishFilter(btn.dataset.wfilter || "all");
    });
  }

  if (wishIntentGrid) {
    wishIntentGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wintent]");
      if (!btn) return;
      selectedWishIntent = WISH_INTENT_META[btn.dataset.wintent] ? btn.dataset.wintent : "doa";
      wishIntentGrid.querySelectorAll("[data-wintent]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  }

  async function submitWishReply() {
    if (activeWishIdx < 0 || !wishLanterns[activeWishIdx] || !inputWishReplyText) return;
    const text = inputWishReplyText.value.trim().slice(0, 140);
    if (text.length < 2) {
      showToast("Tulis balasan minimal 2 karakter");
      return;
    }
    const name = (inputWishReplyName && inputWishReplyName.value.trim().slice(0, 32)) || "Anonim";
    const w = wishLanterns[activeWishIdx].wish;
    const localReply = { id: `lr${Date.now()}`, name, handle: "", text, at: new Date().toISOString() };
    if (btnWishReplySubmit) { btnWishReplySubmit.disabled = true; btnWishReplySubmit.textContent = "..."; }
    let finalReplies = (Array.isArray(w.replies) ? w.replies : []).concat([localReply]).slice(-15);
    if (w.id && !String(w.id).startsWith("seed-")) {
      try {
        const res = await fetch("/api/bouquet", {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
          body: JSON.stringify({ type: "wish", action: "reply", id: w.id, name, text }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.replies)) finalReplies = data.replies;
        }
      } catch (_) {}
    }
    w.replies = finalReplies;
    saveLocalWish(w);
    renderWishReplies(w);
    inputWishReplyText.value = "";
    if (btnWishReplySubmit) { btnWishReplySubmit.disabled = false; btnWishReplySubmit.textContent = "Kirim"; }
    showToast("💬 Balasan hangat terkirim");
  }
  if (btnWishReplySubmit) btnWishReplySubmit.addEventListener("click", submitWishReply);
  if (inputWishReplyText) inputWishReplyText.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); submitWishReply(); }
  });

  if (wishToneGrid) {
    wishToneGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wtone]");
      if (!btn) return;
      selectedWishTone = btn.dataset.wtone || "gold";
      wishToneGrid.querySelectorAll("[data-wtone]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  }

  if (btnWishSubmit) btnWishSubmit.addEventListener("click", async () => {
    const msg = String(inputWishMsg ? inputWishMsg.value : "").trim().slice(0, 160);
    if (msg.length < 3) {
      showToast("Tulis pesan harapan minimal 3 karakter");
      return;
    }
    const alias = String(inputWishAlias ? inputWishAlias.value : "").trim().slice(0, 32) || "Anonim";
    const socialHandle = String(inputWishHandle ? inputWishHandle.value : "").trim().replace(/[<>]/g, "").slice(0, 48);
    const intentTag = WISH_INTENT_META[selectedWishIntent] ? selectedWishIntent : "doa";
    const wishFlEl = document.getElementById("wishFlowerSelect");
    const chosenWishFlower = (wishFlEl && wishFlEl.value) ? wishFlEl.value : state.flower;
    btnWishSubmit.disabled = true;
    btnWishSubmit.textContent = "Menerbangkan...";
    const hexMap = { gold: "#F6C978", crimson: "#FF4D6D", rose: "#FF9EB5", azure: "#74C0FC", emerald: "#69DB7C" };
    let saved = {
      message: msg, wish_text: msg,
      flower_type: chosenWishFlower, flower_id: chosenWishFlower,
      color_tone: selectedWishTone, color_hex: hexMap[selectedWishTone] || "#F6C978",
      alias, initials: alias,
      intent_tag: intentTag, social_handle: socialHandle, replies: [],
      created_at: new Date().toISOString(),
    };
    try {
      const res = await fetch("/api/bouquet", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, getAuthHeaders()),
        body: JSON.stringify({
          type: "wish",
          message: msg,
          wish_text: msg,
          flower_type: chosenWishFlower,
          flower_id: chosenWishFlower,
          color_tone: selectedWishTone,
          color_hex: hexMap[selectedWishTone] || "#F6C978",
          alias,
          initials: alias,
          intent_tag: intentTag,
          social_handle: socialHandle,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok && data.wish) saved = data.wish;
      }
    } catch (_) {}
    saveLocalWish(saved);
    allWishesRaw.unshift(saved);
    if (activeWishFilter !== "all" && activeWishFilter !== intentTag) {
      applyWishFilter(intentTag);
    } else {
      wishLanterns.unshift({
        wish: saved,
        ang: 0,
        rad: 2.0,
        baseY: 0.4,
        speed: 0.08,
        drift: 0.08,
        phase: 0,
        heroBoost: 1.0,
      });
      if (wishesCountPill) wishesCountPill.textContent = `${wishLanterns.length} Lentera`;
    }
    if (inputWishMsg) inputWishMsg.value = "";
    if (inputWishHandle) inputWishHandle.value = "";
    btnWishSubmit.disabled = false;
    btnWishSubmit.textContent = "🏮 Terbangkan";
    setModalOpen(wishComposeModal, false);
    openWishReader(0);
    if (typeof spawnLanternBurst === "function") spawnLanternBurst(curCx, curCy, 7);
    showToast("✦ Lentera harapanmu telah mengudara!");
  });

  // =========================================================================
  // WAVE 3: Editorial AI Atelier Integration (POST /api/ai + Local Fallback)
  // =========================================================================
  let aiSelectedTone = "puitis";
  let gardenWhisperTimer = null;

  async function requestAtelierAI(payload, localFallbackFn) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) return data;
      }
    } catch (_) {} finally {
      if (timer) clearTimeout(timer);
    }
    return typeof localFallbackFn === "function" ? localFallbackFn() : null;
  }

  // 1. Tab 3 — "✨ Rangkai Kata" (AI Letter Writer)
  const btnAiLetterToggle = document.getElementById("btnAiLetterToggle");
  const aiLetterBox = document.getElementById("aiLetterBox");
  const aiToneRow = document.getElementById("aiToneRow");
  const inputAiIdea = document.getElementById("inputAiIdea");
  const btnAiLetterGen = document.getElementById("btnAiLetterGen");

  if (btnAiLetterToggle && aiLetterBox) {
    btnAiLetterToggle.addEventListener("click", () => {
      const open = aiLetterBox.classList.contains("hidden");
      aiLetterBox.classList.toggle("hidden", !open);
      btnAiLetterToggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && inputAiIdea) setTimeout(() => { try { inputAiIdea.focus(); } catch (_) {} }, 60);
    });
  }
  if (aiToneRow) {
    aiToneRow.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-ai-tone]");
      if (!pill) return;
      aiSelectedTone = pill.dataset.aiTone || "puitis";
      aiToneRow.querySelectorAll("[data-ai-tone]").forEach((p) => p.classList.toggle("active", p === pill));
    });
  }

  function localLetterFallback(tone, idea) {
    const low = String(idea || "").toLowerCase();
    if (tone === "maaf" || /\b(maaf|sorry|salah)\b/i.test(low)) {
      return { message: "Maaf bila kata dan sikapku sempat terasa terlalu tajam. Bila kamu sudah siap, aku ingin memperbaikinya dengan tenang.", word: "PEACE" };
    }
    if (/\b(ibu|mama|bunda|ayah|keluarga)\b/i.test(low)) {
      return { message: "Di balik setiap langkahku yang tenang, selalu ada doamu yang diam-diam menjagaku. Terima kasih sudah menjadi rumah paling hangat.", word: "GRATEFUL" };
    }
    if (tone === "singkat") {
      return { message: "Tidak semua rasa butuh banyak suara. Bunga ini menjaga hal-hal hangat yang kusimpan untukmu.", word: "ALWAYS" };
    }
    if (tone === "hangat") {
      return { message: "Semoga harimu terasa sedikit lebih ringan dari kemarin. Terima kasih sudah tetap hadir dengan caramu yang tulus.", word: "WARMTH" };
    }
    return { message: "Di tengah hari yang bergerak cepat, mengingatmu selalu terasa seperti teduh di bawah senja. Kusimpan rasa syukur dalam kelopak ini.", word: "FOREVER" };
  }

  async function runAiLetterWriter() {
    if (!btnAiLetterGen) return;
    const idea = String(inputAiIdea ? inputAiIdea.value : "").trim();
    const orig = btnAiLetterGen.textContent;
    btnAiLetterGen.disabled = true;
    btnAiLetterGen.textContent = "Merangkai...";
    const res = await requestAtelierAI({
      mode: "letter",
      idea,
      tone: aiSelectedTone,
      recipient: state.recipient,
      sender: state.sender,
      flower: getFlowerMeta(state.flower).name,
      floriographyMeaning: state.floriographyMeaning,
      lang: state.lang,
    }, () => localLetterFallback(aiSelectedTone, idea));
    btnAiLetterGen.disabled = false;
    btnAiLetterGen.textContent = orig;
    if (!res || !res.message) return;
    state.message = String(res.message).slice(0, 220);
    if (inputMessage) inputMessage.value = state.message;
    if (res.word && /^[A-Z]{3,14}$/i.test(String(res.word))) {
      state.word = String(res.word).toUpperCase().slice(0, 14);
      if (inputWord) { inputWord.value = state.word; inputWord.dataset.dirty = "1"; }
    }
    updateLiveCardPreview();
    updateDedicationCard();
    updateShareOutputs();
    showToast("✦ Surat & kata kelopak dirangkai");
  }
  if (btnAiLetterGen) btnAiLetterGen.addEventListener("click", runAiLetterWriter);

  // =========================================================================
  // 9. Self-Love & Future Me Capsule Mode
  // =========================================================================
  const SELF_LOVE_WORDS = ["WORTHY", "BLOOM", "HEALING", "ENOUGH"];

  function syncSelfLoveUI() {
    if (btnSelfLoveToggle) {
      btnSelfLoveToggle.classList.toggle("active", Boolean(state.selfLoveMode));
      btnSelfLoveToggle.setAttribute("aria-pressed", state.selfLoveMode ? "true" : "false");
    }
    if (selfLovePanel) {
      selfLovePanel.classList.toggle("hidden", !state.selfLoveMode);
    }
  }

  function activateSelfLoveMode(enterStudioFirst = false) {
    if (enterStudioFirst && typeof enterStudioMode === "function") {
      enterStudioMode();
    }
    state.selfLoveMode = true;
    syncSelfLoveUI();

    const meta = currentAuthUser && currentAuthUser.user_metadata ? currentAuthUser.user_metadata : {};
    const googleFirst = clampText(meta.full_name || meta.name || "", 32).split(/\s+/)[0] || "";
    const recName = googleFirst || "Diriku Sendiri";
    const sndName = googleFirst ? `${googleFirst} (Masa Kini)` : "Masa Depanku";
    state.recipient = recName;
    state.sender = sndName;
    if (inputRecipient) inputRecipient.value = recName;
    if (inputSender) inputSender.value = sndName;

    if (!SELF_LOVE_WORDS.includes((state.word || "").toUpperCase())) {
      state.word = "WORTHY";
      if (inputWord) { inputWord.value = "WORTHY"; inputWord.dataset.dirty = "1"; }
    }
    if (currentAuthUser && currentAuthUser.email && !state.capsuleEmail) {
      state.capsuleEmail = currentAuthUser.email.trim();
      if (inputCapsuleEmail) inputCapsuleEmail.value = state.capsuleEmail;
    }

    switchTab("card");
    const firstAcc = document.querySelector('.tab-panel[data-panel="card"] .studio-acc');
    if (firstAcc) firstAcc.open = true;
    rebuildGeometry();
    updateLiveCardPreview();
    updateDedicationCard();
    updateShareOutputs();
    showToast("🪞 Mode Untuk Diri Sendiri aktif — tulis pesan untuk masa depanmu!");
  }

  function setQuickCapsuleOffset(days) {
    const ms = Date.now() + days * 86400000;
    state.unlockAt = ms;
    if (inputUnlockAt) {
      const localIso = new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      inputUnlockAt.value = localIso;
      const capAcc = inputUnlockAt.closest("details.studio-acc");
      if (capAcc) capAcc.open = true;
    }
    updateShareOutputs();
    showToast(`⏳ Time-Capsule dijadwalkan dibuka ${days} hari lagi!`);
  }

  const btnEntranceHeroStudio = document.getElementById("btnEntranceHeroStudio");
  if (btnEntranceHeroStudio) {
    btnEntranceHeroStudio.addEventListener("click", () => enterStudioMode());
  }
  if (btnEntranceSelfLove) {
    btnEntranceSelfLove.addEventListener("click", () => activateSelfLoveMode(true));
  }
  if (btnShareSelfLoveMode) {
    btnShareSelfLoveMode.addEventListener("click", () => activateSelfLoveMode(false));
  }
  if (btnSelfLoveToggle) {
    btnSelfLoveToggle.addEventListener("click", () => {
      if (state.selfLoveMode) {
        state.selfLoveMode = false;
        syncSelfLoveUI();
        showToast("Mode Untuk Diri Sendiri dimatikan");
      } else {
        activateSelfLoveMode(false);
      }
    });
  }
  if (selfLovePanel) {
    selfLovePanel.querySelectorAll("[data-self-word]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const w = String(chip.dataset.selfWord || "WORTHY").toUpperCase();
        state.word = w;
        if (inputWord) { inputWord.value = w; inputWord.dataset.dirty = "1"; }
        selfLovePanel.querySelectorAll("[data-self-word]").forEach((c) => c.classList.toggle("active", c === chip));
        rebuildGeometry();
        updateShareOutputs();
      });
    });
    selfLovePanel.querySelectorAll("[data-self-capsule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.selfCapsule;
        if (mode === "7d") setQuickCapsuleOffset(7);
        else if (mode === "30d") setQuickCapsuleOffset(30);
        else if (inputUnlockAt) {
          const capAcc = inputUnlockAt.closest("details.studio-acc");
          if (capAcc) capAcc.open = true;
          setTimeout(() => { try { inputUnlockAt.scrollIntoView({ behavior: "smooth", block: "center" }); inputUnlockAt.focus(); } catch (_) {} }, 80);
        }
      });
    });
  }
  if (btnAiSelfLove) {
    btnAiSelfLove.addEventListener("click", async () => {
      const orig = btnAiSelfLove.textContent;
      btnAiSelfLove.classList.add("is-loading");
      btnAiSelfLove.disabled = true;
      btnAiSelfLove.textContent = "Menulis Surat...";
      try {
        const res = await requestAtelierAI({
          mode: "letter",
          tone: "selflove",
          idea: "Surat penguat diri (self-love) hangat untuk diriku sendiri di masa depan",
          recipient: state.recipient || "Diriku Sendiri",
          sender: state.sender || "Masa Depanku",
          flower: getFlowerMeta(state.flower).name,
          floriographyMeaning: state.floriographyMeaning,
          lang: state.lang,
        }, () => ({
          message: "Terima kasih sudah bertahan sejauh ini, bahkan di hari-hari yang terasa sepi. Kamu layak mendapat istirahat yang tenang, pelukan yang jujur, dan musim mekar terbaikmu sendiri.",
          word: "WORTHY",
        }));
        if (res && res.message) {
          state.message = String(res.message).slice(0, 220);
          if (inputMessage) inputMessage.value = state.message;
          if (res.word && /^[A-Z]{3,14}$/i.test(String(res.word))) {
            state.word = String(res.word).toUpperCase().slice(0, 14);
            if (inputWord) { inputWord.value = state.word; inputWord.dataset.dirty = "1"; }
            rebuildGeometry();
          }
          updateLiveCardPreview();
          updateDedicationCard();
          updateShareOutputs();
          showToast("✦ Surat penguat diri selesai dirangkai!");
        }
      } finally {
        btnAiSelfLove.classList.remove("is-loading");
        btnAiSelfLove.disabled = false;
        btnAiSelfLove.textContent = orig;
      }
    });
  }
  if (inputAiIdea) {
    inputAiIdea.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runAiLetterWriter(); }
    });
  }

  // 2. Tab 1 & Matchmaker — "Ceritakan Momenmu" (AI Floral Sommelier)
  const btnOpenSommelier = document.getElementById("btnOpenSommelier");
  const inputSommelierStory = document.getElementById("inputSommelierStory");
  const btnSommelierAsk = document.getElementById("btnSommelierAsk");
  const mmResultMeta = document.getElementById("mmResultMeta");
  const mmResultDraft = document.getElementById("mmResultDraft");

  if (btnOpenSommelier) {
    btnOpenSommelier.addEventListener("click", () => {
      mmWho = ""; mmMood = ""; mmRec = null;
      showMmStep(1);
      setModalOpen(matchmakerModal, true);
      if (inputSommelierStory) setTimeout(() => { try { inputSommelierStory.focus(); } catch (_) {} }, 80);
    });
  }

  function localSommelierFallback(story) {
    const s = String(story || "").toLowerCase();
    if (/\b(ibu|mama|bunda|ayah|keluarga)\b/i.test(s)) {
      return {
        flower: "silk_peonies", secondaryFlower: "babys_breath", world: "land", theme: "rose_gold_dawn", color: "blush_pink", word: "GRATEFUL",
        reason: "Peony sutra dan baby’s breath melambangkan rasa hormat serta kehangatan rumah yang tak tergantikan.",
        draftMessage: "Terima kasih atas doa dan kesabaran yang diam-diam menjagaku setiap hari.",
      };
    }
    if (/\b(maaf|sorry|salah|baikan)\b/i.test(s)) {
      return {
        flower: "sacred_lotus", secondaryFlower: "lavender_sprigs", world: "underwater", theme: "rainy_window", color: "ivory_white", word: "PEACE",
        reason: "Teratai suci dan lavender membawa ketulusan, hening, dan niat baik untuk memulai kembali.",
        draftMessage: "Aku minta maaf atas kata dan sikapku yang melukai. Bila kamu siap, aku ingin mendengarkanmu.",
      };
    }
    if (/\b(wisuda|lulus|sukses|promosi)\b/i.test(s)) {
      return {
        flower: "stargazer_lily", secondaryFlower: "golden_sunflower", world: "sky", theme: "golden_hour", color: "royal_gold", word: "RADIANCE",
        reason: "Stargazer Lily dan bunga matahari keemasan merayakan perjalanan panjangmu yang kini mekar penuh.",
        draftMessage: "Selamat atas langkah besarmu hari ini. Semoga cahaya baik selalu menyertai babak barumu.",
      };
    }
    return {
      flower: "velvet_rose", secondaryFlower: "peony_higanbana", world: "sky", theme: "blood_moon", color: "default", word: "FOREVER",
      reason: "Mawar beludru berpadu peony crimson melukiskan rasa hangat yang dijaga dengan penuh kesungguhan.",
      draftMessage: "Tidak semua perasaan mudah diringkas dengan kata, maka kusiapkan buket cahaya ini untukmu.",
    };
  }

  async function runAiSommelier() {
    if (!btnSommelierAsk) return;
    const story = String(inputSommelierStory ? inputSommelierStory.value : "").trim();
    if (story.length < 4) {
      showToast("Ceritakan sedikit tentang dia atau momennya ya");
      return;
    }
    const orig = btnSommelierAsk.textContent;
    btnSommelierAsk.disabled = true;
    btnSommelierAsk.textContent = "Meracik...";
    const res = await requestAtelierAI({
      mode: "sommelier",
      story,
      lang: state.lang,
    }, () => localSommelierFallback(story));
    btnSommelierAsk.disabled = false;
    btnSommelierAsk.textContent = orig;
    if (!res || !res.flower) return;
    mmRec = res;
    const fm = getFlowerMeta(res.flower);
    const secName = res.secondaryFlower && res.secondaryFlower !== "none"
      ? ` × ${getFlowerMeta(res.secondaryFlower).short || getFlowerMeta(res.secondaryFlower).name}`
      : "";
    if (mmResultFlower) mmResultFlower.textContent = `${fm.name}${secName}`;
    if (mmResultWhy) mmResultWhy.textContent = res.reason || "";
    if (mmResultMeta) {
      const tm = getThemeMeta(res.theme);
      mmResultMeta.textContent = `Atmosfer: ${tm.name} · Dunia: ${res.world} · Kata: ${res.word}`;
      mmResultMeta.classList.remove("hidden");
    }
    if (mmResultDraft && res.draftMessage) {
      mmResultDraft.textContent = `“${res.draftMessage}”`;
      mmResultDraft.classList.remove("hidden");
    }
    showMmStep(3);
  }
  if (btnSommelierAsk) btnSommelierAsk.addEventListener("click", runAiSommelier);
  if (inputSommelierStory) {
    inputSommelierStory.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runAiSommelier(); }
    });
  }

  // 3. Taman Berdua — Contextual Warm Whisper on Watering
  const gardenWhisperBanner = document.getElementById("gardenWhisperBanner");
  const gardenWhisperText = document.getElementById("gardenWhisperText");
  const btnGardenWhisperClose = document.getElementById("btnGardenWhisperClose");

  function showGardenWhisper(text) {
    const bannerEl = document.getElementById("gardenWhisperBanner");
    const textEl = document.getElementById("gardenWhisperText");
    if (!bannerEl || !textEl || !text) return;
    textEl.textContent = `“${String(text).trim()}”`;
    bannerEl.classList.remove("hidden");
    if (gardenWhisperTimer) clearTimeout(gardenWhisperTimer);
    gardenWhisperTimer = setTimeout(() => {
      const b = document.getElementById("gardenWhisperBanner");
      if (b) b.classList.add("hidden");
    }, 12000);
  }
  if (btnGardenWhisperClose && gardenWhisperBanner) {
    btnGardenWhisperClose.addEventListener("click", () => {
      gardenWhisperBanner.classList.add("hidden");
      if (gardenWhisperTimer) { clearTimeout(gardenWhisperTimer); gardenWhisperTimer = null; }
    });
  }

  async function triggerGardenAiWhisper(ctx) {
    const gfm = activeGarden ? getFlowerMeta(activeGarden.flower_type) : getFlowerMeta(state.flower);
    const gm = activeGarden ? ensureGardenMeta(activeGarden) : {};
    const philStr = gm.lovePhilosophy ? `${gm.lovePhilosophy.poetic_title || ""} ${gm.lovePhilosophy.deep_meaning || ""}`.trim() : "";
    const res = await requestAtelierAI({
      mode: "whisper",
      partnerA: ctx.partnerA,
      partnerB: ctx.partnerB,
      actorName: ctx.actorName,
      flowerName: gfm.name,
      gardenPhilosophy: philStr,
      streak: ctx.streak,
      stageName: ctx.stageName,
      bothWatered: ctx.bothWatered,
      isPulse: Boolean(ctx.isPulse),
      note: ctx.note,
      lang: state.lang,
    }, () => ({
      whisper: ctx.isPulse
        ? `Denyut rindu di hari ke-${ctx.streak} menyentuh kelopak ${gfm.short || gfm.name} milik ${ctx.partnerA} dan ${ctx.partnerB}.`
        : ctx.bothWatered
          ? `Hari ke-${ctx.streak} terasa utuh — cahaya dari ${ctx.partnerA} dan ${ctx.partnerB} sudah menyatu merawat ${gfm.short || gfm.name}.`
          : `Satu percik cahaya di hari ke-${ctx.streak} tersimpan hangat pada ${gfm.short || gfm.name}.`,
    }));
    if (gardenMode && res && res.whisper) showGardenWhisper(res.whisper);
  }

  // 4. Takdir Bunga Hari Ini — Fresh Daily AI Reflection
  async function enhanceOracleReflectionWithAI(oracle) {
    if (!oracle) return;
    const res = await requestAtelierAI({
      mode: "oracle",
      date: oracle.date,
      flowerName: oracle.flowerName,
      latin: oracle.latin,
      philosophy: oracle.philosophy,
      luckyColorName: oracle.luckyColorName,
      energyWord: oracle.energyWord,
      lang: state.lang,
    }, null);
    if (res && res.reflection && activeOracle && activeOracle.date === oracle.date) {
      activeOracle.reflection = String(res.reflection).slice(0, 200);
      try { localStorage.setItem(ORACLE_STORAGE_KEY, JSON.stringify(activeOracle)); } catch (_) {}
      saveOracleToHistory(activeOracle);
      if (oracleReflection) oracleReflection.textContent = `“${activeOracle.reflection}”`;
    }
  }

  // =========================================================================
  // WAVE 4: Connected AI Floriography & Botanical Intelligence
  // =========================================================================
  const btnAiFlorioInterpret = document.getElementById("btnAiFlorioInterpret");
  const florioAiBox = document.getElementById("florioAiBox");
  const florioPoeticTitle = document.getElementById("florioPoeticTitle");
  const florioDeepMeaning = document.getElementById("florioDeepMeaning");
  const florioBotanicalNote = document.getElementById("florioBotanicalNote");
  const btnFlorioToLetter = document.getElementById("btnFlorioToLetter");
  const inputAskBotanist = document.getElementById("inputAskBotanist");
  const btnAskBotanist = document.getElementById("btnAskBotanist");
  const florioBotanistAnswer = document.getElementById("florioBotanistAnswer");
  const btnWhyFlowerChosen = document.getElementById("btnWhyFlowerChosen");
  const whyFlowerBox = document.getElementById("whyFlowerBox");
  const whyFlowerText = document.getElementById("whyFlowerText");
  const whyFlowerNote = document.getElementById("whyFlowerNote");
  const gardenSeedPhilTitle = document.getElementById("gardenSeedPhilTitle");
  const gardenSeedPhilText = document.getElementById("gardenSeedPhilText");
  const btnGardenAiInterpret = document.getElementById("btnGardenAiInterpret");
  const contribFlowerMeaning = document.getElementById("contribFlowerMeaning");
  const wishFlowerSelect = document.getElementById("wishFlowerSelect");
  const wishFlowerMeaning = document.getElementById("wishFlowerMeaning");

  function syncFloriographyI18n(lang) {
    const btnInterpretEl = document.getElementById("btnAiFlorioInterpret");
    const btnToLetterEl = document.getElementById("btnFlorioToLetter");
    const inputAskEl = document.getElementById("inputAskBotanist");
    const btnAskEl = document.getElementById("btnAskBotanist");
    const btnWhyEl = document.getElementById("btnWhyFlowerChosen");
    const lbl = {
      id: { kicker: "Tafsir Filosofi Rangkaian · AI", interpret: "✨ Tafsirkan Racikan Saya (AI)", toLetter: "💌 Jadikan Pembuka Surat", askPh: "Tanya arti warna, kecocokan momen, atau filosofi bunga...", askBtn: "Tanya", why: "🔍 Mengapa Bunga Ini Dipilih?" },
      en: { kicker: "Arrangement Philosophy · AI", interpret: "✨ Interpret My Arrangement (AI)", toLetter: "💌 Use as Letter Opening", askPh: "Ask about color meaning, occasion, or flower lore...", askBtn: "Ask", why: "🔍 Why This Flower?" },
      fr: { kicker: "Philosophie du Bouquet · IA", interpret: "✨ Interpréter mon Bouquet (IA)", toLetter: "💌 Ouvrir la Lettre avec", askPh: "Demandez le sens des couleurs ou des fleurs...", askBtn: "Demander", why: "🔍 Pourquoi cette Fleur ?" },
      jp: { kicker: "花束の哲学を読み解く · AI", interpret: "✨ 私の花束を読み解く (AI)", toLetter: "💌 手紙の書き出しに使う", askPh: "色や花言葉について質問...", askBtn: "質問", why: "🔍 この花を選んだ理由" },
      ar: { kicker: "فلسفة تنسيق الباقة · AI", interpret: "✨ تفسير معاني باقتي (AI)", toLetter: "💌 استخدمها كبداية للرسالة", askPh: "اسأل عن معنى اللون أو فلسفة الزهرة...", askBtn: "اسأل", why: "🔍 لماذا اختيرت هذه الزهرة؟" },
    }[lang] || { kicker: "Tafsir Filosofi Rangkaian · AI", interpret: "✨ Tafsirkan Racikan Saya (AI)", toLetter: "💌 Jadikan Pembuka Surat", askPh: "Tanya arti warna, kecocokan momen, atau filosofi bunga...", askBtn: "Tanya", why: "🔍 Mengapa Bunga Ini Dipilih?" };
    const kickerEl = document.getElementById("florioAiKicker");
    if (kickerEl) kickerEl.textContent = lbl.kicker;
    if (btnInterpretEl && !btnInterpretEl.disabled) btnInterpretEl.textContent = lbl.interpret;
    if (btnToLetterEl) btnToLetterEl.textContent = lbl.toLetter;
    if (inputAskEl) inputAskEl.setAttribute("placeholder", lbl.askPh);
    if (btnAskEl && !btnAskEl.disabled) btnAskEl.textContent = lbl.askBtn;
    if (btnWhyEl) btnWhyEl.textContent = lbl.why;
  }

  function buildCurrentRecipeFlorioPayload(question = "") {
    const fm = getFlowerMeta(state.flower);
    const secFm = state.secondaryFlower && state.secondaryFlower !== "none" ? getFlowerMeta(state.secondaryFlower) : null;
    const cm = getColorMeta(state.color);
    const tm = getThemeMeta(state.theme);
    return {
      mode: "floriography",
      flower: state.flower,
      flowerName: fm.name,
      secondaryFlower: state.secondaryFlower || "none",
      secondaryFlowerName: secFm ? secFm.name : "none",
      filler: state.filler || "none",
      color: state.color,
      colorName: cm.name,
      dualTone: Boolean(state.dualTone),
      coreColor: state.coreColor,
      tipColor: state.tipColor,
      word: state.word || "CRIMSON",
      themeName: tm.name,
      question,
      lang: state.lang,
    };
  }

  function renderFlorioAiBox() {
    const boxEl = document.getElementById("florioAiBox");
    const ptEl = document.getElementById("florioPoeticTitle");
    const dmEl = document.getElementById("florioDeepMeaning");
    const bnEl = document.getElementById("florioBotanicalNote");
    if (!boxEl) return;
    const m = state.floriographyMeaning;
    if (!m || (!m.poetic_title && !m.deep_meaning)) {
      boxEl.classList.add("hidden");
      return;
    }
    if (ptEl) ptEl.textContent = m.poetic_title || "";
    if (dmEl) dmEl.textContent = m.deep_meaning || "";
    if (bnEl) bnEl.textContent = m.botanical_note || "";
    lastFlorioOpening = m.letter_opening || "";
    boxEl.classList.remove("hidden");
  }

  async function runAiFloriographyInterpret() {
    if (!btnAiFlorioInterpret) return;
    const orig = btnAiFlorioInterpret.textContent;
    btnAiFlorioInterpret.disabled = true;
    btnAiFlorioInterpret.textContent = "Menafsirkan...";
    const fm = getFlowerMeta(state.flower);
    const res = await requestAtelierAI(buildCurrentRecipeFlorioPayload(""), () => ({
      poetic_title: `${fm.short || fm.name} dalam Cahaya Tenang`,
      deep_meaning: fm.philosophy || fm.meaning || "",
      letter_opening: `Seperti ${fm.short || fm.name}, ada rasa hangat yang diam-diam kujaga untukmu.`,
      botanical_note: `${fm.name} — ${fm.meaning || ""}`,
    }));
    btnAiFlorioInterpret.disabled = false;
    btnAiFlorioInterpret.textContent = orig;
    if (!res) return;
    state.floriographyMeaning = {
      poetic_title: res.poetic_title || fm.name,
      deep_meaning: res.deep_meaning || fm.philosophy || "",
      letter_opening: res.letter_opening || "",
      botanical_note: res.botanical_note || fm.meaning || "",
    };
    renderFlorioAiBox();
    updateCertificateCard();
    updateDedicationCard();
    updateShareOutputs();
    showToast("✦ Tafsir filosofi racikan selesai");
  }
  if (btnAiFlorioInterpret) btnAiFlorioInterpret.addEventListener("click", runAiFloriographyInterpret);

  async function runAskBotanist() {
    if (!btnAskBotanist || !inputAskBotanist || !florioBotanistAnswer) return;
    const q = inputAskBotanist.value.trim();
    if (q.length < 3) {
      showToast("Tulis pertanyaan singkat tentang bunga atau warna");
      return;
    }
    const orig = btnAskBotanist.textContent;
    btnAskBotanist.disabled = true;
    btnAskBotanist.textContent = "...";
    const fm = getFlowerMeta(state.flower);
    const res = await requestAtelierAI(buildCurrentRecipeFlorioPayload(q), () => ({
      answer: `${fm.name} melambangkan ${fm.meaning || "ketulusan"} — cocok untuk pesan hangat yang ingin disimpan lama.`,
    }));
    btnAskBotanist.disabled = false;
    btnAskBotanist.textContent = orig;
    if (res && (res.answer || res.deep_meaning)) {
      florioBotanistAnswer.textContent = res.answer || res.deep_meaning;
      florioBotanistAnswer.classList.remove("hidden");
    }
  }
  if (btnAskBotanist) btnAskBotanist.addEventListener("click", runAskBotanist);
  if (inputAskBotanist) inputAskBotanist.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); runAskBotanist(); }
  });

  if (btnFlorioToLetter) btnFlorioToLetter.addEventListener("click", () => {
    const opening = lastFlorioOpening || (state.floriographyMeaning && state.floriographyMeaning.letter_opening) || "";
    if (!opening) return;
    state.message = opening.slice(0, 220);
    if (inputMessage) inputMessage.value = state.message;
    if (inputWord && (!inputWord.value.trim() || inputWord.value.trim().toUpperCase() === "CRIMSON")) {
      const fm = getFlowerMeta(state.flower);
      const autoWord = String((fm.short || "BLOOM").split(/\s+/)[0] || "BLOOM").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 12) || "BLOOM";
      state.word = autoWord;
      inputWord.value = autoWord;
    }
    updateLiveCardPreview();
    updateDedicationCard();
    updateShareOutputs();
    updateFlorioRecipeSummary();
    if (inputMessage && typeof inputMessage.focus === "function") {
      try { inputMessage.focus({ preventScroll: false }); } catch (_) {}
    }
    showToast("💌 Pembuka surat diisi ke Kartu Pesan");
  });

  if (btnWhyFlowerChosen) btnWhyFlowerChosen.addEventListener("click", async () => {
    if (!whyFlowerBox) return;
    const isHidden = whyFlowerBox.classList.contains("hidden");
    if (!isHidden) { whyFlowerBox.classList.add("hidden"); return; }
    whyFlowerBox.classList.remove("hidden");
    const fm = getFlowerMeta(state.flower);
    if (state.floriographyMeaning && state.floriographyMeaning.deep_meaning) {
      if (whyFlowerText) whyFlowerText.textContent = state.floriographyMeaning.deep_meaning;
      if (whyFlowerNote) whyFlowerNote.textContent = state.floriographyMeaning.botanical_note || fm.meaning || "";
      return;
    }
    if (whyFlowerText) whyFlowerText.textContent = "Merangkai alasan puitis di balik pilihan bunga ini...";
    const res = await requestAtelierAI(buildCurrentRecipeFlorioPayload(""), () => ({
      poetic_title: fm.name,
      deep_meaning: fm.philosophy || fm.meaning || "",
      botanical_note: `${fm.name} — ${fm.meaning || ""}`,
    }));
    if (res) {
      state.floriographyMeaning = res;
      if (whyFlowerText) whyFlowerText.textContent = res.deep_meaning || fm.philosophy || "";
      if (whyFlowerNote) whyFlowerNote.textContent = res.botanical_note || fm.meaning || "";
      updateCertificateCard();
    }
  });

  async function updateGardenSeedPhilosophy(useAi) {
    const titleEl = document.getElementById("gardenSeedPhilTitle");
    const textEl = document.getElementById("gardenSeedPhilText");
    const btnEl = document.getElementById("btnGardenAiInterpret");
    const fid = gardenFlowerSelect ? gardenFlowerSelect.value : "peony_higanbana";
    const fm = getFlowerMeta(fid);
    const word = String(inputGardenWord ? inputGardenWord.value : "FOREVER").trim().toUpperCase() || "FOREVER";
    const tintObj = GARDEN_TINTS.find((x) => x.id === selectedGardenTint) || GARDEN_TINTS[0];
    if (!useAi) {
      pendingGardenPhilosophy = {
        poetic_title: `${fm.short || fm.name} · ${word}`,
        deep_meaning: `${fm.philosophy || fm.meaning || ""} (${tintObj ? tintObj.name : "Velvet"})`.trim(),
      };
      if (titleEl) titleEl.textContent = pendingGardenPhilosophy.poetic_title;
      if (textEl) textEl.textContent = pendingGardenPhilosophy.deep_meaning;
      return;
    }
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Menafsirkan..."; }
    const res = await requestAtelierAI({
      mode: "floriography",
      flower: fid,
      flowerName: fm.name,
      color: selectedGardenTint,
      colorName: tintObj ? tintObj.name : "Velvet",
      word,
      themeName: "Couple Sanctuary",
      lang: state.lang,
    }, () => pendingGardenPhilosophy || { poetic_title: fm.name, deep_meaning: fm.philosophy || fm.meaning || "" });
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "✨ Tafsirkan Benih"; }
    if (res) {
      pendingGardenPhilosophy = { poetic_title: res.poetic_title, deep_meaning: res.deep_meaning };
      if (titleEl) titleEl.textContent = res.poetic_title;
      if (textEl) textEl.textContent = res.deep_meaning;
    }
  }
  if (btnGardenAiInterpret) btnGardenAiInterpret.addEventListener("click", () => updateGardenSeedPhilosophy(true));

  function updateContribFlowerMeaning() {
    if (!contribFlowerMeaning || !contribFlowerSelect) return;
    const fm = getFlowerMeta(contribFlowerSelect.value || "velvet_rose");
    contribFlowerMeaning.textContent = `${fm.name} — ${fm.meaning || ""}`;
  }
  if (contribFlowerSelect) contribFlowerSelect.addEventListener("change", updateContribFlowerMeaning);

  function populateWishFlowerSelect() {
    if (!wishFlowerSelect) return;
    if (wishFlowerSelect.options.length === 0) {
      window.BotanicalLibrary.FLOWER_META.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = f.short || f.name;
        wishFlowerSelect.appendChild(opt);
      });
    }
    if (!wishFlowerSelect.value) wishFlowerSelect.value = state.flower;
    const fm = getFlowerMeta(wishFlowerSelect.value);
    if (wishFlowerMeaning) wishFlowerMeaning.textContent = fm.meaning ? `Makna: ${fm.meaning}` : "";
  }
  if (wishFlowerSelect) wishFlowerSelect.addEventListener("change", () => {
    const fm = getFlowerMeta(wishFlowerSelect.value);
    if (wishFlowerMeaning) wishFlowerMeaning.textContent = fm.meaning ? `Makna: ${fm.meaning}` : "";
  });

  syncFloriographyI18n(state.lang);
  cleanupOAuthErrorParams();
  loadRemoteSiteSettings();
  initSupabaseAuth();
  initRoutes();

  updateLandingConservatoryBadge();

  // Escape closes new modals too
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setModalOpen(conservatoryModal, false);
      setModalOpen(matchmakerModal, false);
      stopGardenStudioPreview();
      setModalOpen(gardenCreateModal, false);
      setModalOpen(gardenWaterModal, false);
      setModalOpen(gardenInviteModal, false);
      setModalOpen(gardenDrawer, false);
      stopOraclePreview();
      setModalOpen(oracleModal, false);
      stopGroupStudioPreview();
      setModalOpen(groupCreateModal, false);
      stopContribPreview();
      setModalOpen(groupContribModal, false);
      setModalOpen(groupDeliveredModal, false);
      setModalOpen(wishComposeModal, false);
      setModalOpen(wishReaderCard, false);
      if (devSuiteModal) setModalOpen(devSuiteModal, false);
    }
  });

  requestAnimationFrame(frame);

})();
