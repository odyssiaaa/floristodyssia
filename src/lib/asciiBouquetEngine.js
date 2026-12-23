/**
 * Florist Odyssia — 3D Semantic ASCII Neon-Bloom Bouquet Engine
 * Inspired by Halil Colak's ASCII flower bouquet architecture (aset/*.py):
 * - starlit_roses.py: layered rose_profile, ruffle sin(4.4*v), folded paper, satin bow
 * - lavender_bouquet (1).py: golden-angle spikes, spiral whorls, cellophane cone, twine tag
 * - lily_of_the_valley.py: arching racemes, 6-lobe nodding bell lanterns, golden dust
 * - opal_tulips.py: 6-petal cupped tulips, iridescent opal color interpolation, veins
 *
 * Zero dependencies · CSP script-src 'self' safe · Browser + Node VM compatible.
 */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AsciiBouquetEngine = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const TAU = Math.PI * 2;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const MAX_DPR = 2.0;

  const MAT = {
    NONE: 0,
    PETAL: 1,
    STEM: 2,
    LEAF: 3,
    PAPER: 4,
    RIBBON: 5,
    SPARK: 6,
    SCENT: 7,
  };

  const PRESETS = [
    {
      id: "rose",
      name: "Starlit Roses",
      shortName: "Rose",
      emoji: "🌹",
      subtitle: "Starlit Crimson & Pink Roses",
      petalWord: "starlight",
      accentHex: "#ff5c8a",
      accentSoft: "rgba(255, 92, 138, 0.24)",
      bloomTint: [1.0, 0.56, 0.68],
      bgInner: "#1a060e",
      bgOuter: "#050205",
      light: [-0.46, -0.68, 0.56],
      sparkColor: [255, 226, 198],
      scentColor: [255, 166, 192],
    },
    {
      id: "lavender",
      name: "Glowing Lavender",
      shortName: "Lavender",
      emoji: "💜",
      subtitle: "Glowing Violet & Indigo Lavender",
      petalWord: "lavender()",
      accentHex: "#b388ff",
      accentSoft: "rgba(179, 136, 255, 0.24)",
      bloomTint: [0.80, 0.64, 1.0],
      bgInner: "#100820",
      bgOuter: "#040208",
      light: [-0.42, -0.66, 0.62],
      sparkColor: [238, 228, 255],
      scentColor: [196, 162, 255],
    },
    {
      id: "lily",
      name: "Lily of the Valley",
      shortName: "Lily",
      emoji: "🔔",
      subtitle: "Luminous White & Gold Lily of the Valley",
      petalWord: "lilybell{}",
      accentHex: "#ffd98a",
      accentSoft: "rgba(255, 217, 138, 0.22)",
      bloomTint: [1.0, 0.86, 0.60],
      bgInner: "#141008",
      bgOuter: "#040403",
      light: [-0.52, -0.70, 0.49],
      sparkColor: [255, 240, 200],
      scentColor: [255, 206, 120],
    },
    {
      id: "tulip",
      name: "Opal Tulips",
      shortName: "Tulip",
      emoji: "🌷",
      subtitle: "Iridescent Opal & Peach Tulips",
      petalWord: "opaltulip()",
      accentHex: "#ff9ed2",
      accentSoft: "rgba(255, 158, 210, 0.24)",
      bloomTint: [0.94, 0.80, 1.0],
      bgInner: "#140918",
      bgOuter: "#040207",
      light: [-0.44, -0.64, 0.62],
      sparkColor: [248, 240, 255],
      scentColor: [164, 224, 240],
    },
  ];

  const PRESET_MAP = Object.create(null);
  for (let i = 0; i < PRESETS.length; i++) PRESET_MAP[PRESETS[i].id] = PRESETS[i];

  function getPreset(id) {
    return PRESET_MAP[id] || PRESET_MAP.rose;
  }

  function mapFlowerToAsciiPreset(flowerId) {
    const id = String(flowerId || "").trim().toLowerCase();
    if (PRESET_MAP[id]) return id;
    const table = {
      peony_higanbana: "rose",
      velvet_rose: "rose",
      spider_lily: "rose",
      sakura: "rose",
      camellia: "rose",
      hibiscus: "rose",
      hibiscus_crimson: "rose",
      black_dahlia: "rose",
      royal_iris: "lavender",
      lavender_sprigs: "lavender",
      hydrangea: "lavender",
      babys_breath: "lavender",
      blue_dandelion: "lavender",
      lily_of_the_valley: "lily",
      sacred_lotus: "lily",
      moonlight_orchid: "lily",
      calla_lily: "lily",
      golden_sunflower: "lily",
      stargazer_lily: "tulip",
      midnight_tulip: "tulip",
    };
    return table[id] || "rose";
  }

  // -------------------------------------------------------------------------
  // Math & Deterministic RNG Helpers
  // -------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(lo, hi, v) {
    const t = clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mix3(a, b, t) {
    const k = clamp(t, 0, 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }

  function norm3(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function bezier3(p0, p1, p2, t) {
    const u = 1 - t;
    return [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
      u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
    ];
  }

  function facingMatrix(tx, ty, spin) {
    const n = norm3(tx, ty, 1.0);
    // cross([0,1,0], n) = [n[2], 0, -n[0]]
    let sx = n[2], sy = 0, sz = -n[0];
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx /= sl; sy /= sl; sz /= sl;
    const ux = n[1] * sz - n[2] * sy;
    const uy = n[2] * sx - n[0] * sz;
    const uz = n[0] * sy - n[1] * sx;
    const c = Math.cos(spin), s = Math.sin(spin);
    return [
      c * sx + s * ux, c * sy + s * uy, c * sz + s * uz,
      -s * sx + c * ux, -s * sy + c * uy, -s * sz + c * uz,
      n[0], n[1], n[2],
    ];
  }

  function matVec(m, x, y, z) {
    return [
      x * m[0] + y * m[3] + z * m[6],
      x * m[1] + y * m[4] + z * m[7],
      x * m[2] + y * m[5] + z * m[8],
    ];
  }

  function buildRotMatrix(pitch, yaw, roll, out) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    out[0] = cy * cr + sy * sp * sr;
    out[1] = cp * sr;
    out[2] = -sy * cr + cy * sp * sr;
    out[3] = -cy * sr + sy * sp * cr;
    out[4] = cp * cr;
    out[5] = sy * sr + cy * sp * cr;
    out[6] = sy * cp;
    out[7] = -sp;
    out[8] = cy * cp;
  }

  function exposeChannel(c) {
    const v = Math.max(0, c);
    return v > 0.72 ? 1 - 0.28 * Math.exp(-(v - 0.72) / 0.28) : v;
  }

  function sanitizePersonalToken(raw, maxLen) {
    if (!raw || typeof raw !== "string") return "";
    // Remove control chars and keep crisp printable text (letters, digits, spaces, basic punctuation)
    return raw.replace(/[^\x20-\x7E\u00C0-\u017F✦·]/g, "").replace(/\s+/g, " ").trim().slice(0, maxLen || 32);
  }

  function buildSemanticTokens(preset, personal) {
    const rec = sanitizePersonalToken(personal && personal.recipient, 24);
    const msg = sanitizePersonalToken(personal && personal.message, 28);
    const pParts = ["bloom{}", "rose()", "petal;", "mekar()", preset.petalWord];
    if (rec) pParts.splice(1, 0, rec);
    if (msg && msg.length <= 22) pParts.splice(4, 0, msg.replace(/\s+/g, "_"));
    else if (rec) pParts.push(rec);

    const petalStream = pParts.join("·") + "·";
    return {
      [MAT.NONE]: " ",
      [MAT.PETAL]: petalStream,
      [MAT.STEM]: "stem()~;grow{}stem()~;",
      [MAT.LEAF]: "leaf;~;grow{}leaf;~;",
      [MAT.PAPER]: "paper[]wrap=paper[]wrap=",
      [MAT.RIBBON]: "ribbon()bow{}ribbon()bow{}",
      [MAT.SPARK]: "*+··*✦*+·",
      [MAT.SCENT]: "scent~·*scent~",
    };
  }

  // -------------------------------------------------------------------------
  // Point Cloud Collector
  // -------------------------------------------------------------------------
  function createCollector() {
    const pts = [];
    const nrm = [];
    const col = [];
    const mat = [];
    const rim = [];
    const glow = [];
    const phase = [];
    return {
      push(x, y, z, nx, ny, nz, r, g, b, m, rm, gl, ph) {
        const nl = Math.hypot(nx, ny, nz) || 1;
        pts.push(x, y, z);
        nrm.push(nx / nl, ny / nl, nz / nl);
        col.push(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1));
        mat.push(m);
        rim.push(rm);
        glow.push(gl);
        phase.push(ph);
      },
      finalize() {
        return {
          count: mat.length,
          pts: new Float32Array(pts),
          nrm: new Float32Array(nrm),
          col: new Float32Array(col),
          mat: new Uint8Array(mat),
          rim: new Float32Array(rim),
          glow: new Float32Array(glow),
          phase: new Float32Array(phase),
        };
      },
    };
  }

  function addTube(C, p0, p1, p2, r0, r1, segs, rings, col0, col1, matId, phaseStart, phaseEnd, rimVal, glowVal) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = bezier3(p0, p1, p2, t);
      const tNext = Math.min(1, t + 0.02);
      const pN = bezier3(p0, p1, p2, tNext);
      const tx = pN[0] - p[0], ty = pN[1] - p[1], tz = pN[2] - p[2];
      const tn = norm3(tx, ty, tz);
      let refX = 0, refY = 0, refZ = 1;
      if (Math.abs(tn[2]) > 0.85) { refX = 1; refZ = 0; }
      const s1 = norm3(tn[1] * refZ - tn[2] * refY, tn[2] * refX - tn[0] * refZ, tn[0] * refY - tn[1] * refX);
      const s2 = norm3(tn[1] * s1[2] - tn[2] * s1[1], tn[2] * s1[0] - tn[0] * s1[2], tn[0] * s1[1] - tn[1] * s1[0]);
      const rad = lerp(r0, r1, t);
      const cc = mix3(col0, col1, t);
      const ph = lerp(phaseStart, phaseEnd, t);
      for (let j = 0; j < rings; j++) {
        const a = (TAU * j) / rings;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = s1[0] * ca + s2[0] * sa;
        const ny = s1[1] * ca + s2[1] * sa;
        const nz = s1[2] * ca + s2[2] * sa;
        C.push(p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad, nx, ny, nz, cc[0], cc[1], cc[2], matId, rimVal, glowVal, ph);
      }
    }
  }

  function addLeafBlade(C, p0, p1, p2, width, segs, across, cDark, cLight, rimVal, phBase) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = bezier3(p0, p1, p2, t);
      const pN = bezier3(p0, p1, p2, Math.min(1, t + 0.03));
      const tx = pN[0] - p[0], ty = pN[1] - p[1], tz = pN[2] - p[2];
      const side = norm3(-ty, tx, 0.15 * tz);
      const up = norm3(side[1] * tz - side[2] * ty, side[2] * tx - side[0] * tz, side[0] * ty - side[1] * tx);
      const teeth = 1 - 0.12 * ((t * 9) % 1) * smoothstep(0.1, 0.25, t);
      const halfW = width * Math.sin(Math.PI * Math.pow(t, 0.78)) * teeth;
      for (let j = 0; j <= across; j++) {
        const v = (j / across) * 2 - 1;
        const fold = Math.abs(v) * halfW * 0.26;
        const px = p[0] + side[0] * v * halfW + up[0] * fold;
        const py = p[1] + side[1] * v * halfW + up[1] * fold;
        const pz = p[2] + side[2] * v * halfW + up[2] * fold;
        const lit = clamp(0.18 + 0.58 * t + 0.22 * Math.abs(v), 0, 1);
        const cc = mix3(cDark, cLight, lit);
        const edge = smoothstep(0.75, 0.98, Math.abs(v));
        C.push(px, py, pz, up[0] + side[0] * v * 0.35, up[1] + side[1] * v * 0.35, up[2] + side[2] * v * 0.35, cc[0], cc[1], cc[2], MAT.LEAF, rimVal + edge * 0.55, 0.08 + edge * 0.16, phBase + t * 0.45);
      }
    }
  }

  function addSatinBow(C, knot, scale, cDark, cBody, cHigh, glowBase) {
    // Twin loops + central knot + 2 waving tails (inspired by starlit_roses.py BOW_RINGS / LEFT_TAIL / RIGHT_TAIL)
    for (const dir of [-1, 1]) {
      const segs = 28;
      const rows = 5;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = t * TAU;
        const lx = dir * (0.28 + 0.40 * Math.sin(a * 0.5)) * (1 - Math.cos(a)) * 0.5 * scale;
        const ly = (-0.18 * Math.sin(a) + 0.12 * (1 - Math.cos(a))) * scale;
        const lz = 0.14 * Math.sin(a) * scale;
        const silk = 0.5 + 0.5 * Math.sin(t * TAU * 2);
        for (let j = 0; j < rows; j++) {
          const v = (j / (rows - 1)) * 2 - 1;
          const bw = 0.15 * scale;
          const cc = mix3(cDark, mix3(cBody, cHigh, silk), 0.3 + 0.7 * (1 - Math.abs(v) * 0.5));
          C.push(
            knot[0] + lx,
            knot[1] + ly + v * bw,
            knot[2] + lz + Math.abs(v) * 0.04 * scale,
            dir * 0.3, -0.3 + v * 0.4, 0.85,
            cc[0], cc[1], cc[2],
            MAT.RIBBON, 0.55 + silk * 0.35, glowBase + silk * 0.18, 0.38 + t * 0.18
          );
        }
      }
      // Wavy hanging tail
      const tSegs = 24;
      for (let i = 0; i <= tSegs; i++) {
        const t = i / tSegs;
        const px = knot[0] + dir * (0.10 + t * 0.72 + Math.sin(t * 4.5 + dir) * 0.14) * scale;
        const py = knot[1] + (0.04 + t * 1.18) * scale;
        const pz = knot[2] + (0.12 + Math.sin(t * 5.2 + dir) * 0.16) * scale;
        const tw = 0.08 * scale * (1 + t * 0.35);
        for (let j = 0; j < 4; j++) {
          const v = (j / 3) * 2 - 1;
          const silk = 0.5 + 0.5 * Math.sin(t * 7 + v * 2.2);
          const cc = mix3(cBody, cHigh, silk * 0.78);
          C.push(px + v * tw, py, pz + v * 0.05 * scale, dir * 0.25, -0.25, 0.9, cc[0], cc[1], cc[2], MAT.RIBBON, 0.48 + silk * 0.30, glowBase + silk * 0.14, 0.42 + t * 0.20);
        }
      }
    }
    // Central knot pearl
    for (let i = 0; i < 18; i++) {
      const th = Math.acos(1 - (2 * (i + 0.5)) / 18);
      const ph = i * GOLDEN_ANGLE;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.sin(th) * Math.sin(ph), nz = Math.cos(th);
      C.push(knot[0] + nx * 0.14 * scale, knot[1] + ny * 0.11 * scale, knot[2] + nz * 0.14 * scale, nx, ny, nz, cHigh[0], cHigh[1], cHigh[2], MAT.RIBBON, 0.75, glowBase + 0.25, 0.36);
    }
  }

  function applyBouquetPose(cloud, pivotY, tiltX, tiltZ) {
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    const pts = cloud.pts, nrm = cloud.nrm;
    for (let i = 0; i < cloud.count; i++) {
      const k = i * 3;
      const x = pts[k], y = pts[k + 1] - pivotY, z = pts[k + 2];
      // Uniform tilt around shared bouquet waist pivot (0, pivotY, 0)
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      const y2 = y1 * cx - z * sx;
      const z2 = y1 * sx + z * cx;
      pts[k] = x1;
      pts[k + 1] = y2 + pivotY;
      pts[k + 2] = z2;

      const nx = nrm[k], ny = nrm[k + 1], nz = nrm[k + 2];
      const nx1 = nx * cz - ny * sz;
      const ny1 = nx * sz + ny * cz;
      nrm[k] = nx1;
      nrm[k + 1] = ny1 * cx - nz * sx;
      nrm[k + 2] = ny1 * sx + nz * cx;
    }
    return cloud;
  }

  function addWrapCone(C, knotY, topY, skirtY, rBase, rTop, rimPhase, creases, cDark, cEdge, glowBase, cols, rows, seed) {
    const rng = mulberry32(seed);
    const cr = [];
    for (let k = 0; k < creases; k++) cr.push({ f: 4 + Math.floor(rng() * 8), s: (rng() - 0.5) * 3.0, o: rng(), a: 0.45 + rng() * 0.55 });
    for (let iy = 0; iy <= rows; iy++) {
      const uRaw = iy / rows;
      const u = lerp(-0.32, 1.0, uRaw);
      const isSkirt = u < 0;
      const y = isSkirt ? lerp(knotY, skirtY, -u / 0.32) : lerp(knotY, topY, u);
      const baseR = isSkirt ? rBase * (1 + 2.2 * (-u / 0.32)) : lerp(rBase, rTop, Math.pow(u, 0.88));
      for (let ix = 0; ix < cols; ix++) {
        const ang = (TAU * ix) / cols;
        // Asymmetrical corner peaks reminiscent of folded cellophane/bouquet paper, concentric around (0, y, 0)
        const corners = 0.22 * Math.cos(ang * 5 + rimPhase) + 0.12 * Math.sin(ang * 3 - rimPhase);
        if (!isSkirt && u > 0.72 - 0.22 * (1 - corners)) continue;
        let fold = 0;
        for (let k = 0; k < cr.length; k++) {
          const tri = 1 - Math.abs(2 * (((cr[k].f * ang) / TAU + cr[k].s * u + cr[k].o) % 1 + 1) % 1 - 1);
          fold += cr[k].a * (tri - 0.5);
        }
        const rad = baseR * (1 + 0.085 * fold * Math.min(1, Math.abs(u) * 4));
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad * 0.88;
        const nx = Math.cos(ang) + fold * 0.28;
        const ny = isSkirt ? 0.35 : -0.22;
        const nz = Math.sin(ang) * 0.88;
        const edge = smoothstep(0.55, 0.98, Math.abs(fold) * 0.9) * 0.5 + smoothstep(0.68, 0.98, Math.abs(u)) * 0.5;
        const cc = mix3(cDark, cEdge, clamp(edge * 0.85 + Math.abs(Math.sin(ang)) * 0.18, 0, 1));
        C.push(px, y, pz, nx, ny, nz, cc[0], cc[1], cc[2], MAT.PAPER, 0.38 + edge * 0.55, glowBase + edge * 0.18, 0.24 + (isSkirt ? 0.12 : u * 0.26));
      }
    }
  }

  // -------------------------------------------------------------------------
  // Preset 1: Starlit Crimson & Pink Roses (from aset/starlit_roses.py)
  // -------------------------------------------------------------------------
  function buildRoseBouquet(isMobile) {
    const C = createCollector();
    const rng = mulberry32(47);
    const knot = [0, 0.82, 0.0];

    const palettes = [
      [[0.46, 0.07, 0.18], [0.92, 0.24, 0.40], [1.0, 0.72, 0.78]], // crimson rose
      [[0.52, 0.12, 0.24], [0.96, 0.46, 0.58], [1.0, 0.86, 0.88]], // pink starlit
      [[0.48, 0.08, 0.20], [0.90, 0.32, 0.36], [1.0, 0.76, 0.68]], // warm peach-crimson
      [[0.42, 0.10, 0.26], [0.88, 0.36, 0.56], [1.0, 0.78, 0.86]], // mauve velvet
    ];

    const roses = [
      { cx: -0.78, cy: -0.82, cz: 0.22, s: 0.72, tx: -0.25, ty: -0.58, spin: 0.4, op: 0.92, p: 0 },
      { cx: 0.58,  cy: -0.96, cz: -0.10, s: 0.82, tx: 0.28,  ty: -0.72, spin: 2.1, op: 0.72, p: 1 },
      { cx: -0.62, cy: -0.05, cz: 0.58, s: 0.68, tx: -0.22, ty: -0.25, spin: 1.3, op: 1.00, p: 2 },
      { cx: 0.68,  cy: -0.18, cz: 0.46, s: 0.66, tx: 0.34,  ty: -0.28, spin: 4.0, op: 0.95, p: 3 },
      // 3 smaller buds framing top & heart
      { cx: -1.16, cy: -1.32, cz: -0.22, s: 0.44, tx: -0.45, ty: -0.88, spin: 0.8, op: 0.52, p: 2, bud: true },
      { cx: 1.18,  cy: -1.12, cz: -0.18, s: 0.44, tx: 0.52,  ty: -0.84, spin: 2.4, op: 0.52, p: 1, bud: true },
      { cx: 0.02,  cy: -0.52, cz: 0.44,  s: 0.48, tx: 0.0,   ty: -0.48, spin: 3.2, op: 0.68, p: 0, bud: true },
    ];

    // Curved stems + lower stems
    for (let i = 0; i < roses.length; i++) {
      const r = roses[i];
      addTube(C, [knot[0] + (rng() - 0.5) * 0.14, knot[1], knot[2]], [r.cx * 0.48, lerp(knot[1], r.cy, 0.48), r.cz * 0.45], [r.cx, r.cy + 0.12, r.cz], 0.055, 0.036, 14, 5, [0.10, 0.24, 0.14], [0.42, 0.64, 0.36], MAT.STEM, 0.0, 0.34, 0.28, 0.12);
      // Lower tail stem below knot
      const lx = (r.cx - 0.0) * 0.34 + (rng() - 0.5) * 0.10;
      addTube(C, [knot[0], knot[1], knot[2]], [lx * 0.6, knot[1] + 0.62, r.cz * 0.2], [lx, knot[1] + 1.24 + rng() * 0.25, r.cz * 0.1], 0.052, 0.042, 10, 4, [0.12, 0.26, 0.15], [0.22, 0.38, 0.20], MAT.STEM, 0.0, 0.22, 0.22, 0.08);
    }

    // Layered roses using rose_profile + golden-angle phyllotaxis
    const petalsPerRose = isMobile ? 22 : 34;
    const uSteps = isMobile ? 5 : 7;
    const vSteps = isMobile ? 4 : 5;
    for (let ri = 0; ri < roses.length; ri++) {
      const spec = roses[ri];
      const pal = palettes[spec.p];
      const M = facingMatrix(spec.tx, spec.ty, spec.spin);
      const count = spec.bud ? Math.round(petalsPerRose * 0.58) : petalsPerRose;
      for (let pi = 0; pi < count; pi++) {
        const layer = pi / Math.max(1, count - 1);
        const az = pi * GOLDEN_ANGLE + spec.spin;
        const wave0 = rng() * TAU;
        const wave1 = rng() * TAU;
        const halfAng = ((112 - 58 * Math.pow(layer, 0.8)) * Math.PI) / 180;
        const lean = (-0.14 * (1 - layer) + spec.op * (0.12 + 1.05 * Math.pow(layer, 1.15)));
        const curl = spec.op * (0.34 + 1.12 * Math.pow(layer, 1.25));
        for (let iu = 1; iu <= uSteps; iu++) {
          const u = iu / uSteps;
          const ang = lerp(1.38, lean, smoothstep(0.06, 0.56, u)) + curl * smoothstep(0.65, 1.0, u);
          const baseRad = spec.s * (0.14 * layer + (0.28 + 0.52 * layer) * u * Math.sin(ang) * 0.92 + 0.22 * layer * u);
          const baseH = spec.s * ((0.22 - 0.14 * layer) * (1 - u) + (0.58 + 0.18 * (1 - layer)) * u * Math.cos(ang));
          for (let iv = 0; iv <= vSteps; iv++) {
            const v = (iv / vSteps) * 2 - 1;
            const ripple = 0.032 * (0.4 + layer) * (Math.sin(4.4 * v + wave0) + 0.6 * Math.sin(9.5 * v + wave1)) * Math.pow(u, 3);
            const tipCut = 1 - (0.10 + 0.18 * layer) * Math.abs(v) * Math.abs(v) * Math.abs(v);
            const r = baseRad * tipCut + ripple * spec.s;
            const theta = az + halfAng * v * (0.58 + 0.42 * u);
            const lx = r * Math.cos(theta);
            const ly = r * Math.sin(theta);
            const lz = baseH - 0.12 * spec.s * spec.op * layer * Math.abs(v) * Math.abs(v) * Math.pow(u, 2) + ripple * spec.s * 0.8;
            const wp = matVec(M, lx, ly, lz);
            const wn = matVec(M, Math.cos(theta) * (0.5 + 0.4 * u), Math.sin(theta) * (0.5 + 0.4 * u), 0.72 - 0.35 * layer * u);
            const edge = Math.max(smoothstep(0.84, 1.0, u), smoothstep(0.78, 1.0, Math.abs(v)));
            const heart = (1 - layer) * (1 - u * 0.6);
            let cc = mix3(pal[0], pal[1], clamp(0.18 + layer * 0.52 + u * 0.42, 0, 1));
            cc = mix3(cc, pal[2], edge * 0.78 + heart * 0.25);
            C.push(spec.cx + wp[0], spec.cy + wp[1], spec.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.32 + edge * 0.68, 0.16 + edge * 0.48 + heart * 0.16, 0.44 + layer * 0.30 + u * 0.16);
          }
        }
      }
    }

    // Serrated leaves framing bouquet
    const leaves = [
      [[-0.36, 0.12, 0.12], [-0.95, -0.35, 0.18], [-1.52, -0.25, -0.05], 0.26],
      [[0.38, 0.10, 0.12], [1.02, -0.38, 0.12], [1.58, -0.22, -0.10], 0.26],
      [[-0.45, -0.58, -0.12], [-0.98, -1.06, -0.22], [-1.36, -1.28, -0.32], 0.22],
      [[0.46, -0.52, -0.12], [1.06, -0.92, -0.22], [1.46, -0.82, -0.26], 0.22],
      [[-0.18, 0.32, 0.36], [-0.62, 0.08, 0.54], [-1.05, 0.34, 0.42], 0.24],
      [[0.22, 0.28, 0.38], [0.68, 0.04, 0.56], [1.08, 0.32, 0.40], 0.24],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const L = leaves[i];
      addLeafBlade(C, L[0], L[1], L[2], L[3], isMobile ? 8 : 11, isMobile ? 3 : 4, [0.06, 0.16, 0.12], [0.46, 0.68, 0.36], 0.35, 0.28 + i * 0.04);
    }

    // Folded wrapping paper cone + skirt (MAT.PAPER) seated snugly under lower roses
    addWrapCone(C, knot[1], -0.44, 1.56, 0.28, 1.58, 0.24, 7, [0.40, 0.24, 0.30], [0.96, 0.78, 0.76], 0.14, isMobile ? 42 : 62, isMobile ? 16 : 24, 4701);

    // Satin bow & flowing tails (MAT.RIBBON)
    addSatinBow(C, [knot[0], knot[1] - 0.02, 0.28], 1.0, [0.46, 0.18, 0.22], [0.94, 0.58, 0.56], [1.0, 0.88, 0.76], 0.24);

    // Floating starlight petals & sparkles
    const sparkles = [];
    for (let i = 0; i < (isMobile ? 22 : 34); i++) {
      const a = rng() * TAU;
      const rad = 0.65 + rng() * 1.45;
      sparkles.push({
        x: Math.cos(a) * rad,
        y: -1.65 + rng() * 2.9,
        z: Math.sin(a) * rad * 0.75,
        size: 0.75 + rng() * 1.15,
        phase: rng() * TAU,
        speed: 1.8 + rng() * 2.4,
      });
    }
    return { cloud: applyBouquetPose(C.finalize(), knot[1], 0.02, -0.024), sparkles, scentCount: isMobile ? 26 : 44 };
  }

  // -------------------------------------------------------------------------
  // Preset 2: Glowing Violet & Indigo Lavender (from aset/lavender_bouquet (1).py)
  // -------------------------------------------------------------------------
  function buildLavenderBouquet(isMobile) {
    const C = createCollector();
    const rng = mulberry32(17);
    const knot = [0, 1.08, 0.0];
    const spikes = isMobile ? 38 : 52;
    const cDeep = [0.28, 0.18, 0.72];
    const cBody = [0.56, 0.40, 0.96];
    const cLilac = [0.88, 0.70, 1.0];

    for (let i = 0; i < spikes; i++) {
      const ord = (i + 0.5) / spikes;
      const theta = 0.92 * Math.sqrt(ord) * (0.94 + rng() * 0.10);
      const ph = i * GOLDEN_ANGLE + (rng() - 0.5) * 0.16;
      const len = 1.95 + rng() * 0.82 - 0.35 * Math.sin(theta) * Math.sin(theta);
      const outX = Math.sin(theta) * Math.cos(ph);
      const outZ = Math.sin(theta) * Math.sin(ph) * 0.82;
      const rimPt = [outX * 0.86, -0.05, outZ * 0.86];
      const tip = [outX * (0.86 + len * 0.52), -0.05 - Math.cos(theta) * len * 0.82, outZ * (0.86 + len * 0.48)];
      const foot = [outX * 0.24, 1.96 + rng() * 0.28, outZ * 0.18];

      // Lower stem + spike stem
      addTube(C, foot, [outX * 0.06, knot[1], outZ * 0.06], rimPt, 0.024, 0.020, 8, 3, [0.26, 0.36, 0.42], [0.34, 0.48, 0.44], MAT.STEM, 0.0, 0.28, 0.25, 0.10);
      addTube(C, rimPt, [lerp(rimPt[0], tip[0], 0.5), lerp(rimPt[1], tip[1], 0.5) - 0.06, lerp(rimPt[2], tip[2], 0.5)], tip, 0.022, 0.012, 10, 3, [0.32, 0.46, 0.42], [0.44, 0.38, 0.68], MAT.STEM, 0.22, 0.55, 0.30, 0.14);

      // Stacked spiral whorls of glowing florets along head
      const whorls = isMobile ? 8 : 11;
      const floretsPerWhorl = isMobile ? 5 : 6;
      for (let w = 0; w < whorls; w++) {
        const s = 0.20 + 0.80 * Math.pow(w / (whorls - 1), 0.92);
        const center = bezier3(rimPt, [lerp(rimPt[0], tip[0], 0.5), lerp(rimPt[1], tip[1], 0.5) - 0.06, lerp(rimPt[2], tip[2], 0.5)], tip, s);
        const whorlR = lerp(0.082, 0.032, (s - 0.2) / 0.8);
        for (let f = 0; f < floretsPerWhorl; f++) {
          const fa = (TAU * f) / floretsPerWhorl + w * 0.65 + (rng() - 0.5) * 0.25;
          const fx = Math.cos(fa) * whorlR;
          const fz = Math.sin(fa) * whorlR;
          const fy = -0.02 * (1 - s);
          const cc = mix3(mix3(cDeep, cBody, rng()), cLilac, smoothstep(0.45, 1.0, s) * 0.72);
          C.push(center[0] + fx, center[1] + fy, center[2] + fz, Math.cos(fa), -0.35, Math.sin(fa), cc[0], cc[1], cc[2], MAT.PETAL, 0.48 + s * 0.42, 0.30 + s * 0.46, 0.42 + s * 0.42);
        }
      }
    }

    // Translucent creased cellophane cone wrapper (Fresnel highlight edges)
    addWrapCone(C, knot[1], -0.18, 1.78, 0.22, 1.38, 0.20, 12, [0.34, 0.34, 0.84], [0.88, 0.88, 1.0], 0.26, isMobile ? 44 : 68, isMobile ? 16 : 24, 1702);

    // Twine band & bow + tag
    addSatinBow(C, [knot[0], knot[1], 0.22], 0.82, [0.36, 0.36, 0.84], [0.58, 0.60, 0.98], [0.86, 0.88, 1.0], 0.28);

    const sparkles = [];
    for (let i = 0; i < (isMobile ? 24 : 36); i++) {
      const a = rng() * TAU;
      const rad = 0.5 + rng() * 1.45;
      sparkles.push({
        x: Math.cos(a) * rad,
        y: -1.85 + rng() * 3.1,
        z: Math.sin(a) * rad * 0.8,
        size: 0.75 + rng() * 1.15,
        phase: rng() * TAU,
        speed: 1.6 + rng() * 2.5,
      });
    }
    return { cloud: applyBouquetPose(C.finalize(), knot[1], 0.02, -0.018), sparkles, scentCount: isMobile ? 32 : 56 };
  }

  // -------------------------------------------------------------------------
  // Preset 3: Luminous White & Gold Lily of the Valley (from aset/lily_of_the_valley.py)
  // -------------------------------------------------------------------------
  function buildLilyBouquet(isMobile) {
    const C = createCollector();
    const rng = mulberry32(11);
    const knot = [0, 0.98, 0.0];
    const racemes = isMobile ? 7 : 9;
    const cStemDark = [0.24, 0.42, 0.20];
    const cStemLight = [0.64, 0.78, 0.34];
    const cBellOuter = [0.98, 0.96, 0.90];
    const cBellCrown = [0.84, 0.88, 0.58];
    const cBellGlow = [1.0, 0.86, 0.56];

    for (let ri = 0; ri < racemes; ri++) {
      const frac = ri / Math.max(1, racemes - 1);
      const spreadX = lerp(-1.32, 1.32, frac) + (rng() - 0.5) * 0.22;
      const archH = -0.78 - Math.sin(frac * Math.PI) * 0.82 - rng() * 0.22;
      const zOff = (rng() - 0.5) * 0.76;
      const foot = [lerp(-0.34, 0.34, frac), 1.98 + rng() * 0.20, zOff * 0.25];
      const p0 = knot;
      const p1 = [spreadX * 0.42, lerp(knot[1], archH, 0.74), zOff * 0.52];
      const p2 = [spreadX, archH + 0.34, zOff];

      addTube(C, foot, knot, p0, 0.036, 0.032, 7, 3, cStemDark, [0.42, 0.58, 0.24], MAT.STEM, 0.0, 0.20, 0.28, 0.08);
      addTube(C, p0, p1, p2, 0.030, 0.016, 14, 4, [0.44, 0.60, 0.22], cStemLight, MAT.STEM, 0.14, 0.46, 0.32, 0.12);

      // 3-4 nodding 6-lobe bell lanterns along each arching raceme
      const bellCount = isMobile ? 3 : 4;
      for (let bi = 0; bi < bellCount; bi++) {
        const t = 0.42 + (0.56 * bi) / Math.max(1, bellCount - 1);
        const anchor = bezier3(p0, p1, p2, t);
        const dropLen = 0.18 + rng() * 0.08;
        const sideShift = (spreadX >= 0 ? 1 : -1) * 0.08;
        const top = [anchor[0] + sideShift, anchor[1] + dropLen * 0.65, anchor[2] + (rng() - 0.5) * 0.08];
        addTube(C, anchor, [anchor[0] + sideShift * 0.5, anchor[1] - 0.05, anchor[2]], top, 0.014, 0.010, 4, 3, cStemLight, cStemLight, MAT.STEM, 0.34, 0.48, 0.35, 0.14);

        const size = 0.20 + rng() * 0.05;
        const bRows = isMobile ? 5 : 6;
        const bCols = isMobile ? 10 : 12;
        const tiltZ = clamp(spreadX * 0.22, -0.35, 0.35);
        const ct = Math.cos(tiltZ), st = Math.sin(tiltZ);
        for (let ir = 0; ir <= bRows; ir++) {
          const u = ir / bRows;
          const bend = 2.2 * Math.min(u / 0.8, 1);
          const rim = clamp((u - 0.8) / 0.2, 0, 1);
          for (let ic = 0; ic < bCols; ic++) {
            const ang = (TAU * ic) / bCols;
            const lobe = Math.pow(1 - Math.abs(2 * (((6 * ang) / TAU) % 1) - 1), 1.2);
            const r = size * (0.92 * Math.pow(Math.sin(bend), 0.85) + (0.16 * rim + 0.18 * rim * rim) * (0.28 + 0.72 * lobe));
            const ly = size * (0.90 * (1 - Math.cos(bend)) + 0.36 * rim * (0.28 + 0.72 * lobe));
            const lx = r * Math.cos(ang);
            const lz = r * Math.sin(ang);
            const rx = lx * ct - ly * st;
            const ry = lx * st + ly * ct;
            const nx = Math.cos(ang) * ct - 0.25 * st;
            const ny = Math.cos(ang) * st + 0.25 * ct;
            const nz = Math.sin(ang);
            const cc = mix3(cBellCrown, mix3(cBellOuter, cBellGlow, rim * 0.55), smoothstep(0.06, 0.42, u));
            C.push(top[0] + rx, top[1] + ry, top[2] + lz, nx, ny, nz, cc[0], cc[1], cc[2], MAT.PETAL, 0.35 + rim * 0.65, 0.32 + u * 0.62, 0.48 + t * 0.25 + u * 0.14);
          }
        }
        // Inner golden pearl lantern glow
        C.push(top[0], top[1] + size * 1.15, top[2], 0, 1, 0.4, cBellGlow[0], cBellGlow[1], cBellGlow[2], MAT.SPARK, 0.9, 0.95, 0.68);
      }
    }

    // Broad arching emerald leaves framing the racemes
    const leaves = [
      [[0.0, 0.94, -0.05], [-0.92, -0.10, -0.10], [-1.52, -0.96, -0.16], 0.36],
      [[0.06, 0.94, -0.06], [0.98, -0.06, -0.12], [1.58, -0.84, -0.20], 0.34],
      [[0.10, 0.96, 0.08], [1.18, 0.22, 0.16], [1.82, -0.18, 0.06], 0.30],
      [[-0.08, 0.96, 0.10], [-1.14, 0.28, 0.18], [-1.72, -0.06, 0.08], 0.30],
      [[-0.02, 0.88, -0.18], [-0.18, -0.12, -0.34], [-0.36, -0.94, -0.44], 0.32],
      [[0.04, 0.88, -0.18], [0.28, -0.08, -0.34], [0.46, -0.88, -0.44], 0.32],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const L = leaves[i];
      addLeafBlade(C, L[0], L[1], L[2], L[3], isMobile ? 10 : 14, isMobile ? 4 : 5, [0.18, 0.34, 0.14], [0.56, 0.70, 0.34], 0.42, 0.20 + i * 0.04);
    }

    // Ivory-gold satin bow & tails
    addSatinBow(C, [knot[0], knot[1], 0.18], 0.92, [0.56, 0.50, 0.42], [0.88, 0.82, 0.72], [1.0, 0.94, 0.82], 0.26);

    const sparkles = [];
    for (let i = 0; i < (isMobile ? 22 : 34); i++) {
      const a = rng() * TAU;
      const rad = 0.45 + rng() * 1.45;
      sparkles.push({
        x: Math.cos(a) * rad,
        y: -1.55 + rng() * 2.9,
        z: Math.sin(a) * rad * 0.8,
        size: 0.7 + rng() * 1.1,
        phase: rng() * TAU,
        speed: 1.5 + rng() * 2.2,
      });
    }
    return { cloud: applyBouquetPose(C.finalize(), knot[1], 0.02, -0.015), sparkles, scentCount: isMobile ? 30 : 52 };
  }

  // -------------------------------------------------------------------------
  // Preset 4: Iridescent Opal & Peach Tulips (from aset/opal_tulips.py)
  // -------------------------------------------------------------------------
  function buildTulipBouquet(isMobile) {
    const C = createCollector();
    const rng = mulberry32(31);
    const knot = [0, 1.02, 0.0];
    const opal = [
      [1.0, 0.59, 0.80], // rose pink
      [0.77, 0.59, 1.0], // lilac
      [0.47, 0.75, 1.0], // opal sky
      [0.59, 0.89, 0.91], // aqua
      [1.0, 0.77, 0.63], // peach
    ];

    const tulips = [
      { cx: 0.0,   cy: -1.26, cz: 0.0,   s: 0.72, tx: 0.0,   ty: -0.25, ph: 0.0 },
      { cx: -0.82, cy: -0.88, cz: 0.20,  s: 0.66, tx: -0.32, ty: -0.20, ph: 0.8 },
      { cx: 0.86,  cy: -0.82, cz: 0.16,  s: 0.64, tx: 0.34,  ty: -0.22, ph: 1.6 },
      { cx: -0.52, cy: -0.22, cz: 0.58,  s: 0.62, tx: -0.22, ty: -0.10, ph: 2.4 },
      { cx: 0.56,  cy: -0.28, cz: 0.52,  s: 0.62, tx: 0.24,  ty: -0.12, ph: 3.1 },
      { cx: -0.68, cy: -0.46, cz: -0.52, s: 0.60, tx: -0.30, ty: 0.22,  ph: 3.9 },
      { cx: 0.70,  cy: -0.42, cz: -0.48, s: 0.60, tx: 0.28,  ty: 0.20,  ph: 4.7 },
    ];

    const uSteps = isMobile ? 7 : 10;
    const vSteps = isMobile ? 4 : 6;
    for (let ti = 0; ti < tulips.length; ti++) {
      const T = tulips[ti];
      const foot = [T.cx * 0.28, 1.98 + rng() * 0.18, T.cz * 0.20];
      addTube(C, foot, [knot[0], knot[1], knot[2]], [T.cx, T.cy + 0.42 * T.s, T.cz], 0.056, 0.044, 14, 5, [0.16, 0.26, 0.16], [0.46, 0.66, 0.46], MAT.STEM, 0.0, 0.38, 0.38, 0.14);

      const M = facingMatrix(T.tx, T.ty - 0.9, T.ph * 0.5);
      // 6 overlapping cupped iridescent tulip petals (2 whorls of 3)
      for (let pi = 0; pi < 6; pi++) {
        const inner = pi >= 3;
        const az = (TAU * (pi % 3)) / 3 + (inner ? Math.PI / 3 : 0) + T.ph * 0.12;
        const pScale = T.s * (inner ? 0.94 : 1.0);
        for (let iu = 0; iu <= uSteps; iu++) {
          const u = iu / uSteps;
          // Iconic tulip goblet curve: swells wide at mid, gently kisses inward at rim
          const rad = pScale * (0.06 + (inner ? 0.34 : 0.42) * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.78));
          const h = pScale * (u * 0.92 - 0.08 * u * u * u);
          const span = (inner ? 0.68 : 0.76) * Math.sin(Math.PI * (0.14 + 0.80 * u));
          for (let iv = 0; iv <= vSteps; iv++) {
            const v = (iv / vSteps) * 2 - 1;
            const ang = az + v * span * 0.52;
            const vein = Math.exp(-Math.pow(Math.sin(Math.PI * v * 2.5) / 0.28, 2));
            const rr = rad * (1 + 0.04 * (1 - v * v));
            const lx = rr * Math.cos(ang);
            const ly = rr * Math.sin(ang);
            const lz = h + 0.03 * pScale * Math.sin(v * 5 + T.ph) * u * u;
            const wp = matVec(M, lx, ly, lz);
            const wn = matVec(M, Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, 0.38 - 0.25 * u);
            const opalIdx = (u * 2.6 + (pi + ti * 0.7) * 0.62 + v * 0.28 + 10) % opal.length;
            const i0 = Math.floor(opalIdx);
            const i1 = (i0 + 1) % opal.length;
            let cc = mix3(opal[i0], opal[i1], opalIdx - i0);
            const edge = Math.max(smoothstep(0.80, 1.0, u), smoothstep(0.76, 1.0, Math.abs(v)));
            cc = mix3(cc, [0.98, 0.95, 1.0], edge * 0.62 + vein * 0.14);
            C.push(T.cx + wp[0], T.cy + 0.42 * T.s + wp[1], T.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.42 + edge * 0.58, 0.24 + edge * 0.46, 0.44 + u * 0.34);
          }
        }
      }
      // Subtle warm golden center glow inside tulip cup
      C.push(T.cx, T.cy + 0.08 * T.s, T.cz, 0, -1, 0.3, 1.0, 0.84, 0.46, MAT.SPARK, 0.85, 0.80, 0.62);
    }

    // Sleek upright tulip leaves
    const leaves = [
      [[-0.08, 0.94, 0.08], [-0.92, -0.02, 0.22], [-1.36, -0.92, 0.10], 0.28],
      [[0.10, 0.94, 0.06], [0.96, 0.04, 0.20], [1.42, -0.84, 0.08], 0.28],
      [[-0.14, 0.90, -0.10], [-1.06, 0.16, -0.18], [-1.52, -0.34, -0.26], 0.26],
      [[0.14, 0.90, -0.10], [1.08, 0.18, -0.16], [1.56, -0.28, -0.24], 0.26],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const L = leaves[i];
      addLeafBlade(C, L[0], L[1], L[2], L[3], isMobile ? 10 : 12, isMobile ? 3 : 4, [0.08, 0.24, 0.20], [0.34, 0.72, 0.62], 0.48, 0.22 + i * 0.05);
    }

    // Frosted opal paper cone & pearl ribbon bow seated cleanly around tulip stems
    addWrapCone(C, knot[1], -0.34, 1.66, 0.24, 1.44, -0.16, 9, [0.34, 0.28, 0.44], [0.92, 0.86, 1.0], 0.20, isMobile ? 42 : 62, isMobile ? 16 : 22, 3104);
    addSatinBow(C, [knot[0], knot[1], 0.22], 0.90, [0.56, 0.48, 0.68], [0.94, 0.74, 0.88], [1.0, 0.94, 0.98], 0.28);

    const sparkles = [];
    for (let i = 0; i < (isMobile ? 24 : 36); i++) {
      const a = rng() * TAU;
      const rad = 0.55 + rng() * 1.4;
      sparkles.push({
        x: Math.cos(a) * rad,
        y: -1.75 + rng() * 3.0,
        z: Math.sin(a) * rad * 0.78,
        size: 0.72 + rng() * 1.15,
        phase: rng() * TAU,
        speed: 1.7 + rng() * 2.3,
      });
    }
    return { cloud: applyBouquetPose(C.finalize(), knot[1], 0.02, -0.02), sparkles, scentCount: isMobile ? 28 : 48 };
  }

  function buildPresetGeometry(presetId, isMobile) {
    if (presetId === "lavender") return buildLavenderBouquet(isMobile);
    if (presetId === "lily") return buildLilyBouquet(isMobile);
    if (presetId === "tulip") return buildTulipBouquet(isMobile);
    return buildRoseBouquet(isMobile);
  }

  function createScentParticles(count, seed) {
    const rng = mulberry32(seed);
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        x: (rng() - 0.5) * 2.5,
        y: -1.9 + rng() * 3.5,
        z: (rng() - 0.5) * 1.8,
        speed: 0.14 + rng() * 0.24,
        phase: rng() * TAU,
        sway: 0.10 + rng() * 0.16,
      });
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // Engine Instance Factory
  // -------------------------------------------------------------------------
  function create(canvas, options) {
    const opts = options || {};
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d", { alpha: false }) : null;
    let presetId = mapFlowerToAsciiPreset(opts.presetId || opts.flowerId || "rose");
    let preset = getPreset(presetId);
    let personal = {
      recipient: (opts.recipient || "").trim(),
      sender: (opts.sender || "").trim(),
      message: (opts.message || "").trim(),
    };
    let tokens = buildSemanticTokens(preset, personal);

    let width = Math.max(1, opts.width || 900);
    let height = Math.max(1, opts.height || 640);
    let dpr = 1;
    let isMobile = width < 768;

    let geo = buildPresetGeometry(presetId, isMobile);
    let scent = createScentParticles(geo.scentCount, 901 + presetId.length * 17);

    // Camera state
    let autoOrbit = opts.autoOrbit !== undefined ? Boolean(opts.autoOrbit) : true;
    let autoYaw = 0;
    let userYaw = Number.isFinite(opts.yaw) ? opts.yaw : 0;
    let pitch = Number.isFinite(opts.pitch) ? clamp(opts.pitch, -0.95, 0.95) : 0.12;
    let zoom = Number.isFinite(opts.zoom) ? clamp(opts.zoom, 0.62, 1.85) : 1.0;
    let velYaw = 0;
    let velPitch = 0;

    // Animation state
    let simTime = 0;
    let running = false;
    let rafId = null;
    let lastMs = 0;
    let fpsSmooth = 60;
    let lastCharsLit = 0;
    let destroyed = false;

    // Reusable rotation matrix & z-buffer storage
    const rotM = new Float32Array(9);
    let bufCols = 0, bufRows = 0;
    let zBuf = new Float32Array(0);
    let rBuf = new Float32Array(0);
    let gBuf = new Float32Array(0);
    let bBuf = new Float32Array(0);
    let glBuf = new Float32Array(0);
    let mBuf = new Uint8Array(0);

    // Offscreen neon bloom canvases (browser only)
    const canOffscreen = typeof document !== "undefined" && typeof document.createElement === "function";
    const bloomA = canOffscreen ? document.createElement("canvas") : null;
    const bloomACtx = bloomA ? bloomA.getContext("2d") : null;
    const bloomB = canOffscreen ? document.createElement("canvas") : null;
    const bloomBCtx = bloomB ? bloomB.getContext("2d") : null;

    function ensureBuffers(cols, rows) {
      if (cols === bufCols && rows === bufRows) return;
      bufCols = cols;
      bufRows = rows;
      const n = cols * rows;
      zBuf = new Float32Array(n);
      rBuf = new Float32Array(n);
      gBuf = new Float32Array(n);
      bBuf = new Float32Array(n);
      glBuf = new Float32Array(n);
      mBuf = new Uint8Array(n);
    }

    function syncSize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const cssW = Math.max(1, Math.round((rect && rect.width) || (typeof window !== "undefined" ? window.innerWidth : width)));
      const cssH = Math.max(1, Math.round((rect && rect.height) || (typeof window !== "undefined" ? window.innerHeight : height)));
      const rawDpr = (typeof window !== "undefined" && window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const mob = cssW < 768;
      dpr = Math.min(rawDpr, mob ? 1.85 : MAX_DPR);
      const nextMobile = mob;
      if (nextMobile !== isMobile) {
        isMobile = nextMobile;
        geo = buildPresetGeometry(presetId, isMobile);
        scent = createScentParticles(geo.scentCount, 901 + presetId.length * 17);
      }
      width = cssW;
      height = cssH;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }

    let resizeObserver = null;
    function onWindowResize() {
      syncSize();
    }
    if (typeof window !== "undefined" && canvas) {
      syncSize();
      window.addEventListener("resize", onWindowResize, { passive: true });
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => syncSize());
        try { resizeObserver.observe(canvas); } catch (_) {}
      }
    }

    function pickChar(matId, col, row) {
      const stream = tokens[matId];
      if (!stream || stream.length === 0) return " ";
      const idx = (col + row * 5) % stream.length;
      return stream[idx];
    }

    function renderFrame(targetCtx, w, h, frameOpts) {
      if (!targetCtx || w <= 0 || h <= 0) return 0;
      const fo = frameOpts || {};
      const t = fo.time !== undefined ? fo.time : simTime;
      const localDpr = fo.dpr !== undefined ? fo.dpr : 1;
      const mob = fo.isMobile !== undefined ? fo.isMobile : w < 768;

      // Adaptive semantic ASCII grid cell pitch
      const fontSize = fo.fontSize || (mob ? 8.5 : clamp(Math.min(w, h) / 76, 8.2, 11.2));
      const cellW = Math.max(5.5, fontSize * 0.62);
      const cellH = Math.max(7.2, fontSize * 0.94);
      const cols = Math.max(24, Math.floor(w / cellW));
      const rows = Math.max(24, Math.floor(h / cellH));
      ensureBuffers(cols, rows);
      zBuf.fill(-1e9);
      rBuf.fill(0);
      gBuf.fill(0);
      bBuf.fill(0);
      glBuf.fill(0);
      mBuf.fill(0);

      // Clear & draw radial midnight obsidian backdrop
      targetCtx.save();
      if (localDpr !== 1 && targetCtx.setTransform) {
        targetCtx.setTransform(localDpr, 0, 0, localDpr, 0, 0);
      }
      targetCtx.globalCompositeOperation = "source-over";
      targetCtx.fillStyle = preset.bgOuter;
      targetCtx.fillRect(0, 0, w, h);
      if (targetCtx.createRadialGradient) {
        const breath = 0.92 + 0.08 * Math.sin(t * 1.4);
        const bgGrad = targetCtx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, Math.max(w, h) * 0.62 * breath);
        bgGrad.addColorStop(0, preset.bgInner);
        bgGrad.addColorStop(0.55, "rgba(10, 4, 12, 0.55)");
        bgGrad.addColorStop(1, preset.bgOuter);
        targetCtx.fillStyle = bgGrad;
        targetCtx.fillRect(0, 0, w, h);
      }

      // Compute camera projection & intro bloom timeline
      const yaw = (fo.yaw !== undefined ? fo.yaw : (autoYaw + userYaw));
      const pit = fo.pitch !== undefined ? fo.pitch : pitch;
      const roll = Math.sin(t * 1.05) * 0.036 * smoothstep(0.9, 2.8, t);
      buildRotMatrix(pit, yaw, roll, rotM);

      const camDist = 6.2 / clamp(fo.zoom !== undefined ? fo.zoom : zoom, 0.58, 1.9);
      const fitScale = Math.min(w / 5.4, h / 6.2);
      const fov = fitScale * (camDist * 0.86);
      const cx = w * 0.5;
      const cy = fo.cy !== undefined ? fo.cy : (mob ? h * 0.43 : h * 0.47);

      const stemGrow = smoothstep(0.0, 1.4, t);
      const wrapGrow = smoothstep(0.6, 2.2, t);
      const bloomGrow = smoothstep(1.2, 3.6, t);
      const sparkAwake = smoothstep(2.0, 4.0, t);
      const breathGlow = 0.94 + 0.12 * Math.sin(t * 1.85);

      const L = norm3(preset.light[0], preset.light[1], preset.light[2]);
      const cloud = geo.cloud;
      const pts = cloud.pts, nrm = cloud.nrm, col = cloud.col, mat = cloud.mat, rimA = cloud.rim, glA = cloud.glow, phA = cloud.phase;
      const m0 = rotM[0], m1 = rotM[1], m2 = rotM[2];
      const m3 = rotM[3], m4 = rotM[4], m5 = rotM[5];
      const m6 = rotM[6], m7 = rotM[7], m8 = rotM[8];

      // Subtle sap light wave traveling upward through stems & petals
      const sapWaveY = 1.9 - ((t * 0.85) % 4.0);

      for (let i = 0; i < cloud.count; i++) {
        const mt = mat[i];
        const ph = phA[i];
        // Intro reveal gate
        let gate = 1;
        if (mt === MAT.STEM || mt === MAT.LEAF) gate = stemGrow;
        else if (mt === MAT.PAPER || mt === MAT.RIBBON) gate = wrapGrow;
        else if (mt === MAT.PETAL) gate = bloomGrow;
        else if (mt === MAT.SPARK || mt === MAT.SCENT) gate = sparkAwake;
        if (gate <= 0.01 || ph > gate * 1.15) continue;

        const i3 = i * 3;
        let x = pts[i3], y = pts[i3 + 1], z = pts[i3 + 2];
        if (mt === MAT.PETAL && bloomGrow < 1) {
          const open = 0.35 + 0.65 * bloomGrow;
          x *= open;
          z *= open;
        }
        // Subtle living wind sway on upper flowers
        const swayW = clamp((1.0 - y) * 0.38, 0, 1);
        x += Math.sin(t * 1.35 + y * 0.9) * 0.055 * swayW;

        const rx = x * m0 + y * m3 + z * m6;
        const ry = x * m1 + y * m4 + z * m7;
        const rz = x * m2 + y * m5 + z * m8;
        const denom = camDist + rz;
        if (denom <= 0.45) continue;

        const sc = fov / denom;
        const sx = cx + rx * sc;
        const sy = cy + ry * sc;
        const ci = Math.floor(sx / cellW);
        const ri = Math.floor(sy / cellH);
        if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) continue;

        const idx = ri * cols + ci;
        const depth = -rz;
        if (depth <= zBuf[idx]) continue;

        // Rotate normal & evaluate key + wrap diffuse + Fresnel rim + sap pulse
        const nx0 = nrm[i3], ny0 = nrm[i3 + 1], nz0 = nrm[i3 + 2];
        const nx = nx0 * m0 + ny0 * m3 + nz0 * m6;
        const ny = nx0 * m1 + ny0 * m4 + nz0 * m7;
        const nz = nx0 * m2 + ny0 * m5 + nz0 * m8;

        const ndl = nx * L[0] + ny * L[1] + nz * L[2];
        const wrapDiff = clamp((ndl + 0.35) / 1.35, 0, 1);
        const fresnel = Math.pow(1 - Math.abs(nz), 2.1);
        const rim = rimA[i] * fresnel;
        const sap = Math.exp(-Math.pow((y - sapWaveY) / 0.42, 2)) * (mt === MAT.STEM ? 0.55 : mt === MAT.PETAL ? 0.24 : 0.08);
        const shade = (0.34 + 0.78 * wrapDiff + 0.58 * rim + sap) * breathGlow;

        let rr = col[i3] * shade + rim * preset.bloomTint[0] * 0.28 + sap * preset.bloomTint[0] * 0.24;
        let gg = col[i3 + 1] * shade + rim * preset.bloomTint[1] * 0.28 + sap * preset.bloomTint[1] * 0.24;
        let bb = col[i3 + 2] * shade + rim * preset.bloomTint[2] * 0.28 + sap * preset.bloomTint[2] * 0.24;

        rr = exposeChannel(rr * 1.16);
        gg = exposeChannel(gg * 1.16);
        bb = exposeChannel(bb * 1.16);

        zBuf[idx] = depth;
        rBuf[idx] = rr;
        gBuf[idx] = gg;
        bBuf[idx] = bb;
        glBuf[idx] = (glA[i] + rim * 0.65 + sap * 0.55) * breathGlow;
        mBuf[idx] = mt;
      }

      // Draw animated sparkles & rising scent particles into foreground buffer too
      const spk = geo.sparkles;
      for (let i = 0; i < spk.length; i++) {
        if (sparkAwake <= 0.02) break;
        const s = spk[i];
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 3.0) * sparkAwake;
        if (pulse < 0.14) continue;
        const rx = s.x * m0 + s.y * m3 + s.z * m6;
        const ry = s.x * m1 + s.y * m4 + s.z * m7;
        const rz = s.x * m2 + s.y * m5 + s.z * m8;
        const denom = camDist + rz;
        if (denom <= 0.5) continue;
        const sc = fov / denom;
        const ci = Math.floor((cx + rx * sc) / cellW);
        const ri = Math.floor((cy + ry * sc) / cellH);
        if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) continue;
        const idx = ri * cols + ci;
        if (-rz >= zBuf[idx] - 0.6) {
          zBuf[idx] = -rz;
          rBuf[idx] = (preset.sparkColor[0] / 255) * (0.65 + 0.55 * pulse);
          gBuf[idx] = (preset.sparkColor[1] / 255) * (0.65 + 0.55 * pulse);
          bBuf[idx] = (preset.sparkColor[2] / 255) * (0.65 + 0.55 * pulse);
          glBuf[idx] = 0.72 + 0.55 * pulse;
          mBuf[idx] = MAT.SPARK;
        }
      }

      for (let i = 0; i < scent.length; i++) {
        if (sparkAwake <= 0.05) break;
        const p = scent[i];
        const syWorld = ((p.y - t * p.speed + 2.2) % 3.8 + 3.8) % 3.8 - 2.0;
        const sxWorld = p.x + Math.sin(t * 0.9 + p.phase) * p.sway;
        const alpha = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.0 + p.phase))) * sparkAwake;
        const rx = sxWorld * m0 + syWorld * m3 + p.z * m6;
        const ry = sxWorld * m1 + syWorld * m4 + p.z * m7;
        const rz = sxWorld * m2 + syWorld * m5 + p.z * m8;
        const denom = camDist + rz;
        if (denom <= 0.5) continue;
        const sc = fov / denom;
        const ci = Math.floor((cx + rx * sc) / cellW);
        const ri = Math.floor((cy + ry * sc) / cellH);
        if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) continue;
        const idx = ri * cols + ci;
        if (mBuf[idx] === MAT.NONE) {
          zBuf[idx] = -rz;
          rBuf[idx] = (preset.scentColor[0] / 255) * alpha * 0.85;
          gBuf[idx] = (preset.scentColor[1] / 255) * alpha * 0.85;
          bBuf[idx] = (preset.scentColor[2] / 255) * alpha * 0.85;
          glBuf[idx] = alpha * 0.58;
          mBuf[idx] = MAT.SCENT;
        }
      }

      // -------------------------------------------------------------------
      // Multi-Pass Neon Bloom (offscreen downscale + blur + additive blend)
      // -------------------------------------------------------------------
      const drawBloomPass = (off, offCtx, scaleDiv, blurPx, alpha) => {
        if (!off || !offCtx) return;
        const bw = Math.max(24, Math.floor(w / scaleDiv));
        const bh = Math.max(24, Math.floor(h / scaleDiv));
        if (off.width !== bw || off.height !== bh) {
          off.width = bw;
          off.height = bh;
        }
        offCtx.clearRect(0, 0, bw, bh);
        const sxRatio = bw / w;
        const syRatio = bh / h;
        const rDot = Math.max(1.2, (cellW * sxRatio) * 1.15);
        for (let ri = 0; ri < rows; ri++) {
          const base = ri * cols;
          const py = (ri + 0.5) * cellH * syRatio;
          for (let ci = 0; ci < cols; ci++) {
            const idx = base + ci;
            const mt = mBuf[idx];
            if (mt === MAT.NONE) continue;
            const gl = glBuf[idx];
            if (gl < 0.24) continue;
            const rr = Math.min(255, Math.round(rBuf[idx] * 255));
            const gg = Math.min(255, Math.round(gBuf[idx] * 255));
            const bb = Math.min(255, Math.round(bBuf[idx] * 255));
            offCtx.fillStyle = `rgba(${rr},${gg},${bb},${clamp(gl * 0.72, 0.08, 0.92).toFixed(2)})`;
            const px = (ci + 0.5) * cellW * sxRatio;
            offCtx.fillRect(px - rDot * 0.5, py - rDot * 0.5, rDot, rDot);
          }
        }
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = alpha;
        targetCtx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in targetCtx) targetCtx.imageSmoothingQuality = "high";
        if ("filter" in targetCtx) {
          try { targetCtx.filter = `blur(${blurPx}px)`; } catch (_) {}
        }
        targetCtx.drawImage(off, 0, 0, w, h);
        targetCtx.restore();
      };

      if (canOffscreen) {
        drawBloomPass(bloomA, bloomACtx, 3.0, mob ? 5 : 7, 0.62);
        drawBloomPass(bloomB, bloomBCtx, 6.0, mob ? 10 : 15, 0.44);
      }

      // -------------------------------------------------------------------
      // Foreground Sharp Semantic ASCII Pass (razor-sharp glyphs over glow)
      // -------------------------------------------------------------------
      const fontSpec = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", Consolas, "Courier New", monospace`;
      targetCtx.font = fontSpec;
      targetCtx.textBaseline = "middle";
      targetCtx.textAlign = "center";
      targetCtx.globalCompositeOperation = "source-over";
      if ("filter" in targetCtx) {
        try { targetCtx.filter = "none"; } catch (_) {}
      }

      let lit = 0;
      const recordedSamples = fo.collectSamples ? [] : null;
      for (let ri = 0; ri < rows; ri++) {
        const base = ri * cols;
        const py = (ri + 0.5) * cellH;
        for (let ci = 0; ci < cols; ci++) {
          const idx = base + ci;
          const mt = mBuf[idx];
          if (mt === MAT.NONE) continue;
          const rr = Math.min(255, Math.round(rBuf[idx] * 255));
          const gg = Math.min(255, Math.round(gBuf[idx] * 255));
          const bb = Math.min(255, Math.round(bBuf[idx] * 255));
          if (rr + gg + bb < 22) continue;
          const ch = pickChar(mt, ci, ri);
          if (ch === " ") continue;
          targetCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
          targetCtx.fillText(ch, (ci + 0.5) * cellW, py);
          lit++;
          if (recordedSamples && recordedSamples.length < 4000) recordedSamples.push(ch);
        }
      }

      // Crisp 4-point neon star glints floating around bouquet
      if (sparkAwake > 0.12) {
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        const spkStr = `rgb(${preset.sparkColor[0]},${preset.sparkColor[1]},${preset.sparkColor[2]})`;
        for (let i = 0; i < spk.length; i++) {
          const s = spk[i];
          const p = Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 3.6) * sparkAwake;
          if (p < 0.30) continue;
          const rx = s.x * m0 + s.y * m3 + s.z * m6;
          const ry = s.x * m1 + s.y * m4 + s.z * m7;
          const rz = s.x * m2 + s.y * m5 + s.z * m8;
          const denom = camDist + rz;
          if (denom <= 0.6) continue;
          const sc = fov / denom;
          const px = cx + rx * sc;
          const py = cy + ry * sc;
          const arm = (5 + 8 * p) * s.size * (mob ? 0.75 : 1.0);
          targetCtx.globalAlpha = clamp(p * 0.78, 0, 0.85);
          targetCtx.strokeStyle = spkStr;
          targetCtx.lineWidth = 1.25;
          targetCtx.beginPath();
          targetCtx.moveTo(px - arm, py); targetCtx.lineTo(px + arm, py);
          targetCtx.moveTo(px, py - arm); targetCtx.lineTo(px, py + arm);
          targetCtx.stroke();
        }
        targetCtx.restore();
      }

      if (fo.overlayCard) {
        drawExportCardOverlay(targetCtx, w, h, fo.overlayCard);
      }

      targetCtx.restore();
      lastCharsLit = lit;
      if (recordedSamples) fo.collectSamples.push(...recordedSamples);
      return lit;
    }

    function drawExportCardOverlay(g, w, h, card) {
      const rec = sanitizePersonalToken(card.recipient, 44);
      const snd = sanitizePersonalToken(card.sender, 36);
      const msg = (card.message || "").trim().slice(0, 200);
      const isTall = h > w;
      const pad = Math.round(w * 0.06);

      // Editorial top watermark
      g.save();
      g.textAlign = "center";
      g.fillStyle = "rgba(248, 236, 238, 0.86)";
      g.font = `italic 500 ${Math.round(w * (isTall ? 0.044 : 0.026))}px "Cormorant Garamond", Georgia, serif`;
      g.fillText("Florist Odyssia", w * 0.5, pad * 1.15);
      g.fillStyle = preset.accentHex;
      g.globalAlpha = 0.85;
      g.font = `500 ${Math.round(w * (isTall ? 0.017 : 0.010))}px "JetBrains Mono", Consolas, monospace`;
      g.fillText(`MAISON DE SANG · ${preset.name.toUpperCase()}`, w * 0.5, pad * 1.15 + Math.round(w * (isTall ? 0.032 : 0.018)));
      g.restore();

      if (!card.includeCard) return;

      const cardH = Math.round(h * (isTall ? 0.21 : 0.24));
      const cardY = h - cardH - Math.round(h * 0.045);
      const cardW = w - pad * 2;
      g.save();
      g.fillStyle = "rgba(14, 5, 10, 0.78)";
      g.strokeStyle = preset.accentHex;
      g.lineWidth = Math.max(1.5, w * 0.002);
      g.beginPath();
      const rr = Math.round(w * 0.028);
      if (g.roundRect) g.roundRect(pad, cardY, cardW, cardH, rr);
      else g.rect(pad, cardY, cardW, cardH);
      g.fill();
      g.globalAlpha = 0.45;
      g.stroke();
      g.globalAlpha = 1;

      g.textAlign = "center";
      const titleText = rec ? (/^(untuk|for)\b/i.test(rec) ? rec : `Untuk ${rec}`) : "Sebuah Buket Spesial";
      g.fillStyle = "#f8ecee";
      g.font = `600 ${Math.round(w * (isTall ? 0.048 : 0.028))}px "Cormorant Garamond", Georgia, serif`;
      g.fillText(titleText, w * 0.5, cardY + cardH * 0.28);

      if (snd) {
        g.fillStyle = preset.accentHex;
        g.font = `500 ${Math.round(w * (isTall ? 0.022 : 0.013))}px "Plus Jakarta Sans", sans-serif`;
        g.fillText(`Dari ${snd}`, w * 0.5, cardY + cardH * 0.44);
      }

      if (msg) {
        g.fillStyle = "rgba(232, 214, 218, 0.92)";
        const msgSize = Math.round(w * (isTall ? 0.024 : 0.014));
        g.font = `400 ${msgSize}px "Plus Jakarta Sans", sans-serif`;
        const maxLineW = cardW * 0.86;
        const words = msg.split(/\s+/);
        const lines = [];
        let cur = "";
        for (let i = 0; i < words.length; i++) {
          const test = cur ? `${cur} ${words[i]}` : words[i];
          if (g.measureText(test).width > maxLineW && cur) {
            lines.push(cur);
            cur = words[i];
            if (lines.length >= 3) break;
          } else {
            cur = test;
          }
        }
        if (cur && lines.length < 3) lines.push(cur);
        const startY = cardY + cardH * (snd ? 0.62 : 0.52);
        for (let i = 0; i < lines.length; i++) {
          g.fillText(lines[i], w * 0.5, startY + i * (msgSize * 1.42));
        }
      }

      g.fillStyle = "rgba(200, 178, 184, 0.72)";
      g.font = `400 ${Math.round(w * (isTall ? 0.017 : 0.010))}px "JetBrains Mono", Consolas, monospace`;
      g.fillText("floristodyssia.vercel.app", w * 0.5, cardY + cardH - Math.round(cardH * 0.10));
      g.restore();
    }

    function capturePhotoDataUrl(capOpts) {
      if (!canOffscreen) return "";
      const co = capOpts || {};
      const cw = co.width || 1080;
      const ch = co.height || 1920;
      const off = document.createElement("canvas");
      off.width = cw;
      off.height = ch;
      const og = off.getContext("2d", { alpha: false });
      renderFrame(og, cw, ch, {
        time: Math.max(simTime, 4.4),
        isMobile: false,
        fontSize: cw >= 1000 ? 11 : 9,
        cy: co.includeCard ? ch * 0.40 : ch * 0.48,
        overlayCard: co.includeWatermark === false && !co.includeCard ? null : {
          includeCard: co.includeCard !== false,
          recipient: co.recipient !== undefined ? co.recipient : personal.recipient,
          sender: co.sender !== undefined ? co.sender : personal.sender,
          message: co.message !== undefined ? co.message : personal.message,
        },
      });
      try { return off.toDataURL("image/png"); } catch (_) { return ""; }
    }

    function tick(now) {
      if (!running || destroyed) return;
      const rawDt = lastMs ? (now - lastMs) / 1000 : 1 / 60;
      lastMs = now;
      const dt = clamp(rawDt, 0, 0.05);
      if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;

      simTime += dt;
      if (autoOrbit) autoYaw += 0.34 * dt;
      if (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002) {
        userYaw += velYaw * dt;
        pitch = clamp(pitch + velPitch * dt, -0.95, 0.95);
        const damp = Math.exp(-5.0 * dt);
        velYaw *= damp;
        velPitch *= damp;
      }

      if (ctx) {
        renderFrame(ctx, width, height, { dpr, isMobile });
      }
      if (typeof opts.onFrame === "function") {
        opts.onFrame({ time: simTime, fps: fpsSmooth, charsLit: lastCharsLit });
      }
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(tick);
      }
    }

    function start() {
      if (running || destroyed) return;
      running = true;
      lastMs = typeof performance !== "undefined" ? performance.now() : 0;
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(tick);
      }
    }

    function stop() {
      running = false;
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
    }

    function destroy() {
      destroyed = true;
      stop();
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("resize", onWindowResize);
      }
      if (resizeObserver) {
        try { resizeObserver.disconnect(); } catch (_) {}
        resizeObserver = null;
      }
      if (bloomA) { bloomA.width = 0; bloomA.height = 0; }
      if (bloomB) { bloomB.width = 0; bloomB.height = 0; }
    }

    function setPreset(nextId) {
      const resolved = mapFlowerToAsciiPreset(nextId);
      if (resolved === presetId && geo) return preset;
      presetId = resolved;
      preset = getPreset(presetId);
      tokens = buildSemanticTokens(preset, personal);
      geo = buildPresetGeometry(presetId, isMobile);
      scent = createScentParticles(geo.scentCount, 901 + presetId.length * 17);
      return preset;
    }

    function setPersonalText(nextPersonal) {
      const np = nextPersonal || {};
      personal = {
        recipient: (np.recipient !== undefined ? np.recipient : personal.recipient).trim(),
        sender: (np.sender !== undefined ? np.sender : personal.sender).trim(),
        message: (np.message !== undefined ? np.message : personal.message).trim(),
      };
      tokens = buildSemanticTokens(preset, personal);
    }

    function setCamera(cam) {
      if (!cam) return;
      if (Number.isFinite(cam.yaw)) userYaw = cam.yaw;
      if (Number.isFinite(cam.pitch)) pitch = clamp(cam.pitch, -0.95, 0.95);
      if (Number.isFinite(cam.zoom)) zoom = clamp(cam.zoom, 0.62, 1.85);
    }

    function nudgeCamera(dYaw, dPitch, vx, vy) {
      userYaw += dYaw;
      pitch = clamp(pitch + dPitch, -0.95, 0.95);
      if (Number.isFinite(vx)) velYaw = clamp(vx, -5.0, 5.0);
      if (Number.isFinite(vy)) velPitch = clamp(vy, -3.0, 3.0);
    }

    function zoomBy(delta) {
      zoom = clamp(zoom + delta, 0.62, 1.85);
      return zoom;
    }

    function resetCamera() {
      autoYaw = 0;
      userYaw = 0;
      pitch = 0.12;
      zoom = 1.0;
      velYaw = 0;
      velPitch = 0;
    }

    function setAutoOrbit(enabled) {
      autoOrbit = Boolean(enabled);
    }

    function replayIntro() {
      simTime = 0;
    }

    function getStats() {
      return {
        presetId,
        preset,
        charsLit: lastCharsLit,
        fps: Math.round(fpsSmooth),
        bloomPct: Math.round(smoothstep(1.2, 3.6, simTime) * 100),
        pointCount: geo.cloud.count,
        isRunning: running,
        isDestroyed: destroyed,
      };
    }

    return {
      start,
      stop,
      destroy,
      setPreset,
      setPersonalText,
      setCamera,
      nudgeCamera,
      zoomBy,
      resetCamera,
      setAutoOrbit,
      replayIntro,
      renderFrame,
      capturePhotoDataUrl,
      getStats,
      getTokenStreams: () => ({ ...tokens }),
    };
  }

  return {
    MAT,
    GOLDEN_ANGLE,
    PRESETS,
    getPreset,
    mapFlowerToAsciiPreset,
    create,
  };
});
