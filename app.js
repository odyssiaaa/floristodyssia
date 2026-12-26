/**
 * Florist Odyssia — Unified Luxury Minimalist Editorial Controller
 * Single responsive architecture for Desktop & Mobile + Ultra-Sharp HD Recipient View.
 */
(() => {
  "use strict";

  const CANONICAL_ORIGIN = "https://floristodyssia.vercel.app";
  const DESKTOP_BREAKPOINT = 900;

  // Safe inline fallback catalog (used only if fetch('./presets.json') is blocked on file://)
  const FALLBACK_CATALOG = {
    collections: [
      {
        id: "midnight_rose",
        name: "Midnight Rose",
        occasion: "Romantis",
        subtitle: "Mawar merah beludru di bawah pendar malam",
        flower: "rose",
        atmosphere: "noir_velvet",
        composition: "signature",
        audio: "unethical",
        swatch: ["#5e0d24", "#ff5c8a"],
        recipientPlaceholder: "Untuk Seseorang yang Istimewa",
        message: "Di antara sunyi malam ini, setiap kelopak yang mekar menyimpan namamu — abadi dan tak tergantikan.",
        fxOverride: { comets: true, petals: true },
      },
      {
        id: "golden_eid",
        name: "Golden Eid",
        occasion: "Idul Fitri",
        subtitle: "Lonceng lily putih, hijau zamrud & bulan sabit",
        flower: "lily",
        atmosphere: "emerald_night",
        composition: "signature",
        audio: "music_box",
        swatch: ["#144d39", "#ffd98a"],
        recipientPlaceholder: "Untuk Keluarga Tercinta",
        message: "Selamat Hari Raya Idul Fitri. Mohon maaf lahir dan batin, semoga damai dan berkah selalu menyertai kita.",
        fxOverride: { crescent: true, stars: true },
      },
      {
        id: "mothers_grace",
        name: "Mother's Grace",
        occasion: "Hari Ibu",
        subtitle: "Peoni sutra bercahaya & nuansa mutiara lembut",
        flower: "silk_peony",
        atmosphere: "soft_pearl",
        composition: "grand",
        audio: "rain_piano",
        swatch: ["#8d3957", "#ffd4e6"],
        recipientPlaceholder: "Untuk Ibu Tersayang",
        message: "Terima kasih atas kasih yang tak bersyarat, doa yang tak pernah putus, dan hangatnya pelukanmu.",
        fxOverride: { butterflies: true, petals: true },
      },
      {
        id: "graduation_bloom",
        name: "Graduation Bloom",
        occasion: "Wisuda",
        subtitle: "Bunga matahari emas & cahaya lilin hangat",
        flower: "sunflower",
        atmosphere: "warm_candlelight",
        composition: "grand",
        audio: "rain_piano",
        swatch: ["#6e4312", "#ffbe2e"],
        recipientPlaceholder: "Untuk Peraih Gelar Hebat",
        message: "Selamat atas kelulusanmu! Bangga melihat langkah besarmu hingga hari ini. Terus bersinar di babak berikutnya.",
        fxOverride: { petals: true, stars: true },
      },
    ],
    atmospheres: [
      {
        id: "noir_velvet",
        name: "Noir Velvet",
        paperLabel: "Pleated Velvet",
        desc: "Maroon obsidian & pendar mawar pekat",
        bgInner: "#1b060d",
        bgOuter: "#050204",
        auraColor: [224, 58, 96],
        bloomTint: [1.0, 0.62, 0.68],
        bloomMult: 1.0,
        wrapStyle: "pleated",
        wrapColors: [[0.28, 0.08, 0.14], [0.84, 0.56, 0.62]],
        ribbonColors: [[0.38, 0.10, 0.18], [0.86, 0.38, 0.48], [1.0, 0.84, 0.82]],
        accentHex: "#ff5c82",
      },
      {
        id: "warm_candlelight",
        name: "Warm Candlelight",
        paperLabel: "Artisan Kraft",
        desc: "Cahaya amber hangat & kertas kraft editorial",
        bgInner: "#1c1006",
        bgOuter: "#050301",
        auraColor: [244, 174, 84],
        bloomTint: [1.0, 0.82, 0.54],
        bloomMult: 1.12,
        wrapStyle: "newspaper",
        wrapColors: [[0.54, 0.44, 0.32], [0.94, 0.84, 0.68]],
        ribbonColors: [[0.52, 0.36, 0.20], [0.84, 0.66, 0.42], [0.98, 0.88, 0.68]],
        accentHex: "#f0c27b",
      },
      {
        id: "soft_pearl",
        name: "Soft Pearl",
        paperLabel: "Frosted Silk",
        desc: "Selofan lembut berbias ivory & blush",
        bgInner: "#1c1118",
        bgOuter: "#070407",
        auraColor: [242, 206, 218],
        bloomTint: [1.0, 0.86, 0.90],
        bloomMult: 1.05,
        wrapStyle: "cellophane",
        wrapColors: [[0.62, 0.52, 0.58], [0.98, 0.94, 0.96]],
        ribbonColors: [[0.58, 0.46, 0.52], [0.88, 0.76, 0.82], [1.0, 0.95, 0.97]],
        accentHex: "#f2cfd9",
      },
      {
        id: "emerald_night",
        name: "Emerald Night",
        paperLabel: "Silk Pine",
        desc: "Hijau zamrud gelap berpadu aksen emas",
        bgInner: "#061812",
        bgOuter: "#020605",
        auraColor: [92, 198, 152],
        bloomTint: [0.76, 1.0, 0.86],
        bloomMult: 1.0,
        wrapStyle: "pleated",
        wrapColors: [[0.10, 0.28, 0.22], [0.74, 0.88, 0.76]],
        ribbonColors: [[0.46, 0.36, 0.16], [0.86, 0.72, 0.40], [1.0, 0.92, 0.72]],
        accentHex: "#7fdcb8",
      },
      {
        id: "moonlit_violet",
        name: "Moonlit Violet",
        paperLabel: "Opal Veil",
        desc: "Senja indigo berbias lavender & perak",
        bgInner: "#100922",
        bgOuter: "#030208",
        auraColor: [166, 134, 255],
        bloomTint: [0.84, 0.72, 1.0],
        bloomMult: 1.15,
        wrapStyle: "cellophane",
        wrapColors: [[0.38, 0.34, 0.68], [0.92, 0.90, 1.0]],
        ribbonColors: [[0.38, 0.32, 0.68], [0.72, 0.66, 0.98], [0.94, 0.92, 1.0]],
        accentHex: "#c4a8ff",
      },
    ],
    flowers: [],
  };

  // Map legacy theme IDs from v1 share links to the 5 unified atmospheres
  const LEGACY_THEME_TO_ATMO = {
    blood_moon: "noir_velvet",
    crimson_eclipse: "noir_velvet",
    velvet_noir: "noir_velvet",
    candlelight_cathedral: "warm_candlelight",
    golden_hour: "warm_candlelight",
    rose_gold_dawn: "soft_pearl",
    misty_pine: "emerald_night",
    emerald_garden: "emerald_night",
    sakura_night: "moonlit_violet",
    violet_dusk: "moonlit_violet",
    midnight_starlight: "moonlit_violet",
    celestial_nebula: "moonlit_violet",
    aurora_night: "emerald_night",
  };

  // -------------------------------------------------------------------------
  // Gift Codec (supports both new v2 payloads & legacy #g=... links)
  // -------------------------------------------------------------------------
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

  function normalizeAtmosphereId(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback || "noir_velvet";
    const id = raw.trim().toLowerCase();
    return LEGACY_THEME_TO_ATMO[id] || id;
  }

  function normalizeIncomingPayload(raw, Engine, atmospheres) {
    if (!raw || typeof raw !== "object") return null;
    const validAtmoIds = new Set(atmospheres.map((a) => a.id));
    const flowerRaw = raw.f || raw.flower || "rose";
    const flower = Engine ? Engine.mapFlowerToAsciiPreset(flowerRaw) : String(flowerRaw);

    const atmoCandidate = normalizeAtmosphereId(raw.at || raw.t || raw.theme, "noir_velvet");
    const atmosphere = validAtmoIds.has(atmoCandidate) ? atmoCandidate : "noir_velvet";

    const compRaw = raw.cp || raw.composition || "signature";
    const composition = ["petite", "signature", "grand"].includes(compRaw) ? compRaw : "signature";

    const typoRaw = raw.ty || raw.typo || "serif";
    const typo = ["serif", "italic", "clean"].includes(typoRaw) ? typoRaw : "serif";

    const audioRaw = raw.a || raw.audio || "unethical";
    const audio = ["unethical", "music_box", "rain_piano", "dark_cello"].includes(audioRaw) ? audioRaw : "unethical";

    return {
      flower,
      atmosphere,
      composition,
      typo,
      audio,
      recipient: clampText(raw.r || raw.recipient || "", 44),
      sender: clampText(raw.fr || raw.sender || "", 36),
      message: clampText(raw.m || raw.message || "", 240),
      fxOverride: raw.fx && typeof raw.fx === "object" && !Array.isArray(raw.fx) ? raw.fx : null,
    };
  }

  function buildGiftHash(state) {
    const payload = {
      v: 2,
      f: state.flower,
      at: state.atmosphere,
      cp: state.composition,
      ty: state.typo,
      a: state.audio === "custom" || state.audio === "url" ? "unethical" : state.audio,
      r: state.recipient.trim(),
      fr: state.sender.trim(),
      m: state.message.trim(),
    };
    if (state.fxOverride && typeof state.fxOverride === "object") {
      payload.fx = state.fxOverride;
    }
    return `${getShareBaseUrl()}#g=${encodeGiftPayload(payload)}`;
  }

  // Expose codec helpers for Node VM verification if loaded via module
  if (typeof module === "object" && module.exports) {
    module.exports = { encodeGiftPayload, decodeGiftPayload, normalizeIncomingPayload, buildGiftHash, FALLBACK_CATALOG };
  }

  if (typeof window === "undefined" || typeof document === "undefined") return;

  // -------------------------------------------------------------------------
  // Runtime Initialization
  // -------------------------------------------------------------------------
  const Engine = window.AsciiBouquetEngine;
  const AudioMod = window.AudioStudio;
  if (!Engine || !AudioMod) {
    console.error("Florist Odyssia core modules missing.");
    return;
  }

  const audio = new AudioMod.AudioStudio();
  const canvas = document.getElementById("scene");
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

  let catalog = {
    collections: FALLBACK_CATALOG.collections,
    atmospheres: FALLBACK_CATALOG.atmospheres,
    flowers: Engine.PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      short: p.shortName,
      latin: "",
      meaning: p.subtitle,
      swatch: p.accentHex,
    })),
    rawPresets: {},
  };

  const state = {
    collectionId: "midnight_rose",
    flower: "rose",
    atmosphere: "noir_velvet",
    composition: "signature",
    typo: "serif",
    audio: "unethical",
    recipient: "",
    sender: "",
    message: "",
    customMessageEdited: false,
    fxOverride: { comets: true, petals: true },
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

  function isDesktop() {
    return window.innerWidth >= DESKTOP_BREAKPOINT;
  }

  function getAtmosphere(id) {
    return catalog.atmospheres.find((a) => a.id === id) || catalog.atmospheres[0];
  }

  function getFlowerMeta(id) {
    return catalog.flowers.find((f) => f.id === id) || {
      id,
      name: Engine.getPreset(id).name,
      short: Engine.getPreset(id).shortName,
      latin: "",
      meaning: Engine.getPreset(id).subtitle,
      swatch: Engine.getPreset(id).accentHex,
    };
  }

  function syncThemeAccent(atmo) {
    if (!atmo || !document.documentElement) return;
    document.documentElement.style.setProperty("--accent", atmo.accentHex || "#ff5c82");
    const [ar, ag, ab] = atmo.auraColor || [224, 58, 96];
    document.documentElement.style.setProperty("--accent-soft", `rgba(${ar}, ${ag}, ${ab}, 0.20)`);
  }

  // Create Engine instance
  const engine = Engine.create(canvas, {
    presetId: state.flower,
    atmosphere: getAtmosphere(state.atmosphere),
    composition: state.composition,
    fxOverride: state.fxOverride,
    quality: "high",
    autoOrbit: true,
    onFrame: ({ dt }) => {
      if (dt > 0) {
        audio.update(dt);
        engine.setBeatPulse(audio.beatPulse);
      }
    },
  });

  function updateCanvasCenter(immediate) {
    if (state.recipientMode) {
      engine.setCenterOffset(0.5, 0.46, immediate);
      return;
    }
    if (isDesktop()) {
      if (state.dockCollapsed) {
        engine.setCenterOffset(0.5, 0.49, immediate);
      } else {
        const w = Math.max(1, window.innerWidth);
        const dockW = Math.min(360, w * 0.32);
        const safeLeftW = Math.max(240, w - dockW - 24);
        engine.setCenterOffset((safeLeftW * 0.5) / w, 0.49, immediate);
      }
    } else {
      engine.setCenterOffset(0.5, state.dockCollapsed ? 0.46 : 0.31, immediate);
    }
  }

  function syncDockSummary() {
    if (!dockSummary) return;
    const col = catalog.collections.find((c) => c.id === state.collectionId);
    const fm = getFlowerMeta(state.flower);
    dockSummary.textContent = col ? col.name : fm.name;
  }

  function syncActiveControls() {
    const colBtns = collectionTrack ? collectionTrack.querySelectorAll(".collection-card") : [];
    colBtns.forEach((b) => b.classList.toggle("active", b.dataset.collection === state.collectionId));

    const flBtns = flowerTrack ? flowerTrack.querySelectorAll(".flower-chip") : [];
    flBtns.forEach((b) => b.classList.toggle("active", b.dataset.flower === state.flower));

    const fm = getFlowerMeta(state.flower);
    if (flowerNote) {
      flowerNote.textContent = fm.latin ? `${fm.latin} — ${fm.meaning}` : (fm.meaning || "");
    }

    const compBtns = compositionGroup ? compositionGroup.querySelectorAll(".seg-btn") : [];
    compBtns.forEach((b) => b.classList.toggle("active", b.dataset.comp === state.composition));

    const atmoBtns = atmosphereGrid ? atmosphereGrid.querySelectorAll(".atmo-card") : [];
    atmoBtns.forEach((b) => b.classList.toggle("active", b.dataset.atmo === state.atmosphere));

    const typoBtns = typoGroup ? typoGroup.querySelectorAll(".seg-btn") : [];
    typoBtns.forEach((b) => b.classList.toggle("active", b.dataset.typo === state.typo));

    if (paperCardPreview) {
      paperCardPreview.classList.remove("typo-serif", "typo-italic", "typo-clean");
      paperCardPreview.classList.add(`typo-${state.typo}`);
    }
    if (recPaperCard) {
      recPaperCard.classList.remove("typo-serif", "typo-italic", "typo-clean");
      recPaperCard.classList.add(`typo-${state.typo}`);
    }

    syncMusicUi();
    syncDockSummary();
  }

  function syncMusicUi() {
    const playing = audio.started && !audio.paused && !audio.muted;
    if (musicPlayIcon) musicPlayIcon.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
    if (musicTrackName) musicTrackName.textContent = audio.getTrackLabel();
    if (musicStatus) {
      musicStatus.textContent = playing ? "Sedang berputar" : (audio.muted ? "Dibisukan" : "Ketuk untuk memutar");
    }
    if (musicWave) musicWave.classList.toggle("is-playing", playing);
    if (btnRecipientAudio) btnRecipientAudio.textContent = audio.muted ? "Suara: Hening" : "Suara: Aktif";

    const trackBtns = trackList ? trackList.querySelectorAll(".track-chip") : [];
    trackBtns.forEach((b) => b.classList.toggle("active", b.dataset.track === audio.currentId));
  }

  function applyCollection(col) {
    if (!col) return;
    state.collectionId = col.id;
    state.flower = Engine.mapFlowerToAsciiPreset(col.flower);
    state.atmosphere = col.atmosphere || "noir_velvet";
    state.composition = col.composition || "signature";
    state.fxOverride = col.fxOverride ? Object.assign({}, col.fxOverride) : null;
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

    const atmo = getAtmosphere(state.atmosphere);
    syncThemeAccent(atmo);
    engine.setPreset(state.flower);
    engine.setAtmosphere(atmo);
    engine.setComposition(state.composition);
    engine.setFxOverride(state.fxOverride);
    engine.setPersonalText({ recipient: state.recipient, sender: state.sender, message: state.message });
    engine.replayIntro();
    syncActiveControls();
  }

  function renderCatalogUi() {
    if (collectionTrack) {
      collectionTrack.innerHTML = "";
      catalog.collections.forEach((col) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "collection-card";
        btn.dataset.collection = col.id;

        const sw = document.createElement("span");
        sw.className = "col-swatch";
        const c0 = (col.swatch && col.swatch[0]) || "#5e0d24";
        const c1 = (col.swatch && col.swatch[1]) || "#ff5c8a";
        sw.style.background = `linear-gradient(90deg, ${c0}, ${c1})`;

        const occ = document.createElement("span");
        occ.className = "col-occasion";
        occ.textContent = col.occasion || "Kurasi";

        const nm = document.createElement("span");
        nm.className = "col-name";
        nm.textContent = col.name;

        btn.append(sw, occ, nm);
        btn.addEventListener("click", () => applyCollection(col));
        collectionTrack.appendChild(btn);
      });
    }

    if (flowerTrack) {
      flowerTrack.innerHTML = "";
      catalog.flowers.forEach((fl) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "flower-chip";
        btn.dataset.flower = fl.id;

        const dot = document.createElement("span");
        dot.className = "flower-dot";
        dot.style.background = fl.swatch || "#ff5c82";

        const label = document.createElement("span");
        label.textContent = fl.short || fl.name;

        btn.append(dot, label);
        btn.addEventListener("click", () => {
          state.collectionId = "";
          state.flower = Engine.mapFlowerToAsciiPreset(fl.id);
          engine.setPreset(state.flower);
          syncActiveControls();
        });
        flowerTrack.appendChild(btn);
      });
    }

    if (atmosphereGrid) {
      atmosphereGrid.innerHTML = "";
      catalog.atmospheres.forEach((atmo) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "atmo-card";
        btn.dataset.atmo = atmo.id;

        const orb = document.createElement("span");
        orb.className = "atmo-orb";
        const [ar, ag, ab] = atmo.auraColor || [224, 58, 96];
        orb.style.background = `radial-gradient(circle at 35% 30%, rgba(${ar},${ag},${ab},0.92), ${atmo.bgInner} 62%, ${atmo.bgOuter})`;

        const info = document.createElement("div");
        info.className = "atmo-info";

        const top = document.createElement("div");
        top.className = "atmo-top";

        const nm = document.createElement("span");
        nm.className = "atmo-name";
        nm.textContent = atmo.name;

        const paper = document.createElement("span");
        paper.className = "atmo-paper";
        paper.textContent = atmo.paperLabel || "";

        const desc = document.createElement("div");
        desc.className = "atmo-desc";
        desc.textContent = atmo.desc || "";

        top.append(nm, paper);
        info.append(top, desc);
        btn.append(orb, info);

        btn.addEventListener("click", () => {
          state.atmosphere = atmo.id;
          syncThemeAccent(atmo);
          engine.setAtmosphere(atmo);
          syncActiveControls();
        });
        atmosphereGrid.appendChild(btn);
      });
    }

    if (trackList) {
      trackList.innerHTML = "";
      const shortNames = {
        unethical: "UNETHICAL",
        music_box: "Music Box",
        rain_piano: "Rain Piano",
        dark_cello: "Dark Cello",
      };
      AudioMod.TRACKS.forEach((tr) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "track-chip";
        btn.dataset.track = tr.id;
        btn.textContent = shortNames[tr.id] || tr.name;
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
  // Dock Collapse, Tabs, & Inline Card Editing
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

  if (btnDockToggle) {
    btnDockToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setDockCollapsed(!state.dockCollapsed);
    });
  }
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
        state.composition = btn.dataset.comp || "signature";
        engine.setComposition(state.composition);
        syncActiveControls();
      });
    });
  }

  if (typoGroup) {
    typoGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.typo = btn.dataset.typo || "serif";
        syncActiveControls();
      });
    });
  }

  function autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(160, Math.max(66, el.scrollHeight))}px`;
  }

  if (inputRecipient) {
    inputRecipient.addEventListener("input", () => {
      state.recipient = inputRecipient.value.slice(0, 44);
      engine.setPersonalText({ recipient: state.recipient });
    });
  }
  if (inputMessage) {
    inputMessage.addEventListener("input", () => {
      state.customMessageEdited = true;
      state.message = inputMessage.value.slice(0, 240);
      autoResizeTextarea(inputMessage);
      engine.setPersonalText({ message: state.message });
    });
  }
  if (inputSender) {
    inputSender.addEventListener("input", () => {
      state.sender = inputSender.value.slice(0, 36);
      engine.setPersonalText({ sender: state.sender });
    });
  }

  // Music Play / Pause & File Upload
  if (btnMusicToggle) {
    btnMusicToggle.addEventListener("click", () => {
      if (!audio.started) {
        audio.selectTrack(state.audio, true);
      } else if (audio.paused) {
        audio.setPaused(false);
      } else {
        audio.setPaused(true);
      }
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

  if (btnBrandReset) {
    btnBrandReset.addEventListener("click", () => {
      engine.resetCamera();
      engine.replayIntro();
    });
  }

  // -------------------------------------------------------------------------
  // Unified Pointer Orbit & Pinch-to-Zoom on Canvas
  // -------------------------------------------------------------------------
  const activePointers = new Map();
  let lastPinchDist = 0;

  if (canvas) {
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      canvas.classList.add("is-dragging");
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      const now = performance.now();
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      const dt = Math.max(0.008, (now - prev.t) / 1000);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 0) {
          engine.zoomBy((dist - lastPinchDist) * 0.0045);
        }
        lastPinchDist = dist;
      } else if (activePointers.size === 1) {
        const dYaw = dx * 0.0072;
        const dPitch = -dy * 0.0052;
        engine.nudgeCamera(dYaw, dPitch, (dYaw / dt) * 0.25, (dPitch / dt) * 0.18);
      }
    });

    const releasePointer = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 0) canvas.classList.remove("is-dragging");
    };
    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      engine.zoomBy(-Math.sign(e.deltaY) * 0.09);
    }, { passive: false });
  }

  // -------------------------------------------------------------------------
  // Send Flow ("Kirim Buket") — Native Share API + Clean Popover Fallback
  // -------------------------------------------------------------------------
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function openShareSheet(url) {
    if (shareUrlField) shareUrlField.value = url;
    if (shareSheet) shareSheet.classList.remove("hidden");
  }
  function closeShareSheet() {
    if (shareSheet) shareSheet.classList.add("hidden");
  }

  if (btnSend) {
    btnSend.addEventListener("click", async () => {
      const url = buildGiftHash(state);
      const isTouch = !isDesktop() && navigator.share;
      if (isTouch) {
        try {
          await navigator.share({
            title: "Florist Odyssia — Rangkaian Untukmu",
            text: state.recipient ? `Sebuah rangkaian bunga 3D untuk ${state.recipient}.` : "Sebuah rangkaian bunga 3D khusus untukmu.",
            url,
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      const copied = await copyText(url);
      openShareSheet(url);
      if (copied) showToast("Tautan buket berhasil disalin");
    });
  }

  if (btnCopyLink) {
    btnCopyLink.addEventListener("click", async () => {
      const url = (shareUrlField && shareUrlField.value) || buildGiftHash(state);
      const ok = await copyText(url);
      showToast(ok ? "Tautan tersalin ke clipboard" : "Gagal menyalin tautan");
    });
  }

  if (btnPreviewRecipient) {
    btnPreviewRecipient.addEventListener("click", () => {
      closeShareSheet();
      enterRecipientMode(normalizeIncomingPayload({
        f: state.flower,
        at: state.atmosphere,
        cp: state.composition,
        ty: state.typo,
        a: state.audio,
        r: state.recipient,
        fr: state.sender,
        m: state.message,
        fx: state.fxOverride,
      }, Engine, catalog.atmospheres));
    });
  }

  if (btnCloseShare) btnCloseShare.addEventListener("click", closeShareSheet);
  if (shareBackdrop) shareBackdrop.addEventListener("click", closeShareSheet);

  // -------------------------------------------------------------------------
  // Ultra-Sharp HD Recipient Mode & Calm Unboxing Experience
  // -------------------------------------------------------------------------
  function enterRecipientMode(cfg) {
    if (!cfg) return;
    state.recipientMode = true;
    state.giftOpened = false;
    state.flower = cfg.flower;
    state.atmosphere = cfg.atmosphere;
    state.composition = cfg.composition;
    state.typo = cfg.typo;
    state.audio = cfg.audio;
    state.recipient = cfg.recipient;
    state.sender = cfg.sender;
    state.message = cfg.message;
    state.fxOverride = cfg.fxOverride;

    const atmo = getAtmosphere(state.atmosphere);
    const fm = getFlowerMeta(state.flower);
    syncThemeAccent(atmo);

    // Switch engine to Ultra-Sharp HD mode with full Retina DPR & adaptive FPS guard
    engine.setQualityMode("ultra");
    engine.setPreset(state.flower);
    engine.setAtmosphere(atmo);
    engine.setComposition(state.composition);
    engine.setFxOverride(state.fxOverride);
    engine.setPersonalText({ recipient: state.recipient, sender: state.sender, message: state.message });
    engine.setCenterOffset(0.5, 0.46, true);
    engine.setAutoOrbit(true);

    document.body.classList.add("recipient-mode");
    if (topHeader) topHeader.classList.add("hidden");
    if (curationDock) curationDock.classList.add("hidden");
    if (recipientBar) recipientBar.classList.add("hidden");
    if (recipientCardModal) recipientCardModal.classList.add("hidden");

    if (unboxTitle) unboxTitle.textContent = formatRecipientTitle(state.recipient);
    if (unboxSub) unboxSub.textContent = state.sender ? `Dari ${state.sender}` : "Florist Odyssia";
    if (unboxingVeil) {
      unboxingVeil.classList.remove("hidden", "is-opening");
    }

    if (recPaperCard) {
      recPaperCard.classList.remove("typo-serif", "typo-italic", "typo-clean");
      recPaperCard.classList.add(`typo-${state.typo}`);
    }
    if (recCardRecipient) recCardRecipient.textContent = formatRecipientTitle(state.recipient);
    if (recCardMessage) {
      recCardMessage.textContent = state.message || "Semoga rangkaian cahaya ini membawa ketenangan dan senyuman untukmu hari ini.";
    }
    if (recCardSender) {
      recCardSender.textContent = state.sender ? `— ${state.sender}` : "— Florist Odyssia";
    }
    if (recCardBotanical) {
      recCardBotanical.textContent = fm.latin ? `${fm.name} · ${fm.latin}` : fm.name;
    }

    audio.currentId = state.audio;
    syncMusicUi();
  }

  function exitRecipientMode() {
    state.recipientMode = false;
    document.body.classList.remove("recipient-mode");
    if (topHeader) topHeader.classList.remove("hidden");
    if (curationDock) curationDock.classList.remove("hidden");
    if (unboxingVeil) unboxingVeil.classList.add("hidden");
    if (recipientBar) recipientBar.classList.add("hidden");
    if (recipientCardModal) recipientCardModal.classList.add("hidden");

    engine.setQualityMode("high");
    updateCanvasCenter(true);
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch (_) {}
    syncActiveControls();
  }

  if (btnOpenGift) {
    btnOpenGift.addEventListener("click", () => {
      state.giftOpened = true;
      if (unboxingVeil) {
        unboxingVeil.classList.add("is-opening");
        setTimeout(() => unboxingVeil.classList.add("hidden"), 680);
      }
      if (recipientBar) recipientBar.classList.remove("hidden");
      engine.replayIntro();
      // Start audio cleanly inside user gesture (satisfies browser autoplay policy)
      if (audio.muted) audio.toggleMute();
      audio.selectTrack(state.audio, true);
      syncMusicUi();
    });
  }

  if (btnOpenCard) {
    btnOpenCard.addEventListener("click", () => {
      if (recipientCardModal) recipientCardModal.classList.remove("hidden");
    });
  }
  if (btnCloseCard) {
    btnCloseCard.addEventListener("click", () => {
      if (recipientCardModal) recipientCardModal.classList.add("hidden");
    });
  }
  if (cardModalBackdrop) {
    cardModalBackdrop.addEventListener("click", () => {
      if (recipientCardModal) recipientCardModal.classList.add("hidden");
    });
  }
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
      const dataUrl = engine.capturePhotoDataUrl({
        width: 1080,
        height: 1920,
        includeCard: true,
        includeWatermark: true,
        recipient: state.recipient,
        sender: state.sender,
        message: state.message,
      });
      if (!dataUrl) {
        showToast("Gagal menyimpan foto HD");
        return;
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `Florist-Odyssia-${state.flower}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("Foto HD 9:16 berhasil disimpan");
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (shareSheet && !shareSheet.classList.contains("hidden")) closeShareSheet();
      if (recipientCardModal && !recipientCardModal.classList.contains("hidden")) {
        recipientCardModal.classList.add("hidden");
      }
    }
  });

  window.addEventListener("resize", () => updateCanvasCenter(false), { passive: true });
  window.addEventListener("error", (ev) => console.error("Runtime error:", ev.message || ev.error));
  window.addEventListener("unhandledrejection", (ev) => console.error("Unhandled rejection:", ev.reason));

  // -------------------------------------------------------------------------
  // Boot: Load presets.json & resolve route (#g=, ?to=, ?preset=)
  // -------------------------------------------------------------------------
  async function boot() {
    try {
      const res = await fetch("./presets.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object") {
          if (Array.isArray(data.collections) && data.collections.length > 0) catalog.collections = data.collections;
          if (Array.isArray(data.atmospheres) && data.atmospheres.length > 0) catalog.atmospheres = data.atmospheres;
          if (Array.isArray(data.flowers) && data.flowers.length > 0) catalog.flowers = data.flowers;
          catalog.rawPresets = data;
        }
      }
    } catch (_) {
      // Fallback catalog already loaded
    }

    renderCatalogUi();

    const params = new URLSearchParams(window.location.search);
    const toSlug = (params.get("to") || "").trim();
    const hash = window.location.hash || "";

    if (toSlug && /^[a-z0-9-]{1,48}$/i.test(toSlug) && Object.prototype.hasOwnProperty.call(catalog.rawPresets, toSlug)) {
      const entry = catalog.rawPresets[toSlug];
      if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        enterRecipientMode(normalizeIncomingPayload(entry, Engine, catalog.atmospheres));
        engine.start();
        return;
      }
    }

    if (hash.startsWith("#g=")) {
      const decoded = decodeGiftPayload(hash.slice(3));
      if (decoded) {
        enterRecipientMode(normalizeIncomingPayload(decoded, Engine, catalog.atmospheres));
        engine.start();
        return;
      }
      showToast("Tautan hadiah tidak lengkap — membuka atelier");
    }

    const qPreset = params.get("preset");
    if (qPreset) {
      enterRecipientMode(normalizeIncomingPayload({
        flower: qPreset,
        atmosphere: params.get("at") || "noir_velvet",
        recipient: params.get("recipient") || "",
        sender: params.get("sender") || "",
        message: params.get("message") || "",
      }, Engine, catalog.atmospheres));
      engine.start();
      return;
    }

    // Studio default: start with Midnight Rose collection & clean layout
    const initialCol = catalog.collections[0];
    if (initialCol) applyCollection(initialCol);
    if (!isDesktop()) setDockCollapsed(false);
    updateCanvasCenter(true);
    engine.start();
  }

  boot();
})();
