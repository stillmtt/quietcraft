/* ==========================================================================
   The Quiet Craft — Chapter 16 Interactive Lab
   Design Token Layering: Primitive Brand Color -> Semantic Tokens ->
   Simultaneous Light & Dark UI Previews (Button, Card, Badge, Focus Ring)
   Mounts into [data-lab="ch16-design-tokens"]
   Zero external dependencies; respects Light / Night / Sepia CSS variables
   and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch16-design-tokens";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var PRESETS = [
    { name: "Terracotta", hex: "#8C4A27" },
    { name: "Cobalt", hex: "#2563EB" },
    { name: "Forest", hex: "#1F7A53" },
    { name: "Plum", hex: "#7C3AED" },
    { name: "Crimson", hex: "#C23434" },
    { name: "Teal", hex: "#0F766E" }
  ];

  var SEMANTIC_ROLES = [
    {
      id: "action",
      token: "--action-primary",
      component: "Button",
      lightStop: "700",
      darkStop: "400"
    },
    {
      id: "surface",
      token: "--surface-tint",
      component: "Card",
      lightStop: "100",
      darkStop: "900"
    },
    {
      id: "badge",
      token: "--badge-bg / --badge-fg",
      component: "Badge",
      lightStop: "100",
      darkStop: "900"
    },
    {
      id: "focus",
      token: "--focus-ring",
      component: "Focus Ring",
      lightStop: "600",
      darkStop: "300"
    }
  ];

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      '.ch16-controls { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-3); margin-block-end: var(--space-4); }',
      '.ch16-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }',
      '.ch16-swatch-btn { appearance: none; display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2rem; padding-block: 0.25rem; padding-inline: var(--space-2); background-color: var(--color-surface-elevated); color: var(--color-text); border: var(--border-thin) solid var(--color-border-strong); border-radius: var(--radius-sm); font-family: var(--font-ui); font-size: var(--text-xs); font-weight: 600; cursor: pointer; }',
      '.ch16-swatch-btn[aria-pressed="true"] { border-color: var(--color-focus); box-shadow: 0 0 0 1px var(--color-focus); }',
      '.ch16-swatch-dot { inline-size: 0.875rem; block-size: 0.875rem; border-radius: var(--radius-pill); border: 1px solid rgba(0, 0, 0, 0.2); flex-shrink: 0; }',
      '.ch16-color-wrap { display: inline-flex; align-items: center; gap: var(--space-2); }',
      '.ch16-color-input { inline-size: 2.25rem; block-size: 2rem; padding: 2px; border: var(--border-thin) solid var(--color-border-strong); border-radius: var(--radius-sm); background-color: var(--color-surface-elevated); cursor: pointer; }',
      '.ch16-hex-tag { font-family: var(--font-mono); font-size: var(--text-xs); font-weight: 600; color: var(--color-text); padding-block: 0.2rem; padding-inline: var(--space-2); background-color: var(--color-code-bg); border-radius: var(--radius-xs); }',
      '.ch16-diagram-wrap { margin-block-end: var(--space-4); }',
      '.ch16-svg-node { cursor: pointer; transition: opacity var(--duration-fast) var(--ease-standard); }',
      '.ch16-svg-node:hover { opacity: 0.88; }',
      '.ch16-svg-node:focus-visible { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: 2px; }',
      '.ch16-previews { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--space-4); }',
      '.ch16-preview { padding-block: var(--space-4); padding-inline: var(--space-4); border-radius: var(--radius-md); border: var(--border-thin) solid var(--pv-border); background-color: var(--pv-canvas); color: var(--pv-text); font-family: var(--font-ui); }',
      '.ch16-preview-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); margin-block-end: var(--space-3); font-size: var(--text-xs); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--pv-muted); }',
      '.ch16-card { border-radius: var(--radius-md); border: 1px solid var(--pv-card-border); background-color: var(--pv-card-bg); overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); }',
      '.ch16-card-tint { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); padding-block: var(--space-2); padding-inline: var(--space-3); background-color: var(--pv-surface-tint); border-block-end: 1px solid var(--pv-card-border); }',
      '.ch16-card-kicker { font-family: var(--font-mono); font-size: 0.7rem; font-weight: 600; color: var(--pv-badge-fg); }',
      '.ch16-badge { display: inline-flex; align-items: center; gap: 0.25rem; padding-block: 0.15rem; padding-inline: 0.55rem; border-radius: var(--radius-pill); background-color: var(--pv-badge-bg); color: var(--pv-badge-fg); border: 1px solid var(--pv-badge-border); font-size: 0.72rem; font-weight: 700; }',
      '.ch16-card-body { padding-block: var(--space-3); padding-inline: var(--space-3); display: grid; gap: var(--space-3); }',
      '.ch16-card-title { margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--pv-text); }',
      '.ch16-card-copy { margin: 0; font-size: 0.8rem; line-height: 1.5; color: var(--pv-muted); }',
      '.ch16-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }',
      '.ch16-primary-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; padding-block: 0.45rem; padding-inline: 0.9rem; border-radius: var(--radius-sm); border: 1px solid var(--pv-action-bg); background-color: var(--pv-action-bg); color: var(--pv-action-fg); font-family: var(--font-ui); font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: transform var(--duration-fast) var(--ease-standard), opacity var(--duration-fast) var(--ease-standard); }',
      '.ch16-primary-btn:hover { opacity: 0.9; }',
      '.ch16-primary-btn:active { transform: scale(0.98); }',
      '.ch16-primary-btn:focus-visible { outline: 2px solid var(--pv-focus-ring); outline-offset: 2px; }',
      '.ch16-focus-demo { appearance: none; display: inline-flex; align-items: center; gap: 0.35rem; padding-block: 0.4rem; padding-inline: 0.7rem; border-radius: var(--radius-sm); border: 1px solid var(--pv-border); background-color: var(--pv-canvas); color: var(--pv-text); font-family: var(--font-ui); font-size: 0.75rem; font-weight: 600; cursor: pointer; }',
      '.ch16-focus-demo.is-ring-visible, .ch16-focus-demo:focus-visible { outline: 2.5px solid var(--pv-focus-ring); outline-offset: 2px; }',
      '.ch16-token-table { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.35rem var(--space-3); margin-block-start: var(--space-3); padding-block-start: var(--space-2); border-block-start: 1px solid var(--pv-border); font-family: var(--font-mono); font-size: 0.68rem; color: var(--pv-muted); }',
      '.ch16-token-chip { display: inline-flex; align-items: center; gap: 0.35rem; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.ch16-mini-swatch { inline-size: 0.625rem; block-size: 0.625rem; border-radius: 2px; border: 1px solid rgba(128, 128, 128, 0.35); flex-shrink: 0; }',
      '@media (prefers-reduced-motion: reduce) { .ch16-svg-node, .ch16-primary-btn { transition: none; } .ch16-primary-btn:active { transform: none; } }'
    ].join("\n");
    document.head.appendChild(style);
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  /* ------------------------------------------------------------------------
     Pure Vanilla Color Math (Hex <-> RGB <-> HSL + WCAG 2.1 Contrast)
     ------------------------------------------------------------------------ */
  function normalizeHex(hex) {
    var clean = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      clean =
        clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return "#8C4A27";
    }
    return "#" + clean.toUpperCase();
  }

  function hexToRgb(hex) {
    var h = normalizeHex(hex).slice(1);
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    function toHex(n) {
      var clamped = Math.max(0, Math.min(255, Math.round(n)));
      var str = clamped.toString(16).toUpperCase();
      return str.length === 1 ? "0" + str : str;
    }
    return "#" + toHex(r) + toHex(g) + toHex(b);
  }

  function rgbToHsl(r, g, b) {
    var rn = r / 255;
    var gn = g / 255;
    var bn = b / 255;
    var max = Math.max(rn, gn, bn);
    var min = Math.min(rn, gn, bn);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;

    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) {
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
      } else if (max === gn) {
        h = (bn - rn) / d + 2;
      } else {
        h = (rn - gn) / d + 4;
      }
      h *= 60;
    }

    return {
      h: Math.round(h),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function hslToHex(h, s, l) {
    var hn = ((h % 360) + 360) % 360;
    var sn = Math.max(0, Math.min(100, s)) / 100;
    var ln = Math.max(0, Math.min(100, l)) / 100;

    var c = (1 - Math.abs(2 * ln - 1)) * sn;
    var x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    var m = ln - c / 2;

    var r1 = 0,
      g1 = 0,
      b1 = 0;
    if (hn < 60) {
      r1 = c;
      g1 = x;
    } else if (hn < 120) {
      r1 = x;
      g1 = c;
    } else if (hn < 180) {
      g1 = c;
      b1 = x;
    } else if (hn < 240) {
      g1 = x;
      b1 = c;
    } else if (hn < 300) {
      r1 = x;
      b1 = c;
    } else {
      r1 = c;
      b1 = x;
    }

    return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
  }

  function relativeLuminance(hex) {
    var rgb = hexToRgb(hex);
    function channel(v) {
      var s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }
    return (
      0.2126 * channel(rgb.r) +
      0.7152 * channel(rgb.g) +
      0.0722 * channel(rgb.b)
    );
  }

  function contrastRatio(hexA, hexB) {
    var lumA = relativeLuminance(hexA);
    var lumB = relativeLuminance(hexB);
    var lighter = Math.max(lumA, lumB);
    var darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function bestTextOn(bgHex) {
    var lightInk = "#FFFFFF";
    var darkInk = "#14171A";
    var cLight = contrastRatio(bgHex, lightInk);
    var cDark = contrastRatio(bgHex, darkInk);
    return cLight >= cDark
      ? { hex: lightInk, ratio: cLight }
      : { hex: darkInk, ratio: cDark };
  }

  function wcagGrade(ratio) {
    if (ratio >= 7) return "AAA";
    if (ratio >= 4.5) return "AA";
    if (ratio >= 3) return "AA Large";
    return "Low";
  }

  /* Deterministically build Primitive Ramp + Light/Dark Semantic Tokens */
  function buildTokenSystem(primitiveHex) {
    var baseHex = normalizeHex(primitiveHex);
    var rgb = hexToRgb(baseHex);
    var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    var h = hsl.h;
    var baseS = Math.max(22, Math.min(82, hsl.s));

    /* Ensure brand-700 has crisp contrast on light white cards,
       and brand-400 has crisp contrast on dark #1B1F24 cards */
    var stop100 = hslToHex(h, Math.min(baseS, 60), 94);
    var stop200 = hslToHex(h, Math.min(baseS, 64), 83);
    var stop300 = hslToHex(h, Math.min(baseS + 6, 86), 74);
    var stop400 = hslToHex(h, Math.min(baseS + 4, 84), 63);
    var stop600 = hslToHex(h, Math.min(baseS + 4, 82), 45);
    var stop700 = hslToHex(h, Math.min(baseS + 6, 82), 34);
    var stop900 = hslToHex(h, Math.max(18, Math.min(baseS, 54)), 19);

    /* Nudge light-mode action fill darker if hue is high-luminance (e.g. yellow/lime) */
    var lightBtnL = 34;
    while (
      lightBtnL > 22 &&
      contrastRatio(stop700, "#FFFFFF") < 4.8 &&
      contrastRatio(stop700, "#14171A") < 4.8
    ) {
      lightBtnL -= 3;
      stop700 = hslToHex(h, Math.min(baseS + 6, 82), lightBtnL);
    }

    var lightActionFg = bestTextOn(stop700);
    var darkActionFg = bestTextOn(stop400);

    var lightBadgeFg = stop700;
    var darkBadgeFg = stop300;

    return {
      baseHex: baseHex,
      hsl: hsl,
      primitives: {
        "100": stop100,
        "200": stop200,
        "300": stop300,
        "400": stop400,
        "600": stop600,
        "700": stop700,
        "900": stop900
      },
      light: {
        canvas: "#FAF9F6",
        cardBg: "#FFFFFF",
        text: "#1F2328",
        muted: "#525B65",
        border: "#D9D4C9",
        actionBg: stop700,
        actionFg: lightActionFg.hex,
        actionContrast: lightActionFg.ratio,
        surfaceTint: stop100,
        cardBorder: stop200,
        badgeBg: stop100,
        badgeFg: lightBadgeFg,
        badgeBorder: stop200,
        badgeContrast: contrastRatio(stop100, lightBadgeFg),
        focusRing: stop600,
        focusContrast: contrastRatio(stop600, "#FFFFFF")
      },
      dark: {
        canvas: "#14171A",
        cardBg: "#1B1F24",
        text: "#D8DCE2",
        muted: "#9AA3B0",
        border: "#2C333D",
        actionBg: stop400,
        actionFg: darkActionFg.hex,
        actionContrast: darkActionFg.ratio,
        surfaceTint: stop900,
        cardBorder: hslToHex(h, Math.max(16, Math.min(baseS, 48)), 30),
        badgeBg: stop900,
        badgeFg: darkBadgeFg,
        badgeBorder: hslToHex(h, Math.max(18, Math.min(baseS, 54)), 34),
        badgeContrast: contrastRatio(stop900, darkBadgeFg),
        focusRing: stop300,
        focusContrast: contrastRatio(stop300, "#1B1F24")
      }
    };
  }

  function prepareHost(slot) {
    var existingMount = slot.querySelector("[data-lab-mount]");
    var controlsWrap = el("div", { class: "ch16-controls" });
    var readoutsWrap = el("div", { class: "lab-readouts", "aria-live": "polite" });
    var stageEl;

    if (existingMount && existingMount.classList.contains("lab-stage")) {
      existingMount.innerHTML = "";
      stageEl = existingMount;
      slot.insertBefore(controlsWrap, stageEl);
      if (stageEl.nextSibling) {
        slot.insertBefore(readoutsWrap, stageEl.nextSibling);
      } else {
        slot.appendChild(readoutsWrap);
      }
    } else if (existingMount) {
      existingMount.innerHTML = "";
      stageEl = el("div", { class: "lab-stage" });
      existingMount.appendChild(controlsWrap);
      existingMount.appendChild(stageEl);
      existingMount.appendChild(readoutsWrap);
    } else {
      var existingCaption = slot.querySelector("figcaption");
      slot.innerHTML = "";
      var header = el("div", { class: "lab-header" });
      header.appendChild(
        el("h3", { class: "lab-title" }, "Primitive & Semantic Design Token Layering")
      );
      header.appendChild(el("span", { class: "lab-tag" }, "Interactive Lab"));
      stageEl = el("div", { class: "lab-stage" });
      slot.appendChild(header);
      slot.appendChild(controlsWrap);
      slot.appendChild(stageEl);
      slot.appendChild(readoutsWrap);
      if (existingCaption) {
        slot.appendChild(existingCaption);
      } else {
        slot.appendChild(
          el(
            "figcaption",
            null,
            "Choose a primitive brand color to generate a tonal scale and watch semantic tokens simultaneously update Light and Dark previews for button, card, badge, and focus ring."
          )
        );
      }
    }

    return {
      controls: controlsWrap,
      stage: stageEl,
      readouts: readoutsWrap
    };
  }

  function mountLab(slot) {
    if (!slot || slot.dataset.labMounted === "true") {
      return;
    }
    slot.dataset.labMounted = "true";
    injectStyles();

    var host = prepareHost(slot);
    var uid = "ch16-" + Math.random().toString(36).slice(2, 8);

    var state = {
      hex: "#8C4A27",
      selectedRole: "action",
      showFocusRing: true,
      publishClicks: 0
    };

    /* --- Controls --- */
    var presetGroup = el("div", { class: "lab-control-group" });
    presetGroup.appendChild(
      el("span", { class: "lab-label" }, "Primitive Brand Color")
    );
    var swatchesRow = el("div", {
      class: "ch16-swatches",
      role: "group",
      "aria-label": "Brand color presets"
    });
    var presetBtns = [];
    PRESETS.forEach(function (preset) {
      var btn = el("button", {
        type: "button",
        class: "ch16-swatch-btn",
        "aria-pressed": String(preset.hex === state.hex)
      });
      var dot = el("span", { class: "ch16-swatch-dot", "aria-hidden": "true" });
      dot.style.backgroundColor = preset.hex;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(preset.name));
      btn.addEventListener("click", function () {
        state.hex = preset.hex;
        colorInput.value = preset.hex;
        render();
      });
      presetBtns.push({ hex: preset.hex, btn: btn });
      swatchesRow.appendChild(btn);
    });
    presetGroup.appendChild(swatchesRow);

    var customGroup = el("div", { class: "lab-control-group" });
    var pickerId = uid + "-picker";
    customGroup.appendChild(
      el("label", { class: "lab-label", for: pickerId }, "Custom Primitive")
    );
    var colorWrap = el("div", { class: "ch16-color-wrap" });
    var colorInput = el("input", {
      id: pickerId,
      type: "color",
      class: "ch16-color-input",
      value: state.hex,
      "aria-label": "Pick custom primitive brand color"
    });
    var hexTag = el("span", { class: "ch16-hex-tag" }, state.hex);
    colorInput.addEventListener("input", function () {
      state.hex = normalizeHex(colorInput.value);
      render();
    });
    colorWrap.appendChild(colorInput);
    colorWrap.appendChild(hexTag);
    customGroup.appendChild(colorWrap);

    var focusGroup = el("div", { class: "lab-control-group" });
    focusGroup.appendChild(el("span", { class: "lab-label" }, "Focus State"));
    var focusToggle = el(
      "button",
      {
        type: "button",
        class: "lab-btn",
        "aria-pressed": String(state.showFocusRing)
      },
      "Show :focus-visible Ring"
    );
    focusToggle.addEventListener("click", function () {
      state.showFocusRing = !state.showFocusRing;
      focusToggle.setAttribute("aria-pressed", String(state.showFocusRing));
      renderPreviews(buildTokenSystem(state.hex));
    });
    focusGroup.appendChild(focusToggle);

    host.controls.appendChild(presetGroup);
    host.controls.appendChild(customGroup);
    host.controls.appendChild(focusGroup);

    /* --- Stage: SVG Token Mapping + Simultaneous Light & Dark Previews --- */
    var diagramWrap = el("div", { class: "ch16-diagram-wrap" });
    var previewsGrid = el("div", { class: "ch16-previews" });
    host.stage.appendChild(diagramWrap);
    host.stage.appendChild(previewsGrid);

    function buildPreviewPane(modeLabel, tokens, modeKey) {
      var pane = el("section", {
        class: "ch16-preview",
        "aria-label": modeLabel + " semantic token preview"
      });
      pane.style.setProperty("--pv-canvas", tokens.canvas);
      pane.style.setProperty("--pv-card-bg", tokens.cardBg);
      pane.style.setProperty("--pv-text", tokens.text);
      pane.style.setProperty("--pv-muted", tokens.muted);
      pane.style.setProperty("--pv-border", tokens.border);
      pane.style.setProperty("--pv-action-bg", tokens.actionBg);
      pane.style.setProperty("--pv-action-fg", tokens.actionFg);
      pane.style.setProperty("--pv-surface-tint", tokens.surfaceTint);
      pane.style.setProperty("--pv-card-border", tokens.cardBorder);
      pane.style.setProperty("--pv-badge-bg", tokens.badgeBg);
      pane.style.setProperty("--pv-badge-fg", tokens.badgeFg);
      pane.style.setProperty("--pv-badge-border", tokens.badgeBorder);
      pane.style.setProperty("--pv-focus-ring", tokens.focusRing);

      var head = el("div", { class: "ch16-preview-head" });
      head.appendChild(el("span", null, modeLabel));
      head.appendChild(
        el(
          "span",
          { class: "svg-mono" },
          "Btn " +
            tokens.actionContrast.toFixed(1) +
            ":1 " +
            wcagGrade(tokens.actionContrast)
        )
      );
      pane.appendChild(head);

      /* Card component */
      var card = el("div", { class: "ch16-card" });
      var cardTint = el("div", { class: "ch16-card-tint" });
      cardTint.appendChild(
        el("span", { class: "ch16-card-kicker" }, "--surface-tint")
      );
      /* Badge component */
      cardTint.appendChild(el("span", { class: "ch16-badge" }, "Tokens Synced"));
      card.appendChild(cardTint);

      var cardBody = el("div", { class: "ch16-card-body" });
      cardBody.appendChild(
        el("h4", { class: "ch16-card-title" }, "Shared Interface Vocabulary")
      );
      cardBody.appendChild(
        el(
          "p",
          { class: "ch16-card-copy" },
          "Components reference semantic roles rather than raw hex values, so one primitive update re-themes both surfaces."
        )
      );

      var actions = el("div", { class: "ch16-actions" });
      /* Button component */
      var btnLabel =
        state.publishClicks > 0
          ? "Published (" + state.publishClicks + ")"
          : "Publish System";
      var primaryBtn = el(
        "button",
        {
          type: "button",
          class: "ch16-primary-btn"
        },
        btnLabel
      );
      primaryBtn.addEventListener("click", function () {
        state.publishClicks += 1;
        state.selectedRole = "action";
        render();
      });
      actions.appendChild(primaryBtn);

      /* Focus ring component */
      var focusDemo = el(
        "button",
        {
          type: "button",
          class:
            "ch16-focus-demo" + (state.showFocusRing ? " is-ring-visible" : "")
        },
        "Focus Ring Target"
      );
      focusDemo.addEventListener("click", function () {
        state.selectedRole = "focus";
        renderDiagram(buildTokenSystem(state.hex));
      });
      actions.appendChild(focusDemo);

      cardBody.appendChild(actions);
      card.appendChild(cardBody);
      pane.appendChild(card);

      /* Compact semantic token table inside preview */
      var tokenList = [
        { name: "--action-primary", val: tokens.actionBg },
        { name: "--surface-tint", val: tokens.surfaceTint },
        { name: "--badge-fg", val: tokens.badgeFg },
        { name: "--focus-ring", val: tokens.focusRing }
      ];
      var tbl = el("div", { class: "ch16-token-table" });
      tokenList.forEach(function (t) {
        var chip = el("span", {
          class: "ch16-token-chip",
          title: modeKey + " " + t.name + ": " + t.val
        });
        var sw = el("span", { class: "ch16-mini-swatch", "aria-hidden": "true" });
        sw.style.backgroundColor = t.val;
        chip.appendChild(sw);
        chip.appendChild(document.createTextNode(t.name + " " + t.val));
        tbl.appendChild(chip);
      });
      pane.appendChild(tbl);

      return pane;
    }

    function renderDiagram(sys) {
      var W = 760;
      var H = 228;
      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-svg-title " + uid + "-svg-desc"
      });
      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-svg-title" },
          "Three-tier design token architecture diagram mapping primitive stops to semantic roles and UI components"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-svg-desc" },
          "Flowchart showing generated primitive ramp stops from " +
            sys.baseHex +
            " wired into semantic tokens for Light and Dark themes, feeding Button, Card, Badge, and Focus Ring components."
        )
      );

      /* Column headings */
      var cols = [
        { x: 108, title: "1. PRIMITIVE RAMP" },
        { x: 380, title: "2. SEMANTIC TOKENS (L / D)" },
        { x: 646, title: "3. UI COMPONENTS" }
      ];
      cols.forEach(function (c) {
        svg.appendChild(
          svgEl(
            "text",
            {
              x: c.x,
              y: 18,
              "text-anchor": "middle",
              class: "svg-muted",
              "font-size": 10.5,
              "font-weight": 700
            },
            c.title
          )
        );
      });

      /* Primitive nodes (6 stops shown cleanly) */
      var primStops = ["100", "300", "400", "600", "700", "900"];
      var primPos = {};
      var pBoxX = 16;
      var pBoxW = 184;
      var pBoxH = 26;
      var pGap = 6;

      primStops.forEach(function (stop, idx) {
        var y = 30 + idx * (pBoxH + pGap);
        primPos[stop] = { x: pBoxX + pBoxW, y: y + pBoxH / 2 };
        var hex = sys.primitives[stop];
        var activeRoleObj = SEMANTIC_ROLES.find(function (r) {
          return r.id === state.selectedRole;
        });
        var isUsedBySelected =
          activeRoleObj &&
          (activeRoleObj.lightStop === stop || activeRoleObj.darkStop === stop);

        svg.appendChild(
          svgEl("rect", {
            x: pBoxX,
            y: y,
            width: pBoxW,
            height: pBoxH,
            rx: 4,
            fill: "var(--color-surface)",
            stroke: isUsedBySelected
              ? "var(--color-accent)"
              : "var(--color-border-strong)",
            "stroke-width": isUsedBySelected ? 1.8 : 1.1
          })
        );
        svg.appendChild(
          svgEl("rect", {
            x: pBoxX + 6,
            y: y + 5,
            width: 16,
            height: 16,
            rx: 3,
            fill: hex,
            stroke: "var(--color-border-strong)",
            "stroke-width": 0.8
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: pBoxX + 28,
              y: y + 17,
              class: "svg-mono",
              "font-size": 10.5,
              "font-weight": isUsedBySelected ? 700 : 500,
              fill: "var(--color-text)"
            },
            "--brand-" + stop
          )
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: pBoxX + pBoxW - 8,
              y: y + 17,
              "text-anchor": "end",
              class: "svg-mono svg-muted",
              "font-size": 9.5
            },
            hex
          )
        );
      });

      /* Semantic nodes + Component nodes */
      var sBoxX = 266;
      var sBoxW = 228;
      var sBoxH = 38;
      var sGap = 11;

      var cBoxX = 556;
      var cBoxW = 186;

      SEMANTIC_ROLES.forEach(function (role, idx) {
        var sy = 32 + idx * (sBoxH + sGap);
        var midY = sy + sBoxH / 2;
        var isSel = state.selectedRole === role.id;

        var lightHex = sys.primitives[role.lightStop];
        var darkHex = sys.primitives[role.darkStop];

        /* Curves from Light stop and Dark stop into Semantic box */
        [
          { stop: role.lightStop, dashed: false },
          { stop: role.darkStop, dashed: true }
        ].forEach(function (edge) {
          var from = primPos[edge.stop];
          if (!from) return;
          var cx1 = from.x + 30;
          var cx2 = sBoxX - 30;
          svg.appendChild(
            svgEl("path", {
              d:
                "M " +
                from.x +
                " " +
                from.y +
                " C " +
                cx1 +
                " " +
                from.y +
                ", " +
                cx2 +
                " " +
                midY +
                ", " +
                sBoxX +
                " " +
                midY,
              fill: "none",
              stroke: isSel
                ? "var(--color-accent)"
                : "var(--color-diagram-stroke)",
              "stroke-width": isSel ? 1.8 : 1,
              "stroke-opacity": isSel ? "0.95" : "0.28",
              "stroke-dasharray": edge.dashed ? "4 3" : null
            })
          );
        });

        /* Edge from Semantic box to Component box */
        svg.appendChild(
          svgEl("line", {
            x1: sBoxX + sBoxW,
            y1: midY,
            x2: cBoxX,
            y2: midY,
            stroke: isSel
              ? "var(--color-accent)"
              : "var(--color-diagram-stroke)",
            "stroke-width": isSel ? 1.8 : 1.1,
            "stroke-opacity": isSel ? "0.95" : "0.35"
          })
        );

        /* Interactive Semantic + Component pair */
        var g = svgEl("g", {
          class: "ch16-svg-node",
          tabindex: "0",
          role: "button",
          "aria-pressed": String(isSel),
          "aria-label":
            role.token +
            " maps brand-" +
            role.lightStop +
            " in Light and brand-" +
            role.darkStop +
            " in Dark to " +
            role.component
        });

        /* Semantic box */
        g.appendChild(
          svgEl("rect", {
            x: sBoxX,
            y: sy,
            width: sBoxW,
            height: sBoxH,
            rx: 5,
            fill: isSel ? "var(--color-accent-soft)" : "var(--color-surface)",
            stroke: isSel ? "var(--color-accent)" : "var(--color-border-strong)",
            "stroke-width": isSel ? 1.8 : 1.2
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: sBoxX + 10,
              y: sy + 15,
              class: "svg-mono",
              "font-size": 10.5,
              "font-weight": 700,
              fill: "var(--color-text)"
            },
            role.token
          )
        );

        /* Dual L / D swatches inside semantic box */
        g.appendChild(
          svgEl("circle", {
            cx: sBoxX + 16,
            cy: sy + 28,
            r: 5,
            fill: lightHex,
            stroke: "var(--color-border-strong)",
            "stroke-width": 0.9
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: sBoxX + 26,
              y: sy + 31.5,
              class: "svg-mono svg-muted",
              "font-size": 9.5
            },
            "Light:" + role.lightStop
          )
        );
        g.appendChild(
          svgEl("circle", {
            cx: sBoxX + 116,
            cy: sy + 28,
            r: 5,
            fill: darkHex,
            stroke: "var(--color-border-strong)",
            "stroke-width": 0.9
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: sBoxX + 126,
              y: sy + 31.5,
              class: "svg-mono svg-muted",
              "font-size": 9.5
            },
            "Dark:" + role.darkStop
          )
        );

        /* Component box */
        g.appendChild(
          svgEl("rect", {
            x: cBoxX,
            y: sy + 4,
            width: cBoxW,
            height: sBoxH - 8,
            rx: 5,
            fill: isSel ? "var(--color-info-soft)" : "var(--color-surface)",
            stroke: isSel ? "var(--color-info)" : "var(--color-border-strong)",
            "stroke-width": isSel ? 1.8 : 1.2
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: cBoxX + cBoxW / 2,
              y: midY + 4,
              "text-anchor": "middle",
              "font-size": 11.5,
              "font-weight": 600,
              style: "fill: " + (isSel ? "var(--color-info)" : "var(--color-text)")
            },
            role.component
          )
        );

        var activate = function () {
          state.selectedRole = role.id;
          renderDiagram(buildTokenSystem(state.hex));
        };
        g.addEventListener("click", activate);
        g.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            activate();
          }
        });

        svg.appendChild(g);
      });

      diagramWrap.innerHTML = "";
      diagramWrap.appendChild(svg);
    }

    function renderPreviews(sys) {
      previewsGrid.innerHTML = "";
      previewsGrid.appendChild(
        buildPreviewPane("Light Mode Preview", sys.light, "light")
      );
      previewsGrid.appendChild(
        buildPreviewPane("Dark Mode Preview", sys.dark, "dark")
      );
    }

    function renderReadouts(sys) {
      host.readouts.innerHTML = "";
      var cards = [
        {
          label: "Primitive Brand Seed",
          value: sys.baseHex + " (H " + sys.hsl.h + "°)"
        },
        {
          label: "Light Button Contrast",
          value:
            sys.light.actionContrast.toFixed(1) +
            ":1 (" +
            wcagGrade(sys.light.actionContrast) +
            ")"
        },
        {
          label: "Dark Button Contrast",
          value:
            sys.dark.actionContrast.toFixed(1) +
            ":1 (" +
            wcagGrade(sys.dark.actionContrast) +
            ")"
        },
        {
          label: "Focus Ring Contrast (L / D)",
          value:
            sys.light.focusContrast.toFixed(1) +
            ":1 / " +
            sys.dark.focusContrast.toFixed(1) +
            ":1"
        }
      ];

      cards.forEach(function (card) {
        var box = el("div", { class: "lab-readout" });
        box.appendChild(el("span", { class: "lab-readout-label" }, card.label));
        box.appendChild(el("span", { class: "lab-readout-value" }, card.value));
        host.readouts.appendChild(box);
      });
    }

    function render() {
      var sys = buildTokenSystem(state.hex);
      hexTag.textContent = sys.baseHex;
      presetBtns.forEach(function (item) {
        item.btn.setAttribute(
          "aria-pressed",
          String(item.hex.toUpperCase() === sys.baseHex)
        );
      });
      renderDiagram(sys);
      renderPreviews(sys);
      renderReadouts(sys);
    }

    render();
  }

  function initAll() {
    var slots = document.querySelectorAll('[data-lab="' + LAB_ID + '"]');
    slots.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }

  window.QuietCraftLabs = window.QuietCraftLabs || {};
  window.QuietCraftLabs[LAB_ID] = { mount: mountLab, initAll: initAll };
})();
