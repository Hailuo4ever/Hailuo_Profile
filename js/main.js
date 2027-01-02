(function () {
  "use strict";

  const loadingEl = document.getElementById("loading");
  const loadingTextBox = document.querySelector("#loading .loading-text-box");
  const waveBox = document.querySelector("#loading .wave-box");
  const loadingPanel = document.querySelector("#loading .loading-progress-panel");
  const loadingFillEl = document.querySelector("#loading .loading-progress-fill");
  const loadingPctEl = document.querySelector("#loading .loading-progress-pct");
  const loadingStatusEl = document.querySelector("#loading .loading-progress-label");
  const movieContainer = document.querySelector(".pc-fv-movie");
  const movie1 = document.getElementById("pc-fv-movie1");
  const movie2 = document.getElementById("pc-fv-movie2");
  const posterEl = document.getElementById("pc-fv-poster");
  const overlayEl = document.querySelector(".fv-overlay");
  const particleEl = document.querySelector(".fv-overlay .particle");
  const fvTextEl = document.querySelector(".fv-text");
  const menuEl = document.querySelector(".p3r-menu");
  const menuRows = Array.from(document.querySelectorAll(".p3r-menu-row"));
  const menuItems = Array.from(document.querySelectorAll(".p3r-item"));

  const LOADING_SHOW_THRESHOLD_MS = 2000;
  const FAST_OPEN_MIN_HOLD_MS = 1100;
  const FETCH_TTFB_TIMEOUT_MS = 15000;
  const FETCH_STALL_TIMEOUT_MS = 12000;
  const DOWNGRADE_PROBE_MS = 2200;
  const DOWNGRADE_NO_DATA_MS = 4500;
  const MOBILE_VIDEO_PROBE_MS = 3500;
  const MOBILE_FONT_TIMEOUT_MS = 4000;
  const MOBILE_IMAGE_MAX_RETRIES = 1;

  // Target all mobile browsers & in-app WebViews (Huawei/HarmonyOS, WeChat, QQ, Safari, Android, etc.) — leave desktop untouched
  const USER_AGENT = navigator.userAgent || "";
  const IS_IOS_DEVICE =
    /iPhone|iPad|iPod/i.test(USER_AGENT) ||
    (/Macintosh/i.test(USER_AGENT) && navigator.maxTouchPoints > 1);
  const IS_MOBILE_DEVICE =
    IS_IOS_DEVICE ||
    /Android|Mobile|HarmonyOS|OpenHarmony|HMOS|HuaweiBrowser|ArkWeb|MiuiBrowser|HeyTapBrowser|VivoBrowser|UCBrowser|Quark|MQQBrowser/i.test(
      USER_AGENT
    );
  const IS_WECHAT_MOBILE = IS_MOBILE_DEVICE && /MicroMessenger|wxwork/i.test(USER_AGENT);
  const IS_IOS_WEBVIEW =
    IS_IOS_DEVICE &&
    /AppleWebKit/i.test(USER_AGENT) &&
    !/Safari/i.test(USER_AGENT);
  const IS_ANDROID_WEBVIEW =
    /Android/i.test(USER_AGENT) && /;\s*wv\)|XWEB\/|TBS\//i.test(USER_AGENT);
  const IS_KNOWN_MOBILE_IN_APP =
    IS_MOBILE_DEVICE &&
    /MicroMessenger|wxwork|QQ\/|MQQBrowser|Qzone|Weibo|DingTalk|Lark|Feishu|AlipayClient|AliApp|Aweme|BytedanceWebview|NewsArticle|baiduboxapp|ZhihuHybrid|BiliApp|XiaoHongShu|Line\/|FBAN|FBAV|Instagram|Twitter/i.test(
      USER_AGENT
    );
  const IS_MOBILE_IN_APP =
    IS_WECHAT_MOBILE || IS_IOS_WEBVIEW || IS_ANDROID_WEBVIEW || IS_KNOWN_MOBILE_IN_APP;
  const IS_MOBILE_COMPAT = IS_MOBILE_DEVICE || IS_MOBILE_IN_APP;

  if (IS_MOBILE_COMPAT && document.documentElement) {
    document.documentElement.classList.add("p3r-mobile-compat");
    if (IS_MOBILE_IN_APP) {
      document.documentElement.classList.add("p3r-mobile-in-app");
    }
  }

  const VIDEO_TIERS = {
    "4k": {
      id: "4k",
      introSrc: (movie1 && movie1.dataset.src4k) || "assets/fv_intro_4k.mp4",
      loopSrc: (movie2 && movie2.dataset.src4k) || "assets/fv_loop_4k.mp4",
      introBytes: 7362520,
      loopBytes: 6962482,
      nextLower: "1080p",
    },
    "1080p": {
      id: "1080p",
      introSrc: (movie1 && movie1.dataset.src1080p) || "assets/fv_intro_1080p.mp4",
      loopSrc: (movie2 && movie2.dataset.src1080p) || "assets/fv_loop_1080p.mp4",
      introBytes: 1737044,
      loopBytes: 1531319,
      nextLower: "720p",
    },
    "720p": {
      id: "720p",
      introSrc: (movie1 && movie1.dataset.src720p) || "assets/fv_intro_720p.mp4",
      loopSrc: (movie2 && movie2.dataset.src720p) || "assets/fv_loop_720p.mp4",
      introBytes: 866943,
      loopBytes: 754250,
      nextLower: null,
    },
  };

  let activeIndex = 0;
  let hasEnteredLoop = false;
  let isOpeningFinished = false;
  let isOpeningSubView = false;
  let isSyncingHash = false;
  let activeBlobUrls = [];
  let removePendingGestureFallback = null;
  let mobileInAppTierId = "720p";
  let hasMobileLoopLoaded = false;
  let hasMobileVideoRenderedFrame = false;

  /* ========================================================================
     1. Exact 16:9 Cover Scaling Matching p3re.jp/en/ (resizeMovie & resizeParticle)
     ======================================================================== */
  function resizeMovie() {
    if (!movieContainer) return;
    const containerW = movieContainer.clientWidth;
    const containerH = movieContainer.clientHeight;
    const ratio = 16 / 9;

    const mediaEls = IS_MOBILE_COMPAT ? [movie1, movie2, posterEl] : [movie1, movie2];
    mediaEls.forEach((media) => {
      if (!media) return;
      if (containerW / ratio < containerH) {
        const scaledW = Math.ceil(containerH * ratio);
        media.style.width = `${scaledW}px`;
        media.style.height = `${containerH}px`;
        media.style.top = "0px";
      } else {
        const scaledH = Math.ceil(containerW / ratio);
        media.style.width = `${containerW}px`;
        media.style.height = `${scaledH}px`;
        media.style.top = `${(containerH - scaledH) / 2}px`;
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
  function setActive(index, options) {
    if (!menuItems.length) return;
    const normalized = ((index % menuItems.length) + menuItems.length) % menuItems.length;
    const changed = normalized !== activeIndex;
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

    if (changed && options && options.playSound && window.P3RAudio) {
      window.P3RAudio.playSfx("menuHover");
    }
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
    if (
      window.location.hash === "#projects" ||
      window.location.hash === "#links" ||
      window.location.hash === "#link"
    ) {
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
    if (updateHash) pushViewHash("#links");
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
      } else if (hash === "#links" || hash === "#link") {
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
        setActive(idx, { playSound: true });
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
        setActive(idx, { playSound: true });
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
          if (window.P3RAudio) window.P3RAudio.playSfx("menuConfirm");
          isOpeningSubView = true;
          window.setTimeout(() => {
            isOpeningSubView = false;
            openProjectsView(idx, true);
          }, 125);
          return;
        }

        if ((key === "links" || key === "link") && window.P3RLinks) {
          event.preventDefault();
          setActive(idx);
          triggerConfirmFlash(item);
          if (window.P3RAudio) window.P3RAudio.playSfx("menuConfirm");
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

      if (
        event.target &&
        typeof event.target.closest === "function" &&
        event.target.closest(".p3r-audio-dock")
      ) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
        event.preventDefault();
        setActive(activeIndex + 1, { playSound: true });
      } else if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
        event.preventDefault();
        setActive(activeIndex - 1, { playSound: true });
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
      if (window.P3RAudio) {
        window.P3RAudio.restoreAfterNavigation();
      }
      if (isOpeningFinished) {
        if (!isSubViewOpen()) {
          setActive(activeIndex);
        }
        if (hasEnteredLoop) {
          if (movie2 && movie2.paused) {
            if (IS_MOBILE_COMPAT) {
              playWithGestureFallback(movie2);
            } else {
              safePlay(movie2);
            }
          }
        } else if (movie1 && movie1.paused && !movie1.ended) {
          if (IS_MOBILE_COMPAT) {
            playWithGestureFallback(movie1);
          } else {
            safePlay(movie1);
          }
        }
      }
    });
  }

  /* ========================================================================
     3. Adaptive Multi-Tier Strict Full-Asset Preloader
        - Picks an optimal video tier (4K / 1080p / 720p) using viewport DPR,
          Network Information hints, and live measured download throughput
        - Downloads 100% of intro + loop videos into in-memory Blob URLs with
          byte-integrity verification, stream stall watchdog, and auto-retry
        - Never dismisses #loading until ALL critical assets (fonts, hologram
          image, intro video, and loop video) are fully downloaded AND decoded
        - <= 2.0s: skips loading bar UI and enters wave-drop directly
        - >  2.0s: fades in P3R LOADING panel with real byte-accurate progress
     ======================================================================== */
  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function waitForOnlineOrDelay(ms) {
    return new Promise((resolve) => {
      if (navigator.onLine) {
        window.setTimeout(resolve, ms);
        return;
      }
      let settled = false;
      function done() {
        if (settled) return;
        settled = true;
        window.removeEventListener("online", done);
        window.clearTimeout(timer);
        resolve();
      }
      const timer = window.setTimeout(done, ms);
      window.addEventListener("online", done, { once: true });
    });
  }

  function safePlay(video) {
    if (!video) return Promise.resolve(false);
    try {
      const p = video.play();
      if (p && typeof p.then === "function") {
        return p.then(
          () => true,
          () => false
        );
      }
      return Promise.resolve(true);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function clearPendingGestureFallback() {
    if (typeof removePendingGestureFallback === "function") {
      removePendingGestureFallback();
      removePendingGestureFallback = null;
    }
  }

  function invokeWeChatPlay(fn) {
    if (!IS_WECHAT_MOBILE || typeof fn !== "function") return;
    if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === "function") {
      try {
        window.WeixinJSBridge.invoke("getNetworkType", {}, fn);
        return;
      } catch (_) {
        // Fall through to direct call
      }
    }
    document.addEventListener(
      "WeixinJSBridgeReady",
      () => {
        if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === "function") {
          try {
            window.WeixinJSBridge.invoke("getNetworkType", {}, fn);
            return;
          } catch (_) {
            // Fall through to direct call
          }
        }
        fn();
      },
      { once: true }
    );
  }

  function playWithGestureFallback(video) {
    return safePlay(video).then((started) => {
      if (started || !video) {
        if (started) clearPendingGestureFallback();
        return started;
      }

      clearPendingGestureFallback();

      function resumeOnGesture() {
        const target = hasEnteredLoop ? movie2 : movie1;
        if (!target || !target.paused) {
          clearPendingGestureFallback();
          return;
        }
        if (IS_MOBILE_COMPAT) {
          safePlay(target).then((ok) => {
            if (ok) clearPendingGestureFallback();
          });
        } else {
          clearPendingGestureFallback();
          safePlay(target);
        }
      }

      if (IS_MOBILE_COMPAT) {
        window.addEventListener("pointerdown", resumeOnGesture, { passive: true });
        window.addEventListener("touchstart", resumeOnGesture, { passive: true });
        window.addEventListener("click", resumeOnGesture, { passive: true });
        window.addEventListener("keydown", resumeOnGesture);
      } else {
        window.addEventListener("pointerdown", resumeOnGesture, { once: true, passive: true });
        window.addEventListener("keydown", resumeOnGesture, { once: true });
      }

      removePendingGestureFallback = () => {
        window.removeEventListener("pointerdown", resumeOnGesture);
        window.removeEventListener("keydown", resumeOnGesture);
        if (IS_MOBILE_COMPAT) {
          window.removeEventListener("touchstart", resumeOnGesture);
          window.removeEventListener("click", resumeOnGesture);
        }
      };

      if (IS_WECHAT_MOBILE) {
        invokeWeChatPlay(() => {
          const target = hasEnteredLoop ? movie2 : movie1;
          if (!target || !target.paused) {
            clearPendingGestureFallback();
            return;
          }
          safePlay(target).then((ok) => {
            if (ok) clearPendingGestureFallback();
          });
        });
      }

      return false;
    });
  }

  function getRequestedQualityParam() {
    try {
      const param = new URLSearchParams(window.location.search).get("quality");
      if (param && VIDEO_TIERS[param]) {
        return param;
      }
    } catch (_) {
      // Ignore invalid URLSearchParams environments
    }
    return null;
  }

  function selectInitialVideoTier() {
    const requested = getRequestedQualityParam();
    if (requested) {
      return { tierId: requested, locked: true };
    }

    if (IS_MOBILE_COMPAT) {
      const viewW = Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0);
      return { tierId: viewW > 750 ? "1080p" : "720p", locked: false };
    }

    const conn =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection ||
      null;

    let networkCapsTo1080p = false;
    if (conn) {
      if (conn.saveData) {
        return { tierId: "720p", locked: false };
      }
      const eff = String(conn.effectiveType || "").toLowerCase();
      if (eff === "slow-2g" || eff === "2g") {
        return { tierId: "720p", locked: false };
      }
      if (eff === "3g" || (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 8)) {
        networkCapsTo1080p = true;
      }
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const viewW = Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0);
    const viewH = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
    const physW = viewW * dpr;
    const physH = viewH * dpr;

    if (viewW <= 750 && physW <= 1280) {
      return { tierId: "720p", locked: false };
    }

    const lowMemory = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2;
    if (!networkCapsTo1080p && !lowMemory && (physW > 2200 || physH > 1250)) {
      return { tierId: "4k", locked: false };
    }

    return { tierId: "1080p", locked: false };
  }

  function chooseFasterLowerTier(currentTierId, receivedBytes, elapsedMs) {
    const current = VIDEO_TIERS[currentTierId];
    if (!current || !current.nextLower) return null;

    if (receivedBytes <= 0) {
      return elapsedMs >= DOWNGRADE_NO_DATA_MS ? current.nextLower : null;
    }
    if (elapsedMs < DOWNGRADE_PROBE_MS) return null;

    const bytesPerSec = receivedBytes / (elapsedMs / 1000);
    if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return null;

    const remainingCurrentBytes =
      Math.max(0, current.introBytes - receivedBytes) + current.loopBytes;
    const estCurrentRemainingSec = remainingCurrentBytes / bytesPerSec;

    const nextTier = VIDEO_TIERS[current.nextLower];
    const nextTotalBytes = nextTier.introBytes + nextTier.loopBytes;
    const estNextSec = nextTotalBytes / bytesPerSec;

    if (estCurrentRemainingSec <= 6.5) return null;
    if (estNextSec + 0.8 >= estCurrentRemainingSec * 0.72) return null;

    // If downgrading from 4K on a very slow connection, jump straight to 720p
    if (currentTierId === "4k" && estNextSec > 9.0 && VIDEO_TIERS["720p"]) {
      return "720p";
    }
    return current.nextLower;
  }

  async function fetchVideoBlob(url, expectedBytes, hooks) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const startTime = performance.now();
    let ttfbTimer = 0;
    let stallTimer = 0;
    let abortReason = null;
    let downgradeTarget = null;

    function clearTimers() {
      window.clearTimeout(ttfbTimer);
      window.clearTimeout(stallTimer);
    }

    function abortWith(reason, nextTier) {
      if (abortReason) return;
      abortReason = reason;
      downgradeTarget = nextTier || null;
      clearTimers();
      if (controller) {
        try {
          controller.abort();
        } catch (_) {
          // Ignore abort errors
        }
      }
    }

    function resetStallTimer() {
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => {
        abortWith("stall");
      }, FETCH_STALL_TIMEOUT_MS);
    }

    ttfbTimer = window.setTimeout(() => {
      abortWith("ttfb");
    }, FETCH_TTFB_TIMEOUT_MS);

    let probeTimer = 0;
    if (hooks && typeof hooks.shouldDowngrade === "function") {
      probeTimer = window.setTimeout(() => {
        if (abortReason) return;
        const target = hooks.shouldDowngrade(0, performance.now() - startTime);
        if (target) {
          abortWith("downgrade", target);
        }
      }, DOWNGRADE_NO_DATA_MS);
    }

    try {
      const response = await window.fetch(url, {
        cache: "default",
        signal: controller ? controller.signal : undefined,
      });

      window.clearTimeout(ttfbTimer);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`);
      }

      const contentLengthHeader = response.headers.get("Content-Length");
      const contentEncoding = response.headers.get("Content-Encoding");
      const headerTotal = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;
      const totalBytes = Number.isFinite(headerTotal) && headerTotal > 0 ? headerTotal : expectedBytes;

      if (response.body && typeof response.body.getReader === "function") {
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;
        resetStallTimer();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value || value.byteLength === 0) continue;

          window.clearTimeout(probeTimer);
          resetStallTimer();
          chunks.push(value);
          received += value.byteLength;

          if (hooks && typeof hooks.onProgress === "function") {
            hooks.onProgress(received, totalBytes);
          }

          if (hooks && typeof hooks.shouldDowngrade === "function") {
            const target = hooks.shouldDowngrade(received, performance.now() - startTime);
            if (target) {
              abortWith("downgrade", target);
              try {
                await reader.cancel();
              } catch (_) {
                // Ignore cancel errors
              }
              const err = new Error("Downgrade requested");
              err.isDowngrade = true;
              err.nextTier = target;
              throw err;
            }
          }
        }

        if (received <= 0) {
          throw new Error(`Empty response for ${url}`);
        }
        if (headerTotal > 0 && !contentEncoding && received < headerTotal) {
          throw new Error(`Truncated video stream (${received}/${headerTotal}) for ${url}`);
        }

        if (hooks && typeof hooks.onProgress === "function") {
          hooks.onProgress(received, Math.max(received, totalBytes));
        }

        const blob = new Blob(chunks, { type: "video/mp4" });
        return {
          blobUrl: URL.createObjectURL(blob),
          bytes: received,
        };
      }

      // Fallback for browsers without ReadableStream body reader
      resetStallTimer();
      const blob = await response.blob();
      if (!blob || blob.size <= 0) {
        throw new Error(`Empty blob for ${url}`);
      }
      if (headerTotal > 0 && !contentEncoding && blob.size < headerTotal) {
        throw new Error(`Truncated blob (${blob.size}/${headerTotal}) for ${url}`);
      }
      if (hooks && typeof hooks.onProgress === "function") {
        hooks.onProgress(blob.size, blob.size);
      }
      return {
        blobUrl: URL.createObjectURL(blob),
        bytes: blob.size,
      };
    } catch (err) {
      if (abortReason === "downgrade" && downgradeTarget) {
        const downgradeErr = new Error("Downgrade requested");
        downgradeErr.isDowngrade = true;
        downgradeErr.nextTier = downgradeTarget;
        throw downgradeErr;
      }
      if (abortReason === "stall" || abortReason === "ttfb") {
        const stallErr = new Error(`Video stream ${abortReason} timeout`);
        stallErr.isTimeout = true;
        throw stallErr;
      }
      throw err;
    } finally {
      clearTimers();
      window.clearTimeout(probeTimer);
    }
  }

  function attachAndDecodeVideo(videoEl, src, isBlobUrl) {
    if (!videoEl) return Promise.resolve();
    const minReadyState = isBlobUrl ? 2 : 4;

    return new Promise((resolve, reject) => {
      let settled = false;
      let timeoutId = 0;

      function cleanup() {
        window.clearTimeout(timeoutId);
        videoEl.removeEventListener("canplaythrough", onReady);
        videoEl.removeEventListener("canplay", onReady);
        videoEl.removeEventListener("loadeddata", onReady);
        videoEl.removeEventListener("error", onError);
      }

      function done() {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      }

      function fail(err) {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      }

      function onReady() {
        if (videoEl.readyState >= minReadyState) {
          done();
        }
      }

      function onError() {
        fail(new Error(`Failed to decode video: ${src}`));
      }

      videoEl.addEventListener("canplaythrough", onReady);
      videoEl.addEventListener("canplay", onReady);
      videoEl.addEventListener("loadeddata", onReady);
      videoEl.addEventListener("error", onError);

      timeoutId = window.setTimeout(() => {
        if (videoEl.readyState >= 2) {
          done();
        } else {
          fail(new Error(`Timed out decoding video: ${src}`));
        }
      }, 15000);

      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.preload = "auto";
      videoEl.src = src;
      try {
        videoEl.load();
      } catch (_) {
        // Ignore load exceptions
      }

      if (videoEl.readyState >= minReadyState) {
        done();
      }
    });
  }

  async function loadCriticalFonts(state) {
    if (!document.fonts) {
      state.fontsDone = true;
      return;
    }

    const heroFaces = [
      '400 1em "Cormorant Garamond"',
      '400 1em "Urbanist"',
      '700 1em "Urbanist"',
      'italic 900 1em "Archivo"',
    ];

    const loadTask = (async () => {
      if (typeof document.fonts.load === "function") {
        await Promise.all(
          heroFaces.map((face) => document.fonts.load(face).catch(() => []))
        );
        const missingFaces = heroFaces.filter(
          (face) => typeof document.fonts.check === "function" && !document.fonts.check(face)
        );
        if (missingFaces.length > 0) {
          await waitForOnlineOrDelay(1200);
          await Promise.all(
            missingFaces.map((face) => document.fonts.load(face).catch(() => []))
          );
        }
      }
      if (document.fonts.ready && typeof document.fonts.ready.then === "function") {
        await document.fonts.ready;
      }
    })().catch(() => {});

    try {
      if (IS_MOBILE_COMPAT) {
        await Promise.race([loadTask, wait(MOBILE_FONT_TIMEOUT_MS)]);
      } else {
        await loadTask;
      }
    } catch (_) {
      // Proceed if font API throws unexpectedly
    } finally {
      state.fontsDone = true;
    }
  }

  async function loadHologramImage(state) {
    if (!particleEl) {
      state.imageDone = true;
      return;
    }

    const baseSrc = particleEl.getAttribute("src") || "assets/fv_hologram.webp";
    let attempt = particleEl.complete && particleEl.naturalWidth === 0 ? 1 : 0;

    while (true) {
      if (particleEl.complete && particleEl.naturalWidth > 0) {
        if (typeof particleEl.decode === "function") {
          try {
            await particleEl.decode();
          } catch (_) {
            // Image is already loaded even if decode() rejects
          }
        }
        state.imageDone = true;
        return;
      }

      const loaded = await new Promise((resolve) => {
        let finished = false;
        function done(ok) {
          if (finished) return;
          finished = true;
          particleEl.removeEventListener("load", onLoad);
          particleEl.removeEventListener("error", onError);
          window.clearTimeout(timer);
          resolve(ok);
        }
        function onLoad() {
          done(particleEl.naturalWidth > 0);
        }
        function onError() {
          done(false);
        }
        const timer = window.setTimeout(
          () => done(false),
          IS_MOBILE_COMPAT ? 4000 : 15000
        );
        particleEl.addEventListener("load", onLoad, { once: true });
        particleEl.addEventListener("error", onError, { once: true });

        if (attempt > 0) {
          const sep = baseSrc.includes("?") ? "&" : "?";
          particleEl.src = `${baseSrc}${sep}retry=${attempt}`;
        }
      });

      if (loaded) {
        if (typeof particleEl.decode === "function") {
          try {
            await particleEl.decode();
          } catch (_) {
            // Ignore decode rejection after successful load
          }
        }
        state.imageDone = true;
        return;
      }

      attempt += 1;
      if (IS_MOBILE_COMPAT && attempt > MOBILE_IMAGE_MAX_RETRIES) {
        state.imageDone = true;
        return;
      }
      const delay = Math.min(4000, 1000 * attempt);
      await waitForOnlineOrDelay(delay);
    }
  }

  function configureMobileVideo(videoEl, enableAutoplay) {
    if (!videoEl) return;
    videoEl.controls = false;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.playsInline = true;
    videoEl.disablePictureInPicture = true;
    videoEl.disableRemotePlayback = true;
    videoEl.removeAttribute("controls");
    videoEl.setAttribute("muted", "");
    videoEl.setAttribute("playsinline", "");
    videoEl.setAttribute("webkit-playsinline", "true");
    videoEl.setAttribute("x5-playsinline", "true");
    videoEl.setAttribute("disablepictureinpicture", "");
    videoEl.setAttribute("disableremoteplayback", "");
    videoEl.setAttribute("controlslist", "nodownload nofullscreen noremoteplayback");
    if (enableAutoplay) {
      videoEl.autoplay = true;
      videoEl.setAttribute("autoplay", "");
    } else {
      videoEl.autoplay = false;
      videoEl.removeAttribute("autoplay");
    }
    if (!videoEl.dataset.p3rFsGuarded) {
      videoEl.dataset.p3rFsGuarded = "1";
      videoEl.addEventListener("webkitbeginfullscreen", () => {
        try {
          if (typeof videoEl.webkitExitFullscreen === "function") {
            videoEl.webkitExitFullscreen();
          }
        } catch (_) {
          // Ignore exit errors
        }
      });
    }
  }

  function hideMobilePoster() {
    if (!posterEl || hasMobileVideoRenderedFrame) return;
    hasMobileVideoRenderedFrame = true;
    posterEl.classList.add("is-hidden");
  }

  function hasDecodedVideoFrame(videoEl) {
    return (
      Boolean(videoEl) &&
      !videoEl.paused &&
      videoEl.readyState >= 2 &&
      videoEl.videoWidth > 0 &&
      videoEl.videoHeight > 0 &&
      videoEl.currentTime > 0.04
    );
  }

  function bindMobilePosterDismiss(videoEl) {
    if (!IS_MOBILE_COMPAT || !videoEl || !posterEl) return;
    function onFrame() {
      if (hasMobileVideoRenderedFrame) {
        videoEl.removeEventListener("timeupdate", onFrame);
        videoEl.removeEventListener("playing", onPlaying);
        return;
      }
      if (hasDecodedVideoFrame(videoEl)) {
        hideMobilePoster();
        videoEl.removeEventListener("timeupdate", onFrame);
        videoEl.removeEventListener("playing", onPlaying);
      }
    }
    function onPlaying() {
      if (videoEl === movie1) {
        ensureMobileLoopVideoLoaded();
      }
      if (hasDecodedVideoFrame(videoEl)) {
        hideMobilePoster();
        videoEl.removeEventListener("timeupdate", onFrame);
        videoEl.removeEventListener("playing", onPlaying);
      }
    }
    videoEl.addEventListener("timeupdate", onFrame);
    videoEl.addEventListener("playing", onPlaying);
  }

  function ensureMobileLoopVideoLoaded() {
    if (!IS_MOBILE_COMPAT || hasMobileLoopLoaded || !movie2) return;
    hasMobileLoopLoaded = true;
    const tier = VIDEO_TIERS[mobileInAppTierId] || VIDEO_TIERS["720p"];
    configureMobileVideo(movie2, false);
    movie2.loop = true;
    movie2.preload = "auto";
    movie2.src = tier.loopSrc;
    bindMobilePosterDismiss(movie2);
    try {
      movie2.load();
    } catch (_) {
      // Ignore load exceptions
    }
  }

  function loadMobilePosterFallback(timeoutMs) {
    if (!IS_MOBILE_COMPAT || !posterEl) return Promise.resolve();
    const posterSrc = posterEl.dataset && posterEl.dataset.src;
    if (!posterSrc) return Promise.resolve();

    return new Promise((resolve) => {
      let settled = false;
      let timerId = 0;

      function finish(loaded) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timerId);
        posterEl.removeEventListener("load", onLoad);
        posterEl.removeEventListener("error", onError);
        if (loaded) {
          posterEl.classList.add("is-ready");
        }
        resolve();
      }

      function onLoad() {
        finish(posterEl.naturalWidth > 0);
      }

      function onError() {
        finish(false);
      }

      posterEl.addEventListener("load", onLoad, { once: true });
      posterEl.addEventListener("error", onError, { once: true });
      timerId = window.setTimeout(() => finish(posterEl.complete && posterEl.naturalWidth > 0), timeoutMs);

      posterEl.src = posterSrc;
      if (posterEl.complete && posterEl.naturalWidth > 0) {
        finish(true);
      }
    });
  }

  function probeDirectVideoForMobileInApp(videoEl, src, onProgress, timeoutMs) {
    if (!videoEl) return Promise.resolve(true);

    return new Promise((resolve) => {
      let settled = false;
      let timerId = 0;

      function reportBuffered() {
        if (typeof onProgress !== "function") return;
        let ratio = 0;
        if (videoEl.readyState >= 2) {
          ratio = 1;
        } else {
          try {
            if (
              Number.isFinite(videoEl.duration) &&
              videoEl.duration > 0 &&
              videoEl.buffered &&
              videoEl.buffered.length > 0
            ) {
              const end = videoEl.buffered.end(videoEl.buffered.length - 1);
              ratio = Math.max(0, Math.min(0.95, end / videoEl.duration));
            }
          } catch (_) {
            // Ignore transient buffered range errors
          }
          if (videoEl.readyState >= 1 && ratio < 0.2) {
            ratio = 0.2;
          }
        }
        onProgress(ratio);
      }

      function finish(decoded) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timerId);
        videoEl.removeEventListener("loadedmetadata", onEvent);
        videoEl.removeEventListener("progress", onEvent);
        videoEl.removeEventListener("loadeddata", onEvent);
        videoEl.removeEventListener("canplay", onEvent);
        videoEl.removeEventListener("canplaythrough", onEvent);
        videoEl.removeEventListener("error", onError);
        resolve(decoded);
      }

      function onEvent() {
        reportBuffered();
        if (videoEl.readyState >= 2) {
          finish(true);
        }
      }

      function onError() {
        finish(false);
      }

      videoEl.addEventListener("loadedmetadata", onEvent);
      videoEl.addEventListener("progress", onEvent);
      videoEl.addEventListener("loadeddata", onEvent);
      videoEl.addEventListener("canplay", onEvent);
      videoEl.addEventListener("canplaythrough", onEvent);
      videoEl.addEventListener("error", onError);

      timerId = window.setTimeout(() => {
        finish(videoEl.readyState >= 2);
      }, timeoutMs);

      configureMobileVideo(videoEl, IS_MOBILE_IN_APP);
      videoEl.preload = "auto";
      videoEl.src = src;
      bindMobilePosterDismiss(videoEl);
      try {
        videoEl.load();
      } catch (_) {
        // Ignore load exceptions
      }

      onEvent();
    });
  }

  async function loadVideosForMobile(state, tierId) {
    mobileInAppTierId = VIDEO_TIERS[tierId] ? tierId : "720p";
    const tier = VIDEO_TIERS[mobileInAppTierId];
    state.introReceived = 0;
    state.introTotal = tier.introBytes;
    state.loopReceived = 0;
    state.loopTotal = 0;
    state.setStatus("Preparing Scene");

    // Load a lightweight static WebP poster alongside direct intro video probing so mobile browsers
    // (Huawei, WeChat, Android, iOS) never hit blob: SurfaceView black screens or blank backgrounds.
    await Promise.all([
      loadMobilePosterFallback(2500),
      probeDirectVideoForMobileInApp(
        movie1,
        tier.introSrc,
        (ratio) => {
          state.introReceived = Math.round(tier.introBytes * ratio);
        },
        MOBILE_VIDEO_PROBE_MS
      ),
    ]);

    state.introReceived = tier.introBytes;
    state.videosDecoded = true;
  }

  async function loadVideosDirectForFileProtocol(state, tierId) {
    const tier = VIDEO_TIERS[tierId] || VIDEO_TIERS["1080p"];
    state.setStatus("Preparing Scene");
    await Promise.all([
      attachAndDecodeVideo(movie1, tier.introSrc, false),
      attachAndDecodeVideo(movie2, tier.loopSrc, false),
    ]);
    state.introReceived = tier.introBytes;
    state.introTotal = tier.introBytes;
    state.loopReceived = tier.loopBytes;
    state.loopTotal = tier.loopBytes;
    state.videosDecoded = true;
  }

  async function loadVideosStrict(state) {
    if (!movie1 && !movie2) {
      state.videosDecoded = true;
      return;
    }

    const initial = selectInitialVideoTier();
    let tierId = initial.tierId;
    const isQualityLocked = initial.locked;

    // file:// local preview cannot fetch() local assets due to browser CORS; load directly
    if (window.location.protocol === "file:") {
      await loadVideosDirectForFileProtocol(state, tierId);
      return;
    }

    if (IS_MOBILE_COMPAT) {
      await loadVideosForMobile(state, tierId);
      return;
    }

    let introResult = null;
    let loopResult = null;
    let introRetries = 0;
    let loopRetries = 0;
    let adaptingUntil = 0;

    function revokeTrackedBlob(blobUrl) {
      if (!blobUrl) return;
      try {
        URL.revokeObjectURL(blobUrl);
      } catch (_) {
        // Ignore revoke errors
      }
      activeBlobUrls = activeBlobUrls.filter((u) => u !== blobUrl);
    }

    function setDownloadStatus(defaultLabel) {
      if (performance.now() < adaptingUntil) {
        state.setStatus("Adapting Stream");
      } else {
        state.setStatus(defaultLabel);
      }
    }

    function syncTotalsForTier(id) {
      const t = VIDEO_TIERS[id];
      if (!introResult) {
        state.introReceived = 0;
        state.introTotal = t.introBytes;
      }
      if (!loopResult) {
        state.loopReceived = 0;
        state.loopTotal = t.loopBytes;
      }
    }

    syncTotalsForTier(tierId);

    while (true) {
      const tier = VIDEO_TIERS[tierId];

      // Step 1: Fully download intro video into RAM (probing real speed for adaptive downgrade)
      if (!introResult && movie1) {
        try {
          if (!navigator.onLine) {
            state.setStatus("Offline · Wait");
            await waitForOnlineOrDelay(2500);
          }
          setDownloadStatus(introRetries > 0 ? "Reconnecting..." : "Preparing Scene");

          introResult = await fetchVideoBlob(tier.introSrc, tier.introBytes, {
            onProgress(received, total) {
              state.introReceived = received;
              state.introTotal = total;
              setDownloadStatus(introRetries > 0 ? "Reconnecting..." : "Preparing Scene");
            },
            shouldDowngrade(received, elapsedMs) {
              if (isQualityLocked) return null;
              return chooseFasterLowerTier(tierId, received, elapsedMs);
            },
          });
          activeBlobUrls.push(introResult.blobUrl);
          introRetries = 0;
        } catch (err) {
          if (err && err.isDowngrade && err.nextTier && VIDEO_TIERS[err.nextTier]) {
            tierId = err.nextTier;
            syncTotalsForTier(tierId);
            adaptingUntil = performance.now() + 1400;
            state.setStatus("Adapting Stream");
            continue;
          }

          introRetries += 1;
          if (!isQualityLocked && tier.nextLower && VIDEO_TIERS[tier.nextLower]) {
            tierId = tier.nextLower;
            syncTotalsForTier(tierId);
            adaptingUntil = performance.now() + 1400;
            state.setStatus("Adapting Stream");
            await waitForOnlineOrDelay(500);
            continue;
          }

          state.setStatus(navigator.onLine ? "Reconnecting..." : "Offline · Wait");
          const backoff = Math.min(5000, 1200 * introRetries);
          await waitForOnlineOrDelay(backoff);
          continue;
        }
      }

      // Step 2: Fully download loop video into RAM (zero bandwidth contention with intro)
      if (!loopResult && movie2) {
        try {
          if (!navigator.onLine) {
            state.setStatus("Offline · Wait");
            await waitForOnlineOrDelay(2500);
          }
          setDownloadStatus(loopRetries > 0 ? "Reconnecting..." : "Preparing Scene");

          const loopTier = VIDEO_TIERS[tierId];
          loopResult = await fetchVideoBlob(loopTier.loopSrc, loopTier.loopBytes, {
            onProgress(received, total) {
              state.loopReceived = received;
              state.loopTotal = total;
              setDownloadStatus(loopRetries > 0 ? "Reconnecting..." : "Preparing Scene");
            },
          });
          activeBlobUrls.push(loopResult.blobUrl);
          loopRetries = 0;
        } catch (_) {
          loopRetries += 1;
          if (
            !isQualityLocked &&
            loopRetries >= 2 &&
            tier.nextLower &&
            VIDEO_TIERS[tier.nextLower]
          ) {
            tierId = tier.nextLower;
            state.loopReceived = 0;
            state.loopTotal = VIDEO_TIERS[tierId].loopBytes;
            adaptingUntil = performance.now() + 1400;
            state.setStatus("Adapting Stream");
            await waitForOnlineOrDelay(600);
            continue;
          }

          state.setStatus(navigator.onLine ? "Reconnecting..." : "Offline · Wait");
          const backoff = Math.min(5000, 1200 * loopRetries);
          await waitForOnlineOrDelay(backoff);
          continue;
        }
      }

      // Step 3: Attach Blob URLs and confirm both videos decode cleanly before leaving loading
      try {
        state.setStatus("Decoding Scene");
        await Promise.all([
          introResult ? attachAndDecodeVideo(movie1, introResult.blobUrl, true) : Promise.resolve(),
          loopResult ? attachAndDecodeVideo(movie2, loopResult.blobUrl, true) : Promise.resolve(),
        ]);
        state.videosDecoded = true;
        return;
      } catch (_) {
        // Rare corrupt buffer: discard failed blobs and retry cleanly
        if (introResult) {
          revokeTrackedBlob(introResult.blobUrl);
          introResult = null;
        }
        if (loopResult) {
          revokeTrackedBlob(loopResult.blobUrl);
          loopResult = null;
        }
        if (!isQualityLocked && VIDEO_TIERS[tierId].nextLower) {
          tierId = VIDEO_TIERS[tierId].nextLower;
        }
        syncTotalsForTier(tierId);
        state.setStatus("Reconnecting...");
        await waitForOnlineOrDelay(1200);
      }
    }
  }

  async function waitForCriticalAssets() {
    const startTime = performance.now();
    let isResolved = false;
    let isPanelVisible = false;
    let displayPct = 0;
    let rafId = 0;
    let currentStatus = "Preparing Scene";

    const state = {
      fontsDone: false,
      imageDone: false,
      introReceived: 0,
      introTotal: VIDEO_TIERS["1080p"].introBytes,
      loopReceived: 0,
      loopTotal: VIDEO_TIERS["1080p"].loopBytes,
      videosDecoded: false,
      setStatus(label) {
        if (!label || label === currentStatus) return;
        currentStatus = label;
        if (loadingStatusEl) {
          loadingStatusEl.textContent = label;
        }
      },
    };

    function updateProgressVisual(pct) {
      const clamped = Math.max(0, Math.min(1, pct));
      if (loadingFillEl) {
        loadingFillEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
      }
      if (loadingPctEl) {
        loadingPctEl.textContent = `${Math.round(clamped * 100)}%`;
      }
    }

    function computeRealProgress() {
      const fontScore = state.fontsDone ? 0.05 : 0;
      const imgScore = state.imageDone ? 0.05 : 0;
      const totalVideoBytes = Math.max(1, state.introTotal + state.loopTotal);
      const receivedVideoBytes = Math.min(
        totalVideoBytes,
        state.introReceived + state.loopReceived
      );
      const downloadScore = (receivedVideoBytes / totalVideoBytes) * 0.85;
      const decodeScore = state.videosDecoded ? 0.05 : 0;
      const total = fontScore + imgScore + downloadScore + decodeScore;
      return isResolved ? 1 : Math.min(0.99, total);
    }

    // 2-Second Threshold: ONLY reveal the LOADING screen if still loading after 2000ms
    const thresholdTimer = window.setTimeout(() => {
      if (isResolved) return;
      isPanelVisible = true;
      displayPct = Math.max(0.02, computeRealProgress());
      if (loadingStatusEl) {
        loadingStatusEl.textContent = currentStatus;
      }
      updateProgressVisual(displayPct);
      if (loadingPanel) {
        loadingPanel.classList.add("is-visible");
      }

      function tickProgress() {
        if (isResolved) return;
        const target = computeRealProgress();
        // Keep progress monotonic even if quality tier downgrades mid-load
        if (target > displayPct) {
          displayPct += (target - displayPct) * 0.14;
          if (target - displayPct < 0.002) {
            displayPct = target;
          }
        }
        updateProgressVisual(displayPct);
        rafId = window.requestAnimationFrame(tickProgress);
      }
      rafId = window.requestAnimationFrame(tickProgress);
    }, LOADING_SHOW_THRESHOLD_MS);

    // Strictly await 100% completion of every critical asset before continuing
    await Promise.all([
      loadCriticalFonts(state),
      loadHologramImage(state),
      loadVideosStrict(state),
    ]);

    isResolved = true;
    window.clearTimeout(thresholdTimer);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    return {
      showedLoading: isPanelVisible,
      elapsed: performance.now() - startTime,
    };
  }

  function startIdleWallpaperLoop() {
    if (!movie2 || hasEnteredLoop) return;
    hasEnteredLoop = true;
    movie2.loop = true;
    movie2.muted = true;
    try {
      if (movie2.currentTime > 0.05) {
        movie2.currentTime = 0;
      }
    } catch (_) {
      // Ignore if metadata is not yet seekable
    }

    if (IS_MOBILE_COMPAT) {
      ensureMobileLoopVideoLoaded();
      const hideIntro = () => {
        if (movie1) {
          movie1.style.opacity = "0";
        }
      };
      if (movie2.readyState >= 2 && !movie2.paused) {
        hideIntro();
      } else {
        movie2.addEventListener("playing", hideIntro, { once: true });
        playWithGestureFallback(movie2).then((started) => {
          if (started && movie2.readyState >= 2) {
            hideIntro();
          }
        });
      }
      return;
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

    // Frame-aligned handoff: fv_intro (frames 0..152) -> fv_loop (frames 153..352 native loop)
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
    movie1.addEventListener("error", () => {
      if (IS_MOBILE_COMPAT && !isOpeningFinished) return;
      startIdleWallpaperLoop();
    });

    // Defensive fallback in case native loop ever emits ended
    movie2.addEventListener("ended", () => {
      movie2.currentTime = 0;
      if (IS_MOBILE_COMPAT) {
        playWithGestureFallback(movie2);
      } else {
        safePlay(movie2);
      }
    });

    // Resume live-wallpaper playback automatically when returning to the tab
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && isOpeningFinished) {
        if (hasEnteredLoop) {
          if (movie2.paused) {
            if (IS_MOBILE_COMPAT) {
              playWithGestureFallback(movie2);
            } else {
              safePlay(movie2);
            }
          }
        } else if (movie1 && movie1.paused && !movie1.ended) {
          if (IS_MOBILE_COMPAT) {
            playWithGestureFallback(movie1);
          } else {
            safePlay(movie1);
          }
        }
      }
    });

    // Guard against mobile browsers (e.g. Huawei Browser video assistant) forcibly hijacking background videos into fullscreen
    if (IS_MOBILE_COMPAT) {
      function exitHijackedFullscreen() {
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsEl !== movie1 && fsEl !== movie2) return;
        try {
          if (typeof document.exitFullscreen === "function") {
            const p = document.exitFullscreen();
            if (p && typeof p.catch === "function") p.catch(() => {});
          } else if (typeof document.webkitExitFullscreen === "function") {
            document.webkitExitFullscreen();
          }
        } catch (_) {
          // Ignore exit errors
        }
      }
      document.addEventListener("fullscreenchange", exitHijackedFullscreen);
      document.addEventListener("webkitfullscreenchange", exitHijackedFullscreen);
    }

    // Release in-memory Blob URLs when page is genuinely unloaded (preserve across bfcache)
    window.addEventListener("pagehide", (event) => {
      if (event.persisted || !activeBlobUrls.length) return;
      activeBlobUrls.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch (_) {
          // Ignore revoke errors
        }
      });
      activeBlobUrls = [];
    });
  }

  async function runOpeningSequence() {
    handleResize();
    prepareTitleCharacters();
    setupSeamlessLoop();
    initMenuInteraction();

    // Strictly wait until all critical assets (fonts, hologram, intro + loop videos) are 100% loaded & decoded
    const { showedLoading, elapsed } = await waitForCriticalAssets();
    handleResize();

    if (showedLoading) {
      if (loadingStatusEl) loadingStatusEl.textContent = "Scene Ready";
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

    // +2000ms: fade out welcome screen, begin Makoto Yuki splash entrance (100% in-RAM playback)
    await wait(2000);
    if (loadingTextBox) {
      loadingTextBox.classList.add("is-fading");
    }
    if (loadingEl) {
      loadingEl.classList.add("is-fading");
    }
    isOpeningFinished = true;
    if (IS_MOBILE_COMPAT) {
      if (hasEnteredLoop) {
        if (movie2 && movie2.paused) {
          playWithGestureFallback(movie2);
        }
      } else if (movie1 && movie1.error) {
        startIdleWallpaperLoop();
      } else if (movie1 && movie1.paused) {
        playWithGestureFallback(movie1);
      } else {
        ensureMobileLoopVideoLoaded();
      }
    } else {
      playWithGestureFallback(movie1);
    }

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

    // +300ms: reveal top-left "Profile of / Hailuo" & bottom-right audio dock
    await wait(300);
    if (fvTextEl) {
      fvTextEl.classList.add("run");
    }
    if (window.P3RAudio) {
      window.P3RAudio.reveal();
    }

    // Slash white+pink selection wedge across the first item (Blog)
    await wait(60);
    setActive(0);

    // If visitor opened a deep link (#projects or #links), enter that section automatically
    if (
      window.location.hash === "#projects" ||
      window.location.hash === "#links" ||
      window.location.hash === "#link"
    ) {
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
