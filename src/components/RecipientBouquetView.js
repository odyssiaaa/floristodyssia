/**
 * Florist Odyssia — RecipientBouquetView
 * Clean Gift Presentation UI wrapping AsciiBouquetEngine:
 * - Full-screen interactive 3D Semantic ASCII canvas (drag/touch + pinch zoom + wheel)
 * - Preset switcher (rose / lavender / lily / tulip) + auto-orbit / zoom / replay
 * - Collapsible neon glassmorphism dedication card + Clean View (Hide UI)
 * - Client-side PNG export (1080x1920) & WebM/MP4 Video Recorder (5s/6s/8s)
 * - Native Share API / clipboard fallback + Create Own studio CTA
 */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.RecipientBouquetView = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function formatRecipientTitle(raw) {
    const name = (raw || "").trim();
    if (!name) return "Sebuah Buket Spesial";
    return /^(untuk|for)\b/i.test(name) ? name : `Untuk ${name}`;
  }

  function mount(container, props) {
    const cfg = props || {};
    const Engine = window.AsciiBouquetEngine;
    if (!container || !Engine) return null;

    container.innerHTML = "";
    container.classList.remove("hidden", "ascii-clean-ui");
    document.body.classList.add("ascii-view-active");

    const canvas = el("canvas", "ascii-rec-canvas");
    canvas.setAttribute("aria-label", "Buket bunga 3D Semantic ASCII interaktif");
    container.appendChild(canvas);

    let activePresetId = Engine.mapFlowerToAsciiPreset(cfg.presetId || cfg.flowerId || "rose");
    let cleanUi = false;
    let cardCollapsed = false;
    let autoOrbit = true;
    let audioMuted = Boolean(cfg.audioMuted);
    let recDuration = 6;
    let includeCardExport = true;
    let isRecording = false;
    let mediaRecorder = null;
    let recTimer = null;
    let recChunks = [];
    let recOffCanvas = null;
    let recRafId = null;

    const notify = typeof cfg.onToast === "function" ? cfg.onToast : () => {};

    // Engine instance
    const engine = Engine.create(canvas, {
      presetId: activePresetId,
      recipient: cfg.recipient || "",
      sender: cfg.sender || "",
      message: cfg.message || "",
      fxOverride: cfg.fxOverride || null,
      autoOrbit: true,
    });

    function syncAccent(preset) {
      container.style.setProperty("--ascii-accent", preset.accentHex);
      container.style.setProperty("--ascii-accent-soft", preset.accentSoft);
    }
    syncAccent(Engine.getPreset(activePresetId));

    // Top Header Bar
    const topBar = el("div", "ascii-top-bar");
    const brand = el("div", "ascii-brand");
    const logo = el("img", "ascii-brand-logo");
    logo.src = "./stemp%20floristodyssia.png";
    logo.alt = "Florist Odyssia";
    logo.width = 28;
    logo.height = 28;
    const brandText = el("div", "ascii-brand-text");
    brandText.appendChild(el("div", "ascii-brand-eye", "Semantic ASCII"));
    brandText.appendChild(el("div", "ascii-brand-name", "Florist Odyssia"));
    brand.append(logo, brandText);

    const topPill = el("div", "ascii-top-pill");
    const btnAudio = el("button", "ascii-pill-btn", audioMuted ? "🔇 Bisukan" : "🔊 Audio");
    btnAudio.type = "button";
    btnAudio.setAttribute("aria-label", "Mute atau Unmute Audio");
    const btnClassic = el("button", "ascii-pill-btn", "🌸 3D Klasik");
    btnClassic.type = "button";
    btnClassic.setAttribute("aria-label", "Beralih ke Tampilan 3D Klasik");
    const btnClean = el("button", "ascii-pill-btn ascii-pill-accent", "👁 Clean View");
    btnClean.type = "button";
    btnClean.setAttribute("aria-label", "Sembunyikan atau tampilkan UI");
    topPill.append(btnAudio, btnClassic, btnClean);
    topBar.append(brand, topPill);
    container.appendChild(topBar);

    // Floating restore button shown only in Clean View
    const btnShowUi = el("button", "ascii-show-ui-btn", "Tampilkan UI");
    btnShowUi.type = "button";
    btnShowUi.setAttribute("aria-label", "Tampilkan kembali kontrol");
    container.appendChild(btnShowUi);

    // Preset & Camera Micro-Bar
    const microBar = el("div", "ascii-micro-bar");
    const presetRow = el("div", "ascii-preset-row");
    const presetBtns = [];
    for (let i = 0; i < Engine.PRESETS.length; i++) {
      const p = Engine.PRESETS[i];
      const b = el("button", `ascii-preset-chip${p.id === activePresetId ? " active" : ""}`, `${p.emoji} ${p.shortName}`);
      b.type = "button";
      b.dataset.preset = p.id;
      b.addEventListener("click", () => {
        activePresetId = p.id;
        const nextP = engine.setPreset(p.id);
        syncAccent(nextP);
        presetBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.preset === p.id));
        if (b.scrollIntoView) b.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        cardSub.textContent = nextP.subtitle;
        notify(`✦ Preset beralih ke ${nextP.name}`);
      });
      presetBtns.push(b);
      presetRow.appendChild(b);
    }

    const camRow = el("div", "ascii-cam-row");
    const btnOrbit = el("button", "ascii-cam-btn active", "⟳ Orbit");
    btnOrbit.type = "button";
    const btnZoomOut = el("button", "ascii-cam-btn", "−");
    btnZoomOut.type = "button";
    btnZoomOut.setAttribute("aria-label", "Perkecil buket");
    const btnZoomIn = el("button", "ascii-cam-btn", "+");
    btnZoomIn.type = "button";
    btnZoomIn.setAttribute("aria-label", "Perbesar buket");
    const btnReplay = el("button", "ascii-cam-btn", "↺");
    btnReplay.type = "button";
    btnReplay.setAttribute("aria-label", "Putar ulang mekar");
    camRow.append(btnOrbit, btnZoomOut, btnZoomIn, btnReplay);
    microBar.append(presetRow, camRow);
    container.appendChild(microBar);

    // Collapsible Glassmorphism Gift Card
    const card = el("aside", "ascii-gift-card");
    const cardTop = el("div", "ascii-card-top");
    const cardSub = el("div", "ascii-card-sub", Engine.getPreset(activePresetId).subtitle);
    const btnCollapse = el("button", "ascii-card-toggle", "Lipat");
    btnCollapse.type = "button";
    cardTop.append(cardSub, btnCollapse);
    card.appendChild(cardTop);

    const cardBody = el("div", "ascii-card-body");
    const cardTitle = el("h2", "ascii-card-title", formatRecipientTitle(cfg.recipient));
    cardBody.appendChild(cardTitle);
    const senderText = (cfg.sender || "").trim();
    if (senderText) {
      cardBody.appendChild(el("div", "ascii-card-sender", `Dari ${senderText}`));
    }
    const msgText = (cfg.message || "").trim();
    if (msgText) {
      cardBody.appendChild(el("p", "ascii-card-msg", msgText));
    }
    // Optional Polaroid Memory Frame inside unboxing card
    if (cfg.photoUrl) {
      const pol = el("figure", "ascii-polaroid");
      const pImg = document.createElement("img");
      pImg.src = cfg.photoUrl;
      pImg.alt = "Foto kenangan";
      pImg.loading = "lazy";
      pol.appendChild(pImg);
      cardBody.appendChild(pol);
    }
    // Optional animated Digital Signature canvas
    if (cfg.signature && typeof cfg.drawSigFn === "function") {
      const sCan = el("canvas", "ascii-sig-canvas");
      sCan.width = 220;
      sCan.height = 58;
      cardBody.appendChild(sCan);
      const sCtx = sCan.getContext("2d");
      let sigProg = 0;
      const animSig = () => {
        if (!sCtx) return;
        sigProg = Math.min(1, sigProg + 0.025);
        sCtx.clearRect(0, 0, sCan.width, sCan.height);
        cfg.drawSigFn(sCtx, cfg.signature, 8, 6, sCan.width - 16, sCan.height - 12, sigProg);
        if (sigProg < 1) requestAnimationFrame(animSig);
      };
      setTimeout(animSig, 950);
    }
    // Optional Voice Note replay button
    if (cfg.voiceUrl && typeof cfg.onReplayVoice === "function") {
      const btnVoice = el("button", "ascii-voice-btn", "🔊 Putar Ulang Voice Note");
      btnVoice.type = "button";
      btnVoice.addEventListener("click", () => cfg.onReplayVoice());
      cardBody.appendChild(btnVoice);
    }
    const optRow = el("label", "ascii-card-opt");
    const chkExport = document.createElement("input");
    chkExport.type = "checkbox";
    chkExport.checked = true;
    optRow.append(chkExport, el("span", "", "Sertakan pesan & watermark saat unduh"));
    cardBody.appendChild(optRow);
    card.appendChild(cardBody);
    container.appendChild(card);

    // Bottom Action Dock
    const dock = el("div", "ascii-bottom-dock");
    const recProg = el("div", "ascii-rec-progress hidden");
    const recLabel = el("div", "ascii-rec-label", "Merekam video...");
    const recTrack = el("div", "ascii-rec-track");
    const recFill = el("div", "ascii-rec-fill");
    recTrack.appendChild(recFill);
    recProg.append(recLabel, recTrack);
    dock.appendChild(recProg);

    const durRow = el("div", "ascii-dur-row");
    durRow.appendChild(el("span", "ascii-dur-label", "Durasi video:"));
    const durBtns = [5, 6, 8].map((sec) => {
      const db = el("button", `ascii-dur-chip${sec === recDuration ? " active" : ""}`, `${sec}d`);
      db.type = "button";
      db.addEventListener("click", () => {
        recDuration = sec;
        durBtns.forEach((x) => x.classList.toggle("active", x === db));
        btnVideoLabel.textContent = `Video (${recDuration}d)`;
      });
      durRow.appendChild(db);
      return db;
    });
    dock.appendChild(durRow);

    const actionRow = el("div", "ascii-action-row");
    const btnPhoto = el("button", "ascii-act-btn", "📸 Foto PNG");
    btnPhoto.type = "button";
    const btnVideo = el("button", "ascii-act-btn ascii-act-primary");
    btnVideo.type = "button";
    const btnVideoIco = el("span", "", "🎬 ");
    const btnVideoLabel = el("span", "", `Video (${recDuration}d)`);
    btnVideo.append(btnVideoIco, btnVideoLabel);
    const btnShare = el("button", "ascii-act-btn", "📤 Bagikan");
    btnShare.type = "button";
    actionRow.append(btnPhoto, btnVideo, btnShare);
    dock.appendChild(actionRow);

    const btnCreateOwn = el("button", "ascii-own-cta", "✨ Buat Buketmu Sendiri (Gratis)");
    btnCreateOwn.type = "button";
    dock.appendChild(btnCreateOwn);
    container.appendChild(dock);

    // -----------------------------------------------------------------------
    // Controls Wiring
    // -----------------------------------------------------------------------
    function setCleanUi(flag) {
      cleanUi = Boolean(flag);
      container.classList.toggle("ascii-clean-ui", cleanUi);
    }

    btnClean.addEventListener("click", () => setCleanUi(true));
    btnShowUi.addEventListener("click", () => setCleanUi(false));

    btnAudio.addEventListener("click", () => {
      if (typeof cfg.onToggleAudio === "function") {
        audioMuted = Boolean(cfg.onToggleAudio());
      } else {
        audioMuted = !audioMuted;
      }
      btnAudio.textContent = audioMuted ? "🔇 Bisukan" : "🔊 Audio";
    });

    btnClassic.addEventListener("click", () => {
      if (typeof cfg.onSwitchToClassic3D === "function") cfg.onSwitchToClassic3D();
    });

    btnOrbit.addEventListener("click", () => {
      autoOrbit = !autoOrbit;
      engine.setAutoOrbit(autoOrbit);
      btnOrbit.classList.toggle("active", autoOrbit);
    });
    btnZoomOut.addEventListener("click", () => engine.zoomBy(-0.18));
    btnZoomIn.addEventListener("click", () => engine.zoomBy(0.18));
    btnReplay.addEventListener("click", () => {
      engine.replayIntro();
      notify("↺ Animasi mekar diulang");
    });

    btnCollapse.addEventListener("click", () => {
      cardCollapsed = !cardCollapsed;
      card.classList.toggle("collapsed", cardCollapsed);
      btnCollapse.textContent = cardCollapsed ? "Baca Pesan" : "Lipat";
    });

    chkExport.addEventListener("change", () => {
      includeCardExport = chkExport.checked;
    });

    function downloadPhoto() {
      const dataUrl = engine.capturePhotoDataUrl({
        width: 1080,
        height: 1920,
        includeCard: includeCardExport,
        includeWatermark: includeCardExport,
        recipient: cfg.recipient || "",
        sender: cfg.sender || "",
        message: cfg.message || "",
        signature: cfg.signature || "",
        drawSigFn: cfg.drawSigFn || null,
      });
      if (!dataUrl) {
        notify("Gagal mengekspor foto PNG");
        return;
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `Florist-Odyssia-ASCII-${activePresetId}.png`;
      a.click();
      notify("📸 Foto PNG HD (1080×1920) berhasil diunduh!");
    }
    btnPhoto.addEventListener("click", downloadPhoto);

    function stopVideoRecording() {
      if (recRafId !== null) { cancelAnimationFrame(recRafId); recRafId = null; }
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        try { mediaRecorder.stop(); } catch (_) {}
      }
      isRecording = false;
      recProg.classList.add("hidden");
      btnVideo.disabled = false;
      btnVideoLabel.textContent = `Video (${recDuration}d)`;
    }

    function startVideoRecording() {
      if (isRecording) {
        stopVideoRecording();
        return;
      }
      const mob = window.innerWidth < 768;
      const rw = mob ? 720 : 1080;
      const rh = mob ? 1280 : 1920;
      recOffCanvas = document.createElement("canvas");
      recOffCanvas.width = rw;
      recOffCanvas.height = rh;
      const og = recOffCanvas.getContext("2d", { alpha: false });

      if (typeof recOffCanvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
        notify("Browser tidak mendukung perekam video — mengunduh Foto PNG HD...");
        downloadPhoto();
        return;
      }

      const stream = recOffCanvas.captureStream(30);
      if (typeof cfg.getAudioStream === "function") {
        const aStream = cfg.getAudioStream();
        if (aStream) aStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      }

      const mimes = [
        "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const chosen = mimes.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
      recChunks = [];
      try {
        mediaRecorder = chosen
          ? new MediaRecorder(stream, { mimeType: chosen, videoBitsPerSecond: mob ? 3500000 : 5500000 })
          : new MediaRecorder(stream);
      } catch (_) {
        notify("Format video tidak didukung — mengunduh Foto PNG HD...");
        downloadPhoto();
        return;
      }

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const ext = chosen.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(recChunks, { type: chosen || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Florist-Odyssia-ASCII-${activePresetId}.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        notify(`🎬 Video (${ext.toUpperCase()}) berhasil diunduh!`);
        recOffCanvas = null;
        mediaRecorder = null;
      };

      isRecording = true;
      btnVideo.disabled = false;
      btnVideoLabel.textContent = "Hentikan";
      recProg.classList.remove("hidden");
      recFill.style.width = "0%";
      const totalMs = recDuration * 1000;
      const startMs = performance.now();
      const overlayCard = includeCardExport ? {
        includeCard: true,
        recipient: cfg.recipient || "",
        sender: cfg.sender || "",
        message: cfg.message || "",
        signature: cfg.signature || "",
        drawSigFn: cfg.drawSigFn || null,
      } : null;

      mediaRecorder.start();

      function renderRecStep(now) {
        if (!isRecording || !recOffCanvas) return;
        const elapsed = now - startMs;
        const progress = Math.min(1, elapsed / totalMs);
        recFill.style.width = `${(progress * 100).toFixed(1)}%`;
        recLabel.textContent = `Merekam... ${Math.max(0, Math.ceil((totalMs - elapsed) / 1000))}d (${Math.round(progress * 100)}%)`;
        engine.renderFrame(og, rw, rh, {
          time: 2.8 + (elapsed / 1000) * 1.1,
          yaw: progress * Math.PI * 2,
          pitch: 0.14,
          isMobile: mob,
          fontSize: rw >= 1000 ? 11 : 8.8,
          cy: includeCardExport ? rh * 0.40 : rh * 0.48,
          overlayCard,
        });
        if (elapsed >= totalMs) {
          stopVideoRecording();
          return;
        }
        recRafId = requestAnimationFrame(renderRecStep);
      }
      recRafId = requestAnimationFrame(renderRecStep);
    }
    btnVideo.addEventListener("click", startVideoRecording);

    btnShare.addEventListener("click", async () => {
      const shareUrl = window.location.href;
      const text = `Sebuah buket Semantic ASCII 3D (${Engine.getPreset(activePresetId).name}) untuk ${(cfg.recipient || "Kamu").trim()} ✨`;
      if (navigator.share) {
        try {
          await navigator.share({ title: "Florist Odyssia — Semantic ASCII", text, url: shareUrl });
          notify("Buket berhasil dibagikan!");
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        notify("Tautan buket disalin!");
      } catch (_) {
        notify("Salin tautan dari bilah alamat browser");
      }
    });

    btnCreateOwn.addEventListener("click", () => {
      if (typeof cfg.onCreateOwn === "function") cfg.onCreateOwn();
    });

    // -----------------------------------------------------------------------
    // Pointer & Touch Gestures (Drag Orbit + Inertial Damping + Pinch Zoom)
    // -----------------------------------------------------------------------
    const pointers = new Map();
    let dragging = false;
    let lastX = 0, lastY = 0, lastT = 0;
    let pinchDist = null;

    function onPointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = performance.now();
        pinchDist = null;
        canvas.classList.add("dragging");
      } else if (pointers.size === 2) {
        dragging = false;
        const pts = Array.from(pointers.values());
        pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    }

    function onPointerMove(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1 && dragging) {
        const now = performance.now();
        const pDt = Math.max(0.008, (now - lastT) / 1000);
        lastT = now;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        const dYaw = -dx * 0.0085;
        const dPitch = dy * 0.0065;
        engine.nudgeCamera(dYaw, dPitch, dYaw / pDt, dPitch / pDt);
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDist !== null) engine.zoomBy((d - pinchDist) * 0.004);
        pinchDist = d;
      }
    }

    function onPointerUp(e) {
      pointers.delete(e.pointerId);
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      if (pointers.size === 1) {
        const rem = pointers.values().next().value;
        lastX = rem.x; lastY = rem.y; lastT = performance.now();
        dragging = true;
        pinchDist = null;
      } else if (pointers.size === 0) {
        dragging = false;
        pinchDist = null;
        canvas.classList.remove("dragging");
      }
    }

    function onWheel(e) {
      e.preventDefault();
      engine.zoomBy(e.deltaY > 0 ? -0.10 : 0.10);
    }

    function onKeyDown(e) {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "h" || e.key === "H") {
        e.stopPropagation();
        setCleanUi(!cleanUi);
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown, true);

    engine.replayIntro();
    engine.start();

    function unmount() {
      stopVideoRecording();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown, true);
      engine.destroy();
      container.classList.add("hidden");
      container.classList.remove("ascii-clean-ui");
      container.innerHTML = "";
      document.body.classList.remove("ascii-view-active");
    }

    return {
      engine,
      unmount,
      setPreset: (id) => {
        activePresetId = Engine.mapFlowerToAsciiPreset(id);
        const p = engine.setPreset(activePresetId);
        syncAccent(p);
        presetBtns.forEach((b) => b.classList.toggle("active", b.dataset.preset === p.id));
        cardSub.textContent = p.subtitle;
      },
      setAudioMuted: (m) => {
        audioMuted = Boolean(m);
        btnAudio.textContent = audioMuted ? "🔇 Bisukan" : "🔊 Audio";
      },
    };
  }

  return { mount };
});
