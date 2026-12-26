/**
 * Florist Odyssia — Micro-ASCII 2-Stage Sub-Cell 3x5 Painter Engine
 * Mirrors the exact 2-stage `Painter` pipeline from ALL 14 reference Python scripts in aset/:
 *   Stage 1: High-res 3x5 sub-cell shading buffer (cols*3 x rows*5) with depth buffer,
 *            fold/nook ambient occlusion, Fresnel rim light, pleated cone wrap, satin bow,
 *            plus 3-Radius Multi-Scale Separable Box Bloom (BLOOM_SCALE=4, r=1/3/8, t=0.40).
 *   Stage 2: Smart ASCII cell conversion — Edge Contour Matching (42 directional EDGE_CHARS
 *            against 3x5 luminance vectors), Semantic Word Fill per material (plus custom
 *            recipient/message text), and Dual-Tone Cell Fill (CELL_FILL = 0.65).
 *
 * 13 complete presets covering all 10 named collections + 3 botanical favorites:
 *   1. starlit_roses.py        -> rose         (Starlit Roses)
 *   2. peony_bouquet.py        -> peony        (Peony Bouquet)
 *   3. moonlit_sakura.py       -> sakura       (Sakura Moon)
 *   4. opal_tulips.py          -> tulip        (Opal Tulips)
 *   5. lily_of_the_valley.py   -> lily         (Lily of the Valley)
 *   6. lavender_bouquet (1).py -> lavender     (Lavender Mist)
 *   7. luminous_peonies.py     -> silk_peony   (Silk Peonies)
 *   8. glowing_lilies.py       -> glowing_lily (Lily Copper)
 *   9. ribbon_heart.py         -> ribbon_heart (Neon Heart)
 *  10. kokina_bouquet.py       -> kokina       (Winter Kokina)
 *  11. sunflower_bouquet.py    -> sunflower    (Golden Sunflower)
 *  12. butterfly_blossoms.py   -> butterfly    (Butterfly Blossoms)
 *  13. daisy_bouquet.py        -> daisy        (Sunlit Daisy)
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
  const MAX_DPR_MOBILE = 2.5;

  // Painter 3x5 Sub-Cell Constants (mirrored from aset/*.py)
  const CELL_SAMPLES_X = 3;
  const CELL_SAMPLES_Y = 5;
  const SUB_COUNT = CELL_SAMPLES_X * CELL_SAMPLES_Y; // 15
  const CELL_FILL = 0.65;
  const LINE_HEIGHT = 0.90;
  const DARKEST_LETTER = 0.032;

  const EDGE_CHARS = "/\\|_-=()[]<>^v~'`\",.:;+*LJTYV7rjilcoxzbdpq"; // 42 glyphs
  const EDGE_CONTRAST = 0.08;
  const EDGE_SHARE = 0.28;
  const EDGE_FILL = 0.35;
  const EDGE_LIGHT = 1.12;

  const BLOOM_SCALE = 4;
  const BLOOM_RADII = [1, 3, 8];
  const BLOOM_GAINS = [0.22, 0.18, 0.14];
  const BLOOM_THRESHOLD = 0.40;
  const BLOOM_CEILING = 1.0;
  const GLOW_TINT = 0.25;

  const LUMA_R = 0.30;
  const LUMA_G = 0.59;
  const LUMA_B = 0.11;

  // 3-Tier Ultra-Sharp HD Quality Presets with automatic FPS step-down
  const QUALITY_TIERS = {
    ultra: {
      id: "ultra",
      desktop: { cellW: 5.0, cellH: 6.4, fontSize: 6.6 },
      mobile: { cellW: 5.4, cellH: 6.8, fontSize: 6.8 },
      bloomScale: 3,
      mobileGeo: false,
    },
    high: {
      id: "high",
      desktop: { cellW: 5.6, cellH: 7.2, fontSize: 7.2 },
      mobile: { cellW: 6.0, cellH: 7.6, fontSize: 7.4 },
      bloomScale: 4,
      mobileGeo: true,
    },
    balanced: {
      id: "balanced",
      desktop: { cellW: 6.6, cellH: 8.4, fontSize: 8.0 },
      mobile: { cellW: 6.8, cellH: 8.6, fontSize: 8.0 },
      bloomScale: 5,
      mobileGeo: true,
    },
  };
  const QUALITY_ORDER = ["ultra", "high", "balanced"];

  const COMPOSITION_SCALES = {
    petite: 0.86,
    signature: 1.0,
    grand: 1.12,
  };

  // Default calibrated monospace grid references
  const GRID_DESKTOP = QUALITY_TIERS.high.desktop;
  const GRID_MOBILE = QUALITY_TIERS.high.mobile;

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

  // -------------------------------------------------------------------------
  // 13 Complete Botanical Presets (all 10 named collections + 3 favorites)
  // -------------------------------------------------------------------------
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
      id: "peony",
      name: "Peony Bouquet",
      shortName: "Peony",
      emoji: "🌸",
      subtitle: "Ruffled Crimson, Coral & Blush Peonies",
      petalWord: "peonypetalbloomblush",
      paperWord: "blushpaper[]wrap=",
      ribbonWord: "ribbonsatinbow{}",
      leafWord: "blossomleaf;",
      discWord: "blossom",
      wrapStyle: "pleated",
      wrapColors: [[0.52, 0.28, 0.32], [0.98, 0.78, 0.76]],
      ribbonColors: [[0.47, 0.15, 0.28], [0.89, 0.43, 0.60], [1.0, 0.67, 0.78]],
      accentHex: "#ff7a8a",
      accentSoft: "rgba(255, 122, 138, 0.24)",
      bloomTint: [1.0, 0.68, 0.72],
      auraColor: [238, 92, 112],
      bgInner: "#1d070e",
      bgOuter: "#050205",
      light: [-0.42, -0.76, 0.50],
      sparkColor: [255, 236, 230],
      scentColor: [255, 184, 194],
      fx: { petals: true, petalCol: [255, 164, 160], comets: true },
    },
    {
      id: "silk_peony",
      name: "Silk Peonies",
      shortName: "Silk Peony",
      emoji: "🌺",
      subtitle: "3 Luminous Silk Peonies & Light Threads",
      petalWord: "peonylightsilk",
      paperWord: "silkveilmist",
      ribbonWord: "lightthread~",
      leafWord: "mistleaf;stem()",
      discWord: "corelight",
      wrapStyle: "none",
      wrapColors: [[0.46, 0.18, 0.32], [1.0, 0.80, 0.88]],
      ribbonColors: [[0.58, 0.20, 0.42], [0.98, 0.54, 0.74], [1.0, 0.86, 0.92]],
      accentHex: "#ff86b8",
      accentSoft: "rgba(255, 134, 184, 0.24)",
      bloomTint: [1.0, 0.66, 0.86],
      auraColor: [250, 108, 150],
      bgInner: "#1f0614",
      bgOuter: "#040104",
      light: [-0.38, -0.68, 0.62],
      sparkColor: [255, 224, 238],
      scentColor: [255, 178, 200],
      fx: { petals: true, petalCol: [255, 178, 200], scent: true, comets: true },
    },
    {
      id: "sakura",
      name: "Sakura Moon",
      shortName: "Sakura",
      emoji: "🌸",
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
      id: "lavender",
      name: "Lavender Mist",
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
      id: "glowing_lily",
      name: "Lily Copper",
      shortName: "Lily Copper",
      emoji: "✨",
      subtitle: "Radiant Rose-Copper Lilies & Fibers",
      petalWord: "lilycopperpetal",
      paperWord: "cellophanewrap=",
      ribbonWord: "ribbonsatin",
      leafWord: "leaf;fiber~",
      discWord: "anther",
      wrapStyle: "cellophane",
      wrapColors: [[0.46, 0.24, 0.42], [0.98, 0.80, 0.88]],
      ribbonColors: [[0.58, 0.20, 0.38], [0.94, 0.50, 0.68], [1.0, 0.88, 0.92]],
      accentHex: "#f088b6",
      accentSoft: "rgba(240, 136, 182, 0.24)",
      bloomTint: [1.0, 0.72, 0.84],
      auraColor: [240, 136, 182],
      bgInner: "#1a0814",
      bgOuter: "#040203",
      light: [-0.48, -0.62, 0.62],
      sparkColor: [255, 250, 255],
      scentColor: [218, 110, 132],
      fx: { comets: true, scent: true },
    },
    {
      id: "ribbon_heart",
      name: "Neon Heart",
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
      silk_peonies: "silk_peony",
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
      sacred_lotus: "silk_peony",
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
  // Math, Color Exposure, & Deterministic RNG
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
    const pParts = [preset.petalWord, "bloom", "petal"];
    if (rec) pParts.splice(1, 0, rec);
    if (msg && msg.length <= 22) pParts.push(msg.replace(/\s+/g, "_"));
    else if (rec) pParts.push(rec);

    const petalStream = pParts.join("·");
    return {
      [MAT.NONE]: " ",
      [MAT.PETAL]: petalStream,
      [MAT.STEM]: "stem~grow",
      [MAT.LEAF]: preset.leafWord || "leaf~stem",
      [MAT.PAPER]: preset.paperWord || "paper[]wrap",
      [MAT.RIBBON]: preset.ribbonWord || "ribbon()",
      [MAT.SPARK]: "*+·✦",
      [MAT.SCENT]: "mist~·",
      [MAT.DISC]: preset.discWord || "core*o:",
      [MAT.WING]: "wing✦~",
    };
  }

  // -------------------------------------------------------------------------
  // Edge Contour Matching Templates (3x5 mean-centered normalized vectors)
  // -------------------------------------------------------------------------
  // Deterministic 3x5 fallback glyph masks for headless Node VM / non-canvas envs
  const EDGE_GLYPH_MASKS = {
    "/":  "001001010100100",
    "\\": "100100010001001",
    "|":  "010010010010010",
    "_":  "000000000000111",
    "-":  "000000111000000",
    "=":  "000111000111000",
    "(":  "001010100010001",
    ")":  "100010001010100",
    "[":  "011010010010011",
    "]":  "110010010010110",
    "<":  "001010100010001",
    ">":  "100010001010100",
    "^":  "010101000000000",
    "v":  "000000000101010",
    "~":  "000010101000000",
    "'":  "010010000000000",
    "`":  "100010000000000",
    "\"": "101101000000000",
    ",":  "000000000010100",
    ".":  "000000000000010",
    ":":  "000010000010000",
    ";":  "000010000010100",
    "+":  "000010111010000",
    "*":  "000101010101000",
    "L":  "100100100100111",
    "J":  "001001001101010",
    "T":  "111010010010010",
    "Y":  "101101010010010",
    "V":  "101101101010010",
    "7":  "111001010010100",
    "r":  "000011010010010",
    "j":  "001000001001010",
    "i":  "010000010010010",
    "l":  "010010010010011",
    "c":  "000011100100011",
    "o":  "000010101101010",
    "x":  "000101010101000",
    "z":  "000111001100111",
    "b":  "100100110101110",
    "d":  "001001011101011",
    "p":  "000110101110100",
    "q":  "000011101011001",
  };

  let cachedEdgeShapes = null;
  function getEdgeShapes() {
    if (cachedEdgeShapes) return cachedEdgeShapes;
    const count = EDGE_CHARS.length;
    const shapes = new Float32Array(count * SUB_COUNT);

    let rasterized = false;
    if (typeof document !== "undefined" && typeof document.createElement === "function") {
      try {
        const cw = 12, ch = 20; // 4x4 per sub-cell => 3x5
        const gc = document.createElement("canvas");
        gc.width = cw; gc.height = ch;
        const gctx = gc.getContext && gc.getContext("2d", { willReadFrequently: true });
        if (gctx && typeof gctx.getImageData === "function") {
          gctx.font = 'bold 17px "JetBrains Mono", Consolas, monospace';
          gctx.textBaseline = "middle";
          gctx.textAlign = "center";
          for (let ci = 0; ci < count; ci++) {
            gctx.fillStyle = "#000";
            gctx.fillRect(0, 0, cw, ch);
            gctx.fillStyle = "#fff";
            gctx.fillText(EDGE_CHARS[ci], cw * 0.5, ch * 0.52);
            const data = gctx.getImageData(0, 0, cw, ch).data;
            let mean = 0;
            const base = ci * SUB_COUNT;
            for (let sy = 0; sy < 5; sy++) {
              for (let sx = 0; sx < 3; sx++) {
                let acc = 0;
                for (let py = 0; py < 4; py++) {
                  for (let px = 0; px < 4; px++) {
                    acc += data[((sy * 4 + py) * cw + (sx * 4 + px)) * 4];
                  }
                }
                const v = acc / (16 * 255);
                shapes[base + sy * 3 + sx] = v;
                mean += v;
              }
            }
            mean /= SUB_COUNT;
            let norm = 0;
            for (let k = 0; k < SUB_COUNT; k++) {
              const d = shapes[base + k] - mean;
              shapes[base + k] = d;
              norm += d * d;
            }
            norm = Math.sqrt(norm) || 1;
            for (let k = 0; k < SUB_COUNT; k++) shapes[base + k] /= norm;
          }
          rasterized = true;
        }
      } catch (_) {
        rasterized = false;
      }
    }

    if (!rasterized) {
      for (let ci = 0; ci < count; ci++) {
        const mask = EDGE_GLYPH_MASKS[EDGE_CHARS[ci]] || "000000010000000";
        const base = ci * SUB_COUNT;
        let mean = 0;
        for (let k = 0; k < SUB_COUNT; k++) {
          const v = mask.charCodeAt(k) === 49 ? 1 : 0;
          shapes[base + k] = v;
          mean += v;
        }
        mean /= SUB_COUNT;
        let norm = 0;
        for (let k = 0; k < SUB_COUNT; k++) {
          const d = shapes[base + k] - mean;
          shapes[base + k] = d;
          norm += d * d;
        }
        norm = Math.sqrt(norm) || 1;
        for (let k = 0; k < SUB_COUNT; k++) shapes[base + k] /= norm;
      }
    }

    cachedEdgeShapes = shapes;
    return shapes;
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
        nook.push(
          nk !== undefined
            ? clamp(nk, 0.18, 1.0)
            : m === MAT.PETAL
              ? clamp(0.30 + rm * 0.70, 0.22, 1.0)
              : m === MAT.PAPER
                ? clamp(0.34 + rm * 0.66, 0.26, 1.0)
                : 0.86
        );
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
        const corners = 0.24 * Math.cos(ang * 5 + rimPhase) + 0.14 * Math.sin(ang * 3 - rimPhase);
        const backLift = Math.max(0, Math.sin(ang)) * 0.18;
        if (!isSkirt && u > 0.72 + backLift - 0.20 * (1 - corners)) continue;

        let fold = 0;
        for (let k = 0; k < cr.length; k++) {
          const tri = 1 - Math.abs(2 * ((((cr[k].f * ang) / TAU + cr[k].s * u + cr[k].o) % 1) + 1) % 1 - 1);
          fold += cr[k].a * (tri - 0.5);
        }
        const pleat = Math.sin(ang * (isCello ? 12 : 11)) * 0.055 * Math.min(1, Math.abs(u) * 3.2);
        const rad = baseR * (1 + 0.08 * fold * Math.min(1, Math.abs(u) * 3.8) + pleat);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad * 0.90;
        const nx = Math.cos(ang) + fold * 0.30;
        const ny = isSkirt ? 0.34 : -0.22;
        const nz = Math.sin(ang) * 0.90;
        const creaseLit = smoothstep(0.42, 0.95, Math.abs(fold + pleat * 3));
        const rimTop = smoothstep(0.66, 0.96, Math.abs(u));
        let cc = mix3(cDark, cEdge, clamp(0.20 + creaseLit * 0.60 + rimTop * 0.42, 0, 1));
        let gl = glowBase + creaseLit * 0.18 + rimTop * 0.22;
        let rm = 0.36 + rimTop * 0.54;

        if (isNews) {
          const colStripe = Math.sin(ang * 9.0) > 0.72 ? 0.62 : 1.0;
          const lineInk = Math.sin(u * 58.0) > 0.45 ? 0.76 : 1.0;
          const ink = colStripe * lineInk;
          cc = [cc[0] * ink, cc[1] * ink, cc[2] * ink];
          gl *= 0.85;
        } else if (isCello) {
          const spec = Math.pow(Math.abs(Math.cos(ang + 0.6)), 5);
          cc = mix3(cc, [0.95, 0.96, 1.0], spec * 0.58);
          gl += spec * 0.32;
          rm += spec * 0.42;
        } else if (isWinter && rimTop > 0.6) {
          cc = mix3(cc, [0.92, 0.96, 1.0], (rimTop - 0.6) * 1.4);
          gl += 0.22;
        }
        const nk = clamp(0.32 + creaseLit * 0.44 + rimTop * 0.28, 0.26, 1.0);
        C.push(px, y, pz, nx, ny, nz, cc[0], cc[1], cc[2], MAT.PAPER, rm, gl, 0.20 + (isSkirt ? 0.10 : u * 0.24), nk);
      }
    }
  }

  function addSatinBow(C, knotY, knotZ, scale, cDark, cBody, cHigh, glowBase) {
    for (const row of [-0.055, 0, 0.055]) {
      for (let i = 0; i < 36; i++) {
        const a = (TAU * i) / 36;
        const r = Math.max(0.24, knotZ * 0.98);
        const silk = 0.5 + 0.5 * Math.sin(a * 4 + row * 12);
        const cc = mix3(cBody, cHigh, silk * 0.72);
        C.push(Math.cos(a) * r, knotY + row, Math.sin(a) * r * 0.90, Math.cos(a), 0.1, Math.sin(a), cc[0], cc[1], cc[2], MAT.RIBBON, 0.62, glowBase + 0.16, 0.30);
      }
    }
    for (const dir of [-1, 1]) {
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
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
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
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
          const edge = Math.max(smoothstep(0.82, 1.0, u), smoothstep(0.76, 1.0, Math.abs(v)));
          const heart = (1 - layer) * (1 - u * 0.58);
          let cc = mix3(pal[0], pal[1], clamp(0.18 + layer * 0.52 + u * 0.40, 0, 1));
          cc = mix3(cc, pal[2], edge * 0.80 + heart * 0.22);
          const foldAO = clamp(0.28 + 0.46 * u + 0.32 * edge, 0.24, 1.0);
          C.push(spec.cx + wp[0], spec.cy + wp[1], spec.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.34 + edge * 0.66, (0.18 + edge * 0.54 + heart * 0.18) * (glowBoost || 1), 0.42 + layer * 0.30 + u * 0.16, foldAO);
        }
      }
    }
    const coreCol = spec.coreCol || [1.0, 0.84, 0.44];
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      const wp = matVec(M, Math.cos(a) * spec.s * 0.11, Math.sin(a) * spec.s * 0.11, spec.s * 0.28);
      C.push(spec.cx + wp[0], spec.cy + wp[1], spec.cz + wp[2], 0, -0.3, 0.95, coreCol[0], coreCol[1], coreCol[2], MAT.DISC, 0.9, 0.82, 0.56);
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
  // 13 Multi-Bloom Bouquet Builders
  // -------------------------------------------------------------------------
  function buildPresetGeometry(presetId, isMobile, wrapOverride, atmoOverride) {
    const basePreset = getPreset(presetId);
    const preset = atmoOverride
      ? Object.assign({}, basePreset, {
          wrapColors: atmoOverride.wrapColors || basePreset.wrapColors,
          ribbonColors: atmoOverride.ribbonColors || basePreset.ribbonColors,
        })
      : basePreset;
    const wrapStyle = wrapOverride || (atmoOverride && atmoOverride.wrapStyle) || basePreset.wrapStyle;
    const C = createCollector();
    const knotY = 0.90;

    if (presetId === "lavender") {
      const rng = mulberry32(17);
      const spikes = isMobile ? 42 : 58;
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
      addPleatedWrapCone(C, wrapStyle, knotY, -0.22, 1.78, 0.24, 1.38, 0.22, 11, preset.wrapColors[0], preset.wrapColors[1], 0.26, isMobile ? 46 : 72, isMobile ? 16 : 26, 1702);
      addSatinBow(C, knotY, 0.24, 0.88, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "sunflower") {
      const rng = mulberry32(11);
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
        addFibonacciDisc(C, [H.cx, H.cy, H.cz], M, H.s * 0.42, isMobile ? 54 : 88, [0.16, 0.08, 0.03], [0.42, 0.22, 0.06], [0.84, 0.52, 0.12], 0.20);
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
      const lf = [[[-0.3, 0.1, 0.1], [-0.95, -0.35, 0.1], [-1.52, -0.35, -0.08], 0.26], [[0.3, 0.1, 0.1], [0.95, -0.38, 0.1], [1.56, -0.30, -0.10], 0.26], [[-0.2, -0.5, -0.2], [-0.75, -1.25, -0.3], [-1.15, -1.55, -0.4], 0.24], [[0.2, -0.5, -0.2], [0.85, -1.15, -0.3], [1.22, -1.48, -0.4], 0.24]];
      lf.forEach((L, i) => addSerratedLeaf(C, L[0], L[1], L[2], L[3], 9, 3, [0.16, 0.28, 0.08], [0.42, 0.58, 0.18], 0.34, 0.24 + i * 0.04));
      addPleatedWrapCone(C, wrapStyle, knotY, -0.20, 1.72, 0.26, 1.54, 0.15, 11, preset.wrapColors[0], preset.wrapColors[1], 0.12, isMobile ? 46 : 70, isMobile ? 16 : 26, 1109);
      addSatinBow(C, knotY, 0.28, 0.90, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.18);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.022), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "butterfly") {
      const rng = mulberry32(11);
      const pals = [
        [[0.88, 0.50, 0.32], [1.0, 0.82, 0.68]],
        [[0.92, 0.64, 0.36], [1.0, 0.88, 0.74]],
        [[0.86, 0.82, 0.70], [0.99, 0.97, 0.95]],
      ];
      const count = isMobile ? 12 : 15;
      for (let i = 0; i < count; i++) {
        const ord = (i + 0.5) / count;
        const rad = 1.26 * Math.sqrt(ord);
        const th = i * GOLDEN_ANGLE;
        const cx = Math.cos(th) * rad;
        const cz = Math.sin(th) * rad * 0.68;
        const cy = -1.26 + Math.pow(ord, 0.85) * 0.96;
        const sz = 0.34 + (1 - ord) * 0.18;
        const M = facingMatrix(cx * 0.55, -0.78 + ord * 0.35, 0.68 + cz * 0.25, i * 0.6);
        const pal = pals[i % 3];
        addTube(C, [cx * 0.2, 1.88, cz * 0.15], [0, knotY, 0], [cx, cy + 0.08, cz], 0.028, 0.020, 9, 3, [0.30, 0.38, 0.20], [0.54, 0.62, 0.36], MAT.STEM, 0.0, 0.28, 0.24, 0.08);
        for (let p = 0; p < 7; p++) {
          const ang = (TAU * p) / 7 + i * 0.3;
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
        for (let a = 0; a < 5; a++) {
          const ang = (TAU * a) / 5;
          const wp = matVec(M, Math.cos(ang) * sz * 0.14, Math.sin(ang) * sz * 0.14, sz * 0.24);
          C.push(cx + wp[0], cy + wp[1], cz + wp[2], 0, -0.2, 0.96, 1.0, 0.82, 0.38, MAT.DISC, 0.92, 0.85, 0.52);
        }
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.26, 1.72, 0.24, 1.48, 0.18, 9, preset.wrapColors[0], preset.wrapColors[1], 0.22, isMobile ? 46 : 68, isMobile ? 16 : 24, 1171);
      addSatinBow(C, knotY, 0.26, 0.96, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.015), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "peony") {
      // Exact palette & layered bouquet structure from aset/peony_bouquet.py
      const rng = mulberry32(31);
      const pals = [
        [[150 / 255, 26 / 255, 46 / 255], [238 / 255, 92 / 255, 106 / 255], [255 / 255, 226 / 255, 214 / 255]],
        [[168 / 255, 42 / 255, 38 / 255], [238 / 255, 112 / 255, 66 / 255], [255 / 255, 226 / 255, 214 / 255]],
        [[150 / 255, 26 / 255, 46 / 255], [255 / 255, 164 / 255, 160 / 255], [255 / 255, 226 / 255, 214 / 255]],
      ];
      const peonies = [
        { cx: 0.0,   cy: -0.68, cz: 0.42, s: 0.72, tx: 0.0,   ty: -0.35, op: 1.0,  p: 0 },
        { cx: -0.78, cy: -0.92, cz: 0.14, s: 0.64, tx: -0.32, ty: -0.45, op: 0.94, p: 1 },
        { cx: 0.78,  cy: -0.88, cz: 0.12, s: 0.64, tx: 0.34,  ty: -0.42, op: 0.92, p: 2 },
        { cx: -0.48, cy: -1.42, cz: -0.18,s: 0.56, tx: -0.22, ty: -0.68, op: 0.86, p: 2 },
        { cx: 0.52,  cy: -1.36, cz: -0.22,s: 0.56, tx: 0.26,  ty: -0.68, op: 0.84, p: 0 },
        { cx: -0.66, cy: -0.14, cz: 0.38, s: 0.56, tx: -0.30, ty: -0.18, op: 0.96, p: 1 },
        { cx: 0.68,  cy: -0.16, cz: 0.34, s: 0.56, tx: 0.30,  ty: -0.20, op: 0.95, p: 0 },
      ];
      peonies.forEach((sp, i) => {
        addTube(C, [sp.cx * 0.22, 1.92, sp.cz * 0.15], [0, knotY, 0], [sp.cx, sp.cy + 0.14, sp.cz], 0.044, 0.032, 11, 4, [0.12, 0.20, 0.12], [0.44, 0.56, 0.40], MAT.STEM, 0.0, 0.28, 0.24, 0.10);
        addRoseHead(C, { ...sp, spin: i * 1.1 }, pals[sp.p], isMobile ? 20 : 30, isMobile ? 5 : 6, isMobile ? 4 : 5, 0.085, rng, 1.15);
      });
      // Delicate violet-blush filler sprigs from peony_bouquet.py FILLER_DARK/LIGHT
      const fillerN = isMobile ? 16 : 26;
      for (let i = 0; i < fillerN; i++) {
        const a = i * GOLDEN_ANGLE, r = 0.72 + (rng() * 0.56);
        const fx = Math.cos(a) * r, fy = -0.35 - rng() * 0.82, fz = Math.sin(a) * r * 0.65;
        const cc = mix3([116 / 255, 52 / 255, 92 / 255], [240 / 255, 186 / 255, 214 / 255], 0.35 + rng() * 0.65);
        for (let b = 0; b < 4; b++) {
          const ba = (TAU * b) / 4 + i;
          C.push(fx + Math.cos(ba) * 0.07, fy + Math.sin(ba) * 0.06, fz, Math.cos(ba) * 0.4, Math.sin(ba) * 0.4, 0.86, cc[0], cc[1], cc[2], MAT.DISC, 0.58, 0.46, 0.52);
        }
      }
      addSerratedLeaf(C, [-0.2, 0.2, 0.1], [-0.95, -0.25, 0.1], [-1.52, -0.22, -0.1], 0.28, 9, 3, [0.08, 0.18, 0.12], [0.44, 0.60, 0.40], 0.36, 0.24);
      addSerratedLeaf(C, [0.2, 0.2, 0.1], [0.98, -0.22, 0.1], [1.56, -0.18, -0.1], 0.28, 9, 3, [0.08, 0.18, 0.12], [0.44, 0.60, 0.40], 0.36, 0.28);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.34, 1.66, 0.28, 1.54, 0.24, 7, preset.wrapColors[0], preset.wrapColors[1], 0.20, isMobile ? 46 : 68, isMobile ? 16 : 24, 2305);
      addSatinBow(C, knotY, 0.28, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "silk_peony") {
      // Exact 3-bloom luminous silk peonies & flowing light threads from aset/luminous_peonies.py
      const rng = mulberry32(23);
      const pals = [
        [[74 / 255, 12 / 255, 46 / 255], [250 / 255, 108 / 255, 150 / 255], [255 / 255, 212 / 255, 226 / 255]],
        [[196 / 255, 48 / 255, 104 / 255], [255 / 255, 158 / 255, 128 / 255], [255 / 255, 220 / 255, 188 / 255]],
        [[74 / 255, 12 / 255, 46 / 255], [255 / 255, 178 / 255, 200 / 255], [255 / 255, 212 / 255, 226 / 255]],
      ];
      const coreGlow = [255 / 255, 150 / 255, 96 / 255];
      const hero = [
        { cx: 0.42,  cy: -1.16, cz: 0.14, s: 0.88, tx: -0.10, ty: -0.58, spin: 0.5, op: 1.0,  p: 0, coreCol: coreGlow },
        { cx: -0.82, cy: -0.34, cz: 0.24, s: 0.82, tx: -0.42, ty: -0.50, spin: 2.1, op: 0.96, p: 1, coreCol: coreGlow },
        { cx: 0.54,  cy: 0.36,  cz: 0.34, s: 0.94, tx: 0.08,  ty: -0.16, spin: 3.6, op: 1.0,  p: 2, coreCol: coreGlow },
      ];
      hero.forEach((sp) => {
        addTube(C, [sp.cx * 0.20, 2.02, sp.cz * 0.12], [sp.cx * 0.32, 0.95, 0.0], [sp.cx, sp.cy + 0.16, sp.cz], 0.048, 0.036, 14, 4, [0.16, 0.22, 0.18], [0.48, 0.62, 0.46], MAT.STEM, 0.0, 0.28, 0.30, 0.14);
        addRoseHead(C, sp, pals[sp.p], isMobile ? 28 : 42, isMobile ? 5 : 7, isMobile ? 4 : 6, 0.058, rng, 1.24);
      });
      // Flowing pink & cool silk light threads curling gracefully around the 3 blooms
      const threadCnt = isMobile ? 10 : 18;
      for (let i = 0; i < threadCnt; i++) {
        const base = hero[i % 3];
        const a0 = (TAU * i) / threadCnt;
        const cool = i % 3 === 1;
        const cA = cool ? [0.76, 0.88, 1.0] : [1.0, 0.66, 0.84];
        const cB = cool ? [0.96, 0.92, 1.0] : [1.0, 0.86, 0.78];
        for (let s = 0; s < 26; s++) {
          const u = s / 25;
          const rad = 0.44 + u * 0.98 + Math.sin(u * Math.PI * 2.2) * 0.14;
          const ang = a0 + u * 2.15;
          const wx = base.cx + Math.cos(ang) * rad;
          const wy = base.cy + Math.sin(u * Math.PI * 1.8) * 0.56 - u * 0.22;
          const wz = base.cz + Math.sin(ang) * rad * 0.62;
          const cc = mix3(cA, cB, Math.sin(u * Math.PI));
          C.push(wx, wy, wz, Math.cos(ang), 0.25, Math.sin(ang), cc[0], cc[1], cc[2], MAT.RIBBON, 0.86, 0.90, 0.34 + u * 0.36, 0.92);
        }
      }
      addSerratedLeaf(C, [0.10, 0.75, 0.06], [-0.45, 0.82, 0.10], [-1.18, 0.74, -0.04], 0.30, 10, 4, [0.08, 0.20, 0.14], [0.46, 0.64, 0.44], 0.42, 0.24);
      addSerratedLeaf(C, [0.16, 1.12, 0.06], [0.68, 0.96, 0.10], [1.16, 0.82, -0.04], 0.26, 10, 4, [0.08, 0.20, 0.14], [0.46, 0.64, 0.44], 0.42, 0.28);
      if (wrapStyle !== "none") {
        addPleatedWrapCone(C, wrapStyle, 1.12, -0.18, 1.82, 0.26, 1.48, 0.22, 9, preset.wrapColors[0], preset.wrapColors[1], 0.22, isMobile ? 44 : 66, isMobile ? 16 : 24, 2309);
        addSatinBow(C, 1.12, 0.26, 0.92, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      }
      return { cloud: applyBouquetPose(C.finalize(), 0.2, 0.02, -0.015), fx: makeFxPool(preset, rng, isMobile) };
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
        addPleatedWrapCone(C, wrapStyle, knotY, -0.20, 1.72, 0.24, 1.44, 0.16, 8, preset.wrapColors[0], preset.wrapColors[1], 0.18, isMobile ? 44 : 66, isMobile ? 16 : 24, 1111);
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
      addPleatedWrapCone(C, wrapStyle, knotY, -0.34, 1.66, 0.24, 1.44, -0.16, 9, preset.wrapColors[0], preset.wrapColors[1], 0.22, isMobile ? 46 : 68, isMobile ? 16 : 24, 3104);
      addSatinBow(C, knotY, 0.24, 0.90, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "daisy") {
      const rng = mulberry32(7);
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
      addPleatedWrapCone(C, wrapStyle, knotY, -0.22, 1.70, 0.26, 1.48, 0.20, 8, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 46 : 68, isMobile ? 16 : 24, 7007);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.24);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.016), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "sakura") {
      const rng = mulberry32(29);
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
      addPleatedWrapCone(C, wrapStyle, knotY, -0.26, 1.72, 0.26, 1.48, 0.24, 7, preset.wrapColors[0], preset.wrapColors[1], 0.18, isMobile ? 46 : 68, isMobile ? 16 : 24, 2902);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.26);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.02), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "kokina") {
      const rng = mulberry32(33);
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
        if (i % 2 === 0) C.push(cx + 0.16, cy - 0.14, cz + 0.18, 0, -0.3, 0.95, 1.0, 0.68, 0.26, MAT.SPARK, 0.95, 0.95, 0.58);
        addSerratedLeaf(C, [cx * 0.72, cy + 0.20, cz * 0.7], [cx * 1.08, cy - 0.05, cz * 0.9], [cx * 1.32, cy - 0.28, cz - 0.12], 0.22, 7, 3, [0.10, 0.22, 0.12], [0.28, 0.52, 0.26], 0.34, 0.24 + ord * 0.2);
      }
      addPleatedWrapCone(C, wrapStyle, knotY, -0.24, 1.72, 0.26, 1.50, 0.18, 9, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 46 : 68, isMobile ? 16 : 24, 3309);
      addSatinBow(C, knotY, 0.28, 0.96, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "glowing_lily") {
      // Exact rose-magenta + copper-gold palette & throat fibers from aset/glowing_lilies.py
      const rng = mulberry32(11);
      const pDeep = [208 / 255, 46 / 255, 124 / 255];
      const pPink = [242 / 255, 98 / 255, 162 / 255];
      const pRim = [255 / 255, 228 / 255, 242 / 255];
      const pThroat = [255 / 255, 232 / 255, 224 / 255];
      const fiberCols = [
        [214 / 255, 240 / 255, 180 / 255],
        [255 / 255, 238 / 255, 204 / 255],
        [255 / 255, 214 / 255, 168 / 255],
        [255 / 255, 192 / 255, 212 / 255],
      ];
      const antherRuby = [178 / 255, 52 / 255, 88 / 255];
      const antherCopper = [232 / 255, 150 / 255, 72 / 255];

      const lilies = [
        { cx: 0.0,   cy: -0.92, cz: 0.36, s: 0.74, tx: 0.0,   ty: -0.32, ac: antherRuby },
        { cx: -0.84, cy: -0.78, cz: 0.14, s: 0.64, tx: -0.38, ty: -0.34, ac: antherCopper },
        { cx: 0.86,  cy: -0.74, cz: 0.12, s: 0.64, tx: 0.38,  ty: -0.32, ac: antherRuby },
        { cx: -0.52, cy: -1.42, cz: -0.18,s: 0.58, tx: -0.26, ty: -0.60, ac: antherCopper },
        { cx: 0.54,  cy: -1.36, cz: -0.20,s: 0.58, tx: 0.26,  ty: -0.58, ac: antherRuby },
        { cx: -0.64, cy: -0.14, cz: 0.40, s: 0.54, tx: -0.28, ty: -0.14, ac: antherCopper },
        { cx: 0.66,  cy: -0.18, cz: 0.36, s: 0.54, tx: 0.28,  ty: -0.16, ac: antherRuby },
      ];
      lilies.forEach((L, li) => {
        addTube(C, [L.cx * 0.22, 1.94, L.cz * 0.14], [0, knotY, 0], [L.cx, L.cy + 0.12, L.cz], 0.040, 0.028, 11, 4, [160 / 255, 214 / 255, 146 / 255], [186 / 255, 228 / 255, 160 / 255], MAT.STEM, 0.0, 0.28, 0.28, 0.10);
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
              const edge = Math.max(smoothstep(0.76, 1.0, u), smoothstep(0.74, 1.0, Math.abs(v)));
              let cc = u < 0.28 ? mix3(pThroat, pDeep, u / 0.28) : mix3(pDeep, pPink, (u - 0.28) / 0.72);
              cc = mix3(cc, pRim, edge * 0.85);
              C.push(L.cx + wp[0], L.cy + wp[1], L.cz + wp[2], wn[0], wn[1], wn[2], cc[0], cc[1], cc[2], MAT.PETAL, 0.42 + edge * 0.58, 0.34 + edge * 0.56, 0.42 + u * 0.28, clamp(0.32 + u * 0.40 + edge * 0.28, 0.28, 1.0));
            }
          }
        }
        // Ruby & copper stamens + glowing throat fibers
        for (let st = 0; st < 6; st++) {
          const sa = (TAU * st) / 6 + 0.3;
          const wp = matVec(M, Math.cos(sa) * L.s * 0.42, Math.sin(sa) * L.s * 0.42, L.s * 0.54);
          C.push(L.cx + wp[0], L.cy + wp[1], L.cz + wp[2], 0, -0.2, 0.96, L.ac[0], L.ac[1], L.ac[2], MAT.DISC, 0.95, 0.92, 0.62);
          const fc = fiberCols[(li + st) % fiberCols.length];
          for (let fs = 1; fs <= 3; fs++) {
            const fu = fs / 3;
            const fp = matVec(M, Math.cos(sa) * L.s * 0.38 * fu, Math.sin(sa) * L.s * 0.38 * fu, L.s * 0.46 * fu);
            C.push(L.cx + fp[0], L.cy + fp[1], L.cz + fp[2], 0, -0.1, 0.98, fc[0], fc[1], fc[2], MAT.SPARK, 0.88, 0.78, 0.56);
          }
        }
      });
      addSerratedLeaf(C, [-0.15, knotY, 0.05], [-0.95, -0.08, 0.08], [-1.52, -0.45, -0.10], 0.24, 9, 3, [0.10, 0.24, 0.16], [236 / 255, 255 / 255, 224 / 255], 0.44, 0.22);
      addSerratedLeaf(C, [0.15, knotY, 0.05], [0.98, -0.06, 0.08], [1.54, -0.42, -0.10], 0.24, 9, 3, [0.10, 0.24, 0.16], [236 / 255, 255 / 255, 224 / 255], 0.44, 0.26);
      addPleatedWrapCone(C, wrapStyle, knotY, -0.28, 1.70, 0.26, 1.48, 0.20, 10, preset.wrapColors[0], preset.wrapColors[1], 0.26, isMobile ? 46 : 68, isMobile ? 16 : 24, 4107);
      addSatinBow(C, knotY, 0.26, 0.94, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.018), fx: makeFxPool(preset, rng, isMobile) };
    }

    if (presetId === "ribbon_heart") {
      const rng = mulberry32(55);
      const layers = isMobile ? 4 : 6;
      const steps = isMobile ? 80 : 120;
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
        addPleatedWrapCone(C, wrapStyle, 1.18, 0.12, 1.88, 0.24, 1.26, 0.20, 7, preset.wrapColors[0], preset.wrapColors[1], 0.20, isMobile ? 42 : 58, isMobile ? 14 : 20, 5501);
        addSatinBow(C, 1.18, 0.24, 0.82, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.28);
      }
      return { cloud: applyBouquetPose(C.finalize(), 0.2, 0.0, 0.0), fx: makeFxPool(preset, rng, isMobile) };
    }

    // Default: rose (Starlit Roses)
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
    addPleatedWrapCone(C, wrapStyle, knotY, -0.44, 1.66, 0.28, 1.56, 0.24, 7, preset.wrapColors[0], preset.wrapColors[1], 0.16, isMobile ? 46 : 68, isMobile ? 16 : 24, 4701);
    addSatinBow(C, knotY, 0.28, 0.98, preset.ribbonColors[0], preset.ribbonColors[1], preset.ribbonColors[2], 0.24);
    return { cloud: applyBouquetPose(C.finalize(), knotY, 0.02, -0.024), fx: makeFxPool(preset, rng, isMobile) };
  }

  // -------------------------------------------------------------------------
  // Separable Box Blur (for 3-Radius Multi-Scale Bloom)
  // -------------------------------------------------------------------------
  function boxBlurSeparable(src, tmp, dst, w, h, radius) {
    const r = Math.max(1, radius | 0);
    const inv = 1 / (r * 2 + 1);
    // O(1) sliding-window horizontal pass
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      let sum = src[rowOff] * (r + 1);
      for (let kx = 1; kx <= r; kx++) sum += src[rowOff + (kx < w ? kx : w - 1)];
      for (let x = 0; x < w; x++) {
        tmp[rowOff + x] = sum * inv;
        const addIdx = x + r + 1;
        const remIdx = x - r;
        sum += src[rowOff + (addIdx < w ? addIdx : w - 1)] - src[rowOff + (remIdx > 0 ? remIdx : 0)];
      }
    }
    // O(1) sliding-window vertical pass
    for (let x = 0; x < w; x++) {
      let sum = tmp[x] * (r + 1);
      for (let ky = 1; ky <= r; ky++) sum += tmp[(ky < h ? ky : h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        dst[y * w + x] = sum * inv;
        const addY = y + r + 1;
        const remY = y - r;
        sum += tmp[(addY < h ? addY : h - 1) * w + x] - tmp[(remY > 0 ? remY : 0) * w + x];
      }
    }
  }

  // -------------------------------------------------------------------------
  // Engine Instance Factory
  // -------------------------------------------------------------------------
  function create(canvas, options) {
    const opts = options || {};
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d", { alpha: false }) : null;
    let presetId = mapFlowerToAsciiPreset(opts.presetId || opts.flowerId || "rose");
    let basePreset = getPreset(presetId);
    let atmoOverride = opts.atmosphere ? Object.assign({}, opts.atmosphere) : null;
    let wrapOverride = opts.wrapStyle || null;

    function getEffectivePreset() {
      if (!atmoOverride) return basePreset;
      return Object.assign({}, basePreset, {
        bgInner: atmoOverride.bgInner || basePreset.bgInner,
        bgOuter: atmoOverride.bgOuter || basePreset.bgOuter,
        auraColor: atmoOverride.auraColor || basePreset.auraColor,
        bloomTint: atmoOverride.bloomTint || basePreset.bloomTint,
        bloomMult: Number.isFinite(atmoOverride.bloomMult) ? atmoOverride.bloomMult : 1.0,
        wrapStyle: atmoOverride.wrapStyle || basePreset.wrapStyle,
        wrapColors: atmoOverride.wrapColors || basePreset.wrapColors,
        ribbonColors: atmoOverride.ribbonColors || basePreset.ribbonColors,
        accentHex: atmoOverride.accentHex || basePreset.accentHex,
      });
    }

    let preset = getEffectivePreset();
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

    let qualityTier = QUALITY_TIERS[opts.quality] ? opts.quality : "high";
    let adaptiveQuality = opts.adaptiveQuality !== false;
    let lowFpsSeconds = 0;

    let compositionId = COMPOSITION_SCALES[opts.composition] ? opts.composition : "signature";
    let compScale = COMPOSITION_SCALES[compositionId];
    let beatPulse = 0;

    let targetCenterX = Number.isFinite(opts.centerXFrac) ? clamp(opts.centerXFrac, 0.2, 0.8) : 0.5;
    let targetCenterY = Number.isFinite(opts.centerYFrac) ? clamp(opts.centerYFrac, 0.2, 0.8) : (isMobile ? 0.42 : 0.48);
    let curCenterX = targetCenterX;
    let curCenterY = targetCenterY;

    let activeBloomScale = QUALITY_TIERS[qualityTier].bloomScale;
    let useMobileGeo = isMobile ? QUALITY_TIERS[qualityTier].mobileGeo : false;
    let geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
    let fxOverride = opts.fxOverride || null;

    let autoOrbit = opts.autoOrbit !== undefined ? Boolean(opts.autoOrbit) : true;
    let autoYaw = 0;
    let userYaw = Number.isFinite(opts.yaw) ? opts.yaw : 0;
    let pitch = Number.isFinite(opts.pitch) ? clamp(opts.pitch, -0.95, 0.95) : 0.12;
    let zoom = Number.isFinite(opts.zoom) ? clamp(opts.zoom, 0.62, 1.85) : 1.0;
    let velYaw = 0, velPitch = 0;

    let simTime = 0, running = false, rafId = null, lastMs = 0, fpsSmooth = 60;
    let lastCharsLit = 0, lastEdgeCells = 0, lastInteriorCells = 0, destroyed = false;

    const rotM = new Float32Array(9);
    const cellLuma = new Float32Array(SUB_COUNT);
    const cellVec = new Float32Array(SUB_COUNT);
    const edgeShapes = getEdgeShapes();
    const edgeLen = EDGE_CHARS.length;

    // Stage 1 sub-pixel buffers (cols*3 x rows*5)
    let bufCols = 0, bufRows = 0, bufSubW = 0, bufSubH = 0, bufBW = 0, bufBH = 0, bufBloomScale = 0;
    let subZ = new Float32Array(0);
    let subR = new Float32Array(0), subG = new Float32Array(0), subB = new Float32Array(0);
    let subM = new Uint8Array(0);
    let cellActive = new Uint8Array(0);

    // 3-radius downscaled bloom buffers
    let blR = new Float32Array(0), blG = new Float32Array(0), blB = new Float32Array(0);
    let glR = new Float32Array(0), glG = new Float32Array(0), glB = new Float32Array(0);
    let tmpBlur = new Float32Array(0), dstBlur = new Float32Array(0);

    // Reusable cell output arrays
    let drawIdx = new Int32Array(0);
    let drawChar = [];
    let drawFront = [];

    const rgbCache = new Map();
    const canOffscreen = typeof document !== "undefined" && typeof document.createElement === "function";
    const bgGridCanvas = canOffscreen ? document.createElement("canvas") : null;
    const bgGridCtx = bgGridCanvas ? bgGridCanvas.getContext("2d") : null;
    const bloomCanvas = canOffscreen ? document.createElement("canvas") : null;
    const bloomCtx = bloomCanvas ? bloomCanvas.getContext("2d") : null;
    let bgImgData = null, bloomImgData = null;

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

    function ensureBuffers(cols, rows, bloomScale) {
      const bs = bloomScale || activeBloomScale || BLOOM_SCALE;
      if (cols === bufCols && rows === bufRows && bs === bufBloomScale) return;
      bufCols = cols; bufRows = rows; bufBloomScale = bs;
      const cells = cols * rows;
      bufSubW = cols * CELL_SAMPLES_X;
      bufSubH = rows * CELL_SAMPLES_Y;
      const subTotal = bufSubW * bufSubH;
      subZ = new Float32Array(subTotal);
      subR = new Float32Array(subTotal);
      subG = new Float32Array(subTotal);
      subB = new Float32Array(subTotal);
      subM = new Uint8Array(subTotal);
      cellActive = new Uint8Array(cells);

      bufBW = Math.max(16, Math.ceil(bufSubW / bs));
      bufBH = Math.max(16, Math.ceil(bufSubH / bs));
      const bTotal = bufBW * bufBH;
      blR = new Float32Array(bTotal); blG = new Float32Array(bTotal); blB = new Float32Array(bTotal);
      glR = new Float32Array(bTotal); glG = new Float32Array(bTotal); glB = new Float32Array(bTotal);
      tmpBlur = new Float32Array(bTotal); dstBlur = new Float32Array(bTotal);

      drawIdx = new Int32Array(cells);
      drawChar = new Array(cells);
      drawFront = new Array(cells);

      if (bgGridCanvas && bgGridCtx) {
        bgGridCanvas.width = cols; bgGridCanvas.height = rows;
        bgImgData = bgGridCtx.createImageData ? bgGridCtx.createImageData(cols, rows) : null;
      }
      if (bloomCanvas && bloomCtx) {
        bloomCanvas.width = bufBW; bloomCanvas.height = bufBH;
        bloomImgData = bloomCtx.createImageData ? bloomCtx.createImageData(bufBW, bufBH) : null;
      }
    }

    function syncSize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const cssW = Math.max(1, Math.round((rect && rect.width) || (typeof window !== "undefined" ? window.innerWidth : width)));
      const cssH = Math.max(1, Math.round((rect && rect.height) || (typeof window !== "undefined" ? window.innerHeight : height)));
      const rawDpr = (typeof window !== "undefined" && window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const mob = cssW < 768;
      dpr = Math.min(rawDpr, mob ? MAX_DPR_MOBILE : MAX_DPR_DESKTOP);
      const nextMobileGeo = mob ? QUALITY_TIERS[qualityTier].mobileGeo : false;
      if (mob !== isMobile || nextMobileGeo !== useMobileGeo) {
        isMobile = mob;
        useMobileGeo = nextMobileGeo;
        geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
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

    function compute3RadiusBloom() {
      const bw = bufBW, bh = bufBH, subW = bufSubW, subH = bufSubH;
      const bs = bufBloomScale || BLOOM_SCALE;
      blR.fill(0); blG.fill(0); blB.fill(0);
      glR.fill(0); glG.fill(0); glB.fill(0);

      const invScaleArea = 1 / (bs * bs);
      const tSpan = Math.max(1e-4, BLOOM_CEILING - BLOOM_THRESHOLD);
      // Downscale sub-pixel buffer & extract highlights above BLOOM_THRESHOLD
      for (let sy = 0; sy < subH; sy++) {
        const by = (sy / bs) | 0;
        const sRow = sy * subW;
        const bRow = by * bw;
        for (let sx = 0; sx < subW; sx++) {
          const si = sRow + sx;
          if (subM[si] === MAT.NONE) continue;
          const r = subR[si], g = subG[si], b = subB[si];
          const peak = r > g ? (r > b ? r : b) : (g > b ? g : b);
          if (peak <= BLOOM_THRESHOLD) continue;
          const weight = clamp((peak - BLOOM_THRESHOLD) / tSpan, 0, 1) * invScaleArea;
          const bi = bRow + ((sx / bs) | 0);
          blR[bi] += r * weight;
          blG[bi] += g * weight;
          blB[bi] += b * weight;
        }
      }

      const [tr, tg, tb] = preset.bloomTint;
      const bTotal = bw * bh;
      for (let ri = 0; ri < BLOOM_RADII.length; ri++) {
        const rad = BLOOM_RADII[ri];
        const gain = BLOOM_GAINS[ri];
        boxBlurSeparable(blR, tmpBlur, dstBlur, bw, bh, rad);
        for (let i = 0; i < bTotal; i++) glR[i] += dstBlur[i] * gain * tr;
        boxBlurSeparable(blG, tmpBlur, dstBlur, bw, bh, rad);
        for (let i = 0; i < bTotal; i++) glG[i] += dstBlur[i] * gain * tg;
        boxBlurSeparable(blB, tmpBlur, dstBlur, bw, bh, rad);
        for (let i = 0; i < bTotal; i++) glB[i] += dstBlur[i] * gain * tb;
      }
    }

    function renderFrame(targetCtx, w, h, frameOpts) {
      if (!targetCtx || w <= 0 || h <= 0) return 0;
      const fo = frameOpts || {};
      const t = fo.time !== undefined ? fo.time : simTime;
      const localDpr = fo.dpr !== undefined ? fo.dpr : 1;
      const mob = fo.isMobile !== undefined ? fo.isMobile : w < 768;
      const tier = QUALITY_TIERS[fo.quality] || QUALITY_TIERS[qualityTier] || QUALITY_TIERS.high;
      const gridSpec = mob ? tier.mobile : tier.desktop;
      const bs = tier.bloomScale;

      const exportMul = fo.cellScale || (w > 1600 ? 1.35 : 1.0);
      const cellW = fo.cellW || (gridSpec.cellW * exportMul);
      const cellH = fo.cellH || (gridSpec.cellH * exportMul);
      const fontSize = fo.fontSize || (gridSpec.fontSize * exportMul);

      const cols = Math.max(32, Math.floor(w / cellW));
      const rows = Math.max(32, Math.floor(h / cellH));
      ensureBuffers(cols, rows, bs);

      const subW = bufSubW, subH = bufSubH;
      subZ.fill(-1e9); subR.fill(0); subG.fill(0); subB.fill(0); subM.fill(0);
      cellActive.fill(0);

      const cx = fo.cx !== undefined ? fo.cx : w * curCenterX;
      const cy = fo.cy !== undefined ? fo.cy : h * curCenterY;
      const bloomMult = Number.isFinite(preset.bloomMult) ? preset.bloomMult : 1.0;

      // Background + Radial Ambient Aura Glow centered on bouquet
      targetCtx.save();
      if (targetCtx.setTransform) targetCtx.setTransform(localDpr, 0, 0, localDpr, 0, 0);
      targetCtx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in targetCtx) targetCtx.imageSmoothingQuality = "high";
      targetCtx.globalCompositeOperation = "source-over";
      targetCtx.fillStyle = preset.bgOuter;
      targetCtx.fillRect(0, 0, w, h);
      if (targetCtx.createRadialGradient) {
        const breath = 0.94 + 0.08 * Math.sin(t * 1.45) + beatPulse * 0.06;
        const auraR = Math.min(w, h) * 0.68 * breath;
        const g = targetCtx.createRadialGradient(cx, cy - h * 0.04, 0, cx, cy - h * 0.04, auraR);
        const [ar, ag, ab] = preset.auraColor;
        g.addColorStop(0.0, `rgba(${ar},${ag},${ab},${clamp(0.22 * bloomMult + beatPulse * 0.06, 0.1, 0.36).toFixed(3)})`);
        g.addColorStop(0.38, preset.bgInner);
        g.addColorStop(1.0, preset.bgOuter);
        targetCtx.fillStyle = g;
        targetCtx.fillRect(0, 0, w, h);
      }

      // ---------------------------------------------------------------------
      // STAGE 1: Offscreen High-Res 3x5 Sub-Cell Shading Buffer
      // ---------------------------------------------------------------------
      const yaw = fo.yaw !== undefined ? fo.yaw : (autoYaw + userYaw);
      const pit = fo.pitch !== undefined ? fo.pitch : pitch;
      const roll = Math.sin(t * 1.05) * 0.032 * smoothstep(0.9, 2.8, t);
      buildRotMatrix(pit, yaw, roll, rotM);
      const m0 = rotM[0], m1 = rotM[1], m2 = rotM[2];
      const m3 = rotM[3], m4 = rotM[4], m5 = rotM[5];
      const m6 = rotM[6], m7 = rotM[7], m8 = rotM[8];

      const effZoom = clamp((fo.zoom !== undefined ? fo.zoom : zoom) * compScale, 0.56, 2.05);
      const camDist = 6.2 / effZoom;
      const fitScale = Math.min(w / 5.2, h / 5.6);
      const fov = fitScale * (camDist * 0.88);
      const subSX = CELL_SAMPLES_X / cellW;
      const subSY = CELL_SAMPLES_Y / cellH;

      const stemGrow = smoothstep(0.0, 1.2, t);
      const wrapGrow = smoothstep(0.5, 2.0, t);
      const bloomGrow = smoothstep(1.0, 3.3, t);
      const sparkAwake = smoothstep(1.6, 3.6, t);
      const breathGlow = 0.94 + 0.12 * Math.sin(t * 1.85) + beatPulse * 0.14;
      const L = norm3(preset.light[0], preset.light[1], preset.light[2]);
      const sapWaveY = 1.9 - ((t * 0.85) % 4.0);

      const splatSub = (spx, spy, depth, r, g, b, mt, big) => {
        const startOff = big ? -1 : 0;
        const endOff = big ? 1 : 0;
        for (let dy = startOff; dy <= endOff; dy++) {
          const yy = spy + dy;
          if (yy < 0 || yy >= subH) continue;
          const rowBase = yy * subW;
          const ciY = (yy / CELL_SAMPLES_Y) | 0;
          const cellRow = ciY * cols;
          for (let dx = startOff; dx <= endOff; dx++) {
            const xx = spx + dx;
            if (xx < 0 || xx >= subW) continue;
            const si = rowBase + xx;
            if (depth <= subZ[si]) continue;
            subZ[si] = depth;
            subR[si] = r;
            subG[si] = g;
            subB[si] = b;
            subM[si] = mt;
            cellActive[cellRow + ((xx / CELL_SAMPLES_X) | 0)] = 1;
          }
        }
      };

      const cloud = geo.cloud;
      const pts = cloud.pts, nrm = cloud.nrm, col = cloud.col, mat = cloud.mat, rimA = cloud.rim, phA = cloud.phase, nkA = cloud.nook;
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
        const spx = ((cx + rx * sc) * subSX) | 0;
        const spy = ((cy + ry * sc) * subSY) | 0;
        if (spx < 0 || spx >= subW || spy < 0 || spy >= subH) continue;

        const depth = -rz;
        const nx = nrm[i3] * m0 + nrm[i3 + 1] * m3 + nrm[i3 + 2] * m6;
        const ny = nrm[i3] * m1 + nrm[i3 + 1] * m4 + nrm[i3 + 2] * m7;
        const nz = nrm[i3] * m2 + nrm[i3 + 1] * m5 + nrm[i3 + 2] * m8;

        const ndl = nx * L[0] + ny * L[1] + nz * L[2];
        const wrapDiff = clamp((ndl + 0.30) / 1.30, 0, 1);
        const toneBand = Math.round(wrapDiff * 6) / 6;
        const fresnel = Math.pow(1 - Math.abs(nz), 2.3);
        const sharpRim = smoothstep(0.40, 0.92, rimA[i]) * (0.28 + 0.94 * fresnel);
        const nook = nkA ? nkA[i] : 0.86;
        const sap = Math.exp(-Math.pow((y - sapWaveY) / 0.36, 2)) * (mt === MAT.STEM ? 0.42 : mt === MAT.PETAL ? 0.16 : 0.06);
        const shade = ((0.18 + 0.86 * toneBand) * nook + 0.68 * sharpRim + sap) * breathGlow;

        const rOut = clamp((col[i3] * shade + sharpRim * preset.bloomTint[0] * 0.28 + sap * preset.bloomTint[0] * 0.16) * 1.18, 0, 1.35);
        const gOut = clamp((col[i3 + 1] * shade + sharpRim * preset.bloomTint[1] * 0.28 + sap * preset.bloomTint[1] * 0.16) * 1.18, 0, 1.35);
        const bOut = clamp((col[i3 + 2] * shade + sharpRim * preset.bloomTint[2] * 0.28 + sap * preset.bloomTint[2] * 0.16) * 1.18, 0, 1.35);

        splatSub(spx, spy, depth, rOut, gOut, bOut, mt, mt === MAT.PETAL || mt === MAT.PAPER || mt === MAT.RIBBON);
      }

      // Live atmospheric elements into Stage 1 sub-cell buffer
      const fx = geo.fx;
      const plotSub = (wx, wy, wz, r, g, b, mt, big, force) => {
        const rx = wx * m0 + wy * m3 + wz * m6;
        const ry = wx * m1 + wy * m4 + wz * m7;
        const rz = wx * m2 + wy * m5 + wz * m8;
        const denom = camDist + rz;
        if (denom <= 0.45) return;
        const sc = fov / denom;
        const spx = ((cx + rx * sc) * subSX) | 0;
        const spy = ((cy + ry * sc) * subSY) | 0;
        if (spx < 0 || spx >= subW || spy < 0 || spy >= subH) return;
        const depth = force ? -rz + 2.0 : -rz;
        splatSub(spx, spy, depth, r, g, b, mt, big);
      };

      const activeFx = fxOverride ? Object.assign({}, preset.fx, fxOverride) : (preset.fx || {});
      if (sparkAwake > 0.08) {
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
          plotSub(bx, by, bz, 0.95, 0.78, 0.48, MAT.WING, true, true);
          for (const side of [-1, 1]) {
            for (const [wu, wv] of [[0.08, -0.06], [0.15, -0.10], [0.22, -0.13], [0.14, -0.02], [0.21, -0.03], [0.09, 0.05], [0.15, 0.08]]) {
              plotSub(bx + side * wu * B.size * flap, by + wv * B.size, bz + Math.abs(wu) * B.size * (1 - flap) * 0.8, wc[0], wc[1], wc[2], MAT.WING, true, true);
            }
          }
        }
        const pCol = activeFx.petalCol || [255, 190, 205];
        if (fx.petals.length > 0 || activeFx.petals) {
          const pCount = fx.petals.length > 0 ? fx.petals.length : (mob ? 10 : 16);
          for (let i = 0; i < pCount; i++) {
            const P = fx.petals[i] || { x: Math.sin(i * 2.1) * 1.7, y: -1.8 + (i / pCount) * 3.6, z: Math.cos(i * 1.7) * 1.1, speed: 0.18 + (i % 4) * 0.04, drift: 0.28, phase: i * 1.1 };
            const py = ((P.y + t * P.speed + 2.0) % 4.0) - 2.0;
            const px = P.x + Math.sin(t * 0.9 + P.phase) * P.drift;
            const pz = P.z + Math.cos(t * 0.7 + P.phase) * 0.25;
            const a = 0.65 + 0.35 * Math.sin(t * 2.2 + P.phase);
            plotSub(px, py, pz, (pCol[0] / 255) * a, (pCol[1] / 255) * a, (pCol[2] / 255) * a, MAT.PETAL, true, false);
          }
        }
        const isSnow = Boolean(activeFx.snow);
        for (let i = 0; i < fx.scent.length; i++) {
          const S = fx.scent[i];
          const sy = isSnow
            ? (((S.y + t * S.speed * 1.45 + 2.2) % 4.2) - 2.1)
            : ((((S.y - t * S.speed + 2.2) % 3.8) + 3.8) % 3.8 - 2.0);
          const sx = S.x + Math.sin(t * 0.9 + S.phase) * S.sway;
          const a = (0.38 + 0.62 * (0.5 + 0.5 * Math.sin(t * 2.2 + S.phase))) * sparkAwake;
          const colS = isSnow ? [0.94, 0.98, 1.0] : [preset.scentColor[0] / 255, preset.scentColor[1] / 255, preset.scentColor[2] / 255];
          plotSub(sx, sy, S.z, colS[0] * a, colS[1] * a, colS[2] * a, isSnow ? MAT.SPARK : MAT.SCENT, false, false);
        }
      }

      // 3-Radius Multi-Scale Bloom computed directly from Stage 1 sub-pixel buffer
      compute3RadiusBloom();

      // ---------------------------------------------------------------------
      // STAGE 2: Edge-Aware Contour Matching + Semantic Fill + Dual-Tone CELL_FILL
      // ---------------------------------------------------------------------
      const bgData = bgImgData ? bgImgData.data : null;
      if (bgData) bgData.fill(0);

      let drawCount = 0;
      let edgeCells = 0;
      let interiorCells = 0;
      const matHits = new Uint8Array(10);
      const recordedSamples = fo.collectSamples ? [] : null;

      for (let ri = 0; ri < rows; ri++) {
        const cellRowOff = ri * cols;
        const syBase = ri * CELL_SAMPLES_Y;
        for (let ci = 0; ci < cols; ci++) {
          const cellIdx = cellRowOff + ci;
          if (!cellActive[cellIdx]) continue;

          const sxBase = ci * CELL_SAMPLES_X;
          let sumR = 0, sumG = 0, sumB = 0;
          let lowL = 1e9, highL = -1e9;
          let occLowL = 1e9, occHighL = -1e9;
          let darkR = 0, darkG = 0, darkB = 0;
          let brightR = 0, brightG = 0, brightB = 0;
          let domMat = MAT.NONE, domCnt = 0, occCnt = 0;
          matHits.fill(0);

          const activeBS = bufBloomScale || BLOOM_SCALE;
          for (let py = 0; py < 5; py++) {
            const sy = syBase + py;
            const sRowOff = sy * subW;
            const by = ((sy / activeBS) | 0) * bufBW;
            for (let px = 0; px < 3; px++) {
              const sx = sxBase + px;
              const si = sRowOff + sx;
              const bi = by + ((sx / activeBS) | 0);
              const mt = subM[si];
              const r = subR[si] + GLOW_TINT * glR[bi];
              const g = subG[si] + GLOW_TINT * glG[bi];
              const b = subB[si] + GLOW_TINT * glB[bi];
              sumR += r; sumG += g; sumB += b;
              const l = r * LUMA_R + g * LUMA_G + b * LUMA_B;
              cellLuma[py * 3 + px] = l;
              if (mt !== MAT.NONE) {
                occCnt++;
                const c = ++matHits[mt];
                if (c > domCnt) { domCnt = c; domMat = mt; }
                if (l < occLowL) occLowL = l;
                if (l > occHighL) occHighL = l;
              }
              if (l < lowL) { lowL = l; darkR = r; darkG = g; darkB = b; }
              if (l > highL) { highL = l; brightR = r; brightG = g; brightB = b; }
            }
          }

          if (domMat === MAT.NONE) continue;
          const invN = 1 / SUB_COUNT;
          const meanR = sumR * invN, meanG = sumG * invN, meanB = sumB * invN;
          const peakMean = meanR > meanG ? (meanR > meanB ? meanR : meanB) : (meanG > meanB ? meanG : meanB);
          if (peakMean < DARKEST_LETTER && highL < DARKEST_LETTER * 2.2) continue;

          // Real contour edge: silhouette boundary (<8/15 covered) OR strong contrast across occupied surface pixels
          const silhouetteEdge = occCnt < 8 && (highL - lowL) > Math.max(EDGE_CONTRAST, EDGE_SHARE * highL);
          const internalCrease = occCnt >= 8 && (occHighL - occLowL) > Math.max(0.18, 0.36 * occHighL);
          const isEdge = domMat !== MAT.SPARK && occCnt >= 2 && (silhouetteEdge || internalCrease);
          let ch, frR, frG, frB, bkR, bkG, bkB;

          if (isEdge) {
            let lMean = 0;
            for (let k = 0; k < SUB_COUNT; k++) lMean += cellLuma[k];
            lMean *= invN;
            let norm = 0;
            for (let k = 0; k < SUB_COUNT; k++) {
              const d = cellLuma[k] - lMean;
              cellVec[k] = d;
              norm += d * d;
            }
            norm = Math.sqrt(norm) || 1;
            for (let k = 0; k < SUB_COUNT; k++) cellVec[k] /= norm;

            let bestIdx = 0, bestScore = -2;
            for (let ei = 0; ei < edgeLen; ei++) {
              const eBase = ei * SUB_COUNT;
              let dot = 0;
              for (let k = 0; k < SUB_COUNT; k++) dot += cellVec[k] * edgeShapes[eBase + k];
              if (dot > bestScore) { bestScore = dot; bestIdx = ei; }
            }
            ch = EDGE_CHARS[bestIdx];
            frR = exposeChannel(brightR * EDGE_LIGHT);
            frG = exposeChannel(brightG * EDGE_LIGHT);
            frB = exposeChannel(brightB * EDGE_LIGHT);
            bkR = exposeChannel(darkR + (meanR - darkR) * EDGE_FILL) * CELL_FILL;
            bkG = exposeChannel(darkG + (meanG - darkG) * EDGE_FILL) * CELL_FILL;
            bkB = exposeChannel(darkB + (meanB - darkB) * EDGE_FILL) * CELL_FILL;
            edgeCells++;
          } else {
            ch = pickChar(domMat, ci, ri);
            if (ch === " ") continue;
            frR = exposeChannel(meanR);
            frG = exposeChannel(meanG);
            frB = exposeChannel(meanB);
            bkR = frR * CELL_FILL;
            bkG = frG * CELL_FILL;
            bkB = frB * CELL_FILL;
            interiorCells++;
          }

          if (bgData) {
            const p4 = cellIdx * 4;
            bgData[p4] = Math.min(255, (bkR * 255) | 0);
            bgData[p4 + 1] = Math.min(255, (bkG * 255) | 0);
            bgData[p4 + 2] = Math.min(255, (bkB * 255) | 0);
            bgData[p4 + 3] = 220;
          }

          drawIdx[drawCount] = cellIdx;
          drawChar[drawCount] = ch;
          drawFront[drawCount] = getRgbStr(
            Math.min(255, (frR * 255) | 0),
            Math.min(255, (frG * 255) | 0),
            Math.min(255, (frB * 255) | 0)
          );
          drawCount++;
          if (recordedSamples && recordedSamples.length < 4000) recordedSamples.push(ch);
        }
      }

      // Composite Dual-Tone Cell Fill Grid ONCE (crisp, zero per-cell fillRect overhead)
      if (bgGridCanvas && bgGridCtx && bgImgData && typeof bgGridCtx.putImageData === "function") {
        bgGridCtx.putImageData(bgImgData, 0, 0);
        targetCtx.save();
        targetCtx.globalCompositeOperation = "source-over";
        targetCtx.imageSmoothingEnabled = false;
        targetCtx.drawImage(bgGridCanvas, 0, 0, cols * cellW, rows * cellH);
        targetCtx.restore();
      }

      // Composite 3-Radius Smooth Bloom (screen soft wash + lighter rim luminance)
      if (bloomCanvas && bloomCtx && bloomImgData && typeof bloomCtx.putImageData === "function") {
        const bd = bloomImgData.data;
        const bTotal = bufBW * bufBH;
        for (let i = 0; i < bTotal; i++) {
          const p4 = i * 4;
          bd[p4] = Math.min(255, (glR[i] * 255) | 0);
          bd[p4 + 1] = Math.min(255, (glG[i] * 255) | 0);
          bd[p4 + 2] = Math.min(255, (glB[i] * 255) | 0);
          bd[p4 + 3] = 255;
        }
        bloomCtx.putImageData(bloomImgData, 0, 0);
        targetCtx.save();
        targetCtx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in targetCtx) targetCtx.imageSmoothingQuality = "high";
        targetCtx.globalCompositeOperation = "screen";
        targetCtx.globalAlpha = clamp(0.34 * bloomMult + beatPulse * 0.08, 0.12, 0.62);
        targetCtx.drawImage(bloomCanvas, 0, 0, w, h);
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = clamp(0.38 * bloomMult + beatPulse * 0.08, 0.14, 0.68);
        targetCtx.drawImage(bloomCanvas, 0, 0, w, h);
        targetCtx.restore();
      }

      // Crisp 100% Sharp Foreground Micro-ASCII Pass
      targetCtx.font = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", "Fira Code", Consolas, monospace`;
      targetCtx.textBaseline = "middle";
      targetCtx.textAlign = "center";
      targetCtx.globalCompositeOperation = "source-over";
      if ("filter" in targetCtx) { try { targetCtx.filter = "none"; } catch (_) {} }

      for (let i = 0; i < drawCount; i++) {
        const cellIdx = drawIdx[i];
        const ri = (cellIdx / cols) | 0;
        const ci = cellIdx - ri * cols;
        targetCtx.fillStyle = drawFront[i];
        targetCtx.fillText(drawChar[i], (ci + 0.5) * cellW, (ri + 0.5) * cellH);
      }

      // Twinkling 4-Point Stars, Starlight Comets & Holiday FX Overlay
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
      lastCharsLit = drawCount;
      lastEdgeCells = edgeCells;
      lastInteriorCells = interiorCells;
      if (recordedSamples) fo.collectSamples.push(...recordedSamples);
      return drawCount;
    }

    function drawExportCardOverlay(g, w, h, card) {
      const rec = sanitizePersonalToken(card.recipient, 44);
      const snd = sanitizePersonalToken(card.sender, 36);
      const msg = (card.message || "").trim().slice(0, 200);
      const isTall = h > w;
      const pad = Math.round(w * 0.06);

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

    function setQualityMode(nextTier) {
      if (!QUALITY_TIERS[nextTier]) return qualityTier;
      qualityTier = nextTier;
      lowFpsSeconds = 0;
      activeBloomScale = QUALITY_TIERS[qualityTier].bloomScale;
      const nextMobGeo = isMobile ? QUALITY_TIERS[qualityTier].mobileGeo : false;
      if (nextMobGeo !== useMobileGeo) {
        useMobileGeo = nextMobGeo;
        geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
      }
      if (typeof opts.onQualityChange === "function") opts.onQualityChange(qualityTier);
      return qualityTier;
    }

    function stepAdaptiveFps(dt, measuredFps) {
      if (!adaptiveQuality || dt <= 0) return qualityTier;
      if (Number.isFinite(measuredFps) && measuredFps > 0) fpsSmooth = measuredFps;
      if (fpsSmooth < 30) {
        lowFpsSeconds += dt;
        if (lowFpsSeconds >= 1.5) {
          const idx = QUALITY_ORDER.indexOf(qualityTier);
          if (idx >= 0 && idx < QUALITY_ORDER.length - 1) {
            setQualityMode(QUALITY_ORDER[idx + 1]);
          } else {
            lowFpsSeconds = 0;
          }
        }
      } else {
        lowFpsSeconds = Math.max(0, lowFpsSeconds - dt * 0.5);
      }
      return qualityTier;
    }

    function tick(now) {
      if (!running || destroyed) return;
      const rawDt = lastMs ? (now - lastMs) / 1000 : 1 / 60;
      lastMs = now;
      const dt = clamp(rawDt, 0, 0.05);
      if (rawDt > 0.0005) fpsSmooth += (1 / rawDt - fpsSmooth) * 0.08;
      simTime += dt;
      if (simTime > 1.2) stepAdaptiveFps(dt, fpsSmooth);

      // Smooth center glide when dock opens/collapses
      const cLerp = 1 - Math.exp(-8.5 * dt);
      curCenterX += (targetCenterX - curCenterX) * cLerp;
      curCenterY += (targetCenterY - curCenterY) * cLerp;

      if (autoOrbit) autoYaw += 0.34 * dt;
      if (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002) {
        userYaw += velYaw * dt;
        pitch = clamp(pitch + velPitch * dt, -0.95, 0.95);
        const damp = Math.exp(-5.0 * dt);
        velYaw *= damp; velPitch *= damp;
      }
      if (ctx) renderFrame(ctx, width, height, { dpr, isMobile });
      if (typeof opts.onFrame === "function") opts.onFrame({ time: simTime, dt, fps: fpsSmooth, charsLit: lastCharsLit, qualityTier });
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
      if (bgGridCanvas) { bgGridCanvas.width = 0; bgGridCanvas.height = 0; }
      if (bloomCanvas) { bloomCanvas.width = 0; bloomCanvas.height = 0; }
      rgbCache.clear();
    }
    function setPreset(nextId) {
      const resolved = mapFlowerToAsciiPreset(nextId);
      if (resolved === presetId && geo) return preset;
      presetId = resolved;
      basePreset = getPreset(presetId);
      preset = getEffectivePreset();
      tokens = buildSemanticTokens(preset, personal);
      geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
      return preset;
    }
    function setAtmosphere(atmo) {
      const prevWrapStyle = atmoOverride ? atmoOverride.wrapStyle : null;
      const prevWrapCol = atmoOverride && atmoOverride.wrapColors ? JSON.stringify(atmoOverride.wrapColors) : "";
      const prevRibCol = atmoOverride && atmoOverride.ribbonColors ? JSON.stringify(atmoOverride.ribbonColors) : "";
      atmoOverride = atmo && typeof atmo === "object" ? Object.assign({}, atmo) : null;
      preset = getEffectivePreset();
      tokens = buildSemanticTokens(preset, personal);
      const nextWrapStyle = atmoOverride ? atmoOverride.wrapStyle : null;
      const nextWrapCol = atmoOverride && atmoOverride.wrapColors ? JSON.stringify(atmoOverride.wrapColors) : "";
      const nextRibCol = atmoOverride && atmoOverride.ribbonColors ? JSON.stringify(atmoOverride.ribbonColors) : "";
      if (prevWrapStyle !== nextWrapStyle || prevWrapCol !== nextWrapCol || prevRibCol !== nextRibCol) {
        geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
      }
      return preset;
    }
    function setComposition(compId) {
      if (!COMPOSITION_SCALES[compId]) compId = "signature";
      compositionId = compId;
      compScale = COMPOSITION_SCALES[compId];
      return compositionId;
    }
    function setBeatPulse(val) {
      beatPulse = Number.isFinite(val) ? clamp(val, 0, 1) : 0;
    }
    function setCenterOffset(xFrac, yFrac, immediate) {
      if (Number.isFinite(xFrac)) targetCenterX = clamp(xFrac, 0.2, 0.8);
      if (Number.isFinite(yFrac)) targetCenterY = clamp(yFrac, 0.2, 0.8);
      if (immediate) {
        curCenterX = targetCenterX;
        curCenterY = targetCenterY;
      }
    }
    function setWrapStyle(nextWrap) {
      const map = { frosted: "cellophane", lace_tulle: "cellophane", vintage_kraft: "newspaper", obsidian_gold: "pleated", velvet_maroon: "pleated", blush_silk: "pleated", winter: "winter", none: "none", cellophane: "cellophane", newspaper: "newspaper", pleated: "pleated" };
      const resolved = map[nextWrap] || null;
      if (resolved === wrapOverride) return;
      wrapOverride = resolved;
      geo = buildPresetGeometry(presetId, useMobileGeo, wrapOverride, atmoOverride);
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
      const tier = QUALITY_TIERS[qualityTier] || QUALITY_TIERS.high;
      return {
        presetId,
        preset,
        qualityTier,
        compositionId,
        dpr,
        charsLit: lastCharsLit,
        edgeCells: lastEdgeCells,
        interiorCells: lastInteriorCells,
        cellFill: CELL_FILL,
        lineHeight: LINE_HEIGHT,
        fps: Math.round(fpsSmooth),
        bloomPct: Math.round(smoothstep(1.0, 3.3, simTime) * 100),
        pointCount: geo.cloud.count,
        grid: isMobile ? tier.mobile : tier.desktop,
        isRunning: running,
        isDestroyed: destroyed,
        fxOverride,
      };
    }

    return {
      start, stop, destroy, setPreset, setAtmosphere, setComposition, setBeatPulse, setCenterOffset,
      setQualityMode, stepAdaptiveFps, setWrapStyle, setFxOverride, setPersonalText,
      setCamera, nudgeCamera, zoomBy, resetCamera, setAutoOrbit, replayIntro,
      renderFrame, capturePhotoDataUrl, getStats,
      getTokenStreams: () => ({ ...tokens }),
    };
  }

  return {
    MAT, GOLDEN_ANGLE, CELL_FILL, LINE_HEIGHT, EDGE_CHARS, BLOOM_SCALE, BLOOM_RADII, BLOOM_GAINS, BLOOM_THRESHOLD, GLOW_TINT,
    QUALITY_TIERS, COMPOSITION_SCALES, GRID_DESKTOP, GRID_MOBILE, PRESETS, getPreset, mapFlowerToAsciiPreset, create,
  };
});
