(function (global) {
  "use strict";

  /* ==========================================================================
     Persona 3 Reload — Audio Engine (BGM Player + Procedural Web Audio SFX)
     - BGM: "Color Your Night" (default OFF, zero initial download until toggled)
     - Smooth rAF volume fade-in / fade-out, 60fps progress bar, scrubbable seek
     - Procedural P3R crystal/water/prism UI SFX via Web Audio API (zero latency)
     - Clean lifecycle across tab visibility, external transitions, and bfcache
     ========================================================================== */

  const BGM_SRC = "assets/audio/color-your-night.mp3";
  const FALLBACK_DURATION_SEC = 227; // 03:47
  const TARGET_BGM_VOLUME = 0.15;
  const MASTER_SFX_GAIN = 0.62;

  let audioEl = null;
  let audioCtx = null;
  let sfxMasterGain = null;
  let noiseBuffer = null;

  let isBgmOn = false;
  let isSfxEnabled = false;
  let sfxUserOverride = null; // null = coupled with BGM switch, boolean = explicit user choice
  let isScrubbing = false;
  let isBuffering = false;
  let wasPlayingBeforeHidden = false;
  let isDuckedForNav = false;
  let isInitialized = false;

  let pendingSeekTime = null;
  let scrubFraction = 0;
  let progressRafId = 0;
  let fadeRafId = 0;

  const lastSfxAt = Object.create(null);

  /* ==========================================================================
     Helpers
     ========================================================================== */
  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getDuration() {
    if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
      return audioEl.duration;
    }
    return FALLBACK_DURATION_SEC;
  }

  function getCurrentTime() {
    if (isScrubbing) {
      return scrubFraction * getDuration();
    }
    if (pendingSeekTime !== null) {
      return pendingSeekTime;
    }
    if (audioEl && Number.isFinite(audioEl.currentTime)) {
      return audioEl.currentTime;
    }
    return 0;
  }

  function getDom() {
    const dock = document.getElementById("p3r-audio-dock");
    if (!dock) return null;
    return {
      dock,
      switchBtn: dock.querySelector(".p3r-audio-switch"),
      switchStateEl: dock.querySelector(".p3r-audio-switch-state span"),
      statusEl: dock.querySelector(".p3r-audio-status"),
      sfxBtn: dock.querySelector(".p3r-audio-sfx-btn"),
      seekEl: dock.querySelector(".p3r-audio-seek"),
      bufferedEl: dock.querySelector(".p3r-audio-buffered"),
      fillEl: dock.querySelector(".p3r-audio-fill"),
      thumbEl: dock.querySelector(".p3r-audio-thumb"),
      currentTimeEl: dock.querySelector(".p3r-audio-time-current"),
      totalTimeEl: dock.querySelector(".p3r-audio-time-total"),
    };
  }

  /* ==========================================================================
     Web Audio Procedural Persona 3 Reload SFX Synthesizer
     ========================================================================== */
  function ensureAudioContext() {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;

        sfxMasterGain = audioCtx.createGain();
        sfxMasterGain.gain.value = MASTER_SFX_GAIN;

        sfxMasterGain.connect(compressor);
        compressor.connect(audioCtx.destination);
      } catch (_) {
        audioCtx = null;
        return null;
      }
    }

    if (audioCtx.state === "suspended") {
      try {
        const res = audioCtx.resume();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {
        // Ignore resume errors outside gesture
      }
    }

    return audioCtx;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
      return noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
  }

  function playTone(ctx, opts) {
    const now = opts.startTime;
    const dur = Math.max(0.015, opts.duration || 0.08);
    const attack = Math.min(dur * 0.4, opts.attack || 0.004);
    const peak = Math.max(0.0002, opts.gain || 0.14);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freqStart, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (opts.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType || "lowpass";
      filter.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterQ) filter.Q.value = opts.filterQ;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(sfxMasterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFilteredNoise(ctx, opts) {
    const now = opts.startTime;
    const dur = Math.max(0.015, opts.duration || 0.12);
    const attack = Math.min(dur * 0.45, opts.attack || 0.01);
    const peak = Math.max(0.0002, opts.gain || 0.09);

    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || "bandpass";
    filter.Q.value = opts.Q || 2.4;
    filter.frequency.setValueAtTime(opts.freqStart || 1800, now);
    if (opts.freqMid) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(60, opts.freqMid),
        now + dur * (opts.midRatio || 0.45)
      );
    }
    if (opts.freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.freqEnd), now + dur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxMasterGain);

    src.start(now);
    src.stop(now + dur + 0.03);
  }

  const SFX_COOLDOWN_MS = {
    menuHover: 42,
    cardStep: 55,
    seekTick: 60,
    menuConfirm: 90,
    detailOpen: 90,
    back: 90,
    powerOn: 120,
    powerOff: 120,
    sfxToggle: 90,
    transitionOcean: 300,
    transitionPrism: 300,
    transitionLink: 300,
  };

  function synthesizeSfx(name, ctx) {
    const t = ctx.currentTime + 0.002;

    switch (name) {
      case "powerOn": {
        // Crystalline Sea-of-Souls chime chord (E5 -> B5 -> F#6)
        const notes = [659.25, 987.77, 1479.98];
        notes.forEach((freq, idx) => {
          const st = t + idx * 0.048;
          playTone(ctx, {
            startTime: st,
            duration: 0.28 - idx * 0.03,
            attack: 0.005,
            type: "sine",
            freqStart: freq,
            gain: 0.14 - idx * 0.02,
          });
          playTone(ctx, {
            startTime: st,
            duration: 0.14,
            attack: 0.004,
            type: "triangle",
            freqStart: freq * 2,
            gain: 0.035,
            filterFreq: 5200,
          });
        });
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.18,
          attack: 0.02,
          filterType: "bandpass",
          Q: 3.2,
          freqStart: 1200,
          freqEnd: 4600,
          gain: 0.045,
        });
        break;
      }

      case "powerOff": {
        // Gentle downward water-glass retreat
        playTone(ctx, {
          startTime: t,
          duration: 0.12,
          attack: 0.004,
          type: "sine",
          freqStart: 987.77,
          freqEnd: 622.25,
          gain: 0.11,
        });
        playTone(ctx, {
          startTime: t + 0.035,
          duration: 0.14,
          attack: 0.005,
          type: "triangle",
          freqStart: 659.25,
          freqEnd: 440,
          gain: 0.06,
          filterFreq: 2400,
        });
        break;
      }

      case "sfxToggle": {
        playTone(ctx, {
          startTime: t,
          duration: 0.075,
          attack: 0.003,
          type: "triangle",
          freqStart: 1174.66,
          freqEnd: 1760,
          gain: 0.1,
          filterFreq: 4800,
        });
        break;
      }

      case "menuHover": {
        // Crisp P3R pause-menu pointer glass droplet tick
        playTone(ctx, {
          startTime: t,
          duration: 0.048,
          attack: 0.002,
          type: "triangle",
          freqStart: 1020,
          freqEnd: 1640,
          gain: 0.1,
          filterFreq: 4400,
        });
        playTone(ctx, {
          startTime: t + 0.004,
          duration: 0.04,
          attack: 0.002,
          type: "sine",
          freqStart: 2040,
          freqEnd: 2420,
          gain: 0.038,
        });
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.018,
          attack: 0.002,
          filterType: "highpass",
          Q: 1.2,
          freqStart: 5600,
          gain: 0.032,
        });
        break;
      }

      case "menuConfirm": {
        // Decisive two-stage P3R wedge slash & crystal confirm
        playTone(ctx, {
          startTime: t,
          duration: 0.06,
          attack: 0.002,
          type: "sine",
          freqStart: 210,
          freqEnd: 92,
          gain: 0.14,
        });
        playTone(ctx, {
          startTime: t,
          duration: 0.11,
          attack: 0.003,
          type: "triangle",
          freqStart: 880,
          freqEnd: 1318.5,
          gain: 0.13,
          filterFreq: 4600,
        });
        playTone(ctx, {
          startTime: t + 0.042,
          duration: 0.19,
          attack: 0.003,
          type: "sine",
          freqStart: 1318.51,
          freqEnd: 1760,
          gain: 0.12,
        });
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.055,
          attack: 0.003,
          filterType: "bandpass",
          Q: 2.2,
          freqStart: 2400,
          freqEnd: 6200,
          gain: 0.055,
        });
        break;
      }

      case "detailOpen": {
        // Sleek crystal sheet unfold
        playTone(ctx, {
          startTime: t,
          duration: 0.12,
          attack: 0.004,
          type: "sine",
          freqStart: 783.99,
          freqEnd: 1174.66,
          gain: 0.11,
        });
        playTone(ctx, {
          startTime: t + 0.038,
          duration: 0.18,
          attack: 0.004,
          type: "triangle",
          freqStart: 1567.98,
          freqEnd: 1567.98,
          gain: 0.065,
          filterFreq: 4200,
        });
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.09,
          attack: 0.01,
          filterType: "bandpass",
          Q: 2.8,
          freqStart: 1800,
          freqEnd: 4600,
          gain: 0.04,
        });
        break;
      }

      case "cardStep": {
        // Nimble S.E.E.S. gallery card glide tick
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.052,
          attack: 0.004,
          filterType: "bandpass",
          Q: 3.0,
          freqStart: 2200,
          freqEnd: 4400,
          gain: 0.045,
        });
        playTone(ctx, {
          startTime: t + 0.004,
          duration: 0.048,
          attack: 0.003,
          type: "sine",
          freqStart: 1180,
          freqEnd: 1480,
          gain: 0.078,
        });
        break;
      }

      case "back": {
        // Clean descending crystal retreat
        playTone(ctx, {
          startTime: t,
          duration: 0.085,
          attack: 0.003,
          type: "triangle",
          freqStart: 1244.5,
          freqEnd: 880,
          gain: 0.095,
          filterFreq: 3200,
        });
        playTone(ctx, {
          startTime: t + 0.036,
          duration: 0.12,
          attack: 0.004,
          type: "sine",
          freqStart: 880,
          freqEnd: 587.33,
          gain: 0.09,
        });
        break;
      }

      case "seekTick": {
        playTone(ctx, {
          startTime: t,
          duration: 0.032,
          attack: 0.002,
          type: "sine",
          freqStart: 1320,
          freqEnd: 1580,
          gain: 0.055,
        });
        break;
      }

      case "transitionOcean": {
        // Blog Ocean Splash Cut-In: punchy slash + surging water wave + bubble chime
        playTone(ctx, {
          startTime: t,
          duration: 0.09,
          attack: 0.002,
          type: "sine",
          freqStart: 240,
          freqEnd: 72,
          gain: 0.18,
        });
        playFilteredNoise(ctx, {
          startTime: t + 0.02,
          duration: 0.72,
          attack: 0.06,
          filterType: "bandpass",
          Q: 1.6,
          freqStart: 360,
          freqMid: 1900,
          midRatio: 0.36,
          freqEnd: 460,
          gain: 0.13,
        });
        const bubbles = [493.88, 659.25, 739.99, 987.77, 1318.51];
        bubbles.forEach((freq, idx) => {
          playTone(ctx, {
            startTime: t + 0.07 + idx * 0.062,
            duration: 0.26,
            attack: 0.006,
            type: "sine",
            freqStart: freq,
            freqEnd: freq * 1.03,
            gain: 0.095 - idx * 0.01,
          });
        });
        break;
      }

      case "transitionPrism": {
        // Projects -> GitHub Prism Fracture: crisp glass shatter sparkles + crystalline swell
        playFilteredNoise(ctx, {
          startTime: t,
          duration: 0.14,
          attack: 0.002,
          filterType: "highpass",
          Q: 1.5,
          freqStart: 4200,
          freqEnd: 2600,
          gain: 0.1,
        });
        const shards = [2217.46, 2959.96, 3520.0, 2637.02, 4186.01, 3135.96];
        shards.forEach((freq, idx) => {
          playTone(ctx, {
            startTime: t + idx * 0.036,
            duration: 0.22,
            attack: 0.002,
            type: idx % 2 === 0 ? "triangle" : "sine",
            freqStart: freq,
            freqEnd: freq * 0.96,
            gain: 0.065,
            filterFreq: 7200,
          });
        });
        playTone(ctx, {
          startTime: t + 0.05,
          duration: 0.42,
          attack: 0.03,
          type: "sine",
          freqStart: 587.33,
          freqEnd: 880,
          gain: 0.1,
        });
        break;
      }

      case "transitionLink": {
        // Links -> Social Link / Arcana shimmer flourish (Dmaj9 ascending harp)
        const arcanaNotes = [587.33, 739.99, 880.0, 1108.73, 1318.51];
        arcanaNotes.forEach((freq, idx) => {
          const st = t + idx * 0.056;
          playTone(ctx, {
            startTime: st,
            duration: 0.34,
            attack: 0.005,
            type: "sine",
            freqStart: freq,
            gain: 0.1 - idx * 0.008,
          });
          playTone(ctx, {
            startTime: st,
            duration: 0.16,
            attack: 0.004,
            type: "triangle",
            freqStart: freq * 2,
            gain: 0.028,
            filterFreq: 6000,
          });
        });
        playFilteredNoise(ctx, {
          startTime: t + 0.03,
          duration: 0.36,
          attack: 0.04,
          filterType: "bandpass",
          Q: 2.6,
          freqStart: 1400,
          freqEnd: 4800,
          gain: 0.05,
        });
        break;
      }

      default:
        break;
    }
  }

  function playSfx(name, options) {
    const force = Boolean(options && options.force);
    if (!force && !isSfxEnabled) return;

    const nowMs = performance.now();
    const cooldown = SFX_COOLDOWN_MS[name] || 40;
    if (lastSfxAt[name] && nowMs - lastSfxAt[name] < cooldown) {
      return;
    }
    lastSfxAt[name] = nowMs;

    const ctx = ensureAudioContext();
    if (!ctx) return;

    // Never fire stale queued sounds if browser hasn't unlocked AudioContext yet
    if (ctx.state !== "running") {
      if (!force) return;
      try {
        const res = ctx.resume();
        if (res && typeof res.then === "function") {
          res
            .then(() => {
              if (ctx.state === "running") {
                synthesizeSfx(name, ctx);
              }
            })
            .catch(() => {});
        }
      } catch (_) {
        // Ignore resume failure
      }
      return;
    }

    try {
      synthesizeSfx(name, ctx);
    } catch (_) {
      // Fail silently if Web Audio graph is unavailable
    }
  }

  /* ==========================================================================
     BGM Volume Ramp & Progress Sync
     ========================================================================== */
  function cancelVolumeFade() {
    if (fadeRafId) {
      global.cancelAnimationFrame(fadeRafId);
      fadeRafId = 0;
    }
  }

  function rampBgmVolume(targetVol, durationMs, onComplete) {
    cancelVolumeFade();
    if (!audioEl) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const startVol = clamp(audioEl.volume, 0, 1);
    const endVol = clamp(targetVol, 0, 1);

    if (durationMs <= 16 || Math.abs(endVol - startVol) < 0.005) {
      audioEl.volume = endVol;
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const startAt = performance.now();

    function step(now) {
      const progress = clamp((now - startAt) / durationMs, 0, 1);
      // Smooth ease-out curve for natural perceived loudness transition
      const eased = 1 - Math.pow(1 - progress, 2);
      if (audioEl) {
        audioEl.volume = clamp(startVol + (endVol - startVol) * eased, 0, 1);
      }

      if (progress < 1) {
        fadeRafId = global.requestAnimationFrame(step);
      } else {
        fadeRafId = 0;
        if (audioEl) audioEl.volume = endVol;
        if (typeof onComplete === "function") onComplete();
      }
    }

    fadeRafId = global.requestAnimationFrame(step);
  }

  function updateBufferedVisual() {
    const dom = getDom();
    if (!dom || !dom.bufferedEl || !audioEl) return;
    const duration = getDuration();
    if (!duration || !audioEl.buffered || audioEl.buffered.length === 0) {
      dom.bufferedEl.style.transform = "scaleX(0)";
      return;
    }
    try {
      const end = audioEl.buffered.end(audioEl.buffered.length - 1);
      const ratio = clamp(end / duration, 0, 1);
      dom.bufferedEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    } catch (_) {
      // Ignore transient buffered range exceptions
    }
  }

  function updateProgressVisual() {
    const dom = getDom();
    if (!dom) return;

    const duration = getDuration();
    const current = clamp(getCurrentTime(), 0, duration);
    const ratio = duration > 0 ? clamp(current / duration, 0, 1) : 0;

    if (dom.fillEl) {
      dom.fillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (dom.thumbEl) {
      dom.thumbEl.style.left = `${(ratio * 100).toFixed(3)}%`;
    }
    if (dom.currentTimeEl) {
      dom.currentTimeEl.textContent = formatTime(current);
    }
    if (dom.totalTimeEl) {
      dom.totalTimeEl.textContent = formatTime(duration);
    }
    if (dom.seekEl) {
      dom.seekEl.setAttribute("aria-valuemax", String(Math.round(duration)));
      dom.seekEl.setAttribute("aria-valuenow", String(Math.round(current)));
      dom.seekEl.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
    }
  }

  function stopProgressLoop() {
    if (progressRafId) {
      global.cancelAnimationFrame(progressRafId);
      progressRafId = 0;
    }
  }

  function startProgressLoop() {
    stopProgressLoop();
    function tick() {
      updateProgressVisual();
      if (isBgmOn && audioEl && !audioEl.paused) {
        progressRafId = global.requestAnimationFrame(tick);
      } else {
        progressRafId = 0;
      }
    }
    progressRafId = global.requestAnimationFrame(tick);
  }

  function syncUiState() {
    const dom = getDom();
    if (!dom) return;

    dom.dock.classList.toggle("is-playing", isBgmOn);
    dom.dock.classList.toggle("is-sfx-on", isSfxEnabled);

    if (dom.switchBtn) {
      dom.switchBtn.setAttribute("aria-checked", isBgmOn ? "true" : "false");
      dom.switchBtn.setAttribute(
        "aria-label",
        isBgmOn ? "Turn off background music" : "Turn on background music"
      );
    }
    if (dom.switchStateEl) {
      dom.switchStateEl.textContent = isBgmOn ? "ON" : "OFF";
    }
    if (dom.statusEl) {
      if (isBgmOn) {
        dom.statusEl.textContent = isBuffering ? "BUFFERING..." : "NOW PLAYING";
      } else {
        dom.statusEl.textContent = isSfxEnabled ? "BGM OFF · SFX ON" : "BGM · OFF";
      }
    }
    if (dom.sfxBtn) {
      dom.sfxBtn.classList.toggle("is-active", isSfxEnabled);
      dom.sfxBtn.setAttribute("aria-pressed", isSfxEnabled ? "true" : "false");
    }

    updateProgressVisual();
    updateBufferedVisual();
  }

  /* ==========================================================================
     BGM Playback Control
     ========================================================================== */
  function ensureAudioElement() {
    if (audioEl) return audioEl;
    audioEl = new Audio();
    audioEl.src = BGM_SRC;
    audioEl.loop = true;
    audioEl.preload = "none";
    audioEl.volume = 0;

    audioEl.addEventListener("loadedmetadata", () => {
      if (pendingSeekTime !== null) {
        const target = clamp(pendingSeekTime, 0, Math.max(0, getDuration() - 0.1));
        pendingSeekTime = null;
        try {
          audioEl.currentTime = target;
        } catch (_) {
          // Ignore seek errors before data arrives
        }
      }
      updateProgressVisual();
      updateBufferedVisual();
    });

    audioEl.addEventListener("progress", updateBufferedVisual);
    audioEl.addEventListener("timeupdate", () => {
      if (!progressRafId && !isScrubbing) {
        updateProgressVisual();
      }
    });

    audioEl.addEventListener("waiting", () => {
      if (isBgmOn) {
        isBuffering = true;
        syncUiState();
      }
    });

    audioEl.addEventListener("playing", () => {
      isBuffering = false;
      syncUiState();
      if (isBgmOn) {
        startProgressLoop();
      }
    });

    audioEl.addEventListener("canplay", () => {
      if (isBuffering) {
        isBuffering = false;
        syncUiState();
      }
    });

    audioEl.addEventListener("pause", () => {
      stopProgressLoop();
      updateProgressVisual();
    });

    audioEl.addEventListener("error", () => {
      isBgmOn = false;
      isBuffering = false;
      stopProgressLoop();
      syncUiState();
    });

    return audioEl;
  }

  function applySeekSeconds(targetSec) {
    const duration = getDuration();
    const clamped = clamp(targetSec, 0, Math.max(0, duration - 0.05));
    const el = ensureAudioElement();

    if (el.readyState >= 1 && Number.isFinite(el.duration) && el.duration > 0) {
      pendingSeekTime = null;
      try {
        el.currentTime = clamped;
      } catch (_) {
        pendingSeekTime = clamped;
      }
    } else {
      pendingSeekTime = clamped;
    }
    updateProgressVisual();
  }

  function turnBgmOn() {
    ensureAudioContext();
    const el = ensureAudioElement();

    isDuckedForNav = false;
    isBgmOn = true;
    isBuffering = el.readyState < 3;
    if (sfxUserOverride !== false) {
      isSfxEnabled = true;
    }

    // Play crisp P3R activation chime immediately on gesture
    if (isSfxEnabled) {
      playSfx("powerOn", { force: true });
    }

    el.preload = "auto";
    if (pendingSeekTime !== null && el.readyState >= 1 && Number.isFinite(el.duration)) {
      try {
        el.currentTime = clamp(pendingSeekTime, 0, Math.max(0, el.duration - 0.1));
        pendingSeekTime = null;
      } catch (_) {
        // Will apply inside loadedmetadata
      }
    }

    cancelVolumeFade();
    el.volume = 0;
    syncUiState();

    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (!isBgmOn) {
              el.pause();
              return;
            }
            isBuffering = false;
            syncUiState();
            startProgressLoop();
            rampBgmVolume(TARGET_BGM_VOLUME, 460);
          })
          .catch(() => {
            isBgmOn = false;
            isBuffering = false;
            stopProgressLoop();
            syncUiState();
          });
      } else {
        isBuffering = false;
        syncUiState();
        startProgressLoop();
        rampBgmVolume(TARGET_BGM_VOLUME, 460);
      }
    } catch (_) {
      isBgmOn = false;
      isBuffering = false;
      stopProgressLoop();
      syncUiState();
    }
  }

  function turnBgmOff(options) {
    const silent = Boolean(options && options.silent);
    const hadSfx = isSfxEnabled;

    if (!silent && hadSfx) {
      playSfx("powerOff", { force: true });
    }

    isBgmOn = false;
    isBuffering = false;
    isDuckedForNav = false;
    wasPlayingBeforeHidden = false;

    if (sfxUserOverride !== true) {
      isSfxEnabled = false;
    }

    stopProgressLoop();
    syncUiState();

    if (audioEl && !audioEl.paused) {
      const el = audioEl;
      rampBgmVolume(0, silent ? 0 : 220, () => {
        if (!isBgmOn && el) {
          el.pause();
        }
      });
    }
  }

  function toggleBgm() {
    if (isBgmOn) {
      turnBgmOff();
    } else {
      turnBgmOn();
    }
  }

  function toggleSfx() {
    ensureAudioContext();
    isSfxEnabled = !isSfxEnabled;
    sfxUserOverride = isSfxEnabled;
    if (isSfxEnabled) {
      playSfx("sfxToggle", { force: true });
    }
    syncUiState();
  }

  /* ==========================================================================
     Transition Ducking & Lifecycle Hooks
     ========================================================================== */
  function duckForNavigation(options) {
    const opts = options || {};
    if (!isBgmOn || !audioEl || audioEl.paused) return;
    isDuckedForNav = true;

    if (opts.isMailto) {
      rampBgmVolume(TARGET_BGM_VOLUME * 0.25, 320);
      return;
    }

    const fadeMs = Math.max(400, opts.durationMs || 1800);
    rampBgmVolume(0, fadeMs);
  }

  function restoreAfterNavigation() {
    if (!isDuckedForNav) return;
    isDuckedForNav = false;
    if (isBgmOn && audioEl) {
      if (audioEl.paused) {
        const p = audioEl.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            startProgressLoop();
            rampBgmVolume(TARGET_BGM_VOLUME, 420);
          }).catch(() => {
            turnBgmOff({ silent: true });
          });
        }
      } else {
        rampBgmVolume(TARGET_BGM_VOLUME, 420);
      }
    }
  }

  /* ==========================================================================
     DOM Wiring (Switch, SFX Chip, Scrubbable Progress Bar)
     ========================================================================== */
  function computeFractionFromPointer(seekEl, clientX) {
    const rect = seekEl.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  }

  function init() {
    if (isInitialized) return;
    const dom = getDom();
    if (!dom) return;
    isInitialized = true;

    if (dom.switchBtn) {
      dom.switchBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleBgm();
      });
    }

    if (dom.sfxBtn) {
      dom.sfxBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleSfx();
      });
    }

    if (dom.seekEl) {
      const seekEl = dom.seekEl;
      let activePointerId = null;

      seekEl.addEventListener("pointerdown", (event) => {
        if (typeof event.button === "number" && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();

        activePointerId = event.pointerId;
        isScrubbing = true;
        seekEl.classList.add("is-scrubbing");
        if (typeof seekEl.setPointerCapture === "function") {
          try {
            seekEl.setPointerCapture(event.pointerId);
          } catch (_) {
            // Ignore capture errors on synthetic events
          }
        }

        scrubFraction = computeFractionFromPointer(seekEl, event.clientX);
        updateProgressVisual();
      });

      seekEl.addEventListener("pointermove", (event) => {
        if (!isScrubbing) return;
        if (activePointerId !== null && event.pointerId !== activePointerId) return;
        scrubFraction = computeFractionFromPointer(seekEl, event.clientX);
        updateProgressVisual();
      });

      function finishScrub(event) {
        if (!isScrubbing) return;
        if (activePointerId !== null && event.pointerId !== activePointerId) return;

        scrubFraction = computeFractionFromPointer(seekEl, event.clientX);
        isScrubbing = false;
        activePointerId = null;
        seekEl.classList.remove("is-scrubbing");

        applySeekSeconds(scrubFraction * getDuration());
        playSfx("seekTick");
      }

      seekEl.addEventListener("pointerup", finishScrub);
      seekEl.addEventListener("pointercancel", finishScrub);

      seekEl.addEventListener("keydown", (event) => {
        const duration = getDuration();
        let nextTime = null;
        if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
          nextTime = getCurrentTime() - 5;
        } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
          nextTime = getCurrentTime() + 5;
        } else if (event.key === "Home") {
          nextTime = 0;
        } else if (event.key === "End") {
          nextTime = Math.max(0, duration - 0.5);
        }

        if (nextTime !== null) {
          event.preventDefault();
          event.stopPropagation();
          applySeekSeconds(nextTime);
          playSfx("seekTick");
        }
      });
    }

    // Politely pause BGM when switching browser tabs and resume on return
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (isBgmOn && audioEl && !audioEl.paused) {
          wasPlayingBeforeHidden = true;
          cancelVolumeFade();
          audioEl.pause();
        }
      } else if (wasPlayingBeforeHidden) {
        wasPlayingBeforeHidden = false;
        if (isBgmOn && audioEl && !isDuckedForNav) {
          audioEl.volume = 0;
          const p = audioEl.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              startProgressLoop();
              rampBgmVolume(TARGET_BGM_VOLUME, 360);
            }).catch(() => {});
          }
        }
      }
    });

    // Clean shutdown on pagehide
    global.addEventListener("pagehide", () => {
      if (audioEl && !audioEl.paused) {
        cancelVolumeFade();
        audioEl.pause();
      }
    });

    syncUiState();
  }

  function reveal() {
    init();
    const dom = getDom();
    if (dom && dom.dock) {
      dom.dock.classList.add("is-ready");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.P3RAudio = {
    reveal,
    toggleBgm,
    toggleSfx,
    turnBgmOn,
    turnBgmOff,
    playSfx,
    duckForNavigation,
    restoreAfterNavigation,
    isPlaying() {
      return isBgmOn;
    },
    isSfxOn() {
      return isSfxEnabled;
    },
  };
})(window);
