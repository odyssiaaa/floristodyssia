/**
 * AudioStudio — Lana Del Rey Default Idle MP3 + Built-in Presets + Local Upload
 * + Lazy Hidden YouTube IFrame API & Direct Online Audio URL + Voice Note 20% Ducking
 * Local/synth tracks share a single GainNode -> AnalyserNode (fftSize=128) for live visualization.
 */
(() => {
  "use strict";

  const DEFAULT_IDLE_AUDIO_ID = "lana_yb";
  const DEFAULT_IDLE_AUDIO_SRC = "./Lana%20Del%20Rey%20Young%20and%20Beautiful%20DH%20Orchestral%20Version.mp3";
  const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

  const TRACKS = [
    {
      id: DEFAULT_IDLE_AUDIO_ID,
      name: "Lana Del Rey — Young and Beautiful",
      subtitle: "Default Backsound (Orchestral MP3)",
      type: "file",
      src: DEFAULT_IDLE_AUDIO_SRC,
    },
    {
      id: "unethical",
      name: "Faouzia — UNETHICAL",
      subtitle: "Vocal Track (MP3)",
      type: "file",
      src: "./Faouzia%20-%20UNETHICAL%20(Lyrics).mp3",
    },
    {
      id: "music_box",
      name: "Velvet Music Box",
      subtitle: "Ambient Gothic Synth",
      type: "synth",
    },
    {
      id: "rain_piano",
      name: "Midnight Rain & Piano",
      subtitle: "Ambient Rain & Felt Chords",
      type: "synth",
    },
    {
      id: "dark_cello",
      name: "Dark Cello Ambience",
      subtitle: "Deep Brooding Drone Synth",
      type: "synth",
    },
  ];

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function clampStartSeconds(val) {
    const n = Math.floor(Number(val));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(3600, n);
  }

  function parseYtTimeParam(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (/^\d+$/.test(s)) return clampStartSeconds(s);
    const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (!m || (!m[1] && !m[2] && !m[3])) return null;
    const total = (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
    return total >= 0 ? Math.min(3600, total) : null;
  }

  function parseOnlineMusicInput(raw) {
    let text = String(raw || "").trim();
    if (!text) {
      return { ok: false, error: "Tempel link YouTube atau URL audio terlebih dahulu." };
    }
    if (/^(?:www\.|m\.|music\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(text)) {
      text = `https://${text}`;
    }
    let url;
    try {
      url = new URL(text);
    } catch (_) {
      return { ok: false, error: "Format link tidak valid — gunakan link YouTube atau URL https:// file audio." };
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { ok: false, error: "Protokol link tidak didukung (hanya https://)." };
    }

    const host = url.hostname.toLowerCase();
    const isYtHost = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(host);
    if (isYtHost) {
      let videoId = "";
      const pathParts = url.pathname.split("/").filter(Boolean);
      if (host === "youtu.be" || host.endsWith(".youtu.be")) {
        videoId = pathParts[0] || "";
      } else if (url.pathname === "/watch" || url.searchParams.has("v")) {
        videoId = url.searchParams.get("v") || "";
      } else if (pathParts.length >= 2 && /^(shorts|embed|live|v)$/i.test(pathParts[0])) {
        videoId = pathParts[1] || "";
      }
      if (!YT_ID_RE.test(videoId)) {
        return { ok: false, error: "ID video YouTube tidak valid — pastikan menyalin link video lengkap." };
      }
      const extractedStart = parseYtTimeParam(url.searchParams.get("t") || url.searchParams.get("start"));
      return {
        ok: true,
        type: "youtube",
        source: videoId,
        extractedStart,
        label: `YouTube · ${videoId}`,
      };
    }

    const isLocalHttp = url.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/i.test(host);
    if (url.protocol !== "https:" && !isLocalHttp) {
      return { ok: false, error: "URL audio harus menggunakan https:// agar aman diputar." };
    }
    let label = host;
    try {
      const segs = url.pathname.split("/").filter(Boolean);
      if (segs.length > 0) {
        const dec = decodeURIComponent(segs[segs.length - 1]).trim();
        if (dec) label = dec.length > 32 ? `${dec.slice(0, 29)}...` : dec;
      }
    } catch (_) {}
    return {
      ok: true,
      type: "url",
      source: url.href,
      extractedStart: null,
      label,
    };
  }

  class AudioStudio {
    constructor() {
      this.tracks = TRACKS;
      this.defaultIdleId = DEFAULT_IDLE_AUDIO_ID;
      this.currentId = DEFAULT_IDLE_AUDIO_ID;
      this.musicType = "default";
      this.musicSource = "default";
      this.musicStart = 0;
      this.customName = "";
      this.muted = false;
      this.started = false;
      this.paused = false;

      this.ctx = null;
      this.gain = null;
      this.analyser = null;
      this.freqData = null;

      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.preload = "auto";
      this.audioEl.playsInline = true;
      this.audioEl.crossOrigin = "anonymous";
      this.audioEl.src = DEFAULT_IDLE_AUDIO_SRC;
      this._loadedFileId = DEFAULT_IDLE_AUDIO_ID;
      this._srcType = "default";
      this.mediaSrc = null;
      this.objectUrl = null;
      this._fadeTimer = null;

      // CORS-safe standalone audio element for direct online audio URLs (.mp3/.ogg/.wav/.m4a)
      this.remoteAudioEl = new Audio();
      this.remoteAudioEl.loop = false;
      this.remoteAudioEl.preload = "auto";
      this.remoteAudioEl.playsInline = true;
      this._playSeq = 0;
      this._remotePendingSeek = null;
      this._remoteErrorCb = null;
      this._loopAtStart = (el) => {
        if (!el || this.paused) return;
        const target = clampStartSeconds(this.musicStart);
        try {
          if (target > 0 && (!Number.isFinite(el.duration) || target < el.duration - 0.5)) {
            el.currentTime = target;
          } else {
            el.currentTime = 0;
          }
        } catch (_) {}
        const p = el.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      };
      this.audioEl.addEventListener("ended", () => {
        if (this.started && !this.paused && this.musicType !== "youtube" && this.musicType !== "url") {
          this._loopAtStart(this.audioEl);
        }
      });
      this.remoteAudioEl.addEventListener("ended", () => {
        if (this.started && !this.paused && this.musicType === "url") {
          this._loopAtStart(this.remoteAudioEl);
        }
      });
      this.remoteAudioEl.addEventListener("error", () => {
        if (typeof this._remoteErrorCb === "function") this._remoteErrorCb();
      });

      // CORS-safe standalone audio element for Voice Note / short audio overlay (with BGM 20% ducking)
      this.voiceEl = new Audio();
      this.voiceEl.loop = false;
      this.voiceEl.preload = "none";
      this.voiceEl.playsInline = true;
      this.customUrl = "";
      this.vizTime = 0;

      // Base gain & exact 20% ducking gain + persisted Master Volume (0%–100%)
      this.masterVolume = 1.0;
      try {
        const savedVol = Number(localStorage.getItem("fo_master_vol"));
        if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) this.masterVolume = savedVol;
      } catch (_) {}
      this.bgmBaseGain = 0.72;
      this.bgmDuckGain = 0.144;
      this.voiceDucking = false;
      this._voiceOnEnd = null;
      this.voiceEl.addEventListener("ended", () => this._finishVoiceNote());
      this.voiceEl.addEventListener("error", () => this._finishVoiceNote());

      // Lazy Hidden YouTube IFrame Player API state
      this._ytApiPromise = null;
      this._ytHost = null;
      this._ytPlayer = null;
      this._ytReady = false;
      this._ytPlaying = false;
      this._ytPending = null;
      this._ytNeedsSeekOnPlay = null;
      this._ytErrorCb = null;
      this._ytActiveVideoId = "";

      this.synthStopper = null;
      this.ambientEnabled = false;
      try { this.ambientEnabled = localStorage.getItem("fo_ambient_on") === "1"; } catch (_) {}
      this.ambientWorld = "sky";
      this._ambientStopper = null;
      this.numBars = 28;
      this.bars = new Float32Array(this.numBars);
      this.beatPulse = 0;
    }

    _clearFadeTimer() {
      if (this._fadeTimer) {
        clearInterval(this._fadeTimer);
        this._fadeTimer = null;
      }
    }

    getMasterVolume() {
      return this.masterVolume;
    }

    setMasterVolume(vol01) {
      const n = Number(vol01);
      const v = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1.0;
      this.masterVolume = v;
      try { localStorage.setItem("fo_master_vol", String(v)); } catch (_) {}
      if (v > 0 && this.muted) this.muted = false;
      this._clearFadeTimer();
      this._applyBgmGain(0.04);
      this.voiceEl.muted = this.muted;
      this.voiceEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, v));
      return v;
    }

    _applyBgmGain(tc = 0.08) {
      const duckMul = this.voiceDucking ? 0.20 : 1.0;
      const effVol = this.muted ? 0 : this.masterVolume * duckMul;
      const localTarget = this.bgmBaseGain * effVol;

      if (this.gain && this.ctx) {
        try {
          this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.gain.gain.setTargetAtTime(localTarget, this.ctx.currentTime, tc);
        } catch (_) {}
      }
      if (!this.mediaSrc) {
        this.audioEl.muted = this.muted || effVol === 0;
        this.audioEl.volume = localTarget;
      }
      this.remoteAudioEl.muted = this.muted || effVol === 0;
      this.remoteAudioEl.volume = effVol;
      if (this._ytPlayer && this._ytReady) {
        try {
          if (this.muted || effVol === 0) {
            this._ytPlayer.mute();
            this._ytPlayer.setVolume(0);
          } else {
            this._ytPlayer.unMute();
            this._ytPlayer.setVolume(Math.round(effVol * 100));
          }
        } catch (_) {}
      }
    }

    _fadeInLocalBgm(durationSec = 1.4) {
      this._clearFadeTimer();
      const effVol = this.muted ? 0 : this.masterVolume * (this.voiceDucking ? 0.20 : 1.0);
      if (effVol === 0) {
        this._applyBgmGain(0.02);
        return;
      }
      const target = this.bgmBaseGain * effVol;
      if (this.gain && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.gain.gain.cancelScheduledValues(now);
          this.gain.gain.setValueAtTime(0.001, now);
          this.gain.gain.linearRampToValueAtTime(target, now + Math.max(0.2, durationSec));
          return;
        } catch (_) {}
      }
      if (!this.mediaSrc) {
        this.audioEl.muted = false;
        this.audioEl.volume = 0.01;
        const steps = 20;
        const stepMs = Math.max(25, Math.round((durationSec * 1000) / steps));
        let cur = 0;
        this._fadeTimer = setInterval(() => {
          cur++;
          const curEff = this.muted ? 0 : this.masterVolume * (this.voiceDucking ? 0.20 : 1.0);
          const finalTarget = this.bgmBaseGain * curEff;
          this.audioEl.volume = Math.min(finalTarget, finalTarget * (cur / steps));
          if (cur >= steps || curEff === 0) this._clearFadeTimer();
        }, stepMs);
      }
    }

    _finishVoiceNote() {
      this.voiceDucking = false;
      this._applyBgmGain(0.18);
      const cb = this._voiceOnEnd;
      this._voiceOnEnd = null;
      if (cb) cb();
    }

    _ensureYouTubeApi() {
      if (window.YT && typeof window.YT.Player === "function") return Promise.resolve(window.YT);
      if (this._ytApiPromise) return this._ytApiPromise;
      this._ytApiPromise = new Promise((resolve, reject) => {
        const prevReady = window.onYouTubeIframeAPIReady;
        const timeout = setTimeout(() => reject(new Error("YouTube API timeout")), 12000);
        window.onYouTubeIframeAPIReady = () => {
          clearTimeout(timeout);
          if (typeof prevReady === "function") {
            try { prevReady(); } catch (_) {}
          }
          if (window.YT && typeof window.YT.Player === "function") resolve(window.YT);
          else reject(new Error("YouTube API unavailable"));
        };
        const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
        if (!existing) {
          const s = document.createElement("script");
          s.src = "https://www.youtube.com/iframe_api";
          s.async = true;
          s.onerror = () => {
            clearTimeout(timeout);
            this._ytApiPromise = null;
            reject(new Error("Failed to load YouTube IFrame API"));
          };
          document.head.appendChild(s);
        }
      });
      return this._ytApiPromise;
    }

    _ensureYouTubeHost() {
      if (this._ytHost && this._ytHost.isConnected) return this._ytHost;
      const host = document.createElement("div");
      host.id = "ytAudioHost";
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:fixed;left:-9999px;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;";
      const mount = document.createElement("div");
      mount.id = "ytAudioMount";
      host.appendChild(mount);
      document.body.appendChild(host);
      this._ytHost = host;
      return host;
    }

    _playAudioElementAtStart(el, startSec, onError, opts = {}) {
      if (!el) return null;
      const seq = ++this._playSeq;
      const target = clampStartSeconds(startSec);
      el.loop = target === 0;
      const applySeekAndPlay = () => {
        if (seq !== this._playSeq) return;
        try {
          if (target > 0 && (!Number.isFinite(el.duration) || target < el.duration - 0.5)) {
            el.currentTime = target;
          } else if (target === 0 && opts.resetIfZero) {
            el.currentTime = 0;
          }
        } catch (_) {}
        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch((err) => { if (typeof onError === "function") onError(err); });
        }
      };
      if (el.readyState >= 1) {
        applySeekAndPlay();
      } else {
        const onReady = () => {
          el.removeEventListener("loadedmetadata", onReady);
          el.removeEventListener("canplay", onReady);
          applySeekAndPlay();
        };
        el.addEventListener("loadedmetadata", onReady, { once: true });
        el.addEventListener("canplay", onReady, { once: true });
      }
      return null;
    }

    setMusicStart(sec, seekIfPlaying = false) {
      this.musicStart = clampStartSeconds(sec);
      if (seekIfPlaying && this.started && !this.paused) {
        this.seekToMusicStart(true);
      }
      return this.musicStart;
    }

    seekToMusicStart(autoPlay = true) {
      const start = clampStartSeconds(this.musicStart);
      if (this.musicType === "youtube" && YT_ID_RE.test(this.musicSource)) {
        this._ytNeedsSeekOnPlay = start > 0 ? start : null;
        if (this._ytPlayer && this._ytReady) {
          try {
            this._ytPlayer.seekTo(start, true);
            if (autoPlay) this._ytPlayer.playVideo();
          } catch (_) {}
        } else if (autoPlay) {
          this._ensureYouTubePlayer(this.musicSource, start, true);
        }
        return;
      }
      if (this.musicType === "url" && this.musicSource) {
        this._playAudioElementAtStart(this.remoteAudioEl, start, this._remoteErrorCb, { resetIfZero: true });
        return;
      }
      const activeTrack = TRACKS.find((t) => t.id === this.currentId);
      if (this.currentId === "custom" || (activeTrack && activeTrack.type === "file")) {
        this._playAudioElementAtStart(this.audioEl, start, null, { resetIfZero: true });
      }
    }

    _applyYouTubeAction(videoId, startSec, autoPlay) {
      if (!this._ytPlayer || !this._ytReady) return false;
      const start = clampStartSeconds(startSec);
      this._ytNeedsSeekOnPlay = autoPlay && start > 0 ? start : null;
      try {
        const ytVol = Math.round(this.masterVolume * (this.voiceDucking ? 20 : 100));
        if (this.muted || ytVol === 0) {
          this._ytPlayer.mute();
          this._ytPlayer.setVolume(0);
        } else {
          this._ytPlayer.unMute();
          this._ytPlayer.setVolume(ytVol);
        }
        const sameVideo = this._ytActiveVideoId === videoId;
        this._ytActiveVideoId = videoId;
        if (autoPlay) {
          if (sameVideo) {
            try { this._ytPlayer.seekTo(start, true); } catch (_) {}
            this._ytPlayer.playVideo();
          } else {
            this._ytPlayer.loadVideoById({ videoId, startSeconds: start });
          }
        } else {
          this._ytPlayer.cueVideoById({ videoId, startSeconds: start });
          this._ytPlaying = false;
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    _ensureYouTubePlayer(videoId, startSec, autoPlay) {
      if (!YT_ID_RE.test(String(videoId || ""))) return;
      const start = clampStartSeconds(startSec);
      this._ytPending = { videoId, startSec: start, autoPlay: Boolean(autoPlay) };

      if (this._ytPlayer && this._ytReady) {
        this._applyYouTubeAction(videoId, start, Boolean(autoPlay));
        return;
      }
      if (this._ytPlayer) return; // Still initializing; onReady will apply _ytPending

      this._ensureYouTubeApi().then((YT) => {
        if (this._ytPlayer) return;
        const host = this._ensureYouTubeHost();
        const mount = host.firstElementChild || host;
        const pending = this._ytPending || { videoId, startSec: start, autoPlay: Boolean(autoPlay) };
        this._ytActiveVideoId = pending.videoId;
        this._ytPlayer = new YT.Player(mount, {
          width: "1",
          height: "1",
          videoId: pending.videoId,
          playerVars: {
            autoplay: pending.autoPlay ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: pending.startSec,
            loop: 1,
            playlist: pending.videoId,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this._ytReady = true;
              this._applyBgmGain(0.05);
              if (this._ytPending) {
                const job = this._ytPending;
                this._ytPending = null;
                this._applyYouTubeAction(job.videoId, job.startSec, job.autoPlay);
              }
            },
            onStateChange: (ev) => {
              const st = ev && ev.data;
              if (window.YT && window.YT.PlayerState) {
                if (st === window.YT.PlayerState.PLAYING) {
                  this._ytPlaying = true;
                  if (this._ytNeedsSeekOnPlay !== null) {
                    const target = this._ytNeedsSeekOnPlay;
                    this._ytNeedsSeekOnPlay = null;
                    try {
                      const cur = typeof this._ytPlayer.getCurrentTime === "function" ? this._ytPlayer.getCurrentTime() : 0;
                      if (Math.abs(cur - target) > 1.5) {
                        this._ytPlayer.seekTo(target, true);
                      }
                    } catch (_) {}
                  }
                } else if (st === window.YT.PlayerState.PAUSED || st === window.YT.PlayerState.CUED || st === window.YT.PlayerState.UNSTARTED) {
                  this._ytPlaying = false;
                } else if (st === window.YT.PlayerState.ENDED) {
                  this._ytPlaying = false;
                  if (this.musicType === "youtube" && !this.paused) {
                    try {
                      this._ytPlayer.seekTo(this.musicStart || 0, true);
                      this._ytPlayer.playVideo();
                    } catch (_) {}
                  }
                }
              }
            },
            onError: (ev) => {
              this._ytPlaying = false;
              if (typeof this._ytErrorCb === "function") this._ytErrorCb(ev ? ev.data : -1);
            },
          },
        });
      }).catch((err) => {
        this._ytPlaying = false;
        if (typeof this._ytErrorCb === "function") this._ytErrorCb(err);
      });
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = this.muted ? 0 : (this.voiceDucking ? this.bgmDuckGain : this.bgmBaseGain);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.gain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      try {
        this.streamDest = this.ctx.createMediaStreamDestination();
        this.gain.connect(this.streamDest);
      } catch (_) {
        this.streamDest = null;
      }

      if (!this.mediaSrc) {
        try {
          this.mediaSrc = this.ctx.createMediaElementSource(this.audioEl);
          this.mediaSrc.connect(this.gain);
        } catch (_) {
          // Fall back to native element output
        }
      }
    }

    getAudioStream() {
      return this.streamDest ? this.streamDest.stream : null;
    }

    _pauseOnlineSources() {
      if (!this.remoteAudioEl.paused) this.remoteAudioEl.pause();
      if (this._ytPlayer && this._ytReady) {
        try { this._ytPlayer.pauseVideo(); } catch (_) {}
      }
      this._ytPlaying = false;
    }

    stopAll() {
      this._clearFadeTimer();
      if (!this.audioEl.paused) this.audioEl.pause();
      if (!this.voiceEl.paused) this.voiceEl.pause();
      this._pauseOnlineSources();
      if (this.synthStopper) {
        this.synthStopper();
        this.synthStopper = null;
      }
      this._stopAmbient();
    }

    getTrackLabel() {
      if ((this.musicType === "youtube" || this.musicType === "url" || this.currentId === "custom") && this.customName) {
        return this.customName;
      }
      const tr = TRACKS.find((t) => t.id === this.currentId) || TRACKS[0];
      return tr.name;
    }

    _loadLocalFileTrack(id) {
      const tr = TRACKS.find((t) => t.id === id && t.type === "file") || TRACKS[0];
      if (this._loadedFileId !== tr.id || this._srcType !== "file") {
        this.audioEl.src = tr.src;
        this._loadedFileId = tr.id;
        this._srcType = "file";
        try { this.audioEl.load(); } catch (_) {}
      }
    }

    startCurrent(onError, opts = {}) {
      this.ensureContext();
      this.started = true;
      this.paused = false;
      this.stopAll();
      const fadeIn = Boolean(opts && opts.fadeIn);
      if (this.ambientEnabled) this._startAmbient(this.ambientWorld);

      if (this.musicType === "youtube" && YT_ID_RE.test(this.musicSource)) {
        this._ensureYouTubePlayer(this.musicSource, this.musicStart, true);
        return null;
      }
      if (this.musicType === "url" && this.musicSource) {
        if (this.remoteAudioEl.src !== this.musicSource) {
          this.remoteAudioEl.src = this.musicSource;
          try { this.remoteAudioEl.load(); } catch (_) {}
        }
        this._applyBgmGain(0.05);
        return this._playAudioElementAtStart(this.remoteAudioEl, this.musicStart, onError, { resetIfZero: true });
      }

      const activeTrack = TRACKS.find((t) => t.id === this.currentId);
      if (this.currentId === "custom" || (activeTrack && activeTrack.type === "file")) {
        if (this.currentId !== "custom") {
          this._loadLocalFileTrack(activeTrack.id);
        }
        if (this.mediaSrc) {
          this.audioEl.muted = false;
          this.audioEl.volume = 1.0;
          if (fadeIn) this._fadeInLocalBgm(1.4);
          else this._applyBgmGain(0.04);
        } else {
          if (fadeIn) this._fadeInLocalBgm(1.4);
          else this._applyBgmGain(0.04);
        }
        return this._playAudioElementAtStart(this.audioEl, this.musicStart, onError, { resetIfZero: false });
      }
      if (this.currentId === "music_box") {
        if (fadeIn) this._fadeInLocalBgm(1.0);
        this.synthStopper = this._startMusicBox();
      } else if (this.currentId === "rain_piano") {
        if (fadeIn) this._fadeInLocalBgm(1.0);
        this.synthStopper = this._startRainPiano();
      } else if (this.currentId === "dark_cello") {
        if (fadeIn) this._fadeInLocalBgm(1.0);
        this.synthStopper = this._startDarkCello();
      }
      return null;
    }

    startActiveMusic(opts = {}) {
      this.ensureContext();
      if (this.musicType === "youtube" && YT_ID_RE.test(this.musicSource)) {
        this.stopAll();
        this.started = true;
        this.paused = false;
        if (this.ambientEnabled) this._startAmbient(this.ambientWorld);
        this._ensureYouTubePlayer(this.musicSource, this.musicStart, true);
        return null;
      }
      if (this.musicType === "url" && this.musicSource) {
        this.stopAll();
        this.started = true;
        this.paused = false;
        if (this.ambientEnabled) this._startAmbient(this.ambientWorld);
        if (this.remoteAudioEl.src !== this.musicSource) {
          this.remoteAudioEl.src = this.musicSource;
          try { this.remoteAudioEl.load(); } catch (_) {}
        }
        this._applyBgmGain(0.05);
        return this._playAudioElementAtStart(this.remoteAudioEl, this.musicStart, opts.onError, { resetIfZero: true });
      }
      return this.startCurrent(opts.onError, { fadeIn: Boolean(opts.fadeIn) });
    }

    setOnlineMusic(type, source, startSec = 0, opts = {}) {
      const autoPlay = opts.autoPlay !== false;
      const start = clampStartSeconds(startSec);
      this.stopAll();
      this._remoteErrorCb = null;
      this._ytErrorCb = null;

      if (type === "youtube") {
        if (!YT_ID_RE.test(String(source || ""))) return false;
        this.musicType = "youtube";
        this.musicSource = String(source);
        this.musicStart = start;
        this.currentId = "youtube";
        this.customName = opts.label || `YouTube · ${source}`;
        this._ytErrorCb = typeof opts.onError === "function" ? opts.onError : null;
        if (autoPlay) {
          this.ensureContext();
          this.started = true;
          this.paused = false;
        }
        this._ensureYouTubePlayer(this.musicSource, start, autoPlay);
        return true;
      }

      if (type === "url") {
        const clean = String(source || "").trim();
        if (!/^https:\/\//i.test(clean) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(clean)) return false;
        this.musicType = "url";
        this.musicSource = clean;
        this.musicStart = start;
        this.currentId = "url";
        this.customName = opts.label || "Audio URL";
        this._remoteErrorCb = typeof opts.onError === "function" ? opts.onError : null;
        this.remoteAudioEl.src = clean;
        try { this.remoteAudioEl.load(); } catch (_) {}
        this._applyBgmGain(0.05);
        if (autoPlay) {
          this.ensureContext();
          this.started = true;
          this.paused = false;
          this._playAudioElementAtStart(this.remoteAudioEl, start, opts.onError, { resetIfZero: true });
        }
        return true;
      }

      return false;
    }

    restoreDefaultIdle(autoPlay = true, opts = {}) {
      this._pauseOnlineSources();
      this._ytPending = null;
      this._ytErrorCb = null;
      this._remoteErrorCb = null;
      this._remotePendingSeek = null;
      this.remoteAudioEl.removeAttribute("src");
      this.musicType = "default";
      this.musicSource = "default";
      this.musicStart = 0;
      this.currentId = DEFAULT_IDLE_AUDIO_ID;
      this.customName = "";
      this._loadLocalFileTrack(DEFAULT_IDLE_AUDIO_ID);
      if (autoPlay) {
        this.startCurrent(null, { fadeIn: Boolean(opts.fadeIn) });
      }
    }

    playVoiceNote(src, opts = {}) {
      if (!src || typeof src !== "string") return false;
      const clean = src.trim();
      if (!/^(https?:\/\/|data:audio\/)/i.test(clean)) return false;
      this.ensureContext();
      if (!this.voiceEl.paused) this.voiceEl.pause();
      this.customUrl = clean;
      this.voiceEl.loop = false;
      this.voiceEl.src = clean;
      try { this.voiceEl.currentTime = 0; } catch (_) {}
      this.voiceEl.muted = this.muted;
      this.voiceEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.masterVolume));
      this.voiceDucking = true;
      this._applyBgmGain(0.10);
      this._voiceOnEnd = typeof opts.onEnd === "function" ? opts.onEnd : null;
      const playPromise = this.voiceEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err) => {
          this._finishVoiceNote();
          if (typeof opts.onError === "function") opts.onError(err);
        });
      }
      return true;
    }

    stopVoiceNote() {
      if (!this.voiceEl.paused) this.voiceEl.pause();
      try { this.voiceEl.currentTime = 0; } catch (_) {}
      this._finishVoiceNote();
    }

    isVoicePlaying() {
      return Boolean(this.voiceEl && !this.voiceEl.paused && !this.voiceEl.ended && this.voiceEl.src);
    }

    setVoiceRecordingDuck(active) {
      this.voiceDucking = Boolean(active);
      this._applyBgmGain(0.08);
    }

    loadUrl(url, label = "Voice Note URL") {
      this.customName = label;
      return this.playVoiceNote(url);
    }

    clearVoiceUrl() {
      this.stopVoiceNote();
      this.customUrl = "";
      this.voiceEl.removeAttribute("src");
    }

    selectTrack(id, autoPlay = true, opts = {}) {
      if (!TRACKS.some((t) => t.id === id)) id = DEFAULT_IDLE_AUDIO_ID;
      this._pauseOnlineSources();
      this._ytPending = null;
      this.currentId = id;
      this.musicType = id === DEFAULT_IDLE_AUDIO_ID ? "default" : "preset";
      this.musicSource = id === DEFAULT_IDLE_AUDIO_ID ? "default" : id;
      this.musicStart = 0;
      const tr = TRACKS.find((t) => t.id === id);
      if (tr && tr.type === "file") {
        this._loadLocalFileTrack(id);
      }
      if (autoPlay || this.started) {
        this.startCurrent(null, { fadeIn: Boolean(opts.fadeIn) });
      }
    }

    loadFile(file, onError, startSec = 0) {
      if (!file) return null;
      this.ensureContext();
      this.stopAll();
      this._ytPending = null;
      this.paused = false;
      if (this.muted) {
        this.muted = false;
        this._applyBgmGain(0.02);
      }
      const prevUrl = this.objectUrl;
      const url = URL.createObjectURL(file);
      this.objectUrl = url;
      this._srcType = "custom";
      this._loadedFileId = "custom";
      this.currentId = "custom";
      this.musicType = "custom";
      this.musicSource = "custom";
      this.musicStart = clampStartSeconds(startSec);
      this.customName = file.name || "Lagu Pilihan";
      this.audioEl.src = url;
      if (prevUrl && prevUrl !== url) {
        try { URL.revokeObjectURL(prevUrl); } catch (_) {}
      }
      try { this.audioEl.load(); } catch (_) {}
      if (this.mediaSrc) {
        this.audioEl.muted = false;
        this.audioEl.volume = 1.0;
      }
      this._applyBgmGain(0.02);
      this.started = true;
      return this._playAudioElementAtStart(this.audioEl, this.musicStart, onError, { resetIfZero: true });
    }

    toggleMute() {
      this.muted = !this.muted;
      this._clearFadeTimer();
      this._applyBgmGain(0.04);
      this.voiceEl.muted = this.muted;
      this.voiceEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.masterVolume));
      return this.muted;
    }

    setPaused(isPaused) {
      this.paused = isPaused;
      if (!this.started) {
        if (isPaused && !this.voiceEl.paused) this.voiceEl.pause();
        return;
      }
      if (isPaused) {
        this.stopAll();
      } else {
        this.voiceDucking = false;
        this._applyBgmGain(0.12);
        if (this.musicType === "youtube" && this._ytPlayer && this._ytReady) {
          if (this.ambientEnabled) this._startAmbient(this.ambientWorld);
          try { this._ytPlayer.playVideo(); } catch (_) {}
        } else if (this.musicType === "url" && this.remoteAudioEl.src) {
          if (this.ambientEnabled) this._startAmbient(this.ambientWorld);
          const p = this.remoteAudioEl.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else {
          this.startCurrent();
        }
      }
    }

    update(dt) {
      const onlineActive = (
        (this.musicType === "youtube" && this._ytPlaying) ||
        (this.musicType === "url" && !this.remoteAudioEl.paused && !this.remoteAudioEl.ended)
      ) && !this.muted && !this.paused;
      const voiceOnlyActive = this.isVoicePlaying() && !this.muted && (!this.started || this.paused);

      if (onlineActive || voiceOnlyActive) {
        this.vizTime += dt;
        const pulse = 0.28 + 0.24 * Math.sin(this.vizTime * 3.1) * Math.cos(this.vizTime * 1.4);
        this.beatPulse += (Math.max(0.08, pulse) - this.beatPulse) * Math.min(1, dt * 8);
        for (let i = 0; i < this.numBars; i++) {
          const u = i / this.numBars;
          const wave = 0.22 + 0.42 * (0.5 + 0.5 * Math.sin(this.vizTime * (2.6 + u * 2.2) + i * 0.55)) * (1 - Math.abs(u - 0.35) * 0.85);
          this.bars[i] += (wave - this.bars[i]) * Math.min(1, dt * 10);
        }
        return;
      }

      const active = this.started && !this.paused && !this.muted && this.analyser && this.freqData;
      if (!active) {
        const decay = Math.max(0, 1 - dt * 6.0);
        for (let i = 0; i < this.numBars; i++) this.bars[i] *= decay;
        this.beatPulse *= Math.max(0, 1 - dt * 5.0);
        return;
      }
      this.analyser.getByteFrequencyData(this.freqData);
      let bass = 0;
      for (let i = 0; i < 6; i++) bass += this.freqData[i];
      bass /= 6 * 255;
      this.beatPulse += (bass - this.beatPulse) * Math.min(1, dt * 10);

      for (let i = 0; i < this.numBars; i++) {
        const bin = Math.min(this.freqData.length - 1, Math.floor((i / this.numBars) * this.freqData.length * 0.72));
        const target = this.freqData[bin] / 255;
        this.bars[i] += (target - this.bars[i]) * Math.min(1, dt * 14);
      }
    }

    // ---- Built-in Web Audio Synth 1: Velvet Music Box ----
    _startMusicBox() {
      if (!this.ctx || !this.gain) return null;
      const ctx = this.ctx;
      const notes = [62, 65, 69, 74, 72, 69, 65, 69, 60, 64, 67, 72, 69, 67, 64, 60, 58, 62, 65, 70, 69, 65, 62, 58, 57, 61, 64, 69, 67, 64, 61, 57];
      let step = 0;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.34;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600;
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(this.gain);

      const timer = setInterval(() => {
        if (!this.ctx || this.paused) return;
        const t = ctx.currentTime;
        const hz = midiToHz(notes[step % notes.length]);
        step++;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = hz;
        over.type = "triangle";
        over.frequency.value = hz * 3.0;
        const og = ctx.createGain();
        og.gain.value = 0.14;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
        osc.connect(env);
        over.connect(og);
        og.connect(env);
        env.connect(this.gain);
        env.connect(delay);
        osc.start(t);
        over.start(t);
        osc.stop(t + 1.9);
        over.stop(t + 1.9);
      }, 390);

      return () => {
        clearInterval(timer);
        delay.disconnect();
        lp.disconnect();
        fb.disconnect();
      };
    }

    // ---- Built-in Web Audio Synth 2: Midnight Rain & Piano ----
    _startRainPiano() {
      if (!this.ctx || !this.gain) return null;
      const ctx = this.ctx;
      const bufLen = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.03) * 0.55;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1100;
      bp.Q.value = 0.55;
      const rg = ctx.createGain();
      rg.gain.value = 0.13;
      noise.connect(bp);
      bp.connect(rg);
      rg.connect(this.gain);
      noise.start();

      const chords = [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]];
      let idx = 0;
      const playChord = () => {
        if (!this.ctx || this.paused) return;
        const t = ctx.currentTime;
        const ch = chords[idx++ % chords.length];
        ch.forEach((m, i) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const env = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = midiToHz(m);
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(1400, t + i * 0.07);
          lp.frequency.exponentialRampToValueAtTime(320, t + 3.2);
          env.gain.setValueAtTime(0.0001, t + i * 0.07);
          env.gain.linearRampToValueAtTime(0.075, t + i * 0.07 + 0.09);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
          osc.connect(lp);
          lp.connect(env);
          env.connect(this.gain);
          osc.start(t + i * 0.07);
          osc.stop(t + 3.9);
        });
      };
      playChord();
      const timer = setInterval(playChord, 3800);

      return () => {
        clearInterval(timer);
        try { noise.stop(); } catch (_) {}
        noise.disconnect();
        bp.disconnect();
        rg.disconnect();
      };
    }

    // ---- Web Audio Procedural Wax Seal SFX & World-Adaptive Ambient Soundscape ----
    playWaxSealSfx() {
      this.ensureContext();
      if (!this.ctx || !this.gain || this.muted) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      try {
        // 1. Soft paper unfold swoosh (bandpass noise burst ~260ms)
        const bufLen = Math.floor(ctx.sampleRate * 0.28);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(900, now);
        bp.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
        bp.Q.value = 1.2;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.14, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        noise.connect(bp); bp.connect(ng); ng.connect(this.gain);
        noise.start(now); noise.stop(now + 0.28);

        // 2. Warm golden wax-seal chime chord (D5, A5, F#6)
        [587.33, 880.0, 1479.98].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const eg = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + 0.05 + idx * 0.045);
          eg.gain.setValueAtTime(0.0001, now + 0.05 + idx * 0.045);
          eg.gain.linearRampToValueAtTime(0.07 - idx * 0.015, now + 0.08 + idx * 0.045);
          eg.gain.exponentialRampToValueAtTime(0.0001, now + 1.15 + idx * 0.12);
          osc.connect(eg); eg.connect(this.gain);
          osc.start(now + 0.05 + idx * 0.045);
          osc.stop(now + 1.35 + idx * 0.12);
        });
      } catch (_) {}
    }

    isAmbientEnabled() {
      return Boolean(this.ambientEnabled);
    }

    _stopAmbient() {
      if (this._ambientStopper) {
        try { this._ambientStopper(); } catch (_) {}
        this._ambientStopper = null;
      }
    }

    _startAmbient(world) {
      this._stopAmbient();
      if (!this.ambientEnabled || this.paused) return;
      this.ensureContext();
      if (!this.ctx || !this.gain) return;
      const ctx = this.ctx;
      const w = world === "land" || world === "underwater" ? world : "sky";
      const bufLen = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.032;
        b1 = 0.980 * b1 + white * 0.038;
        b2 = 0.920 * b2 + white * 0.052;
        data[i] = (b0 + b1 + b2) * 0.45;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      const ng = ctx.createGain();
      if (w === "underwater") {
        filter.type = "lowpass";
        filter.frequency.value = 320;
        filter.Q.value = 2.1;
        ng.gain.value = 0.16;
      } else if (w === "land") {
        filter.type = "bandpass";
        filter.frequency.value = 760;
        filter.Q.value = 0.8;
        ng.gain.value = 0.09;
      } else {
        filter.type = "bandpass";
        filter.frequency.value = 460;
        filter.Q.value = 0.9;
        ng.gain.value = 0.10;
      }
      noise.connect(filter); filter.connect(ng); ng.connect(this.gain);
      noise.start();

      const timer = setInterval(() => {
        if (!this.ctx || this.paused || this.muted || !this.ambientEnabled) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const eg = ctx.createGain();
        if (w === "underwater") {
          osc.type = "sine";
          const f0 = 280 + Math.random() * 260;
          osc.frequency.setValueAtTime(f0, t);
          osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + 0.24);
          eg.gain.setValueAtTime(0.0001, t);
          eg.gain.linearRampToValueAtTime(0.04, t + 0.04);
          eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(eg); eg.connect(this.gain);
          osc.start(t); osc.stop(t + 0.3);
        } else if (w === "land") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(2200 + Math.random() * 900, t);
          eg.gain.setValueAtTime(0.0001, t);
          eg.gain.linearRampToValueAtTime(0.012, t + 0.02);
          eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          osc.connect(eg); eg.connect(this.gain);
          osc.start(t); osc.stop(t + 0.2);
        } else {
          const notes = [1046.5, 1174.66, 1318.5, 1567.98];
          osc.type = "sine";
          osc.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], t);
          eg.gain.setValueAtTime(0.0001, t);
          eg.gain.linearRampToValueAtTime(0.026, t + 0.03);
          eg.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
          osc.connect(eg); eg.connect(this.gain);
          osc.start(t); osc.stop(t + 1.9);
        }
      }, w === "underwater" ? 2100 : (w === "land" ? 1600 : 2800));

      this._ambientStopper = () => {
        clearInterval(timer);
        try { noise.stop(); } catch (_) {}
        try { noise.disconnect(); filter.disconnect(); ng.disconnect(); } catch (_) {}
      };
    }

    setAmbientSoundscape(enabled, world) {
      this.ambientEnabled = Boolean(enabled);
      if (world) this.ambientWorld = world === "land" || world === "underwater" ? world : "sky";
      try { localStorage.setItem("fo_ambient_on", this.ambientEnabled ? "1" : "0"); } catch (_) {}
      if (this.ambientEnabled && !this.paused) this._startAmbient(this.ambientWorld);
      else this._stopAmbient();
      return this.ambientEnabled;
    }

    setAmbientWorld(world) {
      const next = world === "land" || world === "underwater" ? world : "sky";
      if (next === this.ambientWorld && this._ambientStopper) return;
      this.ambientWorld = next;
      if (this.ambientEnabled && !this.paused) this._startAmbient(next);
    }

    // ---- Built-in Web Audio Synth 3: Dark Cello Ambience ----
    _startDarkCello() {
      if (!this.ctx || !this.gain) return null;
      const ctx = this.ctx;
      const roots = [38, 34, 36, 33];
      let idx = 0;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc5 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      osc5.type = "triangle";
      osc2.detune.value = 6.5;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 340;
      lp.Q.value = 1.8;

      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.22;
      lg.gain.value = 110;
      lfo.connect(lg);
      lg.connect(lp.frequency);

      const mg = ctx.createGain();
      mg.gain.value = 0.0001;
      mg.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 1.4);

      osc1.connect(lp);
      osc2.connect(lp);
      osc5.connect(lp);
      lp.connect(mg);
      mg.connect(this.gain);

      const setRoot = () => {
        const t = ctx.currentTime;
        const r = midiToHz(roots[idx++ % roots.length]);
        osc1.frequency.setTargetAtTime(r, t, 0.8);
        osc2.frequency.setTargetAtTime(r * 2.0, t, 0.8);
        osc5.frequency.setTargetAtTime(r * 1.5, t, 0.8);
      };
      setRoot();
      osc1.start();
      osc2.start();
      osc5.start();
      lfo.start();
      const timer = setInterval(setRoot, 5200);

      return () => {
        clearInterval(timer);
        try { osc1.stop(); osc2.stop(); osc5.stop(); lfo.stop(); } catch (_) {}
        mg.disconnect();
        lp.disconnect();
      };
    }
  }

  window.AudioStudio = {
    DEFAULT_IDLE_AUDIO_ID,
    DEFAULT_IDLE_AUDIO_SRC,
    TRACKS,
    parseOnlineMusicInput,
    AudioStudio,
  };
})();
