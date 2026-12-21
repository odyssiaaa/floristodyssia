/**
 * Florist Odyssia — Maison de Sang Interactive 3D Botanical Studio & Digital Gift Atelier
 * Features:
 * - 12 unique 3D flowers, 4 vessels (Single, Velvet Bouquet, Crystal Vase, Gift Box + 5 Add-Ons)
 * - 10 atmospheric themes, 11 color tint palettes, 5 one-click curated presets
 * - 2 360° camera modes (Panoramic Orbit Dunia vs Flower Spin)
 * - Interactive sky (shooting stars & parallax) + flower touch magic (bloom pulse & petals/seeds)
 * - Built-in 9:16 Reels Video Recorder (MediaRecorder + Audio Stream) & Maroon QR Code
 * - 100% Free 7-day temporary gift links (#g=...) + permanent presets.json (?to=slug)
 * - Wax seal break gift opening curtain & collapsible recipient dedication card
 */
(() => {
  "use strict";

  const WHATSAPP_NUMBER = "6281211713200";
  const FREE_LINK_DAYS = 7;
  const FREE_LINK_MS = FREE_LINK_DAYS * 24 * 60 * 60 * 1000;
  const CELL_W = 7;
  const CELL_H = 9;
  const FONT_SPEC = '9px "JetBrains Mono", Consolas, "Courier New", monospace';
  const ASCII_RAMP = ".,:;+*#%@";
  const RAMP_LEN = ASCII_RAMP.length;
  const TAU = Math.PI * 2.0;

  const DEFAULT_CAM_DIST = 7.0;
  const MIN_CAM_DIST = 3.8;
  const MAX_CAM_DIST = 12.6;
  const DEFAULT_PITCH = 0.28;
  const MIN_PITCH = -1.2;
  const MAX_PITCH = 1.2;
  const AUTO_YAW_SPEED = 0.42;
  const CAM_TARGET_Y = -0.25;

  const _ln = Math.hypot(0.62, 0.58, -0.52);
  const LX = 0.62 / _ln, LY = 0.58 / _ln, LZ = -0.52 / _ln;

  const {
    POOL_Y, MAT_PETAL, MAT_PETAL_ALT, MAT_FILAMENT, MAT_TIP, MAT_STEM, MAT_THORN, MAT_LEAF, MAT_EFFECT, MAT_VESSEL, MAT_ADDON, MAT_GOLD,
    FLOWER_META, ARRANGEMENT_META, ADDON_META, THEME_META, COLOR_META, EFFECT_META, CURATED_PRESETS,
    getFlowerMeta, getThemeMeta, getColorMeta, getArrangementMeta, getAddonMeta,
    buildPalettes, buildSceneGeometry,
  } = window.BotanicalLibrary;

  // -------------------------------------------------------------------------
  // State & UTF-8 Base64URL Gift Codec
  // -------------------------------------------------------------------------
  const state = {
    flower: "peony_higanbana",
    arrangement: "single",
    addon: "ring",
    theme: "blood_moon",
    color: "default",
    effect: "blood",
    camMode: "orbit", // "orbit" | "spin"
    recipient: "",
    message: "",
    word: "CRIMSON",
    audio: "unethical",
    giftMode: false,
    permanent: false,
    expiresAt: null,
  };

  function encodeGiftPayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeGiftPayload(str) {
    try {
      const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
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

  const hudTelemetry = document.getElementById("hudTelemetry");
  const activeFlowerPill = document.getElementById("activeFlowerPill");
  const studioDrawer = document.getElementById("studioDrawer");
  const drawerHandle = document.getElementById("drawerHandle");
  const addonSection = document.getElementById("addonSection");

  const btnCamMode = document.getElementById("btnCamMode");
  const camModeLabel = document.getElementById("camModeLabel");
  const btnRecord = document.getElementById("btnRecord");
  const recordLabel = document.getElementById("recordLabel");
  const recBanner = document.getElementById("recBanner");
  const recCountdown = document.getElementById("recCountdown");
  const btnStopRec = document.getElementById("btnStopRec");
  const btnMute = document.getElementById("btnMute");
  const muteLabel = document.getElementById("muteLabel");
  const btnMuteDrawer = document.getElementById("btnMuteDrawer");
  const btnPause = document.getElementById("btnPause");
  const pauseLabel = document.getElementById("pauseLabel");
  const btnReset = document.getElementById("btnReset");
  const btnSave = document.getElementById("btnSave");
  const btnToggleUI = document.getElementById("btnToggleUI");
  const btnShowUI = document.getElementById("btnShowUI");

  const dedicationCard = document.getElementById("dedicationCard");
  const btnCollapseMsg = document.getElementById("btnCollapseMsg");
  const giftBadge = document.getElementById("giftBadge");
  const dedicationName = document.getElementById("dedicationName");
  const dedicationMsg = document.getElementById("dedicationMsg");

  const inputRecipient = document.getElementById("inputRecipient");
  const inputMessage = document.getElementById("inputMessage");
  const inputWord = document.getElementById("inputWord");
  const btnUploadAudio = document.getElementById("btnUploadAudio");
  const audioInput = document.getElementById("audioInput");
  const shareUrlInput = document.getElementById("shareUrlInput");
  const btnCopyLink = document.getElementById("btnCopyLink");
  const btnShareWA = document.getElementById("btnShareWA");
  const btnPreviewGift = document.getElementById("btnPreviewGift");
  const btnDownloadQR = document.getElementById("btnDownloadQR");
  const btnVipWA = document.getElementById("btnVipWA");
  const btnExpiredVipWA = document.getElementById("btnExpiredVipWA");

  const giftCurtain = document.getElementById("giftCurtain");
  const giftRecipientSpan = document.getElementById("giftRecipientSpan");
  const giftCurtainMeta = document.getElementById("giftCurtainMeta");
  const btnWaxSeal = document.getElementById("btnWaxSeal");
  const expiredCurtain = document.getElementById("expiredCurtain");
  const btnCreateNew = document.getElementById("btnCreateNew");
  const toastEl = document.getElementById("toast");

  let toastTimer = 0;
  function showToast(msg, dur = 2.4) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    toastTimer = dur;
  }

  const audio = new window.AudioStudio.AudioStudio();

  // -------------------------------------------------------------------------
  // Offscreen Theme Assets & 3D Spherical Sky Dome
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
    const r = 56, half = Math.round(r * 4.5), size = half * 2;
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const octx = c.getContext("2d");

    if (tm.orbType === "ring") {
      const g = octx.createRadialGradient(half, half, r * 0.7, half, half, half * 0.9);
      g.addColorStop(0.0, "rgba(0,229,255,0.24)");
      g.addColorStop(0.45, "rgba(255,30,86,0.14)");
      g.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g; octx.fillRect(0, 0, size, size);
      octx.strokeStyle = "rgba(0,229,255,0.92)"; octx.lineWidth = 2.5;
      octx.beginPath(); octx.arc(half, half, r, 0, TAU); octx.stroke();
      octx.strokeStyle = "rgba(255,30,86,0.78)"; octx.lineWidth = 1.5;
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
      octx.strokeStyle = "rgba(255,82,108,0.95)"; octx.lineWidth = 2.2;
      octx.beginPath(); octx.arc(half, half, r * 0.98, 0, TAU); octx.stroke();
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
  let flower = buildSceneGeometry(state.flower, state.arrangement, state.addon);

  function rebuildThemeAssets() {
    currentTheme = getThemeMeta(state.theme);
    orbCanvas = buildOrbTexture(currentTheme);
    pulseCanvas = buildSparkCanvas(320, currentTheme.haloColor, 0.45);
    mistMoonCanvas = buildMistCanvas(420, 180, currentTheme.mistAlpha, currentTheme.mistRgb, 1.1, true);
    mistFloorCanvas = buildMistCanvas(1280, 128, currentTheme.mistAlpha, currentTheme.mistRgb, 2.7, false);
    const fm = getFlowerMeta(state.flower), cm = getColorMeta(state.color);
    const sparkRgb = cm && cm.stops ? cm.stops[3][1] : fm.tipStops[fm.tipStops.length - 1][1];
    sparkCanvas = buildSparkCanvas(18, sparkRgb, 0.72);
    glintCanvas = buildSparkCanvas(22, currentTheme.poolStops[2][1], 0.80);
    palettes = buildPalettes(state.flower, state.color, state.theme, state.arrangement, state.addon);
    palMax = palettes.map((p) => p.length - 1);
  }
  rebuildThemeAssets();

  // 3D Spherical Sky Dome Stars for panoramic 360° orbit camera
  const rngAtmos = mulberry32(2026);
  const skyStars = Array.from({ length: 180 }, () => ({
    theta: rngAtmos() * TAU,               // azimuth around full 360°
    phi: -0.08 + rngAtmos() * 0.78,        // elevation from horizon up
    phase: rngAtmos() * TAU,
    speed: 0.9 + rngAtmos() * 1.9,
    ch: rngAtmos() > 0.88 ? "*" : rngAtmos() > 0.62 ? "+" : ".",
  }));
  const shootingStars = [];
  const magicPetals = []; // Spawned on flower touch!
  let bloomPulse = 0;

  const isMobile = () => window.innerWidth <= 820;
  const ambient = Array.from({ length: 44 }, (_, i) => {
    const fg = i >= 26;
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
  for (let ri = 0; ri < 14; ri++) {
    const rn = (ri + 0.5) / 14, cnt = Math.max(12, Math.round(12 + 44 * rn));
    for (let j = 0; j < cnt; j++) {
      const ang = (TAU * j) / cnt + (poolRng() * 0.14 - 0.07);
      const rw = 1.0 + 0.14 * Math.sin(ang * 3 + 0.6) + 0.08 * Math.cos(ang * 5 - 0.8);
      poolUx.push(Math.cos(ang) * rn * rw); poolUz.push(Math.sin(ang) * rn * rw); poolRn.push(rn);
    }
  }
  const RING_SEGS = 34;
  const ringCos = Float32Array.from({ length: RING_SEGS }, (_, k) => Math.cos((TAU * k) / RING_SEGS));
  const ringSin = Float32Array.from({ length: RING_SEGS }, (_, k) => Math.sin((TAU * k) / RING_SEGS));
  let drips = [], ripples = [], petalDrops = [], dripCooldown = 0, poolBonus = 0;

  function resetEffects() { drips = []; ripples = []; petalDrops = []; magicPetals.length = 0; dripCooldown = 0; poolBonus = 0; bloomPulse = 0; }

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

  function updateEffects(t, dt, anchor) {
    bloomPulse = Math.max(0, bloomPulse - dt * 1.4);
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.35;
      if (s.life <= 0) shootingStars.splice(i, 1);
    }
    for (let i = magicPetals.length - 1; i >= 0; i--) {
      const p = magicPetals[i];
      p.phase += dt * 2.4;
      p.x += (p.vx + Math.sin(p.phase) * 0.35) * dt;
      p.y += (p.vy - (p.wish ? -0.15 : 0.38)) * dt;
      p.z += (p.vz + Math.cos(p.phase) * 0.25) * dt;
      p.life -= dt * 0.32;
      if (p.life <= 0) magicPetals.splice(i, 1);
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
    if (state.arrangement === "gift_box") return; // Keep gift box clean from drips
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
  // Viewport & O(N) TypedArray Z-Buffer
  // -------------------------------------------------------------------------
  let viewW = window.innerWidth, viewH = window.innerHeight;
  let cols = 100, rows = 80, gridOx = 0, gridOy = 0;
  let cellInvZ, cellStamp, cellMat, cellRim, cellAo, cellNx, cellNy, cellNz, cellOv, cellSpark, occList;
  let occCount = 0, frameStamp = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr); canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.max(40, Math.floor(viewW / CELL_W));
    rows = Math.max(30, Math.floor(viewH / CELL_H));
    gridOx = Math.floor((viewW - cols * CELL_W) / 2);
    gridOy = Math.floor((viewH - rows * CELL_H) / 2);
    const need = cols * rows;
    if (!cellStamp || need > cellStamp.length) {
      cellInvZ = new Float32Array(need); cellStamp = new Int32Array(need); cellMat = new Uint8Array(need);
      cellRim = new Float32Array(need); cellAo = new Float32Array(need);
      cellNx = new Float32Array(need); cellNy = new Float32Array(need); cellNz = new Float32Array(need);
      cellOv = new Array(need); cellSpark = new Uint8Array(need); occList = new Int32Array(need);
    }
    cellStamp.fill(0); frameStamp = 0;
  }
  resize();
  window.addEventListener("resize", resize);

  // Camera & Recording State
  let simTime = 0, autoYaw = 0, userYaw = 0, pitch = DEFAULT_PITCH, camDist = DEFAULT_CAM_DIST;
  let paused = false, uiHidden = false, dragging = false;
  let lastPtrX = 0, lastPtrY = 0, downPtrX = 0, downPtrY = 0, pinchDist = null;
  let fpsSmooth = 60.0, curFov = 860, curCx = 500, curCy = 400, curCxFrac = 0.37;
  const rotM = new Float32Array(9);

  function plotPoint(wx, wy, wz, nx, ny, nz, m, r, a, ovCh, spark) {
    const sy = wy - CAM_TARGET_Y;
    const rx = rotM[0] * wx + rotM[1] * sy + rotM[2] * wz;
    const ry = rotM[3] * wx + rotM[4] * sy + rotM[5] * wz;
    const rz = rotM[6] * wx + rotM[7] * sy + rotM[8] * wz;
    const zCam = camDist + rz;
    if (zCam <= 0.55) return;
    const invZ = 1.0 / zCam, sc = curFov * invZ;
    const gx = Math.round((curCx + rx * sc - gridOx - CELL_W * 0.5) / CELL_W);
    const gy = Math.round((curCy - ry * sc - gridOy - CELL_H * 0.5) / CELL_H);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
    const idx = gy * cols + gx;
    if (cellStamp[idx] === frameStamp) {
      if (invZ <= cellInvZ[idx]) return;
    } else {
      cellStamp[idx] = frameStamp; occList[occCount++] = idx;
    }
    cellInvZ[idx] = invZ; cellMat[idx] = m; cellRim[idx] = r; cellAo[idx] = a;
    cellNx[idx] = rotM[0] * nx + rotM[1] * ny + rotM[2] * nz;
    cellNy[idx] = rotM[3] * nx + rotM[4] * ny + rotM[5] * nz;
    cellNz[idx] = rotM[6] * nx + rotM[7] * ny + rotM[8] * nz;
    cellOv[idx] = ovCh; cellSpark[idx] = spark ? 1 : 0;
  }

  // -------------------------------------------------------------------------
  // Studio Controls UI & QR / Share Builders
  // -------------------------------------------------------------------------
  function applyPreset(pr) {
    state.flower = pr.flower; state.arrangement = pr.arrangement; state.addon = pr.addon;
    state.theme = pr.theme; state.color = pr.color; state.effect = pr.effect;
    state.camMode = pr.camMode; state.word = pr.word; state.audio = pr.audio;
    inputWord.value = pr.word; inputWord.dataset.dirty = "";
    rebuildGeometry();
    rebuildThemeAssets();
    resetEffects();
    audio.selectTrack(pr.audio, audio.started);
    syncActiveUI();
    updateShareOutputs();
    showToast(`Preset "${pr.label}" diterapkan`);
  }

  function rebuildGeometry() {
    flower = buildSceneGeometry(state.flower, state.arrangement, state.addon);
  }

  function renderStudioControls() {
    const presetStrip = document.getElementById("presetStrip");
    presetStrip.innerHTML = "";
    CURATED_PRESETS.forEach((pr) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "preset-chip"; b.textContent = pr.label;
      b.addEventListener("click", () => applyPreset(pr));
      presetStrip.appendChild(b);
    });

    const flowerGrid = document.getElementById("flowerGrid");
    flowerGrid.innerHTML = "";
    FLOWER_META.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "flower-card"; btn.dataset.flower = f.id;
      btn.innerHTML = `<svg viewBox="0 0 24 24">${f.svg}</svg><div><div class="f-name">${f.short}</div><div class="f-desc">${f.desc}</div></div>`;
      btn.addEventListener("click", () => {
        state.flower = f.id;
        if (!inputWord.dataset.dirty) { state.word = f.defaultWord; inputWord.value = f.defaultWord; }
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
      btn.innerHTML = `<span class="orb-dot" style="background:${c.swatch}"></span><span>${c.name.split(" ")[0]}</span>`;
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
      btn.innerHTML = `<span class="theme-swatch" style="background:${th.swatch}"></span><span class="theme-name">${th.name}</span>`;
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
      btn.innerHTML = `<div><div class="t-name">${tr.name}</div><div class="t-sub">${tr.subtitle}</div></div><span class="t-dot"></span>`;
      btn.addEventListener("click", () => {
        state.audio = tr.id; audio.selectTrack(tr.id, true); syncActiveUI(); updateShareOutputs();
        showToast(`Memutar: ${tr.name}`);
      });
      trackList.appendChild(btn);
    });
  }

  function syncActiveUI() {
    activeFlowerPill.textContent = getFlowerMeta(state.flower).short;
    document.querySelectorAll("[data-flower]").forEach((el) => el.classList.toggle("active", el.dataset.flower === state.flower));
    document.querySelectorAll("[data-arr]").forEach((el) => el.classList.toggle("active", el.dataset.arr === state.arrangement));
    document.querySelectorAll("[data-addon]").forEach((el) => el.classList.toggle("active", el.dataset.addon === state.addon));
    addonSection.classList.toggle("hidden", state.arrangement !== "gift_box");
    document.querySelectorAll("[data-color]").forEach((el) => el.classList.toggle("active", el.dataset.color === state.color));
    document.querySelectorAll("[data-effect]").forEach((el) => el.classList.toggle("active", el.dataset.effect === state.effect));
    document.querySelectorAll("[data-theme]").forEach((el) => el.classList.toggle("active", el.dataset.theme === state.theme));
    document.querySelectorAll("[data-track]").forEach((el) => el.classList.toggle("active", el.dataset.track === state.audio));

    camModeLabel.textContent = state.camMode === "orbit" ? "Orbit 360°" : "Putar Bunga";
    muteLabel.textContent = audio.muted ? "Muted" : "Audio";
    btnMute.classList.toggle("active", audio.muted);
    btnMuteDrawer.textContent = audio.muted ? "Unmute" : "Mute";
    updateDedicationCard();
  }

  function updateDedicationCard() {
    const hasRec = state.recipient.trim().length > 0;
    const hasMsg = state.message.trim().length > 0;
    if (!hasRec && !hasMsg && !state.giftMode) {
      dedicationCard.classList.add("hidden");
      return;
    }
    dedicationCard.classList.remove("hidden");
    dedicationName.textContent = hasRec ? state.recipient : "";
    dedicationMsg.textContent = hasMsg ? state.message : "";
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

  function updateCountdownBadge() {
    if (!state.giftMode) return;
    if (state.permanent) { giftBadge.textContent = "✦ Tautan Permanen"; return; }
    if (state.expiresAt) {
      const rem = state.expiresAt - Date.now();
      if (rem <= 0) { showExpiredScreen(); return; }
      giftBadge.textContent = `◷ ${formatRemaining(rem)}`;
    }
  }

  function buildShareUrl() {
    const payload = {
      f: state.flower, ar: state.arrangement, ad: state.addon, t: state.theme,
      c: state.color, e: state.effect, cam: state.camMode,
      r: state.recipient.trim(), m: state.message.trim(),
      w: (state.word || "CRIMSON").trim().toUpperCase(),
      a: state.audio === "custom" ? "unethical" : state.audio,
      x: Date.now() + FREE_LINK_MS,
    };
    const base = window.location.origin === "null"
      ? window.location.href.split("#")[0].split("?")[0]
      : `${window.location.origin}${window.location.pathname}`;
    return `${base}#g=${encodeGiftPayload(payload)}`;
  }

  function buildVipWhatsAppUrl() {
    const fm = getFlowerMeta(state.flower), ar = getArrangementMeta(state.arrangement);
    const ad = getAddonMeta(state.addon), tm = getThemeMeta(state.theme), cm = getColorMeta(state.color);
    const lines = [
      "Halo Florist Odyssia! Saya tertarik request *Custom / Link Permanen* (mulai di bawah Rp10.000):",
      `• Bunga: ${fm.name}`,
      `• Wadah: ${ar.name}${state.arrangement === "gift_box" ? ` (+ ${ad.name})` : ""}`,
      `• Tema: ${tm.name}`,
      `• Warna: ${cm.name}`,
      `• Penerima: ${state.recipient.trim() || "(belum diisi)"}`,
      `• Teks Kelopak: ${(state.word || "CRIMSON").trim().toUpperCase()}`,
      `• Lagu: ${audio.getTrackLabel()}`,
      "Boleh diskusi request custom/permanennya ya?",
    ];
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function updateShareOutputs() {
    const url = buildShareUrl();
    shareUrlInput.value = url;
    const vipUrl = buildVipWhatsAppUrl();
    btnVipWA.href = vipUrl;
    btnExpiredVipWA.href = vipUrl;
    if (window.MiniQR && qrCanvas) {
      try {
        window.MiniQR.renderToCanvas(qrCanvas, url, { size: 220, fg: "#4A0A1A", bg: "#FBF3F4", accent: "#8A122C" });
      } catch (_) {}
    }
  }

  // Tab & Drawer Wiring
  document.querySelectorAll(".seg-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".seg-tab").forEach((el) => {
        const on = el.dataset.tab === target;
        el.classList.toggle("active", on); el.setAttribute("aria-selected", String(on));
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === target));
      if (target === "share") updateShareOutputs();
    });
  });
  drawerHandle.addEventListener("click", () => studioDrawer.classList.toggle("sheet-collapsed"));
  btnCollapseMsg.addEventListener("click", () => {
    const c = dedicationCard.classList.toggle("collapsed");
    btnCollapseMsg.textContent = c ? "Pesan" : "Lipat";
  });

  inputRecipient.addEventListener("input", () => { state.recipient = inputRecipient.value; updateDedicationCard(); updateShareOutputs(); });
  inputMessage.addEventListener("input", () => { state.message = inputMessage.value; updateDedicationCard(); updateShareOutputs(); });
  inputWord.addEventListener("input", () => {
    inputWord.dataset.dirty = "1";
    state.word = inputWord.value.trim().toUpperCase() || "CRIMSON";
    updateShareOutputs();
  });

  btnUploadAudio.addEventListener("click", () => audioInput.click());
  audioInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) { state.audio = "custom"; audio.loadFile(file); syncActiveUI(); showToast(`Memutar: ${file.name}`); }
    audioInput.value = "";
  });

  btnCopyLink.addEventListener("click", async () => {
    const url = buildShareUrl(); shareUrlInput.value = url;
    try { await navigator.clipboard.writeText(url); showToast("Tautan 7 hari disalin"); }
    catch (_) { shareUrlInput.select(); document.execCommand("copy"); showToast("Tautan disalin"); }
  });
  btnShareWA.addEventListener("click", () => {
    const url = buildShareUrl();
    const text = `Florist Odyssia — Sebuah bunga 3D khusus telah dikirim untuk ${state.recipient.trim() || "Kamu"} ✨\nBuka di sini (aktif 7 hari): ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  });
  btnDownloadQR.addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = qrCanvas.toDataURL("image/png");
    a.download = `florist_odyssia_qr_${state.flower}.png`;
    a.click();
    showToast("QR Code diunduh");
  });
  btnPreviewGift.addEventListener("click", () => {
    state.giftMode = true; state.permanent = false; state.expiresAt = Date.now() + FREE_LINK_MS;
    openGiftCurtain();
  });

  // Wax Seal Opening & Expired Curtain
  function openGiftCurtain() {
    document.body.classList.add("gift-mode");
    btnWaxSeal.classList.remove("breaking");
    giftRecipientSpan.textContent = state.recipient.trim() || "Kamu";
    giftCurtainMeta.textContent = state.permanent ? "✦ Tautan Permanen — Aktif Selamanya" : `◷ ${formatRemaining(state.expiresAt - Date.now())}`;
    giftCurtain.classList.remove("hidden");
    updateDedicationCard();
  }
  function showExpiredScreen() {
    document.body.classList.add("gift-mode");
    giftCurtain.classList.add("hidden");
    expiredCurtain.classList.remove("hidden");
    updateShareOutputs();
  }
  btnWaxSeal.addEventListener("click", () => {
    if (btnWaxSeal.classList.contains("breaking")) return;
    btnWaxSeal.classList.add("breaking");
    audio.selectTrack(state.audio, true);
    setTimeout(() => {
      giftCurtain.classList.add("hidden");
      resetScene();
    }, 560);
  });
  btnCreateNew.addEventListener("click", () => {
    expiredCurtain.classList.add("hidden");
    document.body.classList.remove("gift-mode");
    state.giftMode = false; state.permanent = false; state.expiresAt = null;
    if (window.history && window.history.replaceState) window.history.replaceState({}, "", window.location.pathname);
    syncActiveUI(); resetScene();
  });

  // Top Controls & Keyboard
  function toggleCamMode() {
    state.camMode = state.camMode === "orbit" ? "spin" : "orbit";
    syncActiveUI(); updateShareOutputs();
    showToast(state.camMode === "orbit" ? "Mode Kamera: Orbit Dunia 360°" : "Mode Kamera: Putar Bunga");
  }
  function toggleMute() {
    if (!audio.started) audio.selectTrack(state.audio, true);
    else audio.toggleMute();
    syncActiveUI(); showToast(audio.muted ? "Audio dimatikan" : "Audio aktif");
  }
  function togglePause() {
    paused = !paused; audio.setPaused(paused);
    pauseLabel.textContent = paused ? "Resume" : "Pause";
    btnPause.classList.toggle("active", paused);
  }
  function toggleUI() {
    uiHidden = !uiHidden;
    document.body.classList.toggle("ui-hidden", uiHidden);
  }
  function resetScene() {
    simTime = 0; autoYaw = 0; userYaw = 0; pitch = DEFAULT_PITCH; camDist = DEFAULT_CAM_DIST;
    paused = false; pauseLabel.textContent = "Pause"; btnPause.classList.remove("active");
    resetEffects();
  }
  function savePng() {
    let dataUrl;
    if (!uiHidden && !state.giftMode) {
      const exp = document.createElement("canvas");
      exp.width = canvas.width;
      exp.height = canvas.height;
      const ectx = exp.getContext("2d");
      ectx.drawImage(canvas, 0, 0);
      const scaleX = canvas.width / Math.max(1, viewW);
      const scaleY = canvas.height / Math.max(1, viewH);
      ectx.save();
      ectx.scale(scaleX, scaleY);
      drawWatermark(ectx, viewW, viewH, false);
      ectx.restore();
      dataUrl = exp.toDataURL("image/png");
    } else {
      dataUrl = canvas.toDataURL("image/png");
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `florist_odyssia_${state.flower}_${Date.now()}.png`;
    a.click(); showToast("Gambar PNG disimpan");
  }

  btnCamMode.addEventListener("click", toggleCamMode);
  btnMute.addEventListener("click", toggleMute);
  btnMuteDrawer.addEventListener("click", toggleMute);
  btnPause.addEventListener("click", togglePause);
  btnReset.addEventListener("click", resetScene);
  btnSave.addEventListener("click", savePng);
  btnToggleUI.addEventListener("click", toggleUI);
  btnShowUI.addEventListener("click", toggleUI);

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "Space") { e.preventDefault(); togglePause(); }
    else if (e.key === "r" || e.key === "R") resetScene();
    else if (e.key === "s" || e.key === "S") savePng();
    else if (e.key === "m" || e.key === "M") toggleMute();
    else if (e.key === "h" || e.key === "H") toggleUI();
    else if (e.key === "o" || e.key === "O") audioInput.click();
  });

  // -------------------------------------------------------------------------
  // Built-in 9:16 Reels Video Recorder (MediaRecorder + Audio Stream)
  // -------------------------------------------------------------------------
  let mediaRecorder = null;
  let recCanvas = null, recCtx = null, recChunks = [], recTimer = null, recRemain = 0, prevHidden = false;

  function stopRecording() {
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    recBanner.classList.add("hidden");
    btnRecord.classList.remove("recording");
    recordLabel.textContent = "Rekam 10s";
    if (!prevHidden) { uiHidden = false; document.body.classList.remove("ui-hidden"); }
  }

  function startRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") { stopRecording(); return; }
    if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
      showToast("Browser belum mendukung perekaman video");
      return;
    }
    recCanvas = document.createElement("canvas");
    recCanvas.width = 720; recCanvas.height = 1280;
    recCtx = recCanvas.getContext("2d");

    prevHidden = uiHidden;
    uiHidden = true; document.body.classList.add("ui-hidden");
    if (!audio.started) audio.selectTrack(state.audio, true);
    simTime = Math.max(simTime, 2.5);

    const stream = recCanvas.captureStream(60);
    const aStream = audio.getAudioStream();
    if (aStream) aStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));

    const mimeTypes = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const chosen = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    recChunks = [];
    try {
      mediaRecorder = chosen ? new MediaRecorder(stream, { mimeType: chosen, videoBitsPerSecond: 4500000 }) : new MediaRecorder(stream);
    } catch (_) {
      showToast("Gagal memulai perekaman");
      if (!prevHidden) { uiHidden = false; document.body.classList.remove("ui-hidden"); }
      return;
    }
    mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const ext = chosen.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(recChunks, { type: chosen || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `florist_odyssia_reels_${Date.now()}.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Video 9:16 (.${ext}) berhasil diunduh!`);
      recCanvas = null; recCtx = null;
    };

    mediaRecorder.start();
    recRemain = 10;
    recCountdown.textContent = `REC 9:16 · ${recRemain}s`;
    recBanner.classList.remove("hidden");
    btnRecord.classList.add("recording");
    recordLabel.textContent = "REC...";
    recTimer = setInterval(() => {
      recRemain--;
      recCountdown.textContent = `REC 9:16 · ${Math.max(0, recRemain)}s`;
      if (recRemain <= 0) stopRecording();
    }, 1000);
  }
  btnRecord.addEventListener("click", startRecording);
  btnStopRec.addEventListener("click", stopRecording);

  // -------------------------------------------------------------------------
  // Pointer Interaction: Natural Drag/Pinch + Sky & Flower Touch Magic
  // -------------------------------------------------------------------------
  function handleTap(x, y) {
    const distToFlower = Math.hypot(x - curCx, y - (curCy - 20));
    if (distToFlower < Math.min(viewW, viewH) * 0.24) {
      spawnFlowerMagic();
    } else {
      spawnShootingStar(x, y);
    }
  }

  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    dragging = true; downPtrX = lastPtrX = e.clientX; downPtrY = lastPtrY = e.clientY;
    canvas.classList.add("dragging");
  });
  window.addEventListener("mousemove", (e) => {
    parallaxX = (e.clientX / viewW - 0.5) * 2;
    parallaxY = (e.clientY / viewH - 0.5) * 2;
    if (!dragging) return;
    const dx = e.clientX - lastPtrX, dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX; lastPtrY = e.clientY;
    userYaw -= dx * 0.008;
    pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
  });
  window.addEventListener("mouseup", (e) => {
    if (dragging && Math.hypot(e.clientX - downPtrX, e.clientY - downPtrY) < 6) {
      handleTap(e.clientX, e.clientY);
    }
    dragging = false; canvas.classList.remove("dragging");
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    camDist = clamp(camDist + (e.deltaY > 0 ? 0.42 : -0.42), MIN_CAM_DIST, MAX_CAM_DIST);
  }, { passive: false });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      dragging = true;
      downPtrX = lastPtrX = e.touches[0].clientX;
      downPtrY = lastPtrY = e.touches[0].clientY;
      pinchDist = null;
    } else if (e.touches.length === 2) {
      dragging = false;
      pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - lastPtrX, dy = e.touches[0].clientY - lastPtrY;
      lastPtrX = e.touches[0].clientX; lastPtrY = e.touches[0].clientY;
      parallaxX = (e.touches[0].clientX / viewW - 0.5) * 2;
      parallaxY = (e.touches[0].clientY / viewH - 0.5) * 2;
      userYaw -= dx * 0.009;
      pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
    } else if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist !== null) camDist = clamp(camDist - (d - pinchDist) * 0.015, MIN_CAM_DIST, MAX_CAM_DIST);
      pinchDist = d;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => {
    if (dragging && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      if (Math.hypot(t.clientX - downPtrX, t.clientY - downPtrY) < 8) handleTap(t.clientX, t.clientY);
    }
    dragging = false; pinchDist = null;
  });

  // -------------------------------------------------------------------------
  // Boot Routes: ?to=<slug> (Permanent) or #g=<payload> (7-Day Temporary)
  // -------------------------------------------------------------------------
  function applyGiftConfig(cfg, isPermanent, expiresAt) {
    state.flower = cfg.flower || cfg.f || state.flower;
    state.arrangement = cfg.arrangement || cfg.ar || "single";
    state.addon = cfg.addon || cfg.ad || "ring";
    state.theme = cfg.theme || cfg.t || state.theme;
    state.color = cfg.color || cfg.c || "default";
    state.effect = cfg.effect || cfg.e || "blood";
    state.camMode = cfg.camMode || cfg.cam || "orbit";
    state.recipient = cfg.recipient ?? cfg.r ?? "";
    state.message = cfg.message ?? cfg.m ?? "";
    state.word = (cfg.word || cfg.w || "CRIMSON").toUpperCase();
    state.audio = cfg.audio || cfg.a || "unethical";

    inputRecipient.value = state.recipient;
    inputMessage.value = state.message;
    inputWord.value = state.word;
    rebuildGeometry(); rebuildThemeAssets(); resetEffects();
    audio.selectTrack(state.audio, false);

    state.giftMode = true; state.permanent = Boolean(isPermanent); state.expiresAt = expiresAt || null;
    syncActiveUI(); updateShareOutputs();
    if (!state.permanent && state.expiresAt && Date.now() > state.expiresAt) showExpiredScreen();
    else openGiftCurtain();
  }

  async function initRoutes() {
    renderStudioControls();
    inputWord.value = state.word;
    syncActiveUI();
    updateShareOutputs();

    const params = new URLSearchParams(window.location.search);
    const toSlug = params.get("to");
    if (toSlug) {
      try {
        const res = await fetch("./presets.json", { cache: "no-store" });
        if (res.ok) {
          const presets = await res.json();
          if (presets && presets[toSlug]) { applyGiftConfig(presets[toSlug], true, null); return; }
        }
      } catch (_) {}
      showToast(`Preset "${toSlug}" tidak ditemukan`);
      return;
    }
    const hash = window.location.hash || "";
    if (hash.startsWith("#g=")) {
      const dec = decodeGiftPayload(hash.slice(3));
      if (dec) applyGiftConfig(dec, false, dec.x || null);
    }
  }
  initRoutes();

  // -------------------------------------------------------------------------
  // Drawing Helpers (Watermark, Visualizer, Ambient DoF, Shooting Stars)
  // -------------------------------------------------------------------------
  function drawWatermark(tCtx, w, h, centerX = false) {
    tCtx.save();
    tCtx.textAlign = centerX ? "center" : "left";
    tCtx.textBaseline = "bottom";
    const x = centerX ? w * 0.5 : 24;
    const y = h - (centerX ? 46 : 40);
    tCtx.fillStyle = "rgba(248, 236, 238, 0.52)";
    tCtx.font = 'italic 500 17px "Cormorant Garamond", Georgia, serif';
    tCtx.fillText("Florist Odyssia", x, y);
    tCtx.fillStyle = "rgba(196, 155, 163, 0.42)";
    tCtx.font = '500 8.5px "JetBrains Mono", Consolas, monospace';
    tCtx.fillText("MAISON DE SANG · BOTANICAL ATELIER", x, y + 12);
    tCtx.restore();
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

  function drawAmbient(wantFg, maxCount) {
    const pt = currentTheme.particleType;
    ctx.save();
    for (let i = 0; i < Math.min(ambient.length, maxCount); i++) {
      const p = ambient[i];
      if (p.fg !== wantFg) continue;
      const x = p.x * viewW + parallaxX * (wantFg ? -24 : -10);
      const y = p.y * viewH + parallaxY * (wantFg ? -14 : -6);
      if (pt === "bokeh") {
        ctx.fillStyle = wantFg ? "rgba(255,212,118,0.22)" : "rgba(255,180,82,0.12)";
        ctx.beginPath(); ctx.arc(x, y, p.size * 2.1, 0, TAU); ctx.fill();
      } else if (pt === "firefly") {
        const tw = 0.45 + 0.55 * Math.sin(p.phase * 2.5);
        ctx.fillStyle = `rgba(255,232,148,${(wantFg ? 0.78 : 0.4) * tw})`;
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.55, 0, TAU); ctx.fill();
      } else if (pt === "neon") {
        ctx.fillStyle = (i & 1) ? "rgba(0,229,255,0.75)" : "rgba(255,30,86,0.75)";
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.5, 0, TAU); ctx.fill();
      } else if (p.isPetal && (pt === "sakura" || pt === "violet_petal" || pt === "ember")) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.phase * 0.65);
        ctx.fillStyle = pt === "sakura"
          ? (wantFg ? "rgba(255,192,212,0.82)" : "rgba(220,148,176,0.45)")
          : pt === "violet_petal"
            ? (wantFg ? "rgba(198,128,255,0.78)" : "rgba(128,68,188,0.45)")
            : (wantFg ? "rgba(192,18,38,0.80)" : "rgba(118,10,24,0.46)");
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, TAU); ctx.fill(); ctx.restore();
      } else {
        ctx.fillStyle = pt === "gold_dust"
          ? (wantFg ? "rgba(255,204,124,0.75)" : "rgba(202,138,78,0.4)")
          : (wantFg ? "rgba(255,46,78,0.80)" : "rgba(148,20,38,0.46)");
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.46, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Main Adaptive 60 / 90 / 120+ Hz Animation Loop
  // -------------------------------------------------------------------------
  let lastNow = performance.now(), hudAccum = 0;

  function frame(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt, 0, 0.05);
    if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;

    const mob = isMobile();
    const ambMax = mob ? 28 : ambient.length;

    if (!paused) {
      simTime += dt;
      if (!dragging) autoYaw += AUTO_YAW_SPEED * dt;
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
    }

    audio.update(dt);
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove("visible"); }

    const t = simTime;
    const fState = flower.update(t);
    if (!paused) updateEffects(t, dt, flower.dripWorld);

    // Responsive auto-fit framing for portrait, landscape, tablet, desktop
    const centered = uiHidden || state.giftMode || mob;
    const targetFrac = centered ? 0.50 : 0.36;
    curCxFrac += (targetFrac - curCxFrac) * Math.min(1, dt * 7);
    const scaleFit = Math.min(viewW / 1280, viewH / 800) * flower.camScale;
    curFov = 860 * Math.max(0.52, scaleFit * (mob ? 0.88 : 1.02));
    curCx = viewW * curCxFrac;
    curCy = mob && !uiHidden && !state.giftMode ? viewH * 0.35 : viewH * 0.52;

    const totalYaw = autoYaw + userYaw;
    buildRotMatrix(pitch, totalYaw, Math.sin(t * 1.1) * 0.032 * smoothstep(1.1, 3.0, t), rotM);

    // O(N) Z-buffer Pass
    frameStamp++;
    if (frameStamp > 0x7ffffff0) { cellStamp.fill(0); frameStamp = 1; }
    occCount = 0;

    if (fState.stemEase > 0.005) {
      const fol = flower.foliage, fullG = t >= 3.15;
      for (let i = 0; i < fol.count; i++) {
        const k = i * 3;
        let px, py, pz;
        if (fullG) { px = fol.pts[k] + fState.swayX * fol.spow[i]; py = fol.pts[k + 1]; pz = fol.pts[k + 2] + fState.swayZ * fol.spow[i]; }
        else {
          const g = smoothstep(fol.g0[i], fol.g1[i], t);
          if (g <= 0.02) continue;
          const pvx = fol.piv[k], pvy = fol.piv[k + 1], pvz = fol.piv[k + 2];
          px = pvx + (fol.pts[k] - pvx) * g + fState.swayX * fol.spow[i];
          py = pvy + (fol.pts[k + 1] - pvy) * g;
          pz = pvz + (fol.pts[k + 2] - pvz) * g + fState.swayZ * fol.spow[i];
        }
        plotPoint(px, py, pz, fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], fol.mat[i], fol.rim[i], fol.ao[i], fol.ov[i], fol.mat[i] === MAT_GOLD);
      }
      // Animated hinged Luxury Gift Box Lid
      if (flower.hasLid) {
        const lid = flower.lid, hy = -1.10, hz = -1.11;
        const cL = Math.cos(fState.lidOpenAngle), sL = Math.sin(fState.lidOpenAngle);
        for (let i = 0; i < lid.count; i++) {
          const k = i * 3;
          const dy = lid.pts[k + 1] - hy, dz = lid.pts[k + 2] - hz;
          const ry = dy * cL - dz * sL + hy, rz = dy * sL + dz * cL + hz;
          const nry = lid.nrm[k + 1] * cL - lid.nrm[k + 2] * sL;
          const nrz = lid.nrm[k + 1] * sL + lid.nrm[k + 2] * cL;
          plotPoint(lid.pts[k], ry, rz, lid.nrm[k], nry, nrz, lid.mat[i], lid.rim[i], lid.ao[i], lid.ov[i], false);
        }
      }
    }

    const pp = flower.petalPool;
    if (fState.hasPetals) {
      for (let i = 0; i < pp.pCount; i++) {
        const k = i * 3;
        plotPoint(pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2], pp.pMat[i], clamp(pp.pRim[i] + bloomPulse * 0.45, 0, 1), pp.pAo[i], null, false);
      }
    }
    if (fState.hasFil) {
      for (let i = 0; i < flower.fCount; i++) {
        const k = i * 3;
        plotPoint(flower.fDynPts[k], flower.fDynPts[k + 1], flower.fDynPts[k + 2], flower.fRestNrm[k], flower.fRestNrm[k + 1], flower.fRestNrm[k + 2], MAT_FILAMENT, flower.fRim[i], 1.0, null, false);
      }
    }
    if (fState.hasTip) {
      for (let i = 0; i < flower.tCount; i++) {
        const k = i * 3;
        plotPoint(flower.tDynPts[k], flower.tDynPts[k + 1], flower.tDynPts[k + 2], flower.tRestNrm[k], flower.tRestNrm[k + 1], flower.tRestNrm[k + 2], MAT_TIP, 1.0, 1.0, "'", true);
      }
    }

    // Touch-triggered floating petals / wish seeds
    for (let i = 0; i < magicPetals.length; i++) {
      const p = magicPetals[i];
      plotPoint(p.x, p.y, p.z, Math.sin(p.phase), 0.7, Math.cos(p.phase), p.wish ? MAT_TIP : MAT_PETAL, 0.95, 1.0, p.wish ? "*" : "~", p.wish);
    }

    // Drip / Pool / Petal Effects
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
          plotPoint(px, py, pz, (nx + amb * 0.08) / nl, ny / nl, nz / nl, MAT_EFFECT, clamp((1 - poolRn[i]) * 0.28 + Math.abs(amb) * 0.35, 0, 0.85), 1.0, (i & 1) ? "~" : "=", false);
        }
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r], wr = rp.age * 0.92, fade = Math.max(0, 1 - rp.age / 2.4);
          if (wr > 0.04 && fade > 0.08) {
            const ch = fade > 0.45 ? "=" : "~";
            for (let k = 0; k < RING_SEGS; k++) plotPoint(rp.x + ringCos[k] * wr, POOL_Y + 0.03 * fade, rp.z + ringSin[k] * wr, 0, 0.92, -0.38, MAT_EFFECT, 0.45 + 0.55 * fade, 1.0, ch, false);
          }
        }
      }
      for (let i = 0; i < drips.length; i++) {
        const d = drips[i];
        if (d.state === "forming") plotPoint(d.x, d.y - 0.12 * Math.pow(d.charge, 1.6), d.z, 0.2, 0.4, -0.88, MAT_EFFECT, 0.65 + 0.35 * d.charge, 1.0, d.charge < 0.45 ? "o" : "O", false);
        else if (d.state === "falling") {
          plotPoint(d.x, d.y, d.z, 0.25, 0.35, -0.9, MAT_EFFECT, 1.0, 1.0, state.effect === "dew" ? "o" : "V", true);
          for (let k = 1; k <= 3; k++) plotPoint(d.x, d.y + 0.075 * k, d.z, 0.15, 0.2, -0.96, MAT_EFFECT, Math.max(0.25, 0.8 - 0.18 * k), 1.0, "|", false);
        } else if (d.state === "splash") {
          for (let k = 0; k < d.parts.length; k++) {
            const p = d.parts[k];
            plotPoint(p.x, p.y, p.z, 0.3, 0.6, -0.74, MAT_EFFECT, 0.42 + 0.58 * p.life, 1.0, p.life > 0.45 ? "*" : ".", false);
          }
        }
      }
    } else if (state.effect === "petals") {
      for (let i = 0; i < petalDrops.length; i++) {
        const p = petalDrops[i];
        plotPoint(p.x, p.y, p.z, Math.sin(p.phase), 0.7, Math.cos(p.phase), MAT_PETAL, 0.85, 0.9, p.life > 0.45 ? "*" : "~", false);
      }
    }

    // ---- Draw Theme Backdrop & 360° Panoramic Sky Dome ----
    const bgG = ctx.createRadialGradient(viewW * 0.44, viewH * 0.46, viewW * 0.06, viewW * 0.5, viewH * 0.5, viewW * 0.78);
    bgG.addColorStop(0, currentTheme.bgTop);
    bgG.addColorStop(0.65, currentTheme.bgMid);
    bgG.addColorStop(1, currentTheme.bgBot);
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, viewW, viewH);

    const glG = ctx.createLinearGradient(0, viewH * 0.64, 0, viewH);
    glG.addColorStop(0, "rgba(0,0,0,0)");
    glG.addColorStop(1, currentTheme.gloom);
    ctx.fillStyle = glG;
    ctx.fillRect(0, viewH * 0.64, viewW, viewH * 0.36);

    const moonEase = smoothstep(0.0, 2.2, t);
    const orbitPan = state.camMode === "orbit" ? totalYaw : 0;
    const moonBaseAz = 0.62 - orbitPan;
    let relAz = ((moonBaseAz + Math.PI) % TAU + TAU) % TAU - Math.PI;
    const moonVis = state.camMode === "orbit" ? clamp(1 - Math.abs(relAz) / 1.8, 0, 1) : 1.0;
    const moonX = state.camMode === "orbit"
      ? viewW * 0.5 + (relAz / 1.4) * viewW * 0.56 - parallaxX * 16
      : (centered ? viewW * 0.78 : viewW * 0.61) - parallaxX * 14;
    const moonY = viewH * 0.22 + (state.camMode === "orbit" ? pitch * 58 : 0) - parallaxY * 10;
    const mScale = clamp(Math.min(viewW / 1280, viewH / 800), 0.52, 1.25);

    if (moonEase > 0.004) {
      if (moonVis > 0.02) {
        ctx.save();
        const pulseA = moonEase * moonVis * (0.08 + audio.beatPulse * 0.55 + bloomPulse * 0.22);
        if (pulseA > 0.02) {
          ctx.globalAlpha = pulseA;
          const ps = pulseCanvas.width * mScale;
          ctx.drawImage(pulseCanvas, moonX - ps * 0.5, moonY - ps * 0.5, ps, ps);
        }
        ctx.globalAlpha = moonEase * moonVis;
        const ms = orbCanvas.width * mScale;
        ctx.drawImage(orbCanvas, moonX - ms * 0.5, moonY - ms * 0.5, ms, ms);
        ctx.restore();
      }
      if (lightFlash > 0.01) {
        ctx.save(); ctx.globalAlpha = lightFlash * 0.20; ctx.fillStyle = "#a51022"; ctx.fillRect(0, 0, viewW, viewH); ctx.restore();
      }

      // 360° spherical sky dome stars
      ctx.save();
      ctx.font = 'bold 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const stRgb = currentTheme.starTint;
      const starCap = mob ? 110 : skyStars.length;
      for (let i = 0; i < starCap; i++) {
        const s = skyStars[i];
        let sx, sy;
        if (state.camMode === "orbit") {
          const az = ((s.theta - orbitPan + Math.PI) % TAU + TAU) % TAU - Math.PI;
          if (Math.abs(az) > 1.75) continue;
          sx = viewW * 0.5 + (az / 1.55) * viewW * 0.55 - parallaxX * 18;
          sy = viewH * 0.62 - s.phi * viewH * 0.72 + pitch * 75 - parallaxY * 12;
        } else {
          sx = (s.theta / TAU) * viewW - parallaxX * 12;
          sy = (0.78 - s.phi) * viewH * 0.92 - parallaxY * 8;
        }
        if (sy < 0 || sy > viewH * 0.88 || sx < 0 || sx > viewW) continue;
        if (moonVis > 0.2 && Math.hypot(sx - moonX, sy - moonY) < 74 * mScale) continue;
        const b = moonEase * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase)));
        if (b < 0.16) continue;
        ctx.fillStyle = `rgba(${stRgb[0]},${stRgb[1]},${stRgb[2]},${b.toFixed(2)})`;
        ctx.fillText(s.ch, sx, sy);
      }
      ctx.restore();

      // Shooting stars (from sky taps!)
      ctx.save();
      for (let i = 0; i < shootingStars.length; i++) {
        const ss = shootingStars[i];
        const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.16, ss.y - ss.vy * 0.16);
        grad.addColorStop(0, `rgba(255,232,238,${ss.life})`);
        grad.addColorStop(1, "rgba(255,77,109,0)");
        ctx.strokeStyle = grad; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ss.x, ss.y); ctx.lineTo(ss.x - ss.vx * 0.16, ss.y - ss.vy * 0.16); ctx.stroke();
      }
      ctx.restore();

      if (moonVis > 0.1) {
        ctx.save(); ctx.globalAlpha = moonVis;
        const mw = mistMoonCanvas.width * mScale, mh = mistMoonCanvas.height * mScale;
        ctx.drawImage(mistMoonCanvas, moonX - (330 - mistMoonX) * mScale, moonY - mh * 0.5, mw, mh);
        ctx.restore();
      }
    }

    drawAmbient(false, ambMax);

    // ---- Draw Micro-Typography 3D Scene ----
    ctx.font = FONT_SPEC; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const wordStr = (state.word || "CRIMSON").trim().toUpperCase() || "CRIMSON";
    const wordLen = wordStr.length, halfW = CELL_W * 0.5, halfH = CELL_H * 0.5;
    let lastCol = "";
    const sparks = [];

    for (let j = 0; j < occCount; j++) {
      const idx = occList[j];
      const mat = cellMat[idx], rim = cellRim[idx], ao = cellAo[idx];
      const nx = cellNx[idx], ny = cellNy[idx], nz = cellNz[idx];
      const ndotl = nx * LX + ny * LY + nz * LZ;
      const fresnel = Math.pow(clamp(1.0 - Math.abs(nz), 0, 1), 2.3);
      const moonSide = 0.42 + 0.58 * clamp(ndotl * 0.5 + 0.5, 0, 1);
      const moonRim = fresnel * moonSide;
      const isP = mat === MAT_PETAL || mat === MAT_PETAL_ALT;
      const diff = isP ? Math.max(ndotl, -ndotl * 0.28) : Math.max(ndotl, 0.14);
      const depthCue = clamp((cellInvZ[idx] * camDist - 0.65) * 0.52 + 0.88, 0.72, 1.15);

      const lum = isP
        ? clamp(((0.20 + 0.54 * diff + 0.24 * moonRim) * ao + 0.78 * rim * (0.65 + 0.35 * moonSide)) * depthCue, 0, 1)
        : clamp((0.20 + 0.56 * diff + 0.26 * moonRim + 0.28 * rim) * ao * depthCue, 0, 1);

      const sIdx = clamp(Math.round(lum * palMax[mat]), 0, palMax[mat]);
      const col = palettes[mat][sIdx];
      if (col !== lastCol) { ctx.fillStyle = col; lastCol = col; }

      const gx = idx % cols, gy = Math.floor(idx / cols);
      let ch = cellOv[idx];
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
      const px = gridOx + gx * CELL_W + halfW, py = gridOy + gy * CELL_H + halfH;
      ctx.fillText(ch, px, py);
      if (cellSpark[idx]) sparks.push(px, py, mat === MAT_EFFECT ? 1 : 0);
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let s = 0; s < sparks.length; s += 3) {
      if (sparks[s + 2] === 1) ctx.drawImage(glintCanvas, sparks[s] - 11, sparks[s + 1] - 11);
      else ctx.drawImage(sparkCanvas, sparks[s] - 9, sparks[s + 1] - 9);
    }
    ctx.restore();

    const fx = (mistFloorX / 1280) * viewW, fh = 128 * clamp(viewH / 800, 0.7, 1.3);
    ctx.drawImage(mistFloorCanvas, fx - viewW, viewH - fh - 4, viewW, fh);
    ctx.drawImage(mistFloorCanvas, fx, viewH - fh - 4, viewW, fh);
    drawAmbient(true, ambMax);

    // Permanent editorial watermark baked onto canvas (visible in Hide UI & PNG saves!)
    if (uiHidden || state.giftMode) {
      drawWatermark(ctx, viewW, viewH, false);
    }

    // Feed 9:16 Reels Video Recorder canvas when recording
    if (recCanvas && recCtx && mediaRecorder && mediaRecorder.state === "recording") {
      const sw = Math.min(canvas.width, canvas.height * (9 / 16));
      const sh = sw * (16 / 9);
      const sx = (canvas.width - sw) * 0.5;
      const sy = Math.max(0, (canvas.height - sh) * 0.5);
      recCtx.fillStyle = "#080305";
      recCtx.fillRect(0, 0, 720, 1280);
      recCtx.drawImage(canvas, sx, sy, sw, Math.min(sh, canvas.height), 0, 0, 720, 1280);
      if (state.recipient.trim()) {
        recCtx.save();
        recCtx.textAlign = "center";
        recCtx.fillStyle = "rgba(248,236,238,0.88)";
        recCtx.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif';
        recCtx.fillText(`Untuk ${state.recipient.trim()}`, 360, 120);
        recCtx.restore();
      }
      drawWatermark(recCtx, 720, 1280, true);
    }

    drawVisualizer(miniVizCtx, miniViz.width, miniViz.height, audio.bars);
    drawVisualizer(drawerVizCtx, drawerViz.width, drawerViz.height, audio.bars);

    hudAccum += dt;
    if (hudAccum >= 0.16) {
      hudAccum = 0;
      const cm = state.camMode === "orbit" ? "Orbit 360°" : "Putar Bunga";
      hudTelemetry.textContent = `${Math.round(fpsSmooth)} FPS · ${t.toFixed(1)}s · ${cm}${paused ? " · PAUSED" : ""}`;
      if (state.giftMode && !state.permanent) updateCountdownBadge();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
