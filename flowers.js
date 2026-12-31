/**
 * BotanicalLibrary — HD 3D Volumetric Edition
 * 18 Unique High-Density 3D Flowers, 6 Zero-Clipping Vessels/Arrangements,
 * 8 Luxury Gift Box Add-Ons, 14 Cinematic Themes, 16 Color Palettes, & 8 Curated Presets.
 * Pure TypedArray parametric builders for 60/90/120+ Hz unified Z-buffer rendering.
 */
(() => {
  "use strict";

  const TAU = Math.PI * 2.0;
  const GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));
  const POOL_Y = -2.35;
  const STEM_TOP_Y = 0.58;

  // Material IDs
  const MAT_PETAL = 0;
  const MAT_PETAL_ALT = 1;
  const MAT_FILAMENT = 2;
  const MAT_TIP = 3;
  const MAT_STEM = 4;
  const MAT_THORN = 5;
  const MAT_LEAF = 6;
  const MAT_EFFECT = 7;
  const MAT_VESSEL = 8; // Opaque/frosted bouquet wrap, velvet gift box walls & cushion
  const MAT_ADDON = 9;  // Plush bear, truffle, parchment scroll
  const MAT_GOLD = 10;  // Gold band, diamond sparkle, ribbon trim
  const MAT_GLASS = 11; // Translucent Obsidian Crystal Vase (2-layer Z-tested glass)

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

  function norm3(x, y, z) {
    const l = Math.hypot(x, y, z) || 1e-6;
    return [x / l, y / l, z / l];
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

  // Exact profile functions shared by vessels, water discs, ribbons, and zero-clip checks
  function bouquetOuterRadius(y) {
    const s = clamp((y - (-2.22)) / 2.30, 0, 1);
    const flare = s > 0.62 ? Math.pow((s - 0.62) / 0.38, 1.55) * 0.28 : 0;
    return 0.15 + s * 0.73 + flare;
  }

  function vaseOuterRadius(y) {
    const s = clamp((y - (-2.30)) / 2.20, 0, 1);
    const belly = 0.24 * Math.sin(clamp(s / 0.70, 0, 1) * Math.PI);
    const neck = -0.08 * Math.exp(-Math.pow((s - 0.80) / 0.13, 2));
    const lip = 0.12 * Math.pow(s, 5.0);
    return 0.44 + belly + neck + lip;
  }

  // -------------------------------------------------------------------------
  // Occasion Filter Metadata & 18 Unique Flowers Metadata
  // -------------------------------------------------------------------------
  const OCCASION_META = [
    { id: "all", label: "Semua" },
    { id: "holiday", label: "Hari Besar" },
    { id: "romantic", label: "Romantis" },
    { id: "classic", label: "Klasik" },
    { id: "mix", label: "Mix Bouquet" },
  ];

  // 10 Complete 1-Click Auto-Craft Holiday & Special Moment Collections
  const HOLIDAY_COLLECTIONS = [
    {
      id: "hari_ibu", emoji: "💐", name: "Hari Ibu", en: "Mother's Day",
      desc: "Peony & Camellia pink, pita emas & kupu-kupu",
      flower: "peony_higanbana", secondaryFlower: "camellia", stemCount: 7, filler: "babys_breath",
      arrangement: "bouquet", wrapPaper: "ivory_silk", ribbonColor: "gold", ribbonStyle: "flowing_tails",
      theme: "rose_gold_dawn", color: "blush_pink", effect: "petals", audio: "music_box",
      word: "BUNDA", fxOverride: { butterflies: true, petals: true },
      greeting: "Terima kasih atas segala kesabaran, doa yang tidak pernah putus, dan rumah yang selalu hangat untuk pulang. Selamat Hari Ibu.",
    },
    {
      id: "natal", emoji: "🎄", name: "Hari Natal", en: "Christmas",
      desc: "Kokina merah-emas, velvet wrap & salju lembut",
      flower: "kokina_bouquet", secondaryFlower: "none", stemCount: 7, filler: "eucalyptus",
      arrangement: "bouquet", wrapPaper: "velvet_maroon", ribbonColor: "crimson", ribbonStyle: "flowing_tails",
      theme: "crimson_eclipse", color: "default", effect: "dew", audio: "music_box",
      word: "NATAL", fxOverride: { snow: true, stars: true },
      greeting: "Semoga damai, kehangatan, dan sukacita Natal selalu menyertai setiap langkahmu dan keluarga tercinta.",
    },
    {
      id: "tahun_baru", emoji: "🎆", name: "Tahun Baru", en: "New Year",
      desc: "Opal Tulips & Lily, kembang api & komet emas",
      flower: "midnight_tulip", secondaryFlower: "stargazer_lily", stemCount: 7, filler: "none",
      arrangement: "bouquet", wrapPaper: "obsidian_gold", ribbonColor: "gold", ribbonStyle: "classic_bow",
      theme: "midnight_starlight", color: "default", effect: "dew", audio: "unethical",
      word: "NEWYEAR", fxOverride: { fireworks: true, comets: true }, timeCapsuleHint: true,
      greeting: "Selamat Tahun Baru. Semoga tahun ini berjalan lebih lapang, membawa kabar baik, dan memberi kita lebih banyak waktu bersama.",
    },
    {
      id: "valentine", emoji: "🌹", name: "Valentine & Anniv", en: "Valentine & Anniversary",
      desc: "Starlit Crimson Roses, pita satin & lentera",
      flower: "velvet_rose", secondaryFlower: "none", stemCount: 7, filler: "babys_breath",
      arrangement: "bouquet", wrapPaper: "velvet_maroon", ribbonColor: "crimson", ribbonStyle: "flowing_tails",
      theme: "blood_moon", color: "blood_maroon", effect: "petals", audio: "unethical",
      word: "FOREVER", fxOverride: { petals: true, lanterns: true, comets: true },
      greeting: "Tidak perlu banyak alasan—aku hanya ingin bilang terima kasih sudah selalu ada dan menemani hariku.",
    },
    {
      id: "idul_fitri", emoji: "🌙", name: "Idul Fitri", en: "Eid Mubarak",
      desc: "Lily of the Valley putih, emas & bulan sabit",
      flower: "lily_of_the_valley", secondaryFlower: "none", stemCount: 7, filler: "eucalyptus",
      arrangement: "bouquet", wrapPaper: "ivory_silk", ribbonColor: "gold", ribbonStyle: "classic_bow",
      theme: "misty_pine", color: "ivory_white", effect: "dew", audio: "music_box",
      word: "FITRI", fxOverride: { crescent: true, stars: true },
      greeting: "Selamat Hari Raya Idul Fitri. Mohon maaf lahir dan batin, semoga berkah dan kedamaian senantiasa menyertai kita.",
    },
    {
      id: "imlek", emoji: "🏮", name: "Imlek", en: "Chinese New Year",
      desc: "Peony crimson & sakura, merah-emas & lentera",
      flower: "peony_higanbana", secondaryFlower: "sakura", stemCount: 7, filler: "none",
      arrangement: "bouquet", wrapPaper: "velvet_maroon", ribbonColor: "gold", ribbonStyle: "wax_strap",
      theme: "crimson_eclipse", color: "blood_maroon", effect: "petals", audio: "rain_piano",
      word: "PROSPER", fxOverride: { lanterns: true, petals: true },
      greeting: "Gong Xi Fa Cai! Semoga tahun baru ini membawa keberuntungan, kesehatan, dan kebahagiaan yang berlimpah.",
    },
    {
      id: "wisuda", emoji: "🎓", name: "Wisuda", en: "Graduation",
      desc: "Sunflowers & Royal Iris, kertas kraft klasik",
      flower: "golden_sunflower", secondaryFlower: "royal_iris", stemCount: 7, filler: "babys_breath",
      arrangement: "bouquet", wrapPaper: "vintage_kraft", ribbonColor: "gold", ribbonStyle: "classic_bow",
      theme: "golden_hour", color: "default", effect: "petals", audio: "rain_piano",
      word: "GRADUATE", fxOverride: { petals: true, stars: true },
      greeting: "Selamat lulus. Aku ikut bangga melihat semua usaha dan malam panjangmu akhirnya sampai di titik ini.",
    },
    {
      id: "ulang_tahun", emoji: "🎂", name: "Ulang Tahun", en: "Birthday",
      desc: "Butterfly Blossoms pastel, kotak kado & kilau",
      flower: "butterfly_blossoms", secondaryFlower: "none", stemCount: 7, filler: "babys_breath",
      arrangement: "bouquet", wrapPaper: "frosted", ribbonColor: "blush", ribbonStyle: "flowing_tails",
      theme: "rose_gold_dawn", color: "default", effect: "petals", audio: "music_box",
      word: "BIRTHDAY", fxOverride: { butterflies: true, petals: true },
      greeting: "Selamat ulang tahun. Semoga tahun ini terasa lebih tenang, sehat, dan dipenuhi hal-hal baik yang kamu tunggu.",
    },
    {
      id: "hari_guru", emoji: "📚", name: "Hari Guru", en: "Teacher's Day",
      desc: "Lavender harum & pita gading elegan",
      flower: "lavender_sprigs", secondaryFlower: "none", stemCount: 7, filler: "eucalyptus",
      arrangement: "bouquet", wrapPaper: "frosted", ribbonColor: "ivory", ribbonStyle: "classic_bow",
      theme: "violet_dusk", color: "pastel_lavender", effect: "dew", audio: "rain_piano",
      word: "TERIMAKASIH", fxOverride: { scent: true, stars: true },
      greeting: "Terima kasih atas kesabaran, ilmu, dan cahaya yang selalu Bapak/Ibu bagikan. Selamat Hari Guru.",
    },
    {
      id: "lekas_sembuh", emoji: "🕊️", name: "Lekas Sembuh & Maaf", en: "Get Well / Apology",
      desc: "Daisy putih, baby's breath & cahaya lembut",
      flower: "daisy_bouquet", secondaryFlower: "babys_breath", stemCount: 7, filler: "babys_breath",
      arrangement: "bouquet", wrapPaper: "ivory_silk", ribbonColor: "ivory", ribbonStyle: "classic_bow",
      theme: "misty_pine", color: "ivory_white", effect: "dew", audio: "music_box",
      word: "PULIH", fxOverride: { scent: true, petals: true },
      greeting: "Semoga harimu segera membaik dan kembali tenang. Aku minta maaf dengan tulus atas apa yang terjadi.",
    },
  ];

  const FLOWER_META = [
    {
      id: "peony_higanbana", name: "Crimson Peony × Higanbana", short: "Peony × Lily",
      latin: "Paeonia suffruticosa × Lycoris radiata",
      meaning: "Romansa, keberanian & kenangan",
      philosophy: "Peony membawa doa kebahagiaan dan kehormatan dalam tradisi Timur, sementara higanbana mengingatkan pada ikatan yang tetap hidup meski berjarak.",
      occasions: ["romantic", "gothic"], recommendedVessel: "vase",
      desc: "36 kelopak keriting + 24 sari", defaultWord: "CRIMSON",
      petalStops: [[0.0, [34, 0, 5]], [0.45, [133, 0, 20]], [0.78, [200, 8, 36]], [1.0, [255, 30, 60]]],
      altStops: [[0.0, [48, 0, 8]], [0.55, [165, 10, 32]], [1.0, [255, 76, 104]]],
      filStops: [[0.0, [74, 0, 10]], [0.55, [184, 4, 28]], [1.0, [255, 30, 60]]],
      tipStops: [[0.0, [153, 0, 24]], [0.58, [255, 30, 60]], [1.0, [255, 128, 148]]],
      svg: '<path d="M12 21V11M12 11C8 11 4 8.5 5 5.5c2 1 3.5 0 4.5-1.5C10.5 6 12 6 12 6s1.5 0 2.5-2c1 1.5 2.5 2.5 4.5 1.5 1 3-3 5.5-7 5.5zM9 12l-4 3M15 12l4 3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "velvet_rose", name: "Velvet Heritage Rose", short: "Velvet Rose",
      latin: "Rosa damascena × gallica",
      meaning: "Cinta sejati & keberanian",
      philosophy: "Dalam tradisi floriography klasik, mawar merah tua adalah pernyataan cinta yang teguh dan berani—diberikan saat perasaan tak lagi cukup hanya disimpan.",
      occasions: ["romantic", "birthday", "apology"], recommendedVessel: "gift_box",
      desc: "32 kelopak spiral golden-angle", defaultWord: "ROSE",
      petalStops: [[0.0, [28, 2, 8]], [0.40, [118, 6, 26]], [0.76, [196, 20, 48]], [1.0, [255, 102, 128]]],
      altStops: [[0.0, [42, 4, 12]], [0.55, [142, 12, 34]], [1.0, [255, 132, 152]]],
      filStops: [[0.0, [68, 4, 14]], [1.0, [198, 28, 52]]],
      tipStops: [[0.0, [145, 22, 38]], [1.0, [255, 130, 148]]],
      svg: '<path d="M12 21v-8m0-1c-3.8 0-6-2.6-6-5.6 2-.2 3.5.7 4 1.6.4-2 1.2-3.5 2-4 .8.5 1.6 2 2 4 .5-.9 2-1.8 4-1.6 0 3-2.2 5.6-6 5.6z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "spider_lily", name: "Weeping Red Spider Lily", short: "Spider Lily",
      latin: "Lycoris radiata",
      meaning: "Kerinduan & ikatan jiwa",
      philosophy: "Di Jepang, higanbana mekar saat pergantian musim sebagai pengingat yang puitis tentang kerinduan, penghormatan, dan pertemuan kembali.",
      occasions: ["gothic", "apology"], recommendedVessel: "vase",
      desc: "6 kelopak lengkung + 30 sari", defaultWord: "HIGANBANA",
      petalStops: [[0.0, [42, 0, 6]], [0.42, [158, 8, 22]], [0.78, [224, 18, 40]], [1.0, [255, 72, 92]]],
      altStops: [[0.0, [56, 2, 10]], [0.6, [190, 12, 32]], [1.0, [255, 92, 110]]],
      filStops: [[0.0, [92, 2, 14]], [0.55, [215, 14, 38]], [1.0, [255, 62, 82]]],
      tipStops: [[0.0, [196, 12, 30]], [0.6, [255, 66, 86]], [1.0, [255, 178, 132]]],
      svg: '<path d="M12 21V11m0 0C8 9 5 11 3.5 14M12 11c4-2 7 0 8.5 3M12 11c-2-5-6-6-9-4M12 11c2-5 6-6 9-4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "royal_iris", name: "Royal Violet & Iris", short: "Royal Iris",
      latin: "Iris germanica",
      meaning: "Kebijaksanaan & harapan baik",
      philosophy: "Dinamai dari dewi pelangi Yunani, iris ungu diberikan untuk menghormati ketajaman budi, kekaguman tulus, dan langkah baru yang penuh percaya diri.",
      occasions: ["graduation", "birthday", "gothic"], recommendedVessel: "vase",
      desc: "Kelopak ungu royal & emas", defaultWord: "IRIS",
      petalStops: [[0.0, [22, 8, 44]], [0.45, [92, 38, 168]], [0.80, [148, 86, 232]], [1.0, [216, 180, 255]]],
      altStops: [[0.0, [16, 6, 36]], [0.50, [68, 28, 142]], [0.84, [218, 168, 52]], [1.0, [255, 224, 128]]],
      filStops: [[0.0, [142, 94, 24]], [1.0, [255, 212, 96]]],
      tipStops: [[0.0, [198, 142, 34]], [1.0, [255, 238, 152]]],
      svg: '<path d="M12 21v-9m0 0c-2-4-2-7 0-9 2 2 2 5 0 9zm0 0c-3.5-1-6.5 1.5-7 5m7-5c3.5-1 6.5 1.5 7 5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "sakura", name: "Sakura Blossoms", short: "Sakura",
      latin: "Prunus serrulata",
      meaning: "Keindahan momen berharga",
      philosophy: "Bunga sakura mekar singkat setiap musim semi untuk mengingatkan kita menghargai kehadiran orang terkasih hari ini sebelum waktu berlalu.",
      occasions: ["romantic", "birthday", "apology"], recommendedVessel: "bouquet",
      desc: "Ranting 5 gugusan sakura", defaultWord: "SAKURA",
      petalStops: [[0.0, [104, 26, 48]], [0.42, [212, 108, 142]], [0.78, [246, 178, 200]], [1.0, [255, 232, 240]]],
      altStops: [[0.0, [88, 18, 36]], [0.55, [198, 66, 104]], [1.0, [255, 198, 216]]],
      filStops: [[0.0, [168, 52, 82]], [1.0, [255, 198, 142]]],
      tipStops: [[0.0, [214, 128, 64]], [1.0, [255, 232, 168]]],
      svg: '<path d="M3 19C8 15 13 11 20 5M9 14l-1-3M14 10l3 1M12 8c0-2 1.5-3.5 3-3-.2 1.6-1.4 3-3 3z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "sacred_lotus", name: "Midnight Sacred Lotus", short: "Sacred Lotus",
      latin: "Nelumbo nucifera",
      meaning: "Keteguhan & kedamaian batin",
      philosophy: "Tumbuh bersih dari dasar air yang gelap, teratai menjadi lambang ketenangan jiwa, ketulusan hati, dan kekuatan untuk pulih.",
      occasions: ["apology", "gothic"], recommendedVessel: "lantern_dome",
      desc: "32 kelopak simetris & daun", defaultWord: "LOTUS",
      petalStops: [[0.0, [48, 10, 32]], [0.42, [148, 42, 92]], [0.78, [228, 124, 168]], [1.0, [255, 212, 230]]],
      altStops: [[0.0, [42, 48, 26]], [0.55, [122, 138, 62]], [1.0, [246, 204, 104]]],
      filStops: [[0.0, [148, 106, 28]], [1.0, [248, 208, 96]]],
      tipStops: [[0.0, [204, 152, 42]], [1.0, [255, 236, 154]]],
      svg: '<path d="M4 17h16M12 15c-2.5-3-2.5-7 0-10 2.5 3 2.5 7 0 10zm0 0c-4-1-6.5-4-7-7 3.2.2 5.4 2.2 7 7zm0 0c4-1 6.5-4 7-7" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "stargazer_lily", name: "Stargazer Lily", short: "Stargazer",
      latin: "Lilium orientalis 'Stargazer'",
      meaning: "Ketulusan & lembaran baru",
      philosophy: "Kelopaknya yang menghadap langit melambangkan niat yang jernih, rasa bangga atas pencapaian, serta keberanian membuka babak baru.",
      occasions: ["graduation", "birthday", "romantic"], recommendedVessel: "bouquet",
      desc: "Kelopak bintang besar berbintik", defaultWord: "STAR",
      petalStops: [[0.0, [52, 6, 24]], [0.38, [178, 26, 78]], [0.74, [238, 118, 160]], [1.0, [255, 236, 244]]],
      altStops: [[0.0, [78, 8, 28]], [0.55, [198, 28, 64]], [1.0, [255, 168, 194]]],
      filStops: [[0.0, [118, 24, 48]], [1.0, [248, 192, 206]]],
      tipStops: [[0.0, [168, 42, 32]], [0.6, [218, 72, 46]], [1.0, [255, 166, 112]]],
      svg: '<path d="M12 21v-8m0 0l-7-3 5-1 2-5 2 5 5 1-7 3zm0 0l-4 5m4-5l4 5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "moonlight_orchid", name: "Moonlight Orchid", short: "Orchid",
      latin: "Phalaenopsis amabilis",
      meaning: "Kekaguman pada keanggunan",
      philosophy: "Anggrek bulan dirayakan sebagai simbol keindahan yang langka dan tenang—hadiah untuk seseorang yang pesonanya tak perlu berisik.",
      occasions: ["romantic", "apology", "graduation"], recommendedVessel: "vase",
      desc: "3 kuntum anggrek & labellum", defaultWord: "ORCHID",
      petalStops: [[0.0, [48, 42, 62]], [0.40, [168, 158, 192]], [0.78, [226, 218, 240]], [1.0, [255, 250, 255]]],
      altStops: [[0.0, [54, 4, 24]], [0.52, [168, 24, 68]], [0.85, [236, 162, 74]], [1.0, [255, 218, 142]]],
      filStops: [[0.0, [122, 68, 92]], [1.0, [246, 196, 128]]],
      tipStops: [[0.0, [188, 112, 42]], [1.0, [255, 224, 142]]],
      svg: '<path d="M12 21V13M12 13c-3 0-6.5-1.5-7-4.5 2.5-.5 5 .5 7 3zm0 0c3 0 6.5-1.5 7-4.5-2.5-.5-5 .5-7 3zm0 0c-1.5-3.5-1.5-6.5 0-8.5 1.5 2 1.5 5 0 8.5z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "blue_dandelion", name: "Blue Dandelion / Wish Puff", short: "Wish Puff",
      latin: "Taraxacum caeruleum",
      meaning: "Doa diam & harapan baru",
      philosophy: "Biji dandelion yang terbawa angin melambangkan doa-doa kecil yang dikirim diam-diam agar kebaikan selalu menemukan penerimanya.",
      occasions: ["birthday", "graduation", "apology"], recommendedVessel: "lantern_dome",
      desc: "Bola biji bercahaya interaktif", defaultWord: "WISH",
      petalStops: [[0.0, [18, 42, 86]], [0.45, [58, 138, 218]], [0.80, [142, 214, 255]], [1.0, [232, 248, 255]]],
      altStops: [[0.0, [28, 62, 118]], [0.55, [86, 168, 240]], [1.0, [220, 246, 255]]],
      filStops: [[0.0, [48, 98, 168]], [1.0, [168, 226, 255]]],
      tipStops: [[0.0, [118, 198, 255]], [1.0, [240, 252, 255]]],
      svg: '<circle cx="12" cy="9" r="5" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.5 2" fill="none"/><path d="M12 21v-7M12 9L9 6m3 3l3-3m-3 3l-3 3m3-3l3 3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
    },
    {
      id: "hydrangea", name: "Hydrangea Cluster", short: "Hortensia",
      latin: "Hydrangea macrophylla",
      meaning: "Rasa syukur & pengertian",
      philosophy: "Rimbunan kelopak hortensia melambangkan ucapan terima kasih atas hati yang mau mendengar, memahami, dan tetap tinggal.",
      occasions: ["apology", "birthday", "romantic"], recommendedVessel: "bouquet",
      desc: "Kubah 22 kuntum 3D rimbun", defaultWord: "BLOOM",
      petalStops: [[0.0, [32, 24, 68]], [0.42, [96, 86, 192]], [0.78, [168, 152, 242]], [1.0, [238, 224, 255]]],
      altStops: [[0.0, [56, 22, 62]], [0.55, [168, 78, 162]], [1.0, [248, 198, 238]]],
      filStops: [[0.0, [108, 92, 168]], [1.0, [228, 212, 255]]],
      tipStops: [[0.0, [168, 146, 232]], [1.0, [252, 242, 255]]],
      svg: '<circle cx="9" cy="8" r="2.2" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="15" cy="8" r="2.2" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="12" cy="5.8" r="2.2" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="12" cy="11" r="2.2" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
    },
    {
      id: "calla_lily", name: "Calla Lily Noir", short: "Calla Lily",
      latin: "Zantedeschia aethiopica",
      meaning: "Ketulusan & wibawa tenang",
      philosophy: "Garis corongnya yang bersih dan modern melambangkan pengabdian yang tenang, kehormatan, serta awal baru yang dewasa.",
      occasions: ["gothic", "graduation", "romantic"], recommendedVessel: "envelope_bouquet",
      desc: "Corong spiral modern & anggun", defaultWord: "CALLA",
      petalStops: [[0.0, [24, 6, 16]], [0.46, [118, 18, 46]], [0.80, [212, 64, 96]], [1.0, [255, 206, 218]]],
      altStops: [[0.0, [42, 10, 22]], [0.55, [148, 28, 62]], [1.0, [246, 142, 168]]],
      filStops: [[0.0, [168, 118, 28]], [1.0, [255, 222, 118]]],
      tipStops: [[0.0, [218, 162, 42]], [1.0, [255, 240, 174]]],
      svg: '<path d="M12 21v-7m0 0c-3.5-1-4.5-6-2-9.5 1.5-1 3.5-1 5 0 2.5 3.5 1.5 8.5-3 9.5zm0-3V7" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "camellia", name: "Camellia Japonica", short: "Camellia",
      latin: "Camellia japonica",
      meaning: "Rindu & pengabdian tulus",
      philosophy: "Dalam tradisi Asia Timur, camellia yang tetap mekar di musim dingin melambangkan kesetiaan dan kerinduan yang hangat.",
      occasions: ["romantic", "apology"], recommendedVessel: "gift_box",
      desc: "7 lapis 42 kelopak simetris", defaultWord: "CAMELLIA",
      petalStops: [[0.0, [42, 4, 14]], [0.45, [158, 16, 48]], [0.78, [232, 68, 102]], [1.0, [255, 198, 212]]],
      altStops: [[0.0, [58, 8, 22]], [0.55, [186, 28, 64]], [1.0, [255, 218, 226]]],
      filStops: [[0.0, [168, 112, 24]], [1.0, [255, 214, 96]]],
      tipStops: [[0.0, [218, 158, 34]], [1.0, [255, 238, 148]]],
      svg: '<circle cx="12" cy="9" r="5.5" stroke="currentColor" stroke-width="1.25" fill="none"/><circle cx="12" cy="9" r="2.6" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-6.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
    },
    {
      id: "midnight_tulip", name: "Midnight Tulip", short: "Midnight Tulip",
      latin: "Tulipa 'Queen of Night'",
      meaning: "Pernyataan cinta & maaf tulus",
      philosophy: "Tulip membawa kejujuran perasaan—cocok untuk menyatakan cinta secara utuh maupun menyampaikan permohonan maaf tanpa berbelit.",
      occasions: ["romantic", "gothic", "birthday"], recommendedVessel: "envelope_bouquet",
      desc: "6 kelopak piala simetris", defaultWord: "TULIP",
      petalStops: [[0.0, [18, 4, 22]], [0.44, [82, 12, 58]], [0.80, [148, 32, 92]], [1.0, [224, 118, 168]]],
      altStops: [[0.0, [28, 6, 30]], [0.55, [104, 18, 72]], [1.0, [238, 142, 188]]],
      filStops: [[0.0, [52, 28, 18]], [1.0, [228, 182, 92]]],
      tipStops: [[0.0, [182, 134, 42]], [1.0, [255, 228, 142]]],
      svg: '<path d="M12 21v-7m0 0c-3.8 0-5.5-2.6-5.5-6.2 1.8-.4 3.1.8 3.6 2 .5-2.2 1.2-3.6 1.9-4.3.7.7 1.4 2.1 1.9 4.3.5-1.2 1.8-2.4 3.6-2 0 3.6-1.7 6.2-5.5 6.2z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "golden_sunflower", name: "Golden Sunflower", short: "Sunflower",
      latin: "Helianthus annuus",
      meaning: "Kehangatan & setia pada cahaya",
      philosophy: "Selalu menoleh ke arah matahari, bunga ini melambangkan kesetiaan yang hangat, optimisme, dan kehadiran yang menerangi hari seseorang.",
      occasions: ["birthday", "graduation"], recommendedVessel: "bouquet",
      desc: "Cakram Fibonacci & 28 kelopak emas", defaultWord: "SUNFLOWER",
      petalStops: [[0.0, [112, 58, 6]], [0.42, [218, 142, 18]], [0.78, [252, 198, 42]], [1.0, [255, 240, 148]]],
      altStops: [[0.0, [88, 42, 6]], [0.52, [196, 118, 16]], [1.0, [255, 218, 92]]],
      filStops: [[0.0, [48, 26, 10]], [1.0, [156, 98, 32]]],
      tipStops: [[0.0, [112, 68, 18]], [1.0, [242, 196, 86]]],
      svg: '<circle cx="12" cy="9" r="3" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-7M12 3.5v2M12 12.5v2M6.5 9h2M15.5 9h2M8.1 5.1l1.4 1.4M14.5 11.5l1.4 1.4M15.9 5.1l-1.4 1.4M9.5 11.5l-1.4 1.4" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
    },
    {
      id: "babys_breath", name: "Baby's Breath Cloud", short: "Baby's Breath",
      latin: "Gypsophila paniculata",
      meaning: "Ketulusan & cinta murni",
      philosophy: "Gugusan kuntum mungil ini melambangkan kasih yang sederhana namun tulus—kehadiran lembut yang melengkapi setiap rangkaian.",
      occasions: ["romantic", "apology", "birthday"], recommendedVessel: "envelope_bouquet",
      desc: "36 kuntum awan mungil rimbun", defaultWord: "CLOUD",
      petalStops: [[0.0, [118, 108, 122]], [0.44, [212, 198, 208]], [0.80, [246, 238, 242]], [1.0, [255, 252, 255]]],
      altStops: [[0.0, [128, 92, 108]], [0.55, [228, 184, 200]], [1.0, [255, 236, 242]]],
      filStops: [[0.0, [42, 72, 48]], [1.0, [168, 208, 174]]],
      tipStops: [[0.0, [212, 202, 208]], [1.0, [255, 252, 250]]],
      svg: '<path d="M12 21v-7m0 0l-4-4m4 4l4-4m-4 4V7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="8" cy="9" r="1.6" fill="currentColor"/><circle cx="16" cy="9" r="1.6" fill="currentColor"/><circle cx="12" cy="6" r="1.8" fill="currentColor"/><circle cx="10" cy="11" r="1.3" fill="currentColor"/><circle cx="14" cy="11" r="1.3" fill="currentColor"/>',
    },
    {
      id: "lavender_sprigs", name: "Lavender Sprigs", short: "Lavender",
      latin: "Lavandula angustifolia",
      meaning: "Ketenangan & kesetiaan",
      philosophy: "Aroma lavender sejak lama dikenal membawa rasa teduh dan damai, diberikan sebagai doa agar hati penerimanya selalu tenang.",
      occasions: ["apology", "birthday", "graduation"], recommendedVessel: "envelope_bouquet",
      desc: "3 tangkai bertingkat ungu-indigo", defaultWord: "LAVENDER",
      petalStops: [[0.0, [34, 18, 68]], [0.44, [112, 76, 198]], [0.80, [178, 146, 248]], [1.0, [238, 224, 255]]],
      altStops: [[0.0, [48, 22, 82]], [0.55, [138, 92, 214]], [1.0, [224, 196, 255]]],
      filStops: [[0.0, [48, 72, 58]], [1.0, [138, 168, 146]]],
      tipStops: [[0.0, [136, 98, 212]], [1.0, [238, 222, 255]]],
      svg: '<path d="M12 21V6M7.5 21l2.5-11M16.5 21L14 10" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="12" cy="6" rx="1.6" ry="2.2" fill="currentColor"/><ellipse cx="10" cy="10" rx="1.3" ry="1.8" fill="currentColor"/><ellipse cx="14" cy="10" rx="1.3" ry="1.8" fill="currentColor"/>',
    },
    {
      id: "hibiscus_crimson", name: "Hibiscus Crimson", short: "Hibiscus",
      latin: "Hibiscus rosa-sinensis",
      meaning: "Pesona hangat & keberanian",
      philosophy: "Kelopak merah terbukanya melambangkan kehangatan hati, semangat hidup, dan keberanian untuk mencintai sepenuh hati.",
      occasions: ["romantic", "birthday"], recommendedVessel: "bouquet",
      desc: "5 kelopak lebar & putik menjulur", defaultWord: "HIBISCUS",
      petalStops: [[0.0, [48, 2, 12]], [0.42, [178, 12, 42]], [0.78, [238, 48, 78]], [1.0, [255, 138, 158]]],
      altStops: [[0.0, [68, 4, 18]], [0.52, [202, 22, 56]], [1.0, [255, 162, 178]]],
      filStops: [[0.0, [148, 18, 38]], [1.0, [255, 128, 148]]],
      tipStops: [[0.0, [218, 148, 28]], [1.0, [255, 236, 138]]],
      svg: '<circle cx="12" cy="9.5" r="2.2" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-7M12 7.3C10.5 4.2 8 4 7.5 6.8c-2.6-.5-3.2 2.4-1 3.8-1.4 2.4 1.2 4.6 3.5 3.1m2-6.4c1.5-3.1 4-3.3 4.5-.5 2.6-.5 3.2 2.4 1 3.8 1.4 2.4-1.2 4.6-3.5 3.1M12 9.5l3-4.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
    },
    {
      id: "black_dahlia", name: "Black Dahlia", short: "Black Dahlia",
      latin: "Dahlia 'Karma Choc'",
      meaning: "Keteguhan & pesona berkarakter",
      philosophy: "Dahlia gelap diberikan kepada pribadi yang kuat, autentik, dan tetap berdiri anggun dengan caranya sendiri.",
      occasions: ["gothic", "romantic"], recommendedVessel: "lantern_dome",
      desc: "56 kelopak geometris gotik", defaultWord: "DAHLIA",
      petalStops: [[0.0, [12, 2, 6]], [0.46, [68, 6, 20]], [0.80, [148, 16, 42]], [1.0, [255, 62, 92]]],
      altStops: [[0.0, [18, 2, 10]], [0.55, [92, 8, 28]], [1.0, [218, 38, 68]]],
      filStops: [[0.0, [78, 12, 22]], [1.0, [218, 118, 86]]],
      tipStops: [[0.0, [168, 32, 48]], [1.0, [255, 168, 142]]],
      svg: '<path d="M12 21v-6M12 4l1.6 3.2 3.4-.6-1.2 3.2 2.4 2.4-3.4.8-.2 3.4-2.6-2.2-2.6 2.2-.2-3.4-3.4-.8 2.4-2.4L7 6.6l3.4.6L12 4z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "lily_of_the_valley", name: "Lily of the Valley", short: "Müge / Lily Bell",
      latin: "Convallaria majalis",
      meaning: "Kembalinya kebahagiaan",
      philosophy: "Lonceng putih mungil ini secara tradisional diberikan pada awal Mei di Prancis sebagai tanda pulihnya rasa bahagia dan ketulusan hati.",
      occasions: ["romantic", "apology", "birthday", "graduation"], recommendedVessel: "bouquet",
      desc: "14 lonceng cahaya menggantung", defaultWord: "LILY",
      petalStops: [[0.0, [148, 142, 134]], [0.42, [218, 214, 206]], [0.78, [246, 244, 236]], [1.0, [255, 252, 228]]],
      altStops: [[0.0, [118, 134, 112]], [0.55, [198, 216, 194]], [1.0, [242, 252, 236]]],
      filStops: [[0.0, [42, 86, 56]], [1.0, [166, 218, 174]]],
      tipStops: [[0.0, [198, 168, 72]], [1.0, [255, 244, 178]]],
      svg: '<path d="M12 21V9c0-4 3-6 7-5M12 11c-2.5 0-3.5 2-3.5 4h7c0-2-1-4-3.5-4zM15.5 7.5c-1.8 0-2.5 1.5-2.5 3h5c0-1.5-.7-3-2.5-3zM8 14c-1.5 0-2.2 1.2-2.2 2.5h4.4C10.2 15.2 9.5 14 8 14z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "butterfly_blossoms", name: "Butterfly Blossoms", short: "Butterfly",
      latin: "Prunus × papilio",
      meaning: "Tumbuh & kebahagiaan ringan",
      philosophy: "Melambangkan fase baru yang penuh kelegaan—doa agar hari-hari ke depan terasa lebih ringan dan membahagiakan.",
      occasions: ["birthday", "romantic", "graduation"], recommendedVessel: "bouquet",
      desc: "Kubah peach & kupu-kupu ASCII", defaultWord: "BUTTERFLY",
      petalStops: [[0.0, [168, 92, 56]], [0.45, [242, 168, 122]], [0.80, [255, 214, 178]], [1.0, [255, 244, 232]]],
      altStops: [[0.0, [178, 138, 96]], [0.55, [244, 212, 178]], [1.0, [255, 250, 244]]],
      filStops: [[0.0, [84, 104, 54]], [1.0, [148, 160, 96]]],
      tipStops: [[0.0, [238, 172, 64]], [1.0, [255, 224, 132]]],
      svg: '<path d="M12 12c-3-4-7-5-7-1 0 2 2 3 4 3-2 1-3 3-1 5 2 1 3-1 4-3 1 2 2 4 4 3 2-2 1-4-1-5 2 0 4-1 4-3 0-4-4-3-7 1z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "daisy_bouquet", name: "Sunlit Daisy", short: "Daisy",
      latin: "Bellis perennis",
      meaning: "Kejujuran & awal yang cerah",
      philosophy: "Bunga aster putih melambangkan hati yang jujur, persahabatan tanpa pamrih, dan semangat memulai hari dengan bersih.",
      occasions: ["birthday", "apology", "graduation"], recommendedVessel: "bouquet",
      desc: "12 daisy putih & inti emas", defaultWord: "SUNLIGHT",
      petalStops: [[0.0, [186, 176, 118]], [0.35, [236, 232, 214]], [0.78, [252, 250, 244]], [1.0, [255, 255, 252]]],
      altStops: [[0.0, [156, 98, 22]], [0.55, [244, 158, 24]], [1.0, [255, 212, 74]]],
      filStops: [[0.0, [82, 118, 42]], [1.0, [148, 186, 86]]],
      tipStops: [[0.0, [244, 172, 32]], [1.0, [255, 228, 112]]],
      svg: '<circle cx="12" cy="9" r="2.6" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-7M12 3.8v2.2M7.8 5.2l1.6 1.5M16.2 5.2l-1.6 1.5M6.2 9h2.2M15.6 9h2.2M7.8 12.8l1.6-1.5M16.2 12.8l-1.6-1.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
    },
    {
      id: "kokina_bouquet", name: "Winter Kokina", short: "Kokina",
      latin: "Ruscus aculeatus",
      meaning: "Keberuntungan & kehangatan rumah",
      philosophy: "Dalam tradisi musim dingin Istanbul, buket kokina merah dihadiahkan sebagai doa keberuntungan dan kehangatan sepanjang tahun baru.",
      occasions: ["birthday", "romantic", "gothic"], recommendedVessel: "bouquet",
      desc: "Beri crimson & salju musim dingin", defaultWord: "KOKINA",
      petalStops: [[0.0, [82, 6, 14]], [0.42, [192, 18, 34]], [0.80, [246, 56, 68]], [1.0, [255, 168, 162]]],
      altStops: [[0.0, [22, 48, 28]], [0.55, [58, 108, 62]], [1.0, [148, 198, 142]]],
      filStops: [[0.0, [68, 86, 54]], [1.0, [132, 162, 106]]],
      tipStops: [[0.0, [255, 166, 64]], [1.0, [255, 232, 168]]],
      svg: '<circle cx="10" cy="8" r="2.2" fill="currentColor"/><circle cx="14" cy="8.5" r="2" fill="currentColor"/><circle cx="12" cy="11.5" r="2.2" fill="currentColor"/><path d="M12 21v-7M12 14l-5-3m5 3l5-3" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
    },
    {
      id: "ribbon_heart", name: "Neon Ribbon Heart", short: "Ribbon Heart",
      latin: "Cor sericum",
      meaning: "Kasih yang hangat & tulus",
      philosophy: "Rangkaian berbentuk hati ini merangkum perasaan sederhana: seseorang sedang memikirkanmu dengan sepenuh rasa.",
      occasions: ["romantic", "birthday"], recommendedVessel: "bouquet",
      desc: "Hati pita neon & 7 mawar", defaultWord: "LOVE",
      petalStops: [[0.0, [84, 8, 44]], [0.44, [212, 26, 108]], [0.80, [252, 92, 168]], [1.0, [255, 204, 232]]],
      altStops: [[0.0, [104, 10, 52]], [0.55, [242, 48, 138]], [1.0, [255, 186, 224]]],
      filStops: [[0.0, [164, 24, 92]], [1.0, [255, 148, 208]]],
      tipStops: [[0.0, [250, 128, 202]], [1.0, [255, 236, 250]]],
      svg: '<path d="M12 20s-7-4.5-7-9.5A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 3c0 5-7 9.5-7 9.5z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" fill="none"/>',
    },
    {
      id: "silk_peonies", name: "Silk Peonies", short: "Silk Peony",
      latin: "Paeonia lactiflora 'Sericum'",
      meaning: "Romansa & doa kebahagiaan",
      philosophy: "Kelopak peony yang berlapis lembut menjadi lambang kasih sayang, kemakmuran batin, dan doa kebahagiaan bagi penerimanya.",
      occasions: ["romantic", "birthday", "graduation"], recommendedVessel: "bouquet",
      desc: "3 peoni sutra & benang cahaya", defaultWord: "SILK",
      petalStops: [[0.0, [74, 12, 46]], [0.38, [196, 48, 104]], [0.74, [250, 108, 150]], [1.0, [255, 212, 226]]],
      altStops: [[0.0, [142, 44, 62]], [0.55, [255, 158, 128]], [1.0, [255, 220, 188]]],
      filStops: [[0.0, [96, 118, 92]], [1.0, [172, 206, 162]]],
      tipStops: [[0.0, [255, 150, 96]], [1.0, [255, 228, 186]]],
      svg: '<circle cx="12" cy="10" r="3.6" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M12 21v-7M12 6.4c0-2 2-3.2 3.6-2M12 6.4c0-2-2-3.2-3.6-2M8.4 10c-2 0-3.2 2-2 3.6M15.6 10c2 0 3.2 2 2 3.6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
    },
  ];

  // 6 Vessels / Arrangements + 8 Luxury Gift Box Add-Ons
  const ARRANGEMENT_META = [
    { id: "single", name: "Single Stem", desc: "Tangkai tunggal dramatis" },
    { id: "bouquet", name: "Velvet Bouquet", desc: "Buket pita & kertas transparan" },
    { id: "vase", name: "Crystal Vase", desc: "Vas kaca kristal obsidian 3D" },
    { id: "gift_box", name: "Luxury Gift Box", desc: "Kotak kado beludru + add-on" },
    { id: "envelope_bouquet", name: "Envelope Bouquet", desc: "Amplop surat antik segel lilin" },
    { id: "lantern_dome", name: "Lantern Dome", desc: "Kubah kaca lentera bercahaya" },
  ];

  const ADDON_META = [
    { id: "ring", name: "Cincin Berlian", desc: "Band emas & permata berkilau" },
    { id: "necklace", name: "Kalung Hati", desc: "Liontin ruby berbingkai emas" },
    { id: "bear", name: "Boneka Beruang", desc: "Plush mini pita maroon" },
    { id: "truffle", name: "Cokelat Truffle", desc: "6 truffle mewah berlapis emas" },
    { id: "scroll", name: "Surat Gulungan", desc: "Gulungan kertas pita emas" },
    { id: "tiara", name: "Mahkota Tiara", desc: "Mahkota tiara kristal berkilau" },
    { id: "pocket_watch", name: "Jam Saku Antik", desc: "Pocket watch emas berukir" },
    { id: "butterfly", name: "Kupu-Kupu Cahaya", desc: "Kupu-kupu 3D bercahaya" },
  ];

  // 16 Color Tint Palettes
  const COLOR_META = [
    { id: "default", name: "Asli", swatch: "linear-gradient(135deg,#B81D3A,#FF4D6D)" },
    { id: "blood_maroon", name: "Blood Maroon", swatch: "linear-gradient(135deg,#3B040E,#C8102E)", stops: [[0.0, [32, 2, 8]], [0.46, [128, 6, 26]], [0.80, [204, 16, 44]], [1.0, [255, 58, 86]]] },
    { id: "abyssal_black_red", name: "Abyssal Black-Red", swatch: "linear-gradient(135deg,#0B0104,#8E0A24)", stops: [[0.0, [12, 1, 5]], [0.50, [68, 4, 16]], [0.84, [148, 12, 36]], [1.0, [255, 48, 78]]] },
    { id: "burgundy_wine", name: "Burgundy Wine", swatch: "linear-gradient(135deg,#280514,#9E2448)", stops: [[0.0, [28, 4, 12]], [0.46, [98, 16, 42]], [0.80, [168, 38, 76]], [1.0, [238, 118, 148]]] },
    { id: "midnight_violet", name: "Midnight Violet", swatch: "linear-gradient(135deg,#240E4A,#A66CFF)", stops: [[0.0, [20, 6, 40]], [0.46, [84, 34, 156]], [0.80, [152, 88, 238]], [1.0, [224, 188, 255]]] },
    { id: "pastel_lavender", name: "Pastel Lavender", swatch: "linear-gradient(135deg,#685296,#EADFFF)", stops: [[0.0, [62, 46, 98]], [0.46, [142, 118, 198]], [0.80, [206, 188, 244]], [1.0, [246, 238, 255]]] },
    { id: "twilight_blue", name: "Twilight Blue", swatch: "linear-gradient(135deg,#0C1C44,#6EC1FF)", stops: [[0.0, [10, 22, 54]], [0.46, [44, 96, 178]], [0.80, [110, 193, 255]], [1.0, [222, 244, 255]]] },
    { id: "emerald_velvet", name: "Emerald Velvet", swatch: "linear-gradient(135deg,#06261A,#44D19E)", stops: [[0.0, [6, 30, 20]], [0.46, [18, 108, 76]], [0.80, [68, 209, 158]], [1.0, [198, 252, 232]]] },
    { id: "forest_emerald", name: "Forest Emerald", swatch: "linear-gradient(135deg,#061B12,#369E6B)", stops: [[0.0, [6, 24, 14]], [0.48, [18, 78, 48]], [0.82, [58, 158, 108]], [1.0, [186, 242, 208]]] },
    { id: "blush_pink", name: "Blush Pink", swatch: "linear-gradient(135deg,#A63C62,#FFC2D4)", stops: [[0.0, [78, 16, 38]], [0.44, [186, 78, 118]], [0.78, [238, 156, 186]], [1.0, [255, 226, 236]]] },
    { id: "sunset_coral", name: "Sunset Coral", swatch: "linear-gradient(135deg,#7A2028,#FF9472)", stops: [[0.0, [68, 16, 20]], [0.46, [188, 66, 58]], [0.80, [248, 134, 98]], [1.0, [255, 218, 192]]] },
    { id: "champagne_pearl", name: "Champagne Pearl", swatch: "linear-gradient(135deg,#7A6254,#FBE8D6)", stops: [[0.0, [62, 46, 38]], [0.46, [168, 134, 112]], [0.80, [232, 204, 182]], [1.0, [255, 244, 234]]] },
    { id: "frost_silver", name: "Frost Silver", swatch: "linear-gradient(135deg,#3A4658,#E8F2FF)", stops: [[0.0, [34, 42, 58]], [0.46, [118, 136, 164]], [0.80, [198, 216, 238]], [1.0, [244, 250, 255]]] },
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

  // 10 Cinematic Themes
  const THEME_META = [
    {
      id: "blood_moon", name: "Gothic Blood Moon",
      swatch: "linear-gradient(135deg,#070307 35%,#7A1026 72%,#D63A48)",
      bgTop: "#090409", bgMid: "#070307", bgBot: "#040104", gloom: "rgba(38,4,12,0.92)",
      orbType: "moon", orbColor: [214, 56, 64], orbRim: [255, 92, 104], haloColor: [185, 20, 38],
      mistRgb: [46, 10, 22], mistAlpha: 96, starTint: [232, 128, 140], particleType: "ember", lightning: true,
      poolStops: [[0.0, [52, 0, 8]], [0.55, [192, 12, 28]], [0.86, [255, 30, 60]], [1.0, [255, 142, 158]]], cyberRim: false,
    },
    {
      id: "crimson_eclipse", name: "Crimson Eclipse",
      swatch: "linear-gradient(135deg,#050103 28%,#1A040A 58%,#FF2E4D)",
      bgTop: "#0a0206", bgMid: "#050103", bgBot: "#020001", gloom: "rgba(56,6,16,0.90)",
      orbType: "eclipse", orbColor: [18, 4, 8], orbRim: [255, 42, 72], haloColor: [220, 28, 56],
      mistRgb: [52, 8, 18], mistAlpha: 88, starTint: [255, 142, 158], particleType: "ember", lightning: true,
      poolStops: [[0.0, [36, 0, 6]], [0.55, [168, 8, 28]], [0.86, [255, 42, 72]], [1.0, [255, 162, 178]]], cyberRim: false,
    },
    {
      id: "velvet_noir", name: "Velvet Maroon Noir",
      swatch: "linear-gradient(135deg,#0C0206 30%,#4E0A1B 70%,#B81D3A)",
      bgTop: "#12040a", bgMid: "#0b0206", bgBot: "#060103", gloom: "rgba(68,10,24,0.88)",
      orbType: "glow", orbColor: [184, 29, 58], orbRim: [255, 128, 148], haloColor: [138, 16, 42],
      mistRgb: [58, 12, 26], mistAlpha: 72, starTint: [242, 188, 164], particleType: "gold_dust", lightning: false,
      poolStops: [[0.0, [48, 4, 14]], [0.55, [156, 18, 44]], [0.86, [238, 72, 102]], [1.0, [255, 182, 168]]], cyberRim: false,
    },
    {
      id: "rose_gold_dawn", name: "Rose Gold Dawn",
      swatch: "linear-gradient(135deg,#241016 25%,#9E4B5A 65%,#F8D4B4)",
      bgTop: "#2c141c", bgMid: "#1b0b12", bgBot: "#0e0509", gloom: "rgba(148,72,82,0.75)",
      orbType: "sun", orbColor: [250, 206, 182], orbRim: [255, 240, 224], haloColor: [212, 124, 132],
      mistRgb: [112, 54, 68], mistAlpha: 70, starTint: [255, 224, 212], particleType: "bokeh", lightning: false,
      poolStops: [[0.0, [68, 28, 36]], [0.55, [178, 92, 102]], [0.86, [248, 192, 168]], [1.0, [255, 240, 228]]], cyberRim: false,
    },
    {
      id: "midnight_starlight", name: "Midnight Starlight",
      swatch: "linear-gradient(135deg,#050814 35%,#1E2A4A 75%,#DCE6FF)",
      bgTop: "#060b1c", bgMid: "#050814", bgBot: "#03040b", gloom: "rgba(18,28,58,0.88)",
      orbType: "moon", orbColor: [232, 236, 248], orbRim: [255, 255, 255], haloColor: [120, 148, 212],
      mistRgb: [28, 38, 68], mistAlpha: 68, starTint: [224, 234, 255], particleType: "firefly", lightning: false,
      poolStops: [[0.0, [18, 34, 62]], [0.55, [62, 108, 158]], [0.86, [156, 202, 244]], [1.0, [236, 246, 255]]], cyberRim: false,
    },
    {
      id: "misty_pine", name: "Misty Pine Forest",
      swatch: "linear-gradient(135deg,#040E0C 30%,#123C32 68%,#7CE0C0)",
      bgTop: "#081c18", bgMid: "#051210", bgBot: "#020806", gloom: "rgba(14,48,38,0.88)",
      orbType: "moon", orbColor: [204, 238, 226], orbRim: [238, 255, 248], haloColor: [72, 168, 138],
      mistRgb: [22, 58, 48], mistAlpha: 96, starTint: [188, 246, 226], particleType: "firefly", lightning: false,
      poolStops: [[0.0, [10, 38, 30]], [0.55, [34, 118, 92]], [0.86, [118, 216, 182]], [1.0, [224, 255, 244]]], cyberRim: false,
    },
    {
      id: "violet_dusk", name: "Enchanted Violet Dusk",
      swatch: "linear-gradient(135deg,#0F061A 28%,#4B1F72 68%,#C882FF)",
      bgTop: "#1c0b30", bgMid: "#11061e", bgBot: "#080310", gloom: "rgba(74,24,108,0.85)",
      orbType: "moon", orbColor: [204, 156, 248], orbRim: [242, 220, 255], haloColor: [148, 72, 214],
      mistRgb: [58, 24, 88], mistAlpha: 86, starTint: [236, 196, 255], particleType: "violet_petal", lightning: false,
      poolStops: [[0.0, [34, 12, 58]], [0.55, [118, 48, 184]], [0.86, [196, 122, 248]], [1.0, [242, 222, 255]]], cyberRim: false,
    },
    {
      id: "sakura_night", name: "Sakura Night Breeze",
      swatch: "linear-gradient(135deg,#081024 30%,#273B66 68%,#FFB7CE)",
      bgTop: "#0a1632", bgMid: "#081024", bgBot: "#040814", gloom: "rgba(38,44,82,0.85)",
      orbType: "moon", orbColor: [248, 228, 236], orbRim: [255, 246, 250], haloColor: [198, 142, 178],
      mistRgb: [38, 48, 86], mistAlpha: 64, starTint: [255, 214, 228], particleType: "sakura", lightning: false,
      poolStops: [[0.0, [26, 36, 68]], [0.55, [92, 112, 162]], [0.86, [238, 168, 196]], [1.0, [255, 232, 242]]], cyberRim: false,
    },
    {
      id: "golden_hour", name: "Golden Hour Sanctuary",
      swatch: "linear-gradient(135deg,#180A08 25%,#7C3812 68%,#FFCB6B)",
      bgTop: "#240e08", bgMid: "#190a07", bgBot: "#0c0403", gloom: "rgba(138,64,18,0.80)",
      orbType: "sun", orbColor: [255, 206, 118], orbRim: [255, 240, 186], haloColor: [228, 128, 42],
      mistRgb: [108, 52, 22], mistAlpha: 72, starTint: [255, 224, 164], particleType: "bokeh", lightning: false,
      poolStops: [[0.0, [52, 24, 8]], [0.55, [172, 96, 24]], [0.86, [248, 188, 72]], [1.0, [255, 238, 178]]], cyberRim: false,
    },
    {
      id: "cyber_neon", name: "Cyber Neon Botanical",
      swatch: "linear-gradient(135deg,#040408 30%,#FF1E56 66%,#00E5FF)",
      bgTop: "#05040a", bgMid: "#030307", bgBot: "#020104", gloom: "rgba(18,12,38,0.92)",
      orbType: "ring", orbColor: [0, 229, 255], orbRim: [255, 30, 86], haloColor: [0, 186, 228],
      mistRgb: [18, 16, 46], mistAlpha: 68, starTint: [120, 238, 255], particleType: "neon", lightning: false,
      poolStops: [[0.0, [14, 12, 34]], [0.55, [0, 168, 212]], [0.86, [255, 30, 86]], [1.0, [186, 250, 255]]], cyberRim: true,
    },
    {
      id: "aurora_night", name: "Aurora Borealis Night",
      swatch: "linear-gradient(135deg,#040914 28%,#0E5A5E 64%,#7C5CFF)",
      bgTop: "#040d1d", bgMid: "#040914", bgBot: "#02050c", gloom: "rgba(10,42,56,0.86)",
      orbType: "moon", orbColor: [216, 244, 242], orbRim: [128, 255, 224], haloColor: [42, 198, 182],
      mistRgb: [16, 52, 68], mistAlpha: 74, starTint: [186, 252, 242], particleType: "aurora", lightning: false, aurora: true,
      poolStops: [[0.0, [10, 34, 48]], [0.55, [32, 148, 146]], [0.86, [128, 246, 218]], [1.0, [224, 255, 248]]], cyberRim: false,
    },
    {
      id: "candlelight_cathedral", name: "Candlelight Cathedral",
      swatch: "linear-gradient(135deg,#100506 28%,#5E1A18 64%,#F2AE54)",
      bgTop: "#1a0808", bgMid: "#100506", bgBot: "#070203", gloom: "rgba(92,28,16,0.86)",
      orbType: "rose_window", orbColor: [242, 174, 84], orbRim: [255, 228, 168], haloColor: [192, 82, 34],
      mistRgb: [68, 22, 16], mistAlpha: 76, starTint: [255, 214, 152], particleType: "gold_dust", lightning: false,
      poolStops: [[0.0, [48, 14, 8]], [0.55, [162, 68, 24]], [0.86, [242, 174, 84]], [1.0, [255, 236, 178]]], cyberRim: false,
    },
    {
      id: "rainy_window", name: "Rainy Window Noir",
      swatch: "linear-gradient(135deg,#070910 30%,#242C44 68%,#C85C76)",
      bgTop: "#0a0e1a", bgMid: "#070910", bgBot: "#04050a", gloom: "rgba(26,32,54,0.88)",
      orbType: "moon", orbColor: [196, 204, 228], orbRim: [232, 238, 255], haloColor: [108, 122, 168],
      mistRgb: [30, 36, 58], mistAlpha: 92, starTint: [204, 214, 238], particleType: "rain", lightning: true,
      poolStops: [[0.0, [18, 22, 38]], [0.55, [68, 82, 122]], [0.86, [188, 108, 134]], [1.0, [238, 224, 238]]], cyberRim: false,
    },
    {
      id: "celestial_nebula", name: "Celestial Nebula",
      swatch: "linear-gradient(135deg,#090314 26%,#6A1B6E 62%,#FF6BA6)",
      bgTop: "#140626", bgMid: "#090314", bgBot: "#04010a", gloom: "rgba(86,20,92,0.86)",
      orbType: "nebula", orbColor: [242, 136, 198], orbRim: [148, 218, 255], haloColor: [152, 48, 186],
      mistRgb: [58, 18, 82], mistAlpha: 78, starTint: [244, 206, 255], particleType: "stardust", lightning: false,
      poolStops: [[0.0, [34, 8, 56]], [0.55, [138, 42, 148]], [0.86, [255, 118, 188]], [1.0, [232, 242, 255]]], cyberRim: false,
    },
  ];

  // Modular Bouquet, Packaging, Ribbon & DNA Lab Metadata
  const STEM_COUNT_META = [
    { count: 1, label: "1 Tangkai" },
    { count: 3, label: "3 Mini" },
    { count: 7, label: "7 Classic" },
    { count: 12, label: "12 Grand" },
  ];

  const FILLER_META = [
    { id: "none", name: "Tanpa Filler" },
    { id: "babys_breath", name: "Baby's Breath" },
    { id: "lavender", name: "Lavender Sprigs" },
    { id: "eucalyptus", name: "Silver Eucalyptus" },
  ];

  const WRAP_META = [
    { id: "velvet_maroon", name: "Velvet Maroon", stops: [[0.0, [48, 8, 18]], [0.55, [132, 30, 54]], [0.86, [224, 134, 154]], [1.0, [255, 220, 230]]] },
    { id: "frosted", name: "Frosted Cellophane", stops: [[0.0, [86, 82, 102]], [0.55, [178, 174, 196]], [0.88, [236, 232, 246]], [1.0, [255, 252, 255]]] },
    { id: "obsidian_gold", name: "Obsidian & Gold", stops: [[0.0, [10, 8, 14]], [0.58, [34, 24, 34]], [0.86, [122, 82, 42]], [1.0, [246, 206, 128]]] },
    { id: "vintage_kraft", name: "Vintage Kraft", stops: [[0.0, [74, 48, 28]], [0.55, [168, 126, 82]], [0.86, [222, 192, 148]], [1.0, [252, 238, 212]]] },
    { id: "ivory_silk", name: "Ivory Silk", stops: [[0.0, [104, 88, 84]], [0.55, [202, 188, 180]], [0.86, [242, 234, 226]], [1.0, [255, 252, 248]]] },
    { id: "lace_tulle", name: "Lace Tulle Mesh", stops: [[0.0, [92, 54, 68]], [0.55, [188, 148, 162]], [0.86, [242, 218, 228]], [1.0, [255, 244, 248]]] },
  ];

  const RIBBON_COLOR_META = [
    { id: "gold", name: "Champagne Gold", swatch: "#E6B85C", stops: [[0.0, [122, 84, 22]], [0.55, [232, 182, 72]], [1.0, [255, 248, 214]]] },
    { id: "crimson", name: "Crimson Red", swatch: "#B81D3A", stops: [[0.0, [76, 8, 22]], [0.55, [184, 29, 58]], [1.0, [255, 118, 142]]] },
    { id: "ivory", name: "Ivory Pearl", swatch: "#F8ECEE", stops: [[0.0, [126, 112, 114]], [0.55, [224, 214, 216]], [1.0, [255, 252, 252]]] },
    { id: "midnight", name: "Midnight Black", swatch: "#2B2032", stops: [[0.0, [16, 10, 22]], [0.55, [62, 46, 74]], [1.0, [168, 148, 184]]] },
    { id: "blush", name: "Blush Pink", swatch: "#F4A6BE", stops: [[0.0, [118, 52, 76]], [0.55, [226, 134, 166]], [1.0, [255, 226, 236]]] },
  ];

  const RIBBON_STYLE_META = [
    { id: "classic_bow", name: "Classic Bow" },
    { id: "flowing_tails", name: "Long Flowing Tails" },
    { id: "wax_strap", name: "Wax Seal Strap" },
  ];

  const DUAL_TONE_PRESETS = [
    { id: "obs_crimson", label: "Obsidian → Crimson", core: "#1E0308", tip: "#FF2A55" },
    { id: "mid_silver", label: "Midnight → Silver", core: "#0C1B44", tip: "#DCE8FF" },
    { id: "vio_gold", label: "Violet → Gold", core: "#2A0A56", tip: "#FFD978" },
    { id: "ivory_blush", label: "Ivory → Blush", core: "#FFF2EE", tip: "#FF7AA2" },
    { id: "emer_mint", label: "Emerald → Mint", core: "#062E20", tip: "#6FFFD2" },
  ];

  // 18 Hall of Fame Showcase Presets (7 Luminous Bouquet Icons + 11 Classic Editions)
  const CURATED_PRESETS = [
    { id: "lavender_bouquet", label: "Lavender Bouquet", badge: "Luminous", flower: "lavender_sprigs", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "none", filler: "babys_breath", wrapPaper: "frosted", ribbonColor: "ivory", ribbonStyle: "classic_bow", theme: "violet_dusk", color: "pastel_lavender", effect: "dew", camMode: "orbit", word: "LAVENDER", audio: "music_box" },
    { id: "starlit_roses", label: "Starlit Roses", badge: "Luminous", flower: "velvet_rose", arrangement: "bouquet", addon: "ring", stemCount: 7, secondaryFlower: "none", filler: "babys_breath", wrapPaper: "obsidian_gold", ribbonColor: "gold", ribbonStyle: "flowing_tails", theme: "midnight_starlight", color: "blood_maroon", effect: "dew", camMode: "orbit", word: "STARLIT", audio: "unethical" },
    { id: "luminous_peonies", label: "Peony Bouquet", badge: "Luminous", flower: "peony_higanbana", arrangement: "bouquet", addon: "necklace", stemCount: 3, secondaryFlower: "none", filler: "none", wrapPaper: "frosted", ribbonColor: "blush", ribbonStyle: "flowing_tails", theme: "velvet_noir", color: "blush_pink", effect: "petals", camMode: "orbit", word: "PEONY", audio: "rain_piano" },
    { id: "silk_peonies", label: "Silk Peonies", badge: "Luminous", flower: "silk_peonies", arrangement: "bouquet", addon: "necklace", stemCount: 3, secondaryFlower: "none", filler: "none", wrapPaper: "frosted", ribbonColor: "blush", ribbonStyle: "flowing_tails", theme: "velvet_noir", color: "default", effect: "petals", camMode: "orbit", word: "SILK", audio: "rain_piano" },
    { id: "lily_of_the_valley", label: "Lily of the Valley", badge: "Luminous", flower: "lily_of_the_valley", arrangement: "bouquet", addon: "scroll", stemCount: 3, secondaryFlower: "none", filler: "eucalyptus", wrapPaper: "ivory_silk", ribbonColor: "ivory", ribbonStyle: "classic_bow", theme: "misty_pine", color: "ivory_white", effect: "dew", camMode: "orbit", word: "LILY", audio: "music_box" },
    { id: "opal_tulips", label: "Opal Tulips", badge: "Luminous", flower: "midnight_tulip", arrangement: "bouquet", addon: "tiara", stemCount: 7, secondaryFlower: "none", filler: "none", wrapPaper: "frosted", ribbonColor: "blush", ribbonStyle: "classic_bow", theme: "celestial_nebula", color: "default", dualTone: { enabled: true, core: "#6C4DFF", tip: "#FFB8E0" }, effect: "dew", camMode: "orbit", word: "OPAL", audio: "music_box" },
    { id: "moonlit_sakura", label: "Moonlit Sakura", badge: "Luminous", flower: "sakura", arrangement: "bouquet", addon: "scroll", stemCount: 3, secondaryFlower: "none", filler: "none", wrapPaper: "frosted", ribbonColor: "midnight", ribbonStyle: "flowing_tails", theme: "sakura_night", color: "blush_pink", effect: "petals", camMode: "orbit", word: "SAKURA", audio: "music_box" },
    { id: "sunflower_bouquet", label: "Sunflower Bouquet", badge: "Luminous", flower: "golden_sunflower", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "none", filler: "babys_breath", wrapPaper: "vintage_kraft", ribbonColor: "gold", ribbonStyle: "classic_bow", theme: "golden_hour", color: "default", effect: "petals", camMode: "orbit", word: "SUNFLOWER", audio: "rain_piano" },
    { id: "butterfly_blossoms", label: "Butterfly Blossoms", badge: "Luminous", flower: "butterfly_blossoms", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "none", filler: "babys_breath", wrapPaper: "frosted", ribbonColor: "ivory", ribbonStyle: "flowing_tails", theme: "rose_gold_dawn", color: "default", effect: "petals", camMode: "orbit", word: "BUTTERFLY", audio: "music_box" },
    { id: "daisy_bouquet", label: "Sunlit Daisy", badge: "Luminous", flower: "daisy_bouquet", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "none", filler: "eucalyptus", wrapPaper: "ivory_silk", ribbonColor: "gold", ribbonStyle: "classic_bow", theme: "golden_hour", color: "default", effect: "dew", camMode: "orbit", word: "SUNLIGHT", audio: "rain_piano" },
    { id: "kokina_bouquet", label: "Winter Kokina", badge: "Luminous", flower: "kokina_bouquet", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "none", filler: "eucalyptus", wrapPaper: "ivory_silk", ribbonColor: "crimson", ribbonStyle: "flowing_tails", theme: "crimson_eclipse", color: "default", effect: "dew", camMode: "orbit", word: "KOKINA", audio: "music_box" },
    { id: "glowing_lilies", label: "Lily Copper", badge: "Luminous", flower: "stargazer_lily", arrangement: "bouquet", addon: "necklace", stemCount: 3, secondaryFlower: "none", filler: "none", wrapPaper: "frosted", ribbonColor: "blush", ribbonStyle: "flowing_tails", theme: "velvet_noir", color: "blush_pink", effect: "dew", camMode: "orbit", word: "COPPER", audio: "unethical" },
    { id: "ribbon_heart", label: "Neon Ribbon Heart", badge: "Luminous", flower: "ribbon_heart", arrangement: "bouquet", addon: "ring", stemCount: 1, secondaryFlower: "none", filler: "none", wrapPaper: "obsidian_gold", ribbonColor: "crimson", ribbonStyle: "flowing_tails", theme: "velvet_noir", color: "default", effect: "petals", camMode: "orbit", word: "LOVE", audio: "unethical" },
    { id: "gerhana", label: "Edisi Malam Gerhana", badge: "Terlaris", flower: "peony_higanbana", arrangement: "single", addon: "ring", theme: "crimson_eclipse", color: "blood_maroon", effect: "blood", camMode: "orbit", word: "ECLIPSE", audio: "unethical" },
    { id: "mawar_hitam", label: "Kotak Cincin Mawar Hitam", badge: "Terlaris", flower: "velvet_rose", arrangement: "gift_box", addon: "ring", theme: "velvet_noir", color: "obsidian_black", effect: "dew", camMode: "orbit", word: "FOREVER", audio: "rain_piano" },
    { id: "sakura_kenangan", label: "Sakura Kenangan", badge: "Terlaris", flower: "sakura", arrangement: "bouquet", addon: "scroll", theme: "sakura_night", color: "blush_pink", effect: "petals", camMode: "orbit", word: "SAKURA", audio: "music_box" },
    { id: "sumpah_vampir", label: "Sumpah Vampir", badge: "Terlaris", flower: "spider_lily", arrangement: "vase", addon: "ring", theme: "blood_moon", color: "blood_maroon", effect: "blood", camMode: "orbit", word: "BLOOD", audio: "dark_cello" },
    { id: "anggrek_senja", label: "Anggrek Senja", badge: "Terlaris", flower: "moonlight_orchid", arrangement: "vase", addon: "necklace", theme: "violet_dusk", color: "midnight_violet", effect: "dew", camMode: "orbit", word: "ORCHID", audio: "music_box" },
    { id: "grand_12_rose", label: "Grand 12-Rose & Baby's Breath", badge: "Terlaris", flower: "velvet_rose", arrangement: "bouquet", addon: "ring", stemCount: 12, secondaryFlower: "camellia", filler: "babys_breath", wrapPaper: "velvet_maroon", ribbonColor: "gold", ribbonStyle: "flowing_tails", theme: "velvet_noir", color: "blood_maroon", effect: "dew", camMode: "orbit", word: "FOREVER", audio: "unethical" },
    { id: "gothic_peony_dahlia", label: "Gothic Peony × Black Dahlia", badge: "Terlaris", flower: "peony_higanbana", arrangement: "bouquet", addon: "ring", stemCount: 7, secondaryFlower: "black_dahlia", filler: "none", wrapPaper: "obsidian_gold", ribbonColor: "crimson", ribbonStyle: "wax_strap", theme: "crimson_eclipse", color: "abyssal_black_red", effect: "blood", camMode: "orbit", word: "ECLIPSE", audio: "dark_cello" },
    { id: "pastel_tulip_kraft", label: "Pastel Tulip & Lavender Kraft", badge: "Baru", flower: "midnight_tulip", arrangement: "bouquet", addon: "scroll", stemCount: 7, secondaryFlower: "sakura", filler: "lavender", wrapPaper: "vintage_kraft", ribbonColor: "ivory", ribbonStyle: "classic_bow", theme: "rose_gold_dawn", color: "blush_pink", effect: "petals", camMode: "orbit", word: "BLOOM", audio: "music_box" },
    { id: "dahlia_lentera", label: "Lentera Black Dahlia", badge: "Baru", flower: "black_dahlia", arrangement: "lantern_dome", addon: "ring", theme: "candlelight_cathedral", color: "abyssal_black_red", effect: "dew", camMode: "orbit", word: "DAHLIA", audio: "dark_cello" },
    { id: "surat_tulip", label: "Surat Tulip Aurora", badge: "Baru", flower: "midnight_tulip", arrangement: "envelope_bouquet", addon: "tiara", theme: "aurora_night", color: "frost_silver", effect: "dew", camMode: "orbit", word: "AURORA", audio: "music_box" },
    { id: "mahkota_matahari", label: "Mahkota Senja", badge: "Baru", flower: "golden_sunflower", arrangement: "gift_box", addon: "tiara", theme: "golden_hour", color: "default", effect: "petals", camMode: "orbit", word: "SUNSHINE", audio: "rain_piano" },
  ];

  function hexToRgb(hex) {
    const clean = String(hex || "").replace(/[^0-9a-f]/gi, "");
    if (clean.length !== 6) return [184, 29, 58];
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  }
  function mixRgb(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }

  function getFlowerMeta(id) { return FLOWER_META.find((f) => f.id === id) || FLOWER_META[0]; }
  function getThemeMeta(id) { return THEME_META.find((t) => t.id === id) || THEME_META[0]; }
  function getColorMeta(id) { return COLOR_META.find((c) => c.id === id) || COLOR_META[0]; }
  function getArrangementMeta(id) { return ARRANGEMENT_META.find((a) => a.id === id) || ARRANGEMENT_META[0]; }
  function getAddonMeta(id) { return ADDON_META.find((a) => a.id === id) || ADDON_META[0]; }
  function getWrapMeta(id) { return WRAP_META.find((w) => w.id === id) || WRAP_META[0]; }
  function getRibbonColorMeta(id) { return RIBBON_COLOR_META.find((r) => r.id === id) || RIBBON_COLOR_META[0]; }
  function getRibbonStyleMeta(id) { return RIBBON_STYLE_META.find((r) => r.id === id) || RIBBON_STYLE_META[0]; }
  function getFillerMeta(id) { return FILLER_META.find((f) => f.id === id) || FILLER_META[0]; }

  function tintStopsForHealth(stops, wilt, healthState) {
    if (!Array.isArray(stops) || (healthState === "healthy" && wilt <= 0.01)) return stops;
    if (healthState === "dead" || wilt >= 0.95) {
      return stops.map(([pos, rgb]) => {
        const lum = (rgb[0] * 0.30 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
        const d = Math.round(28 + lum * 68);
        return [pos, [Math.min(115, d + 12), Math.min(100, d + 3), Math.min(90, Math.round(d * 0.88))]];
      });
    }
    return stops.map(([pos, rgb]) => {
      const avg = (rgb[0] + rgb[1] + rgb[2]) / 3;
      const desat = mixRgb(rgb, [Math.round(avg * 0.95), Math.round(avg * 0.82), Math.round(avg * 0.68)], 0.52 * wilt);
      const browned = mixRgb(desat, [106, 76, 56], 0.44 * wilt);
      return [pos, [Math.round(browned[0] * 0.82), Math.round(browned[1] * 0.78), Math.round(browned[2] * 0.74)]];
    });
  }

  function buildPalettes(flowerId, colorId, themeId, arrangementId, addonId, opts = {}) {
    const fm = getFlowerMeta(flowerId);
    const cm = getColorMeta(colorId);
    const tm = getThemeMeta(themeId);
    const dual = opts.dualTone;
    const secId = opts.secondaryFlower && opts.secondaryFlower !== "none" ? opts.secondaryFlower : "";
    const wilt = clamp(Number(opts.wilt) || 0, 0, 1);
    const healthState = opts.healthState || (wilt >= 0.95 ? "dead" : wilt > 0.1 ? "wilted" : "healthy");

    let petalStops = cm && cm.stops ? cm.stops : fm.petalStops;
    let altStops = cm && cm.stops ? cm.stops : fm.altStops;
    if (dual && dual.enabled) {
      const cRgb = hexToRgb(dual.core);
      const tRgb = hexToRgb(dual.tip);
      const deep = mixRgb([0, 0, 0], cRgb, 0.52);
      petalStops = [[0.0, deep], [0.38, cRgb], [0.74, mixRgb(cRgb, tRgb, 0.56)], [1.0, tRgb]];
      altStops = [[0.0, cRgb], [0.55, mixRgb(cRgb, tRgb, 0.42)], [1.0, mixRgb(tRgb, [255, 250, 245], 0.25)]];
    } else if (secId) {
      const sm = getFlowerMeta(secId);
      if (sm && sm.petalStops) altStops = sm.petalStops;
    } else if (tm.cyberRim && (!cm || !cm.stops)) {
      altStops = [[0.0, [12, 8, 28]], [0.55, [0, 174, 224]], [1.0, [182, 252, 255]]];
    }

    const wrapStops = getWrapMeta(opts.wrapPaper || "velvet_maroon").stops;
    const vesselStops = arrangementId === "bouquet"
      ? wrapStops
      : arrangementId === "envelope_bouquet"
        ? [[0.0, [64, 34, 28]], [0.52, [168, 118, 92]], [0.86, [232, 198, 168]], [1.0, [255, 240, 222]]]
        : arrangementId === "lantern_dome"
          ? [[0.0, [24, 14, 18]], [0.55, [76, 46, 38]], [0.88, [202, 158, 84]], [1.0, [255, 236, 178]]]
          : [[0.0, [34, 4, 12]], [0.52, [108, 14, 34]], [0.86, [182, 38, 66]], [1.0, [242, 156, 172]]];
    const goldStops = arrangementId === "bouquet"
      ? getRibbonColorMeta(opts.ribbonColor || "gold").stops
      : [[0.0, [122, 84, 22]], [0.55, [232, 182, 72]], [1.0, [255, 248, 214]]];
    const addonStops = addonId === "bear"
      ? [[0.0, [62, 34, 18]], [0.55, [152, 98, 60]], [1.0, [232, 186, 142]]]
      : addonId === "truffle"
        ? [[0.0, [32, 14, 8]], [0.55, [96, 48, 26]], [0.9, [202, 138, 62]], [1.0, [255, 228, 148]]]
        : addonId === "scroll"
          ? [[0.0, [124, 92, 66]], [0.55, [228, 202, 168]], [1.0, [255, 246, 228]]]
          : addonId === "butterfly"
            ? [[0.0, [48, 18, 88]], [0.50, [162, 72, 238]], [0.85, [118, 224, 255]], [1.0, [255, 244, 255]]]
            : [[0.0, [118, 24, 40]], [0.5, [222, 176, 76]], [1.0, [255, 244, 210]]];
    const stemStops = tintStopsForHealth([[0.0, [10, 24, 16]], [0.60, [32, 82, 46]], [1.0, [88, 148, 98]]], wilt, healthState);
    const thornStops = tintStopsForHealth([[0.0, [44, 10, 14]], [1.0, [165, 32, 44]]], wilt, healthState);
    const leafStops = tintStopsForHealth([[0.0, [12, 28, 18]], [0.58, [36, 94, 52]], [1.0, [98, 162, 108]]], wilt, healthState);
    return [
      buildGradient(tintStopsForHealth(petalStops, wilt, healthState), 24),                   // MAT_PETAL
      buildGradient(tintStopsForHealth(altStops, wilt, healthState), 16),                     // MAT_PETAL_ALT
      buildGradient(tintStopsForHealth(fm.filStops, wilt, healthState), 10),                  // MAT_FILAMENT
      buildGradient(tintStopsForHealth(fm.tipStops, wilt, healthState), 10),                  // MAT_TIP
      buildGradient(stemStops, 10),                                                           // MAT_STEM
      buildGradient(thornStops, 8),                                                           // MAT_THORN
      buildGradient(leafStops, 10),                                                           // MAT_LEAF
      buildGradient(tm.poolStops, 12),                                                        // MAT_EFFECT
      buildGradient(vesselStops, 14),                                                         // MAT_VESSEL
      buildGradient(addonStops, 12),                                                          // MAT_ADDON
      buildGradient(goldStops, 12),                                                           // MAT_GOLD
      buildGradient([[0.0, [34, 44, 68]], [0.45, [118, 152, 192]], [0.82, [212, 236, 255]], [1.0, [255, 255, 255]]], 14), // MAT_GLASS
    ];
  }

  // -------------------------------------------------------------------------
  // Shared Collector & Stem Helpers
  // -------------------------------------------------------------------------
  function createCollector() {
    const pts = [], nrm = [], mat = [], rim = [], ao = [], spow = [], piv = [], g0 = [], g1 = [], ov = [];
    return {
      pts, nrm, mat, rim, ao, spow, piv, g0, g1, ov,
      push(px, py, pz, nx, ny, nz, m, r, a, sNode, pvx, pvy, pvz, t0, t1, ch = null) {
        const nl = Math.hypot(nx, ny, nz) || 1e-6;
        pts.push(px, py, pz); nrm.push(nx / nl, ny / nl, nz / nl);
        mat.push(m); rim.push(r); ao.push(a);
        spow.push(Math.pow(sNode, 1.6));
        piv.push(pvx, pvy, pvz); g0.push(t0); g1.push(t1); ov.push(ch);
      },
      finalize(stemRestTip) {
        return {
          count: mat.length,
          pts: new Float32Array(pts), nrm: new Float32Array(nrm),
          mat: new Uint8Array(mat), rim: new Float32Array(rim), ao: new Float32Array(ao),
          spow: new Float32Array(spow), piv: new Float32Array(piv),
          g0: new Float32Array(g0), g1: new Float32Array(g1),
          ov, stemRestTip,
        };
      },
    };
  }

  function addCurvedStem(col, opts = {}) {
    const steps = opts.steps || 48, circ = opts.circ || 10;
    const ox = opts.ox ?? 0, oz = opts.oz ?? 0;
    const curveX = opts.curveX ?? 0.22, curveZ = opts.curveZ ?? 0.10;
    const baseRad = opts.baseRad ?? 0.056, tipY = opts.tipY ?? STEM_TOP_Y;
    const startY = opts.startY ?? POOL_Y;
    const wilt = clamp(Number(opts.wilt) || 0, 0, 1);
    const isDead = Boolean(opts.isDead);
    const center = new Float32Array(steps * 3);
    for (let i = 0; i < steps; i++) {
      const s = i / (steps - 1);
      const wBend = wilt * s * s;
      center[i * 3] = ox + Math.sin(s * Math.PI * 1.08) * curveX - Math.min(0.07, Math.abs(curveX) * 0.4) * s + wBend * (isDead ? 0.72 : 0.42);
      center[i * 3 + 1] = startY + (tipY - startY) * s - wBend * (isDead ? 0.95 : 0.46);
      center[i * 3 + 2] = oz + Math.sin(s * Math.PI * 0.85 + 0.5) * curveZ - Math.min(0.03, Math.abs(curveZ) * 0.35) * s + wBend * (isDead ? 0.24 : 0.14);
    }
    const frames = [];
    for (let i = 0; i < steps; i++) {
      const i0 = i === 0 ? 0 : i - 1, i1 = i === steps - 1 ? steps - 1 : i + 1;
      let tx = center[i1 * 3] - center[i0 * 3], ty = center[i1 * 3 + 1] - center[i0 * 3 + 1], tz = center[i1 * 3 + 2] - center[i0 * 3 + 2];
      const tl = Math.hypot(tx, ty, tz) || 1e-6; tx /= tl; ty /= tl; tz /= tl;
      const sd = crossNorm(tx, ty, tz, 0, 0, 1);
      const fw = crossNorm(sd[0], sd[1], sd[2], tx, ty, tz);
      frames.push({ cx: center[i * 3], cy: center[i * 3 + 1], cz: center[i * 3 + 2], tx, ty, tz, sd, fw, s: i / (steps - 1) });
    }
    for (let i = 0; i < steps; i++) {
      const fr = frames[i];
      const swell = Math.exp(-Math.pow((fr.s - 0.985) / 0.055, 2)) * (opts.swell ?? 0.07);
      const rad = baseRad - 0.008 * fr.s + swell;
      for (let j = 0; j < circ; j++) {
        const th = (TAU * j) / circ, c = Math.cos(th), sn = Math.sin(th);
        const rx = fr.sd[0] * c + fr.fw[0] * sn, ry = fr.sd[1] * c + fr.fw[1] * sn, rz = fr.sd[2] * c + fr.fw[2] * sn;
        col.push(fr.cx + rx * rad, fr.cy + ry * rad, fr.cz + rz * rad, rx, ry, rz, MAT_STEM, 0.24, 1.0, fr.s, fr.cx, fr.cy, fr.cz, 0.75 + fr.s * 2.1, 0.85 + fr.s * 2.1);
      }
    }
    const sampleFrame = (sVal) => {
      const fr = frames[Math.min(Math.floor(clamp(sVal, 0, 1) * (steps - 1)), steps - 2)];
      return { pos: [fr.cx, fr.cy, fr.cz], tan: [fr.tx, fr.ty, fr.tz], sd: fr.sd, fw: fr.fw, rad: baseRad - 0.008 * sVal };
    };
    if (opts.thorns) {
      for (const [sNode, ang] of opts.thorns) {
        const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const od = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
        const or = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
        const bx = pos[0] + od[0] * rad * 0.85, by = pos[1] + od[1] * rad * 0.85, bz = pos[2] + od[2] * rad * 0.85;
        const t0 = 0.75 + sNode * 2.1;
        for (let iu = 0; iu < 5; iu++) {
          const u = iu / 4, cr = 0.036 * Math.pow(1 - u, 1.35), hk = -0.075 * u * u;
          for (let iv = 0; iv < 6; iv++) {
            const tv = (TAU * iv) / 6, ct = Math.cos(tv), st = Math.sin(tv);
            const rix = or[0] * ct + tan[0] * st, riy = or[1] * ct + tan[1] * st, riz = or[2] * ct + tan[2] * st;
            col.push(bx + od[0] * (u * 0.2) + tan[0] * hk + rix * cr, by + od[1] * (u * 0.2) + tan[1] * hk + riy * cr, bz + od[2] * (u * 0.2) + tan[2] * hk + riz * cr,
              rix * 0.85 + od[0] * 0.5, riy * 0.85 + od[1] * 0.5, riz * 0.85 + od[2] * 0.5, MAT_THORN, 0.22 + 0.65 * u, 1.0, sNode, pos[0], pos[1], pos[2], t0, t0 + 0.25);
          }
        }
      }
    }
    if (opts.leaves) {
      const LU = 18, LV = 9;
      const lPts = new Float32Array(LU * LV * 3), lNrm = new Float32Array(LU * LV * 3);
      for (const [sNode, ang, lLen, lWid, archAmp, droopAmp] of opts.leaves) {
        const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const od = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
        const sideD = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
        for (let iu = 0; iu < LU; iu++) {
          const u = iu / (LU - 1);
          const env = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.72) * (1 - 0.35 * Math.pow(u, 2.4));
          const effArch = (archAmp ?? 0.24) * (1 - wilt * 0.78);
          const effDroop = (droopAmp ?? 0.72) + wilt * (isDead ? 1.25 : 0.78);
          const br = 0.06 + u * lLen, archY = effArch * Math.sin(u * Math.PI * 0.65) - effDroop * u * u;
          for (let iv = 0; iv < LV; iv++) {
            const v = -1 + (2 * iv) / (LV - 1), vf = Math.abs(v) * 0.07 * Math.sin(u * Math.PI), wl = v * lWid * env, k = (iu * LV + iv) * 3;
            lPts[k] = pos[0] + od[0] * (rad * 0.8 + br) + tan[0] * (archY + vf) + sideD[0] * wl;
            lPts[k + 1] = pos[1] + od[1] * (rad * 0.8 + br) + tan[1] * (archY + vf) + sideD[1] * wl;
            lPts[k + 2] = pos[2] + od[2] * (rad * 0.8 + br) + tan[2] * (archY + vf) + sideD[2] * wl;
          }
        }
        gridNormals(lPts, LU, LV, lNrm);
        // Uniform per-leaf normal orientation check so curvature never flips abruptly
        const ck = ((LU >> 1) * LV + (LV >> 1)) * 3;
        const flip = lNrm[ck] * tan[0] + lNrm[ck + 1] * tan[1] + lNrm[ck + 2] * tan[2] < 0 ? -1 : 1;
        const t0 = 0.75 + sNode * 2.1;
        for (let iu = 0; iu < LU; iu++) {
          const u = iu / (LU - 1);
          for (let iv = 0; iv < LV; iv++) {
            const v = -1 + (2 * iv) / (LV - 1), k = (iu * LV + iv) * 3;
            col.push(lPts[k], lPts[k + 1], lPts[k + 2], lNrm[k] * flip, lNrm[k + 1] * flip, lNrm[k + 2] * flip, MAT_LEAF, clamp(v * v * 0.62 + Math.pow(u, 2.2) * 0.35, 0, 0.92), clamp(0.45 + 0.55 * u, 0, 1), sNode, pos[0], pos[1], pos[2], t0, Math.min(3.15, t0 + 0.6));
          }
        }
      }
    }
    const last = frames[steps - 1];
    return [last.cx, last.cy, last.cz];
  }

  function addStamenArcs(arr, cfg) {
    const { rng, count, samples, reachMin, reachMax, archMin, archMax, droopMin, droopMax,
      baseR = 0.08, baseY = 0.24, swirlAmp = 0.24, tipPts = 3, tipStep = 0.045, ox = 0, oy = 0, oz = 0 } = cfg;
    for (let i = 0; i < count; i++) {
      const ang = (TAU * i) / count + (rng() * 0.16 - 0.08);
      const reach = reachMin + rng() * (reachMax - reachMin);
      const arch = archMin + rng() * (archMax - archMin);
      const droop = droopMin + rng() * (droopMax - droopMin);
      const br = baseR + (i % 3) * 0.04, by = baseY - (i % 3) * 0.03;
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
        const p0 = pts[j === 0 ? 0 : j - 1], p1 = pts[j === samples - 1 ? samples - 1 : j + 1];
        let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
        const tl = Math.hypot(tx, ty, tz) || 1e-6; tx /= tl; ty /= tl; tz /= tl;
        arr.filPts.push(pts[j][0], pts[j][1], pts[j][2]);
        arr.filNrm.push(tx, ty, tz);
        arr.filRim.push(0.24 + 0.76 * Math.pow(pts[j][3], 1.25));
        arr.filS.push(pts[j][3]);
      }
      if (Array.isArray(arr.filLens)) arr.filLens.push(samples);
      const lp = pts[samples - 1], pp = pts[samples - 2];
      let dx = lp[0] - pp[0], dy = lp[1] - pp[1], dz = lp[2] - pp[2];
      const dl = Math.hypot(dx, dy, dz) || 1e-6; dx /= dl; dy /= dl; dz /= dl;
      for (let k = 0; k < tipPts; k++) {
        arr.tipPts.push(lp[0] + dx * k * tipStep, lp[1] + dy * k * tipStep, lp[2] + dz * k * tipStep);
        arr.tipNrm.push(dx, dy, dz);
      }
    }
  }

  let activeDna = { open: 1.0, droop: 0.5, density: 1.0, scale: 1.0 };

  function makePetalPool(petalsIn, U, V, evalFn, dripIdx) {
    // Apply Custom DNA Lab density modifier (0.5x – 1.5x) cleanly without breaking indexing
    const dens = clamp(activeDna.density ?? 1.0, 0.5, 1.5);
    let petals = petalsIn;
    if (petalsIn.length > 2) {
      if (dens < 0.96) {
        const target = Math.max(3, Math.round(petalsIn.length * dens));
        const kept = [];
        for (let i = 0; i < target; i++) kept.push(petalsIn[Math.floor((i * petalsIn.length) / target)]);
        petals = kept;
      } else if (dens > 1.04) {
        const cap = Math.min(Math.round(petalsIn.length * dens), Math.max(petalsIn.length + 18, 64));
        const extra = [];
        for (let i = 0; petalsIn.length + extra.length < cap; i++) {
          const base = petalsIn[i % petalsIn.length];
          extra.push({ ...base, ang: (base.ang || 0) + GOLDEN_ANGLE * 0.5 + Math.floor(i / petalsIn.length) * 0.28, lf: clamp((base.lf || 0.5) * 0.96 + 0.04, 0, 1) });
        }
        petals = petalsIn.concat(extra);
      }
    }
    const safeDripIdx = Math.min(Math.max(0, dripIdx), petals.length - 1);
    const perPetal = U * V, pCount = petals.length * perPetal;
    const pPtsLocal = new Float32Array(pCount * 3), pPts = new Float32Array(pCount * 3), pNrm = new Float32Array(pCount * 3);
    const pRim = new Float32Array(pCount), pAo = new Float32Array(pCount), pMat = new Uint8Array(pCount), pBreathW = new Float32Array(pCount);
    const onePts = new Float32Array(perPetal * 3), oneNrm = new Float32Array(perPetal * 3);
    const dripLocal = [0, 0, 0];

    for (let p = 0; p < petals.length; p++) {
      const pf = petals[p];
      for (let iu = 0; iu < U; iu++) {
        const u = iu / (U - 1);
        for (let iv = 0; iv < V; iv++) {
          const v = -1 + (2 * iv) / (V - 1), idx = p * perPetal + iu * V + iv;
          const ru = pf.rimStartU ?? 0.74, rv = pf.rimStartV ?? 0.76;
          const tipR = Math.pow(clamp((u - ru) / (1 - ru), 0, 1), 1.5);
          const sideR = Math.pow(clamp((Math.abs(v) - rv) / (1 - rv), 0, 1), 1.6) * (0.28 + 0.72 * u);
          pRim[idx] = clamp(Math.max(tipR, sideR, pf.rimBonus ? pf.rimBonus(u, v) : 0), 0, 1);
          pAo[idx] = (pf.aoBase ?? 0.24) + (1 - (pf.aoBase ?? 0.24)) * Math.pow(u, 1.05) * (0.48 + 0.52 * pf.lf);
          pMat[idx] = pf.mat ?? MAT_PETAL;
          pBreathW[idx] = pf.lf * u;
        }
      }
    }

    function compute(t) {
      const openMul = clamp(activeDna.open ?? 1.0, 0.10, 1.0);
      const droopBias = clamp(activeDna.droop ?? 0.5, 0.0, 1.0) - 0.5;
      const wilt = clamp(activeDna.wilt ?? 0, 0, 1);
      const isDead = Boolean(activeDna.isDead);
      const bud = smoothstep(1.90, 2.55, t);
      const midK = ((U >> 1) * V + (V >> 1)) * 3;
      for (let p = 0; p < petals.length; p++) {
        const pf = petals[p];
        const bloom = smoothstep(2.20 + pf.outerOrder * 1.15, 3.95 + pf.outerOrder * 1.15, t) * openMul;
        const ox = pf.ox ?? 0, oy = pf.oy ?? 0, oz = pf.oz ?? 0;
        for (let iu = 0; iu < U; iu++) {
          const u = iu / (U - 1);
          for (let iv = 0; iv < V; iv++) {
            const v = -1 + (2 * iv) / (V - 1);
            const ok = (iu * V + iv) * 3;
            evalFn(pf, u, v, bloom, bud, onePts, ok, p === safeDripIdx);
            if (Math.abs(droopBias) > 0.01) {
              const uPow = Math.pow(u, 1.65);
              onePts[ok + 1] -= droopBias * 0.92 * uPow * bloom;
              const flare = 1.0 + droopBias * 0.20 * u * bloom;
              onePts[ok] = ox + (onePts[ok] - ox) * flare;
              onePts[ok + 2] = oz + (onePts[ok + 2] - oz) * flare;
            }
            if (wilt > 0.01) {
              onePts[ok + 1] -= wilt * (isDead ? 1.18 : 0.72) * Math.pow(u, 1.35) * Math.max(0.35, bloom);
              const curl = 1.0 - wilt * (isDead ? 0.42 : 0.18) * (0.4 + 0.6 * u);
              onePts[ok] = ox + (onePts[ok] - ox) * curl;
              onePts[ok + 2] = oz + (onePts[ok + 2] - oz) * curl;
            }
          }
        }
        gridNormals(onePts, U, V, oneNrm);
        // Flip UNIFORMLY per petal only if the center sample faces inward — preserves smooth 3D curvature!
        const dx = onePts[midK] - ox, dy = onePts[midK + 1] - oy - 0.16, dz = onePts[midK + 2] - oz;
        const flip = oneNrm[midK] * dx + oneNrm[midK + 1] * dy + oneNrm[midK + 2] * dz < 0 ? -1 : 1;

        const base = p * perPetal * 3;
        for (let i = 0; i < perPetal; i++) {
          const k = i * 3;
          pPtsLocal[base + k] = onePts[k];
          pPtsLocal[base + k + 1] = onePts[k + 1];
          pPtsLocal[base + k + 2] = onePts[k + 2];
          pNrm[base + k] = oneNrm[k] * flip;
          pNrm[base + k + 1] = oneNrm[k + 1] * flip;
          pNrm[base + k + 2] = oneNrm[k + 2] * flip;
        }
        if (p === safeDripIdx) {
          const dk = ((U - 1) * V + (V >> 1)) * 3;
          dripLocal[0] = onePts[dk]; dripLocal[1] = onePts[dk + 1]; dripLocal[2] = onePts[dk + 2];
        }
      }
    }

    return { pCount, petalCount: petals.length, U, V, pPtsLocal, pPts, pNrm, pRim, pAo, pMat, pBreathW, dripLocal, compute };
  }

  // Helper: 3D orthonormal frame around an outward normal N
  function tangentFrame(nx, ny, nz) {
    const up = Math.abs(ny) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    const t1 = crossNorm(up[0], up[1], up[2], nx, ny, nz);
    const t2 = crossNorm(nx, ny, nz, t1[0], t1[1], t1[2]);
    return { t1, t2, n: [nx, ny, nz] };
  }

  // Helper: add small volumetric companion buds around a bouquet collar
  function addCompanionBuds(col, centerX, centerY, centerZ) {
    const buds = [
      { a: 0.45, r: 0.50, y: 0.28, sc: 0.14, m: MAT_PETAL_ALT },
      { a: 1.95, r: 0.46, y: 0.34, sc: 0.13, m: MAT_GOLD },
      { a: 3.65, r: 0.52, y: 0.22, sc: 0.15, m: MAT_PETAL_ALT },
      { a: 5.15, r: 0.48, y: 0.30, sc: 0.13, m: MAT_GOLD },
    ];
    for (const b of buds) {
      const bx = centerX + Math.cos(b.a) * b.r;
      const by = centerY + b.y;
      const bz = centerZ + Math.sin(b.a) * b.r;
      const count = 26;
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const rr = Math.sqrt(Math.max(0, 1 - y * y));
        const th = GOLDEN_ANGLE * i;
        const nx = Math.cos(th) * rr, nz = Math.sin(th) * rr;
        col.push(bx + nx * b.sc, by + y * b.sc * 1.15, bz + nz * b.sc, nx, y, nz, b.m, 0.45 + 0.5 * Math.max(0, y), 0.92, 0.92, bx, by - 0.1, bz, 2.2, 3.0, b.m === MAT_GOLD ? "*" : "o");
      }
    }
  }

  // Multi-Flower Companion Blooms & Filler Sprigs for Modular Bouquet Builder (1/3/7/12 stems) + Group Phyllotaxis
  function addMixBouquetBloomsAndFillers(col, stemCount, secondaryFlower, filler, crownRest, startY, opts = {}) {
    const cx = crownRest[0], cy = crownRest[1], cz = crownRest[2];
    const hasSec = Boolean(secondaryFlower && secondaryFlower !== "none");
    const groupContributions = Array.isArray(opts.groupContributions) ? opts.groupContributions : null;
    const groupAnchors = [];

    // Helper: sculpted layered mini-bloom oriented outward along hemisphere normal
    const pushMiniBloom = (bx, by, bz, nx, ny, nz, sc, mat, layers = 2, petalsPerLayer = 6) => {
      const fr = tangentFrame(nx, ny, nz);
      // Curved slender green stem down toward waist/collar
      const waistY = Math.max(startY + 0.25, -1.28);
      for (let i = 0; i < 10; i++) {
        const s = i / 9;
        const sx = bx * s;
        const sy = waistY + (by - waistY) * s;
        const sz = bz * s;
        col.push(sx, sy, sz, nx, 0.2, nz, MAT_STEM, 0.20, 0.90, 0.20 + s * 0.5, 0, waistY, 0, 0.9, 2.2);
      }
      // Sculpted volumetric multi-layer petals
      for (let l = 0; l < layers; l++) {
        const rMax = (l === 0 ? 0.24 : 0.36) * sc;
        const lift = (l === 0 ? 0.16 : 0.08) * sc;
        const cnt = petalsPerLayer + l * 2;
        for (let k = 0; k < cnt; k++) {
          const a = (TAU * k) / cnt + l * 0.52;
          for (let iu = 0; iu < 5; iu++) {
            const u = (iu + 1) / 5;
            const wSpread = Math.sin(u * Math.PI * 0.85) * (l === 0 ? 0.10 : 0.14) * sc;
            for (const v of [-0.7, 0, 0.7]) {
              const lr = 0.03 * sc + u * rMax;
              const up = lift * Math.sin(u * Math.PI * 0.8) - u * u * 0.06 * sc;
              const lw = v * wSpread;
              const lt1 = Math.cos(a) * lr - Math.sin(a) * lw;
              const lt2 = Math.sin(a) * lr + Math.cos(a) * lw;
              const px = bx + fr.t1[0] * lt1 + fr.t2[0] * lt2 + fr.n[0] * up;
              const py = by + fr.t1[1] * lt1 + fr.t2[1] * lt2 + fr.n[1] * up;
              const pz = bz + fr.t1[2] * lt1 + fr.t2[2] * lt2 + fr.n[2] * up;
              col.push(px, py, pz, fr.n[0] * 0.8 + fr.t1[0] * 0.2, fr.n[1] * 0.8 + 0.15, fr.n[2] * 0.8 + fr.t2[2] * 0.2, mat, u > 0.78 ? 0.94 : 0.45 + 0.3 * u, 0.65 + 0.35 * u, 0.65, bx, by - 0.15, bz, 2.0, 3.2, u > 0.8 ? "*" : "o");
            }
          }
        }
      }
      // Glowing center heart
      col.push(bx + fr.n[0] * 0.08 * sc, by + fr.n[1] * 0.08 * sc, bz + fr.n[2] * 0.08 * sc, fr.n[0], fr.n[1], fr.n[2], MAT_TIP, 0.98, 1.0, 0.65, bx, by, bz, 2.4, 3.4, "*");
    };

    if (groupContributions && groupContributions.length > 0) {
      const n = groupContributions.length;
      groupAnchors.push({ idx: 0, x: cx, y: cy, z: cz, angle: 0 });
      const spreadStep = n > 12 ? 0.36 : 0.42;
      const bloomSc = n > 12 ? 0.78 : (n > 6 ? 0.88 : 0.96);
      const layers = n > 12 ? 2 : 2;
      const ppl = n > 12 ? 5 : 6;
      for (let k = 1; k < n; k++) {
        const a = k * GOLDEN_ANGLE;
        const r = Math.min(1.88, spreadStep * Math.sqrt(k));
        const domeY = -0.05 - 0.18 * Math.sqrt(k);
        const tiltOut = Math.min(0.95, 0.28 + 0.15 * Math.sqrt(k));
        const bx = cx + Math.cos(a) * r;
        const by = cy + domeY;
        const bz = cz + Math.sin(a) * r;
        const [nx, ny, nz] = norm3(Math.cos(a) * tiltOut, 0.92, Math.sin(a) * tiltOut);
        const mat = k % 3 === 1 ? MAT_PETAL_ALT : (k % 3 === 2 ? MAT_GOLD : MAT_PETAL);
        pushMiniBloom(bx, by, bz, nx, ny, nz, bloomSc, mat, layers, ppl);
        groupAnchors.push({ idx: k, x: bx, y: by, z: bz, angle: a });
      }
    } else if (stemCount >= 3) {
      const totalExtra = stemCount - 1;
      const ringSpecs = stemCount === 3
        ? [{ n: 2, r: 0.78, dy: -0.14, sc: 1.05, tilt: 0.56 }]
        : stemCount === 7
          ? [{ n: 6, r: 0.92, dy: -0.18, sc: 0.94, tilt: 0.64 }]
          : [{ n: 4, r: 0.64, dy: -0.02, sc: 0.88, tilt: 0.44 }, { n: 7, r: 1.08, dy: -0.26, sc: 0.86, tilt: 0.72 }];
      let idx = 0;
      for (const rs of ringSpecs) {
        for (let i = 0; i < rs.n && idx < totalExtra; i++) {
          const a = (TAU * i) / rs.n + (rs.r > 0.95 ? 0.34 : 0.12);
          const bx = cx + Math.cos(a) * rs.r;
          const by = cy + rs.dy + Math.sin(i * 1.9) * 0.06;
          const bz = cz + Math.sin(a) * rs.r;
          const [nx, ny, nz] = norm3(Math.cos(a) * rs.tilt, 0.92, Math.sin(a) * rs.tilt);
          const useAlt = hasSec && (idx % 2 === 0 || rs.n === 7);
          pushMiniBloom(bx, by, bz, nx, ny, nz, rs.sc, useAlt ? MAT_PETAL_ALT : MAT_PETAL, 2, stemCount === 12 ? 5 : 6);
          idx++;
        }
      }
    }

    // Optional Fillers tucked around blooms
    if (filler === "babys_breath") {
      const fRng = mulberry32(417);
      const count = 34;
      for (let i = 0; i < count; i++) {
        const a = GOLDEN_ANGLE * i;
        const rr = 0.52 + fRng() * 0.86;
        const fx = cx + Math.cos(a) * rr;
        const fy = cy - 0.12 + fRng() * 0.68;
        const fz = cz + Math.sin(a) * rr;
        col.push(fx, fy, fz, Math.cos(a), 0.7, Math.sin(a), i % 3 === 0 ? MAT_GLASS : MAT_TIP, 0.96, 1.0, 0.72, cx, cy - 0.4, cz, 2.2, 3.2, "*");
        col.push(fx + 0.04, fy + 0.03, fz - 0.03, 0, 1, 0, MAT_TIP, 0.90, 1.0, 0.72, cx, cy - 0.4, cz, 2.2, 3.2, "o");
      }
    } else if (filler === "lavender") {
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6 + 0.25;
        const rBase = 0.66;
        for (let s = 0; s < 10; s++) {
          const u = s / 9;
          const lx = cx + Math.cos(a) * (rBase + u * 0.48);
          const ly = cy - 0.08 + u * 0.96;
          const lz = cz + Math.sin(a) * (rBase + u * 0.48);
          if (s < 3) col.push(lx, ly, lz, 0, 1, 0, MAT_STEM, 0.24, 0.9, 0.6, cx, cy - 0.6, cz, 1.8, 2.8, "|");
          else {
            for (const o of [0, 2.1, 4.2]) {
              col.push(lx + Math.cos(o) * 0.06, ly, lz + Math.sin(o) * 0.06, Math.cos(o), 0.4, Math.sin(o), MAT_PETAL_ALT, 0.85, 0.95, 0.7, cx, cy - 0.5, cz, 2.2, 3.2, "o");
            }
          }
        }
      }
    } else if (filler === "eucalyptus") {
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6 + 0.48;
        for (let s = 0; s < 9; s++) {
          const u = s / 8;
          const ex = cx + Math.cos(a) * (0.58 + u * 0.68);
          const ey = cy - 0.22 + Math.sin(u * Math.PI * 0.75) * 0.82;
          const ez = cz + Math.sin(a) * (0.58 + u * 0.68);
          col.push(ex, ey, ez, 0, 1, 0, MAT_LEAF, 0.72, 0.9, 0.62, cx, cy - 0.5, cz, 1.8, 2.8, "o");
          if (s >= 2) {
            const side = s % 2 === 0 ? 1 : -1;
            col.push(ex - Math.sin(a) * 0.11 * side, ey + 0.04, ez + Math.cos(a) * 0.11 * side, -Math.sin(a) * side, 0.8, Math.cos(a) * side, MAT_LEAF, 0.86, 0.96, 0.66, cx, cy - 0.5, cz, 1.9, 2.9, "O");
          }
        }
      }
    }
    return groupAnchors;
  }

  // Dual-Bloom Sanctuary Partner Plant (Pasangan B on right side of Taman Berdua)
  function addDualGardenPartnerPlant(col, stageInfo, stemStartY, tipY) {
    const ox = 0.78, oz = 0.04;
    const hScale = clamp(Number.isFinite(stageInfo.stemHeightScale) ? stageInfo.stemHeightScale : 1.0, 0.25, 1.15);
    const dnaScale = clamp(Number.isFinite(stageInfo.dnaScale) ? stageInfo.dnaScale : 0.9, 0.36, 1.18);
    const dnaOpen = clamp(Number.isFinite(stageInfo.dnaOpen) ? stageInfo.dnaOpen : 0.8, 0.15, 1.0);
    const stageNum = Math.max(1, Number(stageInfo.stage) || 1);

    const leaves = stageNum <= 2
      ? [[0.58, 0.4, 0.36, 0.14, 0.15, 0.10], [0.68, 3.2, 0.34, 0.13, 0.14, 0.10]]
      : [[0.42, 0.2, 0.86, 0.26, 0.24, 0.30], [0.66, 2.8, 0.78, 0.23, 0.22, 0.28]];
    const pTip = addCurvedStem(col, {
      ox, oz, startY: stemStartY, tipY,
      curveX: -0.10 * hScale, curveZ: 0.03 * hScale,
      baseRad: 0.048, swell: 0.06,
      leaves,
    });
    if (stageInfo.seedMound) {
      addSeedSoilMound(col, ox, stemStartY, oz, hScale <= 0.35 ? 0.96 : 0.84);
    }

    const pushMiniBloomAt = (bx, by, bz, sc, openVal, matMain, layers, ppl) => {
      for (let l = 0; l < layers; l++) {
        const tiltBase = 0.22 + (0.68 * openVal) + l * 0.24;
        const rMax = (l === 0 ? 0.32 : 0.48) * sc;
        const cnt = ppl + l * 2;
        for (let k = 0; k < cnt; k++) {
          const a = (TAU * k) / cnt + l * 0.54;
          for (let iu = 0; iu < 5; iu++) {
            const u = (iu + 1) / 5;
            const wSpread = Math.sin(u * Math.PI * 0.86) * (l === 0 ? 0.14 : 0.18) * sc;
            for (const v of [-0.7, 0, 0.7]) {
              const lr = 0.04 * sc + u * rMax * Math.sin(tiltBase);
              const ly = u * rMax * Math.cos(tiltBase) - u * u * 0.08 * sc * openVal;
              const lw = v * wSpread;
              const px = bx + Math.cos(a) * lr - Math.sin(a) * lw;
              const py = by + ly;
              const pz = bz + Math.sin(a) * lr + Math.cos(a) * lw;
              col.push(px, py, pz, Math.cos(a) * 0.7, 0.72, Math.sin(a) * 0.7, matMain, u > 0.76 ? 0.95 : 0.46 + 0.34 * u, 0.7 + 0.3 * u, 0.75, bx, by - 0.1, bz, 2.2, 3.6, u > 0.82 ? "*" : "o");
            }
          }
        }
      }
      col.push(bx, by + 0.12 * sc, bz, 0, 1, 0, MAT_TIP, 0.98, 1.0, 0.75, bx, by, bz, 2.4, 3.8, "*");
    };

    pushMiniBloomAt(pTip[0], pTip[1], pTip[2], dnaScale * 1.12, dnaOpen, MAT_PETAL_ALT, stageNum >= 3 ? 3 : 2, stageNum >= 3 ? 7 : 5);

    // Day 7+ (Stage 3+): Companion buds around both Partner A & Partner B
    if (stageNum >= 3) {
      const buds = stageNum >= 6
        ? [[-1.32, tipY - 0.42, 0.25, 0.56], [1.34, tipY - 0.40, -0.22, 0.56], [-1.06, tipY - 0.65, -0.34, 0.48], [1.08, tipY - 0.62, 0.32, 0.48]]
        : [[-1.24, tipY - 0.52, 0.22, 0.46], [1.26, tipY - 0.48, -0.20, 0.46]];
      for (const [bx, by, bz, sc] of buds) {
        const rootX = bx < 0 ? -0.78 : ox;
        for (let s = 0; s < 8; s++) {
          const u = s / 7;
          col.push(rootX + (bx - rootX) * u, stemStartY + (by - stemStartY) * u, bz * u, 0, 0.8, 0.2, MAT_STEM, 0.24, 0.9, 0.35 + u * 0.4, rootX, stemStartY, 0, 1.0, 2.4);
        }
        pushMiniBloomAt(bx, by, bz, sc, Math.min(1.0, dnaOpen + 0.1), bx < 0 ? MAT_PETAL : MAT_PETAL_ALT, 2, 5);
      }
    }
    return pTip;
  }

  // -------------------------------------------------------------------------
  // Zero-Clipping 3D Vessels (6 Wrap Papers, 3 Ribbon Styles, Vase, Box, Envelope, Dome)
  // -------------------------------------------------------------------------
  function addVesselAndAddon(col, lidCol, arrangementId, addonId, crownRest, opts = {}) {
    const wrapPaper = opts.wrapPaper || "velvet_maroon";
    const ribbonStyle = opts.ribbonStyle || "classic_bow";
    const stemCount = opts.stemCount || 1;
    const groupCount = Math.max(0, Number(opts.groupCount) || 0);
    const wrapWidthScale = groupCount > 1 ? (1.0 + Math.min(0.62, (groupCount - 1) * 0.045)) : 1.0;
    if (arrangementId === "bouquet") {
      const rings = 28, segs = 36;
      const isFrosted = wrapPaper === "frosted";
      const isTulle = wrapPaper === "lace_tulle";
      const isKraft = wrapPaper === "vintage_kraft";
      const isObsGold = wrapPaper === "obsidian_gold";
      const newsChars = "FLORISTODYSSIA";

      for (let i = 0; i < rings; i++) {
        const s = i / (rings - 1);
        for (let j = 0; j < segs; j++) {
          if (isTulle && (i + j) % 2 === 1 && s > 0.14 && s < 0.92) continue;
          const a = (TAU * j) / segs;
          const backLift = Math.max(0, Math.sin(a)) * 0.46 * Math.pow(s, 1.35);
          const y = -2.18 + s * 2.46 + backLift;
          const baseR = bouquetOuterRadius(-2.18 + s * 2.46) * wrapWidthScale;
          const pleat = Math.sin(a * (isTulle ? 12.0 : 9.0)) * 0.048 * Math.pow(s, 1.1);
          const r = baseR + pleat + backLift * 0.22;
          const isTrim = s > 0.90;
          const mat = isFrosted && !isTrim ? MAT_GLASS : (isObsGold && isTrim ? MAT_GOLD : MAT_VESSEL);
          const ch = isKraft
            ? (isTrim ? "=" : newsChars[(i * 7 + j) % newsChars.length])
            : isTulle
              ? (isTrim ? "~" : "+")
              : (isTrim ? "=" : (j % 2 === 0 ? "#" : ";"));
          col.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), 0.22, Math.sin(a), mat, isTrim ? 0.94 : (isFrosted ? 0.42 : 0.36), isFrosted ? 0.65 : (0.72 + 0.28 * s), 0.16, 0, -1.2, 0, 0.7, 2.1, ch);
        }
      }
      // Closed bottom cap at y = -2.22
      for (let ri = 0; ri < 4; ri++) {
        const rn = (ri + 0.5) / 4, cnt = 8 + ri * 4;
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          col.push(Math.cos(a) * rn * 0.16, -2.22, Math.sin(a) * rn * 0.16, 0, -1, 0, isFrosted ? MAT_GLASS : MAT_VESSEL, 0.28, 0.8, 0.05, 0, -2.22, 0, 0.6, 1.5, "#");
        }
      }
      // Exact-calibrated Silk Ribbon waist band at y = -1.25
      const waistY = -1.25;
      const waistR = bouquetOuterRadius(waistY) * wrapWidthScale + 0.048;
      const bandRows = ribbonStyle === "wax_strap" ? [-1, 0, 1] : [-0.8, 0, 0.8];
      for (const row of bandRows) {
        const ry = waistY + row * 0.055;
        for (let i = 0; i < 36; i++) {
          const a = (TAU * i) / 36;
          col.push(Math.cos(a) * waistR, ry, Math.sin(a) * waistR, Math.cos(a), 0.08, Math.sin(a), MAT_GOLD, 0.88 + (row === 0 ? 0.08 : 0), 1.0, 0.16, 0, waistY, 0, 1.1, 2.1, "=");
        }
      }
      const bowZ = -(waistR + 0.04);
      if (ribbonStyle === "wax_strap") {
        // Wide satin strap with front crimson-gold 3D wax seal medallion
        for (let ri = 0; ri < 5; ri++) {
          const rn = (ri + 0.5) / 5, cnt = 10 + ri * 6;
          for (let j = 0; j < cnt; j++) {
            const a = (TAU * j) / cnt, rr = rn * 0.18;
            col.push(Math.cos(a) * rr, waistY + Math.sin(a) * rr, bowZ - 0.03, Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.98,
              ri === 4 ? MAT_GOLD : MAT_PETAL, ri === 4 ? 0.98 : 0.72, 1.0, 0.16, 0, waistY, bowZ, 1.3, 2.3, ri === 4 ? "o" : "@");
          }
        }
      } else {
        // Classic sculpted double bow loops
        for (const side of [-1, 1]) {
          for (let i = 0; i < 22; i++) {
            const a = (TAU * i) / 22;
            const bx = side * (0.28 + 0.22 * Math.cos(a));
            const by = waistY + 0.15 * Math.sin(a);
            const bz = bowZ - 0.08 * Math.sin(a * 0.5) - 0.04;
            col.push(bx, by, bz, side * 0.42, 0.24, -0.88, MAT_GOLD, 0.96, 1.0, 0.16, 0, waistY, bowZ, 1.3, 2.3, "*");
          }
        }
        // Medium tails vs Long Flowing Tails swaying in wind
        const isLong = ribbonStyle === "flowing_tails";
        const tailSteps = isLong ? 26 : 16;
        const tailDrop = isLong ? 1.04 : 0.56;
        for (const side of [-1, 1]) {
          for (let i = 0; i < tailSteps; i++) {
            const u = i / (tailSteps - 1);
            const flutter = isLong ? Math.sin(u * Math.PI * 1.4) * 0.12 * side : 0;
            col.push(side * (0.10 + u * 0.30) + flutter, waistY - 0.06 - u * tailDrop, bowZ - u * (isLong ? 0.16 : 0.09), 0, 0.18, -0.98, MAT_GOLD, 0.86, 1.0, isLong ? 0.32 + u * 0.52 : 0.16, 0, waistY, bowZ, 1.3, 2.3, "|");
          }
        }
      }
      if (stemCount <= 1) addCompanionBuds(col, crownRest[0], 0.14, crownRest[2]);
      return;
    }

    if (arrangementId === "vase") {
      // Sculpted 32x36 Fluted Obsidian Crystal Vase (MAT_GLASS for 2-layer translucent Z-tested glass!)
      const rings = 32, segs = 36;
      for (let i = 0; i < rings; i++) {
        const s = i / (rings - 1);
        const y = -2.30 + s * 2.20;
        const baseR = vaseOuterRadius(y);
        for (let j = 0; j < segs; j++) {
          const a = (TAU * j) / segs;
          const flute = Math.sin(a * 12.0) * 0.018 * (1 - 0.4 * s);
          const r = baseR + flute;
          const isRim = s > 0.94 || s < 0.06;
          const isRib = Math.abs(Math.sin(a * 3 + 0.5)) > 0.93;
          const ch = isRim ? "=" : (isRib ? "|" : ".");
          col.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), 0.10, Math.sin(a), MAT_GLASS, isRim ? 0.98 : (isRib ? 0.65 : 0.28), isRim ? 1.0 : 0.60, 0.04, 0, -1.2, 0, 0.5, 1.8, ch);
        }
      }
      // Thick solid obsidian glass base plate at y = -2.30
      for (let ri = 0; ri < 7; ri++) {
        const rn = (ri + 0.5) / 7, cnt = 10 + ri * 6;
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          const r = rn * 0.43;
          col.push(Math.cos(a) * r, -2.30, Math.sin(a) * r, 0, -1, 0, MAT_VESSEL, rn > 0.85 ? 0.86 : 0.28, 0.92, 0.04, 0, -2.30, 0, 0.5, 1.6, "=");
        }
      }
      // Water/blood meniscus disc strictly inside the glass wall at y = -0.84
      const waterY = -0.84;
      const waterR = vaseOuterRadius(waterY) - 0.06;
      for (let ri = 0; ri < 8; ri++) {
        const rn = (ri + 0.5) / 8, cnt = 12 + ri * 6;
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          col.push(Math.cos(a) * rn * waterR, waterY, Math.sin(a) * rn * waterR, 0, 1, 0, MAT_EFFECT, rn > 0.88 ? 0.82 : 0.48, 0.88, 0.04, 0, waterY, 0, 0.9, 1.9, "~");
        }
      }
      return;
    }

    if (arrangementId === "gift_box") {
      // Velvet Maroon 3D Luxury Gift Box: bw=1.38, bd=1.12, y in [-2.28, -1.06]
      const bw = 1.38, bd = 1.12, y0 = -2.28, y1 = -1.06, cushY = -1.22;
      const addBoxFace = (dest, nx, ny, nz, uSteps, vSteps, fn, m, rimFn, ch) => {
        for (let iu = 0; iu < uSteps; iu++) {
          const u = -1 + (2 * iu) / (uSteps - 1);
          for (let iv = 0; iv < vSteps; iv++) {
            const v = -1 + (2 * iv) / (vSteps - 1);
            const [x, y, z] = fn(u, v);
            const edge = Math.max(Math.abs(u), Math.abs(v)) > 0.88;
            dest.push(x, y, z, nx, ny, nz, edge ? MAT_GOLD : m, rimFn ? rimFn(u, v, edge) : (edge ? 0.94 : 0.34), 0.92, 0.03, 0, y0, 0, 0.4, 1.4, edge ? "=" : ch);
          }
        }
      };
      // 4 walls + solid bottom floor
      addBoxFace(col, 0, 0, 1, 20, 12, (u, v) => [u * bw, (y0 + y1) * 0.5 + v * ((y1 - y0) * 0.5), bd], MAT_VESSEL, null, "#");
      addBoxFace(col, 0, 0, -1, 20, 12, (u, v) => [u * bw, (y0 + y1) * 0.5 + v * ((y1 - y0) * 0.5), -bd], MAT_VESSEL, null, "#");
      addBoxFace(col, -1, 0, 0, 16, 12, (u, v) => [-bw, (y0 + y1) * 0.5 + v * ((y1 - y0) * 0.5), u * bd], MAT_VESSEL, null, "#");
      addBoxFace(col, 1, 0, 0, 16, 12, (u, v) => [bw, (y0 + y1) * 0.5 + v * ((y1 - y0) * 0.5), u * bd], MAT_VESSEL, null, "#");
      addBoxFace(col, 0, -1, 0, 14, 12, (u, v) => [u * bw, y0, v * bd], MAT_VESSEL, null, "#");
      // Inner tufted velvet cushion bed seated neatly inside box walls
      addBoxFace(col, 0, 1, 0, 18, 14, (u, v) => [
        u * (bw - 0.08),
        cushY + Math.sin(u * 6) * Math.sin(v * 5) * 0.015,
        v * (bd - 0.08),
      ], MAT_VESSEL, (_, __, e) => (e ? 0.55 : 0.28), ":");

      // Complete 5-face Hinged 3D Lid (pivots open around back edge (0, y1, -bd))
      const lw = bw + 0.06, ld = bd + 0.06, lh = 0.24;
      addBoxFace(lidCol, 0, 1, 0, 16, 12, (u, v) => [u * lw, y1 + lh, v * ld], MAT_VESSEL, (_, __, e) => (e ? 0.96 : 0.42), "#");
      addBoxFace(lidCol, 0, 0, 1, 16, 4, (u, v) => [u * lw, y1 + lh * 0.5 + v * lh * 0.5, ld], MAT_VESSEL, null, "=");
      addBoxFace(lidCol, 0, 0, -1, 16, 4, (u, v) => [u * lw, y1 + lh * 0.5 + v * lh * 0.5, -ld], MAT_VESSEL, null, "=");
      addBoxFace(lidCol, -1, 0, 0, 12, 4, (u, v) => [-lw, y1 + lh * 0.5 + v * lh * 0.5, u * ld], MAT_VESSEL, null, "=");
      addBoxFace(lidCol, 1, 0, 0, 12, 4, (u, v) => [lw, y1 + lh * 0.5 + v * lh * 0.5, u * ld], MAT_VESSEL, null, "=");

      // Front gold clasp bow mounted on +bd wall
      for (let i = 0; i < 18; i++) {
        const a = (TAU * i) / 18;
        col.push(Math.cos(a) * 0.20, y1 - 0.30 + Math.sin(a) * 0.12, bd + 0.03, 0, 0.2, 0.98, MAT_GOLD, 0.96, 1.0, 0.03, 0, y1, bd, 0.8, 1.8, "*");
      }

      // ---- Non-Overlapping Right-Front Add-On Zone (strictly inside x in [0.16, 1.24], z in [-0.14, 0.96]) ----
      const ax = 0.58, ay = -1.18, az = 0.32;
      // Subtle raised velvet pedestal ring directly under add-on
      for (let i = 0; i < 20; i++) {
        const a = (TAU * i) / 20;
        col.push(ax + Math.cos(a) * 0.34, ay + 0.01, az + Math.sin(a) * 0.30, Math.cos(a), 0.6, Math.sin(a), MAT_GOLD, 0.78, 0.95, 0.03, ax, ay, az, 1.2, 2.0, ".");
      }

      if (addonId === "ring") {
        // Thick 3D golden band + faceted sparkling diamond crown
        for (let i = 0; i < 32; i++) {
          const a = (TAU * i) / 32;
          for (let j = 0; j < 6; j++) {
            const b = (TAU * j) / 6;
            const rMaj = 0.22 + 0.032 * Math.cos(b);
            col.push(ax + Math.cos(a) * rMaj, ay + 0.24 + Math.sin(a) * rMaj, az + 0.032 * Math.sin(b), Math.cos(a), Math.sin(a), Math.sin(b), MAT_GOLD, 0.96, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "o");
          }
        }
        for (let ring = 0; ring < 3; ring++) {
          const rr = 0.06 + ring * 0.045, yy = ay + 0.50 + (ring === 1 ? 0.04 : 0);
          for (let i = 0; i < 12; i++) {
            const a = (TAU * i) / 12;
            col.push(ax + Math.cos(a) * rr, yy, az + Math.sin(a) * rr, Math.cos(a), 0.75, Math.sin(a), MAT_GOLD, 1.0, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "*");
          }
        }
        col.push(ax, ay + 0.60, az, 0, 1, 0, MAT_GOLD, 1.0, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "@");
      } else if (addonId === "necklace") {
        // Draped golden chain + sculpted volumetric ruby-heart pendant resting cleanly above cushion (y >= -1.18)
        for (let i = 0; i < 28; i++) {
          const u = -1 + (2 * i) / 27;
          col.push(ax + u * 0.36, ay + 0.56 - (1 - u * u) * 0.22, az + 0.04, 0, 0.5, 0.85, MAT_GOLD, 0.94, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "o");
        }
        for (let layer = -1; layer <= 1; layer++) {
          const zOff = layer * 0.032, sc = layer === 0 ? 0.016 : 0.013;
          for (let i = 0; i < 32; i++) {
            const t = (TAU * i) / 32;
            const hx = 16 * Math.pow(Math.sin(t), 3) * sc;
            const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sc;
            col.push(ax + hx, ay + 0.30 + hy, az + 0.08 + zOff, 0, 0.3, layer >= 0 ? 0.95 : -0.95, layer === 0 ? MAT_GOLD : MAT_PETAL, 0.96, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "@");
          }
        }
      } else if (addonId === "bear") {
        // High-density 3D plush teddy bear sitting cleanly on cushion with maroon bow
        const pushSphere = (cx, cy, cz, r, n, m, ch) => {
          for (let i = 0; i < n; i++) {
            const y = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = GOLDEN_ANGLE * i;
            const nx = Math.cos(th) * rad, nz = Math.sin(th) * rad;
            col.push(cx + nx * r, cy + y * r, cz + nz * r, nx, y, nz, m, 0.58, 0.96, 0.03, ax, ay, az, 1.8, 2.8, ch);
          }
        };
        pushSphere(ax, ay + 0.24, az, 0.24, 48, MAT_ADDON, "#");
        pushSphere(ax, ay + 0.58, az, 0.19, 40, MAT_ADDON, "#");
        pushSphere(ax - 0.15, ay + 0.74, az, 0.075, 16, MAT_ADDON, "o");
        pushSphere(ax + 0.15, ay + 0.74, az, 0.075, 16, MAT_ADDON, "o");
        pushSphere(ax, ay + 0.54, az + 0.16, 0.072, 14, MAT_GOLD, ":");
        pushSphere(ax - 0.23, ay + 0.26, az + 0.06, 0.082, 16, MAT_ADDON, "o");
        pushSphere(ax + 0.23, ay + 0.26, az + 0.06, 0.082, 16, MAT_ADDON, "o");
        pushSphere(ax - 0.11, ay + 0.09, az + 0.18, 0.085, 14, MAT_ADDON, "o");
        pushSphere(ax + 0.11, ay + 0.09, az + 0.18, 0.085, 14, MAT_ADDON, "o");
        col.push(ax, ay + 0.41, az + 0.22, 0, 0.3, 0.95, MAT_PETAL, 0.98, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "*");
      } else if (addonId === "truffle") {
        // 6 sculpted dark chocolate truffles with golden drizzle on velvet tray
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const tx = ax - 0.26 + c * 0.26;
            const tz = az - 0.14 + r * 0.28;
            for (let i = 0; i < 24; i++) {
              const y = 1 - (i / 23) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = GOLDEN_ANGLE * i;
              col.push(tx + Math.cos(th) * rad * 0.105, ay + 0.14 + y * 0.092, tz + Math.sin(th) * rad * 0.105,
                Math.cos(th) * rad, y, Math.sin(th) * rad, i % 4 === 0 ? MAT_GOLD : MAT_ADDON, i % 4 === 0 ? 0.98 : 0.44, 0.96, 0.03, ax, ay, az, 1.8, 2.8, i % 4 === 0 ? "*" : "@");
            }
          }
        }
      } else if (addonId === "scroll") {
        // Ivory parchment scroll tied with golden ribbon strictly within x in [0.18, 0.98]
        for (let i = 0; i < 24; i++) {
          const u = -1 + (2 * i) / 23;
          for (let j = 0; j < 12; j++) {
            const a = (TAU * j) / 12;
            const isRib = Math.abs(u) < 0.14;
            col.push(ax + u * 0.36, ay + 0.20 + Math.cos(a) * 0.12, az + Math.sin(a) * 0.12, 0, Math.cos(a), Math.sin(a),
              isRib ? MAT_GOLD : MAT_ADDON, isRib ? 0.98 : 0.68, 1.0, 0.03, ax, ay, az, 1.8, 2.8, isRib ? "=" : ":");
          }
        }
      } else if (addonId === "tiara") {
        // Sculpted golden crystal tiara seated cleanly above cushion (y >= -1.18)
        for (let i = 0; i <= 32; i++) {
          const u = -1 + (2 * i) / 32;
          const th = u * Math.PI * 0.56;
          const rx = Math.sin(th) * 0.34, rz = Math.cos(th) * 0.20 - 0.06;
          col.push(ax + rx, ay + 0.08, az + rz, Math.sin(th), 0.35, Math.cos(th), MAT_GOLD, 0.96, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "=");
          // Five gothic crystal arches rising along the crescent
          const peak = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 1.45) * 0.34;
          const arch = Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.12 * (1 - Math.abs(u) * 0.35);
          const stepsY = 5;
          for (let s = 1; s <= stepsY; s++) {
            const f = s / stepsY;
            const yy = ay + 0.08 + (peak + arch) * f;
            col.push(ax + rx * (1 - f * 0.06), yy, az + rz * (1 - f * 0.06), Math.sin(th), 0.55, Math.cos(th),
              s === stepsY ? MAT_GOLD : MAT_GLASS, s === stepsY ? 1.0 : 0.90, 1.0, 0.03, ax, ay, az, 1.9, 2.9, s === stepsY ? "*" : "o");
          }
        }
        // Center crown diamond jewel
        col.push(ax, ay + 0.54, az + 0.15, 0, 0.7, 0.7, MAT_GOLD, 1.0, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "@");
      } else if (addonId === "pocket_watch") {
        // Antique golden fob watch with open hinged lid, ivory dial, hands & bow ring
        const wy = ay + 0.24, wr = 0.23;
        for (let i = 0; i < 32; i++) {
          const a = (TAU * i) / 32;
          col.push(ax + Math.cos(a) * wr, wy + Math.sin(a) * wr, az, Math.cos(a), Math.sin(a), 0.25, MAT_GOLD, 0.96, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "o");
          col.push(ax + Math.cos(a) * wr, wy + Math.sin(a) * wr, az - 0.06, Math.cos(a), Math.sin(a), -0.4, MAT_GOLD, 0.92, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "=");
          // Open hinged lid angled backward above watch top
          const lx = Math.cos(a) * wr * 0.96;
          const ly = (Math.sin(a) * wr + wr) * 0.65;
          const lz = -(Math.sin(a) * wr + wr) * 0.76;
          col.push(ax + lx, wy + wr + ly * 0.92, az + lz * 0.78, 0, 0.76, 0.65, MAT_GOLD, 0.94, 0.98, 0.03, ax, ay, az, 1.9, 2.9, ".");
        }
        // Ivory watch face & hour markers
        for (let ri = 0; ri < 3; ri++) {
          const rn = (ri + 0.5) / 3, cnt = 10 + ri * 6;
          for (let i = 0; i < cnt; i++) {
            const a = (TAU * i) / cnt;
            col.push(ax + Math.cos(a) * wr * 0.78 * rn, wy + Math.sin(a) * wr * 0.78 * rn, az + 0.01, 0, 0, 1,
              ri === 2 && i % 3 === 0 ? MAT_GOLD : MAT_ADDON, 0.78, 1.0, 0.03, ax, ay, az, 1.8, 2.8, ":");
          }
        }
        // Watch hands pointing to 10:10
        for (let s = 1; s <= 5; s++) {
          const f = s / 5;
          col.push(ax - f * 0.10, wy + f * 0.09, az + 0.025, 0, 0, 1, MAT_PETAL, 0.96, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "|");
          col.push(ax + f * 0.12, wy + f * 0.08, az + 0.025, 0, 0, 1, MAT_PETAL, 0.96, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "/");
        }
        // Top crown ring + draped short chain (stays >= -1.16)
        for (let i = 0; i < 12; i++) {
          const a = (TAU * i) / 12;
          col.push(ax + Math.cos(a) * 0.06, wy + wr + 0.08 + Math.sin(a) * 0.05, az, Math.cos(a), Math.sin(a), 0.3, MAT_GOLD, 0.98, 1.0, 0.03, ax, ay, az, 1.9, 2.9, "o");
        }
        for (let i = 0; i < 14; i++) {
          const u = i / 13;
          col.push(ax + u * 0.32, ay + 0.06 + Math.sin(u * Math.PI) * 0.05, az + 0.12 + u * 0.10, 0, 0.8, 0.6, MAT_GOLD, 0.90, 1.0, 0.03, ax, ay, az, 1.9, 2.9, ".");
        }
      } else if (addonId === "butterfly") {
        // Luminous 3D Butterfly perched above cushion with sculpted twin wing pairs & golden margins
        const by = ay + 0.34;
        // Slender thorax & golden head
        for (let i = 0; i < 10; i++) {
          const u = -1 + (2 * i) / 9;
          col.push(ax, by + u * 0.04, az + u * 0.18, 0, 0.8, 0.6, MAT_GOLD, 0.98, 1.0, 0.03, ax, ay, az, 1.8, 2.8, "|");
        }
        // Twin golden antennae
        for (const side of [-1, 1]) {
          for (let i = 1; i <= 7; i++) {
            const f = i / 7;
            col.push(ax + side * f * 0.13, by + 0.05 + f * 0.14, az + 0.19 + f * 0.08, side * 0.3, 0.8, 0.5, MAT_GOLD, 0.96, 1.0, 0.03, ax, ay, az, 1.9, 2.9, i === 7 ? "*" : ".");
          }
        }
        // Sculpted upper & lower wing pairs angled ~38° upward
        for (const side of [-1, 1]) {
          for (let iu = 0; iu < 10; iu++) {
            const u = (iu + 1) / 10;
            for (let iv = 0; iv < 12; iv++) {
              const v = -1 + (2 * iv) / 11;
              const isUpper = v >= -0.05;
              const span = isUpper ? 0.44 * Math.sin(u * Math.PI * 0.88) : 0.28 * Math.sin(u * Math.PI * 0.82);
              const sweep = isUpper ? 0.14 * u + v * 0.22 * u : -0.24 * u + v * 0.18 * u;
              const wx = ax + side * (0.03 + u * span * 0.92);
              const wy = by + 0.04 + Math.abs(u * span) * 0.68 + Math.sin(u * 4 + v) * 0.015;
              const wz = az + sweep * 0.85;
              const edge = u > 0.82 || Math.abs(v) > 0.86;
              col.push(wx, wy, wz, -side * 0.45, 0.88, 0.15, edge ? MAT_GOLD : MAT_ADDON, edge ? 1.0 : 0.62, 0.98, 0.03, ax, ay, az, 1.9, 2.9, edge ? "*" : ":");
            }
          }
        }
      }
      return;
    }

    if (arrangementId === "envelope_bouquet") {
      // Vintage parchment-maroon folded envelope pouch (x in [-0.82, 0.82], y in [-2.18, -0.58])
      const ew = 0.82, yBot = -2.18, yTop = -0.58;
      // Front & back tapered envelope body
      for (let iy = 0; iy < 22; iy++) {
        const s = iy / 21;
        const y = yBot + (yTop - yBot) * s;
        const wAt = ew * (0.52 + 0.48 * Math.pow(s, 0.65));
        const dAt = 0.10 + 0.14 * Math.sin(s * Math.PI * 0.72);
        const nxCount = 22;
        for (let ix = 0; ix < nxCount; ix++) {
          const u = -1 + (2 * ix) / (nxCount - 1);
          const x = u * wAt;
          const isBorder = Math.abs(u) > 0.90 || s < 0.06 || s > 0.94;
          const isDiag = Math.abs(s - (1 - Math.abs(u)) * 0.76) < 0.055;
          // Front panel (+z)
          col.push(x, y, dAt * (1 - 0.16 * u * u), u * 0.16, 0.08, 0.98,
            (isBorder || isDiag) ? MAT_GOLD : MAT_VESSEL, (isBorder || isDiag) ? 0.90 : 0.38, 0.95, 0.14, 0, -1.35, 0, 0.6, 1.9, (isBorder || isDiag) ? "=" : "#");
          // Back panel (-z)
          col.push(x, y, -dAt * (1 - 0.16 * u * u), u * 0.16, 0.08, -0.98,
            isBorder ? MAT_GOLD : MAT_VESSEL, isBorder ? 0.84 : 0.32, 0.92, 0.14, 0, -1.35, 0, 0.6, 1.9, isBorder ? "=" : "#");
        }
      }
      // Tall open triangular back flap framing the bouquet neck (y from -0.58 up to -0.04)
      for (let iy = 0; iy < 16; iy++) {
        const s = iy / 15;
        const y = yTop + s * 0.56;
        const wFlap = ew * (1 - s * 0.96);
        const steps = Math.max(3, Math.round(20 * (1 - s * 0.82)));
        for (let ix = 0; ix < steps; ix++) {
          const u = steps > 1 ? -1 + (2 * ix) / (steps - 1) : 0;
          const edge = Math.abs(u) > 0.85 || s > 0.90;
          col.push(u * wFlap, y, -0.18 - s * 0.12, 0, 0.20, -0.98, edge ? MAT_GOLD : MAT_VESSEL, edge ? 0.94 : 0.42, 0.94, 0.14, 0, yTop, -0.18, 0.9, 2.1, edge ? "=" : ":");
        }
      }
      // Centered glowing crimson wax seal disc with golden rim on front envelope face
      const sy = -1.26, sz = 0.26;
      for (let ri = 0; ri < 5; ri++) {
        const rn = (ri + 0.5) / 5, cnt = 10 + ri * 6;
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          const r = rn * 0.20;
          const isRim = ri === 4;
          col.push(Math.cos(a) * r, sy + Math.sin(a) * r, sz + (isRim ? 0.01 : 0.02), Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.98,
            isRim ? MAT_GOLD : MAT_PETAL, isRim ? 0.98 : 0.65, 1.0, 0.14, 0, sy, sz, 1.2, 2.2, isRim ? "o" : "@");
        }
      }
      // Companion buds peeking gracefully inside the envelope opening
      addCompanionBuds(col, crownRest[0], -0.14, crownRest[2]);
      return;
    }

    if (arrangementId === "lantern_dome") {
      // Ornate Obsidian & Gold circular pedestal base at y = -2.28 (r = 1.15)
      const baseY = -2.28, domeR = 1.12;
      for (let ri = 0; ri < 10; ri++) {
        const rn = (ri + 0.5) / 10, cnt = 16 + ri * 6;
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt;
          const isRim = ri >= 8;
          col.push(Math.cos(a) * rn * (domeR + 0.05), baseY, Math.sin(a) * rn * (domeR + 0.05), 0, 1, 0,
            isRim ? MAT_GOLD : MAT_VESSEL, isRim ? 0.92 : 0.30, 0.96, 0.04, 0, baseY, 0, 0.4, 1.5, isRim ? "=" : "#");
        }
      }
      // Vertical golden base collar band
      for (let row = 0; row < 3; row++) {
        const ry = baseY + row * 0.06;
        for (let j = 0; j < 40; j++) {
          const a = (TAU * j) / 40;
          col.push(Math.cos(a) * (domeR + 0.05), ry, Math.sin(a) * (domeR + 0.05), Math.cos(a), 0.15, Math.sin(a),
            row === 2 ? MAT_GOLD : MAT_VESSEL, row === 2 ? 0.96 : 0.40, 0.98, 0.04, 0, baseY, 0, 0.4, 1.5, "=");
        }
      }
      // Curved 2-layer translucent MAT_GLASS bell-jar dome (y in [-2.16, +1.55])
      const rings = 34, segs = 36;
      for (let i = 0; i < rings; i++) {
        const s = i / (rings - 1);
        let y, r, ny;
        if (s < 0.64) {
          const u = s / 0.64;
          y = -2.16 + u * 2.58;
          r = domeR - u * 0.04;
          ny = 0.06;
        } else {
          const u = (s - 0.64) / 0.36;
          const phi = u * Math.PI * 0.46;
          y = 0.42 + Math.sin(phi) * 1.13;
          r = Math.max(0.14, Math.cos(phi) * (domeR - 0.04));
          ny = Math.sin(phi);
        }
        for (let j = 0; j < segs; j++) {
          const a = (TAU * j) / segs;
          const isRib = (j % 9 === 0);
          const isBand = s > 0.62 && s < 0.66;
          col.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * Math.sqrt(Math.max(0.05, 1 - ny * ny)), ny, Math.sin(a) * Math.sqrt(Math.max(0.05, 1 - ny * ny)),
            (isRib || isBand) ? MAT_GOLD : MAT_GLASS, isBand ? 0.94 : (isRib ? 0.72 : 0.28), (isRib || isBand) ? 0.96 : 0.56, 0.04, 0, -0.4, 0, 0.5, 1.9, isBand ? "=" : (isRib ? "|" : "."));
        }
      }
      // Top golden lantern cap & hanging ring (y = 1.56..1.88)
      for (let i = 0; i < 18; i++) {
        const a = (TAU * i) / 18;
        col.push(Math.cos(a) * 0.16, 1.57, Math.sin(a) * 0.16, Math.cos(a), 0.6, Math.sin(a), MAT_GOLD, 0.98, 1.0, 0.04, 0, 1.57, 0, 0.8, 1.9, "=");
      }
      for (let i = 0; i < 20; i++) {
        const a = (TAU * i) / 20;
        col.push(Math.cos(a) * 0.14, 1.72 + Math.sin(a) * 0.14, 0, Math.cos(a), Math.sin(a), 0.2, MAT_GOLD, 1.0, 1.0, 0.04, 0, 1.72, 0, 0.9, 2.0, "o");
      }
    }
  }

  // -------------------------------------------------------------------------
  // Main Builder: 18 HD Volumetric Flowers + 6 Zero-Clipping Vessels + Modular Mix + DNA Lab
  // -------------------------------------------------------------------------
  function addSeedSoilMound(col, ox, baseY, oz, moundScale = 1.0) {
    const s = clamp(moundScale, 0.6, 1.25);
    const rings = 9;
    for (let ir = 0; ir < rings; ir++) {
      const rf = (ir + 0.5) / rings;
      const rad = (0.08 + rf * 0.68) * s;
      const domeY = baseY + Math.cos(rf * Math.PI * 0.5) * 0.24 * s;
      const cnt = Math.max(8, Math.round(10 + rf * 20));
      for (let j = 0; j < cnt; j++) {
        const ang = (TAU * j) / cnt + ir * 0.37;
        const wob = 0.025 * Math.sin(ang * 5 + ir * 1.9) * s;
        const px = ox + Math.cos(ang) * (rad + wob);
        const pz = oz + Math.sin(ang) * (rad + wob);
        const py = domeY + Math.sin(ang * 3 + rf * 6) * 0.018 * s;
        const ny = 0.86;
        const nx = Math.cos(ang) * rf * 0.5;
        const nz = Math.sin(ang) * rf * 0.5;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const mat = ir <= 2 ? MAT_LEAF : MAT_STEM;
        const rim = ir <= 1 ? 0.58 : (1 - rf) * 0.22;
        const ao = 0.42 + (1 - rf) * 0.54;
        col.push(px, py, pz, nx / nl, ny / nl, nz / nl, mat, rim, ao, rf, ox, baseY, oz, 0.0, 0.35);
      }
    }
    // Soft glowing crest glints right where the sprout breaks through the earth
    for (let k = 0; k < 18; k++) {
      const ang = (TAU * k) / 18;
      const rad = (0.07 + (k % 3) * 0.065) * s;
      const py = baseY + (0.21 + (k % 2) * 0.04) * s;
      col.push(ox + Math.cos(ang) * rad, py, oz + Math.sin(ang) * rad, 0, 1, 0, MAT_GOLD, 0.92, 1.0, 0.9, ox, baseY, oz, 0.0, 0.40);
    }
  }

  function buildSceneGeometry(flowerId, arrangementId = "single", addonId = "ring", opts = {}) {
    const col = createCollector();
    const lidCol = createCollector();
    const stData = { filPts: [], filNrm: [], filRim: [], filS: [], filLens: [], tipPts: [], tipNrm: [] };
    const rng = mulberry32(99);

    const stemCount = [1, 3, 7, 12].includes(Number(opts.stemCount)) ? Number(opts.stemCount) : 1;
    const secondaryFlower = opts.secondaryFlower || "none";
    const filler = opts.filler || "none";
    const wrapPaper = opts.wrapPaper || "velvet_maroon";
    const ribbonStyle = opts.ribbonStyle || "classic_bow";
    const groupContributions = Array.isArray(opts.groupContributions) && opts.groupContributions.length > 0
      ? opts.groupContributions
      : null;
    const dna = opts.dna || {};
    const stemHeightScale = clamp(Number.isFinite(dna.stemHeightScale) ? dna.stemHeightScale : 1.0, 0.22, 1.15);
    const seedMound = Boolean(dna.seedMound);
    const wilt = clamp(Number.isFinite(dna.wilt) ? dna.wilt : 0, 0, 1);
    const isDead = dna.healthState === "dead" || wilt >= 0.95;
    activeDna = {
      open: clamp(Number.isFinite(dna.open) ? dna.open : 1.0, 0.10, 1.0),
      droop: clamp(Number.isFinite(dna.droop) ? dna.droop : 0.5, 0.0, 1.0),
      density: clamp(Number.isFinite(dna.density) ? dna.density : 1.0, 0.5, 1.5),
      scale: clamp(Number.isFinite(dna.scale) ? dna.scale : 1.0, 0.32, 1.35),
      stemHeightScale,
      seedMound,
      wilt,
      isDead,
    };

    // Pre-calibrated anchor/clipping constraints per arrangement BEFORE building flower
    const isSingle = arrangementId === "single";
    const isBouquet = arrangementId === "bouquet";
    const isVase = arrangementId === "vase";
    const isBox = arrangementId === "gift_box";
    const isEnvelope = arrangementId === "envelope_bouquet";
    const isDome = arrangementId === "lantern_dome";

    const multiScale = groupContributions
      ? (groupContributions.length >= 14 ? 0.62 : groupContributions.length >= 7 ? 0.72 : groupContributions.length >= 3 ? 0.82 : 0.96)
      : (stemCount === 12 ? 0.58 : stemCount === 7 ? 0.68 : stemCount === 3 ? 0.80 : 1.0);
    const stemOx = isBox ? -0.44 : 0;
    const stemOz = isBox ? -0.16 : 0;
    const stemStartY = isBox ? -1.22 : isDome ? -2.20 : isVase ? -2.14 : isBouquet ? -2.08 : isEnvelope ? -1.96 : POOL_Y;
    const baseStemTipY = isBox ? 0.16 : isDome ? 0.12 : isBouquet ? 0.36 : isEnvelope ? 0.42 : STEM_TOP_Y;
    const stemTipY = Math.abs(stemHeightScale - 1.0) < 0.001
      ? baseStemTipY
      : stemStartY + (baseStemTipY - stemStartY) * stemHeightScale;
    const curveScale = stemHeightScale < 1.0 ? stemHeightScale : 1.0;
    const stemCurveX = (isSingle ? 0.20 : isBouquet ? 0.0 : isVase ? 0.03 : isDome ? 0.02 : 0.04) * curveScale;
    const stemCurveZ = (isSingle ? 0.09 : isBouquet ? 0.0 : 0.02) * curveScale;
    const bloomScale = (isBox ? 0.78 : isDome ? 0.72 : isBouquet ? 0.94 : isEnvelope ? 0.90 : 1.0) * multiScale * activeDna.scale * (isDead ? 0.72 : 1.0);
    const swayMult = (isBox ? 0.15 : isDome ? 0.18 : (isBouquet || isEnvelope) ? 0.22 : isVase ? 0.45 : 1.0) * curveScale * (isDead ? 0.08 : 1.0);

    // Restrict leaves/thorns so zero geometry ever clips wrapper, envelope, dome, glass vase, or gift box walls
    const pickLeaves = (defaultLeaves) => {
      if (isSingle) {
        if (stemHeightScale <= 0.35) {
          return [[0.62, -0.55, 0.34, 0.13, 0.15, 0.08], [0.68, 2.55, 0.32, 0.12, 0.15, 0.08]];
        }
        if (stemHeightScale <= 0.70 && Array.isArray(defaultLeaves)) {
          return defaultLeaves.slice(0, 2).map((lv) => [lv[0], lv[1], (lv[2] || 1.0) * 0.58, (lv[3] || 0.25) * 0.58, (lv[4] ?? 0.22) * 0.75, (lv[5] ?? 0.36) * 0.65]);
        }
        if (stemHeightScale < 0.99 && Array.isArray(defaultLeaves)) {
          return defaultLeaves.map((lv) => [lv[0], lv[1], (lv[2] || 1.0) * 0.85, (lv[3] || 0.25) * 0.85, lv[4], lv[5]]);
        }
        return defaultLeaves;
      }
      if (isBouquet || isEnvelope) return [[0.78, -0.5, 0.80, 0.21, 0.24, 0.34], [0.86, 2.5, 0.76, 0.19, 0.22, 0.32]];
      if (isVase) return [[0.84, -0.35, 0.92, 0.22, 0.26, 0.36], [0.89, 2.65, 0.86, 0.20, 0.24, 0.34]];
      if (isDome) return [[0.62, -0.7, 0.62, 0.16, 0.20, 0.26], [0.70, 2.4, 0.58, 0.15, 0.18, 0.24]];
      return [[0.78, -0.9, 0.56, 0.16, 0.18, 0.26], [0.84, 2.2, 0.52, 0.15, 0.16, 0.24]];
    };
    const pickThorns = (defaultThorns) => (isSingle && stemHeightScale >= 0.70 ? defaultThorns : null);

    let stemTip;
    let petalPool;
    let stamenStart = 2.75;

    const stemBase = (extra = {}) => ({
      ox: stemOx, oz: stemOz, startY: stemStartY, tipY: stemTipY,
      curveX: extra.curveX ?? stemCurveX, curveZ: extra.curveZ ?? stemCurveZ,
      baseRad: extra.baseRad ?? 0.056, swell: extra.swell ?? 0.07,
      thorns: pickThorns(extra.thorns), leaves: pickLeaves(extra.leaves),
      wilt, isDead,
    });

    if (flowerId === "velvet_rose") {
      stemTip = addCurvedStem(col, stemBase({
        thorns: [[0.18, 0.3], [0.30, 2.15], [0.44, 4.1], [0.56, 1.05], [0.68, 3.05], [0.80, 5.15]],
        leaves: [[0.28, -0.35, 1.42, 0.42, 0.26, 0.42], [0.50, 1.75, 1.34, 0.38, 0.24, 0.40], [0.72, 3.85, 1.25, 0.35, 0.22, 0.36]],
      }));
      const petals = [];
      for (let i = 0; i < 32; i++) {
        const lf = i / 31;
        petals.push({
          ang: i * GOLDEN_ANGLE, lf, outerOrder: 1 - lf,
          minTilt: 0.06 + 0.18 * Math.pow(lf, 1.2), maxTilt: 0.18 + 1.02 * Math.pow(lf, 1.05),
          len: 0.56 + 0.68 * Math.pow(lf, 0.8), wid: 0.30 + 0.58 * Math.pow(lf, 0.78),
          baseR: 0.04 + 0.25 * Math.pow(lf, 1.05), baseY: 0.16 * (1 - lf) - 0.10 * Math.pow(lf, 1.15),
          mat: i < 10 ? MAT_PETAL_ALT : MAT_PETAL,
        });
      }
      petalPool = makePetalPool(petals, 22, 15, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.72)), 0), 0.70) * (0.9 + 0.1 * Math.cos(v * 1.57));
        const sinU = Math.sin(u * Math.PI);
        // Deep goblet transverse cup + rolled outer lip for true top-down & side 3D volume
        const cupR = (-0.26 * v * v * sinU * (0.48 + 0.52 * (1 - 0.35 * pf.lf)) + 0.16 * sinU) * (0.5 + 0.5 * bloom);
        const curlT = clamp((u - 0.64) / 0.36, 0, 1);
        const openT = pf.minTilt + (pf.maxTilt - pf.minTilt) * bloom;
        const len = pf.len * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const wid = pf.wid * (0.38 + 0.62 * bloom) * (0.3 + 0.7 * bud);
        const lr = pf.baseR * (0.45 + 0.55 * bloom) * bud + u * len * Math.sin(openT) + cupR * Math.cos(openT) * 0.62 + curlT * curlT * (0.16 + 0.34 * pf.lf) * bloom;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) - cupR * Math.sin(openT) * 0.28 - Math.pow(curlT, 2.2) * (0.07 + 0.24 * pf.lf) * bloom;
        let lw = v * wid * wEnv;
        if (isDrip) { ly -= Math.pow(curlT, 1.8) * (1 - Math.abs(v)) * 0.22 * bloom; lw *= 1 - 0.35 * curlT; }
        const ang = pf.ang + (1 - 0.55 * bloom) * (0.52 * (1 - pf.lf) + 0.20) * v * (0.45 + 0.55 * u);
        out[k] = Math.cos(ang) * lr - Math.sin(ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(ang) * lr + Math.cos(ang) * lw;
      }, 31);
      addStamenArcs(stData, { rng, count: 8, samples: 14, reachMin: 0.14, reachMax: 0.24, archMin: 0.18, archMax: 0.28, droopMin: 0.05, droopMax: 0.10, baseR: 0.02, baseY: 0.18, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "spider_lily") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.052, swell: 0.05, leaves: [[0.14, 0.2, 1.55, 0.14, 0.18, 0.85], [0.18, 3.2, 1.48, 0.14, 0.16, 0.82]] }));
      const petals = Array.from({ length: 6 }, (_, i) => ({ ang: (TAU * i) / 6, lf: 0.85, outerOrder: 0.2 + (i % 2) * 0.15, phase: i * 1.1, rimStartU: 0.65, rimStartV: 0.58, mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT }));
      petalPool = makePetalPool(petals, 28, 11, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.55)), 0), 0.7) * (1 - 0.35 * u);
        const keel = 0.045 * (1 - v * v) * Math.sin(u * Math.PI) * bloom;
        const lr = 0.08 * bud + u * (1.55 * bloom + 0.35 * bud) * Math.cos(u * 0.55 * bloom) - Math.pow(Math.max(0, u - 0.55), 1.8) * 0.85 * bloom;
        const ly = 0.12 * bud - Math.pow(u, 1.55) * 1.18 * bloom + Math.sin(u * Math.PI * 0.9) * 0.42 * (1 - 0.35 * bloom) + Math.sin(u * 14 + pf.phase) * 0.09 * Math.abs(v) * bloom + keel;
        const lw = v * 0.20 * wEnv * (0.4 + 0.6 * bloom);
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 30, samples: 32, reachMin: 1.75, reachMax: 2.55, archMin: 0.68, archMax: 1.18, droopMin: 0.85, droopMax: 1.68, baseR: 0.04, baseY: 0.14, swirlAmp: 0.35, tipPts: 4, tipStep: 0.045 });
      stamenStart = 2.4;
    } else if (flowerId === "royal_iris") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.062, leaves: [[0.14, 0.0, 2.05, 0.24, 1.35, 0.18], [0.22, 2.8, 1.85, 0.22, 1.25, 0.22], [0.35, 4.9, 1.55, 0.20, 0.95, 0.20]] }));
      const petals = [];
      for (let i = 0; i < 3; i++) petals.push({ kind: "std", ang: (TAU * i) / 3, lf: 0.45, outerOrder: 0.65, mat: MAT_PETAL });
      for (let i = 0; i < 3; i++) petals.push({ kind: "fall", ang: (TAU * i) / 3 + Math.PI / 3, lf: 0.95, outerOrder: 0.15, mat: MAT_PETAL_ALT, rimBonus: (u, v) => (Math.abs(v) < 0.24 && u > 0.15 && u < 0.62 ? 0.92 : 0) });
      petalPool = makePetalPool(petals, 24, 15, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.68)), 0), 0.60);
        const ruff = Math.sin(v * 9.0 + pf.ang) * 0.075 * u * bloom;
        const midrib = 0.055 * (1 - v * v) * Math.sin(u * Math.PI);
        let lr, ly, lw;
        if (pf.kind === "std") {
          lr = 0.08 * bud + Math.sin(u * Math.PI * 0.95) * (0.48 + 0.16 * bloom) - 0.12 * v * v * Math.sin(u * Math.PI) * bloom;
          ly = 0.05 + u * (1.28 * (0.55 + 0.45 * bud)) + ruff * 0.35;
          lw = v * 0.44 * wEnv * (0.4 + 0.6 * bloom);
        } else {
          lr = 0.10 * bud + u * (1.42 * (0.4 + 0.6 * bloom)) + midrib * 0.4;
          ly = 0.12 + 0.26 * Math.sin(u * Math.PI * 0.62) - Math.pow(clamp((u - 0.32) / 0.68, 0, 1), 1.55) * 1.15 * bloom + ruff * 0.5 + midrib;
          lw = v * 0.58 * wEnv * (0.4 + 0.6 * bloom);
          if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.6) * 0.20 * bloom;
        }
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 16, reachMin: 0.42, reachMax: 0.58, archMin: 0.32, archMax: 0.42, droopMin: 0.16, droopMax: 0.24, baseR: 0.04, baseY: 0.20, tipPts: 3, tipStep: 0.03 });
    } else if (flowerId === "sakura") {
      const nodes = [
        { ox: -1.18, oy: -0.25, oz: 0.24, nx: -0.35, ny: 0.85, nz: 0.38, sc: 0.82 },
        { ox: -0.42, oy: 0.22, oz: 0.10, nx: -0.10, ny: 0.96, nz: 0.24, sc: 1.02 },
        { ox: 0.42, oy: 0.56, oz: -0.12, nx: 0.22, ny: 0.88, nz: -0.42, sc: 1.00 },
        { ox: 1.08, oy: 0.78, oz: -0.22, nx: 0.48, ny: 0.78, nz: -0.38, sc: 0.82 },
        { ox: 0.14, oy: -0.22, oz: 0.44, nx: 0.08, ny: 0.72, nz: 0.68, sc: 0.80 },
      ];
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.066, swell: 0.02, curveX: isSingle ? 0.38 : isBouquet ? 0.0 : 0.04, curveZ: isSingle ? -0.10 : isBouquet ? 0.0 : 0.02, tipY: isBox ? 0.12 : 0.34, leaves: null }));
      // Thicker 3D arched cherry branch (36 x 10) scaled compactly inside bouquet/vase/box
      const brScale = isBox ? 0.62 : isSingle ? 1.0 : 0.74;
      for (let i = 0; i < 36; i++) {
        const s = i / 35;
        const bx = stemOx + (-1.55 + s * 3.00) * brScale;
        const by = stemTipY + (-0.42 + Math.sin(s * Math.PI * 0.62) * 1.38 - 0.14 * s) * brScale;
        const bz = stemOz + (0.30 - s * 0.56) * brScale;
        const rad = (0.068 * (1 - 0.55 * s)) * brScale;
        for (let j = 0; j < 10; j++) {
          const th = (TAU * j) / 10;
          col.push(bx, by + Math.cos(th) * rad, bz + Math.sin(th) * rad, 0, Math.cos(th), Math.sin(th), MAT_STEM, 0.18, 0.9, s, bx, by, bz, 0.9 + s * 1.6, 1.3 + s * 1.6);
        }
      }
      const petals = [];
      nodes.forEach((nd, bi) => {
        const [nnx, nny, nnz] = norm3(nd.nx, nd.ny, nd.nz);
        const fr = tangentFrame(nnx, nny, nnz);
        const ox = nd.ox * brScale, oy = (nd.oy - 0.25) * brScale, oz = nd.oz * brScale;
        for (let k = 0; k < 5; k++) {
          petals.push({
            ang: (TAU * k) / 5 + bi * 0.45, lf: 0.5 + (bi % 3) * 0.18, outerOrder: bi * 0.14 + k * 0.02,
            ox, oy, oz, fr, scaleB: nd.sc * brScale, tiltB: 0.46 + (bi % 2) * 0.22,
            mat: bi % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT,
          });
        }
        addStamenArcs(stData, { rng, count: 6, samples: 10, reachMin: 0.15 * nd.sc * brScale, reachMax: 0.26 * nd.sc * brScale, archMin: 0.15 * nd.sc * brScale, archMax: 0.24 * nd.sc * brScale, droopMin: 0.03, droopMax: 0.07, baseR: 0.02, baseY: 0.03, ox, oy, oz, tipPts: 2, tipStep: 0.025 });
      });
      petalPool = makePetalPool(petals, 18, 13, (pf, u, v, bloom, bud, out, k) => {
        const notch = 1.0 - Math.max(0, 1 - Math.abs(v) * 4.5) * Math.pow(clamp((u - 0.78) / 0.22, 0, 1), 1.3) * 0.24;
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.60)), 0), 0.55) * notch;
        const len = 0.78 * pf.scaleB * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud), wid = 0.35 * pf.scaleB * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.32 + pf.tiltB * bloom + 0.52 * bloom;
        const lr = 0.05 * pf.scaleB + u * len * Math.sin(openT);
        const up = u * len * Math.cos(openT) - 0.11 * v * v * Math.sin(u * Math.PI) * bloom;
        const lw = v * wid * wEnv;
        const lt1 = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        const lt2 = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
        const { t1, t2, n } = pf.fr;
        out[k] = pf.ox + t1[0] * lt1 + t2[0] * lt2 + n[0] * up;
        out[k + 1] = pf.oy + t1[1] * lt1 + t2[1] * lt2 + n[1] * up;
        out[k + 2] = pf.oz + t1[2] * lt1 + t2[2] * lt2 + n[2] * up;
      }, 24);
    } else if (flowerId === "sacred_lotus") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.068, swell: 0.06, tipY: isBox ? 0.06 : 0.28, leaves: null }));
      if (isSingle) {
        for (let ri = 0; ri < 11; ri++) {
          const rn = (ri + 0.5) / 11, cnt = Math.round(14 + 38 * rn);
          for (let j = 0; j < cnt; j++) {
            const a = (TAU * j) / cnt;
            if (a > 0.22 && a < 0.68) continue;
            col.push(Math.cos(a) * rn * 1.54 + 0.25, POOL_Y + 0.14 + Math.sin(rn * 5) * 0.03, Math.sin(a) * rn * 1.54, 0, 1, 0, MAT_LEAF, rn > 0.88 ? 0.85 : 0.25, 0.72, 0.15, 0.25, POOL_Y + 0.14, 0, 1.2, 2.5);
          }
        }
      }
      for (let ri = 0; ri < 6; ri++) {
        const rn = (ri + 0.5) / 6, cnt = Math.round(6 + 18 * rn);
        for (let j = 0; j < cnt; j++) {
          const a = (TAU * j) / cnt, rx = Math.cos(a) * rn * 0.34 * bloomScale, rz = Math.sin(a) * rn * 0.34 * bloomScale;
          col.push(stemTip[0] + rx, stemTip[1] + (0.50 - rn * rn * 0.08) * bloomScale, stemTip[2] + rz, rx * 0.4, 0.92, rz * 0.4, MAT_GOLD, 0.85, 1.0, 1.0, stemTip[0], stemTip[1] + 0.44, stemTip[2], 2.2, 3.2);
        }
      }
      const petals = [];
      [[6, 0.38, 0.88, 0.36], [8, 0.68, 1.12, 0.44], [9, 0.96, 1.34, 0.48], [9, 1.22, 1.50, 0.50]].forEach(([cnt, tilt, plen, pwid], li) => {
        for (let k = 0; k < cnt; k++) petals.push({ ang: (TAU * k) / cnt + li * 0.38, lf: li / 3, outerOrder: 1 - li / 3, tilt, len: plen, wid: pwid, mat: li === 0 ? MAT_PETAL_ALT : MAT_PETAL });
      });
      petalPool = makePetalPool(petals, 20, 13, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.56)), 0), 0.72) * (1 - 0.15 * u * u);
        const len = pf.len * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud), wid = pf.wid * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud), openT = 0.12 + pf.tilt * bloom;
        const cupR = -0.18 * v * v * Math.sin(u * Math.PI) * bloom;
        const lr = 0.16 * (0.4 + 0.6 * pf.lf) * bud + u * len * Math.sin(openT) + cupR * 0.45;
        let ly = -0.16 + u * len * Math.cos(openT) + Math.pow(u, 2.0) * 0.18 * bloom - cupR * 0.25;
        if (isDrip) ly -= Math.pow(clamp((u - 0.75) / 0.25, 0, 1), 1.6) * 0.18 * bloom;
        const lw = v * wid * wEnv;
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 31);
      addStamenArcs(stData, { rng, count: 16, samples: 12, reachMin: 0.22, reachMax: 0.34, archMin: 0.22, archMax: 0.34, droopMin: 0.04, droopMax: 0.08, baseR: 0.24, baseY: 0.0, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "stargazer_lily") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.062, leaves: [[0.24, 0.2, 1.55, 0.26, 0.32, 0.55], [0.46, 2.3, 1.48, 0.24, 0.28, 0.52], [0.68, 4.4, 1.32, 0.22, 0.24, 0.45]] }));
      const petals = Array.from({ length: 6 }, (_, i) => ({ ang: (TAU * i) / 6, lf: i % 2 === 0 ? 0.55 : 0.90, outerOrder: (i % 2) * 0.25, mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT, rimStartU: 0.70, rimStartV: 0.70, rimBonus: (u, v) => (u < 0.62 && Math.abs(v) < 0.62 && Math.sin(u * 28 + v * 17) > 0.72 ? 0.58 : 0) }));
      petalPool = makePetalPool(petals, 24, 15, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.62);
        const len = 1.62 * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud), wid = 0.54 * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.22 + (0.98 + (pf.lf > 0.7 ? 0.20 : 0.0)) * bloom;
        const rib = 0.06 * (1 - v * v) * Math.sin(u * Math.PI) * bloom;
        const lr = 0.06 * bud + u * len * Math.sin(openT);
        let ly = -0.10 + u * len * Math.cos(openT) - Math.pow(clamp((u - 0.52) / 0.48, 0, 1), 1.8) * 0.70 * bloom + Math.sin(v * Math.PI) * 0.09 * u * bloom + rib;
        if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.5) * 0.22 * bloom;
        const lw = v * wid * wEnv;
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 24, reachMin: 0.92, reachMax: 1.08, archMin: 0.68, archMax: 0.84, droopMin: 0.14, droopMax: 0.22, baseR: 0.04, baseY: 0.06, swirlAmp: 0.06, tipPts: 4, tipStep: 0.04 });
    } else if (flowerId === "moonlight_orchid") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.056, curveX: isSingle ? 0.28 : isBouquet ? 0.0 : 0.04, curveZ: isSingle ? -0.06 : isBouquet ? 0.0 : 0.02, leaves: [[0.14, 0.35, 1.38, 0.42, 0.16, 0.58], [0.16, 3.25, 1.32, 0.40, 0.14, 0.54]] }));
      const petals = [];
      // Spaced around 360° so side, front, back, and top-down views all show sculptural orchids
      const heads = [
        { ox: -0.22, oy: 0.24, oz: 0.24, sc: 1.0, yaw: 0.15 },
        { ox: 0.58, oy: -0.18, oz: -0.24, sc: 0.86, yaw: -1.05 },
        { ox: -0.68, oy: -0.44, oz: 0.32, sc: 0.78, yaw: 1.25 },
      ];
      heads.forEach((hd, hi) => {
        [{ role: "wing", a: Math.PI / 2, w: 0.56, l: 0.80, m: MAT_PETAL }, { role: "wing", a: -Math.PI / 2, w: 0.56, l: 0.80, m: MAT_PETAL },
         { role: "sep", a: 0, w: 0.30, l: 0.90, m: MAT_PETAL }, { role: "sep", a: 2.35, w: 0.28, l: 0.84, m: MAT_PETAL },
         { role: "sep", a: -2.35, w: 0.28, l: 0.84, m: MAT_PETAL }, { role: "lip", a: Math.PI, w: 0.36, l: 0.56, m: MAT_PETAL_ALT }].forEach((sp, si) => {
          petals.push({ ...sp, ox: hd.ox, oy: hd.oy, oz: hd.oz, sc: hd.sc, hyaw: hd.yaw, lf: sp.role === "lip" ? 0.95 : 0.65, outerOrder: hi * 0.2 + si * 0.03, mat: sp.m, aoBase: sp.role === "lip" ? 0.32 : 0.48 });
        });
      });
      petalPool = makePetalPool(petals, 18, 13, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = pf.role === "wing" ? Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.54)), 0), 0.52) : Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.68)), 0), 0.65);
        const len = pf.l * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud), wid = pf.w * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        // Sculptural 3D petal cupping: wings arch slightly back at tips while labellum throat projects +0.34 forward
        const fwd = pf.role === "lip"
          ? (0.34 * Math.sin(u * Math.PI * 0.8) - 0.16 * v * v * u) * bloom
          : (0.14 * Math.sin(u * Math.PI) - 0.14 * Math.pow(u, 2.0) - 0.09 * v * v * u) * bloom;
        const lx = Math.sin(pf.a) * u * len + Math.cos(pf.a) * v * wid * wEnv, ly = Math.cos(pf.a) * u * len - Math.sin(pf.a) * v * wid * wEnv;
        out[k] = pf.ox + Math.cos(pf.hyaw) * lx + Math.sin(pf.hyaw) * fwd; out[k + 1] = pf.oy + ly; out[k + 2] = pf.oz - Math.sin(pf.hyaw) * lx + Math.cos(pf.hyaw) * fwd;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 12, reachMin: 0.14, reachMax: 0.22, archMin: 0.12, archMax: 0.18, droopMin: 0.04, droopMax: 0.08, ox: -0.22, oy: 0.20, oz: 0.30, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "blue_dandelion") {
      // HD Wish Puff: 160 Fibonacci radiating stalks x 11 samples + 6-point pappus umbrella
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.048, swell: 0.04, tipY: isBox ? 0.10 : 0.42, leaves: [[0.18, 0.4, 1.42, 0.22, 0.18, 0.72], [0.22, 3.6, 1.38, 0.22, 0.16, 0.68]] }));
      const N = 160, rad = 1.24, samp = 11;
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const rr = Math.sqrt(Math.max(0, 1 - y * y));
        const th = GOLDEN_ANGLE * i;
        const dx = Math.cos(th) * rr, dy = y, dz = Math.sin(th) * rr;
        const curR = rad * (0.90 + 0.18 * rng());
        for (let j = 0; j < samp; j++) {
          const s = j / (samp - 1);
          stData.filPts.push(dx * (0.14 + s * curR), 0.12 + dy * (0.14 + s * curR), dz * (0.14 + s * curR));
          stData.filNrm.push(dx, dy, dz);
          stData.filRim.push(0.25 + 0.75 * s);
          stData.filS.push(s);
        }
        if (Array.isArray(stData.filLens)) stData.filLens.push(samp);
        // 6-point starry luminous pappus umbrella
        for (let k = 0; k < 6; k++) {
          const pa = (TAU * k) / 6;
          stData.tipPts.push(dx * (curR + 0.16) + Math.cos(pa) * 0.068, 0.12 + dy * (curR + 0.16) + Math.sin(pa) * 0.042, dz * (curR + 0.16) + Math.sin(pa) * 0.068);
          stData.tipNrm.push(dx, dy, dz);
        }
      }
      const corePetals = Array.from({ length: 14 }, (_, i) => ({ ang: GOLDEN_ANGLE * i, lf: 0.5, outerOrder: 0.1, mat: MAT_PETAL_ALT }));
      petalPool = makePetalPool(corePetals, 10, 8, (pf, u, v, bloom, bud, out, k) => {
        const r = 0.06 + u * 0.26 * bloom;
        out[k] = Math.cos(pf.ang) * r - Math.sin(pf.ang) * v * 0.06;
        out[k + 1] = 0.08 + u * 0.19 * (1 - 0.5 * u);
        out[k + 2] = Math.sin(pf.ang) * r + Math.cos(pf.ang) * v * 0.06;
      }, 0);
      stamenStart = 2.05;
    } else if (flowerId === "hydrangea") {
      // True 3D spherical dome of 22 florets — each oriented along its outward hemisphere normal!
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.064, leaves: [[0.24, -0.2, 1.48, 0.42, 0.24, 0.52], [0.46, 2.1, 1.42, 0.40, 0.22, 0.50], [0.68, 4.2, 1.28, 0.36, 0.20, 0.46]] }));
      const petals = [];
      const count = 22, domeR = 0.96;
      for (let i = 0; i < count; i++) {
        // Golden spiral across upper dome (y in [-0.25, 0.96]) for balanced side, top, and bottom volume
        const ny = -0.22 + (i / (count - 1)) * 1.18;
        const rr = Math.sqrt(Math.max(0.02, 1 - ny * ny));
        const th = GOLDEN_ANGLE * i * 1.04;
        const nx = Math.cos(th) * rr, nz = Math.sin(th) * rr;
        const fr = tangentFrame(nx, ny, nz);
        const ox = nx * domeR, oy = ny * domeR + 0.24, oz = nz * domeR;
        for (let k = 0; k < 4; k++) {
          petals.push({
            ang: (TAU * k) / 4 + th * 0.45, lf: clamp((ny + 0.3) / 1.3, 0.2, 1), outerOrder: (1 - i / (count - 1)) * 0.45,
            ox, oy, oz, fr, mat: (i + k) % 3 === 0 ? MAT_PETAL_ALT : MAT_PETAL,
            rimStartU: 0.72, rimStartV: 0.72,
          });
        }
      }
      petalPool = makePetalPool(petals, 10, 9, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.55);
        const len = 0.42 * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.23 * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const lr = 0.03 + u * len * 0.94;
        const up = u * len * 0.30 - 0.08 * v * v * u + Math.sin(v * 6) * 0.025 * u;
        const lw = v * wid * wEnv;
        const lt1 = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        const lt2 = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
        const { t1, t2, n } = pf.fr;
        out[k] = pf.ox + t1[0] * lt1 + t2[0] * lt2 + n[0] * up;
        out[k + 1] = pf.oy + t1[1] * lt1 + t2[1] * lt2 + n[1] * up;
        out[k + 2] = pf.oz + t1[2] * lt1 + t2[2] * lt2 + n[2] * up;
      }, 87);
    } else if (flowerId === "calla_lily") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.062, swell: 0.04, tipY: isBox ? -0.10 : 0.12, leaves: [[0.18, 0.3, 1.85, 0.34, 0.85, 0.32], [0.24, 3.3, 1.65, 0.30, 0.78, 0.34]] }));
      // Denser 30x10 central golden spadix spike
      for (let i = 0; i < 30; i++) {
        const s = i / 29, r = 0.068 * (1 - 0.35 * s) * bloomScale;
        for (let j = 0; j < 10; j++) {
          const a = (TAU * j) / 10;
          col.push(stemTip[0] + Math.cos(a) * r, stemTip[1] + (0.16 + s * 1.20) * bloomScale, stemTip[2] + Math.sin(a) * r, Math.cos(a), 0.3, Math.sin(a), MAT_GOLD, 0.82 + 0.18 * s, 1.0, 0.95, stemTip[0], stemTip[1] + 0.18, stemTip[2], 1.8, 3.0, ":");
        }
      }
      const spathe = [{ ang: 0, lf: 0.9, outerOrder: 0.1, rimStartU: 0.78, rimStartV: 0.82, aoBase: 0.18, mat: MAT_PETAL }];
      petalPool = makePetalPool(spathe, 34, 38, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const theta = v * Math.PI * (0.98 - 0.22 * u * bloom);
        const flare = Math.pow(u, 1.45) * (0.50 + 0.56 * bloom);
        const rimRoll = Math.pow(clamp((u - 0.82) / 0.18, 0, 1), 2.0) * 0.18 * bloom;
        const rad = 0.08 + u * 0.22 + flare * (0.58 + 0.42 * Math.cos(theta * 0.5)) + rimRoll;
        const tipPoint = Math.pow(Math.max(0, Math.cos(theta)), 2.2) * Math.pow(u, 1.8) * 0.74 * bloom;
        const lrX = Math.sin(theta) * rad;
        let ly = -0.10 + u * (1.40 * (0.45 + 0.55 * bud)) + tipPoint * 0.45 - Math.pow(Math.max(0, u - 0.65), 1.6) * 0.54 * bloom - rimRoll * 0.5;
        const lrZ = -Math.cos(theta) * rad + tipPoint * 0.66;
        if (isDrip) ly -= Math.pow(clamp((u - 0.78) / 0.22, 0, 1), 1.6) * 0.18 * bloom;
        out[k] = lrX; out[k + 1] = ly; out[k + 2] = lrZ;
      }, 0);
    } else if (flowerId === "camellia") {
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.062, leaves: [[0.26, -0.3, 1.42, 0.36, 0.28, 0.46], [0.50, 2.2, 1.36, 0.34, 0.25, 0.44], [0.72, 4.3, 1.24, 0.32, 0.22, 0.40]] }));
      const petals = [];
      const tiers = [4, 5, 5, 6, 7, 7, 8];
      tiers.forEach((cnt, li) => {
        const lf = li / (tiers.length - 1);
        for (let k = 0; k < cnt; k++) {
          petals.push({
            ang: (TAU * k) / cnt + li * (Math.PI / cnt), lf, outerOrder: 1 - lf,
            tilt: 0.18 + lf * 1.12, len: 0.48 + lf * 0.88, wid: 0.30 + lf * 0.50,
            baseR: 0.04 + lf * 0.30, baseY: 0.22 * (1 - lf) - 0.08 * lf,
            mat: li < 2 ? MAT_PETAL_ALT : MAT_PETAL, rimStartU: 0.76, rimStartV: 0.78,
          });
        }
      });
      petalPool = makePetalPool(petals, 16, 12, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.56)), 0), 0.50);
        const len = pf.len * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud), wid = pf.wid * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.08 + pf.tilt * bloom;
        const cup = -0.20 * v * v * Math.sin(u * Math.PI) * bloom;
        const lr = pf.baseR * bud + u * len * Math.sin(openT) + cup * 0.42;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) + 0.09 * Math.sin(u * Math.PI);
        if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.6) * 0.18 * bloom;
        const lw = v * wid * wEnv;
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 41);
      addStamenArcs(stData, { rng, count: 14, samples: 12, reachMin: 0.14, reachMax: 0.24, archMin: 0.22, archMax: 0.32, droopMin: 0.02, droopMax: 0.06, baseR: 0.03, baseY: 0.20, tipPts: 2, tipStep: 0.03 });
    } else if (flowerId === "midnight_tulip") {
      // 6 cupped goblet petals in 2 alternating 3-petal whorls + tall sleek sword leaves
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.056, swell: 0.05, leaves: [[0.18, 0.25, 1.75, 0.34, 1.25, 0.12], [0.24, 3.35, 1.65, 0.32, 1.18, 0.14]] }));
      const petals = [];
      for (let i = 0; i < 6; i++) {
        const inner = i % 2 === 0;
        petals.push({
          ang: (TAU * i) / 6, lf: inner ? 0.38 : 0.86, outerOrder: inner ? 0.45 : 0.1,
          inner, mat: inner ? MAT_PETAL_ALT : MAT_PETAL, rimStartU: 0.76, rimStartV: 0.78, aoBase: 0.22,
        });
      }
      petalPool = makePetalPool(petals, 24, 16, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.56)), 0), 0.56) * (1 - 0.10 * u * u);
        const belly = Math.sin(u * Math.PI * 0.88) * (pf.inner ? 0.42 : 0.52);
        const flare = Math.pow(u, 1.9) * (pf.inner ? 0.12 : 0.30) * bloom;
        const cup = -0.18 * v * v * Math.sin(u * Math.PI);
        const lr = (0.08 + belly * (0.48 + 0.52 * bloom) + flare + cup * 0.45) * (0.45 + 0.55 * bud);
        let ly = -0.06 + u * (pf.inner ? 1.46 : 1.38) * (0.42 + 0.58 * bud);
        if (isDrip) ly -= Math.pow(clamp((u - 0.76) / 0.24, 0, 1), 1.6) * 0.14 * bloom;
        const lw = v * (pf.inner ? 0.44 : 0.48) * wEnv * (0.45 + 0.55 * bloom);
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 5);
      addStamenArcs(stData, { rng, count: 6, samples: 12, reachMin: 0.10, reachMax: 0.16, archMin: 0.38, archMax: 0.50, droopMin: 0.02, droopMax: 0.05, baseR: 0.02, baseY: 0.10, tipPts: 3, tipStep: 0.03 });
    } else if (flowerId === "golden_sunflower") {
      // Iconic Golden Sunflower tilted slightly forward with dense Fibonacci seed disc + 28 golden ray petals
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.072, swell: 0.08, tipY: isBox ? 0.12 : 0.42, leaves: [[0.28, -0.4, 1.55, 0.52, 0.28, 0.52], [0.54, 2.2, 1.48, 0.50, 0.24, 0.48]] }));
      const [fnx, fny, fnz] = norm3(0, 0.52, 0.85);
      const fr = tangentFrame(fnx, fny, fnz);
      const discR = 0.58 * bloomScale;
      // 220 Fibonacci golden-angle seed florets forming domed sunflower center
      for (let i = 0; i < 220; i++) {
        const rn = Math.sqrt(i / 219);
        const th = i * GOLDEN_ANGLE;
        const lt1 = Math.cos(th) * rn * discR;
        const lt2 = Math.sin(th) * rn * discR;
        const up = Math.cos(rn * Math.PI * 0.5) * 0.14 * bloomScale;
        const isEdge = rn > 0.84;
        col.push(
          stemTip[0] + fr.t1[0] * lt1 + fr.t2[0] * lt2 + fr.n[0] * up,
          stemTip[1] + fr.t1[1] * lt1 + fr.t2[1] * lt2 + fr.n[1] * up,
          stemTip[2] + fr.t1[2] * lt1 + fr.t2[2] * lt2 + fr.n[2] * up,
          fr.n[0] * 0.9 + fr.t1[0] * (lt1 * 0.3), fr.n[1] * 0.9 + fr.t1[1] * (lt1 * 0.3), fr.n[2] * 0.9 + fr.t2[2] * (lt2 * 0.3),
          isEdge ? MAT_GOLD : MAT_ADDON, isEdge ? 0.92 : 0.42 + rn * 0.3, 0.95, 0.96, stemTip[0], stemTip[1], stemTip[2], 2.0, 3.0, isEdge ? "*" : "o"
        );
      }
      const petals = [];
      for (let ring = 0; ring < 2; ring++) {
        const cnt = 14;
        for (let k = 0; k < cnt; k++) {
          petals.push({
            ang: (TAU * k) / cnt + ring * (Math.PI / cnt), lf: ring === 0 ? 0.6 : 0.95,
            outerOrder: ring * 0.25, ring, fr, mat: ring === 0 ? MAT_PETAL : MAT_PETAL_ALT, rimStartU: 0.72, rimStartV: 0.72,
          });
        }
      }
      petalPool = makePetalPool(petals, 16, 9, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.52)), 0), 0.68) * (1 - 0.18 * u * u);
        const len = (pf.ring === 0 ? 0.88 : 0.96) * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.21 * (0.38 + 0.62 * bloom) * (0.3 + 0.7 * bud);
        const lr = 0.54 + u * len;
        const up = (pf.ring === 0 ? 0.08 : -0.04) + Math.sin(u * Math.PI) * 0.08 * bloom - Math.pow(u, 2.0) * 0.14 * bloom;
        const lw = v * wid * wEnv;
        const lt1 = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        const lt2 = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
        out[k] = pf.fr.t1[0] * lt1 + pf.fr.t2[0] * lt2 + pf.fr.n[0] * up;
        out[k + 1] = pf.fr.t1[1] * lt1 + pf.fr.t2[1] * lt2 + pf.fr.n[1] * up;
        out[k + 2] = pf.fr.t1[2] * lt1 + pf.fr.t2[2] * lt2 + pf.fr.n[2] * up;
      }, 27);
    } else if (flowerId === "babys_breath") {
      // Airy forked twigs crowned with 36 miniature 5-petal cloud florets + luminous misty buds
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.044, swell: 0.03, tipY: isBox ? 0.06 : 0.28, leaves: [[0.24, 0.4, 0.95, 0.10, 0.24, 0.45], [0.42, 3.5, 0.90, 0.10, 0.22, 0.42]] }));
      const florets = [];
      const cloudR = isBox ? 0.85 : 1.05;
      for (let i = 0; i < 36; i++) {
        const y = -0.35 + (i / 35) * 1.25;
        const rr = Math.sqrt(Math.max(0.08, 1 - Math.pow(y * 0.72, 2))) * (0.48 + 0.56 * rng());
        const th = GOLDEN_ANGLE * i * 1.1;
        const ox = Math.cos(th) * rr * cloudR, oy = y * 0.78 + 0.26, oz = Math.sin(th) * rr * cloudR;
        const [nx, ny, nz] = norm3(ox, oy + 0.15, oz);
        florets.push({ ox, oy, oz, fr: tangentFrame(nx, ny, nz), sc: 0.72 + 0.42 * rng(), order: (i % 6) * 0.1 });
        // Delicate forked stem filament reaching from stemTip to each cloud floret
        for (let j = 0; j < 7; j++) {
          const s = j / 6;
          stData.filPts.push(ox * s, oy * s, oz * s);
          stData.filNrm.push(nx, ny, nz);
          stData.filRim.push(0.28 + 0.52 * s);
          stData.filS.push(s);
        }
        if (Array.isArray(stData.filLens)) stData.filLens.push(7);
        stData.tipPts.push(ox, oy, oz);
        stData.tipNrm.push(nx, ny, nz);
      }
      const petals = [];
      florets.forEach((fl, fi) => {
        for (let k = 0; k < 5; k++) {
          petals.push({
            ang: (TAU * k) / 5 + fi * 0.3, lf: 0.65 + (fi % 3) * 0.12, outerOrder: fl.order,
            ox: fl.ox, oy: fl.oy, oz: fl.oz, fr: fl.fr, sc: fl.sc,
            mat: fi % 3 === 0 ? MAT_PETAL_ALT : MAT_PETAL, rimStartU: 0.62, rimStartV: 0.62,
          });
        }
      });
      petalPool = makePetalPool(petals, 7, 6, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.58);
        const len = 0.22 * pf.sc * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.11 * pf.sc * (0.35 + 0.65 * bloom) * (0.3 + 0.7 * bud);
        const lr = 0.02 + u * len;
        const up = u * len * 0.26 - 0.04 * v * v * u;
        const lw = v * wid * wEnv;
        const lt1 = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        const lt2 = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
        const { t1, t2, n } = pf.fr;
        out[k] = pf.ox + t1[0] * lt1 + t2[0] * lt2 + n[0] * up;
        out[k + 1] = pf.oy + t1[1] * lt1 + t2[1] * lt2 + n[1] * up;
        out[k + 2] = pf.oz + t1[2] * lt1 + t2[2] * lt2 + n[2] * up;
      }, 0);
      stamenStart = 2.0;
    } else if (flowerId === "lavender_sprigs") {
      // 3 graceful arching lavender stems carrying 7 vertical tiered whorls of 6 violet florets
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.046, swell: 0.02, tipY: isBox ? -0.10 : 0.18, leaves: [[0.14, 0.0, 1.35, 0.12, 0.85, 0.25], [0.16, 2.1, 1.28, 0.12, 0.82, 0.25], [0.18, 4.2, 1.22, 0.11, 0.78, 0.24]] }));
      const sprigs = [
        { tx: 0.0, tz: 0.0, h: 1.52, sc: 1.0 },
        { tx: -0.52, tz: 0.24, h: 1.28, sc: 0.90 },
        { tx: 0.48, tz: -0.22, h: 1.36, sc: 0.92 },
      ];
      const petals = [];
      sprigs.forEach((sp, si) => {
        for (let j = 0; j < 18; j++) {
          const s = j / 17;
          const px = sp.tx * Math.pow(s, 0.82), py = -0.35 + s * sp.h, pz = sp.tz * Math.pow(s, 0.82);
          stData.filPts.push(px, py, pz);
          stData.filNrm.push(0, 1, 0);
          stData.filRim.push(0.26 + 0.50 * s);
          stData.filS.push(s);
        }
        if (Array.isArray(stData.filLens)) stData.filLens.push(18);
        for (let w = 0; w < 7; w++) {
          const wf = w / 6;
          const ox = sp.tx * (0.48 + 0.52 * wf);
          const oy = -0.10 + wf * sp.h * 0.86;
          const oz = sp.tz * (0.48 + 0.52 * wf);
          const ringR = (0.14 - wf * 0.05) * sp.sc;
          for (let k = 0; k < 6; k++) {
            const ang = (TAU * k) / 6 + w * 0.52 + si * 0.8;
            petals.push({
              ang, lf: 0.45 + wf * 0.5, outerOrder: si * 0.12 + (1 - wf) * 0.35,
              ox: ox + Math.cos(ang) * ringR * 0.5, oy, oz: oz + Math.sin(ang) * ringR * 0.5,
              sc: (0.96 - wf * 0.30) * sp.sc, mat: (w + k) % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT,
              rimStartU: 0.65, rimStartV: 0.65,
            });
          }
        }
      });
      petalPool = makePetalPool(petals, 7, 5, (pf, u, v, bloom, bud, out, k) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.55)), 0), 0.65);
        const len = 0.28 * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.10 * pf.sc * (0.4 + 0.6 * bloom) * (0.3 + 0.7 * bud);
        const lr = 0.02 + u * len * 0.72;
        const ly = pf.oy + u * len * 0.66 - 0.05 * u * u * bloom;
        const lw = v * wid * wEnv;
        out[k] = pf.ox + Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = pf.oz + Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 0);
      stamenStart = 1.9;
    } else if (flowerId === "hibiscus_crimson") {
      // 5 wide velvety ruffled trumpet petals + iconic long protruding central staminal column
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.058, swell: 0.06, leaves: [[0.28, -0.4, 1.48, 0.44, 0.26, 0.46], [0.56, 2.5, 1.40, 0.42, 0.24, 0.44]] }));
      const petals = Array.from({ length: 5 }, (_, i) => ({
        ang: (TAU * i) / 5, lf: 0.78 + (i % 2) * 0.16, outerOrder: i * 0.08,
        phase: i * 1.3, mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT, rimStartU: 0.70, rimStartV: 0.72, aoBase: 0.16,
      }));
      petalPool = makePetalPool(petals, 24, 18, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.50)), 0), 0.50) * (1 + 0.08 * Math.sin(v * 8 + pf.phase) * u * bloom);
        const len = 1.46 * (0.42 + 0.58 * bloom) * (0.3 + 0.7 * bud);
        const wid = 0.78 * (0.40 + 0.60 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.25 + 1.02 * bloom;
        const ruff = Math.sin(v * 10 + pf.phase) * 0.095 * Math.pow(u, 1.45) * bloom;
        const cup = -0.14 * v * v * Math.sin(u * Math.PI) * bloom;
        const lr = 0.06 * bud + u * len * Math.sin(openT) + cup * 0.35;
        let ly = -0.06 + u * len * Math.cos(openT) - Math.pow(clamp((u - 0.58) / 0.42, 0, 1), 1.8) * 0.36 * bloom + ruff;
        if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.6) * 0.18 * bloom;
        const lw = v * wid * wEnv;
        const swirl = pf.ang + 0.18 * u;
        out[k] = Math.cos(swirl) * lr - Math.sin(swirl) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(swirl) * lr + Math.cos(swirl) * lw;
      }, 4);
      // Long protruding hibiscus staminal column with golden pollen clusters on upper third
      for (let j = 0; j < 28; j++) {
        const s = j / 27;
        const px = Math.sin(s * 1.4) * 0.12 * s;
        const py = 0.08 + s * 1.48;
        const pz = Math.cos(s * 0.8) * 0.06 * s;
        stData.filPts.push(px, py, pz);
        stData.filNrm.push(0.15, 0.98, 0.10);
        stData.filRim.push(0.32 + 0.68 * s);
        stData.filS.push(s);
        if (s > 0.56) {
          const cnt = s > 0.92 ? 5 : 3;
          for (let k = 0; k < cnt; k++) {
            const pa = (TAU * k) / cnt + j * 1.1;
            const pr = s > 0.92 ? 0.12 : 0.15 * (1 - 0.2 * (s - 0.56));
            stData.tipPts.push(px + Math.cos(pa) * pr, py + (s > 0.92 ? 0.06 : 0), pz + Math.sin(pa) * pr);
            stData.tipNrm.push(Math.cos(pa), 0.35, Math.sin(pa));
          }
        }
      }
      stamenStart = 2.35;
    } else if (flowerId === "black_dahlia") {
      // 56 geometric quilled pointed petals in 6 tight Fibonacci spiral layers
      stemTip = addCurvedStem(col, stemBase({ baseRad: 0.064, leaves: [[0.24, -0.3, 1.44, 0.34, 0.26, 0.46], [0.48, 2.2, 1.38, 0.32, 0.24, 0.44], [0.70, 4.3, 1.24, 0.28, 0.22, 0.40]] }));
      const petals = [];
      for (let i = 0; i < 56; i++) {
        const lf = i / 55;
        petals.push({
          ang: i * GOLDEN_ANGLE, lf, outerOrder: 1 - lf,
          tilt: 0.14 + Math.pow(lf, 0.96) * 1.34,
          len: 0.44 + Math.pow(lf, 0.85) * 0.96,
          wid: 0.16 + Math.pow(lf, 0.78) * 0.18,
          baseR: 0.04 + lf * 0.26,
          baseY: 0.28 * (1 - lf) - 0.14 * lf,
          mat: i < 16 ? MAT_PETAL_ALT : MAT_PETAL, rimStartU: 0.68, rimStartV: 0.62, aoBase: 0.12,
        });
      }
      petalPool = makePetalPool(petals, 14, 9, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.48)), 0), 0.72) * (1 - 0.25 * Math.pow(u, 2.2));
        const len = pf.len * (0.38 + 0.62 * bloom) * (0.3 + 0.7 * bud);
        const wid = pf.wid * (0.40 + 0.60 * bloom) * (0.3 + 0.7 * bud);
        const openT = 0.10 + pf.tilt * bloom;
        // Geometric quilled V-fold trough for crisp dahlia highlights
        const quill = Math.abs(v) * 0.11 * Math.sin(u * Math.PI) * (0.55 + 0.45 * bloom);
        const lr = pf.baseR * bud + u * len * Math.sin(openT) + quill * 0.35;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) - Math.pow(u, 2.0) * 0.18 * pf.lf * bloom + quill;
        if (isDrip) ly -= Math.pow(clamp((u - 0.72) / 0.28, 0, 1), 1.6) * 0.16 * bloom;
        const lw = v * wid * wEnv;
        out[k] = Math.cos(pf.ang) * lr - Math.sin(pf.ang) * lw;
        out[k + 1] = ly;
        out[k + 2] = Math.sin(pf.ang) * lr + Math.cos(pf.ang) * lw;
      }, 55);
      addStamenArcs(stData, { rng, count: 10, samples: 10, reachMin: 0.08, reachMax: 0.14, archMin: 0.18, archMax: 0.26, droopMin: 0.02, droopMax: 0.04, baseR: 0.02, baseY: 0.24, tipPts: 2, tipStep: 0.02 });
    } else if (flowerId === "lily_of_the_valley") {
      // Twin arching slender stalks with broad basal leaves & 14 nodding glowing bell-cup lanterns
      stemTip = addCurvedStem(col, stemBase({
        baseRad: 0.044, swell: 0.02, tipY: isBox ? 0.06 : 0.20,
        leaves: [[0.14, -0.5, 1.95, 0.42, 0.56, 0.24], [0.18, 2.55, 1.88, 0.40, 0.52, 0.26]],
      }));
      const bellSpec = [];
      const stalkConfigs = [
        { ox: -0.14, oz: 0.06, dirX: -1.18, dirZ: 0.34, archH: 1.18, count: 8 },
        { ox: 0.12, oz: -0.05, dirX: 1.08, dirZ: -0.32, archH: 1.02, count: 6 },
      ];
      stalkConfigs.forEach((sc, si) => {
        for (let i = 0; i < 28; i++) {
          const s = i / 27;
          const ax = stemTip[0] + sc.ox + sc.dirX * Math.pow(s, 1.12);
          const ay = stemTip[1] - 0.12 + Math.sin(s * Math.PI * 0.78) * sc.archH - Math.pow(s, 2.3) * 0.42;
          const az = stemTip[2] + sc.oz + sc.dirZ * s;
          const r = 0.032 * (1 - 0.52 * s);
          for (let j = 0; j < 6; j++) {
            const a = (TAU * j) / 6;
            col.push(ax + Math.cos(a) * r, ay, az + Math.sin(a) * r, Math.cos(a), 0.15, Math.sin(a), MAT_STEM, 0.26 + 0.32 * s, 0.92, s, stemTip[0], stemTip[1] - 0.1, stemTip[2], 0.8 + s * 1.4, 1.3 + s * 1.4);
          }
        }
        for (let bi = 0; bi < sc.count; bi++) {
          const s = 0.24 + (bi / Math.max(1, sc.count - 1)) * 0.74;
          const ax = sc.ox + sc.dirX * Math.pow(s, 1.12);
          const ay = -0.12 + Math.sin(s * Math.PI * 0.78) * sc.archH - Math.pow(s, 2.3) * 0.42;
          const az = sc.oz + sc.dirZ * s;
          const size = (0.34 - 0.11 * (bi / sc.count)) * (isBox ? 0.82 : 1.0);
          for (let pi = 0; pi < 5; pi++) {
            const pu = pi / 4;
            col.push(stemTip[0] + ax, stemTip[1] + ay - pu * 0.16, stemTip[2] + az, 0, 0.5, 0.86, MAT_STEM, 0.45, 0.9, 0.7, stemTip[0], stemTip[1], stemTip[2], 1.6, 2.6);
          }
          bellSpec.push({
            ang: si * 0.8 + bi * 0.4, lf: bi / Math.max(1, sc.count - 1), outerOrder: 0.25 + (bi / sc.count) * 0.65,
            ox: ax, oy: ay - 0.14, oz: az, size,
            mat: bi % 3 === 0 ? MAT_PETAL_ALT : MAT_PETAL,
            rimStartU: 0.72, rimStartV: 0.96, aoBase: 0.42,
          });
          stData.tipPts.push(ax, ay - 0.14 - size * 0.62, az);
          stData.tipNrm.push(0, -1, 0);
          stData.filPts.push(ax, ay - 0.14 - size * 0.28, az);
          stData.filNrm.push(0, -1, 0);
          stData.filRim.push(0.95);
          stData.filS.push(s);
        }
      });
      petalPool = makePetalPool(bellSpec, 14, 18, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const theta = (v + 1) * Math.PI;
        const flare = Math.sin(u * Math.PI * 0.62) * 0.76 + Math.pow(u, 2.4) * 0.34 * bloom;
        const scallops = Math.cos(theta * 6.0) * 0.08 * Math.pow(u, 2.0) * bloom;
        const rad = Math.max(0.02, pf.size * (0.14 + flare * (0.42 + 0.58 * bloom)) * (0.35 + 0.65 * bud));
        const lr = Math.cos(theta) * rad;
        let ly = -u * pf.size * 1.15 * (0.55 + 0.45 * bud) + scallops * pf.size;
        const lz = Math.sin(theta) * rad;
        if (isDrip) ly -= Math.pow(u, 2.0) * 0.06 * bloom;
        out[k] = pf.ox + lr;
        out[k + 1] = pf.oy + ly;
        out[k + 2] = pf.oz + lz;
      }, 17);
      stamenStart = 2.55;
    } else if (flowerId === "butterfly_blossoms" || flowerId === "daisy_bouquet" || flowerId === "kokina_bouquet" || flowerId === "ribbon_heart" || flowerId === "silk_peonies") {
      stemTip = addCurvedStem(col, stemBase({
        baseRad: 0.056, swell: 0.05,
        leaves: [[0.30, -0.35, 1.38, 0.24, 0.24, 0.56], [0.55, 2.25, 1.32, 0.22, 0.22, 0.52]],
      }));
      const petals = [];
      if (flowerId === "ribbon_heart") {
        // Parametric glowing 3D heart ribbon contour + 5 nested rose petals
        const count = 24;
        for (let i = 0; i < count; i++) {
          const t = (TAU * i) / count;
          const hx = 0.88 * Math.pow(Math.sin(t), 3);
          const hy = (0.68 * Math.cos(t) - 0.26 * Math.cos(2 * t) - 0.10 * Math.cos(3 * t) - 0.05 * Math.cos(4 * t)) + 0.52;
          petals.push({ ang: t, lf: 0.5 + 0.5 * Math.sin(t), outerOrder: 0.2, ox: hx, oy: hy, oz: Math.sin(t * 2) * 0.16, mat: i % 2 === 0 ? MAT_PETAL : MAT_PETAL_ALT });
        }
        petalPool = makePetalPool(petals, 8, 6, (pf, u, v, bloom, bud, out, k) => {
          const s = (0.35 + 0.65 * bloom) * (0.4 + 0.6 * bud);
          out[k] = pf.ox * s + Math.cos(pf.ang) * (u - 0.5) * 0.24;
          out[k + 1] = pf.oy * s + v * 0.16;
          out[k + 2] = pf.oz * s + Math.sin(pf.ang) * (u - 0.5) * 0.18;
        }, 12);
      } else if (flowerId === "silk_peonies") {
        // Layered silk peonies centered cleanly on bouquet axis
        for (let l = 0; l < 5; l++) {
          const lf = l / 4;
          const cnt = 6 + (l % 2);
          for (let k = 0; k < cnt; k++) {
            petals.push({
              ang: (TAU * k) / cnt + l * GOLDEN_ANGLE * 0.68, lf, outerOrder: 1 - lf,
              mat: l < 2 ? MAT_PETAL_ALT : MAT_PETAL, phase: l * 0.9 + k * 0.7,
            });
          }
        }
        petalPool = makePetalPool(petals, 16, 12, (pf, u, v, bloom, bud, out, k) => {
          const sc = (0.38 + 0.62 * bloom) * (0.35 + 0.65 * bud);
          const tilt = (0.28 + pf.lf * 0.86) * (0.55 + 0.45 * bloom);
          const rad = (0.12 + pf.lf * 0.14 + u * (0.64 + pf.lf * 0.44) * Math.sin(tilt)) * sc;
          const ruffle = Math.sin(v * 9 + pf.phase) * 0.058 * u * u * bloom;
          const wid = Math.sin(Math.PI * Math.pow(u, 0.58)) * (0.34 + pf.lf * 0.14) * sc;
          const ly = (u * (0.68 + 0.18 * (1 - pf.lf)) * Math.cos(tilt) + ruffle * 0.45) * sc;
          out[k] = Math.cos(pf.ang) * rad - Math.sin(pf.ang) * v * wid;
          out[k + 1] = ly;
          out[k + 2] = Math.sin(pf.ang) * rad + Math.cos(pf.ang) * v * wid;
        }, 28);
      } else {
        const cnt = flowerId === "daisy_bouquet" ? 19 : flowerId === "kokina_bouquet" ? 18 : 16;
        for (let i = 0; i < cnt; i++) {
          const a = (TAU * i) / cnt;
          petals.push({ ang: a, lf: i / cnt, outerOrder: 0.15 + (i % 3) * 0.2, mat: i % 3 === 0 ? MAT_PETAL_ALT : MAT_PETAL });
        }
        petalPool = makePetalPool(petals, 14, 10, (pf, u, v, bloom, bud, out, k) => {
          const sc = (0.38 + 0.62 * bloom) * (0.35 + 0.65 * bud);
          const rad = (0.14 + u * (flowerId === "kokina_bouquet" ? 0.62 : 1.18)) * sc;
          const wid = Math.sin(Math.PI * Math.pow(u, 0.66)) * (flowerId === "daisy_bouquet" ? 0.16 : 0.28) * sc;
          const ly = (flowerId === "kokina_bouquet" ? Math.sin(u * Math.PI) * 0.36 + 0.15 : u * 0.52 - 0.28 * u * u) * sc;
          out[k] = Math.cos(pf.ang) * rad - Math.sin(pf.ang) * v * wid;
          out[k + 1] = ly;
          out[k + 2] = Math.sin(pf.ang) * rad + Math.cos(pf.ang) * v * wid;
        }, 21);
      }
      addStamenArcs(stData, { rng, count: 14, samples: 12, reachMin: 0.22, reachMax: 0.38, archMin: 0.24, archMax: 0.36, droopMin: 0.04, droopMax: 0.10, baseR: 0.04, baseY: 0.16, tipPts: 3, tipStep: 0.03 });
    } else {
      // Default: Crimson Peony x Weeping Higanbana (HD 22x15 petals + 32-sample stamens)
      stemTip = addCurvedStem(col, stemBase({
        thorns: [[0.20, 0.25], [0.35, 2.25], [0.50, 4.15], [0.65, 1.15], [0.80, 3.25]],
        leaves: [[0.24, -0.35, 1.50, 0.24, 0.24, 0.72], [0.43, 2.00, 1.44, 0.23, 0.24, 0.72], [0.62, 4.05, 1.30, 0.21, 0.24, 0.72]],
      }));
      const petals = [];
      [[5, 0.38, 0.62, 0.36, 0.08, 0.24, 0.15], [6, 0.60, 0.78, 0.46, 0.14, 0.19, 0.58], [6, 0.80, 0.96, 0.56, 0.20, 0.13, 1.02],
       [6, 0.98, 1.12, 0.66, 0.26, 0.07, 1.48], [6, 1.12, 1.26, 0.74, 0.32, 0.01, 1.94], [7, 1.24, 1.38, 0.82, 0.38, -0.05, 2.40]].forEach(([cnt, tilt, plen, pwid, br, by, ph], l) => {
        const lf = l / 5;
        for (let k = 0; k < cnt; k++) {
          petals.push({
            ang: (TAU * k) / cnt + l * GOLDEN_ANGLE * 0.62, lf, outerOrder: 1 - lf,
            minTilt: 0.10 + 0.20 * Math.pow(lf, 1.15), maxTilt: tilt + 0.04 * Math.sin(k * 2.1 + l),
            len: plen * (0.96 + 0.08 * Math.cos(k * 1.7)), wid: pwid, baseR: br, baseY: by,
            phase: ph + k * 0.85, mat: l < 2 ? MAT_PETAL_ALT : MAT_PETAL,
          });
        }
      });
      petalPool = makePetalPool(petals, 22, 15, (pf, u, v, bloom, bud, out, k, isDrip) => {
        const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.62)), 0), 0.56);
        const wScale = wEnv * (0.90 + 0.10 * Math.cos(v * Math.PI * 0.5)) * (1 + 0.055 * Math.sin(v * 10 + pf.phase) * u * u * bloom);
        const sinU = Math.sin(u * Math.PI);
        const cupR = (-0.21 * v * v * sinU * (0.55 + 0.45 * (1 - 0.35 * pf.lf)) + 0.14 * sinU) * (0.48 + 0.52 * bloom);
        const ruffle = (Math.sin(v * 10 + pf.phase) * 0.085 + Math.sin(v * 17 - pf.phase * 1.3) * 0.032) * Math.pow(u, 1.60) * (0.45 + 0.55 * v * v) * bloom;
        const droopT = clamp((u - 0.45) / 0.55, 0, 1);
        const droopY = -Math.pow(droopT, 1.80) * (0.18 + 0.54 * pf.lf) * bloom;
        const openT = pf.minTilt + (pf.maxTilt - pf.minTilt) * bloom;
        const len = pf.len * (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud), wid = pf.wid * (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud);
        const lr = pf.baseR * (0.45 + 0.55 * bloom) * bud + u * len * Math.sin(openT) + droopT * 0.26 * bloom + (cupR + ruffle) * 0.58;
        let ly = pf.baseY * bud + u * len * Math.cos(openT) + ruffle * 0.48 + droopY, lw = v * wid * wScale;
        if (isDrip) {
          const ptT = clamp((u - 0.60) / 0.40, 0, 1);
          ly -= Math.pow(ptT, 1.7) * (1 - Math.abs(v)) * 0.24 * bloom; lw *= 1 - 0.40 * Math.pow(ptT, 1.6);
        }
        const ang = pf.ang + (1 - 0.50 * bloom) * (0.48 * (1 - pf.lf) + 0.16) * v * (0.45 + 0.55 * u);
        out[k] = Math.cos(ang) * lr - Math.sin(ang) * lw; out[k + 1] = ly; out[k + 2] = Math.sin(ang) * lr + Math.cos(ang) * lw;
      }, 35);
      addStamenArcs(stData, { rng, count: 24, samples: 32, reachMin: 1.65, reachMax: 2.35, archMin: 0.48, archMax: 0.82, droopMin: 0.95, droopMax: 1.55, baseR: 0.08, baseY: 0.24, swirlAmp: 0.24, tipPts: 3, tipStep: 0.045 });
    }

    // Add zero-clipping vessel / bouquet wrap / ribbon + modular multi-flower companion blooms & fillers
    if (seedMound) {
      addSeedSoilMound(col, stemOx, stemStartY, stemOz, stemHeightScale <= 0.35 ? 1.05 : stemHeightScale <= 0.70 ? 0.95 : 0.82);
    }
    let dualAnchors = null;
    addVesselAndAddon(col, lidCol, arrangementId, addonId, stemTip, {
      wrapPaper,
      ribbonStyle,
      stemCount,
      groupCount: groupContributions ? groupContributions.length : 0,
    });
    let groupAnchors = [];
    if (groupContributions || stemCount > 1 || filler !== "none") {
      groupAnchors = addMixBouquetBloomsAndFillers(col, stemCount, secondaryFlower, filler, stemTip, stemStartY, { groupContributions }) || [];
    }

    const foliage = col.finalize(stemTip);
    const lid = lidCol.finalize([0, -1.06, -1.18]);
    const fCount = stData.filRim.length, tCount = stData.tipPts.length / 3;
    const fRestPts = new Float32Array(stData.filPts), fRestNrm = new Float32Array(stData.filNrm), fRim = new Float32Array(stData.filRim), fS = new Float32Array(stData.filS);
    const tRestPts = new Float32Array(stData.tipPts), tRestNrm = new Float32Array(stData.tipNrm);
    const fDynPts = new Float32Array(fRestPts.length), tDynPts = new Float32Array(tRestPts.length);
    const dripWorld = [0, 0, 0], crown = [stemOx, stemStartY, stemOz];
    let cachedFull = false;

    const grpScaleMul = groupContributions
      ? (groupContributions.length >= 14 ? 0.76 : groupContributions.length >= 8 ? 0.82 : groupContributions.length >= 4 ? 0.88 : 0.92)
      : 1.0;
    const camScale = (isBox ? 0.84 : isDome ? 0.84 : isEnvelope ? 0.88 : isBouquet ? 0.90 : isVase ? 0.94 : 1.0) * (stemCount >= 7 ? 0.94 : 1.0) * grpScaleMul;

    return {
      foliage, lid, petalPool, camScale, groupAnchors, dualAnchors,
      fCount, fDynPts, fRestNrm, fRim, fLens: stData.filLens,
      tCount, tDynPts, tRestNrm,
      dripWorld, crown,
      hasLid: lid.count > 0,
      hasGlass: isVase || isDome || (isBouquet && wrapPaper === "frosted"),
      isBoxed: isBox,
      update(t) {
        const stemEase = smoothstep(0.75, 3.05, t);
        const swayX = Math.sin(t * 1.2) * 0.14 * swayMult * stemEase;
        const swayZ = Math.cos(t * 0.85) * 0.09 * swayMult * stemEase;
        if (stemEase > 0.005) {
          crown[0] = stemOx + (foliage.stemRestTip[0] - stemOx) * stemEase + swayX * Math.pow(stemEase, 1.6);
          crown[1] = stemStartY + (foliage.stemRestTip[1] - stemStartY) * stemEase;
          crown[2] = stemOz + (foliage.stemRestTip[2] - stemOz) * stemEase + swayZ * Math.pow(stemEase, 1.6);
        } else {
          crown[0] = stemOx; crown[1] = stemStartY; crown[2] = stemOz;
        }

        // Hinged gift box lid swings smoothly UP & BACK (0 -> -1.85 rad ~106°) between t=1.0..2.8s
        const lidOpenAngle = -smoothstep(1.0, 2.8, t) * 1.85;

        if (t < 1.90) {
          dripWorld[0] = crown[0]; dripWorld[1] = crown[1]; dripWorld[2] = crown[2];
          return { stemEase, swayX, swayZ, lidOpenAngle, hasPetals: false, hasFil: false, hasTip: false };
        }
        const cx = crown[0], cy = crown[1], cz = crown[2];
        if (t >= 5.25) {
          if (!cachedFull) { petalPool.compute(5.25); cachedFull = true; }
          const breath = Math.sin(t * 1.9) * 0.025 * bloomScale;
          for (let i = 0; i < petalPool.pCount; i++) {
            const k = i * 3;
            petalPool.pPts[k] = petalPool.pPtsLocal[k] * bloomScale + cx;
            petalPool.pPts[k + 1] = petalPool.pPtsLocal[k + 1] * bloomScale + cy + petalPool.pBreathW[i] * breath;
            petalPool.pPts[k + 2] = petalPool.pPtsLocal[k + 2] * bloomScale + cz;
          }
          dripWorld[0] = petalPool.dripLocal[0] * bloomScale + cx;
          dripWorld[1] = petalPool.dripLocal[1] * bloomScale + cy + breath;
          dripWorld[2] = petalPool.dripLocal[2] * bloomScale + cz;
        } else {
          petalPool.compute(t);
          for (let i = 0; i < petalPool.pCount; i++) {
            const k = i * 3;
            petalPool.pPts[k] = petalPool.pPtsLocal[k] * bloomScale + cx;
            petalPool.pPts[k + 1] = petalPool.pPtsLocal[k + 1] * bloomScale + cy;
            petalPool.pPts[k + 2] = petalPool.pPtsLocal[k + 2] * bloomScale + cz;
          }
          dripWorld[0] = petalPool.dripLocal[0] * bloomScale + cx;
          dripWorld[1] = petalPool.dripLocal[1] * bloomScale + cy;
          dripWorld[2] = petalPool.dripLocal[2] * bloomScale + cz;
        }

        const stEase = smoothstep(stamenStart, 5.2, t);
        const hasFil = fCount > 0 && stEase > 0.02;
        const hasTip = tCount > 0 && stEase > 0.35;
        if (hasFil) {
          const sw = Math.sin(t * 1.8) * 0.036 * stEase * bloomScale;
          const sc = stEase * bloomScale;
          for (let i = 0; i < fCount; i++) {
            const k = i * 3;
            fDynPts[k] = fRestPts[k] * sc + cx + sw * fS[i];
            fDynPts[k + 1] = fRestPts[k + 1] * sc + cy;
            fDynPts[k + 2] = fRestPts[k + 2] * sc + cz;
          }
          if (hasTip) {
            for (let i = 0; i < tCount; i++) {
              const k = i * 3;
              tDynPts[k] = tRestPts[k] * sc + cx + sw;
              tDynPts[k + 1] = tRestPts[k + 1] * sc + cy;
              tDynPts[k + 2] = tRestPts[k + 2] * sc + cz;
            }
          }
        }
        return { stemEase, swayX, swayZ, lidOpenAngle, hasPetals: true, hasFil, hasTip };
      },
    };
  }

  window.BotanicalLibrary = {
    POOL_Y, STEM_TOP_Y,
    MAT_PETAL, MAT_PETAL_ALT, MAT_FILAMENT, MAT_TIP, MAT_STEM, MAT_THORN, MAT_LEAF, MAT_EFFECT, MAT_VESSEL, MAT_ADDON, MAT_GOLD, MAT_GLASS,
    OCCASION_META, HOLIDAY_COLLECTIONS, FLOWER_META, ARRANGEMENT_META, ADDON_META, THEME_META, COLOR_META, EFFECT_META, CURATED_PRESETS,
    STEM_COUNT_META, FILLER_META, WRAP_META, RIBBON_COLOR_META, RIBBON_STYLE_META, DUAL_TONE_PRESETS,
    getFlowerMeta, getThemeMeta, getColorMeta, getArrangementMeta, getAddonMeta,
    getWrapMeta, getRibbonColorMeta, getRibbonStyleMeta, getFillerMeta,
    bouquetOuterRadius, vaseOuterRadius,
    buildPalettes, buildSceneGeometry,
    buildFlowerInstance: (id) => buildSceneGeometry(id, "single", "ring"),
  };
})();
