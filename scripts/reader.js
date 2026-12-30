/* ==========================================================================
   The Quiet Craft — Reader Shell Controller
   Zero-dependency vanilla JS managing:
     - Persistent theme (light / night / sepia)
     - Persistent font family (serif / sans)
     - Persistent font size (A- / A+)
     - Chapter read-status tracking & book progress
     - Compositor-friendly reading progress bar
     - Left / Right arrow keyboard navigation between chapters
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEYS = {
    theme: "quietcraft:theme",
    font: "quietcraft:font",
    fontSize: "quietcraft:fontSize",
    readChapters: "quietcraft:readChapters"
  };

  var VALID_THEMES = ["light", "night", "sepia"];
  var VALID_FONTS = ["serif", "sans"];
  var FONT_SIZE_MIN = -2;
  var FONT_SIZE_MAX = 3;
  var FONT_SIZE_DEFAULT = 0;
  var TOTAL_CHAPTERS_FALLBACK = 17;

  var chaptersCache = null;
  var chaptersPromise = null;
  var hasScrolled = false;
  var progressRafId = null;

  /* ------------------------------------------------------------------------
     Safe Storage Helpers
     ------------------------------------------------------------------------ */
  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      /* Ignore storage quota or private-mode errors gracefully */
    }
  }

  /* ------------------------------------------------------------------------
     Preference State: Theme, Font Family, Font Size
     ------------------------------------------------------------------------ */
  function getDefaultTheme() {
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "night";
    }
    return "light";
  }

  function getTheme() {
    var saved = storageGet(STORAGE_KEYS.theme);
    if (saved && VALID_THEMES.indexOf(saved) !== -1) {
      return saved;
    }
    return getDefaultTheme();
  }

  function getFont() {
    var saved = storageGet(STORAGE_KEYS.font);
    if (saved && VALID_FONTS.indexOf(saved) !== -1) {
      return saved;
    }
    return "serif";
  }

  function clampFontSize(step) {
    var num = parseInt(step, 10);
    if (Number.isNaN(num)) {
      return FONT_SIZE_DEFAULT;
    }
    return Math.max(FONT_SIZE_MIN, Math.min(FONT_SIZE_MAX, num));
  }

  function getFontSize() {
    var saved = storageGet(STORAGE_KEYS.fontSize);
    if (saved === null) {
      return FONT_SIZE_DEFAULT;
    }
    return clampFontSize(saved);
  }

  function dispatchPreferenceChange() {
    try {
      window.dispatchEvent(
        new CustomEvent("quietcraft:preferences-change", {
          detail: {
            theme: getTheme(),
            font: getFont(),
            fontSize: getFontSize()
          }
        })
      );
    } catch (_err) {
      /* Ignore if CustomEvent unavailable */
    }
  }

  function applyTheme(theme, persist) {
    var next = VALID_THEMES.indexOf(theme) !== -1 ? theme : getDefaultTheme();
    document.documentElement.setAttribute("data-theme", next);
    if (persist) {
      storageSet(STORAGE_KEYS.theme, next);
    }
    syncThemeControls(next);
    dispatchPreferenceChange();
    return next;
  }

  function applyFont(font, persist) {
    var next = VALID_FONTS.indexOf(font) !== -1 ? font : "serif";
    document.documentElement.setAttribute("data-font", next);
    if (persist) {
      storageSet(STORAGE_KEYS.font, next);
    }
    syncFontControls(next);
    dispatchPreferenceChange();
    return next;
  }

  function applyFontSize(step, persist) {
    var next = clampFontSize(step);
    document.documentElement.setAttribute("data-font-size", String(next));
    if (persist) {
      storageSet(STORAGE_KEYS.fontSize, String(next));
    }
    syncFontSizeControls(next);
    dispatchPreferenceChange();
    return next;
  }

  function setTheme(theme) {
    return applyTheme(theme, true);
  }

  function setFont(font) {
    return applyFont(font, true);
  }

  function setFontSize(step) {
    return applyFontSize(step, true);
  }

  function stepFontSize(delta) {
    return setFontSize(getFontSize() + delta);
  }

  /* Apply preferences immediately to avoid unstyled theme flash */
  document.documentElement.setAttribute("data-theme", getTheme());
  document.documentElement.setAttribute("data-font", getFont());
  document.documentElement.setAttribute("data-font-size", String(getFontSize()));

  /* ------------------------------------------------------------------------
     Chapter Identification & Read-Status Persistence
     ------------------------------------------------------------------------ */
  function getCurrentChapterSlug() {
    var bodySlug =
      document.body && document.body.getAttribute("data-chapter");
    if (bodySlug) {
      return bodySlug.trim();
    }

    var rootSlug = document.documentElement.getAttribute("data-chapter");
    if (rootSlug) {
      return rootSlug.trim();
    }

    var match = window.location.pathname.match(
      /\/chapters\/([^/?#]+?)(?:\.html)?$/i
    );
    if (match && match[1] && match[1] !== "_template") {
      return match[1];
    }

    return null;
  }

  function getReadChapters() {
    var raw = storageGet(STORAGE_KEYS.readChapters);
    if (!raw) {
      return [];
    }
    try {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(function (item) {
          return typeof item === "string" && item.length > 0;
        });
      }
    } catch (_err) {
      /* Reset corrupt value lazily on next write */
    }
    return [];
  }

  function saveReadChapters(slugs) {
    var unique = Array.from(new Set(slugs)).sort();
    storageSet(STORAGE_KEYS.readChapters, JSON.stringify(unique));
    return unique;
  }

  function isChapterRead(slug) {
    if (!slug) {
      return false;
    }
    return getReadChapters().indexOf(slug) !== -1;
  }

  function markChapterRead(slug, read) {
    if (!slug) {
      return false;
    }
    var shouldMark = read !== false;
    var list = getReadChapters();
    var idx = list.indexOf(slug);

    if (shouldMark && idx === -1) {
      list.push(slug);
      saveReadChapters(list);
    } else if (!shouldMark && idx !== -1) {
      list.splice(idx, 1);
      saveReadChapters(list);
    }

    syncReadStatusUI();
    return shouldMark;
  }

  function toggleChapterRead(slug) {
    var target = slug || getCurrentChapterSlug();
    if (!target) {
      return false;
    }
    return markChapterRead(target, !isChapterRead(target));
  }

  /* ------------------------------------------------------------------------
     Manifest Loader (data/chapters.json)
     ------------------------------------------------------------------------ */
  function resolveManifestUrl() {
    var custom = document.documentElement.getAttribute("data-chapters-url");
    if (custom) {
      return custom;
    }
    if (/\/chapters\//i.test(window.location.pathname)) {
      return "../data/chapters.json";
    }
    return "data/chapters.json";
  }

  function loadChapters() {
    if (chaptersCache) {
      return Promise.resolve(chaptersCache);
    }
    if (chaptersPromise) {
      return chaptersPromise;
    }
    if (typeof window.fetch !== "function") {
      return Promise.resolve(null);
    }

    chaptersPromise = window
      .fetch(resolveManifestUrl())
      .then(function (response) {
        if (!response.ok) {
          return null;
        }
        return response.json();
      })
      .then(function (data) {
        var list = Array.isArray(data)
          ? data
          : data && Array.isArray(data.chapters)
            ? data.chapters
            : null;
        if (list) {
          chaptersCache = list;
        }
        return chaptersCache;
      })
      .catch(function () {
        return null;
      });

    return chaptersPromise;
  }

  /* ------------------------------------------------------------------------
     UI Synchronization Helpers
     ------------------------------------------------------------------------ */
  function syncThemeControls(activeTheme) {
    var buttons = document.querySelectorAll("[data-theme-choice]");
    buttons.forEach(function (btn) {
      var isCurrent = btn.getAttribute("data-theme-choice") === activeTheme;
      btn.setAttribute("aria-pressed", String(isCurrent));
    });
  }

  function syncFontControls(activeFont) {
    var buttons = document.querySelectorAll("[data-font-choice]");
    buttons.forEach(function (btn) {
      var isCurrent = btn.getAttribute("data-font-choice") === activeFont;
      btn.setAttribute("aria-pressed", String(isCurrent));
    });

    var toggles = document.querySelectorAll('[data-action="toggle-font"]');
    toggles.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(activeFont === "sans"));
    });
  }

  function syncFontSizeControls(step) {
    var decButtons = document.querySelectorAll('[data-action="font-decrease"]');
    var incButtons = document.querySelectorAll('[data-action="font-increase"]');
    var labels = document.querySelectorAll("[data-font-size-label]");

    decButtons.forEach(function (btn) {
      btn.disabled = step <= FONT_SIZE_MIN;
    });

    incButtons.forEach(function (btn) {
      btn.disabled = step >= FONT_SIZE_MAX;
    });

    var percent = Math.round((1 + step * 0.08) * 100) + "%";
    labels.forEach(function (el) {
      el.textContent = percent;
    });
  }

  function syncReadStatusUI() {
    var readList = getReadChapters();
    var readSet = new Set(readList);
    var currentSlug = getCurrentChapterSlug();

    /* Chapter-level manual read toggle button */
    var toggleButtons = document.querySelectorAll('[data-action="toggle-read"]');
    toggleButtons.forEach(function (btn) {
      var targetSlug = btn.getAttribute("data-chapter") || currentSlug;
      var read = Boolean(targetSlug && readSet.has(targetSlug));
      btn.setAttribute("aria-pressed", String(read));

      var labelEl = btn.querySelector("[data-read-label]");
      var labelText = read ? "Completed" : "Mark chapter as read";
      if (labelEl) {
        labelEl.textContent = labelText;
      } else {
        btn.textContent = labelText;
      }
    });

    /* Table of Contents cards */
    var cards = document.querySelectorAll("[data-chapter-card]");
    cards.forEach(function (card) {
      var slug = card.getAttribute("data-chapter-card");
      var read = Boolean(slug && readSet.has(slug));
      card.setAttribute("data-read", String(read));

      var badge = card.querySelector("[data-read-badge]");
      if (badge) {
        badge.hidden = !read;
      }
    });

    /* Standalone read badges */
    var indicators = document.querySelectorAll("[data-read-indicator]");
    indicators.forEach(function (el) {
      var slug = el.getAttribute("data-read-indicator");
      var read = Boolean(slug && readSet.has(slug));
      el.hidden = !read;
    });

    /* Overall book progress readout */
    var validSlugs = null;
    if (chaptersCache && chaptersCache.length) {
      validSlugs = new Set(
        chaptersCache.map(function (item) {
          return item.slug;
        })
      );
    } else if (cards.length) {
      validSlugs = new Set(
        Array.from(cards).map(function (card) {
          return card.getAttribute("data-chapter-card");
        })
      );
    }

    var total =
      (validSlugs && validSlugs.size) || TOTAL_CHAPTERS_FALLBACK;
    var readCount = 0;
    readSet.forEach(function (slug) {
      if (!validSlugs || validSlugs.has(slug)) {
        readCount += 1;
      }
    });
    readCount = Math.min(readCount, total);
    var ratio = total > 0 ? readCount / total : 0;
    var percent = Math.round(ratio * 100);

    var progressBars = document.querySelectorAll("[data-book-progress-bar]");
    progressBars.forEach(function (bar) {
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      bar.setAttribute("aria-valuenow", String(percent));
    });

    var progressTexts = document.querySelectorAll("[data-book-progress-text]");
    progressTexts.forEach(function (el) {
      el.textContent = readCount + " of " + total + " chapters read";
    });

    var progressPercents = document.querySelectorAll(
      "[data-book-progress-percent]"
    );
    progressPercents.forEach(function (el) {
      el.textContent = percent + "%";
    });
  }

  /* ------------------------------------------------------------------------
     Reading Progress Bar (Scroll Tracking)
     ------------------------------------------------------------------------ */
  function computeScrollProgress() {
    var docEl = document.documentElement;
    var scrollTop =
      window.scrollY || window.pageYOffset || docEl.scrollTop || 0;
    var maxScroll = docEl.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) {
      return 1;
    }
    return Math.max(0, Math.min(1, scrollTop / maxScroll));
  }

  function updateReadingProgress() {
    progressRafId = null;
    var progress = computeScrollProgress();
    var percent = Math.round(progress * 100);

    var fills = document.querySelectorAll("[data-reading-progress]");
    fills.forEach(function (fill) {
      fill.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    });

    var containers = document.querySelectorAll(
      "[data-reading-progress-container]"
    );
    containers.forEach(function (el) {
      el.setAttribute("aria-valuenow", String(percent));
    });

    /* Auto-mark chapter read once the reader scrolls near the end */
    var slug = getCurrentChapterSlug();
    if (slug && hasScrolled && progress >= 0.9 && !isChapterRead(slug)) {
      markChapterRead(slug, true);
    }
  }

  function scheduleReadingProgressUpdate() {
    if (progressRafId !== null) {
      return;
    }
    progressRafId = window.requestAnimationFrame(updateReadingProgress);
  }

  /* ------------------------------------------------------------------------
     Keyboard Chapter Navigation (Left / Right Arrow Keys)
     ------------------------------------------------------------------------ */
  function isInteractiveTarget(target) {
    if (!target || !(target instanceof Element)) {
      return false;
    }

    if (target.isContentEditable) {
      return true;
    }

    var tag = target.tagName;
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      tag === "OPTION"
    ) {
      return true;
    }

    var role = target.getAttribute("role");
    if (
      role === "slider" ||
      role === "spinbutton" ||
      role === "textbox" ||
      role === "combobox" ||
      role === "listbox" ||
      role === "tab" ||
      role === "tablist" ||
      role === "radio" ||
      role === "radiogroup"
    ) {
      return true;
    }

    /* Do not hijack arrow keys when interacting inside an embedded lab */
    if (target.closest(".lab-slot")) {
      return true;
    }

    return false;
  }

  function findDomNavHref(direction) {
    var selector =
      direction === "prev"
        ? 'a[data-nav="prev"][href], a[rel="prev"][href], link[rel="prev"][href]'
        : 'a[data-nav="next"][href], a[rel="next"][href], link[rel="next"][href]';
    var el = document.querySelector(selector);
    if (!el) {
      return null;
    }
    var href = el.getAttribute("href");
    return href && href.trim() ? href : null;
  }

  function navigateChapter(direction) {
    var domHref = findDomNavHref(direction);
    if (domHref) {
      window.location.href = domHref;
      return;
    }

    var currentSlug = getCurrentChapterSlug();
    if (!currentSlug) {
      return;
    }

    loadChapters().then(function (chapters) {
      if (!chapters) {
        return;
      }
      var entry = chapters.find(function (item) {
        return item.slug === currentSlug;
      });
      if (!entry) {
        return;
      }
      var targetSlug = direction === "prev" ? entry.prev : entry.next;
      if (!targetSlug) {
        return;
      }
      var targetEntry = chapters.find(function (item) {
        return item.slug === targetSlug;
      });
      if (targetEntry && targetEntry.path) {
        var inChaptersDir = /\/chapters\//i.test(window.location.pathname);
        window.location.href = inChaptersDir
          ? targetSlug + ".html"
          : targetEntry.path;
      }
    });
  }

  function handleKeydown(event) {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    if (
      isInteractiveTarget(event.target) ||
      isInteractiveTarget(document.activeElement)
    ) {
      return;
    }

    var isRtl = document.documentElement.getAttribute("dir") === "rtl";
    var direction;
    if (event.key === "ArrowLeft") {
      direction = isRtl ? "next" : "prev";
    } else {
      direction = isRtl ? "prev" : "next";
    }

    var domHref = findDomNavHref(direction);
    if (domHref || getCurrentChapterSlug()) {
      event.preventDefault();
      navigateChapter(direction);
    }
  }

  /* ------------------------------------------------------------------------
     Control Event Binding
     ------------------------------------------------------------------------ */
  function bindControls() {
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      var themeBtn = target.closest("[data-theme-choice]");
      if (themeBtn) {
        setTheme(themeBtn.getAttribute("data-theme-choice"));
        return;
      }

      var cycleThemeBtn = target.closest('[data-action="cycle-theme"]');
      if (cycleThemeBtn) {
        var currentTheme = getTheme();
        var nextIdx =
          (VALID_THEMES.indexOf(currentTheme) + 1) % VALID_THEMES.length;
        setTheme(VALID_THEMES[nextIdx]);
        return;
      }

      var fontBtn = target.closest("[data-font-choice]");
      if (fontBtn) {
        setFont(fontBtn.getAttribute("data-font-choice"));
        return;
      }

      var toggleFontBtn = target.closest('[data-action="toggle-font"]');
      if (toggleFontBtn) {
        setFont(getFont() === "serif" ? "sans" : "serif");
        return;
      }

      var decBtn = target.closest('[data-action="font-decrease"]');
      if (decBtn) {
        stepFontSize(-1);
        return;
      }

      var incBtn = target.closest('[data-action="font-increase"]');
      if (incBtn) {
        stepFontSize(1);
        return;
      }

      var resetBtn = target.closest('[data-action="font-reset"]');
      if (resetBtn) {
        setFontSize(FONT_SIZE_DEFAULT);
        return;
      }

      var readBtn = target.closest('[data-action="toggle-read"]');
      if (readBtn) {
        var slug = readBtn.getAttribute("data-chapter") || getCurrentChapterSlug();
        toggleChapterRead(slug);
      }
    });

    document.addEventListener("keydown", handleKeydown);

    window.addEventListener(
      "scroll",
      function () {
        hasScrolled = true;
        scheduleReadingProgressUpdate();
      },
      { passive: true }
    );

    window.addEventListener("resize", scheduleReadingProgressUpdate, {
      passive: true
    });

    /* Keep preferences and read state synchronized across open tabs */
    window.addEventListener("storage", function (event) {
      if (!event.key) {
        return;
      }
      if (event.key === STORAGE_KEYS.theme) {
        applyTheme(getTheme(), false);
      } else if (event.key === STORAGE_KEYS.font) {
        applyFont(getFont(), false);
      } else if (event.key === STORAGE_KEYS.fontSize) {
        applyFontSize(getFontSize(), false);
      } else if (event.key === STORAGE_KEYS.readChapters) {
        syncReadStatusUI();
      }
    });
  }

  function refreshUI() {
    syncThemeControls(getTheme());
    syncFontControls(getFont());
    syncFontSizeControls(getFontSize());
    syncReadStatusUI();
    updateReadingProgress();
  }

  function init() {
    bindControls();
    refreshUI();

    /* Prefetch manifest silently over HTTP(S) to enable fallback nav and totals */
    if (
      window.location.protocol === "http:" ||
      window.location.protocol === "https:"
    ) {
      loadChapters().then(function (chapters) {
        if (chapters) {
          syncReadStatusUI();
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  /* Public API for chapter pages and interactive labs */
  window.QuietCraftReader = {
    getTheme: getTheme,
    setTheme: setTheme,
    getFont: getFont,
    setFont: setFont,
    getFontSize: getFontSize,
    setFontSize: setFontSize,
    stepFontSize: stepFontSize,
    getReadChapters: getReadChapters,
    isChapterRead: isChapterRead,
    markChapterRead: markChapterRead,
    toggleChapterRead: toggleChapterRead,
    getCurrentChapterSlug: getCurrentChapterSlug,
    loadChapters: loadChapters,
    refreshUI: refreshUI
  };
})();
