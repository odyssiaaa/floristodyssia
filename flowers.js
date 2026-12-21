/**
 * BotanicalLibrary — 8 Unique 3D Flower Geometries, 7 Themes, & 6 Color Overrides
 * Pure TypedArray parametric builders matching the micro-typography 3D engine.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2.0;
  const GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));
  const POOL_Y = -2.35;
  const STEM_TOP_Y = 0.58;

  // Material IDs
  const MAT_PETAL = 0;
  const MAT_PETAL_ALT = 1; // secondary petal (e.g. iris fall, orchid labellum, sakura throat)
  const MAT_FILAMENT = 2;
  const MAT_TIP = 3;
  const MAT_STEM = 4;
  const MAT_THORN = 5;
  const MAT_LEAF = 6;
  const MAT_EFFECT = 7;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    if (e1 === e0) return x >= e1 ? 1.0 : 0.0;
    const t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function crossNorm(ax, ay, az, bx, by, bz) {
    const cx = ay * bz - az * by;
    const cy = az * bx - ax * bz;
    const cz = ax * by - ay * bx;
    const l = Math.hypot(cx, cy, cz) || 1e-6;
    return [cx / l, cy / l, cz / l];
  }

  function buildGradient(stops, levels) {
    const out = new Array(levels);
    for (let i = 0; i < levels; i++) {
      const t = levels > 1 ? i / (levels - 1) : 0;
      let r = stops[stops.length - 1][1][0];
      let g = stops[stops.length - 1][1][1];
      let b = stops[stops.length - 1][1][2];
      for (let s = 0; s < stops.length - 1; s++) {
        const [t0, c0] = stops[s];
        const [t1, c1] = stops[s + 1];
        if (t >= t0 && t <= t1) {
          const u = (t - t0) / Math.max(t1 - t0, 1e-6);
          r = Math.round(c0[0] + (c1[0] - c0[0]) * u);
          g = Math.round(c0[1] + (c1[1] - c0[1]) * u);
          b = Math.round(c0[2] + (c1[2] - c0[2]) * u);
          break;
        }
      }
      out[i] = `rgb(${r},${g},${b})`;
    }
    return out;
  }

  function gridNormals(pts, U, V, out) {
    for (let iu = 0; iu < U; iu++) {
      const u0 = iu === 0 ? 0 : iu - 1;
      const u1 = iu === U - 1 ? U - 1 : iu + 1;
      for (let iv = 0; iv < V; iv++) {
        const v0 = iv === 0 ? 0 : iv - 1;
        const v1 = iv === V - 1 ? V - 1 : iv + 1;
        const i0u = (u0 * V + iv) * 3;
        const i1u = (u1 * V + iv) * 3;
        const i0v = (iu * V + v0) * 3;
        const i1v = (iu * V + v1) * 3;
        const dux = pts[i1u] - pts[i0u];
        const duy = pts[i1u + 1] - pts[i0u + 1];
        const duz = pts[i1u + 2] - pts[i0u + 2];
        const dvx = pts[i1v] - pts[i0v];
        const dvy = pts[i1v + 1] - pts[i0v + 1];
        const dvz = pts[i1v + 2] - pts[i0v + 2];
        const nx = duy * dvz - duz * dvy;
        const ny = duz * dvx - dux * dvz;
        const nz = dux * dvy - duy * dvx;
        const nl = Math.hypot(nx, ny, nz) || 1e-6;
        const idx = (iu * V + iv) * 3;
        out[idx] = nx / nl;
        out[idx + 1] = ny / nl;
        out[idx + 2] = nz / nl;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Metadata Catalogs
  // -------------------------------------------------------------------------
  const FLOWER_META = [
    {
      id: "peony_higanbana",
      name: "Crimson Peony × Higanbana",
      short: "Peony × Lily",
      desc: "36 kelopak keriting + 24 benang sari",
      defaultWord: "CRIMSON",
      petalStops: [[0.0, [34, 0, 5]], [0.45, [133, 0, 20]], [0.78, [200, 8, 36]], [1.0, [255, 30, 60]]],
      altStops: [[0.0, [48, 0, 8]], [0.55, [165, 10, 32]], [1.0, [255, 76, 104]]],
      filStops: [[0.0, [74, 0, 10]], [0.55, [184, 4, 28]], [1.0, [255, 30, 60]]],
      tipStops: [[0.0, [153, 0, 24]], [0.58, [255, 30, 60]], [1.0, [255, 128, 148]]],
      svg: '<path d="M12 21V11M12 11C8 11 4 8.5 5 5.5c2 1 3.5 0 4.5-1.5C10.5 6 12 6 12 6s1.5 0 2.5-2c1 1.5 2.5 2.5 4.5 1.5 1 3-3 5.5-7 5.5zM9 12l-4 3M15 12l4 3M12 11l-2 4M12 11l2 4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "velvet_rose",
      name: "Velvet Heritage Rose",
      short: "Velvet Rose",
      desc: "32 kelopak spiral golden-angle",
      defaultWord: "BLOOD",
      petalStops: [[0.0, [28, 2, 8]], [0.40, [118, 6, 26]], [0.76, [196, 20, 48]], [1.0, [255, 102, 128]]],
      altStops: [[0.0, [42, 4, 12]], [0.55, [142, 12, 34]], [1.0, [255, 132, 152]]],
      filStops: [[0.0, [68, 4, 14]], [1.0, [198, 28, 52]]],
      tipStops: [[0.0, [145, 22, 38]], [1.0, [255, 130, 148]]],
      svg: '<path d="M12 21v-8m0-1c-3.8 0-6-2.6-6-5.6 2-.2 3.5.7 4 1.6.4-2 1.2-3.5 2-4 .8.5 1.6 2 2 4 .5-.9 2-1.8 4-1.6 0 3-2.2 5.6-6 5.6zm0 4c-2.2 0-3.5 1-4.5 2m4.5-2c2.2 0 3.5 1 4.5 2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "spider_lily",
      name: "Weeping Red Spider Lily",
      short: "Spider Lily",
      desc: "6 kelopak melengkung + 30 sari panjang",
      defaultWord: "HIGANBANA",
      petalStops: [[0.0, [42, 0, 6]], [0.42, [158, 8, 22]], [0.78, [224, 18, 40]], [1.0, [255, 72, 92]]],
      altStops: [[0.0, [56, 2, 10]], [0.6, [190, 12, 32]], [1.0, [255, 92, 110]]],
      filStops: [[0.0, [92, 2, 14]], [0.55, [215, 14, 38]], [1.0, [255, 62, 82]]],
      tipStops: [[0.0, [196, 12, 30]], [0.6, [255, 66, 86]], [1.0, [255, 178, 132]]],
      svg: '<path d="M12 21V11m0 0C8 9 5 11 3.5 14M12 11c4-2 7 0 8.5 3M12 11c-2-5-6-6-9-4M12 11c2-5 6-6 9-4M12 11c-1-6-1-7-3-8M12 11c1-6 1-7 3-8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "royal_iris",
      name: "Royal Violet & Iris",
      short: "Royal Iris",
      desc: "Kelopak ungu royal & jambul emas",
      defaultWord: "IRIS",
      petalStops: [[0.0, [22, 8, 44]], [0.45, [92, 38, 168]], [0.80, [148, 86, 232]], [1.0, [216, 180, 255]]],
      altStops: [[0.0, [16, 6, 36]], [0.50, [68, 28, 142]], [0.84, [218, 168, 52]], [1.0, [255, 224, 128]]],
      filStops: [[0.0, [142, 94, 24]], [1.0, [255, 212, 96]]],
      tipStops: [[0.0, [198, 142, 34]], [1.0, [255, 238, 152]]],
      svg: '<path d="M12 21v-9m0 0c-2-4-2-7 0-9 2 2 2 5 0 9zm0 0c-3.5-1-6.5 1.5-7 5 2.5-.5 4.8-1 7-2.5m0-2.5c3.5-1 6.5 1.5 7 5-2.5-.5-4.8-1-7-2.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "sakura",
      name: "Sakura Blossoms",
      short: "Sakura",
      desc: "Ranting dengan 5 gugusan sakura",
      defaultWord: "SAKURA",
      petalStops: [[0.0, [104, 26, 48]], [0.42, [212, 108, 142]], [0.78, [246, 178, 200]], [1.0, [255, 232, 240]]],
      altStops: [[0.0, [88, 18, 36]], [0.55, [198, 66, 104]], [1.0, [255, 198, 216]]],
      filStops: [[0.0, [168, 52, 82]], [1.0, [255, 198, 142]]],
      tipStops: [[0.0, [214, 128, 64]], [1.0, [255, 232, 168]]],
      svg: '<path d="M3 19C8 15 13 11 20 5M9 14l-1-3M14 10l3 1M12 8c0-2 1.5-3.5 3-3-.2 1.6-1.4 3-3 3zm0 0c-2 0-3.5-1.5-3-3 1.6.2 3 1.4 3 3z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "sacred_lotus",
      name: "Midnight Sacred Lotus",
      short: "Sacred Lotus",
      desc: "32 kelopak simetris di atas daun",
      defaultWord: "LOTUS",
      petalStops: [[0.0, [48, 10, 32]], [0.42, [148, 42, 92]], [0.78, [228, 124, 168]], [1.0, [255, 212, 230]]],
      altStops: [[0.0, [42, 48, 26]], [0.55, [122, 138, 62]], [1.0, [246, 204, 104]]],
      filStops: [[0.0, [148, 106, 28]], [1.0, [248, 208, 96]]],
      tipStops: [[0.0, [204, 152, 42]], [1.0, [255, 236, 154]]],
      svg: '<path d="M4 17h16M12 15c-2.5-3-2.5-7 0-10 2.5 3 2.5 7 0 10zm0 0c-4-1-6.5-4-7-7 3.2.2 5.4 2.2 7 7zm0 0c4-1 6.5-4 7-7-3.2.2-5.4 2.2-7 7z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "stargazer_lily",
      name: "Stargazer Lily",
      short: "Stargazer",
      desc: "Kelopak bintang besar berbintik",
      defaultWord: "STAR",
      petalStops: [[0.0, [52, 6, 24]], [0.38, [178, 26, 78]], [0.74, [238, 118, 160]], [1.0, [255, 236, 244]]],
      altStops: [[0.0, [78, 8, 28]], [0.55, [198, 28, 64]], [1.0, [255, 168, 194]]],
      filStops: [[0.0, [118, 24, 48]], [1.0, [248, 192, 206]]],
      tipStops: [[0.0, [168, 42, 32]], [0.6, [218, 72, 46]], [1.0, [255, 166, 112]]],
      svg: '<path d="M12 21v-8m0 0l-7-3 5-1 2-5 2 5 5 1-7 3zm0 0l-4 5m4-5l4 5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "moonlight_orchid",
      name: "Moonlight Orchid",
      short: "Orchid",
      desc: "3 kuntum anggrek & labellum detail",
      defaultWord: "ORCHID",
      petalStops: [[0.0, [48, 42, 62]], [0.40, [168, 158, 192]], [0.78, [226, 218, 240]], [1.0, [255, 250, 255]]],
      altStops: [[0.0, [54, 4, 24]], [0.52, [168, 24, 68]], [0.85, [236, 162, 74]], [1.0, [255, 218, 142]]],
      filStops: [[0.0, [122, 68, 92]], [1.0, [246, 196, 128]]],
      tipStops: [[0.0, [188, 112, 42]], [1.0, [255, 224, 142]]],
      svg: '<path d="M12 21V13M12 13c-3 0-6.5-1.5-7-4.5 2.5-.5 5 .5 7 3zm0 0c3 0 6.5-1.5 7-4.5-2.5-.5-5 .5-7 3zm0 0c-1.5-3.5-1.5-6.5 0-8.5 1.5 2 1.5 5 0 8.5zm0 1.5c-1.5 1.5-1.5 3.2 0 4 1.5-.8 1.5-2.5 0-4z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
  ];

  const COLOR_META = [
    { id: "default", name: "Asli", swatch: "linear-gradient(135deg,#B81D3A,#FF4D6D)" },
    { id: "blood_maroon", name: "Blood Maroon", swatch: "linear-gradient(135deg,#3B040E,#C8102E)", stops: [[0.0, [32, 2, 8]], [0.46, [128, 6, 26]], [0.80, [204, 16, 44]], [1.0, [255, 58, 86]]] },
    { id: "midnight_violet", name: "Midnight Violet", swatch: "linear-gradient(135deg,#240E4A,#A66CFF)", stops: [[0.0, [20, 6, 40]], [0.46, [84, 34, 156]], [0.80, [152, 88, 238]], [1.0, [224, 188, 255]]] },
    { id: "blush_pink", name: "Blush Pink", swatch: "linear-gradient(135deg,#A63C62,#FFC2D4)", stops: [[0.0, [78, 16, 38]], [0.44, [186, 78, 118]], [0.78, [238, 156, 186]], [1.0, [255, 226, 236]]] },
    { id: "ivory_white", name: "Pure Ivory", swatch: "linear-gradient(135deg,#8C7C82,#FFF6F0)", stops: [[0.0, [52, 46, 52]], [0.44, [162, 150, 154]], [0.78, [228, 218, 214]], [1.0, [255, 250, 245]]] },
    { id: "obsidian_black", name: "Obsidian Black", swatch: "linear-gradient(135deg,#0C0810,#5E1228)", stops: [[0.0, [12, 8, 14]], [0.48, [34, 18, 26]], [0.82, [88, 28, 46]], [1.0, [196, 58, 88]]] },
    { id: "royal_gold", name: "Royal Gold", swatch: "linear-gradient(135deg,#5A3608,#FFE08A)", stops: [[0.0, [48, 24, 4]], [0.46, [154, 96, 18]], [0.80, [228, 168, 48]], [1.0, [255, 236, 158]]] },
  ];

  const EFFECT_META = [
    { id: "blood", name: "Tetesan Darah" },
    { id: "dew", name: "Embun Bening" },
    { id: "petals", name: "Kelopak Gugur" },
    { id: "none", name: "Tanpa Efek" },
  ];

  const THEME_META = [
    {
      id: "blood_moon",
      name: "Gothic Blood Moon",
      swatch: "linear-gradient(135deg,#070307 35%,#7A1026 72%,#D63A48)",
      bgTop: "#090409", bgMid: "#070307", bgBot: "#040104", gloom: "rgba(38,4,12,0.92)",
      orbType: "moon", orbColor: [214, 56, 64], orbRim: [255, 92, 104], haloColor: [185, 20, 38],
      mistRgb: [46, 10, 22], mistAlpha: 96,
      starTint: [232, 128, 140], particleType: "ember", lightning: true,
      poolStops: [[0.0, [52, 0, 8]], [0.55, [192, 12, 28]], [0.86, [255, 30, 60]], [1.0, [255, 142, 158]]],
      cyberRim: false,
    },
    {
      id: "velvet_noir",
      name: "Velvet Maroon Noir",
      swatch: "linear-gradient(135deg,#0C0206 30%,#4E0A1B 70%,#B81D3A)",
      bgTop: "#12040a", bgMid: "#0b0206", bgBot: "#060103", gloom: "rgba(68,10,24,0.88)",
      orbType: "glow", orbColor: [184, 29, 58], orbRim: [255, 128, 148], haloColor: [138, 16, 42],
      mistRgb: [58, 12, 26], mistAlpha: 72,
      starTint: [242, 188, 164], particleType: "gold_dust", lightning: false,
      poolStops: [[0.0, [48, 4, 14]], [0.55, [156, 18, 44]], [0.86, [238, 72, 102]], [1.0, [255, 182, 168]]],
      cyberRim: false,
    },
    {
      id: "midnight_starlight",
      name: "Midnight Starlight",
      swatch: "linear-gradient(135deg,#050814 35%,#1E2A4A 75%,#DCE6FF)",
      bgTop: "#060b1c", bgMid: "#050814", bgBot: "#03040b", gloom: "rgba(18,28,58,0.88)",
      orbType: "moon", orbColor: [232, 236, 248], orbRim: [255, 255, 255], haloColor: [120, 148, 212],
      mistRgb: [28, 38, 68], mistAlpha: 68,
      starTint: [224, 234, 255], particleType: "firefly", lightning: false,
      poolStops: [[0.0, [18, 34, 62]], [0.55, [62, 108, 158]], [0.86, [156, 202, 244]], [1.0, [236, 246, 255]]],
      cyberRim: false,
    },
    {
      id: "violet_dusk",
      name: "Enchanted Violet Dusk",
      swatch: "linear-gradient(135deg,#0F061A 28%,#4B1F72 68%,#C882FF)",
      bgTop: "#1c0b30", bgMid: "#11061e", bgBot: "#080310", gloom: "rgba(74,24,108,0.85)",
      orbType: "moon", orbColor: [204, 156, 248], orbRim: [242, 220, 255], haloColor: [148, 72, 214],
      mistRgb: [58, 24, 88], mistAlpha: 86,
      starTint: [236, 196, 255], particleType: "violet_petal", lightning: false,
      poolStops: [[0.0, [34, 12, 58]], [0.55, [118, 48, 184]], [0.86, [196, 122, 248]], [1.0, [242, 222, 255]]],
      cyberRim: false,
    },
    {
      id: "sakura_night",
      name: "Sakura Night Breeze",
      swatch: "linear-gradient(135deg,#081024 30%,#273B66 68%,#FFB7CE)",
      bgTop: "#0a1632", bgMid: "#081024", bgBot: "#040814", gloom: "rgba(38,44,82,0.85)",
      orbType: "moon", orbColor: [248, 228, 236], orbRim: [255, 246, 250], haloColor: [198, 142, 178],
      mistRgb: [38, 48, 86], mistAlpha: 64,
      starTint: [255, 214, 228], particleType: "sakura", lightning: false,
      poolStops: [[0.0, [26, 36, 68]], [0.55, [92, 112, 162]], [0.86, [238, 168, 196]], [1.0, [255, 232, 242]]],
      cyberRim: false,
    },
    {
      id: "golden_hour",
      name: "Golden Hour Sanctuary",
      swatch: "linear-gradient(135deg,#180A08 25%,#7C3812 68%,#FFCB6B)",
      bgTop: "#240e08", bgMid: "#190a07", bgBot: "#0c0403", gloom: "rgba(138,64,18,0.80)",
      orbType: "sun", orbColor: [255, 206, 118], orbRim: [255, 240, 186], haloColor: [228, 128, 42],
      mistRgb: [108, 52, 22], mistAlpha: 72,
      starTint: [255, 224, 164], particleType: "bokeh", lightning: false,
      poolStops: [[0.0, [52, 24, 8]], [0.55, [172, 96, 24]], [0.86, [248, 188, 72]], [1.0, [255, 238, 178]]],
      cyberRim: false,
    },
    {
      id: "cyber_neon",
      name: "Cyber Neon Botanical",
      swatch: "linear-gradient(135deg,#040408 30%,#FF1E56 66%,#00E5FF)",
      bgTop: "#05040a", bgMid: "#030307", bgBot: "#020104", gloom: "rgba(18,12,38,0.92)",
      orbType: "ring", orbColor: [0, 229, 255], orbRim: [255, 30, 86], haloColor: [0, 186, 228],
      mistRgb: [18, 16, 46], mistAlpha: 68,
      starTint: [120, 238, 255], particleType: "neon", lightning: false,
      poolStops: [[0.0, [14, 12, 34]], [0.55, [0, 168, 212]], [0.86, [255, 30, 86]], [1.0, [186, 250, 255]]],
      cyberRim: true,
    },
  ];

  function getFlowerMeta(id) {
    return FLOWER_META.find((f) => f.id === id) || FLOWER_META[0];
  }

  function getThemeMeta(id) {
    return THEME_META.find((t) => t.id === id) || THEME_META[0];
  }

  function getColorMeta(id) {
    return COLOR_META.find((c) => c.id === id) || COLOR_META[0];
  }

  function buildPalettes(flowerId, colorId, themeId) {
    const fm = getFlowerMeta(flowerId);
    const cm = getColorMeta(colorId);
    const tm = getThemeMeta(themeId);
    const petalStops = cm && cm.stops ? cm.stops : fm.petalStops;
    let altStops = cm && cm.stops ? cm.stops : fm.altStops;
    if (tm.cyberRim && (!cm || !cm.stops)) {
      altStops = [[0.0, [12, 8, 28]], [0.55, [0, 174, 224]], [1.0, [182, 252, 255]]];
    }
    return [
      buildGradient(petalStops, 24),                                                          // MAT_PETAL
      buildGradient(altStops, 16),                                                            // MAT_PETAL_ALT
      buildGradient(fm.filStops, 10),                                                         // MAT_FILAMENT
      buildGradient(fm.tipStops, 10),                                                         // MAT_TIP
      buildGradient([[0.0, [10, 24, 16]], [0.60, [32, 82, 46]], [1.0, [88, 148, 98]]], 10),   // MAT_STEM
      buildGradient([[0.0, [44, 10, 14]], [1.0, [165, 32, 44]]], 8),                          // MAT_THORN
      buildGradient([[0.0, [12, 28, 18]], [0.58, [36, 94, 52]], [1.0, [98, 162, 108]]], 10),  // MAT_LEAF
      buildGradient(tm.poolStops, 12),                                                        // MAT_EFFECT
    ];
  }

  // -------------------------------------------------------------------------
  // Shared Stem / Foliage Builder Helpers
  // -------------------------------------------------------------------------
  function createCollector() {
    const pts = [], nrm = [], mat = [], rim = [], ao = [], spow = [], piv = [], g0 = [], g1 = [], ov = [];
    return {
      pts, nrm, mat, rim, ao, spow, piv, g0, g1, ov,
      push(px, py, pz, nx, ny, nz, m, r, a, sNode, pvx, pvy, pvz, t0, t1, ch = null) {
        pts.push(px, py, pz);
        nrm.push(nx, ny, nz);
        mat.push(m);
        rim.push(r);
        ao.push(a);
        spow.push(Math.pow(sNode, 1.6));
        piv.push(pvx, pvy, pvz);
        g0.push(t0);
        g1.push(t1);
        ov.push(ch);
      },
      finalize(stemRestTip) {
        const count = mat.length;
        return {
          count,
          pts: new Float32Array(pts),
          nrm: new Float32Array(nrm),
          mat: new Uint8Array(mat),
          rim: new Float32Array(rim),
          ao: new Float32Array(ao),
          spow: new Float32Array(spow),
          piv: new Float32Array(piv),
          g0: new Float32Array(g0),
          g1: new Float32Array(g1),
          ov,
          stemRestTip,
        };
      },
    };
  }

  function addCurvedStem(col, opts = {}) {
    const steps = opts.steps || 46;
    const circ = opts.circ || 8;
    const swayX = opts.curveX ?? 0.22;
    const swayZ = opts.curveZ ?? 0.10;
    const baseRad = opts.baseRad ?? 0.058;
    const tipY = opts.tipY ?? STEM_TOP_Y;
    const stemMat = opts.mat ?? MAT_STEM;
    const center = new Float32Array(steps * 3);

    for (let i = 0; i < steps; i++) {
      const s = i / (steps - 1);
      center[i * 3] = Math.sin(s * Math.PI * 1.08) * swayX - 0.07 * s;
      center[i * 3 + 1] = POOL_Y + (tipY - POOL_Y) * s;
      center[i * 3 + 2] = Math.sin(s * Math.PI * 0.85 + 0.5) * swayZ - 0.03 * s;
    }

    const frames = [];
    for (let i = 0; i < steps; i++) {
      const i0 = i === 0 ? 0 : i - 1;
      const i1 = i === steps - 1 ? steps - 1 : i + 1;
      let tx = center[i1 * 3] - center[i0 * 3];
      let ty = center[i1 * 3 + 1] - center[i0 * 3 + 1];
      let tz = center[i1 * 3 + 2] - center[i0 * 3 + 2];
      const tl = Math.hypot(tx, ty, tz) || 1e-6;
      tx /= tl; ty /= tl; tz /= tl;
      const sd = crossNorm(tx, ty, tz, 0, 0, 1);
      const fw = crossNorm(sd[0], sd[1], sd[2], tx, ty, tz);
      frames.push({
        cx: center[i * 3], cy: center[i * 3 + 1], cz: center[i * 3 + 2],
        tx, ty, tz, sd, fw, s: i / (steps - 1),
      });
    }

    for (let i = 0; i < steps; i++) {
      const fr = frames[i];
      const swell = Math.exp(-Math.pow((fr.s - 0.985) / 0.055, 2)) * (opts.swell ?? 0.08);
      const rad = baseRad - 0.01 * fr.s + swell;
      for (let j = 0; j < circ; j++) {
        const th = (TAU * j) / circ;
        const c = Math.cos(th), sn = Math.sin(th);
        const rx = fr.sd[0] * c + fr.fw[0] * sn;
        const ry = fr.sd[1] * c + fr.fw[1] * sn;
        const rz = fr.sd[2] * c + fr.fw[2] * sn;
        col.push(
          fr.cx + rx * rad, fr.cy + ry * rad, fr.cz + rz * rad,
          rx, ry, rz, stemMat, 0.22, 1.0, fr.s,
          fr.cx, fr.cy, fr.cz, 0.75 + fr.s * 2.2, 0.75 + fr.s * 2.2 + 0.09
        );
      }
    }

    function sampleFrame(sVal) {
      const f = clamp(sVal, 0, 1) * (steps - 1);
      const i0 = Math.min(Math.floor(f), steps - 2);
      const fr = frames[i0];
      return {
        pos: [fr.cx, fr.cy, fr.cz],
        tan: [fr.tx, fr.ty, fr.tz],
        sd: fr.sd, fw: fr.fw,
        rad: baseRad - 0.01 * sVal,
      };
    }

    if (opts.thorns) {
      for (const [sNode, ang] of opts.thorns) {
        const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const od = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
        const or = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
        const bx = pos[0] + od[0] * rad * 0.85, by = pos[1] + od[1] * rad * 0.85, bz = pos[2] + od[2] * rad * 0.85;
        const t0 = 0.75 + sNode * 2.2;
        for (let iu = 0; iu < 5; iu++) {
          const u = iu / 4;
          const cr = 0.036 * Math.pow(1 - u, 1.35);
          const hk = -0.075 * u * u;
          for (let iv = 0; iv < 5; iv++) {
            const tv = (TAU * iv) / 5;
            const ct = Math.cos(tv), st = Math.sin(tv);
            const rix = or[0] * ct + tan[0] * st;
            const riy = or[1] * ct + tan[1] * st;
            const riz = or[2] * ct + tan[2] * st;
            col.push(
              bx + od[0] * (u * 0.20) + tan[0] * hk + rix * cr,
              by + od[1] * (u * 0.20) + tan[1] * hk + riy * cr,
              bz + od[2] * (u * 0.20) + tan[2] * hk + riz * cr,
              rix * 0.85 + od[0] * 0.52, riy * 0.85 + od[1] * 0.52, riz * 0.85 + od[2] * 0.52,
              MAT_THORN, 0.2 + 0.65 * u, 1.0, sNode, pos[0], pos[1], pos[2], t0, t0 + 0.28
            );
          }
        }
      }
    }

    if (opts.leaves) {
      const LU = 16, LV = 7;
      const lPts = new Float32Array(LU * LV * 3);
      const lNrm = new Float32Array(LU * LV * 3);
      for (const [sNode, ang, lLen, lWid, archAmp, droopAmp] of opts.leaves) {
        const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const od = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
        const sideD = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
        for (let iu = 0; iu < LU; iu++) {
          const u = iu / (LU - 1);
          const env = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.72) * (1 - 0.35 * Math.pow(u, 2.4));
          const br = 0.08 + u * lLen;
          const archY = (archAmp ?? 0.24) * Math.sin(u * Math.PI * 0.65) - (droopAmp ?? 0.72) * u * u;
          for (let iv = 0; iv < LV; iv++) {
            const v = -1 + (2 * iv) / (LV - 1);
            const vf = Math.abs(v) * 0.06 * Math.sin(u * Math.PI);
            const wl = v * lWid * env;
            const k = (iu * LV + iv) * 3;
            lPts[k] = pos[0] + od[0] * (rad * 0.8 + br) + tan[0] * (archY + vf) + sideD[0] * wl;
            lPts[k + 1] = pos[1] + od[1] * (rad * 0.8 + br) + tan[1] * (archY + vf) + sideD[1] * wl;
            lPts[k + 2] = pos[2] + od[2] * (rad * 0.8 + br) + tan[2] * (archY + vf) + sideD[2] * wl;
          }
        }
        gridNormals(lPts, LU, LV, lNrm);
        const t0 = 0.75 + sNode * 2.2;
        const t1 = Math.min(3.15, t0 + 0.65);
        for (let iu = 0; iu < LU; iu++) {
          const u = iu / (LU - 1);
          for (let iv = 0; iv < LV; iv++) {
            const v = -1 + (2 * iv) / (LV - 1);
            const k = (iu * LV + iv) * 3;
            let nx = lNrm[k], ny = lNrm[k + 1], nz = lNrm[k + 2];
            if (nx * tan[0] + ny * tan[1] + nz * tan[2] < 0) {
              nx = -nx; ny = -ny; nz = -nz;
            }
            const rVal = clamp(v * v * 0.62 + Math.pow(u, 2.2) * 0.35, 0, 0.90);
            col.push(lPts[k], lPts[k + 1], lPts[k + 2], nx, ny, nz, MAT_LEAF, rVal, clamp(0.45 + 0.55 * u, 0, 1), sNode, pos[0], pos[1], pos[2], t0, t1);
          }
        }
      }
    }

    const last = frames[steps - 1];
    return [last.cx, last.cy, last.cz];
  }

  function addStamenArcs(arr, cfg) {
    const {
      rng, count, samples, reachMin, reachMax, archMin, archMax, droopMin, droopMax,
      baseR = 0.08, baseY = 0.24, swirlAmp = 0.24, tipPts = 3, tipStep = 0.045,
      ox = 0, oy = 0, oz = 0,
    } = cfg;
    for (let i = 0; i < count; i++) {
      const ang = (TAU * i) / count + (rng() * 0.16 - 0.08);
      const reach = reachMin + rng() * (reachMax - reachMin);
      const arch = archMin + rng() * (archMax - archMin);
      const droop = droopMin + rng() * (droopMax - droopMin);
      const br = baseR + (i % 3) * 0.04;
      const by = baseY - (i % 3) * 0.03;
      const swirl = (rng() * 2 - 1) * swirlAmp;
      const pts = [];
      for (let j = 0; j < samples; j++) {
        const s = j / (samples - 1);
        const rC = br + reach * Math.pow(s, 0.78);
        const yC = by + arch * Math.sin(s * Math.PI * 0.56) - droop * Math.pow(s, 2.05);
        const aC = ang + swirl * Math.pow(s, 1.3);
        pts.push([ox + Math.cos(aC) * rC, oy + yC, oz + Math.sin(aC) * rC, s]);
      }
      for (let j = 0; j < samples; j++) {
        const p0 = pts[j === 0 ? 0 : j - 1];
        const p1 = pts[j === samples - 1 ? samples - 1 : j + 1];
        let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
        const tl = Math.hypot(tx, ty, tz) || 1e-6;
        tx /= tl; ty /= tl; tz /= tl;
        arr.filPts.push(pts[j][0], pts[j][1], pts[j][2]);
        arr.filNrm.push(tx, ty, tz);
        arr.filRim.push(0.22 + 0.78 * Math.pow(pts[j][3], 1.3));
        arr.filS.push(pts[j][3]);
      }
      const lp = pts[samples - 1];
      const pp = pts[samples - 2];
      let dx = lp[0] - pp[0], dy = lp[1] - pp[1], dz = lp[2] - pp[2];
      const dl = Math.hypot(dx, dy, dz) || 1e-6;
      dx /= dl; dy /= dl; dz /= dl;
      for (let k = 0; k < tipPts; k++) {
        arr.tipPts.push(lp[0] + dx * k * tipStep, lp[1] + dy * k * tipStep, lp[2] + dz * k * tipStep);
        arr.tipNrm.push(dx, dy, dz);
      }
    }
  }

  function makePetalPool(petals, U, V, evalFn, dripIdx) {
    const perPetal = U * V;
    const pCount = petals.length * perPetal;
    const pPtsLocal = new Float32Array(pCount * 3);
    const pPts = new Float32Array(pCount * 3);
    const pNrm = new Float32Array(pCount * 3);
    const pRim = new Float32Array(pCount);
    const pAo = new Float32Array(pCount);
    const pMat = new Uint8Array(pCount);
    const pBreathW = new Float32Array(pCount);
    const onePts = new Float32Array(perPetal * 3);
    const oneNrm = new Float32Array(perPetal * 3);
    const dripLocal = [0, 0, 0];

    for (let p = 0; p < petals.length; p++) {
      const pf = petals[p];
      for (let iu = 0; iu < U; iu++) {
        const u = iu / (U - 1);
        for (let iv = 0; iv < V; iv++) {
          const v = -1 + (2 * iv) / (V - 1);
          const idx = p * perPetal + iu * V + iv;
          const rimStartU = pf.rimStartU ?? 0.74;
          const rimStartV = pf.rimStartV ?? 0.76;
          const tipRim = Math.pow(clamp((u - rimStartU) / (1 - rimStartU), 0, 1), 1.5);
          const sideRim = Math.pow(clamp((Math.abs(v) - rimStartV) / (1 - rimStartV), 0, 1), 1.6) * (0.28 + 0.72 * u);
          pRim[idx] = clamp(Math.max(tipRim, sideRim, pf.rimBonus ? pf.rimBonus(u, v) : 0), 0, 1);
          pAo[idx] = pf.aoBase !== undefined
            ? pf.aoBase + (1 - pf.aoBase) * Math.pow(u, 1.1) * (0.45 + 0.55 * pf.lf)
            : 0.22 + 0.78 * Math.pow(u, 1.15) * (0.45 + 0.55 * pf.lf);
          pMat[idx] = pf.mat ?? MAT_PETAL;
          pBreathW[idx] = pf.lf * u;
        }
      }
    }

    function compute(t) {
      const bud = smoothstep(1.90, 2.55, t);
      for (let p = 0; p < petals.length; p++) {
        const pf = petals[p];
        const bloom = smoothstep(2.20 + pf.outerOrder * 1.15, 3.95 + pf.outerOrder * 1.15, t);
        for (let iu = 0; iu < U; iu++) {
          const u = iu / (U - 1);
          for (let iv = 0; iv < V; iv++) {
            const v = -1 + (2 * iv) / (V - 1);
            const k = (iu * V + iv) * 3;
            evalFn(pf, u, v, bloom, bud, onePts, k, p === dripIdx);
          }
        }
        gridNormals(onePts, U, V, oneNrm);
        const base = p * perPetal * 3;
        const ox = pf.ox ?? 0, oy = pf.oy ?? 0, oz = pf.oz ?? 0;
        for (let i = 0; i < perPetal; i++) {
          const k = i * 3;
          const px = onePts[k], py = onePts[k + 1], pz = onePts[k + 2];
          let nx = oneNrm[k], ny = oneNrm[k + 1], nz = oneNrm[k + 2];
          if (nx * (px - ox) + ny * (py - oy - 0.18) + nz * (pz - oz) < 0) {
            nx = -nx; ny = -ny; nz = -nz;
          }
          pPtsLocal[base + k] = px; pPtsLocal[base + k + 1] = py; pPtsLocal[base + k + 2] = pz;
          pNrm[base + k] = nx; pNrm[base + k + 1] = ny; pNrm[base + k + 2] = nz;
        }
        if (p === dripIdx) {
          const dk = ((U - 1) * V + (V >> 1)) * 3;
          dripLocal[0] = onePts[dk];
          dripLocal[1] = onePts[dk + 1];
          dripLocal[2] = onePts[dk + 2];
        }
      }
    }

    return { pCount, pPtsLocal, pPts, pNrm, pRim, pAo, pMat, pBreathW, dripLocal, compute };
  }

  // -------------------------------------------------------------------------
  // 8 Unique Flower Template Builders
  // -------------------------------------------------------------------------
  function buildFlowerInstance(flowerId) {
    const col = createCollector();
    const stData = { filPts: [], filNrm: [], filRim: [], filS: [], tipPts: [], tipNrm: [] };
    const rng = mulberry32(99);
    let stemTip;
    let petalPool;
    let stamenStart = 2.75;

    if (flowerId === "velvet_rose") {
      stemTip = addCurvedStem(col, {
        thorns: [[0.18, 0.3], [0.30, 2.15], [0.44, 4.1], [0.56, 1.05], [0.68, 3.05], [0.78, 5.15], [0.87, 0.72]],
        leaves: [[0.28, -0.35, 1.42, 0.42, 0.26, 0.42], [0.50, 1.75, 1.34, 0.38, 0.24, 0.40], [0.72, 3.85, 1.25, 0.35, 0.22, 0.36]],
      });
      const petals = [];
      for (let i = 0; i < 32; i++) {
        const lf = i / 31;
        petals.push({
          ang: i * GOLDEN_ANGLE, lf, outerOrder: 1 - lf,
          minTilt: 0.06 + 0.18 * Math.pow(lf, 1.2), maxTilt: 0.18 + 1.02 * Math.pow(lf, 1.05),
          len: 0.56 + 0.68 * Math.pow(lf, 0.8), wid: 0.28 + 0.56 * Math.pow(lf, 0.78),
          baseR: 0.04 + 0.25 * Math.pow(lf, 1.05), baseY: 0.16 * (1 - lf) - 0.10 * Math.pow(lf, 1.15),
          mat: i < 10 ? MAT_PETAL_ALT : MAT_PETAL,
        });
      }
      petalPool = makePetalPool(petals, 16, 11, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.72)), 0), 0.72) * (0.9 + 0.1 * Math.cos(v * 1.57));
        const sinU = Math.sin(u * Math.PI);
        const cupR = (-0.22 * v * v * sinU * (0.45 + 0.55 * (1 - 0.4 * pf.lf)) + 0.14 * sinU) * (0.5 + 0.5 * bloom);
        const curlT = clamp((u - 0.66) / 0.34, 0, 1);
        const openT = pf.minTilt + (pf.maxTilt - pf.minTilt) * bloom;
        const len = pf.len * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const wid = pf.wid * (0.38 + 0.62 * bloom) * (0.3 + 0.7 * bud);
        const lr = pf.baseR * (0.45 + 0.55 * bloom) * bud + u * len * Math.sin(openT) + cupR * Math.cos(openT) * 0.55 + curlT * curlT * (0.14 + 0.32 * pf.lf) * bloom;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) - cupR * Math.sin(openT) * 0.25 - Math.pow(curlT, 2.3) * (0.06 + 0.22 * pf.lf) * bloom;
        let lw = v * wid * wEnv;
        if (isDrip) { ly -= Math.pow(curlT, 1.8) * (1 - Math.abs(v)) * 0.22 * bloom; lw *= 1 - 0.35 * curlT; }
        const ang = pf.ang + (1 - 0.55 * bloom) * (0.52 * (1 - pf.lf) + 0.20) * v * (0.45 + 0.55 * u);
        out[k] = Math.cos(ang) * lr - Math.sin(ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(ang) * lr + Math.cos(ang) * lw;
      }, 31);
      addStamenArcs(stData, { rng, count: 8, samples: 12, reachMin: 0.14, reachMax: 0.24, archMin: 0.18, archMax: 0.28, droopMin: 0.05, droopMax: 0.10, baseR: 0.02, baseY: 0.18, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "spider_lily") {
      stemTip = addCurvedStem(col, { baseRad: 0.052, swell: 0.05, curveX: 0.14, curveZ: 0.08, leaves: [[0.14, 0.2, 1.55, 0.14, 0.18, 0.85], [0.18, 3.2, 1.48, 0.14, 0.16, 0.82]] });
      const petals = [];
      for (let i = 0; i < 6; i++) {
        petals.push({
          ang: (TAU * i) / 6, lf: 0.85, outerOrder: 0.2 + (i % 2) * 0.15,
          phase: i * 1.1, rimStartU: 0.65, rimStartV: 0.58, mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT,
        });
      }
      petalPool = makePetalPool(petals, 22, 9, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.55)), 0), 0.7) * (1 - 0.35 * u);
        const ripple = Math.sin(u * 14.0 + pf.phase) * 0.09 * Math.abs(v) * bloom;
        const flare = u * (1.55 * bloom + 0.35 * bud);
        const curlBack = -Math.pow(u, 1.55) * 1.18 * bloom + Math.sin(u * Math.PI * 0.9) * 0.42 * (1 - 0.35 * bloom);
        const lr = 0.08 * bud + flare * Math.cos(u * 0.55 * bloom) - Math.pow(Math.max(0, u - 0.55), 1.8) * 0.85 * bloom;
        const ly = 0.12 * bud + curlBack + ripple;
        const lw = v * 0.18 * wEnv * (0.4 + 0.6 * bloom);
        const ca = Math.cos(pf.ang), sa = Math.sin(pf.ang);
        out[k] = ca * lr - sa * lw;
        out[k + 1] = ly;
        out[k + 2] = sa * lr + ca * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 30, samples: 30, reachMin: 1.75, reachMax: 2.55, archMin: 0.68, archMax: 1.18, droopMin: 0.85, droopMax: 1.68, baseR: 0.04, baseY: 0.14, swirlAmp: 0.35, tipPts: 4, tipStep: 0.045 });
      stamenStart = 2.4;
    } else if (flowerId === "royal_iris") {
      stemTip = addCurvedStem(col, { baseRad: 0.062, curveX: 0.16, leaves: [[0.14, 0.0, 2.05, 0.24, 1.35, 0.18], [0.22, 2.8, 1.85, 0.22, 1.25, 0.22], [0.35, 4.9, 1.55, 0.20, 0.95, 0.20]] });
      const petals = [];
      // 3 upright arched violet standards
      for (let i = 0; i < 3; i++) {
        petals.push({ kind: "std", ang: (TAU * i) / 3, lf: 0.45, outerOrder: 0.65, mat: MAT_PETAL });
      }
      // 3 broad drooping deep-indigo falls with golden beard crest
      for (let i = 0; i < 3; i++) {
        petals.push({
          kind: "fall", ang: (TAU * i) / 3 + Math.PI / 3, lf: 0.95, outerOrder: 0.15, mat: MAT_PETAL_ALT,
          rimBonus: (u, v) => (Math.abs(v) < 0.24 && u > 0.15 && u < 0.62 ? 0.92 : 0),
        });
      }
      petalPool = makePetalPool(petals, 20, 13, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.68)), 0), 0.60);
        const ruff = Math.sin(v * 9.0 + pf.ang) * 0.07 * u * bloom;
        let lr, ly, lw;
        if (pf.kind === "std") {
          // Upright arching standards kissing near the top
          lr = 0.08 * bud + Math.sin(u * Math.PI * 0.95) * (0.48 + 0.16 * bloom);
          ly = 0.05 + u * (1.28 * (0.55 + 0.45 * bud)) + ruff * 0.35;
          lw = v * 0.42 * wEnv * (0.4 + 0.6 * bloom);
        } else {
          // Wide sweeping drooping falls
          const droop = Math.pow(clamp((u - 0.32) / 0.68, 0, 1), 1.55) * 1.15 * bloom;
          lr = 0.10 * bud + u * (1.42 * (0.4 + 0.6 * bloom));
          ly = 0.12 + 0.26 * Math.sin(u * Math.PI * 0.62) - droop + ruff * 0.5;
          lw = v * 0.56 * wEnv * (0.4 + 0.6 * bloom);
          if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.6) * 0.20 * bloom;
        }
        const ca = Math.cos(pf.ang), sa = Math.sin(pf.ang);
        out[k] = ca * lr - sa * lw;
        out[k + 1] = ly;
        out[k + 2] = sa * lr + ca * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 16, reachMin: 0.42, reachMax: 0.58, archMin: 0.32, archMax: 0.42, droopMin: 0.16, droopMax: 0.24, baseR: 0.04, baseY: 0.20, tipPts: 3, tipStep: 0.03 });
    } else if (flowerId === "sakura") {
      // Arching dark cherry branch with 5 distinct 5-petal notched blossoms
      const branchNodes = [
        [-1.35, -0.35, 0.25], [-0.45, 0.18, 0.08], [0.42, 0.58, -0.10],
        [1.18, 0.88, -0.22], [0.12, -0.32, 0.48],
      ];
      stemTip = addCurvedStem(col, { baseRad: 0.068, swell: 0.02, curveX: 0.42, curveZ: -0.12, tipY: 0.32 });
      // Add secondary sweeping branch twig segments
      const twigPts = 32;
      for (let i = 0; i < twigPts; i++) {
        const s = i / (twigPts - 1);
        const bx = -1.65 + s * 3.15;
        const by = -0.58 + Math.sin(s * Math.PI * 0.62) * 1.48 - 0.15 * s;
        const bz = 0.34 - s * 0.62;
        const rad = 0.065 * (1 - 0.58 * s);
        for (let j = 0; j < 6; j++) {
          const th = (TAU * j) / 6;
          col.push(bx, by + Math.cos(th) * rad, bz + Math.sin(th) * rad, 0, Math.cos(th), Math.sin(th), MAT_STEM, 0.18, 0.9, s, bx, by, bz, 0.9 + s * 1.6, 1.3 + s * 1.6);
        }
      }
      const petals = [];
      branchNodes.forEach(([ox, oy, oz], bi) => {
        const scaleB = bi === 1 || bi === 2 ? 1.0 : 0.78;
        const tiltB = 0.45 + (bi % 2) * 0.28;
        for (let k = 0; k < 5; k++) {
          petals.push({
            ang: (TAU * k) / 5 + bi * 0.45, lf: 0.5 + (bi % 3) * 0.18, outerOrder: bi * 0.14 + k * 0.02,
            ox, oy: oy - 0.35, oz, scaleB, tiltB,
            mat: bi % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT,
            rimStartU: 0.76, rimStartV: 0.78,
          });
        }
        addStamenArcs(stData, {
          rng, count: 6, samples: 10, reachMin: 0.16 * scaleB, reachMax: 0.28 * scaleB,
          archMin: 0.16 * scaleB, archMax: 0.26 * scaleB, droopMin: 0.04, droopMax: 0.08,
          baseR: 0.02, baseY: 0.04, ox, oy: oy - 0.35, oz, tipPts: 2, tipStep: 0.025,
        });
      });
      petalPool = makePetalPool(petals, 14, 10, (pf, u, v, bloom, bud, out, k) => {
        const notch = 1.0 - Math.max(0, 1 - Math.abs(v) * 4.5) * Math.pow(clamp((u - 0.78) / 0.22, 0, 1), 1.3) * 0.24;
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.60)), 0), 0.55) * notch;
        const len = 0.78 * pf.scaleB * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.34 * pf.scaleB * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const cup = -0.09 * v * v * Math.sin(u * Math.PI) * bloom;
        const openT = 0.32 + pf.tiltB * bloom + 0.55 * bloom;
        const lr = 0.05 * pf.scaleB + u * len * Math.sin(openT);
        const ly = u * len * Math.cos(openT) + cup;
        const lw = v * wid * wEnv;
        const ca = Math.cos(pf.ang), sa = Math.sin(pf.ang);
        out[k] = pf.ox + ca * lr - sa * lw;
        out[k + 1] = pf.oy + ly;
        out[k + 2] = pf.oz + sa * lr + ca * lw;
      }, 24);
    } else if (flowerId === "sacred_lotus") {
      stemTip = addCurvedStem(col, { baseRad: 0.068, swell: 0.06, curveX: 0.08, curveZ: 0.05, tipY: 0.28 });
      // Floating wide lily pad near base
      const pr = 1.48;
      for (let ri = 0; ri < 9; ri++) {
        const rn = (ri + 0.5) / 9;
        const cnt = Math.round(12 + 34 * rn);
        for (let j = 0; j < cnt; j++) {
          const ang = (TAU * j) / cnt;
          if (ang > 0.22 && ang < 0.68) continue; // classic lily pad notch
          const px = Math.cos(ang) * rn * pr + 0.25;
          const pz = Math.sin(ang) * rn * pr;
          col.push(px, POOL_Y + 0.14 + Math.sin(rn * 5) * 0.03, pz, 0, 1, 0, MAT_LEAF, rn > 0.88 ? 0.85 : 0.25, 0.72, 0.15, 0.25, POOL_Y + 0.14, 0, 1.2, 2.5);
        }
      }
      // Golden seed pod center dome
      for (let ri = 0; ri < 6; ri++) {
        const rn = (ri + 0.5) / 6;
        const cnt = Math.round(6 + 18 * rn);
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          const rx = Math.cos(a) * rn * 0.34, rz = Math.sin(a) * rn * 0.34;
          col.push(rx, 0.54 - rn * rn * 0.08, rz, rx * 0.4, 0.92, rz * 0.4, MAT_TIP, 0.75, 1.0, 1.0, 0, 0.48, 0, 2.2, 3.2);
        }
      }
      const rings = [[6, 0.38, 0.88, 0.34], [8, 0.68, 1.12, 0.42], [9, 0.96, 1.34, 0.46], [9, 1.22, 1.50, 0.48]];
      const petals = [];
      rings.forEach(([cnt, tilt, plen, pwid], li) => {
        const lf = li / 3;
        for (let k = 0; k < cnt; k++) {
          petals.push({
            ang: (TAU * k) / cnt + li * 0.38, lf, outerOrder: 1 - lf,
            tilt, len: plen, wid: pwid, mat: li === 0 ? MAT_PETAL_ALT : MAT_PETAL,
          });
        }
      });
      petalPool = makePetalPool(petals, 15, 10, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.56)), 0), 0.72) * (1 - 0.15 * u * u);
        const len = pf.len * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const wid = pf.wid * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.12 + pf.tilt * bloom;
        const cup = -0.14 * v * v * Math.sin(u * Math.PI) * bloom;
        const lr = 0.16 * (0.4 + 0.6 * pf.lf) * bud + u * len * Math.sin(openT) + cup * 0.3;
        let ly = -0.16 + u * len * Math.cos(openT) + Math.pow(u, 2.2) * 0.12 * bloom;
        if (isDrip) ly -= Math.pow(clamp((u - 0.75) / 0.25, 0, 1), 1.6) * 0.18 * bloom;
        const lw = v * wid * wEnv;
        const ca = Math.cos(pf.ang), sa = Math.sin(pf.ang);
        out[k] = ca * lr - sa * lw;
        out[k + 1] = ly;
        out[k + 2] = sa * lr + ca * lw;
      }, 31);
      addStamenArcs(stData, { rng, count: 16, samples: 12, reachMin: 0.22, reachMax: 0.34, archMin: 0.22, archMax: 0.34, droopMin: 0.04, droopMax: 0.08, baseR: 0.24, baseY: 0.0, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "stargazer_lily") {
      stemTip = addCurvedStem(col, { baseRad: 0.062, curveX: 0.18, leaves: [[0.24, 0.2, 1.55, 0.26, 0.32, 0.55], [0.46, 2.3, 1.48, 0.24, 0.28, 0.52], [0.68, 4.4, 1.32, 0.22, 0.24, 0.45]] });
      const petals = [];
      for (let i = 0; i < 6; i++) {
        petals.push({
          ang: (TAU * i) / 6, lf: i % 2 === 0 ? 0.55 : 0.90, outerOrder: (i % 2) * 0.25,
          mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT, rimStartU: 0.70, rimStartV: 0.70,
          rimBonus: (u, v) => (u < 0.62 && Math.abs(v) < 0.62 && Math.sin(u * 28 + v * 17) > 0.72 ? 0.58 : 0),
        });
      }
      petalPool = makePetalPool(petals, 20, 13, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.62);
        const len = 1.62 * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.52 * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.22 + (0.98 + (pf.lf > 0.7 ? 0.20 : 0.0)) * bloom;
        const reflex = -Math.pow(clamp((u - 0.55) / 0.45, 0, 1), 1.8) * 0.68 * bloom;
        const flute = Math.sin(v * Math.PI) * 0.07 * u * bloom;
        const lr = 0.06 * bud + u * len * Math.sin(openT);
        let ly = -0.10 + u * len * Math.cos(openT) + reflex + flute;
        if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.5) * 0.22 * bloom;
        const lw = v * wid * wEnv;
        const ca = Math.cos(pf.ang), sa = Math.sin(pf.ang);
        out[k] = ca * lr - sa * lw;
        out[k + 1] = ly;
        out[k + 2] = sa * lr + ca * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 22, reachMin: 0.92, reachMax: 1.08, archMin: 0.68, archMax: 0.84, droopMin: 0.14, droopMax: 0.22, baseR: 0.04, baseY: 0.06, swirlAmp: 0.06, tipPts: 4, tipStep: 0.04 });
    } else if (flowerId === "moonlight_orchid") {
      stemTip = addCurvedStem(col, { baseRad: 0.056, curveX: 0.28, curveZ: -0.06, leaves: [[0.14, 0.35, 1.38, 0.42, 0.16, 0.58], [0.16, 3.25, 1.32, 0.40, 0.14, 0.54]] });
      const orchidHeads = [
        { ox: -0.25, oy: 0.18, oz: 0.22, sc: 1.0, yaw: 0.18 },
        { ox: 0.55, oy: -0.32, oz: -0.12, sc: 0.86, yaw: -0.45 },
        { ox: -0.78, oy: -0.68, oz: 0.38, sc: 0.74, yaw: 0.65 },
      ];
      const petals = [];
      orchidHeads.forEach((hd, hi) => {
        // 2 broad lateral wings + 3 pointed sepals + 1 crimson-gold labellum lip
        const specs = [
          { role: "wing", a: Math.PI / 2, w: 0.54, l: 0.78, m: MAT_PETAL },
          { role: "wing", a: -Math.PI / 2, w: 0.54, l: 0.78, m: MAT_PETAL },
          { role: "sep", a: 0, w: 0.28, l: 0.88, m: MAT_PETAL },
          { role: "sep", a: 2.35, w: 0.26, l: 0.82, m: MAT_PETAL },
          { role: "sep", a: -2.35, w: 0.26, l: 0.82, m: MAT_PETAL },
          { role: "lip", a: Math.PI, w: 0.34, l: 0.52, m: MAT_PETAL_ALT },
        ];
        specs.forEach((sp, si) => {
          petals.push({
            ...sp, ox: hd.ox, oy: hd.oy, oz: hd.oz, sc: hd.sc, hyaw: hd.yaw,
            lf: sp.role === "lip" ? 0.95 : 0.65, outerOrder: hi * 0.2 + si * 0.03,
            mat: sp.m, aoBase: sp.role === "lip" ? 0.32 : 0.48,
          });
        });
      });
      petalPool = makePetalPool(petals, 14, 11, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = pf.role === "wing"
          ? Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.54)), 0), 0.52)
          : Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.68)), 0), 0.65);
        const len = pf.l * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const wid = pf.w * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const cup = pf.role === "lip" ? -0.18 * v * v * Math.sin(u * Math.PI) * bloom : -0.06 * v * v * u;
        const fwd = (pf.role === "lip" ? 0.24 : 0.14) * u * bloom + cup;
        const lx = Math.sin(pf.a) * u * len + Math.cos(pf.a) * v * wid * wEnv;
        const ly = Math.cos(pf.a) * u * len - Math.sin(pf.a) * v * wid * wEnv;
        const cy = Math.cos(pf.hyaw), sy = Math.sin(pf.hyaw);
        out[k] = pf.ox + cy * lx + sy * fwd;
        out[k + 1] = pf.oy + ly;
        out[k + 2] = pf.oz - sy * lx + cy * fwd;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 10, reachMin: 0.14, reachMax: 0.22, archMin: 0.12, archMax: 0.18, droopMin: 0.04, droopMax: 0.08, ox: -0.25, oy: 0.14, oz: 0.28, tipPts: 2, tipStep: 0.03 });
    } else {
      // Default: Crimson Peony x Weeping Higanbana (36 drooping ruffled petals + 24 weeping stamens)
      stemTip = addCurvedStem(col, {
        thorns: [[0.20, 0.25], [0.35, 2.25], [0.50, 4.15], [0.65, 1.15], [0.80, 3.25]],
        leaves: [[0.24, -0.35, 1.50, 0.24, 0.24, 0.72], [0.43, 2.00, 1.44, 0.23, 0.24, 0.72], [0.62, 4.05, 1.30, 0.21, 0.24, 0.72]],
      });
      const layerSpecs = [
        [5, 0.38, 0.62, 0.36, 0.08, 0.24, 0.15],
        [6, 0.60, 0.78, 0.46, 0.14, 0.19, 0.58],
        [6, 0.80, 0.96, 0.56, 0.20, 0.13, 1.02],
        [6, 0.98, 1.12, 0.66, 0.26, 0.07, 1.48],
        [6, 1.12, 1.26, 0.74, 0.32, 0.01, 1.94],
        [7, 1.24, 1.38, 0.82, 0.38, -0.05, 2.40],
      ];
      const petals = [];
      layerSpecs.forEach(([cnt, tilt, plen, pwid, br, by, ph], l) => {
        const lf = l / (layerSpecs.length - 1);
        for (let k = 0; k < cnt; k++) {
          petals.push({
            ang: (TAU * k) / cnt + l * GOLDEN_ANGLE * 0.62, lf, outerOrder: 1 - lf,
            minTilt: 0.10 + 0.20 * Math.pow(lf, 1.15), maxTilt: tilt + 0.04 * Math.sin(k * 2.1 + l),
            len: plen * (0.96 + 0.08 * Math.cos(k * 1.7)), wid: pwid, baseR: br, baseY: by,
            phase: ph + k * 0.85, mat: l < 2 ? MAT_PETAL_ALT : MAT_PETAL,
          });
        }
      });
      petalPool = makePetalPool(petals, 16, 11, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.62)), 0), 0.56);
        const scallop = 1.0 + 0.055 * Math.sin(v * 10.0 + pf.phase) * u * u * bloom;
        const wScale = wEnv * (0.90 + 0.10 * Math.cos(v * Math.PI * 0.5)) * scallop;
        const sinU = Math.sin(u * Math.PI);
        const cupR = (-0.18 * v * v * sinU * (0.55 + 0.45 * (1 - 0.35 * pf.lf)) + 0.12 * sinU) * (0.48 + 0.52 * bloom);
        const ruffle = (Math.sin(v * 10.0 + pf.phase) * 0.08 + Math.sin(v * 17.0 - pf.phase * 1.3) * 0.03) * Math.pow(u, 1.60) * (0.45 + 0.55 * v * v) * bloom;
        const droopT = clamp((u - 0.45) / 0.55, 0, 1);
        const droopY = -Math.pow(droopT, 1.80) * (0.18 + 0.54 * pf.lf) * bloom;
        const openT = pf.minTilt + (pf.maxTilt - pf.minTilt) * bloom;
        const len = pf.len * (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud);
        const wid = pf.wid * (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud);
        const lr = pf.baseR * (0.45 + 0.55 * bloom) * bud + u * len * Math.sin(openT) + droopT * 0.26 * bloom + (cupR + ruffle) * 0.55;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) + ruffle * 0.48 + droopY;
        let lw = v * wid * wScale;
        if (isDrip) {
          const ptT = clamp((u - 0.60) / 0.40, 0, 1);
          ly -= Math.pow(ptT, 1.7) * (1 - Math.abs(v)) * 0.24 * bloom;
          lw *= 1 - 0.40 * Math.pow(ptT, 1.6);
        }
        const ang = pf.ang + (1 - 0.50 * bloom) * (0.48 * (1 - pf.lf) + 0.16) * v * (0.45 + 0.55 * u);
        out[k] = Math.cos(ang) * lr - Math.sin(ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(ang) * lr + Math.cos(ang) * lw;
      }, 35);
      addStamenArcs(stData, { rng, count: 24, samples: 28, reachMin: 1.65, reachMax: 2.35, archMin: 0.48, archMax: 0.82, droopMin: 0.95, droopMax: 1.55, baseR: 0.08, baseY: 0.24, swirlAmp: 0.24, tipPts: 3, tipStep: 0.045 });
    }

    const foliage = col.finalize(stemTip);
    const fCount = stData.filRim.length;
    const tCount = stData.tipPts.length / 3;
    const fRestPts = new Float32Array(stData.filPts);
    const fRestNrm = new Float32Array(stData.filNrm);
    const fRim = new Float32Array(stData.filRim);
    const fS = new Float32Array(stData.filS);
    const tRestPts = new Float32Array(stData.tipPts);
    const tRestNrm = new Float32Array(stData.tipNrm);
    const fDynPts = new Float32Array(fRestPts.length);
    const tDynPts = new Float32Array(tRestPts.length);
    const dripWorld = [0, 0, 0];
    const crown = [0, POOL_Y, 0];
    let cachedFull = false;

    return {
      foliage,
      petalPool,
      fCount, fDynPts, fRestNrm, fRim,
      tCount, tDynPts, tRestNrm,
      dripWorld,
      crown,
      update(t) {
        const stemEase = smoothstep(0.75, 3.05, t);
        const swayX = Math.sin(t * 1.2) * 0.14 * stemEase;
        const swayZ = Math.cos(t * 0.85) * 0.09 * stemEase;
        if (stemEase > 0.005) {
          crown[0] = foliage.stemRestTip[0] * stemEase + swayX * Math.pow(stemEase, 1.6);
          crown[1] = POOL_Y + (foliage.stemRestTip[1] - POOL_Y) * stemEase;
          crown[2] = foliage.stemRestTip[2] * stemEase + swayZ * Math.pow(stemEase, 1.6);
        } else {
          crown[0] = 0; crown[1] = POOL_Y; crown[2] = 0;
        }

        if (t < 1.90) {
          dripWorld[0] = crown[0]; dripWorld[1] = crown[1]; dripWorld[2] = crown[2];
          return { stemEase, swayX, swayZ, hasPetals: false, hasFil: false, hasTip: false };
        }

        if (t >= 5.25) {
          if (!cachedFull) {
            petalPool.compute(5.25);
            cachedFull = true;
          }
          const breath = Math.sin(t * 1.9) * 0.025;
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < petalPool.pCount; i++) {
            const k = i * 3;
            petalPool.pPts[k] = petalPool.pPtsLocal[k] + cx;
            petalPool.pPts[k + 1] = petalPool.pPtsLocal[k + 1] + cy + petalPool.pBreathW[i] * breath;
            petalPool.pPts[k + 2] = petalPool.pPtsLocal[k + 2] + cz;
          }
          dripWorld[0] = petalPool.dripLocal[0] + cx;
          dripWorld[1] = petalPool.dripLocal[1] + cy + breath;
          dripWorld[2] = petalPool.dripLocal[2] + cz;
        } else {
          petalPool.compute(t);
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < petalPool.pCount; i++) {
            const k = i * 3;
            petalPool.pPts[k] = petalPool.pPtsLocal[k] + cx;
            petalPool.pPts[k + 1] = petalPool.pPtsLocal[k + 1] + cy;
            petalPool.pPts[k + 2] = petalPool.pPtsLocal[k + 2] + cz;
          }
          dripWorld[0] = petalPool.dripLocal[0] + cx;
          dripWorld[1] = petalPool.dripLocal[1] + cy;
          dripWorld[2] = petalPool.dripLocal[2] + cz;
        }

        const stEase = smoothstep(stamenStart, 5.2, t);
        const hasFil = fCount > 0 && stEase > 0.02;
        const hasTip = tCount > 0 && stEase > 0.35;
        if (hasFil) {
          const sw = Math.sin(t * 1.8) * 0.036 * stEase;
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < fCount; i++) {
            const k = i * 3;
            fDynPts[k] = fRestPts[k] * stEase + cx + sw * fS[i];
            fDynPts[k + 1] = fRestPts[k + 1] * stEase + cy;
            fDynPts[k + 2] = fRestPts[k + 2] * stEase + cz;
          }
          if (hasTip) {
            for (let i = 0; i < tCount; i++) {
              const k = i * 3;
              tDynPts[k] = tRestPts[k] * stEase + cx + sw;
              tDynPts[k + 1] = tRestPts[k + 1] * stEase + cy;
              tDynPts[k + 2] = tRestPts[k + 2] * stEase + cz;
            }
          }
        }
        return { stemEase, swayX, swayZ, hasPetals: true, hasFil, hasTip };
      },
    };
  }

  window.BotanicalLibrary = {
    POOL_Y,
    STEM_TOP_Y,
    MAT_PETAL,
    MAT_PETAL_ALT,
    MAT_FILAMENT,
    MAT_TIP,
    MAT_STEM,
    MAT_THORN,
    MAT_LEAF,
    MAT_EFFECT,
    FLOWER_META,
    THEME_META,
    COLOR_META,
    EFFECT_META,
    getFlowerMeta,
    getThemeMeta,
    getColorMeta,
    buildPalettes,
    buildFlowerInstance,
  };
})();
