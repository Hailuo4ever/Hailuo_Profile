(function (global) {
  "use strict";

  /* ==========================================================================
     Built-In Crisp Vector Platform Icons (Zero External CDN Dependencies)
     ========================================================================== */
  const PLATFORM_ICONS = {
    github: {
      viewBox: "0 0 16 16",
      paths: [
        "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z",
      ],
    },
    bilibili: {
      viewBox: "0 0 24 24",
      paths: [
        "M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z",
      ],
    },
    email: {
      viewBox: "0 0 24 24",
      paths: [
        "M2 5.5A2.5 2.5 0 0 1 4.5 3h15A2.5 2.5 0 0 1 22 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18.5v-13Zm2.2-.5 7.8 5.95L19.8 5H4.2Zm15.8 2.25-7.4 5.65a1 1 0 0 1-1.2 0L4 7.25V18.5c0 .28.22.5.5.5h15c.28 0 .5-.22.5-.5V7.25Z",
      ],
    },
    x: {
      viewBox: "0 0 24 24",
      paths: [
        "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
      ],
    },
    blog: {
      viewBox: "0 0 24 24",
      paths: [
        "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v12h16V6H4Zm3 3h10v2H7V9Zm0 4h10v1.6H7V13Zm0 3h6.5v1.6H7V16Z",
      ],
    },
    telegram: {
      viewBox: "0 0 24 24",
      paths: [
        "M21.93 4.66 18.7 19.88c-.24 1.07-.88 1.34-1.78.83l-4.92-3.63-2.37 2.28c-.26.26-.48.48-.99.48l.35-5.01 9.12-8.24c.4-.35-.09-.55-.62-.2L6.22 13.48l-4.86-1.52c-1.06-.33-1.08-1.06.22-1.57L20.57 3.07c.88-.32 1.65.21 1.36 1.59Z",
      ],
    },
    discord: {
      viewBox: "0 0 24 24",
      paths: [
        "M19.8 5.2a16.8 16.8 0 0 0-4.14-1.28c-.18.32-.39.75-.53 1.09a15.5 15.5 0 0 0-4.66 0c-.14-.34-.36-.77-.54-1.09A16.7 16.7 0 0 0 5.79 5.2C3.17 9.1 2.46 12.9 2.81 16.65a17 17 0 0 0 5.08 2.57c.41-.56.78-1.15 1.09-1.78-.6-.23-1.17-.5-1.71-.82.14-.1.28-.21.41-.32 3.3 1.52 6.89 1.52 10.15 0 .14.11.27.22.41.32-.54.32-1.12.6-1.72.82.31.63.68 1.22 1.1 1.78a16.9 16.9 0 0 0 5.08-2.57c.42-4.35-.71-8.12-2.9-11.45ZM9.36 14.34c-1 0-1.82-.92-1.82-2.05s.8-2.05 1.82-2.05c1.02 0 1.84.93 1.82 2.05 0 1.13-.8 2.05-1.82 2.05Zm5.28 0c-1 0-1.82-.92-1.82-2.05s.8-2.05 1.82-2.05c1.02 0 1.84.93 1.82 2.05 0 1.13-.8 2.05-1.82 2.05Z",
      ],
    },
    youtube: {
      viewBox: "0 0 24 24",
      paths: [
        "M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.55V8.45L15.85 12 9.6 15.55Z",
      ],
    },
    zhihu: {
      viewBox: "0 0 24 24",
      paths: [
        "M13.3 4.2v15.4h2.1v-1.2h4.2v1.2h2.1V4.2h-8.4Zm6.3 12.1h-4.2V6.3h4.2v10ZM6.2 4.1 4.4 3.5C3.9 5.5 3.1 7.6 2 9.2l1.6 1.1c.6-.9 1.1-1.9 1.5-3h1.6v3.4H2.6v1.9h4.1c-.2 2.5-1.4 4.8-3.9 6.3l1.4 1.6c2.2-1.4 3.6-3.4 4.2-5.7l2.5 3.1 1.5-1.4-3.3-3.9h2.9v-1.9H8.8V7.3h2.8V5.4H5.8c.2-.4.3-.9.4-1.3Z",
      ],
    },
    steam: {
      viewBox: "0 0 24 24",
      paths: [
        "M12 2a10 10 0 0 0-9.95 9.04l5.35 2.22a2.84 2.84 0 0 1 1.62-.5l2.4-3.48v-.05a3.78 3.78 0 1 1 3.78 3.78h-.09l-3.42 2.45a2.85 2.85 0 0 1-5.64.53L2.2 14.4A10 10 0 1 0 12 2Zm-3.12 13.7a2.14 2.14 0 1 0 2.02-2.25l-.68.99a1.55 1.55 0 1 1-1.85 1.07l-.72-.3a2.13 2.13 0 0 0 1.23.49Zm6.32-3.94a2.52 2.52 0 1 0 0-5.04 2.52 2.52 0 0 0 0 5.04Z",
      ],
    },
    luogu: {
      viewBox: "0 0 24 24",
      paths: [
        "M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4Zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4Z",
      ],
    },
    codeforces: {
      viewBox: "0 0 24 24",
      paths: [
        "M3.9 9.5H5.9a1.4 1.4 0 0 1 1.4 1.4v8.7a1.4 1.4 0 0 1-1.4 1.4H3.9a1.4 1.4 0 0 1-1.4-1.4v-8.7a1.4 1.4 0 0 1 1.4-1.4Z",
        "M11 3H13a1.4 1.4 0 0 1 1.4 1.4v15.2a1.4 1.4 0 0 1-1.4 1.4H11a1.4 1.4 0 0 1-1.4-1.4V4.4A1.4 1.4 0 0 1 11 3Z",
        "M18.1 13H20.1a1.4 1.4 0 0 1 1.4 1.4v5.2a1.4 1.4 0 0 1-1.4 1.4H18.1a1.4 1.4 0 0 1-1.4-1.4v-5.2a1.4 1.4 0 0 1 1.4-1.4Z",
      ],
    },
    atcoder: {
      viewBox: "0 0 24 24",
      paths: [
        "M12 2.8 21 20.8h-3.1L12 8.8 6.1 20.8H3L12 2.8Z",
        "M8.3 15.2h7.4l1.2 2.5H7.1l1.2-2.5Z",
      ],
    },
    music: {
      viewBox: "0 0 24 24",
      paths: [
        "M12 3v11.55A4 4 0 1 0 14 18V7h6V3h-8Z",
      ],
    },
    default: {
      viewBox: "0 0 24 24",
      paths: [
        "M10.59 13.41a1 1 0 0 0 1.41 0l4.59-4.59V12a1 1 0 1 0 2 0V6a1 1 0 0 0-1-1h-6a1 1 0 1 0 0 2h3.17l-4.58 4.59a1 1 0 0 0 0 1.41ZM5 5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4a1 1 0 1 0-2 0v4H5V7h4a1 1 0 1 0 0-2H5Z",
      ],
    },
  };

  let isOpenFlag = false;
  let activeIndex = 0;
  let hasInitialized = false;
  let onCloseCallback = null;
  let scrollSyncRaf = 0;

  // Critically-damped rAF spring horizontal glide (identical feel to Projects)
  let glideRaf = 0;
  let glideCurrentX = 0;
  let glideTargetX = 0;
  let glideVelocity = 0;
  let glideLastTime = 0;
  let isProgrammaticGlide = false;

  // Smart wheel stepper
  let wheelAccum = 0;
  let wheelLastStepAt = 0;
  let wheelLastDir = 0;
  let wheelLastAbsDelta = 0;
  let wheelResetTimer = 0;

  function padIndex(idx) {
    return String(idx + 1).padStart(2, "0");
  }

  function resolvePlatformKey(platform) {
    const raw = String(platform || "").trim().toLowerCase();
    if (!raw) return "default";
    if (raw.includes("github")) return "github";
    if (raw.includes("bili") || raw.includes("b站")) return "bilibili";
    if (raw.includes("mail") || raw.includes("邮箱")) return "email";
    if (raw === "x" || raw.includes("twitter")) return "x";
    if (raw.includes("blog") || raw.includes("博客") || raw.includes("rss")) return "blog";
    if (raw.includes("telegram") || raw === "tg") return "telegram";
    if (raw.includes("discord")) return "discord";
    if (raw.includes("youtube") || raw === "yt") return "youtube";
    if (raw.includes("zhihu") || raw.includes("知乎")) return "zhihu";
    if (raw.includes("steam")) return "steam";
    if (raw.includes("codeforces") || raw === "cf") return "codeforces";
    if (raw.includes("atcoder") || raw === "atc") return "atcoder";
    if (raw.includes("luogu") || raw.includes("洛谷")) return "luogu";
    if (raw.includes("music") || raw.includes("netease") || raw.includes("spotify") || raw.includes("网易云")) return "music";
    return "default";
  }

  function createPlatformSvg(platform) {
    if (typeof document.createElementNS !== "function") return null;
    const key = resolvePlatformKey(platform);
    const spec = PLATFORM_ICONS[key] || PLATFORM_ICONS.default;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", spec.viewBox);
    svg.setAttribute("aria-hidden", "true");
    spec.paths.forEach((d) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  function formatLinkDisplay(url) {
    if (!url) return { displayUrl: "", shortHost: "" };
    const trimmed = String(url).trim();
    if (/^mailto:/i.test(trimmed)) {
      const addr = trimmed.replace(/^mailto:/i, "").split("?")[0];
      return { displayUrl: addr, shortHost: addr };
    }
    try {
      const parsed = new URL(trimmed);
      const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, "");
      const displayUrl = cleanPath ? `${parsed.host}/${cleanPath}` : parsed.host;
      return { displayUrl, shortHost: parsed.host };
    } catch (_) {
      const stripped = trimmed.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
      return { displayUrl: stripped, shortHost: stripped };
    }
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

  function isTransitionBusy() {
    return Boolean(global.P3RTransition && global.P3RTransition.isRunning());
  }

  function getLinks() {
    return Array.isArray(global.HAILUO_LINKS) ? global.HAILUO_LINKS : [];
  }

  function getDom() {
    const root = document.getElementById("p3r-links");
    if (!root) return null;
    return {
      root,
      fv: document.querySelector(".fv"),
      backBtn: root.querySelector(".p3r-proj-back"),
      prevBtn: root.querySelector(".p3r-sees-prev"),
      nextBtn: root.querySelector(".p3r-sees-next"),
      counterEl: root.querySelector(".p3r-sees-counter"),
      trackEl: root.querySelector(".p3r-sees-track"),
    };
  }

  function stopGlide() {
    if (glideRaf) {
      global.cancelAnimationFrame(glideRaf);
      glideRaf = 0;
    }
    glideVelocity = 0;
    isProgrammaticGlide = false;
  }

  function getCardScrollTarget(trackEl, cardEl) {
    if (!trackEl || !cardEl) return 0;
    let leftPad = 24;
    if (typeof global.getComputedStyle === "function") {
      const parsed = parseFloat(global.getComputedStyle(trackEl).paddingLeft);
      if (Number.isFinite(parsed)) leftPad = parsed;
    }
    const rawTarget = (cardEl.offsetLeft || 0) - leftPad;
    const maxScroll = Math.max(0, (trackEl.scrollWidth || 0) - (trackEl.clientWidth || 0));
    if (maxScroll > 0) {
      return Math.max(0, Math.min(maxScroll, rawTarget));
    }
    return Math.max(0, rawTarget);
  }

  function glideTrackTo(trackEl, targetX, instant) {
    if (!trackEl) return;

    const prefersReduced =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (instant || prefersReduced || typeof global.requestAnimationFrame !== "function") {
      stopGlide();
      trackEl.scrollLeft = targetX;
      glideCurrentX = targetX;
      glideTargetX = targetX;
      return;
    }

    if (!isProgrammaticGlide) {
      glideCurrentX = trackEl.scrollLeft || 0;
      glideVelocity = 0;
      glideLastTime = performance.now();
    }

    glideTargetX = targetX;
    isProgrammaticGlide = true;

    if (glideRaf) return;

    const stiffness = 145;
    const damping = 2 * Math.sqrt(stiffness);

    function tick(now) {
      if (!isProgrammaticGlide) {
        glideRaf = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - glideLastTime) / 1000));
      glideLastTime = now;

      const displacement = glideTargetX - glideCurrentX;
      const accel = displacement * stiffness - glideVelocity * damping;
      glideVelocity += accel * dt;
      glideCurrentX += glideVelocity * dt;

      trackEl.scrollLeft = glideCurrentX;

      if (Math.abs(displacement) < 0.6 && Math.abs(glideVelocity) < 4) {
        trackEl.scrollLeft = glideTargetX;
        glideCurrentX = glideTargetX;
        glideVelocity = 0;
        isProgrammaticGlide = false;
        glideRaf = 0;
        return;
      }

      glideRaf = global.requestAnimationFrame(tick);
    }

    glideRaf = global.requestAnimationFrame(tick);
  }

  function setActiveCard(index, scrollCardIntoView, instant) {
    const links = getLinks();
    const dom = getDom();
    if (!dom || !links.length) return;

    const normalized = ((index % links.length) + links.length) % links.length;
    activeIndex = normalized;

    const counterStr = `${padIndex(activeIndex)} / ${padIndex(links.length - 1)}`;
    if (dom.counterEl) dom.counterEl.textContent = counterStr;

    if (dom.trackEl) {
      const items = dom.trackEl.querySelectorAll(".p3r-sees-card-item");
      items.forEach((el, idx) => {
        el.classList.toggle("is-active", idx === activeIndex);
      });

      const target = items[activeIndex];
      if (scrollCardIntoView && target) {
        const destX = getCardScrollTarget(dom.trackEl, target);
        glideTrackTo(dom.trackEl, destX, Boolean(instant));
      }
    }
  }

  function syncActiveFromScroll() {
    if (isProgrammaticGlide) return;
    const dom = getDom();
    if (!dom || !dom.trackEl) return;
    const items = dom.trackEl.querySelectorAll(".p3r-sees-card-item");
    if (!items.length) return;

    const trackRect = dom.trackEl.getBoundingClientRect ? dom.trackEl.getBoundingClientRect() : null;
    if (!trackRect) return;

    const anchorX = trackRect.left + 44;
    let bestIdx = activeIndex;
    let bestDist = Infinity;

    items.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(r.left - anchorX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestIdx !== activeIndex) {
      setActiveCard(bestIdx, false);
    }
  }

  function launchLinkTransition(triggerEl, item, idx) {
    if (!item || !item.url || isTransitionBusy()) return;

    const title = item.label || item.platform || "Link";
    const { displayUrl } = formatLinkDisplay(item.url);

    if (global.P3RTransition && typeof global.P3RTransition.playLinkJump === "function") {
      global.P3RTransition.playLinkJump({
        triggerEl,
        platform: item.platform || title,
        title,
        url: item.url,
        subtitle: item.handle || displayUrl,
        indexLabel: padIndex(idx),
        iconSvg: createPlatformSvg(item.platform),
      });
    } else {
      global.location.assign(item.url);
    }
  }

  function renderLinkCards(dom, links) {
    if (!dom.trackEl) return;
    dom.trackEl.textContent = "";

    links.forEach((entry, idx) => {
      const idxStr = padIndex(idx);
      const displayName = entry.label || entry.platform || `Link ${idxStr}`;
      const { displayUrl, shortHost } = formatLinkDisplay(entry.url);

      const item = document.createElement("div");
      item.className = "p3r-sees-card-item";
      item.setAttribute("role", "listitem");
      item.setAttribute("data-link-index", String(idx));

      const trigger = document.createElement("a");
      trigger.className = "p3r-link-card-trigger";
      trigger.href = entry.url || "#";
      trigger.setAttribute("data-link-index", String(idx));
      trigger.setAttribute("aria-label", `Open ${displayName}`);

      const frame = document.createElement("div");
      frame.className = "p3r-sees-card-frame";

      if (entry.cover) {
        const img = document.createElement("img");
        img.className = "p3r-sees-card-cover p3r-sees-card-canvas";
        img.src = entry.cover;
        img.alt = displayName;
        frame.appendChild(img);
      } else {
        const canvas = document.createElement("div");
        canvas.className = "p3r-sees-card-canvas";

        const shard = document.createElement("span");
        shard.className = "p3r-sees-card-shard";
        shard.setAttribute("aria-hidden", "true");

        const numBg = document.createElement("span");
        numBg.className = "p3r-sees-card-num-bg";
        numBg.setAttribute("aria-hidden", "true");
        numBg.textContent = idxStr;

        const head = document.createElement("div");
        head.className = "p3r-sees-card-head";

        const idxSpan = document.createElement("span");
        idxSpan.className = "p3r-sees-card-idx";
        idxSpan.textContent = idxStr;

        const metaTag = document.createElement("span");
        metaTag.className = "p3r-sees-card-meta-tag";
        metaTag.textContent = entry.handle || shortHost || "LINK";

        head.appendChild(idxSpan);
        head.appendChild(metaTag);

        const center = document.createElement("div");
        center.className = "p3r-link-card-center";

        const emblemWrap = document.createElement("div");
        emblemWrap.className = "p3r-link-emblem-wrap";

        const ring = document.createElement("span");
        ring.className = "p3r-link-emblem-ring";
        ring.setAttribute("aria-hidden", "true");

        const iconBox = document.createElement("span");
        iconBox.className = "p3r-link-emblem-icon";
        const svg = createPlatformSvg(entry.platform);
        if (svg) iconBox.appendChild(svg);

        emblemWrap.appendChild(ring);
        emblemWrap.appendChild(iconBox);

        const titleBlock = document.createElement("div");
        titleBlock.className = "p3r-link-title-block";

        const titleEl = document.createElement("span");
        titleEl.className = "p3r-link-card-platform";
        titleEl.textContent = displayName;

        const noteEl = document.createElement("span");
        noteEl.className = "p3r-link-card-note";
        noteEl.textContent = entry.note || "";

        titleBlock.appendChild(titleEl);
        titleBlock.appendChild(noteEl);

        center.appendChild(emblemWrap);
        center.appendChild(titleBlock);

        const foot = document.createElement("div");
        foot.className = "p3r-sees-card-foot";

        const hostSpan = document.createElement("span");
        hostSpan.className = "p3r-link-card-host";
        hostSpan.textContent = displayUrl || displayName;

        const openSpan = document.createElement("span");
        openSpan.className = "p3r-link-card-open";
        openSpan.textContent = "Open ↗";

        foot.appendChild(hostSpan);
        foot.appendChild(openSpan);

        canvas.appendChild(shard);
        canvas.appendChild(numBg);
        canvas.appendChild(head);
        canvas.appendChild(center);
        canvas.appendChild(foot);
        frame.appendChild(canvas);
      }

      const accentBar = document.createElement("span");
      accentBar.className = "p3r-sees-card-accent-bar";
      accentBar.setAttribute("aria-hidden", "true");
      frame.appendChild(accentBar);

      // Exact p3re.jp/en/ bottom-left caption ("Platform →")
      const caption = document.createElement("span");
      caption.className = "p3r-sees-card-caption";

      const capName = document.createElement("span");
      capName.textContent = displayName;

      const capArrow = document.createElement("span");
      capArrow.className = "p3r-sees-caption-arrow";
      capArrow.setAttribute("aria-hidden", "true");
      capArrow.textContent = "→";

      caption.appendChild(capName);
      caption.appendChild(capArrow);

      trigger.appendChild(frame);
      trigger.appendChild(caption);
      item.appendChild(trigger);

      trigger.addEventListener("mouseenter", () => {
        if (
          entry.url &&
          /^https?:/i.test(entry.url) &&
          global.P3RTransition &&
          global.P3RTransition.preconnectOrigin
        ) {
          global.P3RTransition.preconnectOrigin(entry.url);
        }
      });

      trigger.addEventListener("click", (event) => {
        if (isTransitionBusy()) {
          event.preventDefault();
          return;
        }
        if (isModifiedClick(event)) return;
        event.preventDefault();

        setActiveCard(idx, true);
        launchLinkTransition(trigger, entry, idx);
      });

      dom.trackEl.appendChild(item);
    });
  }

  function ensureInitialized() {
    if (hasInitialized) return;
    const dom = getDom();
    if (!dom) return;

    hasInitialized = true;
    const links = getLinks();
    renderLinkCards(dom, links);

    if (dom.backBtn) {
      dom.backBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        close();
      });
    }

    if (dom.prevBtn) {
      dom.prevBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        setActiveCard(activeIndex - 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      });
    }

    if (dom.nextBtn) {
      dom.nextBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        setActiveCard(activeIndex + 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      });
    }

    if (dom.root && dom.trackEl) {
      dom.root.addEventListener(
        "wheel",
        (event) => {
          if (!isOpenFlag || isTransitionBusy()) return;
          if (global.innerWidth <= 960) return;

          const list = getLinks();
          if (list.length <= 1) return;

          event.preventDefault();

          const scale = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 400 : 1;
          const primaryDelta =
            Math.abs(event.deltaY) >= Math.abs(event.deltaX)
              ? event.deltaY * scale
              : event.deltaX * scale;

          if (Math.abs(primaryDelta) < 2) return;

          const now = performance.now();
          const dir = primaryDelta > 0 ? 1 : -1;
          const absDelta = Math.abs(primaryDelta);

          if (wheelResetTimer) global.clearTimeout(wheelResetTimer);
          wheelResetTimer = global.setTimeout(() => {
            wheelAccum = 0;
            wheelLastAbsDelta = 0;
          }, 180);

          if (dir !== wheelLastDir) {
            wheelAccum = 0;
          }

          wheelAccum += primaryDelta;
          const elapsedSinceStep = now - wheelLastStepAt;
          const isDiscreteWheel = absDelta >= 50 && absDelta >= wheelLastAbsDelta - 2;
          const isNewImpulse =
            isDiscreteWheel || absDelta > wheelLastAbsDelta + 8 || dir !== wheelLastDir;
          wheelLastAbsDelta = absDelta;

          const minCooldown = isNewImpulse ? 160 : 380;
          if (Math.abs(wheelAccum) >= 32 && elapsedSinceStep >= minCooldown) {
            const nextIdx = Math.max(0, Math.min(list.length - 1, activeIndex + dir));
            wheelAccum = 0;
            wheelLastStepAt = now;
            wheelLastDir = dir;

            if (nextIdx !== activeIndex) {
              setActiveCard(nextIdx, true);
              if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
            }
          }
        },
        { passive: false }
      );

      dom.trackEl.addEventListener("scroll", () => {
        if (isProgrammaticGlide || scrollSyncRaf) return;
        scrollSyncRaf = global.requestAnimationFrame(() => {
          scrollSyncRaf = 0;
          syncActiveFromScroll();
        });
      });
    }

    global.addEventListener("keydown", (event) => {
      if (!isOpenFlag || isTransitionBusy()) return;

      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        event.preventDefault();
        setActiveCard(activeIndex - 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        event.preventDefault();
        setActiveCard(activeIndex + 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      } else if (event.key === "Enter" || event.key === " ") {
        if (isModifiedClick(event)) return;
        const activeEl = document.activeElement;
        if (activeEl && activeEl.closest && activeEl.closest(".p3r-proj-back, .p3r-sees-nav-btn")) {
          return;
        }
        const activeTrigger =
          dom.trackEl && dom.trackEl.querySelector(`.p3r-link-card-trigger[data-link-index="${activeIndex}"]`);
        if (activeTrigger) {
          event.preventDefault();
          activeTrigger.click();
        }
      }
    });
  }

  function open(options) {
    if (isOpenFlag || isTransitionBusy()) return;
    ensureInitialized();

    const dom = getDom();
    if (!dom) return;

    onCloseCallback = options && typeof options.onClose === "function" ? options.onClose : null;
    isOpenFlag = true;

    setActiveCard(activeIndex, true, true);

    if (dom.fv) dom.fv.classList.add("is-subview-open");
    dom.root.setAttribute("aria-hidden", "false");
    dom.root.classList.add("is-open");
  }

  function close() {
    if (!isOpenFlag) return;
    stopGlide();
    const dom = getDom();
    isOpenFlag = false;
    if (global.P3RAudio) global.P3RAudio.playSfx("back");

    if (dom) {
      dom.root.classList.remove("is-open");
      dom.root.setAttribute("aria-hidden", "true");
      if (dom.fv) dom.fv.classList.remove("is-subview-open");
    }

    if (typeof onCloseCallback === "function") {
      const cb = onCloseCallback;
      onCloseCallback = null;
      cb();
    }
  }

  function resetLaunchingState() {
    const dom = getDom();
    if (!dom || !dom.trackEl) return;
    dom.trackEl.querySelectorAll(".p3r-link-card-trigger.is-launching").forEach((el) => {
      el.classList.remove("is-launching");
    });
  }

  global.P3RLinks = {
    open,
    close,
    setActiveCard,
    resetLaunchingState,
    createPlatformSvg,
    resolvePlatformKey,
    isOpen() {
      return isOpenFlag;
    },
  };
})(window);
