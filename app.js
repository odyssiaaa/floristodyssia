/**
 * Maison de Sang — Interactive 3D Botanical Studio & Digital Flower Gift Engine
 * Pure static JS + O(N) TypedArray Z-Buffer + 7 Themes + 8 Flowers + Gift Sharing.
 */
(() => {
  "use strict";

  const WHATSAPP_NUMBER = "6281211713200";
  const CELL_W = 7;
  const CELL_H = 9;
  const FONT_SPEC = '9px "JetBrains Mono", Consolas, "Courier New", monospace';
  const ASCII_RAMP = ".,:;+*#%@";
  const RAMP_LEN = ASCII_RAMP.length;
  const TAU = Math.PI * 2.0;

  const DEFAULT_CAM_DIST = 6.9;
  const MIN_CAM_DIST = 3.9;
  const MAX_CAM_DIST = 12.2;
  const DEFAULT_PITCH = 0.30;
  const MIN_PITCH = -1.25;
  const MAX_PITCH = 1.25;
  const AUTO_YAW_SPEED = 0.45;
  const CAM_TARGET_Y = -0.22;

  const _ln = Math.hypot(0.62, 0.58, -0.52);
  const LX = 0.62 / _ln;
  const LY = 0.58 / _ln;
  const LZ = -0.52 / _ln;

  const {
    POOL_Y, MAT_PETAL, MAT_PETAL_ALT, MAT_FILAMENT, MAT_TIP, MAT_STEM, MAT_THORN, MAT_LEAF, MAT_EFFECT,
    FLOWER_META, THEME_META, COLOR_META, EFFECT_META,
    getFlowerMeta, getThemeMeta, getColorMeta, buildPalettes, buildFlowerInstance,
  } = window.BotanicalLibrary;

  // -------------------------------------------------------------------------
  // State & URL Gift Codec (UTF-8 safe Base64URL #g=... + ?to=slug)
  // -------------------------------------------------------------------------
  const state = {
    flower: "peony_higanbana",
    theme: "blood_moon",
    color: "default",
    effect: "blood",
    recipient: "",
    message: "",
    word: "CRIMSON",
    audio: "unethical",
    expiryMs: 86400000, // 24 hours
    giftMode: false,
    permanent: false,
    expiresAt: null,
  };

  function encodeGiftPayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeGiftPayload(str) {
    try {
      const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (_) {
      return null;
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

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

  const hudTelemetry = document.getElementById("hudTelemetry");
  const activeFlowerPill = document.getElementById("activeFlowerPill");
  const studioDrawer = document.getElementById("studioDrawer");
  const drawerHandle = document.getElementById("drawerHandle");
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
  const btnVipWA = document.getElementById("btnVipWA");
  const btnExpiredVipWA = document.getElementById("btnExpiredVipWA");

  const giftCurtain = document.getElementById("giftCurtain");
  const giftRecipientSpan = document.getElementById("giftRecipientSpan");
  const giftCurtainMeta = document.getElementById("giftCurtainMeta");
  const btnOpenGift = document.getElementById("btnOpenGift");
  const expiredCurtain = document.getElementById("expiredCurtain");
  const btnCreateNew = document.getElementById("btnCreateNew");
  const toastEl = document.getElementById("toast");

  let toastTimer = 0;
  function showToast(msg, dur = 2.4) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    toastTimer = dur;
  }

  // -------------------------------------------------------------------------
  // Audio Engine
  // -------------------------------------------------------------------------
  const audio = new window.AudioStudio.AudioStudio();

  // -------------------------------------------------------------------------
  // Theme Backdrop Cache (Offscreen Pre-Baked Orb, Mist, Spark, Particles)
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
      const v = y / h;
      const envY = Math.pow(Math.sin(v * Math.PI), 1.35);
      for (let x = 0; x < w; x++) {
        const u = (x / w) * TAU;
        const fog = 0.42 * (0.5 + 0.5 * Math.sin(u * 2 + seed + Math.sin(v * 5) * 1.4))
          + 0.33 * (0.5 + 0.5 * Math.sin(u * 3 - seed * 1.6 + v * 6))
          + 0.25 * (0.5 + 0.5 * Math.cos(u * 5 + seed * 0.7 - Math.cos(v * 4) * 1.8));
        const envX = fadeX ? Math.pow(Math.sin((x / w) * Math.PI), 1.15) : 1.0;
        const a = Math.pow(clamp((fog - 0.28) / 0.72, 0, 1), 1.3) * envY * envX * alphaMax;
        const i = (y * w + x) * 4;
        data[i] = tint[0]; data[i + 1] = tint[1]; data[i + 2] = tint[2]; data[i + 3] = Math.round(a);
      }
    }
    mctx.putImageData(img, 0, 0);
    return c;
  }

  function buildOrbTexture(tm) {
    const r = 56;
    const half = Math.round(r * 4.5);
    const size = half * 2;
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const octx = c.getContext("2d");

    if (tm.orbType === "ring") {
      const g = octx.createRadialGradient(half, half, r * 0.7, half, half, half * 0.9);
      g.addColorStop(0.0, "rgba(0,229,255,0.22)");
      g.addColorStop(0.45, "rgba(255,30,86,0.14)");
      g.addColorStop(1.0, "rgba(0,0,0,0)");
      octx.fillStyle = g;
      octx.fillRect(0, 0, size, size);
      octx.strokeStyle = "rgba(0,229,255,0.9)";
      octx.lineWidth = 2.5;
      octx.beginPath(); octx.arc(half, half, r, 0, TAU); octx.stroke();
      octx.strokeStyle = "rgba(255,30,86,0.75)";
      octx.lineWidth = 1.5;
      octx.beginPath(); octx.arc(half, half, r * 1.18, 0, TAU); octx.stroke();
      return c;
    }

    const g = octx.createRadialGradient(half, half, r * 0.6, half, half, half * 0.95);
    g.addColorStop(0.0, `rgba(${tm.orbRim[0]},${tm.orbRim[1]},${tm.orbRim[2]},0.48)`);
    g.addColorStop(0.32, `rgba(${tm.haloColor[0]},${tm.haloColor[1]},${tm.haloColor[2]},0.28)`);
    g.addColorStop(1.0, `rgba(${tm.haloColor[0]},${tm.haloColor[1]},${tm.haloColor[2]},0)`);
    octx.fillStyle = g;
    octx.fillRect(0, 0, size, size);

    if (tm.orbType === "glow") return c;

    // Detailed moon/sun disc with craters/maria
    const img = octx.getImageData(half - r, half - r, r * 2, r * 2);
    const d = img.data;
    for (let y = 0; y < r * 2; y++) {
      const dy = y - r;
      for (let x = 0; x < r * 2; x++) {
        const dx = x - r;
        const dist = Math.hypot(dx, dy);
        if (dist > r + 1) continue;
        const nx = dx / r, ny = dy / r;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const maria = tm.orbType === "sun" ? 0 :
          0.55 * Math.sin(nx * 2.8 + 0.3) * Math.cos(ny * 2.4 - 0.6)
          + 0.3 * Math.sin((nx * 1.5 - ny * 1.7) * 3.0 + 1.1);
        const crater = tm.orbType === "sun" ? 0 :
          0.16 * Math.exp(-((nx + 0.26) ** 2 + (ny - 0.16) ** 2) / 0.036)
          + 0.13 * Math.exp(-((nx - 0.22) ** 2 + (ny + 0.24) ** 2) / 0.052);
        const limb = 0.68 + 0.32 * Math.pow(nz, 0.56);
        const shade = clamp((0.9 + 0.1 * maria - crater) * limb, 0.44, 1.0);
        const aa = clamp((r + 0.9 - dist) / 1.8, 0, 1);
        const i = (y * r * 2 + x) * 4;
        d[i] = clamp(tm.orbColor[0] * shade + 10, 0, 255);
        d[i + 1] = clamp(tm.orbColor[1] * Math.pow(shade, 1.15) + 4, 0, 255);
        d[i + 2] = clamp(tm.orbColor[2] * Math.pow(shade, 1.1) + 6, 0, 255);
        d[i + 3] = Math.round(aa * 255);
      }
    }
    octx.putImageData(img, half - r, half - r);
    return c;
  }

  let currentTheme = getThemeMeta(state.theme);
  let orbCanvas = null;
  let pulseCanvas = null;
  let mistMoonCanvas = null;
  let mistFloorCanvas = null;
  let sparkCanvas = null;
  let glintCanvas = null;
  let palettes = buildPalettes(state.flower, state.color, state.theme);
  let palMax = palettes.map((p) => p.length - 1);

  const rngAtmos = mulberry32(2026);
  const stars = Array.from({ length: 120 }, () => ({
    nx: rngAtmos(), ny: rngAtmos() * 0.85,
    phase: rngAtmos() * TAU, speed: 0.9 + rngAtmos() * 1.9,
    ch: rngAtmos() > 0.88 ? "*" : rngAtmos() > 0.62 ? "+" : ".",
  }));
  const ambient = Array.from({ length: 44 }, (_, i) => {
    const fg = i >= 26;
    return {
      x: rngAtmos(), y: rngAtmos(),
      vx: fg ? -(0.006 + rngAtmos() * 0.011) : -(0.002 + rngAtmos() * 0.006),
      vy: fg ? 0.028 + rngAtmos() * 0.032 : 0.014 + rngAtmos() * 0.016,
      phase: rngAtmos() * TAU, amp: fg ? 0.016 : 0.008,
      fg, isPetal: (i & 1) === 1,
      size: fg ? (i & 1 ? 7 : 3.2) : (i & 1 ? 4.5 : 2),
    };
  });

  let mistMoonX = 0, mistFloorX = 0;
  let lightTimer = 6.0, lightFlash = 0, lightSub = 0;

  function rebuildThemeAssets() {
    currentTheme = getThemeMeta(state.theme);
    orbCanvas = buildOrbTexture(currentTheme);
    pulseCanvas = buildSparkCanvas(320, currentTheme.haloColor, 0.45);
    mistMoonCanvas = buildMistCanvas(420, 180, currentTheme.mistAlpha, currentTheme.mistRgb, 1.1, true);
    mistFloorCanvas = buildMistCanvas(1280, 128, currentTheme.mistAlpha, currentTheme.mistRgb, 2.7, false);
    const fm = getFlowerMeta(state.flower);
    const cm = getColorMeta(state.color);
    const sparkRgb = cm && cm.stops ? cm.stops[3][1] : fm.tipStops[fm.tipStops.length - 1][1];
    sparkCanvas = buildSparkCanvas(18, sparkRgb, 0.72);
    glintCanvas = buildSparkCanvas(22, currentTheme.poolStops[2][1], 0.80);
    palettes = buildPalettes(state.flower, state.color, state.theme);
    palMax = palettes.map((p) => p.length - 1);
  }
  rebuildThemeAssets();

  // -------------------------------------------------------------------------
  // Active Flower & Effects (Blood Drips, Crystal Dew, Falling Petals, None)
  // -------------------------------------------------------------------------
  let flower = buildFlowerInstance(state.flower);

  const poolRng = mulberry32(17);
  const poolUx = [], poolUz = [], poolRn = [];
  for (let ri = 0; ri < 15; ri++) {
    const rn = (ri + 0.5) / 15;
    const cnt = Math.max(12, Math.round(12 + 48 * rn));
    for (let j = 0; j < cnt; j++) {
      const ang = (TAU * j) / cnt + (poolRng() * 0.14 - 0.07);
      const rw = 1.0 + 0.14 * Math.sin(ang * 3 + 0.6) + 0.08 * Math.cos(ang * 5 - 0.8);
      poolUx.push(Math.cos(ang) * rn * rw);
      poolUz.push(Math.sin(ang) * rn * rw);
      poolRn.push(rn);
    }
  }
  const RING_SEGS = 36;
  const ringCos = new Float32Array(RING_SEGS);
  const ringSin = new Float32Array(RING_SEGS);
  for (let k = 0; k < RING_SEGS; k++) {
    ringCos[k] = Math.cos((TAU * k) / RING_SEGS);
    ringSin[k] = Math.sin((TAU * k) / RING_SEGS);
  }

  let drips = [];
  let ripples = [];
  let petalDrops = [];
  let dripCooldown = 0;
  let poolBonus = 0;

  function resetEffects() {
    drips = [];
    ripples = [];
    petalDrops = [];
    dripCooldown = 0;
    poolBonus = 0;
  }

  function updateEffects(t, dt, anchor) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age >= 2.4) ripples.splice(i, 1);
    }
    if (state.effect === "none") return;

    if (state.effect === "petals") {
      if (t >= 3.2) {
        dripCooldown -= dt;
        if (dripCooldown <= 0 && petalDrops.length < 28) {
          const a = Math.random() * TAU;
          const r = 0.4 + Math.random() * 1.1;
          petalDrops.push({
            x: Math.cos(a) * r, y: 0.4 + Math.random() * 0.6, z: Math.sin(a) * r,
            vx: (Math.random() - 0.5) * 0.4, vy: -(0.35 + Math.random() * 0.45),
            vz: (Math.random() - 0.5) * 0.4, phase: Math.random() * TAU, life: 1.0,
          });
          dripCooldown = 0.28;
        }
      }
      for (let i = petalDrops.length - 1; i >= 0; i--) {
        const p = petalDrops[i];
        p.phase += dt * 2.2;
        p.x += (p.vx + Math.sin(p.phase) * 0.32) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(p.phase) * 0.25) * dt;
        p.life -= dt * 0.16;
        if (p.y <= POOL_Y || p.life <= 0) petalDrops.splice(i, 1);
      }
      return;
    }

    // blood or crystal dew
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
        d.x = anchor[0]; d.y = anchor[1]; d.z = anchor[2];
        d.charge += dt / 1.25;
        if (d.charge >= 1.0) {
          d.charge = 1.0; d.state = "falling"; d.y -= 0.10; d.vy = -0.18;
        }
      } else if (d.state === "falling") {
        d.vy -= 5.8 * dt;
        d.y += d.vy * dt;
        if (d.y <= POOL_Y) {
          d.y = POOL_Y; d.state = "splash";
          ripples.push({ x: d.x, z: d.z, age: 0 });
          poolBonus = Math.min(0.45, poolBonus + 0.04);
          for (let k = 0; k < 14; k++) {
            const a = Math.random() * TAU;
            const spd = 0.45 + Math.random() * 0.88;
            d.parts.push({
              x: d.x, y: POOL_Y + 0.02, z: d.z,
              vx: Math.cos(a) * spd, vy: 1.0 + Math.random() * 1.15, vz: Math.sin(a) * spd, life: 1.0,
            });
          }
        }
      } else if (d.state === "splash") {
        for (let k = d.parts.length - 1; k >= 0; k--) {
          const p = d.parts[k];
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vy -= 6.4 * dt; p.life -= dt * 1.45;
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
  let cols = 100, rows = 80, gridOx = 0, gridOy = 0, numCells = 8000;
  let cellInvZ, cellStamp, cellMat, cellRim, cellAo, cellNx, cellNy, cellNz, cellOv, cellSpark, occList;
  let occCount = 0, frameStamp = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.max(40, Math.floor(viewW / CELL_W));
    rows = Math.max(30, Math.floor(viewH / CELL_H));
    gridOx = Math.floor((viewW - cols * CELL_W) / 2);
    gridOy = Math.floor((viewH - rows * CELL_H) / 2);
    const need = cols * rows;
    if (!cellStamp || need > cellStamp.length) {
      cellInvZ = new Float32Array(need);
      cellStamp = new Int32Array(need);
      cellMat = new Uint8Array(need);
      cellRim = new Float32Array(need);
      cellAo = new Float32Array(need);
      cellNx = new Float32Array(need);
      cellNy = new Float32Array(need);
      cellNz = new Float32Array(need);
      cellOv = new Array(need);
      cellSpark = new Uint8Array(need);
      occList = new Int32Array(need);
    }
    numCells = need;
    cellStamp.fill(0);
    frameStamp = 0;
  }
  resize();
  window.addEventListener("resize", resize);

  // Camera & Interaction
  let simTime = 0;
  let autoYaw = 0;
  let userYaw = 0;
  let pitch = DEFAULT_PITCH;
  let camDist = DEFAULT_CAM_DIST;
  let paused = false;
  let uiHidden = false;
  let dragging = false;
  let lastPtrX = 0, lastPtrY = 0, pinchDist = null;
  let fpsSmooth = 60.0;
  let curFov = 860, curCx = 500, curCy = 400;
  let targetCxFrac = 0.39;
  let curCxFrac = 0.39;
  const rotM = new Float32Array(9);

  function plotPoint(wx, wy, wz, nx, ny, nz, m, r, a, ovCh, spark) {
    const sy = wy - CAM_TARGET_Y;
    const rx = rotM[0] * wx + rotM[1] * sy + rotM[2] * wz;
    const ry = rotM[3] * wx + rotM[4] * sy + rotM[5] * wz;
    const rz = rotM[6] * wx + rotM[7] * sy + rotM[8] * wz;
    const zCam = camDist + rz;
    if (zCam <= 0.55) return;
    const invZ = 1.0 / zCam;
    const sc = curFov * invZ;
    const gx = Math.round((curCx + rx * sc - gridOx - CELL_W * 0.5) / CELL_W);
    const gy = Math.round((curCy - ry * sc - gridOy - CELL_H * 0.5) / CELL_H);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
    const idx = gy * cols + gx;
    if (cellStamp[idx] === frameStamp) {
      if (invZ <= cellInvZ[idx]) return;
    } else {
      cellStamp[idx] = frameStamp;
      occList[occCount++] = idx;
    }
    cellInvZ[idx] = invZ;
    cellMat[idx] = m;
    cellRim[idx] = r;
    cellAo[idx] = a;
    cellNx[idx] = rotM[0] * nx + rotM[1] * ny + rotM[2] * nz;
    cellNy[idx] = rotM[3] * nx + rotM[4] * ny + rotM[5] * nz;
    cellNz[idx] = rotM[6] * nx + rotM[7] * ny + rotM[8] * nz;
    cellOv[idx] = ovCh;
    cellSpark[idx] = spark ? 1 : 0;
  }

  // -------------------------------------------------------------------------
  // UI Construction (Tabs, Cards, Color Orbs, Themes, Tracks, Share Links)
  // -------------------------------------------------------------------------
  function renderStudioControls() {
    // 8 Flowers
    const flowerGrid = document.getElementById("flowerGrid");
    flowerGrid.innerHTML = "";
    FLOWER_META.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flower-card" + (state.flower === f.id ? " active" : "");
      btn.innerHTML = `<svg viewBox="0 0 24 24">${f.svg}</svg><div><div class="f-name">${f.short}</div><div class="f-desc">${f.desc}</div></div>`;
      btn.addEventListener("click", () => {
        state.flower = f.id;
        if (!inputWord.dataset.dirty) {
          state.word = f.defaultWord;
          inputWord.value = f.defaultWord;
        }
        flower = buildFlowerInstance(state.flower);
        rebuildThemeAssets();
        resetEffects();
        simTime = Math.max(simTime, 2.2);
        syncActiveUI();
        updateShareOutputs();
      });
      flowerGrid.appendChild(btn);
    });

    // Color Tint Overrides
    const colorGrid = document.getElementById("colorGrid");
    colorGrid.innerHTML = "";
    COLOR_META.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "color-orb" + (state.color === c.id ? " active" : "");
      btn.dataset.color = c.id;
      btn.innerHTML = `<span class="orb-dot" style="background:${c.swatch}"></span><span>${c.name.split(" ")[0]}</span>`;
      btn.addEventListener("click", () => {
        state.color = c.id;
        rebuildThemeAssets();
        syncActiveUI();
        updateShareOutputs();
      });
      colorGrid.appendChild(btn);
    });

    // Drip / Particle Effects
    const effectGrid = document.getElementById("effectGrid");
    effectGrid.innerHTML = "";
    EFFECT_META.forEach((ef) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-pill" + (state.effect === ef.id ? " active" : "");
      btn.dataset.effect = ef.id;
      btn.textContent = ef.name;
      btn.addEventListener("click", () => {
        state.effect = ef.id;
        resetEffects();
        syncActiveUI();
        updateShareOutputs();
      });
      effectGrid.appendChild(btn);
    });

    // 7 Themes
    const themeList = document.getElementById("themeList");
    themeList.innerHTML = "";
    THEME_META.forEach((th) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-card" + (state.theme === th.id ? " active" : "");
      btn.dataset.theme = th.id;
      btn.innerHTML = `<span class="theme-swatch" style="background:${th.swatch}"></span><span class="theme-name">${th.name}</span>`;
      btn.addEventListener("click", () => {
        state.theme = th.id;
        rebuildThemeAssets();
        syncActiveUI();
        updateShareOutputs();
      });
      themeList.appendChild(btn);
    });

    // 4 Audio Tracks
    const trackList = document.getElementById("trackList");
    trackList.innerHTML = "";
    window.AudioStudio.TRACKS.forEach((tr) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-card" + (state.audio === tr.id ? " active" : "");
      btn.dataset.track = tr.id;
      btn.innerHTML = `<div><div class="t-name">${tr.name}</div><div class="t-sub">${tr.subtitle}</div></div><span class="t-dot"></span>`;
      btn.addEventListener("click", () => {
        state.audio = tr.id;
        audio.selectTrack(tr.id, true);
        syncActiveUI();
        updateShareOutputs();
        showToast(`Memutar: ${tr.name}`);
      });
      trackList.appendChild(btn);
    });
  }

  function syncActiveUI() {
    const fm = getFlowerMeta(state.flower);
    activeFlowerPill.textContent = fm.short;
    document.querySelectorAll(".flower-card").forEach((el, idx) => {
      el.classList.toggle("active", FLOWER_META[idx].id === state.flower);
    });
    document.querySelectorAll(".color-orb").forEach((el) => {
      el.classList.toggle("active", el.dataset.color === state.color);
    });
    document.querySelectorAll("[data-effect]").forEach((el) => {
      el.classList.toggle("active", el.dataset.effect === state.effect);
    });
    document.querySelectorAll(".theme-card").forEach((el) => {
      el.classList.toggle("active", el.dataset.theme === state.theme);
    });
    document.querySelectorAll(".track-card").forEach((el) => {
      el.classList.toggle("active", el.dataset.track === state.audio);
    });
    document.querySelectorAll("[data-ms]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.ms) === state.expiryMs);
    });

    const mText = audio.muted ? "Muted" : "Audio On";
    muteLabel.textContent = mText;
    btnMute.classList.toggle("active", audio.muted);
    btnMuteDrawer.textContent = audio.muted ? "Unmute" : "Mute";

    updateDedicationCard();
  }

  function updateDedicationCard() {
    const hasRec = state.recipient.trim().length > 0;
    const hasMsg = state.message.trim().length > 0;
    const showBadge = state.giftMode;
    if (!hasRec && !hasMsg && !showBadge) {
      dedicationCard.classList.add("hidden");
      return;
    }
    dedicationCard.classList.remove("hidden");
    dedicationName.textContent = hasRec ? state.recipient : "";
    dedicationMsg.textContent = hasMsg ? state.message : "";
    if (showBadge) {
      giftBadge.classList.remove("hidden");
      updateCountdownBadge();
    } else {
      giftBadge.classList.add("hidden");
    }
  }

  function formatRemaining(ms) {
    if (ms <= 0) return "Kedaluwarsa";
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (d > 0) return `Aktif ${d}h ${h}j lagi`;
    if (h > 0) return `Aktif ${h}j ${m}m lagi`;
    return `Aktif ${m}m ${sec}d lagi`;
  }

  function updateCountdownBadge() {
    if (!state.giftMode) return;
    if (state.permanent) {
      giftBadge.textContent = "✦ Tautan Permanen";
      return;
    }
    if (state.expiresAt) {
      const rem = state.expiresAt - Date.now();
      if (rem <= 0) {
        showExpiredScreen();
        return;
      }
      giftBadge.textContent = `◷ ${formatRemaining(rem)}`;
    }
  }

  function buildShareUrl() {
    const payload = {
      f: state.flower,
      t: state.theme,
      c: state.color,
      e: state.effect,
      r: state.recipient.trim(),
      m: state.message.trim(),
      w: (state.word || "CRIMSON").trim().toUpperCase(),
      a: state.audio === "custom" ? "unethical" : state.audio,
      x: Date.now() + state.expiryMs,
    };
    const base = window.location.origin === "null"
      ? window.location.href.split("#")[0].split("?")[0]
      : `${window.location.origin}${window.location.pathname}`;
    return `${base}#g=${encodeGiftPayload(payload)}`;
  }

  function buildVipWhatsAppUrl() {
    const fm = getFlowerMeta(state.flower);
    const tm = getThemeMeta(state.theme);
    const cm = getColorMeta(state.color);
    const text = [
      "Halo! Saya ingin memesan *Link Bunga 3D Permanen* (aktif selamanya tanpa batas waktu):",
      `• Bunga: ${fm.name}`,
      `• Tema: ${tm.name}`,
      `• Warna: ${cm.name}`,
      `• Nama Penerima: ${state.recipient.trim() || "(belum diisi)"}`,
      `• Teks Kelopak: ${(state.word || "CRIMSON").trim().toUpperCase()}`,
      `• Lagu: ${audio.getTrackLabel()}`,
      "Mohon info selanjutnya ya!",
    ].join("\n");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function updateShareOutputs() {
    shareUrlInput.value = buildShareUrl();
    const vipUrl = buildVipWhatsAppUrl();
    btnVipWA.href = vipUrl;
    btnExpiredVipWA.href = vipUrl;
  }

  // Segmented tabs
  document.querySelectorAll(".seg-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".seg-tab").forEach((el) => {
        const on = el.dataset.tab === target;
        el.classList.toggle("active", on);
        el.setAttribute("aria-selected", String(on));
      });
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.classList.toggle("active", p.dataset.panel === target);
      });
      if (target === "share") updateShareOutputs();
    });
  });

  // Mobile bottom-sheet collapse toggle via handle
  drawerHandle.addEventListener("click", () => {
    studioDrawer.classList.toggle("sheet-collapsed");
  });

  // Expiry pills
  document.querySelectorAll("[data-ms]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.expiryMs = Number(btn.dataset.ms);
      syncActiveUI();
      updateShareOutputs();
    });
  });

  // Personal message inputs
  inputRecipient.addEventListener("input", () => {
    state.recipient = inputRecipient.value;
    updateDedicationCard();
    updateShareOutputs();
  });
  inputMessage.addEventListener("input", () => {
    state.message = inputMessage.value;
    updateDedicationCard();
    updateShareOutputs();
  });
  inputWord.addEventListener("input", () => {
    inputWord.dataset.dirty = "1";
    state.word = inputWord.value.trim().toUpperCase() || "CRIMSON";
    updateShareOutputs();
  });

  // Audio upload
  btnUploadAudio.addEventListener("click", () => audioInput.click());
  audioInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      state.audio = "custom";
      audio.loadFile(file);
      syncActiveUI();
      showToast(`Memutar lagu pilihan: ${file.name}`);
    }
    audioInput.value = "";
  });

  // Copy & WhatsApp share
  btnCopyLink.addEventListener("click", async () => {
    const url = buildShareUrl();
    shareUrlInput.value = url;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Tautan hadiah berhasil disalin");
    } catch (_) {
      shareUrlInput.select();
      document.execCommand("copy");
      showToast("Tautan hadiah disalin");
    }
  });

  btnShareWA.addEventListener("click", () => {
    const url = buildShareUrl();
    const rec = state.recipient.trim() || "Kamu";
    const text = `Sebuah bunga 3D khusus telah dikirim untuk ${rec} ✨\nBuka di sini: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  });

  btnPreviewGift.addEventListener("click", () => {
    state.giftMode = true;
    state.permanent = false;
    state.expiresAt = Date.now() + state.expiryMs;
    openGiftCurtain();
  });

  function openGiftCurtain() {
    document.body.classList.add("gift-mode");
    giftRecipientSpan.textContent = state.recipient.trim() || "Kamu";
    giftCurtainMeta.textContent = state.permanent
      ? "✦ Tautan Permanen — Aktif Selamanya"
      : `◷ ${formatRemaining(state.expiresAt - Date.now())}`;
    giftCurtain.classList.remove("hidden");
    updateDedicationCard();
  }

  function showExpiredScreen() {
    document.body.classList.add("gift-mode");
    giftCurtain.classList.add("hidden");
    expiredCurtain.classList.remove("hidden");
    updateShareOutputs();
  }

  btnOpenGift.addEventListener("click", () => {
    giftCurtain.classList.add("hidden");
    audio.selectTrack(state.audio, true);
    resetScene();
  });

  btnCreateNew.addEventListener("click", () => {
    expiredCurtain.classList.add("hidden");
    document.body.classList.remove("gift-mode");
    state.giftMode = false;
    state.permanent = false;
    state.expiresAt = null;
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, "", window.location.pathname);
    }
    syncActiveUI();
    resetScene();
  });

  // Top action buttons & keyboard
  function toggleMute() {
    if (!audio.started) {
      audio.selectTrack(state.audio, true);
    } else {
      audio.toggleMute();
    }
    syncActiveUI();
    showToast(audio.muted ? "Audio dimatikan" : "Audio aktif");
  }

  function togglePause() {
    paused = !paused;
    audio.setPaused(paused);
    pauseLabel.textContent = paused ? "Resume" : "Pause";
    btnPause.classList.toggle("active", paused);
    showToast(paused ? "Animasi dijeda" : "Animasi dilanjutkan", 1.5);
  }

  function toggleUI() {
    uiHidden = !uiHidden;
    document.body.classList.toggle("ui-hidden", uiHidden);
  }

  function resetScene() {
    simTime = 0;
    autoYaw = 0;
    userYaw = 0;
    pitch = DEFAULT_PITCH;
    camDist = DEFAULT_CAM_DIST;
    paused = false;
    pauseLabel.textContent = "Pause";
    btnPause.classList.remove("active");
    resetEffects();
    showToast("Memutar ulang dari awal", 1.6);
  }

  function savePng() {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `maison_de_sang_${state.flower}_${Date.now()}.png`;
    a.click();
    showToast("Gambar PNG disimpan");
  }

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

  // Mouse & Touch Rotation (Natural direction: drag right -> rotate right)
  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    dragging = true; lastPtrX = e.clientX; lastPtrY = e.clientY;
    canvas.classList.add("dragging");
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX; lastPtrY = e.clientY;
    userYaw -= dx * 0.008;
    pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
  });
  window.addEventListener("mouseup", () => {
    dragging = false; canvas.classList.remove("dragging");
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    camDist = clamp(camDist + (e.deltaY > 0 ? 0.42 : -0.42), MIN_CAM_DIST, MAX_CAM_DIST);
  }, { passive: false });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      dragging = true; lastPtrX = e.touches[0].clientX; lastPtrY = e.touches[0].clientY; pinchDist = null;
    } else if (e.touches.length === 2) {
      dragging = false;
      pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - lastPtrX;
      const dy = e.touches[0].clientY - lastPtrY;
      lastPtrX = e.touches[0].clientX; lastPtrY = e.touches[0].clientY;
      userYaw -= dx * 0.009;
      pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
    } else if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist !== null) camDist = clamp(camDist - (d - pinchDist) * 0.015, MIN_CAM_DIST, MAX_CAM_DIST);
      pinchDist = d;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", () => { dragging = false; pinchDist = null; });

  // -------------------------------------------------------------------------
  // Boot: Check Permanent Preset (?to=slug) or Temporary Gift Hash (#g=...)
  // -------------------------------------------------------------------------
  function applyGiftConfig(cfg, isPermanent, expiresAt) {
    if (cfg.flower || cfg.f) state.flower = cfg.flower || cfg.f;
    if (cfg.theme || cfg.t) state.theme = cfg.theme || cfg.t;
    if (cfg.color || cfg.c) state.color = cfg.color || cfg.c;
    if (cfg.effect || cfg.e) state.effect = cfg.effect || cfg.e;
    if (cfg.recipient !== undefined || cfg.r !== undefined) state.recipient = cfg.recipient ?? cfg.r ?? "";
    if (cfg.message !== undefined || cfg.m !== undefined) state.message = cfg.message ?? cfg.m ?? "";
    if (cfg.word || cfg.w) state.word = (cfg.word || cfg.w).toUpperCase();
    if (cfg.audio || cfg.a) state.audio = cfg.audio || cfg.a;

    inputRecipient.value = state.recipient;
    inputMessage.value = state.message;
    inputWord.value = state.word;
    flower = buildFlowerInstance(state.flower);
    rebuildThemeAssets();
    resetEffects();
    audio.selectTrack(state.audio, false);

    state.giftMode = true;
    state.permanent = Boolean(isPermanent);
    state.expiresAt = expiresAt || null;
    syncActiveUI();
    updateShareOutputs();

    if (!state.permanent && state.expiresAt && Date.now() > state.expiresAt) {
      showExpiredScreen();
    } else {
      openGiftCurtain();
    }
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
          if (presets && presets[toSlug]) {
            applyGiftConfig(presets[toSlug], true, null);
            return;
          }
        }
      } catch (_) {
        // Offline / file:// fallback continues cleanly into Studio mode
      }
      showToast(`Preset "${toSlug}" tidak ditemukan`);
      return;
    }

    const hash = window.location.hash || "";
    if (hash.startsWith("#g=")) {
      const decoded = decodeGiftPayload(hash.slice(3));
      if (decoded) {
        applyGiftConfig(decoded, false, decoded.x || null);
      }
    }
  }
  initRoutes();

  // -------------------------------------------------------------------------
  // Visualizer Helper
  // -------------------------------------------------------------------------
  function drawVisualizer(vctx, w, h, bars) {
    vctx.clearRect(0, 0, w, h);
    const n = bars.length;
    const gap = 2;
    const barW = Math.max(2, Math.floor((w - gap * (n - 1)) / n));
    const x0 = Math.floor((w - (barW * n + gap * (n - 1))) / 2);
    for (let i = 0; i < n; i++) {
      const amp = bars[i];
      const bh = Math.max(2, Math.round(2 + amp * (h - 6)));
      const r = 138 + Math.round(amp * 117);
      const g = 22 + Math.round(amp * 55);
      const b = 46 + Math.round(amp * 63);
      vctx.fillStyle = `rgb(${r},${g},${b})`;
      vctx.fillRect(x0 + i * (barW + gap), h - bh - 2, barW, bh);
    }
  }

  function phaseLabel(t) {
    if (t < 0.75) return "Blood Moonrise";
    if (t < 2.25) return "Stem & Foliage";
    if (t < 5.20) return "Botanical Bloom";
    return "360° Rotation";
  }

  function drawAmbientParticles(wantFg) {
    const pt = currentTheme.particleType;
    ctx.save();
    for (let i = 0; i < ambient.length; i++) {
      const p = ambient[i];
      if (p.fg !== wantFg) continue;
      const x = p.x * viewW;
      const y = p.y * viewH;
      if (pt === "bokeh") {
        ctx.fillStyle = wantFg ? "rgba(255,212,118,0.22)" : "rgba(255,180,82,0.12)";
        ctx.beginPath(); ctx.arc(x, y, p.size * 2.1, 0, TAU); ctx.fill();
      } else if (pt === "firefly") {
        const tw = 0.45 + 0.55 * Math.sin(p.phase * 2.5);
        ctx.fillStyle = `rgba(255,232,148,${(wantFg ? 0.75 : 0.4) * tw})`;
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.55, 0, TAU); ctx.fill();
      } else if (pt === "neon") {
        ctx.fillStyle = (i & 1) ? "rgba(0,229,255,0.72)" : "rgba(255,30,86,0.72)";
        ctx.beginPath(); ctx.arc(x, y, p.size * 0.5, 0, TAU); ctx.fill();
      } else if (p.isPetal && (pt === "sakura" || pt === "violet_petal" || pt === "ember")) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase * 0.65);
        ctx.fillStyle = pt === "sakura"
          ? (wantFg ? "rgba(255,192,212,0.82)" : "rgba(220,148,176,0.45)")
          : pt === "violet_petal"
            ? (wantFg ? "rgba(198,128,255,0.78)" : "rgba(128,68,188,0.45)")
            : (wantFg ? "rgba(192,18,38,0.80)" : "rgba(118,10,24,0.46)");
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, TAU); ctx.fill();
        ctx.restore();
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
  let lastNow = performance.now();
  let hudAccum = 0;

  function frame(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt, 0, 0.05);
    if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;

    if (!paused) {
      simTime += dt;
      if (!dragging) autoYaw += AUTO_YAW_SPEED * dt;
      mistMoonX = (mistMoonX + dt * 20) % 240;
      mistFloorX = (mistFloorX - dt * 15) % 1280;
      if (mistFloorX < 0) mistFloorX += 1280;

      if (currentTheme.lightning) {
        lightTimer -= dt;
        if (lightTimer <= 0) {
          lightFlash = 0.85; lightSub = 0.24; lightTimer = 6.5 + Math.random() * 5.0;
        }
        if (lightFlash > 0) lightFlash = Math.max(0, lightFlash - dt * 2.4);
        if (lightSub > 0) {
          lightSub -= dt;
          if (lightSub <= 0) lightFlash = Math.max(lightFlash, 0.48);
        }
      } else {
        lightFlash = 0;
      }

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.phase += dt * (p.fg ? 1.8 : 1.2);
        p.x += (p.vx + Math.sin(p.phase) * p.amp) * dt;
        p.y += p.vy * dt;
        if (p.y > 1.03) { p.y = -0.03; p.x = Math.random() * 1.06; }
        if (p.x < -0.03) p.x = 1.03;
        else if (p.x > 1.04) p.x = -0.02;
      }
    }

    audio.update(dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove("visible");
    }

    const t = simTime;
    const fState = flower.update(t);
    if (!paused) updateEffects(t, dt, flower.dripWorld);

    // Smooth camera framing shifts right to center when studio drawer hides or in gift mode
    const centered = uiHidden || state.giftMode || viewW <= 820;
    targetCxFrac = centered ? 0.50 : 0.37;
    curCxFrac += (targetCxFrac - curCxFrac) * Math.min(1, dt * 7);
    const scaleFit = Math.min(viewW / 1280, viewH / 800);
    curFov = 860 * Math.max(0.56, scaleFit * (viewW <= 820 ? 0.92 : 1.02));
    curCx = viewW * curCxFrac;
    curCy = viewW <= 820 && !uiHidden && !state.giftMode ? viewH * 0.36 : viewH * 0.52;

    buildRotMatrix(pitch, autoYaw + userYaw, Math.sin(t * 1.1) * 0.034 * smoothstep(1.1, 3.0, t), rotM);

    // Single-pass O(N) Z-buffer
    frameStamp++;
    if (frameStamp > 0x7ffffff0) { cellStamp.fill(0); frameStamp = 1; }
    occCount = 0;

    // 1. Stem, thorns, leaves, calyx
    if (fState.stemEase > 0.005) {
      const fol = flower.foliage;
      const fullG = t >= 3.15;
      for (let i = 0; i < fol.count; i++) {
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
        plotPoint(px, py, pz, fol.nrm[k], fol.nrm[k + 1], fol.nrm[k + 2], fol.mat[i], fol.rim[i], fol.ao[i], fol.ov[i], false);
      }
    }

    // 2. Active Flower Petals & Stamens
    const pp = flower.petalPool;
    if (fState.hasPetals) {
      for (let i = 0; i < pp.pCount; i++) {
        const k = i * 3;
        plotPoint(pp.pPts[k], pp.pPts[k + 1], pp.pPts[k + 2], pp.pNrm[k], pp.pNrm[k + 1], pp.pNrm[k + 2], pp.pMat[i], pp.pRim[i], pp.pAo[i], null, false);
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

    // 3. Effects (Blood / Crystal Dew / Falling Petals)
    if (state.effect === "blood" || state.effect === "dew") {
      const poolEase = smoothstep(2.6, 4.8, t);
      if (poolEase > 0.01) {
        const baseR = (1.05 + 0.25 * smoothstep(5.0, 12.0, t) + poolBonus) * poolEase;
        for (let i = 0; i < poolUx.length; i++) {
          const px = poolUx[i] * baseR, pz = poolUz[i] * baseR;
          let py = POOL_Y, nx = 0, ny = 1, nz = 0;
          for (let r = 0; r < ripples.length; r++) {
            const rp = ripples[r];
            const dx = px - rp.x, dz = pz - rp.z;
            const dist = Math.hypot(dx, dz) + 1e-4;
            const wr = rp.age * 0.92;
            const fade = Math.max(0, 1 - rp.age / 2.4);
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
          const rp = ripples[r];
          const wr = rp.age * 0.92;
          const fade = Math.max(0, 1 - rp.age / 2.4);
          if (wr > 0.04 && fade > 0.08) {
            const ch = fade > 0.45 ? "=" : "~";
            for (let k = 0; k < RING_SEGS; k++) {
              plotPoint(rp.x + ringCos[k] * wr, POOL_Y + 0.03 * fade, rp.z + ringSin[k] * wr, 0, 0.92, -0.38, MAT_EFFECT, 0.45 + 0.55 * fade, 1.0, ch, false);
            }
          }
        }
      }
      for (let i = 0; i < drips.length; i++) {
        const d = drips[i];
        if (d.state === "forming") {
          const sag = 0.12 * Math.pow(d.charge, 1.6);
          plotPoint(d.x, d.y - sag, d.z, 0.2, 0.4, -0.88, MAT_EFFECT, 0.65 + 0.35 * d.charge, 1.0, d.charge < 0.45 ? "o" : "O", false);
        } else if (d.state === "falling") {
          plotPoint(d.x, d.y, d.z, 0.25, 0.35, -0.90, MAT_EFFECT, 1.0, 1.0, state.effect === "dew" ? "o" : "V", true);
          for (let k = 1; k <= 3; k++) {
            plotPoint(d.x, d.y + 0.075 * k, d.z, 0.15, 0.2, -0.96, MAT_EFFECT, Math.max(0.25, 0.8 - 0.18 * k), 1.0, "|", false);
          }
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

    // ---- Draw Backdrop ----
    const bgG = ctx.createRadialGradient(viewW * 0.42, viewH * 0.46, viewW * 0.06, viewW * 0.5, viewH * 0.5, viewW * 0.75);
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
    const moonX = centered ? viewW * 0.78 : viewW * 0.61;
    const moonY = viewH * 0.22;
    const mScale = clamp(Math.min(viewW / 1280, viewH / 800), 0.52, 1.25);

    if (moonEase > 0.004) {
      ctx.save();
      const pulseA = moonEase * (0.08 + audio.beatPulse * 0.55);
      if (pulseA > 0.02) {
        ctx.globalAlpha = pulseA;
        const ps = pulseCanvas.width * mScale;
        ctx.drawImage(pulseCanvas, moonX - ps * 0.5, moonY - ps * 0.5, ps, ps);
      }
      ctx.globalAlpha = moonEase;
      const ms = orbCanvas.width * mScale;
      ctx.drawImage(orbCanvas, moonX - ms * 0.5, moonY - ms * 0.5, ms, ms);

      if (lightFlash > 0.01) {
        ctx.globalAlpha = lightFlash * 0.20;
        ctx.fillStyle = "#a51022";
        ctx.fillRect(0, 0, viewW, viewH);
      }
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const stRgb = currentTheme.starTint;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = s.nx * viewW, sy = s.ny * viewH;
        if (Math.hypot(sx - moonX, sy - moonY) < 76 * mScale) continue;
        const b = moonEase * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase)));
        if (b < 0.16) continue;
        ctx.fillStyle = `rgba(${stRgb[0]},${stRgb[1]},${stRgb[2]},${b.toFixed(2)})`;
        ctx.fillText(s.ch, sx, sy);
      }
      ctx.restore();

      const mw = mistMoonCanvas.width * mScale;
      const mh = mistMoonCanvas.height * mScale;
      ctx.drawImage(mistMoonCanvas, moonX - (330 - mistMoonX) * mScale, moonY - mh * 0.5, mw, mh);
    }

    drawAmbientParticles(false);

    // ---- Draw Micro-Typography 3D Scene ----
    ctx.font = FONT_SPEC;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const wordStr = (state.word || "CRIMSON").trim().toUpperCase() || "CRIMSON";
    const wordLen = wordStr.length;
    const halfW = CELL_W * 0.5, halfH = CELL_H * 0.5;
    let lastCol = "";
    const sparks = [];

    for (let j = 0; j < occCount; j++) {
      const idx = occList[j];
      const mat = cellMat[idx];
      const rim = cellRim[idx];
      const ao = cellAo[idx];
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

      const gx = idx % cols;
      const gy = Math.floor(idx / cols);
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

      const px = gridOx + gx * CELL_W + halfW;
      const py = gridOy + gy * CELL_H + halfH;
      ctx.fillText(ch, px, py);
      if (cellSpark[idx]) sparks.push(px, py, mat === MAT_EFFECT ? 1 : 0);
    }

    // Crisp lightweight additive spark glints
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let s = 0; s < sparks.length; s += 3) {
      if (sparks[s + 2] === 1) ctx.drawImage(glintCanvas, sparks[s] - 11, sparks[s + 1] - 11);
      else ctx.drawImage(sparkCanvas, sparks[s] - 9, sparks[s + 1] - 9);
    }
    ctx.restore();

    // Foreground mist & falling petals
    const fx = (mistFloorX / 1280) * viewW;
    const fh = 128 * clamp(viewH / 800, 0.7, 1.3);
    ctx.drawImage(mistFloorCanvas, fx - viewW, viewH - fh - 4, viewW, fh);
    ctx.drawImage(mistFloorCanvas, fx, viewH - fh - 4, viewW, fh);
    drawAmbientParticles(true);

    // Dual maroon audio visualizers
    drawVisualizer(miniVizCtx, miniViz.width, miniViz.height, audio.bars);
    drawVisualizer(drawerVizCtx, drawerViz.width, drawerViz.height, audio.bars);

    // Throttled HUD updates (~6x/sec)
    hudAccum += dt;
    if (hudAccum >= 0.16) {
      hudAccum = 0;
      const pTxt = paused ? " · PAUSED" : "";
      hudTelemetry.textContent = `${Math.round(fpsSmooth)} FPS · ${t.toFixed(1)}s · ${phaseLabel(t)}${pTxt}`;
      if (state.giftMode && !state.permanent) updateCountdownBadge();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
