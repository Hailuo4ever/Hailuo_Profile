(function (global) {
  "use strict";

  /* ==========================================================================
     Persona 3 Reload — Cel-Shaded Liquid Splash & Prism Shard Transition Engine
     Visual DNA:
     - Hard-edged cel-shaded anime water layers directly matching fv_intro_4k.mp4
       (#8ca8ff periwinkle rim -> #ffffff white splash -> #8ff7ff icy cyan ->
        #19a5ff cerulean -> #0a2fb5 deep Sea of Souls cobalt)
     - Hand-drawn-style anime bubble clusters (cobalt ring + cyan crescent + white dot)
     - Razor-sharp prism glass shards bursting from the clicked P3R menu wedge
       (#ffffff, #93f4ff, #e31c16, #ff4fb8 — matching fv_hologram.webp & wedge)
     - Slanted P3R destination cut-in ribbon + pure white handoff veil
     ========================================================================== */

  const TIMING = {
    chosenExitAt: 190,
    cutinAt: 360,
    sealAt: 1920,
    veilAt: 2150,
    navigateAt: 2260,
    reducedNavigateAt: 260,
  };

  const PRISM_TIMING = {
    cutinAt: 380,
    sealAt: 1920,
    veilAt: 2150,
    navigateAt: 2260,
    reducedNavigateAt: 260,
  };

  const LINK_TIMING = {
    cutinAt: 360,
    sealAt: 1920,
    veilAt: 2150,
    navigateAt: 2260,
    reducedNavigateAt: 260,
  };

  let isRunningFlag = false;
  let rafId = 0;
  let timers = [];
  let resizeHandler = null;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function easeOutCubic(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeOutQuart(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u * u * u;
  }

  function easeInOutQuart(t) {
    const x = clamp01(t);
    return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
  }

  function clearAllTimers() {
    timers.forEach((id) => global.clearTimeout(id));
    timers = [];
  }

  function schedule(fn, delayMs) {
    const id = global.setTimeout(fn, delayMs);
    timers.push(id);
    return id;
  }

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function next() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function getElements() {
    const root = document.getElementById("p3r-transition");
    if (!root) return null;
    return {
      root,
      canvasBg: root.querySelector(".p3r-tr-canvas-bg"),
      canvasFg: root.querySelector(".p3r-tr-canvas-fg"),
      fv: document.querySelector(".fv"),
      menu: document.querySelector(".p3r-menu"),
      projectsView: document.getElementById("p3r-projects"),
      linksView: document.getElementById("p3r-links"),
      watermarkText: root.querySelector(".p3r-tr-watermark-text"),
      wordBase: root.querySelector(".p3r-tr-word-base .p3r-tr-word"),
      wordRed: root.querySelector(".p3r-tr-word-red .p3r-tr-word"),
      urlEl: root.querySelector(".p3r-tr-url"),
      veilTitle: root.querySelector(".p3r-tr-veil-title"),
      veilSub: root.querySelector(".p3r-tr-veil-sub"),
      prismWatermarkText: root.querySelector(".p3r-tr-prism-watermark-text"),
      prismTag: root.querySelector(".p3r-tr-prism-tag"),
      prismIndex: root.querySelector(".p3r-tr-prism-index"),
      prismTitle: root.querySelector(".p3r-tr-prism-title"),
      prismUrl: root.querySelector(".p3r-tr-prism-url"),
      prismVeilTitle: root.querySelector(".p3r-tr-prism-veil-title"),
      prismVeilSub: root.querySelector(".p3r-tr-prism-veil-sub"),
      linkWatermarkText: root.querySelector(".p3r-tr-link-watermark-text"),
      linkIndex: root.querySelector(".p3r-tr-link-index"),
      linkIconSlot: root.querySelector(".p3r-tr-link-icon-slot"),
      linkTitle: root.querySelector(".p3r-tr-link-title"),
      linkUrl: root.querySelector(".p3r-tr-link-url"),
      linkVeilTitle: root.querySelector(".p3r-tr-link-veil-title"),
      linkVeilSub: root.querySelector(".p3r-tr-link-veil-sub"),
    };
  }

  function preconnectOrigin(url) {
    try {
      const origin = new URL(url).origin;
      if (document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)) return;
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = origin;
      document.head.appendChild(link);
    } catch (_) {
      // Ignore invalid URL
    }
  }

  /* ==========================================================================
     Procedural P3R Cel-Shaded Entities (Shards, Bubbles, Splash Droplets, Caustics)
     ========================================================================== */
  function createPrismShards(originX, originY, width, height) {
    const rand = seededRandom(3032024);
    const palette = [
      "#ffffff",
      "#93f4ff",
      "#93f4ff",
      "#26b4ff",
      "#ff4fb8",
      "#e31c16",
      "#ff5a63",
    ];
    const count = width < 700 ? 20 : 30;
    const shards = [];

    for (let i = 0; i < count; i++) {
      // Fan heavily along the slanted P3R diagonal axis + radial burst
      const biasAngle = i % 3 === 0 ? -0.22 + (rand() - 0.5) * 0.65 : rand() * Math.PI * 2;
      const speed = (280 + rand() * 880) * (Math.min(width, height) / 900 + 0.45);
      const size = 10 + rand() * 34;
      const pts = [];
      const sides = rand() > 0.42 ? 4 : 3;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2 + (rand() - 0.5) * 0.55;
        const r = size * (0.45 + rand() * 0.72);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      shards.push({
        x: originX + (rand() - 0.5) * 140,
        y: originY + (rand() - 0.5) * 56,
        vx: Math.cos(biasAngle) * speed,
        vy: Math.sin(biasAngle) * speed - 60 * rand(),
        rot: rand() * Math.PI * 2,
        vRot: (rand() - 0.5) * 9,
        flipPhase: rand() * Math.PI * 2,
        flipSpeed: 4 + rand() * 8,
        color: palette[Math.floor(rand() * palette.length)],
        pts,
        delay: rand() * 0.055,
        life: 0.46 + rand() * 0.34,
      });
    }
    return shards;
  }

  function createAnimeBubbles(width, height) {
    const rand = seededRandom(88421);
    const count = width < 700 ? 36 : 56;
    const bubbles = [];

    for (let i = 0; i < count; i++) {
      // Cluster bubbles naturally along diagonal wave streams
      const clusterU = rand();
      const spread = (rand() - 0.5) * 0.14;
      const r =
        rand() < 0.18
          ? 13 + rand() * 14
          : rand() < 0.55
            ? 6 + rand() * 8
            : 2.5 + rand() * 4.5;

      bubbles.push({
        u: clamp01(clusterU + spread), // Position along wave crest [0..1]
        trailOffset: 18 + rand() * (height * 0.46), // Distance behind wave crest
        r,
        squash: 0.78 + rand() * 0.32,
        wobbleFreq: 3.5 + rand() * 5,
        wobblePhase: rand() * Math.PI * 2,
        driftSpeed: 60 + rand() * 180,
        isFilled: rand() > 0.34,
      });
    }
    return bubbles;
  }

  function createSplashDroplets(width, height) {
    const rand = seededRandom(51903);
    const count = width < 700 ? 28 : 44;
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        u: rand(),
        ahead: 10 + rand() * (Math.min(width, height) * 0.16),
        rx: 5 + rand() * 20,
        ry: 4 + rand() * 13,
        rot: (rand() - 0.5) * 0.9,
        wobble: rand() * Math.PI * 2,
        tone: rand() > 0.42 ? "#ffffff" : "#8ff7ff",
      });
    }
    return drops;
  }

  function createCausticStreams(width) {
    const rand = seededRandom(99071);
    const count = width < 700 ? 6 : 9;
    const streams = [];
    for (let i = 0; i < count; i++) {
      streams.push({
        u: (i + 0.25 + rand() * 0.5) / count,
        width: 24 + rand() * 78,
        lengthFactor: 0.35 + rand() * 0.45,
        speed: 0.85 + rand() * 0.55,
        phase: rand() * Math.PI * 2,
        tone: i % 2 === 0 ? "rgba(143, 247, 255, 0.26)" : "rgba(38, 180, 255, 0.32)",
      });
    }
    return streams;
  }

  /* ==========================================================================
     Cel-Shaded Wave Drawing Helpers (Rotated Diagonal Coordinate System)
     ========================================================================== */
  function waveProfile(xNorm, timeSec, phaseOffset, ampScale) {
    // Multi-harmonic anime wave profile with crisp curling crests (non-sinusoidal tips)
    const s1 = Math.sin(xNorm * Math.PI * 3.2 - timeSec * 7.2 + phaseOffset);
    const s2 = Math.sin(xNorm * Math.PI * 6.8 + timeSec * 9.5 + phaseOffset * 1.7);
    const s3 = Math.cos(xNorm * Math.PI * 11.4 - timeSec * 12.0 + phaseOffset * 0.6);
    // Sharpen upward crests like hand-drawn liquid tongues
    const crestSpike = Math.pow(Math.max(0, Math.sin(xNorm * Math.PI * 4.5 - timeSec * 6.0 + phaseOffset)), 2.2);
    return (s1 * 28 + s2 * 14 + s3 * 7 - crestSpike * 34) * ampScale;
  }

  function drawCelWaveBand(ctx, diagSpan, halfSpan, crestY, timeSec, phaseOffset, ampScale, fillStyle) {
    const steps = 64;
    const leftX = -halfSpan;
    const rightX = halfSpan;
    const bottomY = halfSpan + 160;

    ctx.beginPath();
    ctx.moveTo(leftX, bottomY);

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = leftX + u * diagSpan;
      const y = crestY + waveProfile(u, timeSec, phaseOffset, ampScale);
      ctx.lineTo(x, y);
    }

    ctx.lineTo(rightX, bottomY);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function drawAnimeBubble(ctx, x, y, r, squash, isFilled, lightOnDark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);

    if (isFilled) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = lightOnDark ? "rgba(147, 244, 255, 0.24)" : "rgba(143, 247, 255, 0.45)";
      ctx.fill();
    }

    // Crisp outer anime ring
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.strokeStyle = lightOnDark ? "#7deeff" : "#0b54eb";
    ctx.stroke();

    // Inner bright cyan crescent rim
    if (r >= 4.5) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, Math.PI * 1.05, Math.PI * 1.62);
      ctx.lineWidth = Math.max(1.2, r * 0.18);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#d9feff";
      ctx.stroke();

      // Tiny pure white specular highlight dot
      ctx.beginPath();
      ctx.arc(-r * 0.36, -r * 0.36, Math.max(1.1, r * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPrismShards(ctx, shards, elapsedSec) {
    for (let i = 0; i < shards.length; i++) {
      const sh = shards[i];
      const t = elapsedSec - sh.delay;
      if (t <= 0 || t >= sh.life) continue;

      const norm = t / sh.life;
      // Explosive start with rapid drag settle
      const drag = (1 - Math.exp(-t * 5.2)) / 5.2;
      const x = sh.x + sh.vx * drag;
      const y = sh.y + sh.vy * drag + 120 * t * t;
      const alpha = norm < 0.7 ? 1 : 1 - (norm - 0.7) / 0.3;
      const scale = (1 - norm * 0.38) * (norm < 0.08 ? norm / 0.08 : 1);
      const flip = Math.cos(sh.flipPhase + t * sh.flipSpeed);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sh.rot + sh.vRot * drag);
      ctx.scale(scale, scale * (0.28 + 0.72 * Math.abs(flip)));
      ctx.globalAlpha = clamp01(alpha);
      ctx.fillStyle = sh.color;

      ctx.beginPath();
      ctx.moveTo(sh.pts[0].x, sh.pts[0].y);
      for (let p = 1; p < sh.pts.length; p++) {
        ctx.lineTo(sh.pts[p].x, sh.pts[p].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDiagonalSpeedLines(ctx, width, height, intensity) {
    if (intensity <= 0.01) return;
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate(-0.192); // -11deg matching P3R menu & cut-in
    ctx.globalAlpha = intensity;

    const span = Math.hypot(width, height) * 1.25;
    const lines = [
      { y: -height * 0.32, h: 2.5, color: "#93f4ff" },
      { y: -height * 0.24, h: 1.5, color: "#ffffff" },
      { y: height * 0.26, h: 3, color: "#ff4fb8" },
      { y: height * 0.34, h: 2, color: "#93f4ff" },
    ];

    for (let i = 0; i < lines.length; i++) {
      ctx.fillStyle = lines[i].color;
      ctx.fillRect(-span * 0.5, lines[i].y, span, lines[i].h);
    }
    ctx.restore();
  }

  function drawConfirmRipples(ctx, originX, originY, elapsedSec) {
    if (elapsedSec > 0.36) return;

    const rings = [
      { delay: 0, dur: 0.30, maxR: 290, stroke: "#ffffff", lineWidth: 3.5 },
      { delay: 0.035, dur: 0.32, maxR: 220, stroke: "#93f4ff", lineWidth: 2.2 },
    ];

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      const t = (elapsedSec - ring.delay) / ring.dur;
      if (t <= 0 || t >= 1) continue;

      const p = easeOutCubic(t);
      const rx = 24 + ring.maxR * p;
      const ry = rx * 0.44;
      const alpha = (1 - t) * (1 - t);

      ctx.save();
      ctx.translate(originX, originY);
      ctx.rotate(-0.21); // -12deg matching P3R tilted wedge
      ctx.globalAlpha = clamp01(alpha);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1, ring.lineWidth * (1 - p * 0.6));
      ctx.strokeStyle = ring.stroke;
      ctx.stroke();
      ctx.restore();
    }
  }

  function createForegroundBubbles(width, height) {
    const rand = seededRandom(42429);
    const count = width < 700 ? 8 : 14;
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        xNorm: 0.08 + rand() * 0.84,
        startY: height * (0.68 + rand() * 0.45),
        speedY: 180 + rand() * 240,
        r: 4 + rand() * 11,
        squash: 0.82 + rand() * 0.25,
        wobblePhase: rand() * Math.PI * 2,
        wobbleFreq: 4 + rand() * 4,
      });
    }
    return list;
  }

  /* ==========================================================================
     Main Frame Renderer (Dual-Plane 60fps Parallax Canvas Loop)
     - canvasBg (z-index 1): 4-band cel-shaded Sea of Souls wave, plunge ribbons, back bubbles
     - canvasFg (z-index 4): Confirm shock ripples, prism glass shards, foreground parallax
                             bubbles, and final white/cyan sealing wave OVER the cut-in
     ========================================================================== */
  function startCanvasAnimation(canvasBg, canvasFg, originX, originY) {
    const ctxBg = canvasBg ? canvasBg.getContext("2d") : null;
    const ctxFg = canvasFg ? canvasFg.getContext("2d") : null;
    if (!ctxBg || !ctxFg) return;

    let width = global.innerWidth;
    let height = global.innerHeight;
    let dpr = Math.min(global.devicePixelRatio || 1, 2);

    function syncSize() {
      width = global.innerWidth;
      height = global.innerHeight;
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      const cw = Math.ceil(width * dpr);
      const ch = Math.ceil(height * dpr);
      canvasBg.width = cw;
      canvasBg.height = ch;
      canvasFg.width = cw;
      canvasFg.height = ch;
      ctxBg.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxFg.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    syncSize();
    resizeHandler = syncSize;
    global.addEventListener("resize", resizeHandler);

    const shards = createPrismShards(originX, originY, width, height);
    const bubbles = createAnimeBubbles(width, height);
    const fgBubbles = createForegroundBubbles(width, height);
    const droplets = createSplashDroplets(width, height);
    const streams = createCausticStreams(width);

    const startTime = performance.now();
    const waveAngle = -0.26; // ~ -15deg diagonal ocean sweep

    function renderFrame(now) {
      if (!isRunningFlag) return;

      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;

      ctxBg.clearRect(0, 0, width, height);
      ctxFg.clearRect(0, 0, width, height);

      const diagSpan = Math.hypot(width, height) * 1.38;
      const halfSpan = diagSpan * 0.5;
      const ampScale = clamp01(Math.min(width, height) / 860) * 0.65 + 0.55;

      /* --------------------------------------------------------------------
         Phase A (Background Plane): Primary P3R Cel-Shaded Ocean Surge (75ms -> 590ms)
         -------------------------------------------------------------------- */
      const surgeStart = 75;
      const surgeDur = 515;
      const surgeRaw = clamp01((elapsedMs - surgeStart) / surgeDur);
      const surgeProgress = easeInOutQuart(surgeRaw);

      if (surgeRaw > 0) {
        ctxBg.save();
        ctxBg.translate(width * 0.5, height * 0.5);
        ctxBg.rotate(waveAngle);

        const startY = halfSpan + 110;
        const endY = -halfSpan - 130;
        const travel = startY - endY;

        const yWhite = startY - travel * clamp01(surgeProgress * 1.18);
        const yCyan = startY - travel * clamp01((surgeProgress - 0.055) * 1.16);
        const yCerulean = startY - travel * clamp01((surgeProgress - 0.13) * 1.18);
        const yDeep = startY - travel * clamp01((surgeProgress - 0.21) * 1.28);

        // 1. Detached cel-shaded splash droplets flying ahead of leading foam crest
        if (surgeRaw < 0.86) {
          const dropFade = surgeRaw > 0.68 ? 1 - (surgeRaw - 0.68) / 0.18 : 1;
          ctxBg.save();
          ctxBg.globalAlpha = clamp01(dropFade);
          for (let i = 0; i < droplets.length; i++) {
            const d = droplets[i];
            const dx = -halfSpan + d.u * diagSpan;
            const crestAtX = yWhite + waveProfile(d.u, elapsedSec, 0, ampScale);
            const dy = crestAtX - d.ahead * (0.55 + 0.65 * Math.sin(surgeRaw * Math.PI));

            ctxBg.save();
            ctxBg.translate(dx + 4, dy + 5);
            ctxBg.rotate(d.rot);
            ctxBg.beginPath();
            ctxBg.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
            ctxBg.fillStyle = "#8ca8ff";
            ctxBg.fill();
            ctxBg.restore();

            ctxBg.save();
            ctxBg.translate(dx, dy);
            ctxBg.rotate(d.rot);
            ctxBg.beginPath();
            ctxBg.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
            ctxBg.fillStyle = d.tone;
            ctxBg.fill();
            ctxBg.restore();
          }
          ctxBg.restore();
        }

        // 2. Periwinkle cel shadow rim + pure white foam crest
        if (surgeRaw < 0.9) {
          drawCelWaveBand(ctxBg, diagSpan, halfSpan, yWhite + 7, elapsedSec, 0.0, ampScale, "#8ca8ff");
          drawCelWaveBand(ctxBg, diagSpan, halfSpan, yWhite, elapsedSec, 0.0, ampScale, "#ffffff");
        }

        // 3. Electric icy cyan splash wave (#8ff7ff)
        if (surgeProgress > 0.05 && surgeRaw < 0.95) {
          drawCelWaveBand(ctxBg, diagSpan, halfSpan, yCyan, elapsedSec, 1.35, ampScale * 1.05, "#8ff7ff");
        }

        // 4. Persona cerulean wave (#14a3fb)
        if (surgeProgress > 0.12) {
          drawCelWaveBand(ctxBg, diagSpan, halfSpan, yCerulean, elapsedSec, 2.7, ampScale * 0.95, "#14a3fb");
        }

        // 5. Deep cobalt Sea of Souls body
        if (surgeProgress > 0.2) {
          const deepGrad = ctxBg.createLinearGradient(0, -halfSpan * 0.7, 0, halfSpan * 0.7);
          deepGrad.addColorStop(0, "#0b4be0");
          deepGrad.addColorStop(0.42, "#0a2fb5");
          deepGrad.addColorStop(1, "#05144a");
          drawCelWaveBand(ctxBg, diagSpan, halfSpan, yDeep, elapsedSec, 4.1, ampScale * 0.85, deepGrad);
        }

        // 6. Tilted liquid plunge ribbons (echoing fv_intro_4k.mp4 frame 00:00.250)
        if (surgeProgress > 0.22) {
          const ribbonAlpha =
            elapsedMs > TIMING.sealAt
              ? Math.max(0, 1 - (elapsedMs - TIMING.sealAt) / 180)
              : clamp01((surgeProgress - 0.22) / 0.28);

          ctxBg.save();
          ctxBg.globalAlpha = ribbonAlpha * 0.55;
          for (let i = 0; i < streams.length; i++) {
            const st = streams[i];
            const sx = -halfSpan + st.u * diagSpan;
            const sy =
              yDeep +
              40 +
              ((elapsedSec * 420 * st.speed + st.phase * 90) % (diagSpan * 0.9)) -
              diagSpan * 0.45;
            const slen = diagSpan * st.lengthFactor;
            const sw = st.width;

            ctxBg.fillStyle = st.tone;
            ctxBg.beginPath();
            ctxBg.moveTo(sx - sw * 0.45, sy);
            ctxBg.quadraticCurveTo(
              sx - sw * 0.7 + Math.sin(elapsedSec * 5 + st.phase) * 14,
              sy + slen * 0.5,
              sx - sw * 0.15,
              sy + slen
            );
            ctxBg.lineTo(sx + sw * 0.22, sy + slen);
            ctxBg.quadraticCurveTo(
              sx + sw * 0.65 + Math.cos(elapsedSec * 4.5 + st.phase) * 14,
              sy + slen * 0.5,
              sx + sw * 0.45,
              sy
            );
            ctxBg.closePath();
            ctxBg.fill();
          }
          ctxBg.restore();
        }

        // 7. Anime cel-shaded bubble clusters
        const bubbleFade =
          elapsedMs > TIMING.sealAt + 120
            ? Math.max(0, 1 - (elapsedMs - (TIMING.sealAt + 120)) / 140)
            : 1;

        if (bubbleFade > 0.01) {
          ctxBg.save();
          ctxBg.globalAlpha = bubbleFade;
          for (let i = 0; i < bubbles.length; i++) {
            const b = bubbles[i];
            const bxBase = -halfSpan + b.u * diagSpan;
            const wobbleX = Math.sin(elapsedSec * b.wobbleFreq + b.wobblePhase) * (b.r * 0.45 + 3);
            const driftY = elapsedSec * b.driftSpeed;
            const by = yCyan + b.trailOffset - driftY * 0.42;

            const wrappedY =
              surgeRaw >= 0.96
                ? (((by + halfSpan) % diagSpan) + diagSpan) % diagSpan - halfSpan
                : by;

            if (wrappedY > -halfSpan - 40 && wrappedY < halfSpan + 40) {
              const inDeepWater = wrappedY > yDeep + 20;
              drawAnimeBubble(ctxBg, bxBase + wobbleX, wrappedY, b.r, b.squash, b.isFilled, inDeepWater);
            }
          }
          ctxBg.restore();
        }

        ctxBg.restore();
      }

      /* --------------------------------------------------------------------
         Phase B (Foreground Plane): Confirm Shock Ripples, Prism Glass Shards,
         Speed Lines & Subtle Foreground Parallax Bubbles Over the Cut-In
         -------------------------------------------------------------------- */
      drawConfirmRipples(ctxFg, originX, originY, elapsedSec);

      if (elapsedMs < 760) {
        drawPrismShards(ctxFg, shards, elapsedSec);
      }

      if (elapsedMs >= TIMING.cutinAt - 40 && elapsedMs < TIMING.sealAt + 80) {
        const cutElapsed = elapsedMs - (TIMING.cutinAt - 40);
        const lineFlash =
          cutElapsed < 140
            ? easeOutCubic(cutElapsed / 140) * 0.68
            : Math.max(0, 0.68 * (1 - (cutElapsed - 140) / 360));
        drawDiagonalSpeedLines(ctxBg, width, height, lineFlash);

        // Foreground parallax anime bubbles drifting in front of the cut-in
        const fgFadeIn = clamp01((elapsedMs - TIMING.cutinAt) / 140);
        const fgFadeOut = elapsedMs > TIMING.sealAt ? clamp01(1 - (elapsedMs - TIMING.sealAt) / 120) : 1;
        ctxFg.save();
        ctxFg.globalAlpha = fgFadeIn * fgFadeOut * 0.82;
        const cutSec = Math.max(0, (elapsedMs - TIMING.cutinAt) / 1000);
        const loopSpan = height + 80;
        for (let i = 0; i < fgBubbles.length; i++) {
          const fb = fgBubbles[i];
          const bx = fb.xNorm * width + Math.sin(elapsedSec * fb.wobbleFreq + fb.wobblePhase) * 10;
          const rawY = fb.startY - cutSec * fb.speedY;
          const by = (((rawY + 40) % loopSpan) + loopSpan) % loopSpan - 40;
          drawAnimeBubble(ctxFg, bx, by, fb.r, fb.squash, true, true);
        }
        ctxFg.restore();
      }

      /* --------------------------------------------------------------------
         Phase C (Foreground Plane): Final Icy-Cyan -> Pure White Wave Seal (860ms -> 1140ms)
         Washes cleanly OVER the slanted BLOG cut-in into the bright bookend veil.
         -------------------------------------------------------------------- */
      if (elapsedMs >= TIMING.sealAt) {
        const sealDur = 270;
        const sealRaw = clamp01((elapsedMs - TIMING.sealAt) / sealDur);
        const sealProg = easeOutQuart(sealRaw);

        ctxFg.save();
        ctxFg.translate(width * 0.5, height * 0.5);
        ctxFg.rotate(waveAngle);

        const sealStartY = halfSpan + 90;
        const sealEndY = -halfSpan - 120;
        const sealTravel = sealStartY - sealEndY;

        const ySealCyan = sealStartY - sealTravel * clamp01(sealProg * 1.15);
        const ySealWhite = sealStartY - sealTravel * clamp01((sealProg - 0.1) * 1.18);

        drawCelWaveBand(ctxFg, diagSpan, halfSpan, ySealCyan + 6, elapsedSec * 1.3, 0.9, ampScale * 0.85, "#029eeb");
        drawCelWaveBand(ctxFg, diagSpan, halfSpan, ySealCyan, elapsedSec * 1.3, 0.9, ampScale * 0.85, "#8ff7ff");
        if (sealProg > 0.08) {
          drawCelWaveBand(ctxFg, diagSpan, halfSpan, ySealWhite, elapsedSec * 1.3, 2.2, ampScale * 0.7, "#ffffff");
        }
        ctxFg.restore();
      }

      if (elapsedMs < TIMING.navigateAt + 800) {
        rafId = global.requestAnimationFrame(renderFrame);
      }
    }

    rafId = global.requestAnimationFrame(renderFrame);
  }

  /* ==========================================================================
     Distinct P3R "PRISM FRACTURE & DIAMOND MOSAIC" Renderer (Projects -> GitHub)
     - Background Plane: Seamless 45-deg diamond-rhombus shutter grid sweeping
       top-left -> bottom-right + subtle midnight refraction beams
     - Foreground Plane: Radial glass fracture cracks + diamond prism shards +
       floating diamond motes + interlocking diagonal shutter blades -> #0d1117
     ========================================================================== */
  function createFractureRays(originX, originY, width, height) {
    const rand = seededRandom(73915);
    const maxLen = Math.hypot(width, height) * 0.92;
    const count = 9;
    const rays = [];

    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.34;
      const segs = 5;
      const pts = [{ x: originX, y: originY }];
      let cx = originX;
      let cy = originY;
      for (let s = 1; s <= segs; s++) {
        const step = (maxLen / segs) * (0.65 + rand() * 0.5);
        const jitter = (rand() - 0.5) * 0.28;
        cx += Math.cos(baseAngle + jitter) * step;
        cy += Math.sin(baseAngle + jitter) * step;
        pts.push({ x: cx, y: cy });
      }
      rays.push({
        pts,
        width: i % 3 === 0 ? 2.6 : 1.5,
        color: i % 2 === 0 ? "#ffffff" : "#00e5ff",
        delay: rand() * 0.03,
      });
    }
    return rays;
  }

  function createDiamondTiles(width, height) {
    const rand = seededRandom(61423);
    const r = width < 700 ? 52 : 72;
    const cols = Math.ceil(width / (r * 2)) + 2;
    const rows = Math.ceil(height / r) + 2;
    const midnightTones = ["#040c24", "#061439", "#071a49", "#051030"];
    const tiles = [];

    for (let row = -1; row <= rows; row++) {
      for (let col = -1; col <= cols; col++) {
        const cx = col * (r * 2) + (Math.abs(row) % 2 === 1 ? r : 0);
        const cy = row * r;
        const diagOrder = clamp01((cx / Math.max(1, width)) * 0.65 + (cy / Math.max(1, height)) * 0.35);
        tiles.push({
          cx,
          cy,
          r,
          order: diagOrder + (rand() - 0.5) * 0.06,
          tone: midnightTones[Math.floor(rand() * midnightTones.length)],
          shimmerOffset: rand() * Math.PI * 2,
        });
      }
    }
    return tiles;
  }

  function createPrismMotes(width, height) {
    const rand = seededRandom(20881);
    const count = width < 700 ? 18 : 30;
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: rand() * width,
        y: rand() * height,
        size: 3 + rand() * 7.5,
        vx: -28 - rand() * 48,
        vy: -36 - rand() * 64,
        phase: rand() * Math.PI * 2,
        color: i % 5 === 0 ? "#ff4fb8" : i % 2 === 0 ? "#93f4ff" : "#00e5ff",
      });
    }
    return motes;
  }

  function drawFractureRays(ctx, rays, elapsedSec) {
    if (elapsedSec > 0.44) return;
    for (let i = 0; i < rays.length; i++) {
      const ray = rays[i];
      const t = elapsedSec - ray.delay;
      if (t <= 0) continue;

      const grow = easeOutQuart(clamp01(t / 0.14));
      const fade = t < 0.18 ? 1 : clamp01(1 - (t - 0.18) / 0.24);
      if (fade <= 0.01) continue;

      const totalSegs = ray.pts.length - 1;
      const segPos = grow * totalSegs;

      ctx.save();
      ctx.globalAlpha = fade * 0.95;
      ctx.strokeStyle = ray.color;
      ctx.lineWidth = ray.width;
      ctx.lineJoin = "miter";
      ctx.beginPath();
      ctx.moveTo(ray.pts[0].x, ray.pts[0].y);

      for (let s = 1; s <= totalSegs; s++) {
        if (segPos >= s) {
          ctx.lineTo(ray.pts[s].x, ray.pts[s].y);
        } else if (segPos > s - 1) {
          const frac = segPos - (s - 1);
          const prev = ray.pts[s - 1];
          const next = ray.pts[s];
          ctx.lineTo(prev.x + (next.x - prev.x) * frac, prev.y + (next.y - prev.y) * frac);
          break;
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function startPrismCanvasAnimation(canvasBg, canvasFg, originX, originY) {
    const ctxBg = canvasBg ? canvasBg.getContext("2d") : null;
    const ctxFg = canvasFg ? canvasFg.getContext("2d") : null;
    if (!ctxBg || !ctxFg) return;

    let width = global.innerWidth;
    let height = global.innerHeight;
    let dpr = Math.min(global.devicePixelRatio || 1, 2);
    let tiles = [];

    function syncSize() {
      width = global.innerWidth;
      height = global.innerHeight;
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      const cw = Math.ceil(width * dpr);
      const ch = Math.ceil(height * dpr);
      canvasBg.width = cw;
      canvasBg.height = ch;
      canvasFg.width = cw;
      canvasFg.height = ch;
      ctxBg.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxFg.setTransform(dpr, 0, 0, dpr, 0, 0);
      tiles = createDiamondTiles(width, height);
    }

    syncSize();
    resizeHandler = syncSize;
    global.addEventListener("resize", resizeHandler);

    const rays = createFractureRays(originX, originY, width, height);
    const shards = createPrismShards(originX, originY, width, height);
    const motes = createPrismMotes(width, height);
    const startTime = performance.now();

    function renderPrismFrame(now) {
      if (!isRunningFlag) return;

      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;

      ctxBg.clearRect(0, 0, width, height);
      ctxFg.clearRect(0, 0, width, height);

      /* --------------------------------------------------------------------
         Phase A (Background Plane): Diagonal Diamond-Rhombus Mosaic Shutter
         Sweeps top-left -> bottom-right (65ms -> 510ms), settling into a
         shimmering midnight prism backdrop with slow refraction beams.
         -------------------------------------------------------------------- */
      const sweepStart = 65;
      const sweepDur = 445;
      const sweepRaw = clamp01((elapsedMs - sweepStart) / sweepDur);
      const sweepProg = easeInOutQuart(sweepRaw) * 1.42;

      if (sweepRaw > 0) {
        if (sweepRaw >= 0.99) {
          // Solid midnight base once all tiles are closed (guarantees zero seams)
          const bgGrad = ctxBg.createLinearGradient(0, 0, width, height);
          bgGrad.addColorStop(0, "#040c24");
          bgGrad.addColorStop(0.5, "#071a4a");
          bgGrad.addColorStop(1, "#03091a");
          ctxBg.fillStyle = bgGrad;
          ctxBg.fillRect(0, 0, width, height);
        }

        for (let i = 0; i < tiles.length; i++) {
          const tile = tiles[i];
          const localP = clamp01((sweepProg - tile.order * 0.78) / 0.36);
          if (localP <= 0.001) continue;

          const eased = easeOutCubic(localP);
          const halfW = (tile.r + 1.2) * eased;
          const halfH = (tile.r + 1.2) * (0.28 + 0.72 * eased);

          let fill = tile.tone;
          let strokeAlpha = 0.11;
          if (localP < 0.32) {
            fill = "#6df3ff";
            strokeAlpha = 0.78;
          } else if (localP < 0.68) {
            fill = "#0c42bf";
            strokeAlpha = 0.42;
          } else {
            // Subtle breathing crystal facet shimmer during the 1.5s hold
            const shimmer = 0.5 + 0.5 * Math.sin(elapsedSec * 2.4 + tile.shimmerOffset);
            strokeAlpha = 0.08 + shimmer * 0.09;
          }

          ctxBg.beginPath();
          ctxBg.moveTo(tile.cx, tile.cy - halfH);
          ctxBg.lineTo(tile.cx + halfW, tile.cy);
          ctxBg.lineTo(tile.cx, tile.cy + halfH);
          ctxBg.lineTo(tile.cx - halfW, tile.cy);
          ctxBg.closePath();

          ctxBg.fillStyle = fill;
          ctxBg.fill();

          ctxBg.strokeStyle = `rgba(147, 244, 255, ${strokeAlpha.toFixed(3)})`;
          ctxBg.lineWidth = localP < 0.65 ? 1.6 : 1;
          ctxBg.stroke();
        }

        // Slow diagonal prism refraction light beams sweeping during the 1.5s hold
        if (elapsedMs >= 320 && elapsedMs < PRISM_TIMING.sealAt + 160) {
          const beamAlpha =
            elapsedMs > PRISM_TIMING.sealAt
              ? clamp01(1 - (elapsedMs - PRISM_TIMING.sealAt) / 140)
              : clamp01((elapsedMs - 320) / 220);

          ctxBg.save();
          ctxBg.translate(width * 0.5, height * 0.5);
          ctxBg.rotate(-0.34);
          ctxBg.globalAlpha = beamAlpha * 0.22;

          const span = Math.hypot(width, height) * 1.4;
          const drift = ((elapsedSec * 140) % (span * 0.85)) - span * 0.42;

          const beamGrad = ctxBg.createLinearGradient(drift - 120, 0, drift + 120, 0);
          beamGrad.addColorStop(0, "rgba(0, 229, 255, 0)");
          beamGrad.addColorStop(0.5, "rgba(0, 229, 255, 0.7)");
          beamGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
          ctxBg.fillStyle = beamGrad;
          ctxBg.fillRect(drift - 120, -span * 0.5, 240, span);

          // Subtle pink-cyan hairline accent parallel to the beam
          ctxBg.fillStyle = "rgba(255, 79, 184, 0.55)";
          ctxBg.fillRect(drift + 150, -span * 0.5, 2, span);
          ctxBg.restore();
        }
      }

      /* --------------------------------------------------------------------
         Phase B (Foreground Plane): Radial Glass Cracks, Diamond Shards &
         Floating Luminous Diamond Motes over the Cut-In
         -------------------------------------------------------------------- */
      drawFractureRays(ctxFg, rays, elapsedSec);

      if (elapsedMs < 720) {
        drawPrismShards(ctxFg, shards, elapsedSec);
      }

      if (elapsedMs >= PRISM_TIMING.cutinAt - 40 && elapsedMs < PRISM_TIMING.sealAt + 80) {
        const moteIn = clamp01((elapsedMs - PRISM_TIMING.cutinAt) / 180);
        const moteOut =
          elapsedMs > PRISM_TIMING.sealAt
            ? clamp01(1 - (elapsedMs - PRISM_TIMING.sealAt) / 100)
            : 1;
        const moteAlpha = moteIn * moteOut;

        if (moteAlpha > 0.01) {
          const cutSec = Math.max(0, (elapsedMs - PRISM_TIMING.cutinAt) / 1000);
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            const mx = (((m.x + cutSec * m.vx) % (width + 40)) + (width + 40)) % (width + 40) - 20;
            const my = (((m.y + cutSec * m.vy) % (height + 40)) + (height + 40)) % (height + 40) - 20;
            const twinkle = 0.45 + 0.55 * Math.sin(elapsedSec * 4.5 + m.phase);

            ctxFg.save();
            ctxFg.translate(mx, my);
            ctxFg.globalAlpha = moteAlpha * twinkle * 0.85;
            ctxFg.fillStyle = m.color;
            ctxFg.beginPath();
            ctxFg.moveTo(0, -m.size);
            ctxFg.lineTo(m.size * 0.72, 0);
            ctxFg.lineTo(0, m.size);
            ctxFg.lineTo(-m.size * 0.72, 0);
            ctxFg.closePath();
            ctxFg.fill();
            ctxFg.restore();
          }
        }
      }

      /* --------------------------------------------------------------------
         Phase C (Foreground Plane): Interlocking Diagonal Prism Shutter Blades
         Slam shut from opposite corners into GitHub Midnight (#0d1117)
         -------------------------------------------------------------------- */
      if (elapsedMs >= PRISM_TIMING.sealAt) {
        const sealDur = 250;
        const sealRaw = clamp01((elapsedMs - PRISM_TIMING.sealAt) / sealDur);
        const sealProg = easeOutQuart(sealRaw);

        const span = Math.hypot(width, height) * 1.4;
        const half = span * 0.5;
        const openGap = half + 60;
        const bladeEdge = openGap * (1 - sealProg);

        ctxFg.save();
        ctxFg.translate(width * 0.5, height * 0.5);
        ctxFg.rotate(-0.36); // Sharp -21deg tactical shutter angle

        // Top-left shutter blade descending toward center
        ctxFg.fillStyle = "#0d1117";
        ctxFg.fillRect(-half, -openGap - 40, span, openGap + 40 - bladeEdge);

        // Bottom-right shutter blade rising toward center
        ctxFg.fillStyle = "#0d1117";
        ctxFg.fillRect(-half, bladeEdge, span, openGap + 40 - bladeEdge);

        // Cobalt & Electric Cyan leading laser edges on both blades
        const edgeFade = sealRaw > 0.72 ? clamp01(1 - (sealRaw - 0.72) / 0.28) : 1;
        if (edgeFade > 0.01) {
          ctxFg.globalAlpha = edgeFade;
          ctxFg.fillStyle = "#0a36c4";
          ctxFg.fillRect(-half, -bladeEdge - 14, span, 14);
          ctxFg.fillRect(-half, bladeEdge, span, 14);

          ctxFg.fillStyle = "#00e5ff";
          ctxFg.fillRect(-half, -bladeEdge - 3, span, 3.5);
          ctxFg.fillRect(-half, bladeEdge - 0.5, span, 3.5);
        }

        // Crisp central seam flash right as the blades lock shut
        if (sealRaw > 0.65 && sealRaw < 0.98) {
          const seamAlpha = Math.sin(((sealRaw - 0.65) / 0.33) * Math.PI);
          ctxFg.globalAlpha = clamp01(seamAlpha);
          ctxFg.fillStyle = "#ffffff";
          ctxFg.fillRect(-half, -2, span, 4);
        }

        ctxFg.restore();
      }

      if (elapsedMs < PRISM_TIMING.navigateAt + 800) {
        rafId = global.requestAnimationFrame(renderPrismFrame);
      }
    }

    rafId = global.requestAnimationFrame(renderPrismFrame);
  }

  /* ==========================================================================
     P3R "SOCIAL LINK / ARCANA PANEL SWEEP" Renderer (Links -> External Platform)
     - Background Plane: Staggered slanted azure/cerulean Arcana glass panels
       sweeping left-to-right + drifting editorial diagonal light lines
     - Foreground Plane: Crisp white-cyan click ripple + delicate geometric glints
       + staggered white vertical-slant curtain seal
     ========================================================================== */
  function startLinkCanvasAnimation(canvasBg, canvasFg, originX, originY) {
    const ctxBg = canvasBg ? canvasBg.getContext("2d") : null;
    const ctxFg = canvasFg ? canvasFg.getContext("2d") : null;
    if (!ctxBg || !ctxFg) return;

    let width = global.innerWidth;
    let height = global.innerHeight;
    let dpr = Math.min(global.devicePixelRatio || 1, 2);

    function syncSize() {
      width = global.innerWidth;
      height = global.innerHeight;
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      const cw = Math.ceil(width * dpr);
      const ch = Math.ceil(height * dpr);
      canvasBg.width = cw;
      canvasBg.height = ch;
      canvasFg.width = cw;
      canvasFg.height = ch;
      ctxBg.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxFg.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    syncSize();
    resizeHandler = syncSize;
    global.addEventListener("resize", resizeHandler);

    const rand = seededRandom(50917);
    const panelCount = 7;
    const panelPalette = ["#0a3db8", "#1055cf", "#1d74d9", "#2a88df", "#1c6cd4", "#0e4bc7", "#0a38ad"];
    const glints = [];
    for (let i = 0; i < 26; i++) {
      glints.push({
        x: rand() * width,
        y: rand() * height,
        size: 3 + rand() * 8,
        speedX: 24 + rand() * 48,
        speedY: -18 - rand() * 32,
        phase: rand() * Math.PI * 2,
      });
    }

    const startTime = performance.now();

    function renderLinkFrame(now) {
      if (!isRunningFlag) return;

      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;

      ctxBg.clearRect(0, 0, width, height);
      ctxFg.clearRect(0, 0, width, height);

      // Phase A (Background Plane): 7 staggered slanted Arcana glass panels sweep left -> right
      const sweepDur = 440;
      const slant = Math.min(130, width * 0.11);
      const panelW = (width + slant * 2) / panelCount;

      for (let i = 0; i < panelCount; i++) {
        const delay = 40 + i * 34;
        const p = easeOutQuart(clamp01((elapsedMs - delay) / (sweepDur - 140)));
        if (p <= 0.001) continue;

        const baseX = -slant + i * panelW;
        const h = (height + 40) * p;
        const fromTop = i % 2 === 0;
        const y0 = fromTop ? -20 : height + 20 - h;
        const y1 = fromTop ? -20 + h : height + 20;

        ctxBg.fillStyle = panelPalette[i % panelPalette.length];
        ctxBg.beginPath();
        ctxBg.moveTo(baseX + slant, y0);
        ctxBg.lineTo(baseX + slant + panelW + 2, y0);
        ctxBg.lineTo(baseX + panelW + 2, y1);
        ctxBg.lineTo(baseX, y1);
        ctxBg.closePath();
        ctxBg.fill();

        // Crisp luminous cyan hairline along panel seam
        ctxBg.strokeStyle = "rgba(147, 244, 255, 0.28)";
        ctxBg.lineWidth = 1.2;
        ctxBg.beginPath();
        ctxBg.moveTo(baseX + slant, y0);
        ctxBg.lineTo(baseX, y1);
        ctxBg.stroke();
      }

      // Subtle drifting editorial diagonal light sweep across the azure panels during the 1.5s hold
      if (elapsedMs >= 320 && elapsedMs < LINK_TIMING.sealAt + 120) {
        const alpha =
          elapsedMs > LINK_TIMING.sealAt
            ? clamp01(1 - (elapsedMs - LINK_TIMING.sealAt) / 140)
            : clamp01((elapsedMs - 320) / 220);

        ctxBg.save();
        ctxBg.globalAlpha = alpha * 0.22;
        const driftX = ((elapsedSec * 220) % (width + 420)) - 210;
        ctxBg.fillStyle = "#ffffff";
        ctxBg.beginPath();
        ctxBg.moveTo(driftX + slant, 0);
        ctxBg.lineTo(driftX + slant + 130, 0);
        ctxBg.lineTo(driftX + 130, height);
        ctxBg.lineTo(driftX, height);
        ctxBg.closePath();
        ctxBg.fill();
        ctxBg.restore();
      }

      // Phase B (Foreground Plane): Click ripple + subtle floating diamond glints
      drawConfirmRipples(ctxFg, originX, originY, elapsedSec);

      if (elapsedMs >= LINK_TIMING.cutinAt - 40 && elapsedMs < LINK_TIMING.sealAt + 80) {
        const gIn = clamp01((elapsedMs - LINK_TIMING.cutinAt) / 180);
        const gOut =
          elapsedMs > LINK_TIMING.sealAt
            ? clamp01(1 - (elapsedMs - LINK_TIMING.sealAt) / 100)
            : 1;
        const gAlpha = gIn * gOut;

        if (gAlpha > 0.01) {
          const cutSec = Math.max(0, (elapsedMs - LINK_TIMING.cutinAt) / 1000);
          for (let i = 0; i < glints.length; i++) {
            const g = glints[i];
            const gx = (((g.x + cutSec * g.speedX) % (width + 40)) + (width + 40)) % (width + 40) - 20;
            const gy = (((g.y + cutSec * g.speedY) % (height + 40)) + (height + 40)) % (height + 40) - 20;
            const pulse = 0.4 + 0.6 * Math.sin(elapsedSec * 3.8 + g.phase);

            ctxFg.save();
            ctxFg.translate(gx, gy);
            ctxFg.globalAlpha = gAlpha * pulse * 0.72;
            ctxFg.fillStyle = i % 3 === 0 ? "#ffffff" : "#b8f7ff";
            ctxFg.beginPath();
            ctxFg.moveTo(0, -g.size);
            ctxFg.lineTo(g.size * 0.65, 0);
            ctxFg.lineTo(0, g.size);
            ctxFg.lineTo(-g.size * 0.65, 0);
            ctxFg.closePath();
            ctxFg.fill();
            ctxFg.restore();
          }
        }
      }

      // Phase C (Foreground Plane): Staggered crisp white slanted Arcana curtain seal
      if (elapsedMs >= LINK_TIMING.sealAt) {
        const sealPanelDur = 210;
        for (let i = 0; i < panelCount; i++) {
          const delay = LINK_TIMING.sealAt + i * 16;
          const sp = easeOutQuart(clamp01((elapsedMs - delay) / sealPanelDur));
          if (sp <= 0.001) continue;

          const baseX = -slant + i * panelW;
          const h = (height + 40) * sp;
          const y0 = height + 20 - h;
          const y1 = height + 20;

          ctxFg.fillStyle = "#ffffff";
          ctxFg.beginPath();
          ctxFg.moveTo(baseX + slant, y0);
          ctxFg.lineTo(baseX + slant + panelW + 3, y0);
          ctxFg.lineTo(baseX + panelW + 3, y1);
          ctxFg.lineTo(baseX, y1);
          ctxFg.closePath();
          ctxFg.fill();

          if (sp < 0.96) {
            ctxFg.fillStyle = "#93f4ff";
            ctxFg.beginPath();
            ctxFg.moveTo(baseX + slant, y0);
            ctxFg.lineTo(baseX + slant + panelW + 3, y0);
            ctxFg.lineTo(baseX + slant + panelW + 3, y0 + 5);
            ctxFg.lineTo(baseX + slant, y0 + 5);
            ctxFg.closePath();
            ctxFg.fill();
          }
        }
      }

      if (elapsedMs < LINK_TIMING.navigateAt + 800) {
        rafId = global.requestAnimationFrame(renderLinkFrame);
      }
    }

    rafId = global.requestAnimationFrame(renderLinkFrame);
  }

  /* ==========================================================================
     Public Transition API
     ========================================================================== */
  function reset() {
    isRunningFlag = false;
    clearAllTimers();

    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    if (resizeHandler) {
      global.removeEventListener("resize", resizeHandler);
      resizeHandler = null;
    }

    const els = getElements();
    if (!els) return;

    els.root.classList.remove(
      "is-active",
      "is-cutin",
      "is-sealing",
      "is-veiled",
      "mode-ocean",
      "mode-prism",
      "mode-link"
    );
    els.root.setAttribute("aria-hidden", "true");

    [els.canvasBg, els.canvasFg].forEach((canvas) => {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });

    if (els.fv) {
      els.fv.classList.remove("is-transitioning");
    }

    if (els.projectsView) {
      els.projectsView.classList.remove("is-prism-exiting");
    }

    if (els.linksView) {
      els.linksView.classList.remove("is-link-exiting");
    }

    if (global.P3RProjects && typeof global.P3RProjects.resetLaunchingState === "function") {
      global.P3RProjects.resetLaunchingState();
    }

    if (global.P3RLinks && typeof global.P3RLinks.resetLaunchingState === "function") {
      global.P3RLinks.resetLaunchingState();
    }

    if (global.P3RAudio && typeof global.P3RAudio.restoreAfterNavigation === "function") {
      global.P3RAudio.restoreAfterNavigation();
    }

    if (els.menu) {
      els.menu.classList.remove("is-exiting");
      els.menu.querySelectorAll(".p3r-menu-row").forEach((row) => {
        row.classList.remove("is-chosen-row", "is-chosen-exit");
      });
      els.menu.querySelectorAll(".p3r-item").forEach((item) => {
        item.classList.remove("is-chosen", "is-confirming");
      });
    }
  }

  function playExternalJump(options) {
    if (isRunningFlag) return;

    const opts = options || {};
    const url = opts.url;
    if (!url) return;

    const label = opts.label || "Blog";
    const subtitle = opts.subtitle || url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    const itemEl = opts.itemEl || null;
    const els = getElements();

    if (!els) {
      global.location.assign(url);
      return;
    }

    isRunningFlag = true;
    clearAllTimers();
    preconnectOrigin(url);

    // Populate cut-in & veil copy dynamically
    if (els.watermarkText) els.watermarkText.textContent = label;
    if (els.wordBase) els.wordBase.textContent = label;
    if (els.wordRed) els.wordRed.textContent = label;
    if (els.urlEl) els.urlEl.textContent = subtitle;
    if (els.veilTitle) els.veilTitle.textContent = label;
    if (els.veilSub) els.veilSub.textContent = subtitle;

    const prefersReduced =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (global.P3RAudio) {
      global.P3RAudio.playSfx("transitionOcean");
      global.P3RAudio.duckForNavigation({
        durationMs: prefersReduced ? TIMING.reducedNavigateAt : TIMING.sealAt,
      });
    }

    // 1. Activate overlay in Ocean Splash mode & lock interactions
    els.root.classList.remove("mode-prism", "mode-link");
    els.root.classList.add("mode-ocean", "is-active");
    els.root.setAttribute("aria-hidden", "false");

    if (prefersReduced) {
      els.root.classList.add("is-veiled");
      schedule(() => {
        if (typeof opts.onBeforeNavigate === "function") {
          opts.onBeforeNavigate(url);
        } else {
          global.location.assign(url);
        }
      }, TIMING.reducedNavigateAt);
      return;
    }

    // 2. Measure clicked menu item origin for shard burst
    let originX = global.innerWidth * 0.68;
    let originY = global.innerHeight * 0.42;
    if (itemEl) {
      const rect = itemEl.getBoundingClientRect();
      originX = rect.left + rect.width * 0.48;
      originY = rect.top + rect.height * 0.5;

      const rowEl = itemEl.closest(".p3r-menu-row");
      if (rowEl) rowEl.classList.add("is-chosen-row");
      itemEl.classList.add("is-chosen");
    }

    if (els.fv) els.fv.classList.add("is-transitioning");
    if (els.menu) els.menu.classList.add("is-exiting");

    // 3. Kick off dual-plane 60fps cel-shaded water splash & prism shards canvas
    if (els.canvasBg && els.canvasFg) {
      startCanvasAnimation(els.canvasBg, els.canvasFg, originX, originY);
    }

    // 4. Chosen menu row slashes away after its punchy confirm impact
    schedule(() => {
      if (itemEl) {
        const rowEl = itemEl.closest(".p3r-menu-row");
        if (rowEl) rowEl.classList.add("is-chosen-exit");
      }
    }, TIMING.chosenExitAt);

    // 5. Slanted P3R destination cut-in slams into the flooded Sea of Souls
    schedule(() => {
      els.root.classList.add("is-cutin");
    }, TIMING.cutinAt);

    // 6. Cut-in exits diagonally as the final bright white/cyan wave seals the viewport
    schedule(() => {
      els.root.classList.add("is-sealing");
    }, TIMING.sealAt);

    // 7. Hand off cleanly to bright bookend veil during network navigation
    schedule(() => {
      els.root.classList.add("is-veiled");
    }, TIMING.veilAt);

    // 8. Navigate to destination once animation completes
    schedule(() => {
      if (typeof opts.onBeforeNavigate === "function") {
        opts.onBeforeNavigate(url);
      } else {
        global.location.assign(url);
      }
    }, TIMING.navigateAt);
  }

  function playPrismJump(options) {
    if (isRunningFlag) return;

    const opts = options || {};
    const url = opts.url;
    if (!url) return;

    const title = opts.title || "GitHub";
    const subtitle = opts.subtitle || url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    const tag = opts.tag || "GITHUB REPOSITORY";
    const indexLabel = opts.indexLabel || "01";
    const triggerEl = opts.triggerEl || null;
    const els = getElements();

    if (!els) {
      global.location.assign(url);
      return;
    }

    isRunningFlag = true;
    clearAllTimers();
    preconnectOrigin(url);

    if (els.prismWatermarkText) els.prismWatermarkText.textContent = "GITHUB";
    if (els.prismTag) els.prismTag.textContent = tag;
    if (els.prismIndex) els.prismIndex.textContent = `REPO // ${indexLabel}`;
    if (els.prismTitle) els.prismTitle.textContent = title;
    if (els.prismUrl) els.prismUrl.textContent = subtitle;
    if (els.prismVeilTitle) els.prismVeilTitle.textContent = title;
    if (els.prismVeilSub) els.prismVeilSub.textContent = subtitle;

    const prefersReduced =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (global.P3RAudio) {
      global.P3RAudio.playSfx("transitionPrism");
      global.P3RAudio.duckForNavigation({
        durationMs: prefersReduced ? PRISM_TIMING.reducedNavigateAt : PRISM_TIMING.sealAt,
      });
    }

    els.root.classList.remove("mode-ocean", "mode-link");
    els.root.classList.add("mode-prism", "is-active");
    els.root.setAttribute("aria-hidden", "false");

    if (prefersReduced) {
      els.root.classList.add("is-veiled");
      schedule(() => {
        if (typeof opts.onBeforeNavigate === "function") {
          opts.onBeforeNavigate(url);
        } else {
          global.location.assign(url);
        }
      }, PRISM_TIMING.reducedNavigateAt);
      return;
    }

    let originX = global.innerWidth * 0.56;
    let originY = global.innerHeight * 0.62;
    if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
      const rect = triggerEl.getBoundingClientRect();
      originX = rect.left + rect.width * 0.5;
      originY = rect.top + rect.height * 0.5;
      triggerEl.classList.add("is-launching");
    }

    if (els.projectsView) {
      els.projectsView.classList.add("is-prism-exiting");
    }

    if (els.canvasBg && els.canvasFg) {
      startPrismCanvasAnimation(els.canvasBg, els.canvasFg, originX, originY);
    }

    schedule(() => {
      els.root.classList.add("is-cutin");
    }, PRISM_TIMING.cutinAt);

    schedule(() => {
      els.root.classList.add("is-sealing");
    }, PRISM_TIMING.sealAt);

    schedule(() => {
      els.root.classList.add("is-veiled");
    }, PRISM_TIMING.veilAt);

    schedule(() => {
      if (typeof opts.onBeforeNavigate === "function") {
        opts.onBeforeNavigate(url);
      } else {
        global.location.assign(url);
      }
    }, PRISM_TIMING.navigateAt);
  }

  function playLinkJump(options) {
    if (isRunningFlag) return;

    const opts = options || {};
    const url = opts.url;
    if (!url) return;

    const title = opts.title || opts.platform || "Link";
    const subtitle = opts.subtitle || url.replace(/^https?:\/\//i, "").replace(/^mailto:/i, "").replace(/\/$/, "");
    const indexLabel = opts.indexLabel || "01";
    const triggerEl = opts.triggerEl || null;
    const isMailto = /^mailto:/i.test(url);
    const els = getElements();

    if (!els) {
      global.location.assign(url);
      return;
    }

    isRunningFlag = true;
    clearAllTimers();
    if (/^https?:/i.test(url)) {
      preconnectOrigin(url);
    }

    if (els.linkWatermarkText) els.linkWatermarkText.textContent = title;
    if (els.linkIndex) els.linkIndex.textContent = `LINK // ${indexLabel}`;
    if (els.linkTitle) els.linkTitle.textContent = title;
    if (els.linkUrl) els.linkUrl.textContent = subtitle;
    if (els.linkVeilTitle) els.linkVeilTitle.textContent = title;
    if (els.linkVeilSub) els.linkVeilSub.textContent = subtitle;

    if (els.linkIconSlot) {
      els.linkIconSlot.textContent = "";
      if (opts.iconSvg) {
        els.linkIconSlot.appendChild(opts.iconSvg);
      }
    }

    const prefersReduced =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (global.P3RAudio) {
      global.P3RAudio.playSfx("transitionLink");
      global.P3RAudio.duckForNavigation({
        isMailto,
        durationMs: prefersReduced ? LINK_TIMING.reducedNavigateAt : LINK_TIMING.sealAt,
      });
    }

    els.root.classList.remove("mode-ocean", "mode-prism");
    els.root.classList.add("mode-link", "is-active");
    els.root.setAttribute("aria-hidden", "false");

    const executeNav = () => {
      if (typeof opts.onBeforeNavigate === "function") {
        opts.onBeforeNavigate(url);
      } else {
        global.location.assign(url);
      }
      // mailto: hands off to external mail app without leaving the page; auto-recover cleanly
      if (isMailto) {
        schedule(() => reset(), 420);
      }
    };

    if (prefersReduced) {
      els.root.classList.add("is-veiled");
      schedule(executeNav, LINK_TIMING.reducedNavigateAt);
      return;
    }

    let originX = global.innerWidth * 0.64;
    let originY = global.innerHeight * 0.5;
    if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
      const rect = triggerEl.getBoundingClientRect();
      originX = rect.left + rect.width * 0.5;
      originY = rect.top + rect.height * 0.5;
      triggerEl.classList.add("is-launching");
    }

    if (els.linksView) {
      els.linksView.classList.add("is-link-exiting");
    }

    if (els.canvasBg && els.canvasFg) {
      startLinkCanvasAnimation(els.canvasBg, els.canvasFg, originX, originY);
    }

    schedule(() => {
      els.root.classList.add("is-cutin");
    }, LINK_TIMING.cutinAt);

    schedule(() => {
      els.root.classList.add("is-sealing");
    }, LINK_TIMING.sealAt);

    schedule(() => {
      els.root.classList.add("is-veiled");
    }, LINK_TIMING.veilAt);

    schedule(executeNav, LINK_TIMING.navigateAt);
  }

  global.P3RTransition = {
    playExternalJump,
    playPrismJump,
    playLinkJump,
    preconnectOrigin,
    reset,
    isRunning() {
      return isRunningFlag;
    },
  };
})(window);
