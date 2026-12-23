/**
 * Florist Odyssia — Micro-ASCII High-Density 3D Semantic Bouquet Engine
 * Ported mathematically from ALL 14 reference Python assets in aset/:
 *  1. starlit_roses.py       -> rose         (7 layered roses + 4 buds, pleated wrap, bow, comets)
 *  2. lavender_bouquet (1).py-> lavender     (44-58 golden-angle spikes, cellophane cone, tag)
 *  3. sunflower_bouquet.py   -> sunflower    (9 sunflowers, Fibonacci disc, newsprint wrap)
 *  4. butterfly_blossoms.py  -> butterfly    (15-bloom dome, organza bow, flapping ASCII butterflies)
 *  5. luminous_peonies.py +
 *     peony_bouquet.py       -> peony        (7 multi-layer silk peonies, light threads, blush wrap)
 *  6. lily_of_the_valley.py  -> lily         (10 racemes, 28-36 6-lobe glowing bell lanterns)
 *  7. opal_tulips.py +
 *     tulip_bouquet.py       -> tulip        (9 cupped 6-petal iridescent opal tulips)
 *  8. daisy_bouquet.py       -> daisy        (12 sunlit daisies, amber Fibonacci disc, satin bow)
 *  9. moonlit_sakura.py      -> sakura       (11 notched 5-petal sakura blossoms, moonlight petals)
 * 10. kokina_bouquet.py      -> kokina       (12 crimson berry clusters, ruscus leaves, winter wrap)
 * 11. glowing_lilies.py      -> glowing_lily (7 wide recurved luminous lilies, ruby-gold anthers)
 * 12. ribbon_heart.py        -> ribbon_heart (glowing 3D silk ribbon heart framing 7 crimson roses)
 *
 * Micro-ASCII High-Density grid:
 *   Desktop: cellW = 4.5, cellH = 6.0  (font 6.6px bold monospace)
 *   Mobile : cellW = 5.0, cellH = 6.5  (font 7.0px bold monospace)
 * Full devicePixelRatio · Multi-pass additive bloom (6px & 14px) · Zero dependencies.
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
  const MAX_DPR_DESKTOP = 2.5;
  const MAX_DPR_MOBILE = 2.0;

  const GRID_DESKTOP = { cellW: 5.0, cellH: 7.0, fontSize: 6.6 };
  const GRID_MOBILE = { cellW: 5.5, cellH: 7.5, fontSize: 7.0 };

  const MAT = {
    NONE: 0,
    PETAL: 1,
    STEM: 2,
    LEAF: 3,
    PAPER: 4,
    RIBBON: 5,
    SPARK: 6,
    SCENT: 7,
    DISC: 8,
    WING: 9,
  };

  // 12 complete presets covering all 14 Python reference files in aset/
  const PRESETS = [
    {
      id: "rose",
      name: "Starlit Roses",
      shortName: "Rose",
      emoji: "🌹",
      subtitle: "Starlit Crimson & Pink Roses",
      petalWord: "rosepetalbloomstarlight",
      paperWord: "paper[]wrap=paper[]",
      ribbonWord: "ribbonsatinbow{}",
      leafWord: "leaf;~;grow{}",
      wrapStyle: "pleated",
      wrapColors: [[0.44, 0.22, 0.30], [0.96, 0.78, 0.76]],
      ribbonColors: [[0.44, 0.16, 0.20], [0.92, 0.56, 0.52], [1.0, 0.88, 0.76]],
      accentHex: "#ff5c8a",
      accentSoft: "rgba(255, 92, 138, 0.24)",
      bloomTint: [1.0, 0.64, 0.56],
      auraColor: [255, 92, 128],
      bgInner: "#1e0710",
      bgOuter: "#050205",
      light: [-0.50, -0.70, 0.52],
      sparkColor: [255, 236, 206],
      scentColor: [255, 178, 186],
      fx: { comets: true, petals: true, petalCol: [244, 128, 146] },
    },
    {
      id: "lavender",
      name: "Glowing Lavender",
      shortName: "Lavender",
      emoji: "💜",
      subtitle: "Glowing Violet & Indigo Lavender",
      petalWord: "lavender",
      paperWord: "cellophane",
      ribbonWord: "bloomwithgrace",
      leafWord: "stem()~;grow{}",
      wrapStyle: "cellophane",
      wrapColors: [[0.36, 0.36, 0.86], [0.90, 0.90, 1.0]],
      ribbonColors: [[0.38, 0.38, 0.86], [0.60, 0.62, 1.0], [0.88, 0.90, 1.0]],
      accentHex: "#b388ff",
      accentSoft: "rgba(179, 136, 255, 0.24)",
      bloomTint: [0.80, 0.66, 1.0],
      auraColor: [148, 108, 255],
      bgInner: "#120926",
      bgOuter: "#040208",
      light: [-0.42, -0.66, 0.62],
      sparkColor: [240, 232, 255],
      scentColor: [204, 172, 255],
      fx: { scent: true, stars: true },
    },
    {
      id: "sunflower",
      name: "Golden Sunflower",
      shortName: "Sunflower",
      emoji: "🌻",
      subtitle: "Sunlit Fibonacci Sunflowers & Newsprint",
      petalWord: "sunflower",
      paperWord: "dailynewsmorningedition",
      ribbonWord: "twinebow{}wrap=",
      leafWord: "waxflowerleaf;",
      discWord: "fibonacci",
      wrapStyle: "newspaper",
      wrapColors: [[0.58, 0.50, 0.38], [0.94, 0.86, 0.72]],
      ribbonColors: [[0.56, 0.44, 0.28], [0.84, 0.74, 0.54], [0.96, 0.88, 0.72]],
      accentHex: "#ffbe2e",
      accentSoft: "rgba(255, 190, 46, 0.24)",
      bloomTint: [1.0, 0.82, 0.52],
      auraColor: [255, 180, 48],
      bgInner: "#1c1205",
      bgOuter: "#050301",
      light: [-0.72, -0.52, 0.46],
      sparkColor: [255, 238, 200],
      scentColor: [255, 196, 96],
      fx: { petals: true, petalCol: [255, 192, 34] },
    },
    {
      id: "butterfly",
      name: "Butterfly Blossoms",
      shortName: "Butterfly",
      emoji: "🦋",
      subtitle: "Peach Dome & Luminous ASCII Butterflies",
      petalWord: "blossom",
      paperWord: "organza",
      ribbonWord: "organzabow{}",
      leafWord: "stem()leaf;",
      wrapStyle: "cellophane",
      wrapColors: [[0.72, 0.58, 0.48], [0.98, 0.90, 0.82]],
      ribbonColors: [[0.70, 0.48, 0.32], [0.94, 0.74, 0.56], [1.0, 0.92, 0.84]],
      accentHex: "#ffba7c",
      accentSoft: "rgba(255, 186, 124, 0.24)",
      bloomTint: [1.0, 0.80, 0.56],
      auraColor: [255, 178, 108],
      bgInner: "#1a0f08",
      bgOuter: "#050302",
      light: [0.34, -0.66, 0.67],
      sparkColor: [255, 238, 210],
      scentColor: [255, 204, 126],
      fx: { butterflies: true, petals: true, petalCol: [255, 206, 168] },
    },
    {
      id: "peony",
      name: "Luminous Peonies",
      shortName: "Peony",
      emoji: "🌸",
      subtitle: "Silk Ruffled Peonies & Light Threads",
      petalWord: "peonylightsilk",
      paperWord: "paper[]blushwrap=",
      ribbonWord: "ribbonsatin",
      leafWord: "leaf;blossom",
      wrapStyle: "pleated",
      wrapColors: [[0.54, 0.24, 0.38], [1.0, 0.78, 0.86]],
      ribbonColors: [[0.58, 0.20, 0.38], [0.96, 0.54, 0.72], [1.0, 0.88, 0.94]],
      accentHex: "#ff7eb3",
      accentSoft: "rgba(255, 126, 179, 0.24)",
      bloomTint: [1.0, 0.64, 0.84],
      auraColor: [255, 108, 162],
      bgInner: "#1d0714",
      bgOuter: "#050205",
      light: [-0.42, -0.76, 0.50],
      sparkColor: [255, 238, 246],
      scentColor: [255, 174, 206],
      fx: { petals: true, petalCol: [255, 152, 188], comets: true },
    },
    {
      id: "lily",
      name: "Lily of the Valley",
      shortName: "Lily",
      emoji: "🔔",
      subtitle: "Luminous White & Gold Bell Lanterns",
      petalWord: "lilyofthevalleybell",
      paperWord: "lightfalls",
      ribbonWord: "satinribbon",
      leafWord: "leaf;grow{}",
      wrapStyle: "none",
      wrapColors: [[0.58, 0.52, 0.42], [0.96, 0.92, 0.82]],
      ribbonColors: [[0.58, 0.52, 0.42], [0.88, 0.82, 0.70], [1.0, 0.94, 0.82]],
      accentHex: "#ffd98a",
      accentSoft: "rgba(255, 217, 138, 0.22)",
      bloomTint: [1.0, 0.84, 0.58],
      auraColor: [255, 206, 112],
      bgInner: "#161108",
      bgOuter: "#040403",
      light: [-0.56, -0.70, 0.56],
      sparkColor: [255, 240, 206],
      scentColor: [255, 204, 108],
      fx: { scent: true, stars: true },
    },
    {
      id: "tulip",
      name: "Opal Tulips",
      shortName: "Tulip",
      emoji: "🌷",
      subtitle: "Iridescent Opal & Peach Tulips",
      petalWord: "opaltulippetalbloom",
      paperWord: "frostedwrap=opal",
      ribbonWord: "pearlribbon()",
      leafWord: "leaf;~;stem()",
      wrapStyle: "cellophane",
      wrapColors: [[0.42, 0.34, 0.58], [0.92, 0.86, 1.0]],
      ribbonColors: [[0.54, 0.44, 0.68], [0.94, 0.74, 0.88], [1.0, 0.94, 0.98]],
      accentHex: "#ff9ed2",
      accentSoft: "rgba(255, 158, 210, 0.24)",
      bloomTint: [0.94, 0.80, 1.0],
      auraColor: [188, 156, 255],
      bgInner: "#150a1c",
      bgOuter: "#040207",
      light: [-0.44, -0.64, 0.62],
      sparkColor: [248, 242, 255],
      scentColor: [164, 224, 240],
      fx: { stars: true, comets: true },
    },
    {
      id: "daisy",
      name: "Sunlit Daisy",
      shortName: "Daisy",
      emoji: "🌼",
      subtitle: "White Sunlit Daisies & Amber Discs",
      petalWord: "dayseyedaisybloom",
      paperWord: "paper[]linenwrap=",
      ribbonWord: "satinribbon",
      leafWord: "leaf;stem()",
      discWord: "sunlight",
      wrapStyle: "pleated",
      wrapColors: [[0.52, 0.44, 0.34], [0.94, 0.88, 0.78]],
      ribbonColors: [[0.62, 0.44, 0.28], [0.90, 0.68, 0.46], [1.0, 0.90, 0.74]],
      accentHex: "#ffe184",
      accentSoft: "rgba(255, 225, 132, 0.24)",
      bloomTint: [1.0, 0.84, 0.60],
      auraColor: [255, 214, 128],
      bgInner: "#15120a",
      bgOuter: "#040403",
      light: [0.04, -0.54, 0.84],
      sparkColor: [255, 242, 212],
      scentColor: [255, 212, 124],
      fx: { petals: true, petalCol: [252, 248, 236], stars: true },
    },
    {
      id: "sakura",
      name: "Moonlit Sakura",
      shortName: "Sakura",
      emoji: "🌺",
      subtitle: "Moonlit Cherry Blossoms & Falling Petals",
      petalWord: "sakurapetalbloompink",
      paperWord: "moonlightwrap=",
      ribbonWord: "ribbonbowtie",
      leafWord: "branchstemleaf;",
      wrapStyle: "pleated",
      wrapColors: [[0.46, 0.28, 0.36], [0.96, 0.82, 0.86]],
      ribbonColors: [[0.52, 0.24, 0.36], [0.92, 0.60, 0.68], [1.0, 0.90, 0.92]],
      accentHex: "#ff9bb5",
      accentSoft: "rgba(255, 155, 181, 0.24)",
      bloomTint: [1.0, 0.72, 0.68],
      auraColor: [255, 148, 178],
      bgInner: "#170b18",
      bgOuter: "#040308",
      light: [-0.46, -0.74, 0.49],
      sparkColor: [255, 236, 240],
      scentColor: [255, 194, 210],
      fx: { petals: true, petalCol: [255, 188, 204], stars: true },
    },
    {
      id: "kokina",
      name: "Winter Kokina",
      shortName: "Kokina",
      emoji: "🍒",
      subtitle: "Crimson Berry Clusters & Winter Frost",
      petalWord: "kokina",
      paperWord: "winterbouquet",
      ribbonWord: "happynewyear",
      leafWord: "ruscusleaf",
      wrapStyle: "winter",
      wrapColors: [[0.50, 0.46, 0.44], [0.96, 0.86, 0.74]],
      ribbonColors: [[0.48, 0.08, 0.14], [0.86, 0.18, 0.24], [1.0, 0.76, 0.68]],
      accentHex: "#ff4f5e",
      accentSoft: "rgba(255, 79, 94, 0.24)",
      bloomTint: [1.0, 0.68, 0.60],
      auraColor: [228, 72, 78],
      bgInner: "#180a0d",
      bgOuter: "#040306",
      light: [0.08, -0.62, 0.56],
      sparkColor: [232, 242, 255],
      scentColor: [255, 182, 92],
      fx: { snow: true, stars: true },
    },
    {
      id: "glowing_lily",
      name: "Glowing Lilies",
      shortName: "Glow Lily",
      emoji: "✨",
      subtitle: "Radiant Recurved Lilies & Ruby Anthers",
      petalWord: "glowinglilypetal",
      paperWord: "cellophanewrap=",
      ribbonWord: "ribbonsatin",
      leafWord: "leaf;grow{}",
      wrapStyle: "cellophane",
      wrapColors: [[0.44, 0.26, 0.52], [0.98, 0.82, 0.94]],
      ribbonColors: [[0.56, 0.22, 0.42], [0.94, 0.52, 0.72], [1.0, 0.88, 0.92]],
      accentHex: "#ff85c8",
      accentSoft: "rgba(255, 133, 200, 0.24)",
      bloomTint: [1.0, 0.72, 0.92],
      auraColor: [242, 118, 198],
      bgInner: "#19071a",
      bgOuter: "#050208",
      light: [-0.48, -0.62, 0.62],
      sparkColor: [255, 248, 255],
      scentColor: [255, 192, 224],
      fx: { comets: true, scent: true },
    },
    {
      id: "ribbon_heart",
      name: "Neon Ribbon Heart",
      shortName: "Heart",
      emoji: "💖",
      subtitle: "Glowing Silk Heart & Crimson Roses",
      petalWord: "love",
      paperWord: "light",
      ribbonWord: "love",
      leafWord: "lightstem()",
      wrapStyle: "none",
      wrapColors: [[0.52, 0.12, 0.34], [0.98, 0.52, 0.82]],
      ribbonColors: [[0.54, 0.10, 0.36], [0.96, 0.24, 0.58], [1.0, 0.80, 0.92]],
      accentHex: "#ff4db8",
      accentSoft: "rgba(255, 77, 184, 0.24)",
      bloomTint: [0.94, 0.50, 1.0],
      auraColor: [232, 48, 148],
      bgInner: "#1c0516",
      bgOuter: "#040106",
      light: [-0.36, -0.60, 0.70],
      sparkColor: [255, 228, 248],
      scentColor: [255, 128, 206],
      fx: { comets: true, petals: true, petalCol: [255, 92, 168] },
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
      peony_higanbana: "peony",
      velvet_rose: "rose",
      spider_lily: "rose",
      camellia: "peony",
      hibiscus: "peony",
      hibiscus_crimson: "peony",
      black_dahlia: "rose",
      royal_iris: "lavender",
      lavender_sprigs: "lavender",
      hydrangea: "lavender",
      babys_breath: "butterfly",
      blue_dandelion: "lavender",
      lily_of_the_valley: "lily",
      sacred_lotus: "peony",
      moonlight_orchid: "glowing_lily",
      calla_lily: "glowing_lily",
      stargazer_lily: "glowing_lily",
      midnight_tulip: "tulip",
      golden_sunflower: "sunflower",
      sakura: "sakura",
      butterfly_blossoms: "butterfly",
      daisy_bouquet: "daisy",
      kokina_bouquet: "kokina",
      ribbon_heart: "ribbon_heart",
    };
    return table[id] || "rose";
  }

  // -------------------------------------------------------------------------
  // Math & Deterministic RNG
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

  function facingMatrix(tx, ty, tz, spin) {
    const n = norm3(tx, ty, tz === undefined ? 1.0 : tz);
    let sx = Math.abs(n[1]) > 0.92 ? 0 : n[2];
    let sy = 0;
    let sz = Math.abs(n[1]) > 0.92 ? 1 : -n[0];
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx /= sl; sy /= sl; sz /= sl;
    const ux = n[1] * sz - n[2] * sy;
    const uy = n[2] * sx - n[0] * sz;
    const uz = n[0] * sy - n[1] * sx;
    const c = Math.cos(spin || 0), s = Math.sin(spin || 0);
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
    return v > 0.74 ? 1 - 0.26 * Math.exp(-(v - 0.74) / 0.26) : v;
  }

  function sanitizePersonalToken(raw, maxLen) {
    if (!raw || typeof raw !== "string") return "";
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
      [MAT.LEAF]: preset.leafWord + "leaf;~;grow{}",
      [MAT.PAPER]: preset.paperWord + "paper[]wrap=",
      [MAT.RIBBON]: preset.ribbonWord + "ribbon()bow{}",
      [MAT.SPARK]: "*+··*✦*+·",
      [MAT.SCENT]: "scent~·*scent~",
      [MAT.DISC]: preset.discWord || "fibonacci*o:",
      [MAT.WING]: "butterfly✦wing~",
    };
  }

  // -------------------------------------------------------------------------
  // Point Cloud Collector & Shared Bouquet Primitives
  // -------------------------------------------------------------------------
  function createCollector() {
    const pts = [], nrm = [], col = [], mat = [], rim = [], glow = [], phase = [], nook = [];
    return {
      push(x, y, z, nx, ny, nz, r, g, b, m, rm, gl, ph, nk) {
        const nl = Math.hypot(nx, ny, nz) || 1;
        pts.push(x, y, z);
        nrm.push(nx / nl, ny / nl, nz / nl);
        col.push(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1));
        mat.push(m);
        rim.push(rm);
        glow.push(gl);
        phase.push(ph);
        // Nook occlusion: darker at inner petal bases & wrap creases, bright on outer ridges
        nook.push(nk !== undefined ? clamp(nk, 0.18, 1.0) : (m === MAT.PETAL ? clamp(0.32 + rm * 0.68, 0.24, 1.0) : m === MAT.PAPER ? clamp(0.36 + rm * 0.64, 0.28, 1.0) : 0.85));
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
          nook: new Float32Array(nook),
        };
      },
    };
  }

  function applyBouquetPose(cloud, pivotY, tiltX, tiltZ) {
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    const pts = cloud.pts, nrm = cloud.nrm;
    for (let i = 0; i < cloud.count; i++) {
      const k = i * 3;
      const x = pts[k], y = pts[k + 1] - pivotY, z = pts[k + 2];
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      pts[k] = x1;
      pts[k + 1] = y1 * cx - z * sx + pivotY;
      pts[k + 2] = y1 * sx + z * cx;

      const nx = nrm[k], ny = nrm[k + 1], nz = nrm[k + 2];
      const nx1 = nx * cz - ny * sz;
      const ny1 = nx * sz + ny * cz;
      nrm[k] = nx1;
      nrm[k + 1] = ny1 * cx - nz * sx;
      nrm[k + 2] = ny1 * sx + nz * cx;
    }
    return cloud;
  }

  function addTube(C, p0, p1, p2, r0, r1, segs, rings, col0, col1, matId, pStart, pEnd, rimVal, glowVal) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = bezier3(p0, p1, p2, t);
      const pN = bezier3(p0, p1, p2, Math.min(1, t + 0.03));
      const tn = norm3(pN[0] - p[0], pN[1] - p[1], pN[2] - p[2]);
      const refX = Math.abs(tn[2]) > 0.85 ? 1 : 0;
      const refZ = Math.abs(tn[2]) > 0.85 ? 0 : 1;
      const s1 = norm3(tn[1] * refZ, tn[2] * refX - tn[0] * refZ, -tn[1] * refX);
      const s2 = norm3(tn[1] * s1[2] - tn[2] * s1[1], tn[2] * s1[0] - tn[0] * s1[2], tn[0] * s1[1] - tn[1] * s1[0]);
      const rad = lerp(r0, r1, t);
      const cc = mix3(col0, col1, t);
      const ph = lerp(pStart, pEnd, t);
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

  function addSerratedLeaf(C, p0, p1, p2, width, segs, across, cDark, cLight, rimVal, phBase) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = bezier3(p0, p1, p2, t);
      const pN = bezier3(p0, p1, p2, Math.min(1, t + 0.04));
      const tx = pN[0] - p[0], ty = pN[1] - p[1], tz = pN[2] - p[2];
      const side = norm3(-ty, tx, 0.14 * tz);
      const up = norm3(side[1] * tz - side[2] * ty, side[2] * tx - side[0] * tz, side[0] * ty - side[1] * tx);
      const teeth = 1 - 0.13 * ((t * 10) % 1) * smoothstep(0.08, 0.24, t);
      const halfW = width * Math.sin(Math.PI * Math.pow(t, 0.76)) * teeth;
      for (let j = 0; j <= across; j++) {
        const v = (j / across) * 2 - 1;
        const fold = Math.abs(v) * halfW * 0.26;
        const px = p[0] + side[0] * v * halfW + up[0] * fold;
        const py = p[1] + side[1] * v * halfW + up[1] * fold;
        const pz = p[2] + side[2] * v * halfW + up[2] * fold;
        const lit = clamp(0.16 + 0.56 * t + 0.24 * Math.abs(v), 0, 1);
        const cc = mix3(cDark, cLight, lit);
        const edge = smoothstep(0.76, 0.98, Math.abs(v));
        C.push(px, py, pz, up[0] + side[0] * v * 0.35, up[1] + side[1] * v * 0.35, up[2] + side[2] * v * 0.35, cc[0], cc[1], cc[2], MAT.LEAF, rimVal + edge * 0.52, 0.08 + edge * 0.16, phBase + t * 0.35);
      }
    }
  }

  function addPleatedWrapCone(C, style, knotY, topY, skirtY, rBase, rTop, rimPhase, creases, cDark, cEdge, glowBase, cols, rows, seed) {
    if (style === "none") return;
    const rng = mulberry32(seed);
    const cr = [];
    for (let k = 0; k < creases; k++) cr.push({ f: 5 + Math.floor(rng() * 8), s: (rng() - 0.5) * 2.6, o: rng(), a: 0.45 + rng() * 0.55 });
    const isNews = style === "newspaper";
    const isCello = style === "cellophane";
    const isWinter = style === "winter";

    for (let iy = 0; iy <= rows; iy++) {
      const u = lerp(-0.34, 1.0, iy / rows);
      const isSkirt = u < 0;
      const y = isSkirt ? lerp(knotY, skirtY, -u / 0.34) : lerp(knotY, topY, u);
      const baseR = isSkirt ? rBase * (1 + 2.35 * (-u / 0.34)) : lerp(rBase, rTop, Math.pow(u, 0.88));
      for (let ix = 0; ix < cols; ix++) {
        const ang = (TAU * ix) / cols;
        // Back-raised pleated collar concentric around (0, y, 0)
        const corners = 0.24 * Math.cos(ang * 5 + rimPhase) + 0.14 * Math.sin(ang * 3 - rimPhase);
        const backLift = Math.max(0, Math.sin(ang)) * 0.18;
        if (!isSkirt && u > 0.72 + backLift - 0.20 * (1 - corners)) continue;

        let fold = 0;
        for (let k = 0; k < cr.length; k++) {
          const tri = 1 - Math.abs(2 * (((cr[k].f * ang) / TAU + cr[k].s * u + cr[k].o) % 1 + 1) % 1 - 1);
          fold += cr[k].a * (tri - 0.5);
        }
        const pleat = Math.sin(ang * (isCello ? 12 : 11)) * 0.055 * Math.min(1, Math.abs(u) * 3.2);
        const rad = baseR * (1 + 0.08 * fold * Math.min(1, Math.abs(u) * 3.8) + pleat);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad * 0.90;
        const nx = Math.cos(ang) + fold * 0.30;
        const ny = isSkirt ? 0.34 : -0.22;
        const nz = Math.sin(ang) * 0.90;
        const creaseLit = smoothstep(0.45, 0.96, Math.abs(fold + pleat * 3));
        const rimTop = smoothstep(0.66, 0.96, Math.abs(u));
        let cc = mix3(cDark, cEdge, clamp(0.22 + creaseLit * 0.58 + rimTop * 0.42, 0, 1));
        let gl = glowBase + creaseLit * 0.16 + rimTop * 0.20;
        let rm = 0.38 + rimTop * 0.52;

        if (isNews) {
          // Newspaper column & ink line texture from sunflower_bouquet.py
          const colStripe = Math.sin(ang * 9.0) > 0.72 ? 0.62 : 1.0;
          const lineInk = Math.sin(u * 58.0) > 0.45 ? 0.76 : 1.0;
          const ink = colStripe * lineInk;
          cc = [cc[0] * ink, cc[1] * ink, cc[2] * ink];
          gl *= 0.85;
        } else if (isCello) {
          // Translucent glossy cellophane Fresnel highlight
          const spec = Math.pow(Math.abs(Math.cos(ang + 0.6)), 5);
          cc = mix3(cc, [0.95, 0.96, 1.0], spec * 0.58);
          gl += spec * 0.32;
          rm += spec * 0.42;
        } else if (isWinter && rimTop > 0.6) {
          cc = mix3(cc, [0.92, 0.96, 1.0], (rimTop - 0.6) * 1.4);
          gl += 0.22;
        }
        C.push(px, y, pz, nx, ny, nz, cc[0], cc[1], cc[2], MAT.PAPER, rm, gl, 0.20 + (isSkirt ? 0.10 : u * 0.24));
      }
    }
  }

  function addSatinBow(C, knotY, knotZ, scale, cDark, cBody, cHigh, glowBase) {
    // Tight waist wrap band around neck of cone
    for (const row of [-0.055, 0, 0.055]) {
      for (let i = 0; i < 32; i++) {
        const a = (TAU * i) / 32;
        const r = Math.max(0.24, knotZ * 0.98);
        const silk = 0.5 + 0.5 * Math.sin(a * 4 + row * 12);
        const cc = mix3(cBody, cHigh, silk * 0.7);
        C.push(Math.cos(a) * r, knotY + row, Math.sin(a) * r * 0.90, Math.cos(a), 0.1, Math.sin(a), cc[0], cc[1], cc[2], MAT.RIBBON, 0.60, glowBase + 0.14, 0.30);
      }
    }
    // 2 sculpted bow loops + 2 curved hanging tails
    for (const dir of [-1, 1]) {
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const a = t * TAU;
        const lx = dir * (0.28 + 0.42 * Math.sin(a * 0.5)) * (1 - Math.cos(a)) * 0.5 * scale;
        const ly = (-0.20 * Math.sin(a) + 0.14 * (1 - Math.cos(a))) * scale;
        const lz = 0.15 * Math.sin(a) * scale;
        const silk = 0.5 + 0.5 * Math.sin(t * TAU * 2);
        for (let j = 0; j < 4; j++) {
          const v = (j / 3) * 2 - 1;
          const cc = mix3(cDark, mix3(cBody, cHigh, silk), 0.28 + 0.72 * (1 - Math.abs(v) * 0.45));
          C.push(lx, knotY + ly + v * 0.14 * scale, knotZ + lz, dir * 0.3, -0.3 + v * 0.3, 0.9, cc[0], cc[1], cc[2], MAT.RIBBON, 0.58 + silk * 0.32, glowBase + silk * 0.20, 0.34 + t * 0.14);
        }
      }
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const px = dir * (0.08 + t * 0.68 + Math.sin(t * 4.6 + dir) * 0.14) * scale;
        const py = knotY + (0.04 + t * 1.18) * scale;
        const pz = knotZ + (0.08 + Math.sin(t * 5.0 + dir) * 0.14) * scale;
        for (let j = 0; j < 3; j++) {
          const v = (j / 2) * 2 - 1;
          const silk = 0.5 + 0.5 * Math.sin(t * 7 + v * 2);
          const cc = mix3(cBody, cHigh, silk * 0.78);
          C.push(px + v * 0.08 * scale, py, pz + v * 0.04 * scale, dir * 0.2, -0.2, 0.95, cc[0], cc[1], cc[2], MAT.RIBBON, 0.52 + silk * 0.30, glowBase + silk * 0.15, 0.38 + t * 0.18);
        }
      }
    }
    // Central pearl knot
    for (let i = 0; i < 16; i++) {
      const th = Math.acos(1 - (2 * (i + 0.5)) / 16);
      const ph = i * GOLDEN_ANGLE;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.sin(th) * Math.sin(ph), nz = Math.cos(th);
      C.push(nx * 0.13 * scale, knotY + ny * 0.11 * scale, knotZ + nz * 0.13 * scale, nx, ny, nz, cHigh[0], cHigh[1], cHigh[2], MAT.RIBBON, 0.78, glowBase + 0.26, 0.32);
    }
  }

  function addFibonacciDisc(C, center, M, radius, count, cHeart, cMid, cRim, glowVal) {
    for (let i = 0; i < count; i++) {
      const rn = Math.sqrt((i + 0.5) / count);
      const th = i * GOLDEN_ANGLE;
      const lx = Math.cos(th) * rn * radius;
      const ly = Math.sin(th) * rn * radius;
      const lz = Math.cos(rn * Math.PI * 0.5) * radius * 0.26;
      const wp = matVec(M, lx, ly, lz);
      const wn = matVec(M, lx * 0.35, ly * 0.35, 0.92);
      const cc = rn < 0.45 ? mix3(cHeart, cMid, rn / 0.45) : mix3(cMid, cRim, (rn - 0.45) / 0.55);
      C.push(center[0] + wp[0], center[1] + wp[1], center[2] + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.DISC, 0.28 + rn * 0.45, glowVal + rn * 0.24, 0.42 + rn * 0.18);
    }
  }

  // Helper: layered golden-angle rose / peony head
  function addRoseHead(C, spec, pal, petalsCount, uSteps, vSteps, ruffleAmp, rng, glowBoost) {
    const M = facingMatrix(spec.tx, spec.ty, spec.tz ?? 1.0, spec.spin || 0);
    for (let pi = 0; pi < petalsCount; pi++) {
      const layer = pi / Math.max(1, petalsCount - 1);
      const az = pi * GOLDEN_ANGLE + (spec.spin || 0);
      const w0 = rng() * TAU, w1 = rng() * TAU;
      const halfAng = ((110 - 54 * Math.pow(layer, 0.8)) * Math.PI) / 180;
      const lean = -0.14 * (1 - layer) + spec.op * (0.14 + 1.05 * Math.pow(layer, 1.15));
      const curl = spec.op * (0.34 + 1.10 * Math.pow(layer, 1.25));
      for (let iu = 1; iu <= uSteps; iu++) {
        const u = iu / uSteps;
        const ang = lerp(1.36, lean, smoothstep(0.06, 0.55, u)) + curl * smoothstep(0.65, 1.0, u);
        const baseRad = spec.s * (0.13 * layer + (0.28 + 0.52 * layer) * u * Math.sin(ang) * 0.92 + 0.20 * layer * u);
        const baseH = spec.s * ((0.22 - 0.14 * layer) * (1 - u) + (0.56 + 0.18 * (1 - layer)) * u * Math.cos(ang));
        for (let iv = 0; iv <= vSteps; iv++) {
          const v = (iv / vSteps) * 2 - 1;
          const ruffle = ruffleAmp * (0.4 + layer) * (Math.sin(4.4 * v + w0) + 0.6 * Math.sin(9.5 * v + w1)) * Math.pow(u, 2.8);
          const tip = 1 - (0.10 + 0.18 * layer) * Math.abs(v) * Math.abs(v) * Math.abs(v);
          const r = baseRad * tip + ruffle * spec.s;
          const theta = az + halfAng * v * (0.58 + 0.42 * u);
          const wp = matVec(M, r * Math.cos(theta), r * Math.sin(theta), baseH + ruffle * spec.s * 0.7 - 0.12 * spec.s * spec.op * layer * v * v * u * u);
          const wn = matVec(M, Math.cos(theta) * (0.5 + 0.4 * u), Math.sin(theta) * (0.5 + 0.4 * u), 0.72 - 0.35 * layer * u);
          const edge = Math.max(smoothstep(0.84, 1.0, u), smoothstep(0.78, 1.0, Math.abs(v)));
          const heart = (1 - layer) * (1 - u * 0.58);
          let cc = mix3(pal[0], pal[1], clamp(0.18 + layer * 0.52 + u * 0.40, 0, 1));
          cc = mix3(cc, pal[2], edge * 0.78 + heart * 0.24);
          C.push(spec.cx + wp[0], spec.cy + wp[1], spec.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.34 + edge * 0.66, (0.18 + edge * 0.52 + heart * 0.16) * (glowBoost || 1), 0.42 + layer * 0.30 + u * 0.16);
        }
      }
    }
    // Glowing golden-crimson stamen heart
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      const wp = matVec(M, Math.cos(a) * spec.s * 0.11, Math.sin(a) * spec.s * 0.11, spec.s * 0.28);
      C.push(spec.cx + wp[0], spec.cy + wp[1], spec.cz + wp[2], 0, -0.3, 0.95, 1.0, 0.84, 0.44, MAT.DISC, 0.9, 0.78, 0.56);
    }
  }

  function makeFxPool(preset, rng, isMobile) {
    const sparkles = [];
    const spkN = isMobile ? 22 : 36;
    for (let i = 0; i < spkN; i++) {
      const a = rng() * TAU, rad = 0.55 + rng() * 1.55;
      sparkles.push({ x: Math.cos(a) * rad, y: -1.8 + rng() * 3.2, z: Math.sin(a) * rad * 0.8, size: 0.72 + rng() * 1.15, phase: rng() * TAU, speed: 1.6 + rng() * 2.4 });
    }
    const petals = [];
    if (preset.fx && preset.fx.petals) {
      const pN = isMobile ? 12 : 20;
      for (let i = 0; i < pN; i++) {
        petals.push({ x: (rng() - 0.5) * 3.6, y: -2.0 + rng() * 3.8, z: (rng() - 0.5) * 2.2, speed: 0.16 + rng() * 0.22, drift: 0.24 + rng() * 0.34, phase: rng() * TAU, size: 0.8 + rng() * 0.9 });
      }
    }
    const butterflies = [];
    if (preset.fx && preset.fx.butterflies) {
      const bN = isMobile ? 5 : 8;
      for (let i = 0; i < bN; i++) {
        const a = (TAU * i) / bN + rng() * 0.4;
        const rad = 0.85 + rng() * 0.95;
        butterflies.push({
          cx: Math.cos(a) * rad, cy: -1.25 + rng() * 1.75, cz: Math.sin(a) * rad * 0.72,
          orbitR: 0.28 + rng() * 0.36, orbitSpd: 0.55 + rng() * 0.55,
          flapSpd: 6.5 + rng() * 3.5, phase: rng() * TAU,
          size: 0.82 + rng() * 0.55, warm: rng() > 0.35,
        });
      }
    }
    const scent = [];
    const scN = isMobile ? 26 : 48;
    for (let i = 0; i < scN; i++) {
      scent.push({ x: (rng() - 0.5) * 2.8, y: -1.9 + rng() * 3.5, z: (rng() - 0.5) * 2.0, speed: 0.14 + rng() * 0.22, phase: rng() * TAU, sway: 0.10 + rng() * 0.16 });
    }
    return { sparkles, petals, butterflies, scent };
  }

  // -------------------------------------------------------------------------
  // 12 Multi-Bloom Bouquet Builders (7-15+ blooms each)
  // -------------------------------------------------------------------------
  function buildPresetGeometry(presetId, isMobile, wrapOverride) {
    const preset = getPreset(presetId);
    const wrapStyle = wrapOverride || preset.wrapStyle;
    const C = createCollector();
    const knotY = 0.90;

    if (presetId === "lavender") {
      const rng = mulberry32(17);
      const spikes = isMobile ? 40 : 56;
      for (let i = 0; i < spikes; i++) {
        const ord = (i + 0.5) / spikes;
        const theta = 0.94 * Math.sqrt(ord) * (0.94 + rng() * 0.10);
        const ph = i * GOLDEN_ANGLE + (rng() - 0.5) * 0.16;
        const len = 1.85 + rng() * 0.85 - 0.30 * Math.sin(theta) * Math.sin(theta);
        const outX = Math.sin(theta) * Math.cos(ph), outZ = Math.sin(theta) * Math.sin(ph) * 0.84;
        const rimPt = [outX * 0.84, -0.08, outZ * 0.84];
        const tip = [outX * (0.84 + len * 0.52), -0.08 - Math.cos(theta) * len * 0.80, outZ * (0.84 + len * 0.48)];
        addTube(C, [outX * 0.22, 1.98, outZ * 0.16], [outX * 0.05, knotY, outZ * 0.05], rimPt, 0.022, 0.018, 7, 3, [0.24, 0.34, 0.42], [0.34, 0.48, 0.44], MAT.STEM, 0.0, 0.28, 0.24, 0.10);
        addTube(C, rimPt, [lerp(rimPt[0], tip[0], 0.5), lerp(rimPt[1], tip[1], 0.5) - 0.06, lerp(rimPt[2], tip[2], 0.5)], tip, 0.020, 0.012, 9, 3, [0.32, 0.46, 0.42], [0.44, 0.38, 0.68], MAT.STEM, 0.20, 0.52, 0.30, 0.14);
        const whorls = isMobile ? 7 : 10, fpW = isMobile ? 4 : 5;
        for (let w = 0; w < whorls; w++) {
          const s = 0.20 + 0.80 * Math.pow(w / (whorls - 1), 0.92);
          const ctr = bezier3(rimPt, [lerp(rimPt[0], tip[0], 0.5), lerp(rimPt[1], tip[1], 0.5) - 0.06, lerp(rimPt[2], tip[2], 0.5)], tip, s);
          const wr = lerp(0.082, 0.030, (s - 0.2) / 0.8);
          for (let f = 0; f < fpW; f++) {
            const fa = (TAU * f) / fpW + w * 0.68 + (rng() - 0.5) * 0.24;
            const cc = mix3(mix3([0.26, 0.16, 0.68], [0.54, 0.38, 0.94], rng()), [0.88, 0.70, 1.0], smoothstep(0.45, 1.0, s) * 0.72);
            C.push(ctr[0] + Math.cos(fa) * wr, ctr[1] - 0.02 * (1 - s), ctr[2] + Math.sin(fa) * wr, Math.cos(fa), -0.32, Math.sin(fa), cc[0], cc[1], cc[2], MAT.PETAL, 0.48 + s * 0.42, 0.32 + s * 0.48, 0.38 + s * 0.42);
          }
        }
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.22, 1.78, 0.24, 1.38, 0.22, 11, preset.wrapColors[0], preset.wrapColors[1], 0.26, isMobile ? 42 : 68, isMobile ? 16 : 24, 1702);
      addSatinBow(C, knotY, 0.24, 0.88, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "sunflower") {
      const rng = mulberry32(11);
      // 9 multi-bloom tilted sunflowers matching sunflower_bouquet.py
      const heads = [
        { cx: 0.0,   cy: -0.78, cz: 0.48, s: 0.64, tx: -0.06, ty: -0.22, tz: 0.97 },
        { cx: -0.44, cy: -1.36, cz: -0.10,s: 0.56, tx: -0.18, ty: -0.58, tz: 0.78 },
        { cx: 0.62,  cy: -1.26, cz: -0.18,s: 0.50, tx: 0.38,  ty: -0.50, tz: 0.76 },
        { cx: 0.96,  cy: -0.72, cz: 0.06, s: 0.50, tx: 0.56,  ty: -0.22, tz: 0.78 },
        { cx: -1.00, cy: -0.84, cz: 0.02, s: 0.50, tx: -0.56, ty: -0.32, tz: 0.74 },
        { cx: -0.72, cy: -0.26, cz: 0.34, s: 0.44, tx: -0.38, ty: -0.08, tz: 0.92 },
        { cx: 0.72,  cy: -0.24, cz: 0.26, s: 0.44, tx: 0.42,  ty: -0.04, tz: 0.90 },
        { cx: -0.88, cy: -1.42, cz: -0.34,s: 0.40, tx: -0.44, ty: -0.60, tz: 0.66 },
        { cx: 0.14,  cy: -1.62, cz: -0.36,s: 0.42, tx: 0.08,  ty: -0.72, tz: 0.68 },
      ];
      for (let i = 0; i < heads.length; i++) {
        const H = heads[i], M = facingMatrix(H.tx, H.ty, H.tz, i * 0.4);
        addTube(C, [H.cx * 0.22, 1.90, H.cz * 0.15], [0, knotY, 0], [H.cx, H.cy + 0.10, H.cz], 0.046, 0.032, 12, 4, [0.22, 0.32, 0.10], [0.38, 0.52, 0.16], MAT.STEM, 0.0, 0.32, 0.24, 0.10);
        addFibonacciDisc(C, [H.cx, H.cy, H.cz], M, H.s * 0.42, isMobile ? 52 : 84, [0.16, 0.08, 0.03], [0.42, 0.22, 0.06], [0.84, 0.52, 0.12], 0.20);
        // Dual golden ray petal rows (21 outer + 15 inner)
        const rows = [[isMobile ? 16 : 21, 1.0, 0.06], [isMobile ? 11 : 15, 0.88, 0.26]];
        for (const [cnt, lenMul, tiltOff] of rows) {
          for (let p = 0; p < cnt; p++) {
            const ang = (TAU * p) / cnt + tiltOff * 2.0 + (rng() - 0.5) * 0.08;
            for (let iu = 1; iu <= 4; iu++) {
              const u = iu / 4;
              const r = H.s * (0.36 + u * 0.66 * lenMul);
              const wMax = Math.sin(Math.PI * Math.pow(u, 0.72)) * H.s * 0.11;
              for (const v of [-0.65, 0, 0.65]) {
                const lx = Math.cos(ang) * r - Math.sin(ang) * v * wMax;
                const ly = Math.sin(ang) * r + Math.cos(ang) * v * wMax;
                const lz = H.s * (0.04 - 0.14 * u * u + tiltOff * 0.25);
                const wp = matVec(M, lx, ly, lz);
                const wn = matVec(M, Math.cos(ang) * 0.3, Math.sin(ang) * 0.3, 0.9);
                const cc = u < 0.3 ? mix3([0.88, 0.46, 0.04], [1.0, 0.74, 0.09], u / 0.3) : mix3([1.0, 0.74, 0.09], [1.0, 0.88, 0.34], (u - 0.3) / 0.7);
                C.push(H.cx + wp[0], H.cy + wp[1], H.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.38 + u * 0.52, 0.22 + u * 0.42, 0.42 + u * 0.28);
              }
            }
          }
        }
      }
      // Serrated green leaves
      const lf = [[[-0.3, 0.1, 0.1], [-0.95, -0.35, 0.1], [-1.52, -0.35, -0.08], 0.26], [[0.3, 0.1, 0.1], [0.95, -0.38, 0.1], [1.56, -0.30, -0.10], 0.26], [[-0.2, -0.5, -0.2], [-0.75, -1.25, -0.3], [-1.15, -1.55, -0.4], 0.24], [[0.2, -0.5, -0.2], [0.85, -1.15, -0.3], [1.22, -1.48, -0.4], 0.24]];
      lf.forEach((L, i) => addSerratedLeaf(C, L[0], L[1], L[2], L[3], 9, 3, [0.16, 0.28, 0.08], [0.42, 0.58, 0.18], 0.34, 0.24 + i * 0.04));
      addPleatedWrapCone(C, wrapStyle, knotY, -0.20, 1.72, 0.26, 1.54, 0.15, 11, preset.wrapColors[0], preset.wrapColors[1], 0.12, isMobile ? 42 : 66, isMobile ? 16 : 24, 1109);
      addSatinBow(C, knotY, 0.28, 0.90, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.18);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.022), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "butterfly") {
      const rng = mulberry32(11);
      // 15-bloom pastel dome from butterfly_blossoms.py (PEACH, CREAM, WHITE)
      const pals = [
        [[0.88, 0.50, 0.32], [1.0, 0.82, 0.68]],
        [[0.92, 0.64, 0.36], [1.0, 0.88, 0.74]],
        [[0.86, 0.82, 0.70], [0.99, 0.97, 0.95]],
      ];
      for (let i = 0; i < (isMobile ? 12 : 15); i++) {
        const ord = (i + 0.5) / (isMobile ? 12 : 15);
        const rad = 1.26 * Math.sqrt(ord);
        const th = i * GOLDEN_ANGLE;
        const cx = Math.cos(th) * rad;
        const cz = Math.sin(th) * rad * 0.68;
        const cy = -1.26 + Math.pow(ord, 0.85) * 0.96;
        const sz = 0.34 + (1 - ord) * 0.18;
        const M = facingMatrix(cx * 0.55, -0.78 + ord * 0.35, 0.68 + cz * 0.25, i * 0.6);
        const pal = pals[i % 3];
        addTube(C, [cx * 0.2, 1.88, cz * 0.15], [0, knotY, 0], [cx, cy + 0.08, cz], 0.028, 0.020, 9, 3, [0.30, 0.38, 0.20], [0.54, 0.62, 0.36], MAT.STEM, 0.0, 0.28, 0.24, 0.08);
        const pCnt = 7;
        for (let p = 0; p < pCnt; p++) {
          const ang = (TAU * p) / pCnt + i * 0.3;
          for (let iu = 1; iu <= 4; iu++) {
            const u = iu / 4;
            const r = sz * u * 0.98;
            const w = sz * Math.sin(Math.PI * Math.pow(u, 0.66)) * 0.36;
            for (const v of [-0.7, 0, 0.7]) {
              const wp = matVec(M, Math.cos(ang) * r - Math.sin(ang) * v * w, Math.sin(ang) * r + Math.cos(ang) * v * w, sz * (0.28 * Math.sin(u * Math.PI * 0.8) - 0.10 * v * v));
              const wn = matVec(M, Math.cos(ang) * 0.4, Math.sin(ang) * 0.4, 0.88);
              const cc = mix3(pal[0], pal[1], u * 0.85 + Math.abs(v) * 0.15);
              C.push(cx + wp[0], cy + wp[1], cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.40 + u * 0.55, 0.26 + u * 0.44, 0.40 + ord * 0.26);
            }
          }
        }
        // Golden anthers
        for (let a = 0; a < 5; a++) {
          const ang = (TAU * a) / 5;
          const wp = matVec(M, Math.cos(ang) * sz * 0.14, Math.sin(ang) * sz * 0.14, sz * 0.24);
          C.push(cx + wp[0], cy + wp[1], cz + wp[2], 0, -0.2, 0.96, 1.0, 0.82, 0.38, MAT.DISC, 0.92, 0.85, 0.52);
        }
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.26, 1.72, 0.24, 1.48, 0.18, 9, preset.wrapColors[0], preset.wrapColors[1], 0.22, isMobile ? 42 : 64, isMobile ? 16 : 22, 1171);
      addSatinBow(C, knotY, 0.26, 0.96, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.015), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "peony") {
      const rng = mulberry32(23);
      const pals = [
        [[0.34, 0.06, 0.20], [0.96, 0.40, 0.60], [1.0, 0.80, 0.88]],
        [[0.44, 0.08, 0.22], [0.98, 0.58, 0.52], [1.0, 0.88, 0.78]],
        [[0.38, 0.08, 0.26], [0.92, 0.44, 0.68], [1.0, 0.84, 0.92]],
      ];
      const peonies = [
        { cx: 0.0,   cy: -0.68, cz: 0.42, s: 0.72, tx: 0.0,   ty: -0.35, op: 1.0, p: 0 },
        { cx: -0.78, cy: -0.92, cz: 0.14, s: 0.64, tx: -0.32, ty: -0.45, op: 0.94, p: 1 },
        { cx: 0.78,  cy: -0.88, cz: 0.12, s: 0.64, tx: 0.34,  ty: -0.42, op: 0.92, p: 2 },
        { cx: -0.48, cy: -1.42, cz: -0.18,s: 0.56, tx: -0.22, ty: -0.68, op: 0.86, p: 2 },
        { cx: 0.52,  cy: -1.36, cz: -0.22,s: 0.56, tx: 0.26,  ty: -0.68, op: 0.84, p: 0 },
        { cx: -0.66, cy: -0.14, cz: 0.38, s: 0.56, tx: -0.30, ty: -0.18, op: 0.96, p: 1 },
        { cx: 0.68,  cy: -0.16, cz: 0.34, s: 0.56, tx: 0.30,  ty: -0.20, op: 0.95, p: 0 },
      ];
      peonies.forEach((sp, i) => {
        addTube(C, [sp.cx * 0.22, 1.92, sp.cz * 0.15], [0, knotY, 0], [sp.cx, sp.cy + 0.14, sp.cz], 0.044, 0.032, 11, 4, [0.12, 0.20, 0.12], [0.44, 0.56, 0.40], MAT.STEM, 0.0, 0.28, 0.24, 0.10);
        addRoseHead(C, { ...sp, spin: i * 1.1 }, pals[sp.p], isMobile ? 20 : 30, isMobile ? 4 : 6, isMobile ? 4 : 5, 0.072, rng, 1.18);
      });
      // Luminous silk light threads curling subtly around peony heads
      for (let i = 0; i < (isMobile ? 6 : 10); i++) {
        const a = (TAU * i) / (isMobile ? 6 : 10);
        for (let s = 0; s < 18; s++) {
          const u = s / 17;
          const rad = 0.65 + u * 0.95;
          const ang = a + u * 1.6;
          C.push(Math.cos(ang) * rad, -0.78 + Math.sin(u * Math.PI * 1.6) * 0.58 - u * 0.35, Math.sin(ang) * rad * 0.65, Math.cos(ang), 0.3, Math.sin(ang), 1.0, 0.72, 0.88, MAT.SPARK, 0.85, 0.88, 0.52 + u * 0.25);
        }
      }
      addSerratedLeaf(C, [-0.2, 0.2, 0.1], [-0.95, -0.25, 0.1], [-1.52, -0.22, -0.1], 0.28, 9, 3, [0.08, 0.18, 0.12], [0.44, 0.60, 0.40], 0.36, 0.24);
      addSerratedLeaf(C, [0.2, 0.2, 0.1], [0.98, -0.22, 0.1], [1.56, -0.18, -0.1], 0.28, 9, 3, [0.08, 0.18, 0.12], [0.44, 0.60, 0.40], 0.36, 0.28);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.34, 1.66, 0.28, 1.54, 0.24, 8, preset.wrapColors[0], preset.wrapColors[1], 0.20, isMobile ? 42 : 62, isMobile ? 16 : 22, 2305);
      addSatinBow(C, knotY, 0.28, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "lily") {
      const rng = mulberry32(11);
      const racemes = isMobile ? 8 : 10;
      for (let ri = 0; ri < racemes; ri++) {
        const frac = ri / Math.max(1, racemes - 1);
        const sx = lerp(-1.38, 1.38, frac) + (rng() - 0.5) * 0.20;
        const archH = -0.82 - Math.sin(frac * Math.PI) * 0.86;
        const zOff = (rng() - 0.5) * 0.78;
        const p0 = [0, knotY, 0], p1 = [sx * 0.42, lerp(knotY, archH, 0.76), zOff * 0.5], p2 = [sx, archH + 0.34, zOff];
        addTube(C, [lerp(-0.34, 0.34, frac), 1.98, zOff * 0.2], p0, p0, 0.032, 0.028, 6, 3, [0.24, 0.42, 0.20], [0.42, 0.58, 0.24], MAT.STEM, 0.0, 0.20, 0.26, 0.08);
        addTube(C, p0, p1, p2, 0.028, 0.015, 13, 4, [0.44, 0.60, 0.22], [0.66, 0.78, 0.34], MAT.STEM, 0.14, 0.44, 0.32, 0.12);
        const bells = isMobile ? 3 : 4;
        for (let bi = 0; bi < bells; bi++) {
          const t = 0.40 + (0.58 * bi) / Math.max(1, bells - 1);
          const anchor = bezier3(p0, p1, p2, t);
          const side = (sx >= 0 ? 1 : -1) * 0.08;
          const top = [anchor[0] + side, anchor[1] + 0.16, anchor[2]];
          const size = 0.20 + rng() * 0.05;
          for (let ir = 0; ir <= 5; ir++) {
            const u = ir / 5, bend = 2.2 * Math.min(u / 0.8, 1), rim = clamp((u - 0.8) / 0.2, 0, 1);
            for (let ic = 0; ic < 10; ic++) {
              const ang = (TAU * ic) / 10;
              const lobe = Math.pow(1 - Math.abs(2 * (((6 * ang) / TAU) % 1) - 1), 1.2);
              const r = size * (0.92 * Math.pow(Math.sin(bend), 0.85) + (0.16 * rim + 0.18 * rim * rim) * (0.28 + 0.72 * lobe));
              const ly = size * (0.90 * (1 - Math.cos(bend)) + 0.36 * rim * (0.28 + 0.72 * lobe));
              const cc = mix3([0.84, 0.88, 0.58], mix3([0.98, 0.96, 0.90], [1.0, 0.86, 0.56], rim * 0.58), smoothstep(0.06, 0.40, u));
              C.push(top[0] + Math.cos(ang) * r, top[1] + ly, top[2] + Math.sin(ang) * r, Math.cos(ang), 0.22, Math.sin(ang), cc[0], cc[1], cc[2], MAT.PETAL, 0.35 + rim * 0.65, 0.32 + u * 0.65, 0.48 + t * 0.22);
            }
          }
          C.push(top[0], top[1] + size * 1.12, top[2], 0, 1, 0.4, 1.0, 0.86, 0.56, MAT.SPARK, 0.92, 0.96, 0.64);
        }
      }
      const lf = [[[0, knotY, -0.06], [-0.95, -0.1, -0.1], [-1.52, -0.98, -0.16], 0.34], [[0, knotY, -0.06], [0.98, -0.06, -0.1], [1.58, -0.88, -0.18], 0.32], [[0, knotY, 0.08], [1.18, 0.20, 0.14], [1.80, -0.18, 0.06], 0.28], [[0, knotY, 0.08], [-1.14, 0.26, 0.16], [-1.72, -0.08, 0.08], 0.28]];
      lf.forEach((L, i) => addSerratedLeaf(C, L[0], L[1], L[2], L[3], 11, 4, [0.18, 0.34, 0.14], [0.56, 0.72, 0.34], 0.42, 0.20 + i * 0.04));
      if (wrapStyle !== "none") {
        addPleatedWrapCone(C, wrapStyle, knotY, -0.20, 1.72, 0.24, 1.44, 0.16, 8, preset.wrapColors[0], preset.wrapColors[1], 0.18, isMobile ? 40 : 60, isMobile ? 14 : 22, 1111);
      }
      addSatinBow(C, knotY, 0.24, 0.92, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.015), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "tulip") {
      const rng = mulberry32(31);
      const opal = [[1.0, 0.59, 0.80], [0.77, 0.59, 1.0], [0.47, 0.75, 1.0], [0.59, 0.89, 0.91], [1.0, 0.77, 0.63]];
      const tulips = [
        { cx: 0.0,   cy: -1.36, cz: 0.0,   s: 0.68, tx: 0.0,   ty: -0.24, ph: 0.0 },
        { cx: -0.82, cy: -0.96, cz: 0.22,  s: 0.62, tx: -0.32, ty: -0.20, ph: 0.8 },
        { cx: 0.86,  cy: -0.92, cz: 0.18,  s: 0.60, tx: 0.34,  ty: -0.22, ph: 1.6 },
        { cx: -0.52, cy: -0.30, cz: 0.56,  s: 0.58, tx: -0.22, ty: -0.10, ph: 2.4 },
        { cx: 0.56,  cy: -0.34, cz: 0.50,  s: 0.58, tx: 0.24,  ty: -0.12, ph: 3.1 },
        { cx: -0.74, cy: -0.56, cz: -0.48, s: 0.56, tx: -0.30, ty: 0.20,  ph: 3.9 },
        { cx: 0.76,  cy: -0.52, cz: -0.44, s: 0.56, tx: 0.28,  ty: 0.18,  ph: 4.7 },
        { cx: -0.28, cy: -1.16, cz: 0.42,  s: 0.52, tx: -0.14, ty: -0.16, ph: 5.2 },
        { cx: 0.30,  cy: -1.10, cz: -0.38, s: 0.52, tx: 0.16,  ty: -0.16, ph: 5.8 },
      ];
      const uS = isMobile ? 6 : 8, vS = isMobile ? 4 : 5;
      for (let ti = 0; ti < tulips.length; ti++) {
        const T = tulips[ti];
        addTube(C, [T.cx * 0.26, 1.94, T.cz * 0.18], [0, knotY, 0], [T.cx, T.cy + 0.40 * T.s, T.cz], 0.050, 0.038, 12, 4, [0.16, 0.26, 0.16], [0.46, 0.66, 0.46], MAT.STEM, 0.0, 0.34, 0.36, 0.14);
        const M = facingMatrix(T.tx, T.ty - 0.9, 1.0, T.ph * 0.5);
        for (let pi = 0; pi < 6; pi++) {
          const inner = pi >= 3;
          const az = (TAU * (pi % 3)) / 3 + (inner ? Math.PI / 3 : 0) + T.ph * 0.12;
          const ps = T.s * (inner ? 0.94 : 1.0);
          for (let iu = 0; iu <= uS; iu++) {
            const u = iu / uS;
            const rad = ps * (0.06 + (inner ? 0.34 : 0.42) * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.78));
            const h = ps * (u * 0.92 - 0.08 * u * u * u);
            const span = (inner ? 0.68 : 0.76) * Math.sin(Math.PI * (0.14 + 0.80 * u));
            for (let iv = 0; iv <= vS; iv++) {
              const v = (iv / vS) * 2 - 1;
              const ang = az + v * span * 0.52;
              const rr = rad * (1 + 0.04 * (1 - v * v));
              const wp = matVec(M, rr * Math.cos(ang), rr * Math.sin(ang), h + 0.028 * ps * Math.sin(v * 5 + T.ph) * u * u);
              const wn = matVec(M, Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, 0.38 - 0.25 * u);
              const oi = (u * 2.6 + (pi + ti * 0.7) * 0.62 + v * 0.28 + 10) % opal.length;
              const i0 = Math.floor(oi), i1 = (i0 + 1) % opal.length;
              const edge = Math.max(smoothstep(0.80, 1.0, u), smoothstep(0.76, 1.0, Math.abs(v)));
              const cc = mix3(mix3(opal[i0], opal[i1], oi - i0), [0.98, 0.95, 1.0], edge * 0.62);
              C.push(T.cx + wp[0], T.cy + 0.40 * T.s + wp[1], T.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.42 + edge * 0.58, 0.26 + edge * 0.46, 0.42 + u * 0.32);
            }
          }
        }
      }
      addSerratedLeaf(C, [-0.08, knotY, 0.08], [-0.94, -0.02, 0.20], [-1.36, -0.92, 0.10], 0.28, 10, 3, [0.08, 0.24, 0.20], [0.34, 0.72, 0.62], 0.48, 0.22);
      addSerratedLeaf(C, [0.10, knotY, 0.06], [0.96, 0.04, 0.18], [1.42, -0.84, 0.08], 0.28, 10, 3, [0.08, 0.24, 0.20], [0.34, 0.72, 0.62], 0.48, 0.26);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.34, 1.66, 0.24, 1.44, -0.16, 9, preset.wrapColors[0], preset.wrapColors[1], 0.22, isMobile ? 42 : 62, isMobile ? 16 : 22, 3104);
      addSatinBow(C, knotY, 0.24, 0.90, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "daisy") {
      const rng = mulberry32(7);
      // 12 sunlit daisies from daisy_bouquet.py
      for (let i = 0; i < 12; i++) {
        const ord = (i + 0.5) / 12;
        const rad = 1.24 * Math.sqrt(ord);
        const th = i * GOLDEN_ANGLE;
        const cx = Math.cos(th) * rad, cz = Math.sin(th) * rad * 0.66, cy = -1.24 + Math.pow(ord, 0.8) * 0.98;
        const s = 0.40 + (1 - ord) * 0.18;
        const M = facingMatrix(cx * 0.55, -0.72 + ord * 0.30, 0.78, i * 0.5);
        addTube(C, [cx * 0.22, 1.92, cz * 0.15], [0, knotY, 0], [cx, cy + 0.08, cz], 0.032, 0.022, 10, 3, [0.22, 0.38, 0.12], [0.42, 0.58, 0.22], MAT.STEM, 0.0, 0.28, 0.28, 0.10);
        addFibonacciDisc(C, [cx, cy, cz], M, s * 0.36, isMobile ? 34 : 52, [0.46, 0.24, 0.04], [0.96, 0.52, 0.05], [1.0, 0.78, 0.10], 0.34);
        const pCnt = isMobile ? 14 : 19;
        for (let p = 0; p < pCnt; p++) {
          const ang = (TAU * p) / pCnt + i * 0.2;
          for (let iu = 1; iu <= 4; iu++) {
            const u = iu / 4;
            const r = s * (0.32 + u * 0.70);
            const w = s * Math.sin(Math.PI * Math.pow(u, 0.68)) * 0.10;
            for (const v of [-0.6, 0.6]) {
              const wp = matVec(M, Math.cos(ang) * r - Math.sin(ang) * v * w, Math.sin(ang) * r + Math.cos(ang) * v * w, s * (0.04 - 0.16 * u * u));
              const wn = matVec(M, Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, 0.94);
              const cc = mix3([0.88, 0.84, 0.52], [0.99, 0.98, 0.95], smoothstep(0.08, 0.45, u));
              C.push(cx + wp[0], cy + wp[1], cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.38 + u * 0.56, 0.26 + u * 0.42, 0.40 + ord * 0.24);
            }
          }
        }
      }
      addSerratedLeaf(C, [-0.2, knotY, 0.05], [-0.95, 0.02, 0.08], [-1.42, -0.34, -0.1], 0.26, 9, 3, [0.18, 0.36, 0.12], [0.42, 0.68, 0.26], 0.36, 0.24);
      addSerratedLeaf(C, [0.2, knotY, 0.05], [0.95, 0.02, 0.08], [1.46, -0.30, -0.1], 0.26, 9, 3, [0.18, 0.36, 0.12], [0.42, 0.68, 0.26], 0.36, 0.28);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.22, 1.70, 0.26, 1.48, 0.20, 8, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 42 : 62, isMobile ? 16 : 22, 7007);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.24);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.016), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "sakura") {
      const rng = mulberry32(29);
      // 11 notched 5-petal sakura blossoms on dark curved twigs
      for (let i = 0; i < 11; i++) {
        const ord = (i + 0.5) / 11;
        const rad = 1.24 * Math.sqrt(ord);
        const th = i * GOLDEN_ANGLE;
        const cx = Math.cos(th) * rad, cz = Math.sin(th) * rad * 0.66, cy = -1.32 + Math.pow(ord, 0.85) * 1.04;
        const s = 0.44 + (1 - ord) * 0.16;
        const M = facingMatrix(cx * 0.45, -0.68 + ord * 0.30, 0.72, i * 0.7);
        addTube(C, [cx * 0.20, 1.94, cz * 0.14], [0, knotY, 0], [cx, cy + 0.10, cz], 0.036, 0.022, 11, 4, [0.22, 0.14, 0.16], [0.38, 0.26, 0.26], MAT.STEM, 0.0, 0.28, 0.24, 0.08);
        for (let p = 0; p < 5; p++) {
          const ang = (TAU * p) / 5 + i * 0.4;
          for (let iu = 1; iu <= 5; iu++) {
            const u = iu / 5;
            for (let iv = 0; iv <= 3; iv++) {
              const v = (iv / 3) * 2 - 1;
              const notch = 1 - Math.max(0, 1 - Math.abs(v) * 4.2) * Math.pow(clamp((u - 0.74) / 0.26, 0, 1), 1.3) * 0.26;
              const r = s * u * notch * 1.02;
              const w = s * Math.sin(Math.PI * Math.pow(u, 0.58)) * 0.42 * v;
              const wp = matVec(M, Math.cos(ang) * r - Math.sin(ang) * w, Math.sin(ang) * r + Math.cos(ang) * w, s * (0.26 * Math.sin(u * Math.PI * 0.75) - 0.08 * v * v));
              const wn = matVec(M, Math.cos(ang) * 0.45, Math.sin(ang) * 0.45, 0.86);
              const cc = mix3([0.62, 0.34, 0.42], mix3([0.92, 0.64, 0.70], [1.0, 0.90, 0.93], u), 0.3 + 0.7 * u);
              C.push(cx + wp[0], cy + wp[1], cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.38 + u * 0.58, 0.28 + u * 0.50, 0.42 + ord * 0.25);
            }
          }
        }
        for (let st = 0; st < 6; st++) {
          const sa = (TAU * st) / 6;
          const wp = matVec(M, Math.cos(sa) * s * 0.14, Math.sin(sa) * s * 0.14, s * 0.22);
          C.push(cx + wp[0], cy + wp[1], cz + wp[2], 0, -0.2, 0.96, 1.0, 0.84, 0.52, MAT.DISC, 0.92, 0.86, 0.58);
        }
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.26, 1.72, 0.26, 1.48, 0.24, 7, preset.wrapColors[0], preset.wrapColors[1], 0.18, isMobile ? 42 : 62, isMobile ? 16 : 22, 2902);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "kokina") {
      const rng = mulberry32(33);
      // 12 crimson berry clusters + ruscus leaves + warm amber bulbs from kokina_bouquet.py
      for (let i = 0; i < 12; i++) {
        const ord = (i + 0.5) / 12;
        const rad = 1.18 * Math.sqrt(ord);
        const th = i * GOLDEN_ANGLE;
        const cx = Math.cos(th) * rad, cz = Math.sin(th) * rad * 0.68, cy = -1.20 + Math.pow(ord, 0.85) * 0.95;
        addTube(C, [cx * 0.22, 1.94, cz * 0.16], [0, knotY, 0], [cx, cy + 0.10, cz], 0.032, 0.022, 9, 3, [0.22, 0.30, 0.18], [0.34, 0.44, 0.26], MAT.STEM, 0.0, 0.26, 0.24, 0.08);
        const bCnt = isMobile ? 9 : 13;
        for (let b = 0; b < bCnt; b++) {
          const ba = b * GOLDEN_ANGLE, br = 0.08 + rng() * 0.20;
          const bx = cx + Math.cos(ba) * br, by = cy + (rng() - 0.5) * 0.22, bz = cz + Math.sin(ba) * br;
          for (let s = 0; s < 6; s++) {
            const st = Math.acos(1 - (2 * (s + 0.5)) / 6), sp = s * GOLDEN_ANGLE;
            const nx = Math.sin(st) * Math.cos(sp), ny = Math.sin(st) * Math.sin(sp), nz = Math.cos(st);
            const lit = clamp(0.45 + 0.55 * (nz * 0.6 - ny * 0.4), 0, 1);
            const cc = mix3([0.52, 0.04, 0.08], [1.0, 0.22, 0.26], lit);
            C.push(bx + nx * 0.075, by + ny * 0.075, bz + nz * 0.075, nx, ny, nz, cc[0], cc[1], cc[2], MAT.PETAL, 0.65, 0.38 + lit * 0.45, 0.40 + ord * 0.24);
          }
        }
        // Warm amber fairy bulb tucked between clusters
        if (i % 2 === 0) C.push(cx + 0.16, cy - 0.14, cz + 0.18, 0, -0.3, 0.95, 1.0, 0.68, 0.26, MAT.SPARK, 0.95, 0.95, 0.58);
        // Pointed ruscus leaves radiating behind berries
        addSerratedLeaf(C, [cx * 0.72, cy + 0.20, cz * 0.7], [cx * 1.08, cy - 0.05, cz * 0.9], [cx * 1.32, cy - 0.28, cz - 0.12], 0.22, 7, 3, [0.10, 0.22, 0.12], [0.28, 0.52, 0.26], 0.34, 0.24 + ord * 0.2);
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.24, 1.72, 0.26, 1.50, 0.18, 9, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 42 : 64, isMobile ? 16 : 22, 3309);
      addSatinBow(C, knotY, 0.28, 0.96, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "glowing_lily") {
      const rng = mulberry32(41);
      // 7 wide-open recurved luminous lilies from glowing_lilies.py
      const lilies = [
        { cx: 0.0,   cy: -0.92, cz: 0.36, s: 0.74, tx: 0.0,   ty: -0.32 },
        { cx: -0.84, cy: -0.78, cz: 0.14, s: 0.64, tx: -0.38, ty: -0.34 },
        { cx: 0.86,  cy: -0.74, cz: 0.12, s: 0.64, tx: 0.38,  ty: -0.32 },
        { cx: -0.52, cy: -1.42, cz: -0.18,s: 0.58, tx: -0.26, ty: -0.60 },
        { cx: 0.54,  cy: -1.36, cz: -0.20,s: 0.58, tx: 0.26,  ty: -0.58 },
        { cx: -0.64, cy: -0.14, cz: 0.40, s: 0.54, tx: -0.28, ty: -0.14 },
        { cx: 0.66,  cy: -0.18, cz: 0.36, s: 0.54, tx: 0.28,  ty: -0.16 },
      ];
      lilies.forEach((L, li) => {
        addTube(C, [L.cx * 0.22, 1.94, L.cz * 0.14], [0, knotY, 0], [L.cx, L.cy + 0.12, L.cz], 0.040, 0.028, 11, 4, [0.16, 0.28, 0.18], [0.42, 0.62, 0.38], MAT.STEM, 0.0, 0.28, 0.28, 0.10);
        const M = facingMatrix(L.tx, L.ty, 0.90, li * 0.5);
        for (let p = 0; p < 6; p++) {
          const ang = (TAU * p) / 6;
          for (let iu = 1; iu <= (isMobile ? 6 : 8); iu++) {
            const u = iu / (isMobile ? 6 : 8);
            const r = L.s * (0.06 + u * 1.02);
            const zCurve = L.s * (0.42 * Math.sin(u * Math.PI * 0.72) - Math.pow(clamp((u - 0.5) / 0.5, 0, 1), 1.8) * 0.36);
            const w = L.s * Math.sin(Math.PI * Math.pow(u, 0.60)) * 0.28;
            for (let iv = 0; iv <= (isMobile ? 3 : 4); iv++) {
              const v = (iv / (isMobile ? 3 : 4)) * 2 - 1;
              const wp = matVec(M, Math.cos(ang) * r - Math.sin(ang) * v * w, Math.sin(ang) * r + Math.cos(ang) * v * w, zCurve + 0.04 * (1 - v * v));
              const wn = matVec(M, Math.cos(ang) * 0.45, Math.sin(ang) * 0.45, 0.86);
              const cc = mix3([0.84, 0.94, 0.70], mix3([0.96, 0.42, 0.74], [1.0, 0.94, 0.98], smoothstep(0.65, 1.0, u)), smoothstep(0.12, 0.55, u));
              C.push(L.cx + wp[0], L.cy + wp[1], L.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.44 + u * 0.56, 0.36 + u * 0.56, 0.42 + u * 0.28);
            }
          }
        }
        // Ruby-gold glowing anthers
        for (let st = 0; st < 6; st++) {
          const sa = (TAU * st) / 6 + 0.3;
          const wp = matVec(M, Math.cos(sa) * L.s * 0.42, Math.sin(sa) * L.s * 0.42, L.s * 0.54);
          C.push(L.cx + wp[0], L.cy + wp[1], L.cz + wp[2], 0, -0.2, 0.96, 1.0, 0.52, 0.34, MAT.DISC, 0.95, 0.94, 0.62);
        }
      });
      addSerratedLeaf(C, [-0.15, knotY, 0.05], [-0.95, -0.08, 0.08], [-1.52, -0.45, -0.10], 0.24, 9, 3, [0.10, 0.24, 0.16], [0.42, 0.72, 0.44], 0.40, 0.22);
      addSerratedLeaf(C, [0.15, knotY, 0.05], [0.98, -0.06, 0.08], [1.54, -0.42, -0.10], 0.24, 9, 3, [0.10, 0.24, 0.16], [0.42, 0.72, 0.44], 0.40, 0.26);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.28, 1.70, 0.26, 1.48, 0.20, 10, preset.wrapColors[0], preset.wrapColors[1], 0.26, isMobile ? 42 : 64, isMobile ? 16 : 22, 4107);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "ribbon_heart") {
      const rng = mulberry32(55);
      // 3D glowing neon silk ribbon heart (parametric heart curve) from ribbon_heart.py
      const layers = isMobile ? 4 : 6;
      const steps = isMobile ? 76 : 112;
      for (let li = 0; li < layers; li++) {
        const wOff = (li / (layers - 1) - 0.5) * 0.26;
        for (let i = 0; i < steps; i++) {
          const t = (TAU * i) / steps;
          const hx = 1.68 * Math.pow(Math.sin(t), 3) * 0.96;
          const hy = -(1.3 * Math.cos(t) - 0.5 * Math.cos(2 * t) - 0.2 * Math.cos(3 * t) - 0.1 * Math.cos(4 * t)) * 0.96 - 0.15;
          const hz = Math.sin(t * 2) * 0.24 + wOff;
          const wave = 0.5 + 0.5 * Math.sin(t * 5 + li * 0.8);
          const cc = mix3([0.84, 0.12, 0.46], [1.0, 0.72, 0.90], wave * 0.82);
          C.push(hx, hy + wOff * 0.2, hz, hx * 0.3, hy * 0.2, 0.92, cc[0], cc[1], cc[2], MAT.RIBBON, 0.65 + wave * 0.35, 0.45 + wave * 0.55, 0.14 + (i / steps) * 0.45);
        }
      }
      // 7 glowing crimson roses nestled inside the neon heart
      const pal = [[0.44, 0.04, 0.18], [0.94, 0.22, 0.46], [1.0, 0.74, 0.84]];
      const innerRoses = [
        { cx: 0.0,   cy: -0.18, cz: 0.14, s: 0.54, tx: 0.0,   ty: -0.10, op: 0.95 },
        { cx: -0.58, cy: -0.52, cz: 0.02, s: 0.46, tx: -0.22, ty: -0.20, op: 0.86 },
        { cx: 0.58,  cy: -0.52, cz: 0.02, s: 0.46, tx: 0.22,  ty: -0.20, op: 0.86 },
        { cx: -0.42, cy: 0.34,  cz: 0.18, s: 0.42, tx: -0.18, ty: 0.08,  op: 0.90 },
        { cx: 0.42,  cy: 0.34,  cz: 0.18, s: 0.42, tx: 0.18,  ty: 0.08,  op: 0.90 },
        { cx: 0.0,   cy: -0.82, cz: -0.06,s: 0.40, tx: 0.0,   ty: -0.35, op: 0.80 },
        { cx: 0.0,   cy: 0.62,  cz: 0.10, s: 0.38, tx: 0.0,   ty: 0.16,  op: 0.85 },
      ];
      innerRoses.forEach((sp, i) => addRoseHead(C, { ...sp, spin: i * 1.2 }, pal, isMobile ? 16 : 22, 4, 4, 0.04, rng, 1.16));
      if (wrapStyle !== "none") {
        addPleatedWrapCone(C, wrapStyle, 1.18, 0.12, 1.88, 0.24, 1.26, 0.20, 7, preset.wrapColors[0], preset.wrapColors[1], 0.20, isMobile ? 38 : 54, isMobile ? 12 : 18, 5501);
        addSatinBow(C, 1.18, 0.24, 0.82, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      }
      return { cloud: applyBouquetPose(C.finalize(), 0.2, 0.0, 0.0), fx: makeFxPool(preset, rng, isMobile) };
    }

    // Default: rose (Starlit Roses — 7 layered roses + 4 buds, pleated wrap, bow, comets)
    const rng = mulberry32(47);
    const pals = [
      [[0.46, 0.06, 0.18], [0.92, 0.24, 0.42], [1.0, 0.72, 0.78]],
      [[0.52, 0.12, 0.24], [0.96, 0.46, 0.58], [1.0, 0.86, 0.88]],
      [[0.48, 0.08, 0.20], [0.90, 0.34, 0.38], [1.0, 0.78, 0.68]],
      [[0.42, 0.10, 0.26], [0.88, 0.36, 0.56], [1.0, 0.80, 0.86]],
    ];
    const roses = [
      { cx: -0.78, cy: -0.84, cz: 0.20, s: 0.68, tx: -0.25, ty: -0.58, spin: 0.4, op: 0.92, p: 0 },
      { cx: 0.62,  cy: -0.96, cz: -0.10,s: 0.74, tx: 0.28,  ty: -0.70, spin: 2.1, op: 0.78, p: 1 },
      { cx: -0.60, cy: -0.06, cz: 0.52, s: 0.64, tx: -0.22, ty: -0.24, spin: 1.3, op: 1.00, p: 2 },
      { cx: 0.66,  cy: -0.16, cz: 0.44, s: 0.62, tx: 0.32,  ty: -0.26, spin: 4.0, op: 0.95, p: 3 },
      { cx: 0.02,  cy: -0.52, cz: 0.46, s: 0.56, tx: 0.0,   ty: -0.44, spin: 3.2, op: 0.84, p: 0 },
      { cx: -0.08, cy: -1.36, cz: -0.22,s: 0.54, tx: -0.06, ty: -0.76, spin: 1.8, op: 0.72, p: 1 },
      { cx: 0.98,  cy: -0.60, cz: -0.22,s: 0.48, tx: 0.48,  ty: -0.48, spin: 5.0, op: 0.78, p: 2 },
      { cx: -1.14, cy: -1.30, cz: -0.20,s: 0.42, tx: -0.44, ty: -0.86, spin: 0.8, op: 0.52, p: 2, bud: true },
      { cx: 1.14,  cy: -1.12, cz: -0.18,s: 0.42, tx: 0.50,  ty: -0.82, spin: 2.4, op: 0.52, p: 1, bud: true },
    ];
    for (let i = 0; i < roses.length; i++) {
      const r = roses[i];
      addTube(C, [r.cx * 0.24, 1.92, r.cz * 0.16], [0, knotY, 0], [r.cx, r.cy + 0.12, r.cz], 0.048, 0.032, 12, 4, [0.10, 0.22, 0.14], [0.42, 0.62, 0.34], MAT.STEM, 0.0, 0.30, 0.26, 0.10);
      addRoseHead(C, r, pals[r.p], r.bud ? (isMobile ? 12 : 16) : (isMobile ? 18 : 26), isMobile ? 4 : 6, isMobile ? 4 : 5, 0.034, rng, 1.08);
    }
    const lf = [[[-0.36, 0.14, 0.12], [-0.95, -0.35, 0.16], [-1.52, -0.25, -0.05], 0.26], [[0.38, 0.12, 0.12], [1.02, -0.38, 0.12], [1.58, -0.22, -0.10], 0.26], [[-0.45, -0.58, -0.12], [-0.98, -1.06, -0.22], [-1.36, -1.28, -0.32], 0.22], [[0.46, -0.52, -0.12], [1.06, -0.92, -0.22], [1.46, -0.82, -0.26], 0.22]];
    lf.forEach((L, i) => addSerratedLeaf(C, L[0], L[1], L[2], L[3], 9, 3, [0.06, 0.16, 0.12], [0.46, 0.68, 0.36], 0.36, 0.26 + i * 0.04));
    addPleatedWrapCone(C, wrapStyle, knotY, -0.44, 1.66, 0.28, 1.56, 0.24, 7, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 42 : 64, isMobile ? 16 : 24, 4701);
    addSatinBow(C, knotY, 0.28, 0.98, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.24);
    return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.024), fx: makeFxPool(preset, rng, isMobile) };
  }

  // -------------------------------------------------------------------------
  // Engine Instance Factory
  // -------------------------------------------------------------------------
  function create(canvas, options) {
    const opts = options || {};
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d", { alpha: false }) : null;
    let presetId = mapFlowerToAsciiPreset(opts.presetId || opts.flowerId || "rose");
    let preset = getPreset(presetId);
    let wrapOverride = opts.wrapStyle || null;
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

    let geo = buildPresetGeometry(presetId, isMobile, wrapOverride);
    let fxOverride = opts.fxOverride || null;

    let autoOrbit = opts.autoOrbit !== undefined ? Boolean(opts.autoOrbit) : true;
    let autoYaw = 0;
    let userYaw = Number.isFinite(opts.yaw) ? opts.yaw : 0;
    let pitch = Number.isFinite(opts.pitch) ? clamp(opts.pitch, -0.95, 0.95) : 0.12;
    let zoom = Number.isFinite(opts.zoom) ? clamp(opts.zoom, 0.62, 1.85) : 1.0;
    let velYaw = 0, velPitch = 0;

    let simTime = 0, running = false, rafId = null, lastMs = 0, fpsSmooth = 60, lastCharsLit = 0, destroyed = false;

    const rotM = new Float32Array(9);
    let bufCols = 0, bufRows = 0;
    let zBuf = new Float32Array(0), rBuf = new Float32Array(0), gBuf = new Float32Array(0), bBuf = new Float32Array(0), glBuf = new Float32Array(0), mBuf = new Uint8Array(0);
    const rgbCache = new Map();

    const canOffscreen = typeof document !== "undefined" && typeof document.createElement === "function";
    const bloomA = canOffscreen ? document.createElement("canvas") : null;
    const bloomACtx = bloomA ? bloomA.getContext("2d") : null;
    const bloomB = canOffscreen ? document.createElement("canvas") : null;
    const bloomBCtx = bloomB ? bloomB.getContext("2d") : null;

    function getRgbStr(r, g, b) {
      const rq = (r >> 2) << 2, gq = (g >> 2) << 2, bq = (b >> 2) << 2;
      const key = (rq << 16) | (gq << 8) | bq;
      let s = rgbCache.get(key);
      if (!s) {
        s = `rgb(${rq},${gq},${bq})`;
        if (rgbCache.size < 4096) rgbCache.set(key, s);
      }
      return s;
    }

    function ensureBuffers(cols, rows) {
      if (cols === bufCols && rows === bufRows) return;
      bufCols = cols; bufRows = rows;
      const n = cols * rows;
      zBuf = new Float32Array(n); rBuf = new Float32Array(n); gBuf = new Float32Array(n);
      bBuf = new Float32Array(n); glBuf = new Float32Array(n); mBuf = new Uint8Array(n);
    }

    function syncSize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const cssW = Math.max(1, Math.round((rect && rect.width) || (typeof window !== "undefined" ? window.innerWidth : width)));
      const cssH = Math.max(1, Math.round((rect && rect.height) || (typeof window !== "undefined" ? window.innerHeight : height)));
      const rawDpr = (typeof window !== "undefined" && window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const mob = cssW < 768;
      dpr = Math.min(rawDpr, mob ? MAX_DPR_MOBILE : MAX_DPR_DESKTOP);
      if (mob !== isMobile) {
        isMobile = mob;
        geo = buildPresetGeometry(presetId, isMobile, wrapOverride);
      }
      width = cssW; height = cssH;
      const tw = Math.round(cssW * dpr), th = Math.round(cssH * dpr);
      if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
    }

    let resizeObserver = null;
    function onWindowResize() { syncSize(); }
    if (typeof window !== "undefined" && canvas) {
      syncSize();
      if (typeof window.addEventListener === "function") window.addEventListener("resize", onWindowResize, { passive: true });
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => syncSize());
        try { resizeObserver.observe(canvas); } catch (_) {}
      }
    }

    function pickChar(matId, col, row) {
      const stream = tokens[matId];
      if (!stream || stream.length === 0) return " ";
      return stream[(col + row * 5) % stream.length];
    }

    function renderFrame(targetCtx, w, h, frameOpts) {
      if (!targetCtx || w <= 0 || h <= 0) return 0;
      const fo = frameOpts || {};
      const t = fo.time !== undefined ? fo.time : simTime;
      const localDpr = fo.dpr !== undefined ? fo.dpr : 1;
      const mob = fo.isMobile !== undefined ? fo.isMobile : w < 768;
      const gridSpec = mob ? GRID_MOBILE : GRID_DESKTOP;

      // High-Density Micro-ASCII cell pitch: 4.5x6 desktop, 5x6.5 mobile (scaled cleanly for HD exports)
      const exportMul = fo.cellScale || (w > 1600 ? 1.35 : 1.0);
      const cellW = fo.cellW || (gridSpec.cellW * exportMul);
      const cellH = fo.cellH || (gridSpec.cellH * exportMul);
      const fontSize = fo.fontSize || (gridSpec.fontSize * exportMul);

      const cols = Math.max(32, Math.floor(w / cellW));
      const rows = Math.max(32, Math.floor(h / cellH));
      ensureBuffers(cols, rows);
      zBuf.fill(-1e9); rBuf.fill(0); gBuf.fill(0); bBuf.fill(0); glBuf.fill(0); mBuf.fill(0);

      const cx = fo.cx !== undefined ? fo.cx : w * 0.5;
      const cy = fo.cy !== undefined ? fo.cy : (mob ? h * 0.42 : h * 0.48);

      // Background + Radial Ambient Aura Glow centered on bouquet (cx, cy)
      targetCtx.save();
      if (localDpr !== 1 && targetCtx.setTransform) targetCtx.setTransform(localDpr, 0, 0, localDpr, 0, 0);
      targetCtx.globalCompositeOperation = "source-over";
      targetCtx.fillStyle = preset.bgOuter;
      targetCtx.fillRect(0, 0, w, h);
      if (targetCtx.createRadialGradient) {
        const breath = 0.94 + 0.08 * Math.sin(t * 1.45);
        const auraR = Math.min(w, h) * 0.68 * breath;
        const g = targetCtx.createRadialGradient(cx, cy - h * 0.04, 0, cx, cy - h * 0.04, auraR);
        const [ar, ag, ab] = preset.auraColor;
        g.addColorStop(0.0, `rgba(${ar},${ag},${ab},0.22)`);
        g.addColorStop(0.38, preset.bgInner);
        g.addColorStop(1.0, preset.bgOuter);
        targetCtx.fillStyle = g;
        targetCtx.fillRect(0, 0, w, h);
      }

      // Rotation & Perspective Projection
      const yaw = fo.yaw !== undefined ? fo.yaw : (autoYaw + userYaw);
      const pit = fo.pitch !== undefined ? fo.pitch : pitch;
      const roll = Math.sin(t * 1.05) * 0.032 * smoothstep(0.9, 2.8, t);
      buildRotMatrix(pit, yaw, roll, rotM);
      const m0 = rotM[0], m1 = rotM[1], m2 = rotM[2];
      const m3 = rotM[3], m4 = rotM[4], m5 = rotM[5];
      const m6 = rotM[6], m7 = rotM[7], m8 = rotM[8];

      const camDist = 6.2 / clamp(fo.zoom !== undefined ? fo.zoom : zoom, 0.58, 1.9);
      const fitScale = Math.min(w / 5.2, h / 5.6);
      const fov = fitScale * (camDist * 0.88);

      const stemGrow = smoothstep(0.0, 1.2, t);
      const wrapGrow = smoothstep(0.5, 2.0, t);
      const bloomGrow = smoothstep(1.0, 3.3, t);
      const sparkAwake = smoothstep(1.6, 3.6, t);
      const breathGlow = 0.94 + 0.12 * Math.sin(t * 1.85);
      const L = norm3(preset.light[0], preset.light[1], preset.light[2]);
      const sapWaveY = 1.9 - ((t * 0.85) % 4.0);

      // Project & Z-buffer static multi-bloom bouquet cloud with per-petal nook shadow & 7-band mid-tone gradation
      const cloud = geo.cloud;
      const pts = cloud.pts, nrm = cloud.nrm, col = cloud.col, mat = cloud.mat, rimA = cloud.rim, glA = cloud.glow, phA = cloud.phase, nkA = cloud.nook;
      for (let i = 0; i < cloud.count; i++) {
        const mt = mat[i], ph = phA[i];
        let gate = 1;
        if (mt === MAT.STEM || mt === MAT.LEAF) gate = stemGrow;
        else if (mt === MAT.PAPER || mt === MAT.RIBBON) gate = wrapGrow;
        else if (mt === MAT.PETAL || mt === MAT.DISC) gate = bloomGrow;
        else gate = sparkAwake;
        if (gate <= 0.01 || ph > gate * 1.15) continue;

        const i3 = i * 3;
        let x = pts[i3], y = pts[i3 + 1], z = pts[i3 + 2];
        if ((mt === MAT.PETAL || mt === MAT.DISC) && bloomGrow < 1) {
          const open = 0.36 + 0.64 * bloomGrow;
          x *= open; z *= open;
        }
        const swayW = clamp((1.0 - y) * 0.36, 0, 1);
        x += Math.sin(t * 1.32 + y * 0.88) * 0.048 * swayW;

        const rx = x * m0 + y * m3 + z * m6;
        const ry = x * m1 + y * m4 + z * m7;
        const rz = x * m2 + y * m5 + z * m8;
        const denom = camDist + rz;
        if (denom <= 0.45) continue;
        const sc = fov / denom;
        const ci = Math.floor((cx + rx * sc) / cellW);
        const ri = Math.floor((cy + ry * sc) / cellH);
        if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) continue;

        const idx = ri * cols + ci;
        const depth = -rz;
        if (depth <= zBuf[idx]) continue;

        const nx = nrm[i3] * m0 + nrm[i3 + 1] * m3 + nrm[i3 + 2] * m6;
        const ny = nrm[i3] * m1 + nrm[i3 + 1] * m4 + nrm[i3 + 2] * m7;
        const nz = nrm[i3] * m2 + nrm[i3 + 1] * m5 + nrm[i3 + 2] * m8;

        const ndl = nx * L[0] + ny * L[1] + nz * L[2];
        const wrapDiff = clamp((ndl + 0.30) / 1.30, 0, 1);
        // 7-step quantized mid-tone gradation prevents muddy blending between overlapping petals
        const toneBand = Math.round(wrapDiff * 6) / 6;
        const fresnel = Math.pow(1 - Math.abs(nz), 2.35);
        const sharpRim = smoothstep(0.42, 0.92, rimA[i]) * (0.28 + 0.92 * fresnel);
        const nook = nkA ? nkA[i] : 0.85;
        const sap = Math.exp(-Math.pow((y - sapWaveY) / 0.36, 2)) * (mt === MAT.STEM ? 0.44 : mt === MAT.PETAL ? 0.16 : 0.06);
        const shade = ((0.18 + 0.84 * toneBand) * nook + 0.64 * sharpRim + sap) * breathGlow;

        zBuf[idx] = depth;
        rBuf[idx] = exposeChannel((col[i3] * shade + sharpRim * preset.bloomTint[0] * 0.28 + sap * preset.bloomTint[0] * 0.18) * 1.22);
        gBuf[idx] = exposeChannel((col[i3 + 1] * shade + sharpRim * preset.bloomTint[1] * 0.28 + sap * preset.bloomTint[1] * 0.18) * 1.22);
        bBuf[idx] = exposeChannel((col[i3 + 2] * shade + sharpRim * preset.bloomTint[2] * 0.28 + sap * preset.bloomTint[2] * 0.18) * 1.22);
        // Restrict neon bloom strictly to bright rims, ridges & glowing cores (anti-blob)
        glBuf[idx] = (sharpRim * 0.86 + (glA[i] > 0.52 ? glA[i] * 0.72 : 0) + sap * 0.40) * breathGlow;
        mBuf[idx] = mt;
      }

      // Live atmospheric elements: flapping symmetrical ASCII butterflies, falling petals, scent & snowfall
      const fx = geo.fx;
      const plotWorld = (wx, wy, wz, r, g, b, gl, mt, force) => {
        const rx = wx * m0 + wy * m3 + wz * m6;
        const ry = wx * m1 + wy * m4 + wz * m7;
        const rz = wx * m2 + wy * m5 + wz * m8;
        const denom = camDist + rz;
        if (denom <= 0.45) return;
        const sc = fov / denom;
        const ci = Math.floor((cx + rx * sc) / cellW);
        const ri = Math.floor((cy + ry * sc) / cellH);
        if (ci < 0 || ci >= cols || ri < 0 || ri >= rows) return;
        const idx = ri * cols + ci;
        if (!force && mBuf[idx] !== MAT.NONE && -rz <= zBuf[idx] - 0.15) return;
        zBuf[idx] = -rz;
        rBuf[idx] = r; gBuf[idx] = g; bBuf[idx] = b; glBuf[idx] = gl; mBuf[idx] = mt;
      };

      const activeFx = fxOverride ? Object.assign({}, preset.fx, fxOverride) : (preset.fx || {});

      if (sparkAwake > 0.08) {
        // Flapping symmetrical 3D ASCII butterflies (butterfly_blossoms.py or Holiday FX override)
        const bList = fx.butterflies.length > 0 ? fx.butterflies : (activeFx.butterflies ? [
          { cx: -0.95, cy: -0.95, cz: 0.4, orbitR: 0.38, orbitSpd: 0.68, flapSpd: 8.2, phase: 0.0, size: 0.95, warm: true },
          { cx: 1.05,  cy: -0.55, cz: 0.2, orbitR: 0.42, orbitSpd: 0.58, flapSpd: 7.4, phase: 2.1, size: 0.88, warm: false },
          { cx: 0.15,  cy: -1.45, cz: 0.5, orbitR: 0.36, orbitSpd: 0.72, flapSpd: 9.0, phase: 4.0, size: 0.84, warm: true },
        ] : []);
        for (let bi = 0; bi < bList.length; bi++) {
          const B = bList[bi];
          const bx = B.cx + Math.cos(t * B.orbitSpd + B.phase) * B.orbitR;
          const by = B.cy + Math.sin(t * B.orbitSpd * 1.5 + B.phase) * 0.16;
          const bz = B.cz + Math.sin(t * B.orbitSpd + B.phase) * B.orbitR * 0.7;
          const flap = 0.25 + 0.85 * Math.abs(Math.sin(t * B.flapSpd + B.phase));
          const wc = B.warm ? [1.0, 0.84, 0.62] : [0.84, 0.88, 1.0];
          plotWorld(bx, by, bz, 0.9, 0.72, 0.45, 0.75, MAT.WING, true);
          for (const side of [-1, 1]) {
            for (const [wu, wv] of [[0.08, -0.06], [0.15, -0.10], [0.22, -0.13], [0.14, -0.02], [0.21, -0.03], [0.09, 0.05], [0.15, 0.08]]) {
              const wx = bx + side * wu * B.size * flap;
              const wy = by + wv * B.size;
              const wz = bz + Math.abs(wu) * B.size * (1 - flap) * 0.8;
              plotWorld(wx, wy, wz, wc[0], wc[1], wc[2], 0.86, MAT.WING, true);
            }
          }
        }
        // Falling drifting petals
        const pCol = activeFx.petalCol || [255, 190, 205];
        if (fx.petals.length > 0 || activeFx.petals) {
          const pCount = fx.petals.length > 0 ? fx.petals.length : (mob ? 10 : 16);
          for (let i = 0; i < pCount; i++) {
            const P = fx.petals[i] || { x: Math.sin(i * 2.1) * 1.7, y: -1.8 + (i / pCount) * 3.6, z: Math.cos(i * 1.7) * 1.1, speed: 0.18 + (i % 4) * 0.04, drift: 0.28, phase: i * 1.1 };
            const py = ((P.y + t * P.speed + 2.0) % 4.0) - 2.0;
            const px = P.x + Math.sin(t * 0.9 + P.phase) * P.drift;
            const pz = P.z + Math.cos(t * 0.7 + P.phase) * 0.25;
            const a = 0.65 + 0.35 * Math.sin(t * 2.2 + P.phase);
            plotWorld(px, py, pz, (pCol[0] / 255) * a, (pCol[1] / 255) * a, (pCol[2] / 255) * a, 0.62 * a, MAT.PETAL, false);
            plotWorld(px + 0.04, py + 0.02, pz, (pCol[0] / 255) * a, (pCol[1] / 255) * a, (pCol[2] / 255) * a, 0.56 * a, MAT.PETAL, false);
          }
        }
        // Rising scent motes / snowfall glints
        const isSnow = Boolean(activeFx.snow);
        for (let i = 0; i < fx.scent.length; i++) {
          const S = fx.scent[i];
          const sy = isSnow
            ? (((S.y + t * S.speed * 1.45 + 2.2) % 4.2) - 2.1)
            : (((S.y - t * S.speed + 2.2) % 3.8 + 3.8) % 3.8 - 2.0);
          const sx = S.x + Math.sin(t * 0.9 + S.phase) * S.sway;
          const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + S.phase))) * sparkAwake;
          const colS = isSnow ? [0.92, 0.96, 1.0] : [preset.scentColor[0] / 255, preset.scentColor[1] / 255, preset.scentColor[2] / 255];
          plotWorld(sx, sy, S.z, colS[0] * a, colS[1] * a, colS[2] * a, 0.62 * a, isSnow ? MAT.SPARK : MAT.SCENT, false);
        }
      }

      // Crisp Thin Multi-Pass Bloom (anti-blob): blur(5px), globalAlpha = 0.35, high luminance threshold >= 0.48
      const drawBloomPass = (off, offCtx, scaleDiv, blurPx, alpha) => {
        if (!off || !offCtx) return;
        const bw = Math.max(24, Math.floor(w / scaleDiv));
        const bh = Math.max(24, Math.floor(h / scaleDiv));
        if (off.width !== bw || off.height !== bh) { off.width = bw; off.height = bh; }
        offCtx.clearRect(0, 0, bw, bh);
        const sxR = bw / w, syR = bh / h;
        const dot = Math.max(1.1, cellW * sxR * 1.08);
        for (let ri = 0; ri < rows; ri++) {
          const base = ri * cols, py = (ri + 0.5) * cellH * syR;
          for (let ci = 0; ci < cols; ci++) {
            const idx = base + ci;
            if (mBuf[idx] === MAT.NONE || glBuf[idx] < 0.48) continue;
            const rr = Math.min(255, Math.round(rBuf[idx] * 255));
            const gg = Math.min(255, Math.round(gBuf[idx] * 255));
            const bb = Math.min(255, Math.round(bBuf[idx] * 255));
            offCtx.fillStyle = `rgba(${rr},${gg},${bb},${clamp(glBuf[idx] * 0.58, 0.08, 0.80).toFixed(2)})`;
            offCtx.fillRect((ci + 0.5) * cellW * sxR - dot * 0.5, py - dot * 0.5, dot, dot);
          }
        }
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = alpha;
        targetCtx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in targetCtx) targetCtx.imageSmoothingQuality = "high";
        if ("filter" in targetCtx) { try { targetCtx.filter = `blur(${blurPx}px)`; } catch (_) {} }
        targetCtx.drawImage(off, 0, 0, w, h);
        targetCtx.restore();
      };

      if (canOffscreen) {
        drawBloomPass(bloomA, bloomACtx, 2.5, 5, 0.35);
      }

      // 100% Sharp Micro-ASCII Foreground Character Pass (font-weight 500, filter = none)
      targetCtx.font = `500 ${fontSize.toFixed(1)}px "JetBrains Mono", "Fira Code", Consolas, monospace`;
      targetCtx.textBaseline = "middle";
      targetCtx.textAlign = "center";
      targetCtx.globalCompositeOperation = "source-over";
      if ("filter" in targetCtx) { try { targetCtx.filter = "none"; } catch (_) {} }

      let lit = 0;
      const recordedSamples = fo.collectSamples ? [] : null;
      for (let ri = 0; ri < rows; ri++) {
        const base = ri * cols, py = (ri + 0.5) * cellH;
        for (let ci = 0; ci < cols; ci++) {
          const idx = base + ci, mt = mBuf[idx];
          if (mt === MAT.NONE) continue;
          const rr = Math.min(255, Math.round(rBuf[idx] * 255));
          const gg = Math.min(255, Math.round(gBuf[idx] * 255));
          const bb = Math.min(255, Math.round(bBuf[idx] * 255));
          if (rr + gg + bb < 22) continue;
          const ch = pickChar(mt, ci, ri);
          if (ch === " ") continue;
          targetCtx.fillStyle = getRgbStr(rr, gg, bb);
          targetCtx.fillText(ch, (ci + 0.5) * cellW, py);
          lit++;
          if (recordedSamples && recordedSamples.length < 4000) recordedSamples.push(ch);
        }
      }

      // Twinkling 4-Point Stars & Starlight Comets
      if (sparkAwake > 0.12) {
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        const spkStr = `rgb(${preset.sparkColor[0]},${preset.sparkColor[1]},${preset.sparkColor[2]})`;
        for (let i = 0; i < fx.sparkles.length; i++) {
          const S = fx.sparkles[i];
          const p = Math.pow(0.5 + 0.5 * Math.sin(t * S.speed + S.phase), 3.4) * sparkAwake;
          if (p < 0.28) continue;
          const rx = S.x * m0 + S.y * m3 + S.z * m6;
          const ry = S.x * m1 + S.y * m4 + S.z * m7;
          const rz = S.x * m2 + S.y * m5 + S.z * m8;
          const denom = camDist + rz;
          if (denom <= 0.6) continue;
          const sc = fov / denom;
          const px = cx + rx * sc, py = cy + ry * sc;
          const arm = (4.5 + 8.5 * p) * S.size * (mob ? 0.72 : 1.0);
          targetCtx.globalAlpha = clamp(p * 0.80, 0, 0.86);
          targetCtx.strokeStyle = spkStr;
          targetCtx.lineWidth = 1.2;
          targetCtx.beginPath();
          targetCtx.moveTo(px - arm, py); targetCtx.lineTo(px + arm, py);
          targetCtx.moveTo(px, py - arm); targetCtx.lineTo(px, py + arm);
          targetCtx.stroke();
        }
        // Subtle shooting starlight comet for comet themes
        if (activeFx.comets) {
          const ct = (t * 0.26) % 1;
          if (ct < 0.42) {
            const k = ct / 0.42;
            const cpx = cx + (k - 0.5) * w * 0.85;
            const cpy = h * (0.14 + k * 0.28);
            targetCtx.globalAlpha = Math.sin(k * Math.PI) * 0.58;
            targetCtx.strokeStyle = spkStr;
            targetCtx.lineWidth = 1.6;
            targetCtx.beginPath();
            targetCtx.moveTo(cpx, cpy);
            targetCtx.lineTo(cpx - 68, cpy - 28);
            targetCtx.stroke();
          }
        }
        // Holiday FX: Crescent Moon (Idul Fitri / Lebaran)
        if (activeFx.crescent) {
          const mx = cx + Math.min(w, h) * 0.24, my = h * 0.16, mr = Math.min(w, h) * 0.048;
          targetCtx.save();
          targetCtx.globalCompositeOperation = "lighter";
          targetCtx.fillStyle = "rgba(255, 240, 198, 0.88)";
          targetCtx.beginPath(); targetCtx.arc(mx, my, mr, 0, TAU); targetCtx.fill();
          targetCtx.globalCompositeOperation = "source-over";
          targetCtx.fillStyle = preset.bgOuter;
          targetCtx.beginPath(); targetCtx.arc(mx + mr * 0.36, my - mr * 0.18, mr * 0.84, 0, TAU); targetCtx.fill();
          targetCtx.restore();
        }
        // Holiday FX: Floating Crimson-Gold Lanterns (Imlek / Valentine)
        if (activeFx.lanterns) {
          for (let li = 0; li < 6; li++) {
            const lx = cx + Math.sin(li * 1.9 + t * 0.22) * (w * 0.32);
            const ly = h - (((t * 28 + li * 165) % (h + 120)) - 60);
            const lr = Math.max(8, Math.min(w, h) * 0.016);
            targetCtx.globalAlpha = 0.62;
            targetCtx.fillStyle = "rgba(255, 118, 64, 0.88)";
            targetCtx.beginPath();
            if (targetCtx.ellipse) targetCtx.ellipse(lx, ly, lr * 0.82, lr * 1.05, 0, 0, TAU);
            else targetCtx.arc(lx, ly, lr, 0, TAU);
            targetCtx.fill();
            targetCtx.fillStyle = "rgba(255, 224, 128, 0.92)";
            targetCtx.fillRect(lx - lr * 0.35, ly + lr * 0.95, lr * 0.7, 3);
          }
        }
        // Holiday FX: Neon Gold & Crimson Fireworks (Tahun Baru)
        if (activeFx.fireworks) {
          for (let fi = 0; fi < 2; fi++) {
            const phase = ((t * 0.55 + fi * 0.5) % 1);
            const fxX = cx + (fi === 0 ? -1 : 1) * Math.min(w, h) * 0.24;
            const fxY = h * (0.18 + fi * 0.08);
            const rad = phase * Math.min(w, h) * 0.14;
            targetCtx.globalAlpha = (1 - phase) * 0.78;
            targetCtx.strokeStyle = fi === 0 ? "#ffd97d" : "#ff6b9e";
            targetCtx.lineWidth = 1.6;
            for (let k = 0; k < 12; k++) {
              const ka = (TAU * k) / 12;
              targetCtx.beginPath();
              targetCtx.moveTo(fxX + Math.cos(ka) * rad * 0.65, fxY + Math.sin(ka) * rad * 0.65);
              targetCtx.lineTo(fxX + Math.cos(ka) * rad, fxY + Math.sin(ka) * rad);
              targetCtx.stroke();
            }
          }
        }
        targetCtx.restore();
      }

      if (fo.overlayCard) drawExportCardOverlay(targetCtx, w, h, fo.overlayCard);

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

      // Editorial top watermark placed inside 9:16 social safe zone
      const topSafeY = isTall ? Math.round(h * 0.095) : pad * 1.15;
      g.save();
      g.textAlign = "center";
      g.fillStyle = "rgba(248, 236, 238, 0.90)";
      g.font = `italic 500 ${Math.round(w * (isTall ? 0.044 : 0.026))}px "Cormorant Garamond", Georgia, serif`;
      g.fillText("Florist Odyssia", w * 0.5, topSafeY);
      g.fillStyle = preset.accentHex;
      g.globalAlpha = 0.88;
      g.font = `500 ${Math.round(w * (isTall ? 0.017 : 0.010))}px "JetBrains Mono", Consolas, monospace`;
      g.fillText(`MAISON DE SANG · ${preset.name.toUpperCase()}`, w * 0.5, topSafeY + Math.round(w * (isTall ? 0.032 : 0.018)));
      g.restore();

      if (!card.includeCard) return;
      // Bottom glass dedication card strictly inside Reels/TikTok 9:16 safe zone (ends at ~86.5% height)
      const cardH = Math.round(h * (isTall ? 0.195 : 0.24));
      const cardY = isTall ? Math.round(h * 0.67) : (h - cardH - Math.round(h * 0.045));
      const cardW = w - pad * 2;
      g.save();
      g.fillStyle = "rgba(14, 5, 10, 0.78)";
      g.strokeStyle = preset.accentHex;
      g.lineWidth = Math.max(1.5, w * 0.002);
      g.beginPath();
      const rr = Math.round(w * 0.028);
      if (g.roundRect) g.roundRect(pad, cardY, cardW, cardH, rr); else g.rect(pad, cardY, cardW, cardH);
      g.fill(); g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = 1;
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
        const words = msg.split(/\s+/), lines = [];
        let cur = "";
        for (let i = 0; i < words.length; i++) {
          const test = cur ? `${cur} ${words[i]}` : words[i];
          if (g.measureText(test).width > maxLineW && cur) { lines.push(cur); cur = words[i]; if (lines.length >= 3) break; }
          else cur = test;
        }
        if (cur && lines.length < 3) lines.push(cur);
        const startY = cardY + cardH * (snd ? 0.62 : 0.52);
        for (let i = 0; i < lines.length; i++) g.fillText(lines[i], w * 0.5, startY + i * (msgSize * 1.42));
      }
      g.fillStyle = "rgba(200, 178, 184, 0.72)";
      g.font = `400 ${Math.round(w * (isTall ? 0.017 : 0.010))}px "JetBrains Mono", Consolas, monospace`;
      g.fillText("floristodyssia.vercel.app", w * 0.5, cardY + cardH - Math.round(cardH * 0.09));
      if (card.signature && typeof card.drawSigFn === "function") {
        card.drawSigFn(g, card.signature, w * 0.5 - cardW * 0.16, cardY + cardH - Math.round(cardH * 0.26), cardW * 0.32, Math.round(cardH * 0.14));
      }
      g.restore();
    }

    function capturePhotoDataUrl(capOpts) {
      if (!canOffscreen) return "";
      const co = capOpts || {};
      const cw = co.width || 1080, ch = co.height || 1920;
      const off = document.createElement("canvas");
      off.width = cw; off.height = ch;
      const og = off.getContext("2d", { alpha: false });
      renderFrame(og, cw, ch, {
        time: Math.max(simTime, 4.4),
        isMobile: false,
        cellScale: 1.55,
        cy: co.includeCard ? ch * 0.43 : ch * 0.48,
        overlayCard: co.includeWatermark === false && !co.includeCard ? null : {
          includeCard: co.includeCard !== false,
          recipient: co.recipient !== undefined ? co.recipient : personal.recipient,
          sender: co.sender !== undefined ? co.sender : personal.sender,
          message: co.message !== undefined ? co.message : personal.message,
          signature: co.signature || "",
          drawSigFn: co.drawSigFn || null,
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
        velYaw *= damp; velPitch *= damp;
      }
      if (ctx) renderFrame(ctx, width, height, { dpr, isMobile });
      if (typeof opts.onFrame === "function") opts.onFrame({ time: simTime, fps: fpsSmooth, charsLit: lastCharsLit });
      if (typeof requestAnimationFrame === "function") rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (running || destroyed) return;
      running = true;
      lastMs = typeof performance !== "undefined" ? performance.now() : 0;
      if (typeof requestAnimationFrame === "function") rafId = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (rafId !== null && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
      rafId = null;
    }
    function destroy() {
      destroyed = true; stop();
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") window.removeEventListener("resize", onWindowResize);
      if (resizeObserver) { try { resizeObserver.disconnect(); } catch (_) {} resizeObserver = null; }
      if (bloomA) { bloomA.width = 0; bloomA.height = 0; }
      if (bloomB) { bloomB.width = 0; bloomB.height = 0; }
      rgbCache.clear();
    }
    function setPreset(nextId) {
      const resolved = mapFlowerToAsciiPreset(nextId);
      if (resolved === presetId && geo) return preset;
      presetId = resolved; preset = getPreset(presetId);
      tokens = buildSemanticTokens(preset, personal);
      geo = buildPresetGeometry(presetId, isMobile, wrapOverride);
      return preset;
    }
    function setWrapStyle(nextWrap) {
      const map = { frosted: "cellophane", lace_tulle: "cellophane", vintage_kraft: "newspaper", obsidian_gold: "pleated", velvet_maroon: "pleated", blush_silk: "pleated", winter: "winter", none: "none", cellophane: "cellophane", newspaper: "newspaper", pleated: "pleated" };
      const resolved = map[nextWrap] || null;
      if (resolved === wrapOverride) return;
      wrapOverride = resolved;
      geo = buildPresetGeometry(presetId, isMobile, wrapOverride);
    }
    function setPersonalText(np) {
      if (!np) return;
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
    function zoomBy(delta) { zoom = clamp(zoom + delta, 0.62, 1.85); return zoom; }
    function resetCamera() { autoYaw = 0; userYaw = 0; pitch = 0.12; zoom = 1.0; velYaw = 0; velPitch = 0; }
    function setAutoOrbit(enabled) { autoOrbit = Boolean(enabled); }
    function replayIntro() { simTime = 0; }
    function setFxOverride(nextFx) {
      fxOverride = nextFx && typeof nextFx === "object" ? { ...nextFx } : null;
    }
    function getStats() {
      return { presetId, preset, charsLit: lastCharsLit, fps: Math.round(fpsSmooth), bloomPct: Math.round(smoothstep(1.0, 3.3, simTime) * 100), pointCount: geo.cloud.count, grid: isMobile ? GRID_MOBILE : GRID_DESKTOP, isRunning: running, isDestroyed: destroyed, fxOverride };
    }

    return {
      start, stop, destroy, setPreset, setWrapStyle, setFxOverride, setPersonalText, setCamera, nudgeCamera, zoomBy, resetCamera, setAutoOrbit, replayIntro, renderFrame, capturePhotoDataUrl, getStats,
      getTokenStreams: () => ({ ...tokens }),
    };
  }

  return {
    MAT, GOLDEN_ANGLE, GRID_DESKTOP, GRID_MOBILE, PRESETS, getPreset, mapFlowerToAsciiPreset, create,
  };
});
