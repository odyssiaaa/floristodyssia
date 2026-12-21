/**
 * AudioStudio — Default MP3 + 3 Procedural Web Audio Synths + Custom File Upload
 * All sources share a single GainNode -> AnalyserNode (fftSize=128) for live visualization.
 */
(() => {
  "use strict";

  const TRACKS = [
    {
      id: "unethical",
      name: "Faouzia — UNETHICAL",
      subtitle: "Default Vocal Track (MP3)",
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

  class AudioStudio {
    constructor() {
      this.tracks = TRACKS;
      this.currentId = "unethical";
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
      this.audioEl.src = TRACKS[0].src;
      this._srcType = "default";
      this.mediaSrc = null;
      this.objectUrl = null;

      // CORS-safe standalone audio element for Voice Note / short audio overlay (with BGM ducking)
      this.voiceEl = new Audio();
      this.voiceEl.loop = false;
      this.voiceEl.preload = "none";
      this.voiceEl.playsInline = true;
      this.customUrl = "";
      this.vizTime = 0;

      this.bgmBaseGain = 0.72;
      this.bgmDuckGain = 0.16;
      this.voiceDucking = false;
      this._voiceOnEnd = null;
      this.voiceEl.addEventListener("ended", () => this._finishVoiceNote());
      this.voiceEl.addEventListener("error", () => this._finishVoiceNote());

      this.synthStopper = null;
      this.numBars = 28;
      this.bars = new Float32Array(this.numBars);
      this.beatPulse = 0;
    }

    _applyBgmGain(tc = 0.08) {
      if (this.gain && this.ctx) {
        const target = this.muted ? 0 : (this.voiceDucking ? this.bgmDuckGain : this.bgmBaseGain);
        this.gain.gain.setTargetAtTime(target, this.ctx.currentTime, tc);
      }
    }

    _finishVoiceNote() {
      this.voiceDucking = false;
      this._applyBgmGain(0.18);
      const cb = this._voiceOnEnd;
      this._voiceOnEnd = null;
      if (cb) cb();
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

      // Parallel MediaStream output for 9:16 Video Recorder audio capture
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
          // Already connected or unsupported — fall back to native element output
        }
      }
    }

    getAudioStream() {
      return this.streamDest ? this.streamDest.stream : null;
    }

    stopAll() {
      if (!this.audioEl.paused) this.audioEl.pause();
      if (!this.voiceEl.paused) this.voiceEl.pause();
      if (this.synthStopper) {
        this.synthStopper();
        this.synthStopper = null;
      }
    }

    getTrackLabel() {
      if ((this.currentId === "custom" || this.currentId === "url") && this.customName) return this.customName;
      const tr = TRACKS.find((t) => t.id === this.currentId) || TRACKS[0];
      return tr.name;
    }

    startCurrent(onError) {
      this.ensureContext();
      this.started = true;
      this.paused = false;
      this.stopAll();
      if (this.currentId === "url" && this.customUrl) {
        if (this.voiceEl.src !== this.customUrl) this.voiceEl.src = this.customUrl;
        this.voiceEl.muted = this.muted;
        this.voiceEl.volume = this.muted ? 0 : 0.82;
        const p = this.voiceEl.play();
        if (p && typeof p.catch === "function") p.catch((err) => { if (onError) onError(err); });
        return p;
      } else if (this.currentId === "custom" || this.currentId === "unethical") {
        if (this.currentId === "unethical" && this._srcType !== "default") {
          this.audioEl.src = TRACKS[0].src;
          this._srcType = "default";
          try { this.audioEl.load(); } catch (_) {}
        }
        if (this.mediaSrc) {
          this.audioEl.muted = false;
          this.audioEl.volume = 1.0;
          this._applyBgmGain(0.02);
        } else {
          this.audioEl.muted = this.muted;
          this.audioEl.volume = this.muted ? 0 : this.bgmBaseGain;
        }
        const p = this.audioEl.play();
        if (p && typeof p.catch === "function") p.catch((err) => { if (onError) onError(err); });
        return p;
      } else if (this.currentId === "music_box") {
        this.synthStopper = this._startMusicBox();
      } else if (this.currentId === "rain_piano") {
        this.synthStopper = this._startRainPiano();
      } else if (this.currentId === "dark_cello") {
        this.synthStopper = this._startDarkCello();
      }
      return null;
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
      this.voiceEl.volume = this.muted ? 0 : 1.0;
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
      if (this.currentId === "url") {
        this.currentId = "unethical";
        this.customName = "";
      }
    }

    selectTrack(id, autoPlay = true) {
      if (!TRACKS.some((t) => t.id === id)) id = "unethical";
      this.currentId = id;
      if (id === "unethical" && this._srcType !== "default") {
        this.audioEl.src = TRACKS[0].src;
        this._srcType = "default";
        try { this.audioEl.load(); } catch (_) {}
      }
      if (autoPlay || this.started) {
        this.startCurrent();
      }
    }

    loadFile(file, onError) {
      if (!file) return null;
      this.ensureContext();
      this.stopAll();
      this.paused = false;
      if (this.muted) {
        this.muted = false;
        this._applyBgmGain(0.02);
      }
      const prevUrl = this.objectUrl;
      const url = URL.createObjectURL(file);
      this.objectUrl = url;
      this._srcType = "custom";
      this.currentId = "custom";
      this.customName = file.name || "Lagu Pilihan";
      this.audioEl.src = url;
      if (prevUrl && prevUrl !== url) {
        try { URL.revokeObjectURL(prevUrl); } catch (_) {}
      }
      try { this.audioEl.load(); } catch (_) {}
      try { this.audioEl.currentTime = 0; } catch (_) {}
      if (this.mediaSrc) {
        this.audioEl.muted = false;
        this.audioEl.volume = 1.0;
        this._applyBgmGain(0.02);
      } else {
        this.audioEl.muted = false;
        this.audioEl.volume = this.bgmBaseGain;
      }
      this.started = true;
      const p = this.audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch((err) => {
          if (typeof onError === "function") onError(err);
        });
      }
      return p;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._applyBgmGain(0.04);
      if (!this.mediaSrc) {
        this.audioEl.muted = this.muted;
        this.audioEl.volume = this.muted ? 0 : this.bgmBaseGain;
      }
      this.voiceEl.muted = this.muted;
      this.voiceEl.volume = this.muted ? 0 : 1.0;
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
        this.startCurrent();
      }
    }

    update(dt) {
      if (this.isVoicePlaying() && !this.muted && (!this.started || this.paused || this.currentId === "url")) {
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
      // Soft pink-ish rain bed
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

      // Warm dark minor-7th felt piano chords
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

    // ---- Built-in Web Audio Synth 3: Dark Cello Ambience ----
    _startDarkCello() {
      if (!this.ctx || !this.gain) return null;
      const ctx = this.ctx;
      const roots = [38, 34, 36, 33]; // D2, Bb1, C2, A1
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
    TRACKS,
    AudioStudio,
  };
})();
