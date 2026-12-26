/**
 * Florist Odyssia — Smooth 3D Volumetric Botanical Studio & Recipient Atelier
 * Powered by BotanicalLibrary (flowers.js) + AudioStudio (audio.js).
 * ZERO ASCII rendering: smooth color-bucketed luminous petal discs, soft radial bloom,
 * High-DPI Retina scaling (dpr <= 2.5), adaptive FPS tiers, and 3 World Themes
 * (Langit / Celestial Sky, Darat / Enchanted Garden, Underwater / Abyssal Biolume).
 */
(() => {
  "use strict";

  const CANONICAL_ORIGIN = "https://floristodyssia.vercel.app";
  const DESKTOP_BREAKPOINT = 900;
  const TAU = Math.PI * 2;
  const CAM_TARGET_Y = -0.25;
  const DEFAULT_CAM_DIST = 7.0;
  const MIN_CAM_DIST = 3.8;
  const MAX_CAM_DIST = 12.2;

  const QUALITY_TIERS = {
    ultra:    { id: "ultra",    cellDesktop: 3.2, cellMobile: 3.6, stride: 1, bloomScale: 0.50 },
    high:     { id: "high",     cellDesktop: 4.0, cellMobile: 4.4, stride: 1, bloomScale: 0.42 },
    balanced: { id: "balanced", cellDesktop: 4.8, cellMobile: 5.2, stride: 2, bloomScale: 0.35 },
  };
  const QUALITY_ORDER = ["ultra", "high", "balanced"];

  const COMPOSITION_CFG = {
    petite:    { arrangement: "single",  stemCount: 1, camDistMul: 1.04 },
    signature: { arrangement: "bouquet", stemCount: 3, camDistMul: 0.96 },
    grand:     { arrangement: "bouquet", stemCount: 7, camDistMul: 0.88 },
  };

  // Map older ASCII preset IDs or legacy theme IDs smoothly so shared links never break
  const LEGACY_FLOWER_MAP = {
    rose: "velvet_rose",
    peony: "peony_higanbana",
    silk_peony: "silk_peonies",
    lily: "lily_of_the_valley",
    tulip: "midnight_tulip",
    lavender: "lavender_sprigs",
    sunflower: "golden_sunflower",
    kokina: "kokina_bouquet",
    glowing_lily: "stargazer_lily",
    butterfly: "butterfly_blossoms",
    daisy: "daisy_bouquet",
  };

  const LEGACY_THEME_TO_ATMO = {
    blood_moon: "noir_velvet",
    crimson_eclipse: "noir_velvet",
    velvet_noir: "noir_velvet",
    candlelight_cathedral: "warm_candlelight",
    golden_hour: "warm_candlelight",
    rose_gold_dawn: "soft_pearl",
    misty_pine: "emerald_night",
    aurora_night: "abyssal_sapphire",
    midnight_starlight: "abyssal_sapphire",
    celestial_nebula: "abyssal_sapphire",
    violet_dusk: "soft_pearl",
    sakura_night: "soft_pearl",
  };

  const FALLBACK_CATALOG = {
    worlds: [
      { id: "sky", name: "Langit", subtitle: "Celestial Sky", desc: "Langit malam berbintang, nebula & debu bintang" },
      { id: "land", name: "Darat", subtitle: "Enchanted Garden", desc: "Taman senja, kunang-kunang emas & kelopak gugur" },
      { id: "underwater", name: "Underwater", subtitle: "Abyssal Biolume", desc: "Laut dalam, cahaya kaustik, gelembung & bioluminesensi" },
    ],
    collections: [
      {
        id: "midnight_rose",
        name: "Midnight Rose",
        occasion: "Romantis",
        flower: "velvet_rose",
        world: "sky",
        atmosphere: "noir_velvet",
        composition: "signature",
        audio: "unethical",
        swatch: ["#5e0d24", "#e85d75"],
        recipientPlaceholder: "Untuk Seseorang yang Istimewa",
        message: "Di antara sunyi malam ini, setiap kelopak yang mekar menyimpan namamu — abadi dan tak tergantikan.",
      },
    ],
    atmospheres: [
      { id: "noir_velvet", name: "Noir Velvet", paperLabel: "Velvet Wrap", desc: "Maroon beludru pekat & aksen emas", themeId: "velvet_noir", colorId: "blood_maroon", wrapPaper: "velvet_maroon", ribbonColor: "gold", accentHex: "#e85d75", auraRgb: [210, 52, 86], bloomMult: 1.0 },
      { id: "warm_candlelight", name: "Warm Candlelight", paperLabel: "Artisan Kraft", desc: "Cahaya hangat keemasan & kertas kraft", themeId: "golden_hour", colorId: "default", wrapPaper: "vintage_kraft", ribbonColor: "gold", accentHex: "#e6b873", auraRgb: [238, 178, 92], bloomMult: 1.1 },
      { id: "soft_pearl", name: "Soft Pearl", paperLabel: "Frosted Silk", desc: "Nuansa mutiara lembut & selofan bening", themeId: "rose_gold_dawn", colorId: "blush_pink", wrapPaper: "frosted", ribbonColor: "blush", accentHex: "#f0c4d4", auraRgb: [242, 198, 214], bloomMult: 1.05 },
      { id: "emerald_night", name: "Emerald Night", paperLabel: "Ivory Silk", desc: "Putih gading bersih berpadu pendar zamrud", themeId: "misty_pine", colorId: "ivory_white", wrapPaper: "ivory_silk", ribbonColor: "gold", accentHex: "#7cdcb4", auraRgb: [96, 206, 160], bloomMult: 1.0 },
      { id: "abyssal_sapphire", name: "Abyssal Sapphire", paperLabel: "Crystal Veil", desc: "Safir berkilau & cahaya bioluminesensi", themeId: "midnight_starlight", colorId: "twilight_blue", wrapPaper: "frosted", ribbonColor: "ivory", accentHex: "#6ce5f0", auraRgb: [84, 214, 232], bloomMult: 1.15 },
    ],
    flowers: [],
  };

  // -------------------------------------------------------------------------
  // Shared Utilities & Gift Codec (v3 + v2 + legacy v1 compatible)
  // -------------------------------------------------------------------------
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / Math.max(1e-6, hi - lo), 0, 1);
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
  function clampText(val, maxLen) {
    return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
  }
  function formatRecipientTitle(raw) {
    const clean = (raw || "").trim();
    if (!clean) return "Untukmu";
    return /^(untuk|for)\b/i.test(clean) ? clean : `Untuk ${clean}`;
  }
  function getShareBaseUrl() {
    if (typeof window === "undefined" || window.location.protocol === "file:" || window.location.origin === "null") {
      return `${CANONICAL_ORIGIN}/`;
    }
    return `${window.location.origin}${window.location.pathname}`;
  }

  function encodeGiftPayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeGiftPayload(str) {
    try {
      if (!str || typeof str !== "string" || str.length > 48000) return null;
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

  function normalizeFlowerId(raw, validFlowerIds) {
    const clean = String(raw || "velvet_rose").trim().toLowerCase();
    const mapped = LEGACY_FLOWER_MAP[clean] || clean;
    if (validFlowerIds && validFlowerIds.size > 0 && !validFlowerIds.has(mapped)) {
      return "velvet_rose";
    }
    return mapped;
  }

  function normalizeWorldId(raw) {
    const clean = String(raw || "sky").trim().toLowerCase();
    return clean === "land" || clean === "underwater" ? clean : "sky";
  }

  function normalizeAtmosphereId(raw, validAtmoIds) {
    const clean = String(raw || "noir_velvet").trim().toLowerCase();
    const mapped = LEGACY_THEME_TO_ATMO[clean] || clean;
    if (validAtmoIds && validAtmoIds.size > 0 && !validAtmoIds.has(mapped)) {
      return "noir_velvet";
    }
    return mapped;
  }

  function normalizeIncomingPayload(raw, validFlowerIds, validAtmoIds) {
    if (!raw || typeof raw !== "object") return null;
    const compRaw = raw.cp || raw.composition || "signature";
    const typoRaw = raw.ty || raw.typo || "serif";
    const audioRaw = raw.a || raw.audio || "unethical";
    return {
      flower: normalizeFlowerId(raw.f || raw.flower, validFlowerIds),
      world: normalizeWorldId(raw.wd || raw.world),
      atmosphere: normalizeAtmosphereId(raw.at || raw.t || raw.theme, validAtmoIds),
      composition: ["petite", "signature", "grand"].includes(compRaw) ? compRaw : "signature",
      typo: ["serif", "italic", "clean"].includes(typoRaw) ? typoRaw : "serif",
      audio: ["unethical", "music_box", "rain_piano", "dark_cello"].includes(audioRaw) ? audioRaw : "unethical",
      recipient: clampText(raw.r || raw.recipient || "", 44),
      sender: clampText(raw.fr || raw.sender || "", 36),
      message: clampText(raw.m || raw.message || "", 240),
    };
  }

  function buildGiftHash(state) {
    const payload = {
      v: 3,
      f: state.flower,
      wd: normalizeWorldId(state.world),
      at: state.atmosphere,
      cp: state.composition,
      ty: state.typo,
      a: state.audio === "custom" || state.audio === "url" ? "unethical" : state.audio,
      r: (state.recipient || "").trim(),
      fr: (state.sender || "").trim(),
      m: (state.message || "").trim(),
    };
    return `${getShareBaseUrl()}#g=${encodeGiftPayload(payload)}`;
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {
      encodeGiftPayload,
      decodeGiftPayload,
      normalizeFlowerId,
      normalizeWorldId,
      normalizeAtmosphereId,
      normalizeIncomingPayload,
      buildGiftHash,
      QUALITY_TIERS,
      COMPOSITION_CFG,
    };
  }

  if (typeof window === "undefined" || typeof document === "undefined") return;

  // -------------------------------------------------------------------------
  // Runtime Modules & DOM Elements
  // -------------------------------------------------------------------------
  const BL = window.BotanicalLibrary;
  const AudioMod = window.AudioStudio;
  if (!BL || !AudioMod) {
    console.error("Florist Odyssia: flowers.js or audio.js missing.");
    return;
  }

  const {
    MAT_PETAL, MAT_PETAL_ALT, MAT_FILAMENT, MAT_TIP, MAT_STEM,
    MAT_LEAF, MAT_EFFECT, MAT_VESSEL, MAT_ADDON, MAT_GOLD, MAT_GLASS,
    buildPalettes, buildSceneGeometry,
  } = BL;

  const validFlowerSet = new Set(BL.FLOWER_META.map((f) => f.id));
  const audio = new AudioMod.AudioStudio();

  const canvas = document.getElementById("scene");
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;

  const topHeader = document.getElementById("topHeader");
  const btnBrandReset = document.getElementById("btnBrandReset");
  const btnSend = document.getElementById("btnSend");

  const curationDock = document.getElementById("curationDock");
  const dockHandle = document.getElementById("dockHandle");
  const dockSummary = document.getElementById("dockSummary");
  const btnDockToggle = document.getElementById("btnDockToggle");
  const dockTabs = Array.from(document.querySelectorAll(".dock-tab"));
  const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));

  const collectionTrack = document.getElementById("collectionTrack");
  const flowerTrack = document.getElementById("flowerTrack");
  const flowerNote = document.getElementById("flowerNote");
  const compositionGroup = document.getElementById("compositionGroup");

  const worldGrid = document.getElementById("worldGrid");
  const atmosphereGrid = document.getElementById("atmosphereGrid");
  const btnMusicToggle = document.getElementById("btnMusicToggle");
  const musicPlayIcon = document.getElementById("musicPlayIcon");
  const musicTrackName = document.getElementById("musicTrackName");
  const musicStatus = document.getElementById("musicStatus");
  const musicWave = document.getElementById("musicWave");
  const trackList = document.getElementById("trackList");
  const musicFileInput = document.getElementById("musicFileInput");

  const paperCardPreview = document.getElementById("paperCardPreview");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputMessage = document.getElementById("inputMessage");
  const inputSender = document.getElementById("inputSender");
  const typoGroup = document.getElementById("typoGroup");

  const unboxingVeil = document.getElementById("unboxingVeil");
  const unboxTitle = document.getElementById("unboxTitle");
  const unboxSub = document.getElementById("unboxSub");
  const btnOpenGift = document.getElementById("btnOpenGift");

  const recipientBar = document.getElementById("recipientBar");
  const btnOpenCard = document.getElementById("btnOpenCard");
  const btnMakeOwn = document.getElementById("btnMakeOwn");

  const recipientCardModal = document.getElementById("recipientCardModal");
  const cardModalBackdrop = document.getElementById("cardModalBackdrop");
  const recPaperCard = document.getElementById("recPaperCard");
  const recCardRecipient = document.getElementById("recCardRecipient");
  const recCardMessage = document.getElementById("recCardMessage");
  const recCardSender = document.getElementById("recCardSender");
  const recCardBotanical = document.getElementById("recCardBotanical");
  const btnRecipientAudio = document.getElementById("btnRecipientAudio");
  const btnRecipientPhoto = document.getElementById("btnRecipientPhoto");
  const btnCloseCard = document.getElementById("btnCloseCard");

  const shareSheet = document.getElementById("shareSheet");
  const shareBackdrop = document.getElementById("shareBackdrop");
  const shareUrlField = document.getElementById("shareUrlField");
  const btnCopyLink = document.getElementById("btnCopyLink");
  const btnPreviewRecipient = document.getElementById("btnPreviewRecipient");
  const btnCloseShare = document.getElementById("btnCloseShare");
  const toastEl = document.getElementById("toast");

  // Strict dual visibility helper (native hidden attr + .hidden class)
  function setVisible(el, show) {
    if (!el) return;
    el.hidden = !show;
    el.classList.toggle("hidden", !show);
  }

  // Enforce clean default hidden states immediately before async boot
  setVisible(unboxingVeil, false);
  setVisible(recipientBar, false);
  setVisible(recipientCardModal, false);
  setVisible(shareSheet, false);

  let catalog = {
    worlds: FALLBACK_CATALOG.worlds,
    collections: FALLBACK_CATALOG.collections,
    atmospheres: FALLBACK_CATALOG.atmospheres,
    flowers: BL.FLOWER_META.slice(0, 12).map((f) => ({
      id: f.id, name: f.name, short: f.short, latin: f.latin, meaning: f.meaning, swatch: "#e85d75",
    })),
    rawPresets: {},
  };

  const state = {
    collectionId: "midnight_rose",
    flower: "velvet_rose",
    world: "sky",
    atmosphere: "noir_velvet",
    composition: "signature",
    typo: "serif",
    audio: "unethical",
    recipient: "",
    sender: "",
    message: "",
    customMessageEdited: false,
    dockCollapsed: false,
    recipientMode: false,
    giftOpened: false,
  };

  let toastTimer = null;
  function showToast(msg, ms) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), ms || 2400);
  }

  function isDesktop() { return window.innerWidth >= DESKTOP_BREAKPOINT; }
  function getAtmosphere(id) { return catalog.atmospheres.find((a) => a.id === id) || catalog.atmospheres[0]; }
  function getFlowerMeta(id) {
    return catalog.flowers.find((f) => f.id === id) || BL.getFlowerMeta(id);
  }

  function syncThemeAccent(atmo) {
    if (!atmo || !document.documentElement) return;
    document.documentElement.style.setProperty("--accent", atmo.accentHex || "#e85d75");
    const [ar, ag, ab] = atmo.auraRgb || [210, 52, 86];
    document.documentElement.style.setProperty("--accent-soft", `rgba(${ar}, ${ag}, ${ab}, 0.18)`);
  }

  // -------------------------------------------------------------------------
  // High-DPI Retina 3D Renderer State, Pre-baked Sprites & Z-Buffer
  // -------------------------------------------------------------------------
  let viewW = window.innerWidth || 900;
  let viewH = window.innerHeight || 640;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  let qualityTier = "high";
  let lowFpsSeconds = 0;
  let fpsSmooth = 60;
  let simTime = 0;

  let yaw = 0;
  let pitch = 0.22;
  let velYaw = 0;
  let velPitch = 0;
  let camZoom = 1.0;
  let targetCxFrac = 0.5;
  let targetCyFrac = 0.48;
  let curCxFrac = 0.5;
  let curCyFrac = 0.48;

  const rotM = new Float32Array(9);
  const skyRotM = new Float32Array(9);

  let flowerGeo = null;
  let palettes = null;
  let palMax = null;

  function rebuildFlower() {
    const atmo = getAtmosphere(state.atmosphere);
    const comp = COMPOSITION_CFG[state.composition] || COMPOSITION_CFG.signature;
    const opts = {
      stemCount: comp.stemCount,
      wrapPaper: atmo.wrapPaper || "velvet_maroon",
      ribbonColor: atmo.ribbonColor || "gold",
      ribbonStyle: "flowing_tails",
      filler: comp.stemCount >= 7 ? "babys_breath" : "none",
    };
    palettes = buildPalettes(state.flower, atmo.colorId || "default", atmo.themeId || "velvet_noir", comp.arrangement, "ring", opts);
    palMax = palettes.map((p) => p.length - 1);
    flowerGeo = buildSceneGeometry(state.flower, comp.arrangement, "ring", opts);
  }

  function createZBuffer(cols, rows) {
    const n = cols * rows;
    return {
      cols, rows, frameStamp: 1, occCount: 0,
      cellStamp: new Uint32Array(n),
      cellInvZ: new Float32Array(n),
      cellMat: new Uint8Array(n),
      cellRim: new Float32Array(n),
      cellAo: new Float32Array(n),
      cellNx: new Float32Array(n),
      cellNy: new Float32Array(n),
      cellNz: new Float32Array(n),
      occList: new Int32Array(n),
      glassPts: [],
    };
  }

  let liveZb = createZBuffer(160, 120);
  function ensureZBuffer(zb, cols, rows) {
    if (zb.cols === cols && zb.rows === rows) return zb;
    const n = cols * rows;
    zb.cols = cols; zb.rows = rows;
    zb.frameStamp = 1; zb.occCount = 0;
    zb.cellStamp = new Uint32Array(n);
    zb.cellInvZ = new Float32Array(n);
    zb.cellMat = new Uint8Array(n);
    zb.cellRim = new Float32Array(n);
    zb.cellAo = new Float32Array(n);
    zb.cellNx = new Float32Array(n);
    zb.cellNy = new Float32Array(n);
    zb.cellNz = new Float32Array(n);
    zb.occList = new Int32Array(n);
    return zb;
  }

  // Offscreen Bloom Buffer & Pre-baked Soft Radial Sprites
  const bloomCanvas = document.createElement("canvas");
  const bloomCtx = bloomCanvas.getContext("2d");

  const glowSprite = document.createElement("canvas");
  glowSprite.width = 48; glowSprite.height = 48;
  {
    const g = glowSprite.getContext("2d");
    const rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    rg.addColorStop(0.0, "rgba(255, 245, 232, 0.92)");
    rg.addColorStop(0.32, "rgba(255, 198, 212, 0.42)");
    rg.addColorStop(0.7, "rgba(220, 120, 150, 0.10)");
    rg.addColorStop(1.0, "rgba(220, 120, 150, 0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 48, 48);
  }

  const moonSprite = document.createElement("canvas");
  moonSprite.width = 220; moonSprite.height = 220;
  {
    const g = moonSprite.getContext("2d");
    const halo = g.createRadialGradient(110, 110, 24, 110, 110, 108);
    halo.addColorStop(0.0, "rgba(255, 236, 214, 0.62)");
    halo.addColorStop(0.42, "rgba(224, 168, 182, 0.16)");
    halo.addColorStop(1.0, "rgba(180, 90, 120, 0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, 220, 220);
    const orb = g.createRadialGradient(98, 96, 6, 110, 110, 42);
    orb.addColorStop(0.0, "rgba(255, 250, 244, 0.96)");
    orb.addColorStop(0.72, "rgba(244, 220, 212, 0.88)");
    orb.addColorStop(1.0, "rgba(218, 172, 178, 0.42)");
    g.fillStyle = orb;
    g.beginPath(); g.arc(110, 110, 40, 0, TAU); g.fill();
  }

  // Deterministic World Particle Pools (Sky, Land, Underwater)
  const rng = mulberry32(2026);
  const skyStars = Array.from({ length: 140 }, () => {
    const th = rng() * TAU;
    const u = rng() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    return {
      dx: r * Math.cos(th), dy: Math.abs(u) * 0.88 + 0.04, dz: r * Math.sin(th),
      size: 0.7 + rng() * 1.9, speed: 1.0 + rng() * 2.2, phase: rng() * TAU, warm: rng() > 0.48,
    };
  });
  const stardust = Array.from({ length: 42 }, () => ({
    x: rng(), y: rng(), vy: 0.008 + rng() * 0.016, drift: 0.01 + rng() * 0.02,
    size: 1.0 + rng() * 2.0, phase: rng() * TAU,
  }));
  const fireflies = Array.from({ length: 34 }, () => ({
    x: rng(), y: 0.34 + rng() * 0.62, vx: (rng() - 0.5) * 0.018, vy: (rng() - 0.5) * 0.012,
    size: 2.0 + rng() * 2.8, phase: rng() * TAU, speed: 1.4 + rng() * 1.8,
  }));
  const gardenPetals = Array.from({ length: 24 }, () => ({
    x: rng(), y: rng(), vy: 0.022 + rng() * 0.032, drift: 0.02 + rng() * 0.028,
    rot: rng() * TAU, rotSpd: (rng() - 0.5) * 1.4, size: 3.0 + rng() * 4.5, phase: rng() * TAU,
  }));
  const bubbles = Array.from({ length: 44 }, () => ({
    x: rng(), y: rng(), vy: 0.026 + rng() * 0.048, drift: 0.008 + rng() * 0.014,
    r: 1.8 + rng() * 6.2, phase: rng() * TAU, alpha: 0.20 + rng() * 0.38,
  }));
  const plankton = Array.from({ length: 56 }, () => ({
    x: rng(), y: rng(), vy: (rng() - 0.5) * 0.012, vx: (rng() - 0.5) * 0.010,
    size: 1.0 + rng() * 2.4, phase: rng() * TAU, hue: rng() > 0.45 ? "cyan" : "violet",
  }));
  let shootingStar = null;
  let shootTimer = 3.5;

  function buildRotMatrix(p, y, r, out) {
    const cx = Math.cos(-p), sx = Math.sin(-p);
    const cy = Math.cos(y), sy = Math.sin(y);
    const cz = Math.cos(r), sz = Math.sin(r);
    const r00 = cy, r01 = 0, r02 = sy;
    const r10 = sx * sy, r11 = cx, r12 = -sx * cy;
    out[0] = cz * r00 - sz * r10; out[1] = cz * r01 - sz * r11; out[2] = cz * r02 - sz * r12;
    out[3] = sz * r00 + cz * r10; out[4] = sz * r01 + cz * r11; out[5] = sz * r02 + cz * r12;
    out[6] = -cx * sy; out[7] = sx; out[8] = cx * cy;
  }

  function writeCell(zb, gx, gy, invZ, m, rim, ao, nx, ny, nz) {
    if (gx < 0 || gx >= zb.cols || gy < 0 || gy >= zb.rows) return;
    const idx = gy * zb.cols + gx;
    if (zb.cellStamp[idx] === zb.frameStamp) {
      if (invZ <= zb.cellInvZ[idx]) return;
    } else {
      zb.cellStamp[idx] = zb.frameStamp;
      zb.occList[zb.occCount++] = idx;
    }
    zb.cellInvZ[idx] = invZ;
    zb.cellMat[idx] = m;
    zb.cellRim[idx] = rim;
    zb.cellAo[idx] = ao;
    zb.cellNx[idx] = nx;
    zb.cellNy[idx] = ny;
    zb.cellNz[idx] = nz;
  }

  function plotWorldPoint(zb, cam, wx, wy, wz, nx, ny, nz, m, rim, ao) {
    const rm = cam.rotM;
    const sy = wy - CAM_TARGET_Y;
    const rx = rm[0] * wx + rm[1] * sy + rm[2] * wz;
    const ry = rm[3] * wx + rm[4] * sy + rm[5] * wz;
    const rz = rm[6] * wx + rm[7] * sy + rm[8] * wz;
    const zCam = cam.camDist + rz;
    if (zCam <= 0.55) return;
    const invZ = 1.0 / zCam;
    const sc = cam.fov * invZ;
    const fx = (cam.cx + rx * sc - cam.gridOx) / cam.cellSize;
    const fy = (cam.cy - ry * sc - cam.gridOy) / cam.cellSize;
    const gx = Math.round(fx), gy = Math.round(fy);
    if (gx < -1 || gx > zb.cols || gy < -1 || gy > zb.rows) return;

    const rnx = rm[0] * nx + rm[1] * ny + rm[2] * nz;
    const rny = rm[3] * nx + rm[4] * ny + rm[5] * nz;
    const rnz = rm[6] * nx + rm[7] * ny + rm[8] * nz;

    if (m === MAT_GLASS) {
      if (rnz > 0) writeCell(zb, gx, gy, invZ, m, rim, ao, rnx, rny, rnz);
      else zb.glassPts.push(cam.cx + rx * sc, cam.cy - ry * sc, rnz, rim);
      return;
    }

    writeCell(zb, gx, gy, invZ, m, rim, ao, rnx, rny, rnz);
    // Smooth micro-splat fills gaps between adjacent 3D vertices without blocky edges
    if ((m === MAT_PETAL || m === MAT_PETAL_ALT || m === MAT_LEAF || m === MAT_VESSEL || m === MAT_ADDON || m === MAT_GOLD) && sc > 38) {
      const dx = fx - gx >= 0 ? 1 : -1;
      const dy = fy - gy >= 0 ? 1 : -1;
      writeCell(zb, gx + dx, gy, invZ - 0.0004, m, rim, ao, rnx, rny, rnz);
      writeCell(zb, gx, gy + dy, invZ - 0.0004, m, rim, ao, rnx, rny, rnz);
    }
  }

  // -------------------------------------------------------------------------
  // 3 World Theme Renderers (Langit / Darat / Underwater)
  // -------------------------------------------------------------------------
  function drawWorldBackdrop(tCtx, w, h, world, t, beatPulse, curSkyRotM, cx, cy, fov, atmo) {
    const auraRgb = (atmo && atmo.auraRgb) || [210, 52, 86];
    const breath = 0.5 + 0.5 * Math.sin(t * 1.15);

    if (world === "underwater") {
      // Abyssal Biolume: deep sapphire -> emerald ocean gradient + caustic light rays
      const bg = tCtx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#052d3e");
      bg.addColorStop(0.45, "#031926");
      bg.addColorStop(1.0, "#01090f");
      tCtx.fillStyle = bg;
      tCtx.fillRect(0, 0, w, h);

      // Animated diagonal caustic rays descending from the surface
      tCtx.save();
      tCtx.globalCompositeOperation = "screen";
      for (let i = 0; i < 6; i++) {
        const phase = t * (0.28 + i * 0.05) + i * 1.3;
        const xTop = w * (0.12 + i * 0.16) + Math.sin(phase) * w * 0.05;
        const rayW = w * (0.09 + 0.04 * Math.sin(phase * 1.3));
        const g = tCtx.createLinearGradient(xTop, 0, xTop + w * 0.08, h * 0.85);
        const alpha = (0.055 + 0.032 * Math.sin(phase * 1.7));
        g.addColorStop(0.0, `rgba(116, 240, 250, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(38, 178, 198, ${(alpha * 0.35).toFixed(3)})`);
        g.addColorStop(1.0, "rgba(12, 80, 108, 0)");
        tCtx.fillStyle = g;
        tCtx.beginPath();
        tCtx.moveTo(xTop - rayW * 0.5, 0);
        tCtx.lineTo(xTop + rayW * 0.5, 0);
        tCtx.lineTo(xTop + rayW * 1.45, h);
        tCtx.lineTo(xTop - rayW * 0.35, h);
        tCtx.closePath();
        tCtx.fill();
      }
      tCtx.restore();

      // Soft bioluminescent bouquet aura
      const auraR = Math.min(w, h) * (0.44 + 0.04 * breath);
      const ag = tCtx.createRadialGradient(cx, cy, auraR * 0.06, cx, cy, auraR);
      ag.addColorStop(0.0, `rgba(76, 224, 240, ${(0.18 + beatPulse * 0.08).toFixed(3)})`);
      ag.addColorStop(0.52, `rgba(${auraRgb[0]}, ${auraRgb[1]}, ${auraRgb[2]}, 0.08)`);
      ag.addColorStop(1.0, "rgba(2, 16, 24, 0)");
      tCtx.fillStyle = ag;
      tCtx.fillRect(0, 0, w, h);
      return;
    }

    if (world === "land") {
      // Enchanted Garden: warm twilight-to-deep-moss gradient + horizon mist + hill silhouettes
      const bg = tCtx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#120a14");
      bg.addColorStop(0.46, "#1f1215");
      bg.addColorStop(0.76, "#131b15");
      bg.addColorStop(1.0, "#060a07");
      tCtx.fillStyle = bg;
      tCtx.fillRect(0, 0, w, h);

      // Warm horizon amber glow behind the bouquet
      const hz = tCtx.createRadialGradient(cx, h * 0.62, 10, cx, h * 0.62, Math.max(w, h) * 0.52);
      hz.addColorStop(0.0, `rgba(232, 168, 92, ${(0.18 + 0.04 * breath + beatPulse * 0.07).toFixed(3)})`);
      hz.addColorStop(0.48, `rgba(${auraRgb[0]}, ${auraRgb[1]}, ${auraRgb[2]}, 0.08)`);
      hz.addColorStop(1.0, "rgba(12, 16, 12, 0)");
      tCtx.fillStyle = hz;
      tCtx.fillRect(0, 0, w, h);

      // Layered curved garden silhouettes
      tCtx.save();
      tCtx.fillStyle = "rgba(10, 16, 12, 0.72)";
      tCtx.beginPath();
      tCtx.moveTo(0, h);
      tCtx.quadraticCurveTo(w * 0.25, h * 0.74, w * 0.54, h * 0.80);
      tCtx.quadraticCurveTo(w * 0.82, h * 0.86, w, h * 0.72);
      tCtx.lineTo(w, h);
      tCtx.closePath();
      tCtx.fill();

      tCtx.fillStyle = "rgba(6, 10, 8, 0.90)";
      tCtx.beginPath();
      tCtx.moveTo(0, h);
      tCtx.quadraticCurveTo(w * 0.22, h * 0.88, w * 0.52, h * 0.84);
      tCtx.quadraticCurveTo(w * 0.80, h * 0.80, w, h * 0.88);
      tCtx.lineTo(w, h);
      tCtx.closePath();
      tCtx.fill();
      tCtx.restore();
      return;
    }

    // Default: sky — Celestial Sky (deep twilight-night, soft nebula, moon orb, twinkling star discs)
    const bg = tCtx.createRadialGradient(w * 0.48, h * 0.36, w * 0.04, w * 0.5, h * 0.5, Math.max(w, h) * 0.86);
    bg.addColorStop(0.0, "#1c0d19");
    bg.addColorStop(0.48, "#0e0610");
    bg.addColorStop(1.0, "#050206");
    tCtx.fillStyle = bg;
    tCtx.fillRect(0, 0, w, h);

    // Subtle drifting nebula wisps
    tCtx.save();
    tCtx.globalCompositeOperation = "screen";
    const nx1 = w * (0.34 + 0.04 * Math.sin(t * 0.14));
    const ny1 = h * (0.30 + 0.03 * Math.cos(t * 0.11));
    const nb = tCtx.createRadialGradient(nx1, ny1, 10, nx1, ny1, Math.min(w, h) * 0.52);
    nb.addColorStop(0.0, `rgba(${auraRgb[0]}, ${auraRgb[1]}, ${auraRgb[2]}, ${(0.12 + beatPulse * 0.06).toFixed(3)})`);
    nb.addColorStop(0.55, "rgba(116, 62, 134, 0.06)");
    nb.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    tCtx.fillStyle = nb;
    tCtx.fillRect(0, 0, w, h);
    tCtx.restore();

    // 3D orbiting Moon & smooth twinkling stars (ZERO ASCII chars)
    const moonEl = 0.22, moonAz = 0.42;
    const mwx = Math.cos(moonEl) * Math.sin(moonAz);
    const mwy = Math.sin(moonEl);
    const mwz = Math.cos(moonEl) * Math.cos(moonAz);
    const mrx = curSkyRotM[0] * mwx + curSkyRotM[1] * mwy + curSkyRotM[2] * mwz;
    const mry = curSkyRotM[3] * mwx + curSkyRotM[4] * mwy + curSkyRotM[5] * mwz;
    const mrz = curSkyRotM[6] * mwx + curSkyRotM[7] * mwy + curSkyRotM[8] * mwz;

    if (mrz > 0.14) {
      const mx = cx + (mrx / mrz) * fov;
      const my = cy - (mry / mrz) * fov;
      const ms = clamp((fov / Math.max(0.5, mrz)) * 0.24, 96, 240) * (1 + beatPulse * 0.06);
      tCtx.save();
      tCtx.globalAlpha = clamp((mrz - 0.14) / 0.30, 0, 1) * smoothstep(0.0, 1.8, t);
      tCtx.drawImage(moonSprite, mx - ms * 0.5, my - ms * 0.5, ms, ms);
      tCtx.restore();
    }

    tCtx.save();
    for (let i = 0; i < skyStars.length; i++) {
      const s = skyStars[i];
      const sz = curSkyRotM[6] * s.dx + curSkyRotM[7] * s.dy + curSkyRotM[8] * s.dz;
      if (sz <= 0.12) continue;
      const sx = cx + ((curSkyRotM[0] * s.dx + curSkyRotM[1] * s.dy + curSkyRotM[2] * s.dz) / sz) * fov;
      const sy = cy - ((curSkyRotM[3] * s.dx + curSkyRotM[4] * s.dy + curSkyRotM[5] * s.dz) / sz) * fov;
      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
      const tw = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      tCtx.fillStyle = s.warm
        ? `rgba(255, 238, 212, ${(0.82 * tw).toFixed(2)})`
        : `rgba(218, 228, 255, ${(0.76 * tw).toFixed(2)})`;
      tCtx.beginPath();
      tCtx.arc(sx, sy, s.size * (0.7 + 0.45 * tw), 0, TAU);
      tCtx.fill();
    }

    if (shootingStar) {
      const ss = shootingStar;
      const grad = tCtx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.18, ss.y - ss.vy * 0.18);
      grad.addColorStop(0, `rgba(255, 240, 226, ${ss.life.toFixed(2)})`);
      grad.addColorStop(1, "rgba(255, 190, 200, 0)");
      tCtx.strokeStyle = grad;
      tCtx.lineWidth = 1.8;
      tCtx.beginPath();
      tCtx.moveTo(ss.x, ss.y);
      tCtx.lineTo(ss.x - ss.vx * 0.18, ss.y - ss.vy * 0.18);
      tCtx.stroke();
    }
    tCtx.restore();

    // Soft breathing aura behind the 3D bouquet
    const auraR = Math.min(w, h) * (0.38 + 0.04 * breath);
    const ag = tCtx.createRadialGradient(cx, cy, auraR * 0.06, cx, cy, auraR);
    ag.addColorStop(0.0, `rgba(${auraRgb[0]}, ${auraRgb[1]}, ${auraRgb[2]}, ${(0.18 + beatPulse * 0.09).toFixed(3)})`);
    ag.addColorStop(0.55, `rgba(${auraRgb[0]}, ${auraRgb[1]}, ${auraRgb[2]}, 0.06)`);
    ag.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    tCtx.fillStyle = ag;
    tCtx.fillRect(0, 0, w, h);
  }

  function drawWorldForeground(tCtx, w, h, world, t, dt, dragSpeed) {
    if (world === "underwater") {
      tCtx.save();
      // Rising translucent air bubbles with crisp rim & specular dot
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (dt > 0) {
          b.y -= b.vy * dt;
          if (b.y < -0.04) { b.y = 1.04; b.x = rng(); }
        }
        const bx = (b.x + Math.sin(t * 0.9 + b.phase) * b.drift) * w;
        const by = b.y * h;
        tCtx.strokeStyle = `rgba(176, 246, 255, ${b.alpha.toFixed(2)})`;
        tCtx.lineWidth = Math.max(0.8, b.r * 0.18);
        tCtx.beginPath();
        tCtx.arc(bx, by, b.r, 0, TAU);
        tCtx.stroke();
        tCtx.fillStyle = `rgba(232, 254, 255, ${(b.alpha * 1.1).toFixed(2)})`;
        tCtx.beginPath();
        tCtx.arc(bx - b.r * 0.32, by - b.r * 0.32, Math.max(0.6, b.r * 0.24), 0, TAU);
        tCtx.fill();
      }
      // Bioluminescent plankton reacting gently to drag velocity
      tCtx.globalCompositeOperation = "screen";
      const driftBoost = clamp(dragSpeed * 0.015, 0, 0.06);
      for (let i = 0; i < plankton.length; i++) {
        const p = plankton[i];
        if (dt > 0) {
          p.x = (p.x + (p.vx + Math.sin(t * 0.7 + p.phase) * 0.008) * dt + 1) % 1;
          p.y = (p.y + (p.vy - driftBoost * 0.12) * dt + 1) % 1;
        }
        const tw = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.phase));
        tCtx.fillStyle = p.hue === "cyan"
          ? `rgba(88, 245, 255, ${(0.76 * tw).toFixed(2)})`
          : `rgba(168, 138, 255, ${(0.68 * tw).toFixed(2)})`;
        tCtx.beginPath();
        tCtx.arc(p.x * w, p.y * h, p.size * (0.8 + 0.4 * tw), 0, TAU);
        tCtx.fill();
      }
      tCtx.restore();
      return;
    }

    if (world === "land") {
      tCtx.save();
      // Pulsing golden fireflies
      tCtx.globalCompositeOperation = "screen";
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        if (dt > 0) {
          f.x = (f.x + f.vx * dt + Math.sin(t * 0.8 + f.phase) * 0.006 * dt + 1) % 1;
          f.y = clamp(f.y + f.vy * dt + Math.cos(t * 0.7 + f.phase) * 0.005 * dt, 0.24, 0.96);
        }
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed + f.phase), 1.8);
        const s = f.size * (4.2 + 4.0 * tw);
        tCtx.globalAlpha = 0.28 + 0.64 * tw;
        tCtx.drawImage(glowSprite, f.x * w - s * 0.5, f.y * h - s * 0.5, s, s);
      }
      tCtx.globalAlpha = 1;
      tCtx.globalCompositeOperation = "source-over";
      // Gently falling translucent flower petals
      for (let i = 0; i < gardenPetals.length; i++) {
        const p = gardenPetals[i];
        if (dt > 0) {
          p.y += p.vy * dt;
          p.rot += p.rotSpd * dt;
          if (p.y > 1.06) { p.y = -0.06; p.x = rng(); }
        }
        const px = (p.x + Math.sin(t * 0.9 + p.phase) * p.drift) * w;
        const py = p.y * h;
        tCtx.save();
        tCtx.translate(px, py);
        tCtx.rotate(p.rot);
        tCtx.fillStyle = "rgba(255, 198, 208, 0.44)";
        tCtx.beginPath();
        tCtx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, TAU);
        tCtx.fill();
        tCtx.restore();
      }
      tCtx.restore();
      return;
    }

    // sky — drifting warm-rose stardust particles
    tCtx.save();
    tCtx.globalCompositeOperation = "screen";
    for (let i = 0; i < stardust.length; i++) {
      const p = stardust[i];
      if (dt > 0) {
        p.y -= p.vy * dt;
        if (p.y < -0.04) { p.y = 1.04; p.x = rng(); }
      }
      const px = (p.x + Math.sin(t * 0.75 + p.phase) * p.drift) * w;
      const py = p.y * h;
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.0 + p.phase));
      tCtx.fillStyle = i % 2 === 0
        ? `rgba(255, 224, 186, ${(0.56 * tw).toFixed(2)})`
        : `rgba(255, 178, 204, ${(0.52 * tw).toFixed(2)})`;
      tCtx.beginPath();
      tCtx.arc(px, py, p.size * (0.75 + 0.45 * tw), 0, TAU);
      tCtx.fill();
    }
    tCtx.restore();
  }

  // -------------------------------------------------------------------------
  // Smooth Zero-ASCII 3D Volumetric Flower Scene Renderer
  // -------------------------------------------------------------------------
  const colorBuckets = new Map();
  let lastCellsDrawn = 0;

  function renderScene(tCtx, w, h, opts) {
    if (!tCtx || !flowerGeo || !palettes || w <= 0 || h <= 0) return 0;
    const {
      t, dt = 0, localDpr = 1, mob = false, tier = QUALITY_TIERS[qualityTier],
      cx = w * curCxFrac, cy = h * curCyFrac, zb = liveZb, beatPulse = 0, overlayCard = null,
    } = opts;

    const atmo = getAtmosphere(state.atmosphere);
    const comp = COMPOSITION_CFG[state.composition] || COMPOSITION_CFG.signature;
    const bloomMult = Number.isFinite(atmo.bloomMult) ? atmo.bloomMult : 1.0;

    tCtx.save();
    if (tCtx.setTransform) tCtx.setTransform(localDpr, 0, 0, localDpr, 0, 0);
    tCtx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in tCtx) tCtx.imageSmoothingQuality = "high";

    const cellSize = mob ? tier.cellMobile : tier.cellDesktop;
    const stride = tier.stride;
    const cols = Math.max(40, Math.floor(w / cellSize));
    const rows = Math.max(40, Math.floor(h / cellSize));
    ensureZBuffer(zb, cols, rows);
    zb.frameStamp = (zb.frameStamp + 1) >>> 0;
    if (zb.frameStamp === 0) { zb.cellStamp.fill(0); zb.frameStamp = 1; }
    zb.occCount = 0;
    zb.glassPts.length = 0;

    const effCamDist = (DEFAULT_CAM_DIST * comp.camDistMul) / clamp(camZoom, 0.62, 1.85);
    const fitMin = Math.min(w, h);
    const fov = fitMin * 1.12 * (flowerGeo.camScale || 1.0);
    const roll = Math.sin(t * 0.9) * 0.025;
    buildRotMatrix(pitch, yaw, roll, rotM);
    buildRotMatrix(pitch * 0.6, yaw * 0.35, 0, skyRotM);

    // 1. World Backdrop
    drawWorldBackdrop(tCtx, w, h, state.world, t, beatPulse, skyRotM, cx, cy, fov, atmo);

    // 2. Update & Project 3D Botanical Geometry into Unified Z-Buffer
    const fState = flowerGeo.update(t);
    const gridOx = Math.floor((w - cols * cellSize) / 2);
    const gridOy = Math.floor((h - rows * cellSize) / 2);
    const cam = { rotM, fov, cx, cy, gridOx, gridOy, cellSize, camDist: effCamDist };

    const fol = flowerGeo.foliage;
    if (fol && fol.count > 0) {
      const lim = Math.min(fol.count, Math.ceil(fol.count * clamp(fState.stemEase * 1.2, 0.0, 1.0)));
      const swX = fState.swayX || 0, swZ = fState.swayZ || 0;
      for (let i = 0; i < lim; i += stride) {
        const k = i * 3;
        const m = fol.mat[i];
        const isV = m === MAT_VESSEL || m === MAT_ADDON || m === MAT_GOLD || m === MAT_GLASS;
        const sMul = isV ? 0 : (fol.sway ? fol.sway[i] : 0.4);
        plotWorldPoint(zb, cam,
          fol.pts[k] + swX * sMul, fol.pts[k + 1], fol.pts[k + 2] + swZ * sMul,
          fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], m, fol.rim[i], fol.ao ? fol.ao[i] : 0.86);
      }
    }

    if (fState.hasPetals && flowerGeo.petalPool) {
      const pp = flowerGeo.petalPool;
      for (let i = 0; i < pp.pCount; i += stride) {
        if (!pp.pAct || !pp.pAct[i]) continue;
        const k = i * 3;
        plotWorldPoint(zb, cam,
          pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2],
          pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2],
          pp.pMat[i], pp.pRim[i], pp.pAo ? pp.pAo[i] : 0.88);
      }
    }

    if (fState.hasFil && flowerGeo.fCount > 0) {
      for (let i = 0; i < flowerGeo.fCount; i += stride) {
        const k = i * 3;
        plotWorldPoint(zb, cam,
          flowerGeo.fDynPts[k], flowerGeo.fDynPts[k + 1], flowerGeo.fDynPts[k + 2],
          flowerGeo.fRestNrm[k], flowerGeo.fRestNrm[k + 1], flowerGeo.fRestNrm[k + 2],
          MAT_FILAMENT, flowerGeo.fRim[i], 0.92);
      }
    }

    if (fState.hasTip && flowerGeo.tCount > 0) {
      for (let i = 0; i < flowerGeo.tCount; i++) {
        const k = i * 3;
        plotWorldPoint(zb, cam,
          flowerGeo.tDynPts[k], flowerGeo.tDynPts[k + 1], flowerGeo.tDynPts[k + 2],
          flowerGeo.tRestNrm[k], flowerGeo.tRestNrm[k + 1], flowerGeo.tRestNrm[k + 2],
          MAT_TIP, 0.95, 1.0);
      }
    }

    // 3. Shade & Batch Smooth Discs by Color (ZERO ASCII!)
    colorBuckets.forEach((arr) => { arr.length = 0; });
    const glowPts = [];
    const dlx = state.world === "underwater" ? 0.12 : -0.34;
    const dly = state.world === "underwater" ? 0.92 : 0.62;
    const dlz = -0.68;
    const dlLen = Math.hypot(dlx, dly, dlz) || 1;
    const ldx = dlx / dlLen, ldy = dly / dlLen, ldz = dlz / dlLen;
    const beatRim = beatPulse * 0.28;
    const discRad = cellSize * (stride > 1 ? 0.88 : 0.78);

    for (let j = 0; j < zb.occCount; j++) {
      const idx = zb.occList[j];
      const mat = zb.cellMat[idx];
      const rim = zb.cellRim[idx];
      const ao = zb.cellAo[idx];
      const nx = zb.cellNx[idx], ny = zb.cellNy[idx], nz = zb.cellNz[idx];
      const ndotl = nx * ldx + ny * ldy + nz * ldz;
      const fresnel = Math.pow(clamp(1.0 - Math.abs(nz), 0, 1), 2.15);
      const isP = mat === MAT_PETAL || mat === MAT_PETAL_ALT;
      const backLit = Math.max(0, -ndotl) * 0.44;
      const diff = isP ? Math.max(Math.max(0, ndotl), backLit) : Math.max(0.18, ndotl);
      const depthCue = clamp((zb.cellInvZ[idx] * effCamDist - 0.62) * 0.48 + 0.92, 0.72, 1.16);
      const worldLift = state.world === "underwater" ? fresnel * 0.22 : state.world === "land" ? Math.max(0, ny) * 0.10 : 0;

      const lum = isP
        ? clamp(((0.24 + 0.54 * diff + 0.22 * fresnel + worldLift) * ao + (0.76 + beatRim) * rim) * depthCue, 0, 1)
        : mat === MAT_GLASS
          ? clamp((0.18 + 0.46 * fresnel + 0.34 * rim) * depthCue, 0, 0.82)
          : clamp(((0.22 + 0.56 * diff + 0.22 * fresnel) * ao + (0.36 + beatRim * 0.6) * rim) * depthCue, 0, 1);

      const sIdx = clamp(Math.round(lum * palMax[mat]), 0, palMax[mat]);
      const colStr = palettes[mat][sIdx];
      const gx = idx % cols, gy = (idx / cols) | 0;
      const px = gridOx + gx * cellSize;
      const py = gridOy + gy * cellSize;

      let bucket = colorBuckets.get(colStr);
      if (!bucket) { bucket = []; colorBuckets.set(colStr, bucket); }
      bucket.push(px, py);

      if ((isP && rim > 0.74) || mat === MAT_TIP || mat === MAT_GOLD) {
        if ((j & 3) === 0 || mat === MAT_TIP) glowPts.push(px, py, mat === MAT_TIP ? 1.35 : 1.0);
      }
    }

    // Draw batched smooth circular discs per color
    colorBuckets.forEach((ptsArr, colStr) => {
      if (ptsArr.length === 0) return;
      tCtx.fillStyle = colStr;
      tCtx.beginPath();
      for (let i = 0; i < ptsArr.length; i += 2) {
        const px = ptsArr[i], py = ptsArr[i + 1];
        tCtx.moveTo(px + discRad, py);
        tCtx.arc(px, py, discRad, 0, TAU);
      }
      tCtx.fill();
    });

    // Translucent front crystal glass droplets (if vessel uses glass)
    if (zb.glassPts.length > 0) {
      tCtx.save();
      tCtx.fillStyle = state.world === "underwater" ? "rgba(182, 246, 255, 0.32)" : "rgba(248, 232, 238, 0.26)";
      tCtx.beginPath();
      const gRad = discRad * 0.92;
      for (let i = 0; i < zb.glassPts.length; i += 4) {
        const px = zb.glassPts[i], py = zb.glassPts[i + 1];
        tCtx.moveTo(px + gRad, py);
        tCtx.arc(px, py, gRad, 0, TAU);
      }
      tCtx.fill();
      tCtx.restore();
    }

    // 4. Soft Multi-Pass Bloom (offscreen buffer composited with screen + lighter)
    if (glowPts.length > 0 && bloomCtx) {
      const bw = Math.max(64, Math.round(w * tier.bloomScale));
      const bh = Math.max(64, Math.round(h * tier.bloomScale));
      if (bloomCanvas.width !== bw || bloomCanvas.height !== bh) {
        bloomCanvas.width = bw; bloomCanvas.height = bh;
      }
      bloomCtx.clearRect(0, 0, bw, bh);
      const sx = bw / w, sy = bh / h;
      const baseSz = Math.max(12, cellSize * 5.2 * tier.bloomScale);
      for (let i = 0; i < glowPts.length; i += 3) {
        const sz = baseSz * glowPts[i + 2];
        bloomCtx.drawImage(glowSprite, glowPts[i] * sx - sz * 0.5, glowPts[i + 1] * sy - sz * 0.5, sz, sz);
      }
      tCtx.save();
      tCtx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in tCtx) tCtx.imageSmoothingQuality = "high";
      tCtx.globalCompositeOperation = "screen";
      tCtx.globalAlpha = clamp(0.32 * bloomMult + beatPulse * 0.08, 0.14, 0.58);
      tCtx.drawImage(bloomCanvas, 0, 0, w, h);
      tCtx.globalCompositeOperation = "lighter";
      tCtx.globalAlpha = clamp(0.24 * bloomMult + beatPulse * 0.08, 0.10, 0.48);
      tCtx.drawImage(bloomCanvas, 0, 0, w, h);
      tCtx.restore();
    }

    // 5. World Foreground Atmosphere Particles
    drawWorldForeground(tCtx, w, h, state.world, t, dt, Math.abs(velYaw) * 10);

    // Optional HD Snapshot Card Overlay (used for Simpan Foto HD)
    if (overlayCard) drawExportCardOverlay(tCtx, w, h, overlayCard);

    tCtx.restore();
    lastCellsDrawn = zb.occCount;
    return zb.occCount;
  }

  function drawExportCardOverlay(g, w, h, card) {
    const pad = Math.round(w * 0.07);
    const cardH = Math.round(h * 0.18);
    const cardY = Math.round(h * 0.72);
    const cardW = w - pad * 2;
    g.save();
    g.textAlign = "center";
    g.fillStyle = "rgba(245, 236, 238, 0.90)";
    g.font = `italic 500 ${Math.round(w * 0.044)}px "Cormorant Garamond", Georgia, serif`;
    g.fillText("Florist Odyssia", w * 0.5, Math.round(h * 0.095));

    g.fillStyle = "rgba(18, 14, 16, 0.78)";
    g.strokeStyle = "rgba(212, 175, 119, 0.42)";
    g.lineWidth = 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(pad, cardY, cardW, cardH, Math.round(w * 0.028));
    else g.rect(pad, cardY, cardW, cardH);
    g.fill(); g.stroke();

    g.fillStyle = "#f5ecee";
    g.font = `500 ${Math.round(w * 0.046)}px "Cormorant Garamond", Georgia, serif`;
    g.fillText(formatRecipientTitle(card.recipient), w * 0.5, cardY + cardH * 0.30);

    if (card.message) {
      g.fillStyle = "rgba(232, 220, 224, 0.90)";
      const fs = Math.round(w * 0.024);
      g.font = `400 ${fs}px "Plus Jakarta Sans", sans-serif`;
      const words = card.message.slice(0, 180).split(/\s+/);
      let line = ""; const lines = [];
      for (const wd of words) {
        const test = line ? `${line} ${wd}` : wd;
        if (g.measureText(test).width > cardW * 0.84 && line) { lines.push(line); line = wd; if (lines.length >= 2) break; }
        else line = test;
      }
      if (line && lines.length < 3) lines.push(line);
      lines.forEach((ln, idx) => g.fillText(ln, w * 0.5, cardY + cardH * 0.54 + idx * fs * 1.45));
    }
    if (card.sender) {
      g.fillStyle = "#e2c598";
      g.font = `500 ${Math.round(w * 0.021)}px "Plus Jakarta Sans", sans-serif`;
      g.fillText(`— ${card.sender}`, w * 0.5, cardY + cardH * 0.86);
    }
    g.restore();
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    viewW = Math.max(1, Math.round((rect && rect.width) || window.innerWidth));
    viewH = Math.max(1, Math.round((rect && rect.height) || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const tw = Math.round(viewW * dpr), th = Math.round(viewH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    updateCanvasCenter(true);
  }

  function updateCanvasCenter(immediate) {
    if (state.recipientMode) {
      targetCxFrac = 0.5; targetCyFrac = 0.46;
    } else if (isDesktop()) {
      if (state.dockCollapsed) {
        targetCxFrac = 0.5; targetCyFrac = 0.49;
      } else {
        const w = Math.max(1, viewW);
        const safeLeftW = Math.max(240, w - 384);
        targetCxFrac = (safeLeftW * 0.5) / w;
        targetCyFrac = 0.49;
      }
    } else {
      targetCxFrac = 0.5;
      targetCyFrac = state.dockCollapsed ? 0.47 : 0.31;
    }
    if (immediate) { curCxFrac = targetCxFrac; curCyFrac = targetCyFrac; }
  }

  function stepAdaptiveFps(dt, measuredFps) {
    if (dt <= 0) return qualityTier;
    if (Number.isFinite(measuredFps) && measuredFps > 0) fpsSmooth = measuredFps;
    if (fpsSmooth < 30) {
      lowFpsSeconds += dt;
      if (lowFpsSeconds >= 1.5) {
        const idx = QUALITY_ORDER.indexOf(qualityTier);
        if (idx >= 0 && idx < QUALITY_ORDER.length - 1) qualityTier = QUALITY_ORDER[idx + 1];
        lowFpsSeconds = 0;
      }
    } else {
      lowFpsSeconds = Math.max(0, lowFpsSeconds - dt * 0.5);
    }
    return qualityTier;
  }

  // -------------------------------------------------------------------------
  // UI Rendering & Synchronization
  // -------------------------------------------------------------------------
  function syncDockSummary() {
    if (!dockSummary) return;
    const col = catalog.collections.find((c) => c.id === state.collectionId);
    const fm = getFlowerMeta(state.flower);
    dockSummary.textContent = col ? col.name : (fm.short || fm.name);
  }

  function syncActiveControls() {
    if (collectionTrack) {
      collectionTrack.querySelectorAll(".collection-card").forEach((b) => b.classList.toggle("active", b.dataset.collection === state.collectionId));
    }
    if (flowerTrack) {
      flowerTrack.querySelectorAll(".flower-chip").forEach((b) => b.classList.toggle("active", b.dataset.flower === state.flower));
    }
    if (flowerNote) {
      const fm = getFlowerMeta(state.flower);
      flowerNote.textContent = fm.latin ? `${fm.latin} — ${fm.meaning}` : (fm.meaning || "");
    }
    if (compositionGroup) {
      compositionGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.comp === state.composition));
    }
    if (worldGrid) {
      worldGrid.querySelectorAll(".world-card").forEach((b) => b.classList.toggle("active", b.dataset.world === state.world));
    }
    if (atmosphereGrid) {
      atmosphereGrid.querySelectorAll(".atmo-card").forEach((b) => b.classList.toggle("active", b.dataset.atmo === state.atmosphere));
    }
    if (typoGroup) {
      typoGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.typo === state.typo));
    }
    [paperCardPreview, recPaperCard].forEach((el) => {
      if (!el) return;
      el.classList.remove("typo-serif", "typo-italic", "typo-clean");
      el.classList.add(`typo-${state.typo}`);
    });
    syncMusicUi();
    syncDockSummary();
  }

  function syncMusicUi() {
    const playing = audio.started && !audio.paused && !audio.muted;
    if (musicPlayIcon) musicPlayIcon.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
    if (musicTrackName) musicTrackName.textContent = audio.getTrackLabel();
    if (musicStatus) musicStatus.textContent = playing ? "Sedang berputar" : (audio.muted ? "Dibisukan" : "Ketuk untuk memutar");
    if (musicWave) musicWave.classList.toggle("is-playing", playing);
    if (btnRecipientAudio) btnRecipientAudio.textContent = audio.muted ? "Suara: Hening" : "Suara: Aktif";
    if (trackList) {
      trackList.querySelectorAll(".track-chip").forEach((b) => b.classList.toggle("active", b.dataset.track === audio.currentId));
    }
  }

  function applyCollection(col) {
    if (!col) return;
    state.collectionId = col.id;
    state.flower = normalizeFlowerId(col.flower, validFlowerSet);
    state.world = normalizeWorldId(col.world || "sky");
    state.atmosphere = col.atmosphere || "noir_velvet";
    state.composition = COMPOSITION_CFG[col.composition] ? col.composition : "signature";
    if (col.audio && AudioMod.TRACKS.some((t) => t.id === col.audio)) {
      state.audio = col.audio;
      if (audio.started && !audio.paused) audio.selectTrack(col.audio, true);
      else audio.currentId = col.audio;
    }
    if (!state.customMessageEdited && col.message) {
      state.message = col.message;
      if (inputMessage) {
        inputMessage.value = col.message;
        autoResizeTextarea(inputMessage);
      }
    }
    if (inputRecipient && col.recipientPlaceholder && !state.recipient) {
      inputRecipient.placeholder = col.recipientPlaceholder;
    }
    syncThemeAccent(getAtmosphere(state.atmosphere));
    rebuildFlower();
    simTime = 0.6;
    syncActiveControls();
  }

  function renderCatalogUi() {
    if (collectionTrack) {
      collectionTrack.innerHTML = "";
      catalog.collections.forEach((col) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "collection-card"; btn.dataset.collection = col.id;
        const sw = document.createElement("span"); sw.className = "col-swatch";
        sw.style.background = `linear-gradient(90deg, ${(col.swatch && col.swatch[0]) || "#5e0d24"}, ${(col.swatch && col.swatch[1]) || "#e85d75"})`;
        const occ = document.createElement("span"); occ.className = "col-occasion"; occ.textContent = col.occasion || "Kurasi";
        const nm = document.createElement("span"); nm.className = "col-name"; nm.textContent = col.name;
        btn.append(sw, occ, nm);
        btn.addEventListener("click", () => applyCollection(col));
        collectionTrack.appendChild(btn);
      });
    }

    if (flowerTrack) {
      flowerTrack.innerHTML = "";
      catalog.flowers.forEach((fl) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "flower-chip"; btn.dataset.flower = fl.id;
        const dot = document.createElement("span"); dot.className = "flower-dot";
        dot.style.background = fl.swatch || "#e85d75";
        dot.style.color = fl.swatch || "#e85d75";
        const lbl = document.createElement("span"); lbl.textContent = fl.short || fl.name;
        btn.append(dot, lbl);
        btn.addEventListener("click", () => {
          state.collectionId = "";
          state.flower = normalizeFlowerId(fl.id, validFlowerSet);
          rebuildFlower();
          simTime = Math.max(simTime, 1.4);
          syncActiveControls();
        });
        flowerTrack.appendChild(btn);
      });
    }

    if (worldGrid) {
      worldGrid.innerHTML = "";
      catalog.worlds.forEach((wd) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "world-card"; btn.dataset.world = wd.id;
        const orb = document.createElement("span"); orb.className = `world-orb world-orb-${wd.id}`;
        const nm = document.createElement("span"); nm.className = "world-name"; nm.textContent = wd.name;
        const sub = document.createElement("span"); sub.className = "world-sub"; sub.textContent = wd.subtitle || "";
        btn.append(orb, nm, sub);
        btn.addEventListener("click", () => {
          state.world = normalizeWorldId(wd.id);
          syncActiveControls();
          showToast(`Suasana dunia: ${wd.name}`);
        });
        worldGrid.appendChild(btn);
      });
    }

    if (atmosphereGrid) {
      atmosphereGrid.innerHTML = "";
      catalog.atmospheres.forEach((atmo) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "atmo-card"; btn.dataset.atmo = atmo.id;
        const orb = document.createElement("span"); orb.className = "atmo-orb";
        const [ar, ag, ab] = atmo.auraRgb || [210, 52, 86];
        orb.style.background = `radial-gradient(circle at 35% 30%, rgba(${ar},${ag},${ab},0.95), #180c12 72%, #070306)`;
        const info = document.createElement("div"); info.className = "atmo-info";
        const top = document.createElement("div"); top.className = "atmo-top";
        const nm = document.createElement("span"); nm.className = "atmo-name"; nm.textContent = atmo.name;
        const paper = document.createElement("span"); paper.className = "atmo-paper"; paper.textContent = atmo.paperLabel || "";
        const desc = document.createElement("div"); desc.className = "atmo-desc"; desc.textContent = atmo.desc || "";
        top.append(nm, paper); info.append(top, desc); btn.append(orb, info);
        btn.addEventListener("click", () => {
          state.atmosphere = atmo.id;
          syncThemeAccent(atmo);
          rebuildFlower();
          syncActiveControls();
        });
        atmosphereGrid.appendChild(btn);
      });
    }

    if (trackList) {
      trackList.innerHTML = "";
      const labels = { unethical: "UNETHICAL", music_box: "Music Box", rain_piano: "Rain Piano", dark_cello: "Dark Cello" };
      AudioMod.TRACKS.forEach((tr) => {
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "track-chip"; btn.dataset.track = tr.id;
        btn.textContent = labels[tr.id] || tr.name;
        btn.addEventListener("click", () => {
          state.audio = tr.id;
          if (audio.muted) audio.toggleMute();
          audio.selectTrack(tr.id, true);
          syncMusicUi();
        });
        trackList.appendChild(btn);
      });
    }
    syncActiveControls();
  }

  // -------------------------------------------------------------------------
  // Dock, Tabs, Music, Card Editor, & Pointer Orbit Controls
  // -------------------------------------------------------------------------
  function setDockCollapsed(collapsed) {
    state.dockCollapsed = Boolean(collapsed);
    if (curationDock) curationDock.classList.toggle("is-collapsed", state.dockCollapsed);
    if (btnDockToggle) {
      btnDockToggle.textContent = state.dockCollapsed ? "Kurasi" : "Tutup";
      btnDockToggle.setAttribute("aria-expanded", String(!state.dockCollapsed));
    }
    updateCanvasCenter(false);
  }

  if (btnDockToggle) btnDockToggle.addEventListener("click", (e) => { e.stopPropagation(); setDockCollapsed(!state.dockCollapsed); });
  if (dockHandle) {
    dockHandle.addEventListener("click", () => {
      if (state.dockCollapsed) setDockCollapsed(false);
      else if (!isDesktop()) setDockCollapsed(true);
    });
  }

  dockTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      dockTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      tabPanels.forEach((p) => p.classList.toggle("active", p.dataset.panel === target));
      if (state.dockCollapsed) setDockCollapsed(false);
    });
  });

  if (compositionGroup) {
    compositionGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.composition = COMPOSITION_CFG[btn.dataset.comp] ? btn.dataset.comp : "signature";
        rebuildFlower();
        syncActiveControls();
      });
    });
  }

  if (typoGroup) {
    typoGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.typo = ["serif", "italic", "clean"].includes(btn.dataset.typo) ? btn.dataset.typo : "serif";
        syncActiveControls();
      });
    });
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(160, Math.max(66, el.scrollHeight))}px`;
  }

  if (inputRecipient) inputRecipient.addEventListener("input", () => { state.recipient = inputRecipient.value.slice(0, 44); });
  if (inputMessage) {
    inputMessage.addEventListener("input", () => {
      state.customMessageEdited = true;
      state.message = inputMessage.value.slice(0, 240);
      autoResizeTextarea(inputMessage);
    });
  }
  if (inputSender) inputSender.addEventListener("input", () => { state.sender = inputSender.value.slice(0, 36); });

  if (btnMusicToggle) {
    btnMusicToggle.addEventListener("click", () => {
      if (!audio.started) audio.selectTrack(state.audio, true);
      else audio.setPaused(!audio.paused);
      syncMusicUi();
    });
  }
  if (musicFileInput) {
    musicFileInput.addEventListener("change", () => {
      const file = musicFileInput.files && musicFileInput.files[0];
      if (!file) return;
      audio.loadFile(file, () => showToast("Gagal memutar berkas audio"));
      state.audio = "custom";
      syncMusicUi();
      showToast(`Memutar ${file.name}`);
      musicFileInput.value = "";
    });
  }
  if (btnBrandReset) btnBrandReset.addEventListener("click", () => { yaw = 0; pitch = 0.22; camZoom = 1.0; simTime = 0.5; });

  // Unified Pointer Drag Orbit + 2-Finger Pinch Zoom
  const ptrs = new Map();
  let lastPinchDist = 0;
  if (canvas) {
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (_) {}
      canvas.classList.add("is-dragging");
      if (ptrs.size === 2) {
        const arr = Array.from(ptrs.values());
        lastPinchDist = Math.hypot(arr[1].x - arr[0].x, arr[1].y - arr[0].y);
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      const prev = ptrs.get(e.pointerId);
      if (!prev) return;
      const now = performance.now();
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      const dt = Math.max(0.008, (now - prev.t) / 1000);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });
      if (ptrs.size === 2) {
        const arr = Array.from(ptrs.values());
        const dist = Math.hypot(arr[1].x - arr[0].x, arr[1].y - arr[0].y);
        if (lastPinchDist > 0) camZoom = clamp(camZoom + (dist - lastPinchDist) * 0.0045, 0.62, 1.85);
        lastPinchDist = dist;
      } else if (ptrs.size === 1) {
        const dYaw = dx * 0.0075;
        const dPitch = -dy * 0.0052;
        yaw += dYaw;
        pitch = clamp(pitch + dPitch, -1.1, 1.1);
        velYaw = clamp((dYaw / dt) * 0.25, -4.5, 4.5);
        velPitch = clamp((dPitch / dt) * 0.18, -2.5, 2.5);
      }
    });
    const rel = (e) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) lastPinchDist = 0;
      if (ptrs.size === 0) canvas.classList.remove("is-dragging");
    };
    canvas.addEventListener("pointerup", rel);
    canvas.addEventListener("pointercancel", rel);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      camZoom = clamp(camZoom - Math.sign(e.deltaY) * 0.09, 0.62, 1.85);
    }, { passive: false });
  }

  // -------------------------------------------------------------------------
  // Send Flow & Strict Modal Management
  // -------------------------------------------------------------------------
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Promise.resolve(ok);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  if (btnSend) {
    btnSend.addEventListener("click", async () => {
      const url = buildGiftHash(state);
      if (!isDesktop() && navigator.share) {
        try {
          await navigator.share({
            title: "Florist Odyssia — Rangkaian Untukmu",
            text: state.recipient ? `Sebuah buket 3D untuk ${state.recipient}.` : "Sebuah buket 3D khusus untukmu.",
            url,
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      const copied = await copyText(url);
      if (shareUrlField) shareUrlField.value = url;
      setVisible(recipientCardModal, false);
      setVisible(shareSheet, true);
      if (copied) showToast("Tautan buket berhasil disalin");
    });
  }
  if (btnCopyLink) {
    btnCopyLink.addEventListener("click", async () => {
      const ok = await copyText((shareUrlField && shareUrlField.value) || buildGiftHash(state));
      showToast(ok ? "Tautan tersalin ke clipboard" : "Gagal menyalin tautan");
    });
  }
  if (btnPreviewRecipient) {
    btnPreviewRecipient.addEventListener("click", () => {
      setVisible(shareSheet, false);
      enterRecipientMode(normalizeIncomingPayload({
        f: state.flower, wd: state.world, at: state.atmosphere, cp: state.composition,
        ty: state.typo, a: state.audio, r: state.recipient, fr: state.sender, m: state.message,
      }, validFlowerSet, new Set(catalog.atmospheres.map((a) => a.id))));
    });
  }
  if (btnCloseShare) btnCloseShare.addEventListener("click", () => setVisible(shareSheet, false));
  if (shareBackdrop) shareBackdrop.addEventListener("click", () => setVisible(shareSheet, false));

  // -------------------------------------------------------------------------
  // Recipient Mode (Ultra Quality + Clean Unboxing)
  // -------------------------------------------------------------------------
  function enterRecipientMode(cfg) {
    if (!cfg) return;
    state.recipientMode = true;
    state.giftOpened = false;
    state.flower = cfg.flower;
    state.world = cfg.world;
    state.atmosphere = cfg.atmosphere;
    state.composition = cfg.composition;
    state.typo = cfg.typo;
    state.audio = cfg.audio;
    state.recipient = cfg.recipient;
    state.sender = cfg.sender;
    state.message = cfg.message;

    qualityTier = "ultra";
    lowFpsSeconds = 0;
    syncThemeAccent(getAtmosphere(state.atmosphere));
    rebuildFlower();
    updateCanvasCenter(true);

    document.body.classList.add("recipient-mode");
    setVisible(topHeader, false);
    setVisible(curationDock, false);
    setVisible(shareSheet, false);
    setVisible(recipientCardModal, false);
    setVisible(recipientBar, false);

    if (unboxTitle) unboxTitle.textContent = formatRecipientTitle(state.recipient);
    if (unboxSub) unboxSub.textContent = state.sender ? `Dari ${state.sender}` : "Florist Odyssia";
    if (unboxingVeil) unboxingVeil.classList.remove("is-opening");
    setVisible(unboxingVeil, true);

    const fm = getFlowerMeta(state.flower);
    if (recCardRecipient) recCardRecipient.textContent = formatRecipientTitle(state.recipient);
    if (recCardMessage) recCardMessage.textContent = state.message || "Semoga rangkaian cahaya ini membawa ketenangan dan senyuman untukmu hari ini.";
    if (recCardSender) recCardSender.textContent = state.sender ? `— ${state.sender}` : "— Florist Odyssia";
    if (recCardBotanical) recCardBotanical.textContent = fm.latin ? `${fm.name} · ${fm.latin}` : fm.name;
    if (recPaperCard) {
      recPaperCard.classList.remove("typo-serif", "typo-italic", "typo-clean");
      recPaperCard.classList.add(`typo-${state.typo}`);
    }
    audio.currentId = state.audio;
    syncMusicUi();
  }

  function exitRecipientMode() {
    state.recipientMode = false;
    qualityTier = "high";
    document.body.classList.remove("recipient-mode");
    setVisible(unboxingVeil, false);
    setVisible(recipientBar, false);
    setVisible(recipientCardModal, false);
    setVisible(shareSheet, false);
    setVisible(topHeader, true);
    setVisible(curationDock, true);
    updateCanvasCenter(true);
    try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {}
    syncActiveControls();
  }

  if (btnOpenGift) {
    btnOpenGift.addEventListener("click", () => {
      state.giftOpened = true;
      if (unboxingVeil) {
        unboxingVeil.classList.add("is-opening");
        setTimeout(() => setVisible(unboxingVeil, false), 660);
      }
      setVisible(recipientBar, true);
      simTime = 0.5;
      if (audio.muted) audio.toggleMute();
      audio.selectTrack(state.audio, true);
      syncMusicUi();
    });
  }
  if (btnOpenCard) btnOpenCard.addEventListener("click", () => setVisible(recipientCardModal, true));
  if (btnCloseCard) btnCloseCard.addEventListener("click", () => setVisible(recipientCardModal, false));
  if (cardModalBackdrop) cardModalBackdrop.addEventListener("click", () => setVisible(recipientCardModal, false));
  if (btnMakeOwn) btnMakeOwn.addEventListener("click", exitRecipientMode);

  if (btnRecipientAudio) {
    btnRecipientAudio.addEventListener("click", () => {
      if (!audio.started) audio.selectTrack(state.audio, true);
      else audio.toggleMute();
      syncMusicUi();
    });
  }

  if (btnRecipientPhoto) {
    btnRecipientPhoto.addEventListener("click", () => {
      const off = document.createElement("canvas");
      off.width = 1080; off.height = 1920;
      const og = off.getContext("2d", { alpha: false });
      const expZb = createZBuffer(240, 420);
      renderScene(og, 1080, 1920, {
        t: Math.max(simTime, 5.2),
        dt: 0,
        localDpr: 1,
        mob: false,
        tier: QUALITY_TIERS.ultra,
        cx: 540,
        cy: 840,
        zb: expZb,
        beatPulse: 0.15,
        overlayCard: { recipient: state.recipient, sender: state.sender, message: state.message },
      });
      try {
        const url = off.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url; a.download = `Florist-Odyssia-${state.flower}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast("Foto HD 9:16 berhasil disimpan");
      } catch (_) {
        showToast("Gagal menyimpan foto HD");
      }
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setVisible(shareSheet, false);
      setVisible(recipientCardModal, false);
    }
  });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("error", (ev) => console.error("Runtime error:", ev.message || ev.error));
  window.addEventListener("unhandledrejection", (ev) => console.error("Unhandled rejection:", ev.reason));

  // -------------------------------------------------------------------------
  // Main 60 / 90 / 120+ Hz Animation Loop
  // -------------------------------------------------------------------------
  let lastNow = performance.now();
  function frame(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt, 0, 0.05);
    if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;
    simTime += dt;
    if (simTime > 1.8) stepAdaptiveFps(dt, fpsSmooth);

    // Smoothly glide bouquet center when dock opens/closes
    const cLerp = 1 - Math.exp(-8.5 * dt);
    curCxFrac += (targetCxFrac - curCxFrac) * cLerp;
    curCyFrac += (targetCyFrac - curCyFrac) * cLerp;

    // Gentle auto-orbit + pointer inertia
    if (ptrs.size === 0) {
      yaw += 0.34 * dt;
      if (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002) {
        yaw += velYaw * dt;
        pitch = clamp(pitch + velPitch * dt, -1.1, 1.1);
        const damp = Math.exp(-5.0 * dt);
        velYaw *= damp; velPitch *= damp;
      }
    }

    // Occasional shooting star in Sky world
    if (state.world === "sky") {
      shootTimer -= dt;
      if (shootTimer <= 0 && !shootingStar) {
        shootingStar = {
          x: viewW * (0.2 + rng() * 0.6), y: viewH * (0.06 + rng() * 0.22),
          vx: 380 + rng() * 220, vy: 140 + rng() * 120, life: 1.0,
        };
        shootTimer = 4.5 + rng() * 5.0;
      }
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life -= dt * 1.1;
        if (shootingStar.life <= 0) shootingStar = null;
      }
    } else {
      shootingStar = null;
    }

    audio.update(dt);
    renderScene(ctx, viewW, viewH, {
      t: simTime,
      dt,
      localDpr: dpr,
      mob: !isDesktop(),
      tier: QUALITY_TIERS[qualityTier],
      beatPulse: audio.beatPulse,
    });
    requestAnimationFrame(frame);
  }

  // Expose minimal read-only stats hook for verification
  window.__FO_STATE__ = () => ({
    qualityTier,
    dpr,
    world: state.world,
    flower: state.flower,
    atmosphere: state.atmosphere,
    cellsDrawn: lastCellsDrawn,
    fps: Math.round(fpsSmooth),
    recipientMode: state.recipientMode,
  });

  // -------------------------------------------------------------------------
  // Boot: Load presets.json & resolve route
  // -------------------------------------------------------------------------
  async function boot() {
    try {
      const res = await fetch("./presets.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object") {
          if (Array.isArray(data.worlds) && data.worlds.length > 0) catalog.worlds = data.worlds;
          if (Array.isArray(data.collections) && data.collections.length > 0) catalog.collections = data.collections;
          if (Array.isArray(data.atmospheres) && data.atmospheres.length > 0) catalog.atmospheres = data.atmospheres;
          if (Array.isArray(data.flowers) && data.flowers.length > 0) catalog.flowers = data.flowers;
          catalog.rawPresets = data;
        }
      }
    } catch (_) {
      // Fallback catalog remains active on file://
    }

    resize();
    renderCatalogUi();
    const validAtmoIds = new Set(catalog.atmospheres.map((a) => a.id));

    const params = new URLSearchParams(window.location.search);
    const toSlug = (params.get("to") || "").trim();
    const hash = window.location.hash || "";

    if (toSlug && /^[a-z0-9-]{1,48}$/i.test(toSlug) && Object.prototype.hasOwnProperty.call(catalog.rawPresets, toSlug)) {
      const entry = catalog.rawPresets[toSlug];
      if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        enterRecipientMode(normalizeIncomingPayload(entry, validFlowerSet, validAtmoIds));
        lastNow = performance.now();
        requestAnimationFrame(frame);
        return;
      }
    }

    if (hash.startsWith("#g=")) {
      const decoded = decodeGiftPayload(hash.slice(3));
      if (decoded) {
        enterRecipientMode(normalizeIncomingPayload(decoded, validFlowerSet, validAtmoIds));
        lastNow = performance.now();
        requestAnimationFrame(frame);
        return;
      }
      showToast("Tautan hadiah tidak lengkap — membuka atelier");
    }

    // Default clean Editor Mode: zero modals/veils open
    const initialCol = catalog.collections[0];
    if (initialCol) applyCollection(initialCol);
    else rebuildFlower();
    updateCanvasCenter(true);
    lastNow = performance.now();
    requestAnimationFrame(frame);
  }

  boot();
})();
