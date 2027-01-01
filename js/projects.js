(function (global) {
  "use strict";

  const GITHUB_SVG_PATH =
    "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

  let isOpenFlag = false;
  let isDetailOpenFlag = false;
  let activeIndex = 0;
  let hasInitialized = false;
  let onCloseCallback = null;
  let scrollSyncRaf = 0;

  // Smooth spring-damped horizontal card scroll state (120fps rAF)
  let glideRaf = 0;
  let glideCurrentX = 0;
  let glideTargetX = 0;
  let glideVelocity = 0;
  let glideLastTime = 0;
  let isProgrammaticGlide = false;

  // Smart wheel stepper state (handles both notched mouse wheels & precision touchpads)
  let wheelAccum = 0;
  let wheelLastStepAt = 0;
  let wheelLastDir = 0;
  let wheelLastAbsDelta = 0;
  let wheelResetTimer = 0;

  function padIndex(idx) {
    return String(idx + 1).padStart(2, "0");
  }

  function formatRepoDisplay(url) {
    if (!url) return { hostPath: "", shortSlug: "", owner: "GITHUB" };
    try {
      const parsed = new URL(url);
      const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, "");
      const parts = cleanPath.split("/").filter(Boolean);
      const hostPath = cleanPath ? `${parsed.host}/${cleanPath}` : parsed.host;
      return {
        hostPath,
        shortSlug: cleanPath || parsed.host,
        owner: parts[0] || parsed.host,
      };
    } catch (_) {
      const stripped = String(url).replace(/^https?:\/\//i, "").replace(/\/+$/, "");
      return { hostPath: stripped, shortSlug: stripped, owner: "GITHUB" };
    }
  }

  function createSvgElement(tag, attrs) {
    if (typeof document.createElementNS !== "function") return null;
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
    return el;
  }

  function createGitHubSvg() {
    const svg = createSvgElement("svg", { viewBox: "0 0 16 16", "aria-hidden": "true" });
    if (!svg) return null;
    const path = createSvgElement("path", { d: GITHUB_SVG_PATH });
    if (path) svg.appendChild(path);
    return svg;
  }

  function createCardSlashesSvg() {
    const svg = createSvgElement("svg", {
      class: "p3r-sees-card-slashes",
      viewBox: "0 0 36 60",
      fill: "none",
      "aria-hidden": "true",
    });
    if (!svg) return null;
    const l1 = createSvgElement("line", {
      x1: "4",
      y1: "56",
      x2: "25",
      y2: "4",
      stroke: "#1d384a",
      "stroke-width": "1.6",
      "stroke-linecap": "square",
    });
    const l2 = createSvgElement("line", {
      x1: "13",
      y1: "56",
      x2: "32",
      y2: "11",
      stroke: "#029eeb",
      "stroke-width": "1.2",
      "stroke-linecap": "square",
    });
    if (l1) svg.appendChild(l1);
    if (l2) svg.appendChild(l2);
    return svg;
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

  function getProjects() {
    return Array.isArray(global.HAILUO_PROJECTS) ? global.HAILUO_PROJECTS : [];
  }

  function getDom() {
    const root = document.getElementById("p3r-projects");
    if (!root) return null;
    const detail = document.getElementById("p3r-proj-detail");
    return {
      root,
      fv: document.querySelector(".fv"),
      backBtn: root.querySelector(".p3r-proj-back"),
      prevBtn: root.querySelector(".p3r-sees-prev"),
      nextBtn: root.querySelector(".p3r-sees-next"),
      counterEl: root.querySelector(".p3r-sees-counter"),
      trackEl: root.querySelector(".p3r-sees-track"),
      detail,
      detailBackdrop: detail && detail.querySelector(".p3r-detail-backdrop"),
      detailCloseBtn: detail && detail.querySelector(".p3r-detail-close"),
      detailPrevBtn: detail && detail.querySelector(".p3r-detail-prev"),
      detailNextBtn: detail && detail.querySelector(".p3r-detail-next"),
      detailStepCounter: detail && detail.querySelector(".p3r-detail-step-counter"),
      detailCover: detail && detail.querySelector(".p3r-detail-cover"),
      detailArt: detail && detail.querySelector(".p3r-detail-art"),
      detailArtWatermark: detail && detail.querySelector(".p3r-detail-art-watermark"),
      detailArtIndex: detail && detail.querySelector(".p3r-detail-art-index"),
      detailArtSlug: detail && detail.querySelector(".p3r-detail-art-slug"),
      detailBodyInner: detail && detail.querySelector(".p3r-detail-body-inner"),
      detailKicker: detail && detail.querySelector(".p3r-detail-kicker"),
      detailBadges: detail && detail.querySelector(".p3r-detail-badges"),
      detailTitle: detail && detail.querySelector(".p3r-detail-title"),
      detailSummary: detail && detail.querySelector(".p3r-detail-summary"),
      detailTags: detail && detail.querySelector(".p3r-detail-tags"),
      detailHighlights: detail && detail.querySelector(".p3r-detail-highlights"),
      detailRepoPath: detail && detail.querySelector(".p3r-detail-repo-path"),
      detailGithubBtn: detail && detail.querySelector(".p3r-detail-github-btn"),
      detailExtraLinks: detail && detail.querySelector(".p3r-detail-extra-links"),
    };
  }

  function launchPrismLink(triggerEl, project, idx, url, customTag) {
    if (!url || isTransitionBusy()) return;

    const { hostPath } = formatRepoDisplay(url);
    if (global.P3RTransition && typeof global.P3RTransition.playPrismJump === "function") {
      global.P3RTransition.playPrismJump({
        triggerEl,
        title: project.name || "GitHub",
        url,
        subtitle: hostPath,
        indexLabel: padIndex(idx),
        tag: customTag || "GITHUB REPOSITORY",
      });
    } else {
      global.location.assign(url);
    }
  }

  function renderGalleryCards(dom, projects) {
    if (!dom.trackEl) return;
    dom.trackEl.textContent = "";

    projects.forEach((proj, idx) => {
      const idxStr = padIndex(idx);
      const { shortSlug, owner } = formatRepoDisplay(proj.repoUrl);

      const item = document.createElement("div");
      item.className = "p3r-sees-card-item";
      item.setAttribute("role", "listitem");
      item.setAttribute("data-proj-index", String(idx));

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "p3r-sees-card-trigger";
      trigger.setAttribute("aria-label", `View details for ${proj.name || `Project ${idxStr}`}`);

      const frame = document.createElement("div");
      frame.className = "p3r-sees-card-frame";

      if (proj.cover) {
        const img = document.createElement("img");
        img.className = "p3r-sees-card-cover p3r-sees-card-canvas";
        img.src = proj.cover;
        img.alt = proj.name || "";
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
        metaTag.textContent = proj.year || proj.role || owner;

        head.appendChild(idxSpan);
        head.appendChild(metaTag);

        const center = document.createElement("div");
        center.className = "p3r-sees-card-center";

        const titleRow = document.createElement("div");
        titleRow.className = "p3r-sees-card-title-row";

        const nameEl = document.createElement("span");
        nameEl.className = "p3r-sees-card-name";
        nameEl.textContent = proj.name || `Project ${idxStr}`;

        titleRow.appendChild(nameEl);
        const slashesSvg = createCardSlashesSvg();
        if (slashesSvg) titleRow.appendChild(slashesSvg);

        const excerpt = document.createElement("p");
        excerpt.className = "p3r-sees-card-excerpt";
        excerpt.textContent = proj.summary || "";

        center.appendChild(titleRow);
        center.appendChild(excerpt);

        const foot = document.createElement("div");
        foot.className = "p3r-sees-card-foot";

        const repoSpan = document.createElement("span");
        repoSpan.className = "p3r-sees-card-repo";
        const ghSvg = createGitHubSvg();
        if (ghSvg) repoSpan.appendChild(ghSvg);
        const repoText = document.createElement("span");
        repoText.textContent = shortSlug || "GitHub";
        repoSpan.appendChild(repoText);

        const detailHint = document.createElement("span");
        detailHint.className = "p3r-sees-card-detail-hint";
        detailHint.textContent = "Detail";

        foot.appendChild(repoSpan);
        foot.appendChild(detailHint);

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

      // Exact p3re.jp/en/ bottom-left caption ("Protagonist →")
      const caption = document.createElement("span");
      caption.className = "p3r-sees-card-caption";

      const capName = document.createElement("span");
      capName.textContent = proj.name || `Project ${idxStr}`;

      const capArrow = document.createElement("span");
      capArrow.className = "p3r-sees-caption-arrow";
      capArrow.setAttribute("aria-hidden", "true");
      capArrow.textContent = "→";

      caption.appendChild(capName);
      caption.appendChild(capArrow);

      trigger.appendChild(frame);
      trigger.appendChild(caption);
      item.appendChild(trigger);

      trigger.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        setActiveCard(idx, true);
        openDetail(idx);
      });

      dom.trackEl.appendChild(item);
    });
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

    // Critically-damped spring: buttery smooth acceleration & zero overshoot
    const stiffness = 145;
    const damping = 2 * Math.sqrt(stiffness); // ~24.08 critical damping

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
    const projects = getProjects();
    const dom = getDom();
    if (!dom || !projects.length) return;

    const normalized = ((index % projects.length) + projects.length) % projects.length;
    activeIndex = normalized;

    const counterStr = `${padIndex(activeIndex)} / ${padIndex(projects.length - 1)}`;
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

  function populateDetail(index, animateSwap) {
    const projects = getProjects();
    const dom = getDom();
    if (!dom || !dom.detail || !projects.length) return;

    const normalized = ((index % projects.length) + projects.length) % projects.length;
    activeIndex = normalized;
    const proj = projects[activeIndex];
    const idxStr = padIndex(activeIndex);
    const totalStr = padIndex(projects.length - 1);
    const { hostPath, owner } = formatRepoDisplay(proj.repoUrl);

    setActiveCard(activeIndex, true);

    if (animateSwap && dom.detailBodyInner) {
      dom.detailBodyInner.classList.remove("is-swapping");
      void dom.detailBodyInner.offsetWidth;
      dom.detailBodyInner.classList.add("is-swapping");
    }

    if (dom.detailStepCounter) {
      dom.detailStepCounter.textContent = `${idxStr} / ${totalStr}`;
    }

    // Left panel: optional cover image or bespoke editorial art
    if (dom.detailCover && dom.detailArt) {
      if (proj.cover) {
        dom.detailCover.src = proj.cover;
        dom.detailCover.alt = proj.name || "";
        dom.detailCover.hidden = false;
        dom.detailArt.hidden = true;
      } else {
        dom.detailCover.hidden = true;
        dom.detailArt.hidden = false;
        if (dom.detailArtWatermark) dom.detailArtWatermark.textContent = idxStr;
        if (dom.detailArtIndex) dom.detailArtIndex.textContent = `PROJECT ${idxStr}`;
        if (dom.detailArtSlug) dom.detailArtSlug.textContent = owner;
      }
    }

    if (dom.detailKicker) dom.detailKicker.textContent = `PROJECT // ${idxStr}`;
    if (dom.detailBadges) {
      dom.detailBadges.textContent = "";
      [proj.year, proj.role].filter(Boolean).forEach((val) => {
        const span = document.createElement("span");
        span.className = "p3r-detail-badge";
        span.textContent = String(val);
        dom.detailBadges.appendChild(span);
      });
    }

    if (dom.detailTitle) dom.detailTitle.textContent = proj.name || "";
    if (dom.detailSummary) dom.detailSummary.textContent = proj.summary || "";

    if (dom.detailTags) {
      dom.detailTags.textContent = "";
      if (Array.isArray(proj.tags) && proj.tags.length) {
        dom.detailTags.hidden = false;
        proj.tags.forEach((tag) => {
          const span = document.createElement("span");
          span.className = "p3r-detail-tag";
          span.textContent = String(tag);
          dom.detailTags.appendChild(span);
        });
      } else {
        dom.detailTags.hidden = true;
      }
    }

    if (dom.detailHighlights) {
      dom.detailHighlights.textContent = "";
      if (Array.isArray(proj.highlights) && proj.highlights.length) {
        dom.detailHighlights.hidden = false;
        proj.highlights.forEach((line) => {
          const li = document.createElement("li");
          li.textContent = String(line);
          dom.detailHighlights.appendChild(li);
        });
      } else {
        dom.detailHighlights.hidden = true;
      }
    }

    if (dom.detailRepoPath) dom.detailRepoPath.textContent = hostPath || "github.com";
    if (dom.detailGithubBtn) {
      dom.detailGithubBtn.href = proj.repoUrl || "https://github.com";
      dom.detailGithubBtn.classList.remove("is-launching");
    }

    if (dom.detailExtraLinks) {
      dom.detailExtraLinks.textContent = "";
      if (Array.isArray(proj.extraLinks) && proj.extraLinks.length) {
        proj.extraLinks.forEach((ext) => {
          if (!ext || !ext.url) return;
          const a = document.createElement("a");
          a.className = "p3r-detail-extra-btn";
          a.href = ext.url;
          a.textContent = `${ext.label || "Link"} →`;
          a.addEventListener("click", (ev) => {
            if (isModifiedClick(ev)) return;
            ev.preventDefault();
            launchPrismLink(a, proj, activeIndex, a.href, String(ext.label || "EXTERNAL LINK").toUpperCase());
          });
          dom.detailExtraLinks.appendChild(a);
        });
      }
    }
  }

  function openDetail(index) {
    const dom = getDom();
    if (!dom || !dom.detail) return;
    populateDetail(index, false);
    isDetailOpenFlag = true;
    dom.detail.setAttribute("aria-hidden", "false");
    dom.detail.classList.add("is-open");
    if (global.P3RAudio) global.P3RAudio.playSfx("detailOpen");
  }

  function closeDetail(options) {
    if (!isDetailOpenFlag) return;
    const dom = getDom();
    isDetailOpenFlag = false;
    if (dom && dom.detail) {
      dom.detail.classList.remove("is-open");
      dom.detail.setAttribute("aria-hidden", "true");
    }
    if (!(options && options.silent) && global.P3RAudio) {
      global.P3RAudio.playSfx("back");
    }
  }

  function ensureInitialized() {
    if (hasInitialized) return;
    const dom = getDom();
    if (!dom) return;

    hasInitialized = true;
    const projects = getProjects();
    renderGalleryCards(dom, projects);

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

    // Smooth card-to-card wheel stepping with critically-damped rAF spring glide
    if (dom.root && dom.trackEl) {
      dom.root.addEventListener(
        "wheel",
        (event) => {
          if (!isOpenFlag || isDetailOpenFlag || isTransitionBusy()) return;
          if (global.innerWidth <= 960) return;

          const projectsList = getProjects();
          if (projectsList.length <= 1) return;

          event.preventDefault();

          // Normalize line/page delta modes to consistent pixels
          const scale = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 400 : 1;
          const primaryDelta =
            Math.abs(event.deltaY) >= Math.abs(event.deltaX)
              ? event.deltaY * scale
              : event.deltaX * scale;

          if (Math.abs(primaryDelta) < 2) return;

          const now = performance.now();
          const dir = primaryDelta > 0 ? 1 : -1;
          const absDelta = Math.abs(primaryDelta);

          // Reset accumulated delta after brief idle pause or direction reversal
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

          // Prevent touchpad momentum tail from double-skipping, while keeping mouse-wheel clicks snappy
          const minCooldown = isNewImpulse ? 160 : 380;
          if (Math.abs(wheelAccum) >= 32 && elapsedSinceStep >= minCooldown) {
            const nextIdx = Math.max(0, Math.min(projectsList.length - 1, activeIndex + dir));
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

    // Detail overlay listeners
    if (dom.detailBackdrop) {
      dom.detailBackdrop.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        closeDetail();
      });
    }

    if (dom.detailCloseBtn) {
      dom.detailCloseBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        closeDetail();
      });
    }

    if (dom.detailPrevBtn) {
      dom.detailPrevBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        populateDetail(activeIndex - 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      });
    }

    if (dom.detailNextBtn) {
      dom.detailNextBtn.addEventListener("click", () => {
        if (isTransitionBusy()) return;
        populateDetail(activeIndex + 1, true);
        if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
      });
    }

    if (dom.detailGithubBtn) {
      dom.detailGithubBtn.addEventListener("mouseenter", () => {
        if (global.P3RTransition && global.P3RTransition.preconnectOrigin) {
          global.P3RTransition.preconnectOrigin(dom.detailGithubBtn.href);
        }
      });

      dom.detailGithubBtn.addEventListener("click", (event) => {
        if (isTransitionBusy()) {
          event.preventDefault();
          return;
        }
        if (isModifiedClick(event)) return;
        event.preventDefault();

        const list = getProjects();
        const current = list[activeIndex];
        if (!current || !current.repoUrl) return;
        launchPrismLink(dom.detailGithubBtn, current, activeIndex, dom.detailGithubBtn.href, "GITHUB REPOSITORY");
      });
    }

    // Two-level keyboard navigation (Detail sheet <-> S.E.E.S. Gallery <-> Pause Menu)
    global.addEventListener("keydown", (event) => {
      if (!isOpenFlag || isTransitionBusy()) return;

      if (event.key === "Escape") {
        event.preventDefault();
        if (isDetailOpenFlag) {
          closeDetail();
        } else {
          close();
        }
        return;
      }

      if (isDetailOpenFlag) {
        if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
          event.preventDefault();
          populateDetail(activeIndex - 1, true);
          if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
        } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
          event.preventDefault();
          populateDetail(activeIndex + 1, true);
          if (global.P3RAudio) global.P3RAudio.playSfx("cardStep");
        } else if (event.key === "Enter") {
          if (isModifiedClick(event)) return;
          const activeEl = document.activeElement;
          if (activeEl && activeEl.closest && activeEl.closest(".p3r-detail-close, .p3r-detail-step, .p3r-detail-extra-btn")) {
            return;
          }
          if (dom.detailGithubBtn) {
            event.preventDefault();
            dom.detailGithubBtn.click();
          }
        }
        return;
      }

      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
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
        event.preventDefault();
        openDetail(activeIndex);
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
    isDetailOpenFlag = false;

    setActiveCard(activeIndex, true, true);

    if (dom.fv) dom.fv.classList.add("is-subview-open");
    dom.root.setAttribute("aria-hidden", "false");
    dom.root.classList.add("is-open");

    if (global.P3RTransition && global.P3RTransition.preconnectOrigin) {
      global.P3RTransition.preconnectOrigin("https://github.com");
    }
  }

  function close() {
    if (!isOpenFlag) return;
    stopGlide();
    closeDetail({ silent: true });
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
    if (dom && dom.detailGithubBtn) {
      dom.detailGithubBtn.classList.remove("is-launching");
    }
  }

  global.P3RProjects = {
    open,
    close,
    openDetail,
    closeDetail,
    setActiveCard,
    resetLaunchingState,
    createGitHubSvg,
    isOpen() {
      return isOpenFlag;
    },
    isDetailOpen() {
      return isDetailOpenFlag;
    },
  };
})(window);
