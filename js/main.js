(function () {
  "use strict";

  const loadingEl = document.getElementById("loading");
  const loadingTextBox = document.querySelector("#loading .loading-text-box");
  const waveBox = document.querySelector("#loading .wave-box");
  const loadingPanel = document.querySelector("#loading .loading-progress-panel");
  const loadingFillEl = document.querySelector("#loading .loading-progress-fill");
  const loadingPctEl = document.querySelector("#loading .loading-progress-pct");
  const movieContainer = document.querySelector(".pc-fv-movie");
  const movie1 = document.getElementById("pc-fv-movie1");
  const movie2 = document.getElementById("pc-fv-movie2");
  const overlayEl = document.querySelector(".fv-overlay");
  const particleEl = document.querySelector(".fv-overlay .particle");
  const fvTextEl = document.querySelector(".fv-text");
  const menuEl = document.querySelector(".p3r-menu");
  const menuRows = Array.from(document.querySelectorAll(".p3r-menu-row"));
  const menuItems = Array.from(document.querySelectorAll(".p3r-item"));

  const LOADING_SHOW_THRESHOLD_MS = 2000;
  const FAST_OPEN_MIN_HOLD_MS = 1100;
  const MAX_PRELOAD_WAIT_MS = 18000;

  let activeIndex = 0;
  let hasEnteredLoop = false;
  let hasPrimedLoop = false;
  let isOpeningFinished = false;
  let isOpeningSubView = false;
  let isSyncingHash = false;

  /* ========================================================================
     1. Exact 16:9 Cover Scaling Matching p3re.jp/en/ (resizeMovie & resizeParticle)
     ======================================================================== */
  function resizeMovie() {
    if (!movieContainer) return;
    const containerW = movieContainer.clientWidth;
    const containerH = movieContainer.clientHeight;
    const ratio = 16 / 9;

    [movie1, movie2].forEach((video) => {
      if (!video) return;
      if (containerW / ratio < containerH) {
        const scaledW = Math.ceil(containerH * ratio);
        video.style.width = `${scaledW}px`;
        video.style.height = `${containerH}px`;
        video.style.top = "0px";
      } else {
        const scaledH = Math.ceil(containerW / ratio);
        video.style.width = `${containerW}px`;
        video.style.height = `${scaledH}px`;
        video.style.top = `${(containerH - scaledH) / 2}px`;
      }
    });
  }

  function resizeParticle() {
    if (!overlayEl || !particleEl) return;
    const overlayW = overlayEl.clientWidth;
    const overlayH = overlayEl.clientHeight;
    const ratio = 16 / 9;

    if (overlayW / ratio >= overlayH) {
      const scaledH = Math.ceil(overlayW / ratio);
      particleEl.style.width = `${overlayW}px`;
      particleEl.style.height = `${scaledH}px`;
      particleEl.style.bottom = `${(overlayH - scaledH) / 2}px`;
    } else {
      const scaledW = Math.ceil(overlayH * ratio);
      particleEl.style.width = `${scaledW}px`;
      particleEl.style.height = `${overlayH}px`;
      particleEl.style.bottom = "0px";
    }
  }

  function handleResize() {
    resizeMovie();
    resizeParticle();
  }

  /* ========================================================================
     1.5 Prepare Per-Character Spans for Official .fv-text Rise-In Animation
     ======================================================================== */
  function prepareTitleCharacters() {
    if (!fvTextEl) return;
    const lines = fvTextEl.querySelectorAll("[data-chars]");
    let charIndex = 0;

    lines.forEach((lineEl) => {
      const text = lineEl.getAttribute("data-chars") || lineEl.textContent || "";
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        const span = document.createElement("span");
        span.className = "fv-char";
        span.style.setProperty("--char-index", String(charIndex));
        span.textContent = ch === " " ? "\u00A0" : ch;
        frag.appendChild(span);
        charIndex += 1;
      }
      lineEl.textContent = "";
      lineEl.appendChild(frag);
    });
  }

  /* ========================================================================
     2. P3R Pause Menu Selection State (Mouse + Keyboard + Confirm Flash)
     ======================================================================== */
  function setActive(index) {
    if (!menuItems.length) return;
    const normalized = ((index % menuItems.length) + menuItems.length) % menuItems.length;
    activeIndex = normalized;

    menuItems.forEach((item, idx) => {
      const isSelected = idx === activeIndex;
      item.classList.toggle("is-active", isSelected);
      if (isSelected) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
      if (menuRows[idx]) {
        menuRows[idx].classList.toggle("has-active", isSelected);
      }
    });
  }

  function triggerConfirmFlash(item) {
    item.classList.remove("is-confirming");
    void item.offsetWidth;
    item.classList.add("is-confirming");
    window.setTimeout(() => {
      item.classList.remove("is-confirming");
    }, 180);
  }

  function isTransitionLocked() {
    return (
      isOpeningSubView ||
      Boolean(window.P3RTransition && window.P3RTransition.isRunning())
    );
  }

  function isSubViewOpen() {
    return (
      Boolean(window.P3RProjects && window.P3RProjects.isOpen()) ||
      Boolean(window.P3RLinks && window.P3RLinks.isOpen())
    );
  }

  function isModifiedClick(event) {
    return (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (typeof event.button === "number" && event.button !== 0)
    );
  }

  function pushViewHash(hash) {
    if (!window.history || typeof window.history.pushState !== "function") return;
    if (window.location.hash === hash) return;
    window.history.pushState({ p3rView: hash }, "", hash);
  }

  function clearViewHash() {
    if (isSyncingHash || !window.history || typeof window.history.replaceState !== "function") return;
    if (window.location.hash === "#projects" || window.location.hash === "#link") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  function openProjectsView(idx, updateHash) {
    if (!window.P3RProjects) return;
    if (window.P3RLinks && window.P3RLinks.isOpen()) {
      window.P3RLinks.close();
    }
    if (updateHash) pushViewHash("#projects");
    window.P3RProjects.open({
      onClose: () => {
        clearViewHash();
        setActive(idx);
      },
    });
  }

  function openLinksView(idx, updateHash) {
    if (!window.P3RLinks) return;
    if (window.P3RProjects && window.P3RProjects.isOpen()) {
      window.P3RProjects.close();
    }
    if (updateHash) pushViewHash("#link");
    window.P3RLinks.open({
      onClose: () => {
        clearViewHash();
        setActive(idx);
      },
    });
  }

  function syncSubViewFromHash() {
    if (!isOpeningFinished || isTransitionLocked()) return;
    const hash = window.location.hash;
    isSyncingHash = true;
    try {
      if (hash === "#projects") {
        setActive(1);
        if (window.P3RProjects && !window.P3RProjects.isOpen()) {
          openProjectsView(1, false);
        }
      } else if (hash === "#link") {
        setActive(2);
        if (window.P3RLinks && !window.P3RLinks.isOpen()) {
          openLinksView(2, false);
        }
      } else {
        if (window.P3RProjects && window.P3RProjects.isOpen()) {
          window.P3RProjects.close();
        }
        if (window.P3RLinks && window.P3RLinks.isOpen()) {
          window.P3RLinks.close();
        }
      }
    } finally {
      isSyncingHash = false;
    }
  }

  function initMenuInteraction() {
    menuItems.forEach((item, idx) => {
      item.addEventListener("mouseenter", () => {
        if (isTransitionLocked() || isSubViewOpen()) return;
        setActive(idx);
        if (
          item.getAttribute("data-transition") === "external" &&
          window.P3RTransition &&
          window.P3RTransition.preconnectOrigin
        ) {
          window.P3RTransition.preconnectOrigin(item.href);
        }
      });
      item.addEventListener("focus", () => {
        if (isTransitionLocked() || isSubViewOpen()) return;
        setActive(idx);
      });
      item.addEventListener("click", (event) => {
        if (isTransitionLocked() || isSubViewOpen()) {
          event.preventDefault();
          return;
        }

        const key = item.getAttribute("data-key");
        const transitionMode = item.getAttribute("data-transition");
        const href = item.getAttribute("href");

        // Respect Cmd/Ctrl/Shift/Alt/middle-click for native new-tab opening
        if (transitionMode === "external" && href && !href.startsWith("#")) {
          if (isModifiedClick(event)) {
            return;
          }
          event.preventDefault();
          setActive(idx);

          const labelEl = item.querySelector(".p3r-label");
          const label = labelEl ? labelEl.textContent.trim() : "Blog";
          const subtitle = item.getAttribute("data-subtitle") || "";

          if (window.P3RTransition) {
            window.P3RTransition.playExternalJump({
              itemEl: item,
              label,
              url: item.href,
              subtitle,
            });
          } else {
            window.location.assign(item.href);
          }
          return;
        }

        if (key === "projects" && window.P3RProjects) {
          event.preventDefault();
          setActive(idx);
          triggerConfirmFlash(item);
          isOpeningSubView = true;
          window.setTimeout(() => {
            isOpeningSubView = false;
            openProjectsView(idx, true);
          }, 125);
          return;
        }

        if (key === "link" && window.P3RLinks) {
          event.preventDefault();
          setActive(idx);
          triggerConfirmFlash(item);
          isOpeningSubView = true;
          window.setTimeout(() => {
            isOpeningSubView = false;
            openLinksView(idx, true);
          }, 125);
          return;
        }

        setActive(idx);
        triggerConfirmFlash(item);
        if (href && href.startsWith("#")) {
          event.preventDefault();
        }
      });
    });

    window.addEventListener("keydown", (event) => {
      if (
        !menuEl ||
        !menuEl.classList.contains("is-ready") ||
        isTransitionLocked() ||
        isSubViewOpen()
      ) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
        event.preventDefault();
        setActive(activeIndex + 1);
      } else if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
        event.preventDefault();
        setActive(activeIndex - 1);
      } else if (event.key === "Enter" || event.key === " ") {
        if (isModifiedClick(event)) return;
        const current = menuItems[activeIndex];
        if (current) {
          event.preventDefault();
          current.click();
        }
      }
    });

    window.addEventListener("popstate", syncSubViewFromHash);
    window.addEventListener("hashchange", syncSubViewFromHash);

    // Cleanly restore overlay & video playback if the visitor returns via browser Back (bfcache)
    window.addEventListener("pageshow", () => {
      isOpeningSubView = false;
      if (window.P3RTransition) {
        window.P3RTransition.reset();
      }
      if (isOpeningFinished) {
        if (!isSubViewOpen()) {
          setActive(activeIndex);
        }
        if (hasEnteredLoop && movie2 && movie2.paused) {
          safePlay(movie2);
        }
      }
    });
  }

  /* ========================================================================
     3. Smart 2-Second Threshold Preloader + Official p3re.jp/en/ Startup
        - Gives 100% initial bandwidth to 4K intro video (#pc-fv-movie1)
        - If ready in <= 2.0s: skips loading UI and goes straight into the
          downward wave-drop & 4K Makoto Yuki splash entrance
        - If loading takes > 2.0s: fades in P3R LOADING + live progress bar
          over the #029eeb curtain, completes to 100%, then drops seamlessly
          into the opening animation
        - Primes #pc-fv-movie2 right after movie1 is ready so it buffers
          silently during the wave-drop + 5s intro video (~7s buffer window)
     ======================================================================== */
  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function safePlay(video) {
    if (!video) return Promise.resolve();
    const p = video.play();
    if (p && typeof p.catch === "function") {
      return p.catch(() => {});
    }
    return Promise.resolve();
  }

  function primeLoopVideo() {
    if (!movie2 || hasPrimedLoop) return;
    hasPrimedLoop = true;
    movie2.preload = "auto";
    try {
      movie2.load();
    } catch (_) {
      // Ignore if already loading
    }
  }

  function getVideoBufferRatio(video) {
    if (!video) return 1;
    if (video.readyState >= 4) return 1;
    const dur = video.duration;
    if (Number.isFinite(dur) && dur > 0 && video.buffered && video.buffered.length > 0) {
      let maxEnd = 0;
      for (let i = 0; i < video.buffered.length; i++) {
        const end = video.buffered.end(i);
        if (end > maxEnd) maxEnd = end;
      }
      return Math.min(1, maxEnd / dur);
    }
    if (video.readyState >= 3) return 0.78;
    if (video.readyState >= 2) return 0.45;
    if (video.readyState >= 1) return 0.2;
    return 0;
  }

  function isIntroVideoReady(video) {
    if (!video) return true;
    if (video.readyState >= 4) return true;
    if (video.readyState >= 3) {
      const ratio = getVideoBufferRatio(video);
      let maxEnd = 0;
      if (video.buffered && video.buffered.length > 0) {
        for (let i = 0; i < video.buffered.length; i++) {
          const end = video.buffered.end(i);
          if (end > maxEnd) maxEnd = end;
        }
      }
      if (ratio >= 0.45 || maxEnd >= 2.0) return true;
    }
    return false;
  }

  function waitForCriticalAssets() {
    const startTime = performance.now();
    let isResolved = false;
    let isPanelVisible = false;
    let fontsDone = false;
    let imageDone = !particleEl || particleEl.complete;
    let videoDone = isIntroVideoReady(movie1);
    let displayPct = 0;
    let rafId = 0;
    let thresholdTimer = 0;
    let maxWaitTimer = 0;

    function updateProgressVisual(pct) {
      const clamped = Math.max(0, Math.min(1, pct));
      if (loadingFillEl) {
        loadingFillEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
      }
      if (loadingPctEl) {
        loadingPctEl.textContent = `${Math.round(clamped * 100)}%`;
      }
    }

    function computeTargetProgress() {
      const fontScore = fontsDone ? 0.1 : 0.03;
      const imgScore = imageDone ? 0.1 : 0.02;
      const vidScore = (videoDone ? 1 : getVideoBufferRatio(movie1)) * 0.8;
      const realProgress = fontScore + imgScore + vidScore;
      // Gentle asymptotic creep while waiting on first byte range so bar never looks frozen
      const elapsedSec = (performance.now() - startTime) / 1000;
      const creep = 0.88 * (1 - Math.exp(-elapsedSec * 0.28));
      return Math.min(0.96, Math.max(realProgress, creep * 0.65));
    }

    return new Promise((resolve) => {
      function finish() {
        if (isResolved) return;
        isResolved = true;

        window.clearTimeout(thresholdTimer);
        window.clearTimeout(maxWaitTimer);
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (movie1) {
          movie1.removeEventListener("canplaythrough", onVideoSignal);
          movie1.removeEventListener("canplay", onVideoSignal);
          movie1.removeEventListener("progress", onVideoSignal);
          movie1.removeEventListener("error", onVideoFallback);
        }

        const elapsed = performance.now() - startTime;
        resolve({ showedLoading: isPanelVisible, elapsed });
      }

      function checkReady() {
        if (videoDone && fontsDone && imageDone) {
          finish();
        }
      }

      function onVideoSignal() {
        if (isIntroVideoReady(movie1)) {
          videoDone = true;
          checkReady();
        }
      }

      function onVideoFallback() {
        videoDone = true;
        checkReady();
      }

      // 1. Track local web fonts
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
        document.fonts.ready.then(
          () => {
            fontsDone = true;
            checkReady();
          },
          () => {
            fontsDone = true;
            checkReady();
          }
        );
      } else {
        fontsDone = true;
      }

      // 2. Track hologram particle image
      if (!imageDone && particleEl) {
        particleEl.addEventListener(
          "load",
          () => {
            imageDone = true;
            checkReady();
          },
          { once: true }
        );
        particleEl.addEventListener(
          "error",
          () => {
            imageDone = true;
            checkReady();
          },
          { once: true }
        );
      }

      // 3. Track 4K intro video buffer
      if (!videoDone && movie1) {
        movie1.addEventListener("canplaythrough", onVideoSignal);
        movie1.addEventListener("canplay", onVideoSignal);
        movie1.addEventListener("progress", onVideoSignal);
        movie1.addEventListener("error", onVideoFallback);
      }

      // Fast path: already cached and ready immediately
      if (videoDone && fontsDone && imageDone) {
        finish();
        return;
      }

      // 2-Second Threshold: ONLY reveal the LOADING screen if still loading after 2000ms
      thresholdTimer = window.setTimeout(() => {
        if (isResolved) return;
        isPanelVisible = true;
        displayPct = Math.max(0.12, computeTargetProgress());
        updateProgressVisual(displayPct);
        if (loadingPanel) {
          loadingPanel.classList.add("is-visible");
        }

        function tickProgress() {
          if (isResolved) return;
          const target = computeTargetProgress();
          displayPct += (target - displayPct) * 0.12;
          updateProgressVisual(displayPct);
          rafId = window.requestAnimationFrame(tickProgress);
        }
        rafId = window.requestAnimationFrame(tickProgress);
      }, LOADING_SHOW_THRESHOLD_MS);

      // Network safety ceiling so visitors on broken/ultra-slow connections are never stuck
      maxWaitTimer = window.setTimeout(() => {
        finish();
      }, MAX_PRELOAD_WAIT_MS);
    });
  }

  function startIdleWallpaperLoop() {
    if (!movie2 || hasEnteredLoop) return;
    hasEnteredLoop = true;
    primeLoopVideo();
    movie2.loop = true;
    movie2.muted = true;
    try {
      movie2.currentTime = 0;
    } catch (_) {
      // Ignore if metadata is not yet seekable
    }
    safePlay(movie2).finally(() => {
      if (movie1) {
        movie1.style.opacity = "0";
      }
    });
  }

  function setupSeamlessLoop() {
    if (!movie1 || !movie2) return;

    movie1.muted = true;
    movie2.muted = true;
    movie2.loop = true;

    // Frame-aligned handoff: fv_intro_4k.mp4 (frames 0..152) -> fv_loop_4k.mp4 (frames 153..352 native loop)
    movie1.addEventListener("ended", startIdleWallpaperLoop);
    movie1.addEventListener("timeupdate", () => {
      if (
        !hasEnteredLoop &&
        Number.isFinite(movie1.duration) &&
        movie1.duration > 0 &&
        movie1.duration - movie1.currentTime <= 0.06
      ) {
        startIdleWallpaperLoop();
      }
    });
    movie1.addEventListener("error", startIdleWallpaperLoop);

    // Defensive fallback in case native loop ever emits ended
    movie2.addEventListener("ended", () => {
      movie2.currentTime = 0;
      safePlay(movie2);
    });

    // Resume live-wallpaper playback automatically when returning to the tab
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && isOpeningFinished) {
        if (hasEnteredLoop) {
          if (movie2.paused) safePlay(movie2);
        } else if (movie1 && movie1.paused && !movie1.ended) {
          safePlay(movie1);
        }
      }
    });
  }

  async function runOpeningSequence() {
    handleResize();
    prepareTitleCharacters();
    setupSeamlessLoop();
    initMenuInteraction();

    // Wait for critical 4K intro scene & fonts:
    // - <= 2.0s: enter opening wave animation directly with zero loading flicker
    // - >  2.0s: show P3R LOADING + live progress bar, then smoothly enter animation
    const { showedLoading, elapsed } = await waitForCriticalAssets();

    // Begin silent background preload of the 4K loop video during the wave-drop + intro (~7s window)
    primeLoopVideo();
    handleResize();

    if (showedLoading) {
      if (loadingFillEl) loadingFillEl.style.transform = "scaleX(1)";
      if (loadingPctEl) loadingPctEl.textContent = "100%";
      await wait(180);
      if (loadingPanel) loadingPanel.classList.add("is-fading");
      await wait(280);
    } else {
      const targetHold = Math.min(
        LOADING_SHOW_THRESHOLD_MS,
        Math.max(FAST_OPEN_MIN_HOLD_MS, elapsed + 450)
      );
      if (targetHold > elapsed) {
        await wait(targetHold - elapsed);
      }
    }

    // Start downward water curtain drop (2.5s cubic-bezier), revealing "Hailuo / Welcome to my site!"
    if (waveBox) {
      waveBox.classList.add("run");
    }

    // +2000ms: fade out welcome screen, begin 4K Makoto Yuki splash entrance
    await wait(2000);
    if (loadingTextBox) {
      loadingTextBox.classList.add("is-fading");
    }
    if (loadingEl) {
      loadingEl.classList.add("is-fading");
    }
    isOpeningFinished = true;
    safePlay(movie1);

    // +1000ms: hide loading curtain and fade in hologram shards overlay
    await wait(1000);
    if (loadingEl) {
      loadingEl.classList.add("is-hidden");
    }
    if (particleEl) {
      particleEl.classList.add("is-visible");
    }

    // +800ms: reveal right-side Persona 3 Reload menu items
    await wait(800);
    if (menuEl) {
      menuEl.classList.add("is-ready");
    }

    // +300ms: reveal top-left "Profile of / Hailuo" (matching p3re.jp/en/ .fv-text)
    await wait(300);
    if (fvTextEl) {
      fvTextEl.classList.add("run");
    }

    // Slash white+pink selection wedge across the first item (Blog)
    await wait(60);
    setActive(0);

    // If visitor opened a deep link (#projects or #link), enter that section automatically
    if (window.location.hash === "#projects" || window.location.hash === "#link") {
      await wait(260);
      syncSubViewFromHash();
    }
  }

  window.addEventListener("resize", handleResize);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runOpeningSequence);
  } else {
    runOpeningSequence();
  }
})();
