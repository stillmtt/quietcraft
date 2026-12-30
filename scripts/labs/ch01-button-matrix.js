/* ==========================================================================
   The Quiet Craft — Chapter 01 Interactive Lab
   48-Variation Button Matrix Explorer
   Zero-dependency vanilla JS + inline SVG.
   Respects Light / Night / Sepia CSS custom properties and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-ch01-button-matrix";

  var STATES = [
    { id: "resting", label: "Resting" },
    { id: "hover", label: "Hover" },
    { id: "pressed", label: "Pressed" },
    { id: "disabled", label: "Disabled" }
  ];

  var LAYOUTS = [
    {
      id: "phone",
      label: "Phone",
      viewportLabel: "360 px · Touch",
      frameW: 210,
      frameH: 156,
      btnW: 170,
      btnH: 48,
      btnRadius: 8,
      btnFontSize: 13,
      spec: "100% × 48px · touch target"
    },
    {
      id: "tablet",
      label: "Tablet",
      viewportLabel: "768 px · Hybrid",
      frameW: 340,
      frameH: 156,
      btnW: 176,
      btnH: 42,
      btnRadius: 7,
      btnFontSize: 13,
      spec: "auto × 42px · hybrid target"
    },
    {
      id: "desktop",
      label: "Desktop",
      viewportLabel: "1280 px · Pointer",
      frameW: 470,
      frameH: 156,
      btnW: 158,
      btnH: 36,
      btnRadius: 6,
      btnFontSize: 12.5,
      spec: "auto × 36px · fine pointer"
    }
  ];

  var THEMES = [
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" }
  ];

  var DIRECTIONS = [
    { id: "ltr", label: "LTR" },
    { id: "rtl", label: "RTL" }
  ];

  /* Simulated preview surface tokens (distinct from outer reader theme) */
  var PREVIEW_PALETTES = {
    light: {
      canvasBg: "#FAF9F6",
      chromeBg: "#EFECE5",
      chromeLine: "#D9D4C9",
      ink: "#1F2328",
      muted: "#525B65",
      restingFill: "#8C4A27",
      restingStroke: "#7A3F20",
      restingText: "#FAF9F6",
      hoverFill: "#6E381B",
      hoverStroke: "#582B14",
      hoverRing: "rgba(140, 74, 39, 0.22)",
      pressedFill: "#542913",
      pressedStroke: "#3F1E0E",
      pressedRing: "rgba(140, 74, 39, 0.34)",
      disabledFill: "#E5E0D6",
      disabledStroke: "#B8B0A0",
      disabledText: "#777E87",
      shadowColor: "rgba(31, 35, 40, 0.16)"
    },
    dark: {
      canvasBg: "#14171A",
      chromeBg: "#1E2329",
      chromeLine: "#313944",
      ink: "#E2E6EC",
      muted: "#95A0AE",
      restingFill: "#D49A6A",
      restingStroke: "#E0AE84",
      restingText: "#14171A",
      hoverFill: "#E3AF84",
      hoverStroke: "#F0C5A0",
      hoverRing: "rgba(212, 154, 106, 0.28)",
      pressedFill: "#B97F50",
      pressedStroke: "#D49A6A",
      pressedRing: "rgba(212, 154, 106, 0.42)",
      disabledFill: "#252B33",
      disabledStroke: "#414B59",
      disabledText: "#737E8D",
      shadowColor: "rgba(0, 0, 0, 0.45)"
    }
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      '[data-lab="ch01-button-matrix"] .ch01-controls-grid {' +
      "  display: grid;" +
      "  grid-template-columns: repeat(auto-fit, minmax(11.5rem, 1fr));" +
      "  gap: var(--space-3);" +
      "  margin-block-end: var(--space-4);" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-stage-wrap {' +
      "  display: grid;" +
      "  gap: var(--space-4);" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-svg-anim {' +
      "  transition: transform var(--duration-fast) var(--ease-standard)," +
      "    opacity var(--duration-fast) var(--ease-standard);" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-matrix-cell {' +
      "  cursor: pointer;" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-matrix-cell:focus-visible {' +
      "  outline: 2px solid var(--color-focus);" +
      "  outline-offset: 2px;" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-matrix-cell:hover {' +
      "  stroke: var(--color-accent);" +
      "  stroke-width: 1.5;" +
      "}" +
      '[data-lab="ch01-button-matrix"] .ch01-summary-bar {' +
      "  display: flex;" +
      "  flex-wrap: wrap;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: var(--space-2);" +
      "  margin-block-end: var(--space-3);" +
      "  font-size: var(--text-xs);" +
      "  color: var(--color-text-muted);" +
      "}" +
      "@media (prefers-reduced-motion: reduce) {" +
      '  [data-lab="ch01-button-matrix"] .ch01-svg-anim {' +
      "    transition: none;" +
      "  }" +
      "}";
    document.head.appendChild(style);
  }

  function svgEl(tag, attrs, textContent) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] !== undefined && attrs[key] !== null) {
          el.setAttribute(key, String(attrs[key]));
        }
      });
    }
    if (textContent !== undefined && textContent !== null) {
      el.textContent = String(textContent);
    }
    return el;
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function ensureMount(slot) {
    var mount = slot.querySelector("[data-lab-mount]");
    if (mount) {
      mount.innerHTML = "";
      return mount;
    }

    slot.innerHTML = "";
    var header = document.createElement("div");
    header.className = "lab-header";

    var title = document.createElement("h3");
    title.className = "lab-title";
    title.textContent = "48-Variation Button Matrix Explorer";

    var tag = document.createElement("span");
    tag.className = "lab-tag";
    tag.textContent = "Interactive Lab";

    header.appendChild(title);
    header.appendChild(tag);

    mount = document.createElement("div");
    mount.className = "lab-stage";
    mount.setAttribute("data-lab-mount", "");

    var caption = document.createElement("figcaption");
    caption.textContent =
      "Toggle State (4), Layout (3), Theme (2), and Direction (2)—or click any cell in the 48-cell combinatorial grid—to inspect how a single button multiplies into 48 distinct engineering cases.";

    slot.appendChild(header);
    slot.appendChild(mount);
    slot.appendChild(caption);
    return mount;
  }

  function getIndexById(list, id) {
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        return i;
      }
    }
    return 0;
  }

  function mountLab(slot) {
    if (slot.getAttribute("data-lab-initialized") === "true") {
      return;
    }
    slot.setAttribute("data-lab-initialized", "true");
    injectStyles();

    var mount = ensureMount(slot);

    var state = {
      interaction: "resting",
      layout: "desktop",
      theme: "light",
      direction: "ltr"
    };

    var visited = {};

    function computeComboIndex(sId, lId, tId, dId) {
      var sIdx = getIndexById(STATES, sId);
      var lIdx = getIndexById(LAYOUTS, lId);
      var tIdx = getIndexById(THEMES, tId);
      var dIdx = getIndexById(DIRECTIONS, dId);
      return sIdx * 12 + lIdx * 4 + tIdx * 2 + dIdx + 1;
    }

    function markVisited() {
      var key =
        state.interaction +
        "|" +
        state.layout +
        "|" +
        state.theme +
        "|" +
        state.direction;
      visited[key] = true;
    }

    markVisited();

    /* --- Controls --- */
    var controlsGrid = document.createElement("div");
    controlsGrid.className = "ch01-controls-grid";

    var buttonMaps = {
      interaction: [],
      layout: [],
      theme: [],
      direction: []
    };

    function createControlGroup(labelText, countText, items, stateKey) {
      var group = document.createElement("div");
      group.className = "lab-control-group";

      var label = document.createElement("div");
      label.className = "lab-label";
      var labelName = document.createElement("span");
      labelName.textContent = labelText;
      var labelCount = document.createElement("span");
      labelCount.className = "lab-badge";
      labelCount.textContent = countText;
      label.appendChild(labelName);
      label.appendChild(labelCount);

      var seg = document.createElement("div");
      seg.className = "lab-segmented";
      seg.setAttribute("role", "group");
      seg.setAttribute("aria-label", labelText);

      items.forEach(function (item) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lab-btn";
        btn.textContent = item.label;
        btn.setAttribute("data-value", item.id);
        btn.setAttribute("aria-pressed", String(state[stateKey] === item.id));
        btn.addEventListener("click", function () {
          state[stateKey] = item.id;
          markVisited();
          render();
        });
        buttonMaps[stateKey].push(btn);
        seg.appendChild(btn);
      });

      group.appendChild(label);
      group.appendChild(seg);
      return group;
    }

    controlsGrid.appendChild(
      createControlGroup("State", "4", STATES, "interaction")
    );
    controlsGrid.appendChild(
      createControlGroup("Layout", "3", LAYOUTS, "layout")
    );
    controlsGrid.appendChild(createControlGroup("Theme", "2", THEMES, "theme"));
    controlsGrid.appendChild(
      createControlGroup("Direction", "2", DIRECTIONS, "direction")
    );

    /* --- Summary Bar --- */
    var summaryBar = document.createElement("div");
    summaryBar.className = "ch01-summary-bar";

    var formulaBadge = document.createElement("span");
    formulaBadge.className = "lab-badge lab-badge--info";
    formulaBadge.textContent =
      "4 states × 3 layouts × 2 themes × 2 directions = 48 variations";

    var liveStatus = document.createElement("span");
    liveStatus.setAttribute("aria-live", "polite");

    summaryBar.appendChild(formulaBadge);
    summaryBar.appendChild(liveStatus);

    /* --- Inline SVG Diagram --- */
    var svgWrap = document.createElement("div");
    svgWrap.className = "ch01-stage-wrap";

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 720 420",
      role: "img",
      "aria-label":
        "Interactive button preview across layout, theme, state, and direction paired with a 48-cell variation matrix"
    });

    svgWrap.appendChild(svg);

    /* --- Readout Cards --- */
    var readouts = document.createElement("div");
    readouts.className = "lab-readouts";

    function createReadout(labelText) {
      var card = document.createElement("div");
      card.className = "lab-readout";
      var lbl = document.createElement("span");
      lbl.className = "lab-readout-label";
      lbl.textContent = labelText;
      var val = document.createElement("span");
      val.className = "lab-readout-value";
      card.appendChild(lbl);
      card.appendChild(val);
      readouts.appendChild(card);
      return val;
    }

    var comboCountValue = createReadout("Active Combination");
    var totalMatrixValue = createReadout("Matrix Product");
    var geometryValue = createReadout("Target Geometry");
    var exploredValue = createReadout("Variations Inspected");

    mount.appendChild(controlsGrid);
    mount.appendChild(summaryBar);
    mount.appendChild(svgWrap);
    mount.appendChild(readouts);

    function syncControls() {
      Object.keys(buttonMaps).forEach(function (key) {
        buttonMaps[key].forEach(function (btn) {
          btn.setAttribute(
            "aria-pressed",
            String(btn.getAttribute("data-value") === state[key])
          );
        });
      });
    }

    function renderSvg() {
      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      var layoutSpec = LAYOUTS[getIndexById(LAYOUTS, state.layout)];
      var palette = PREVIEW_PALETTES[state.theme];
      var isRtl = state.direction === "rtl";
      var reduced = prefersReducedMotion();
      var comboNum = computeComboIndex(
        state.interaction,
        state.layout,
        state.theme,
        state.direction
      );

      /* Background blueprint stage panel */
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: 8,
          width: 704,
          height: 214,
          rx: 10,
          fill: "var(--color-surface)",
          stroke: "var(--color-border)",
          "stroke-width": 1
        })
      );

      /* Subtle engineering grid inside top preview panel */
      for (var gx = 32; gx < 700; gx += 24) {
        svg.appendChild(
          svgEl("line", {
            x1: gx,
            y1: 12,
            x2: gx,
            y2: 218,
            class: "svg-grid-line"
          })
        );
      }
      for (var gy = 32; gy < 218; gy += 24) {
        svg.appendChild(
          svgEl("line", {
            x1: 12,
            y1: gy,
            x2: 708,
            y2: gy,
            class: "svg-grid-line"
          })
        );
      }

      /* Top-left and top-right status annotations */
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 24,
            y: 28,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          "VIEWPORT: " + layoutSpec.viewportLabel.toUpperCase()
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 696,
            y: 28,
            "text-anchor": "end",
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          "#" +
            comboNum +
            " / 48 · " +
            state.theme.toUpperCase() +
            " · " +
            state.direction.toUpperCase()
        )
      );

      /* Device viewport frame centered horizontally */
      var frameW = layoutSpec.frameW;
      var frameH = layoutSpec.frameH;
      var frameX = Math.round((720 - frameW) / 2);
      var frameY = 44;

      var deviceGroup = svgEl("g", {});
      deviceGroup.appendChild(
        svgEl("rect", {
          x: frameX,
          y: frameY,
          width: frameW,
          height: frameH,
          rx: state.layout === "phone" ? 16 : 10,
          fill: palette.canvasBg,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.75
        })
      );

      /* Simulated top bar inside device */
      var barH = 26;
      deviceGroup.appendChild(
        svgEl("rect", {
          x: frameX + 1,
          y: frameY + 1,
          width: frameW - 2,
          height: barH,
          rx: state.layout === "phone" ? 14 : 9,
          fill: palette.chromeBg
        })
      );
      deviceGroup.appendChild(
        svgEl("rect", {
          x: frameX + 1,
          y: frameY + 14,
          width: frameW - 2,
          height: barH - 13,
          fill: palette.chromeBg
        })
      );
      deviceGroup.appendChild(
        svgEl("line", {
          x1: frameX + 1,
          y1: frameY + barH,
          x2: frameX + frameW - 1,
          y2: frameY + barH,
          stroke: palette.chromeLine,
          "stroke-width": 1
        })
      );

      /* Chrome dots & flow bar aligned to inline-start (mirrors in RTL) */
      var dotStartX = isRtl ? frameX + frameW - 16 : frameX + 16;
      var dotStep = isRtl ? -10 : 10;
      for (var d = 0; d < 3; d += 1) {
        deviceGroup.appendChild(
          svgEl("circle", {
            cx: dotStartX + d * dotStep,
            cy: frameY + 13,
            r: 3,
            fill: palette.chromeLine
          })
        );
      }

      /* Simulated content lines above the button (aligned to inline-start) */
      var padX = 20;
      var line1W = Math.min(frameW - padX * 2, 130);
      var line2W = Math.min(frameW - padX * 2, 92);
      var line1X = isRtl ? frameX + frameW - padX - line1W : frameX + padX;
      var line2X = isRtl ? frameX + frameW - padX - line2W : frameX + padX;

      deviceGroup.appendChild(
        svgEl("rect", {
          x: line1X,
          y: frameY + 42,
          width: line1W,
          height: 7,
          rx: 3.5,
          fill: palette.chromeLine
        })
      );
      deviceGroup.appendChild(
        svgEl("rect", {
          x: line2X,
          y: frameY + 56,
          width: line2W,
          height: 6,
          rx: 3,
          fill: palette.chromeBg
        })
      );

      /* Button placement inside device viewport */
      var btnW = layoutSpec.btnW;
      var btnH = layoutSpec.btnH;
      var btnX;
      if (state.layout === "phone") {
        btnX = Math.round(frameX + (frameW - btnW) / 2);
      } else {
        btnX = isRtl ? frameX + frameW - padX - btnW : frameX + padX;
      }
      var btnY = Math.round(frameY + frameH - btnH - 24);

      /* Visual styles per interaction state */
      var fillColor = palette.restingFill;
      var strokeColor = palette.restingStroke;
      var textColor = palette.restingText;
      var strokeDash = null;
      var shiftY = 0;
      var showRing = false;
      var ringColor = palette.hoverRing;
      var showShadow = true;

      if (state.interaction === "hover") {
        fillColor = palette.hoverFill;
        strokeColor = palette.hoverStroke;
        shiftY = reduced ? 0 : -1.5;
        showRing = true;
        ringColor = palette.hoverRing;
      } else if (state.interaction === "pressed") {
        fillColor = palette.pressedFill;
        strokeColor = palette.pressedStroke;
        shiftY = reduced ? 0 : 1.5;
        showRing = true;
        ringColor = palette.pressedRing;
        showShadow = false;
      } else if (state.interaction === "disabled") {
        fillColor = palette.disabledFill;
        strokeColor = palette.disabledStroke;
        textColor = palette.disabledText;
        strokeDash = "4 3";
        showShadow = false;
      }

      var btnGroup = svgEl("g", {
        class: "ch01-svg-anim",
        transform: shiftY !== 0 ? "translate(0," + shiftY + ")" : ""
      });

      /* Elevation shadow for resting/hover */
      if (showShadow) {
        btnGroup.appendChild(
          svgEl("rect", {
            x: btnX,
            y: btnY + (state.interaction === "hover" ? 4 : 2),
            width: btnW,
            height: btnH,
            rx: layoutSpec.btnRadius,
            fill: palette.shadowColor
          })
        );
      }

      /* Outer hover/pressed halo ring */
      if (showRing) {
        btnGroup.appendChild(
          svgEl("rect", {
            x: btnX - 4,
            y: btnY - 4,
            width: btnW + 8,
            height: btnH + 8,
            rx: layoutSpec.btnRadius + 3,
            fill: "none",
            stroke: ringColor,
            "stroke-width": 4
          })
        );
      }

      /* Button body */
      btnGroup.appendChild(
        svgEl("rect", {
          x: btnX,
          y: btnY,
          width: btnW,
          height: btnH,
          rx: layoutSpec.btnRadius,
          fill: fillColor,
          stroke: strokeColor,
          "stroke-width": 1.5,
          "stroke-dasharray": strokeDash
        })
      );

      /* Leading check glyph & trailing directional arrow (mirrored in RTL) */
      var btnCenterY = btnY + btnH / 2;
      var checkX = isRtl ? btnX + btnW - 18 : btnX + 18;
      var arrowX = isRtl ? btnX + 18 : btnX + btnW - 18;

      /* Check icon */
      btnGroup.appendChild(
        svgEl("path", {
          d:
            "M " +
            (checkX - 4) +
            " " +
            btnCenterY +
            " L " +
            (checkX - 1) +
            " " +
            (btnCenterY + 3.2) +
            " L " +
            (checkX + 5) +
            " " +
            (btnCenterY - 3.5),
          fill: "none",
          stroke: textColor,
          "stroke-width": 1.8,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        })
      );

      /* Directional arrow (points right in LTR, left in RTL) */
      if (isRtl) {
        btnGroup.appendChild(
          svgEl("path", {
            d:
              "M " +
              (arrowX + 4) +
              " " +
              btnCenterY +
              " L " +
              (arrowX - 4) +
              " " +
              btnCenterY +
              " M " +
              (arrowX - 1) +
              " " +
              (btnCenterY - 3.5) +
              " L " +
              (arrowX - 4.5) +
              " " +
              btnCenterY +
              " L " +
              (arrowX - 1) +
              " " +
              (btnCenterY + 3.5),
            fill: "none",
            stroke: textColor,
            "stroke-width": 1.7,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          })
        );
      } else {
        btnGroup.appendChild(
          svgEl("path", {
            d:
              "M " +
              (arrowX - 4) +
              " " +
              btnCenterY +
              " L " +
              (arrowX + 4) +
              " " +
              btnCenterY +
              " M " +
              (arrowX + 1) +
              " " +
              (btnCenterY - 3.5) +
              " L " +
              (arrowX + 4.5) +
              " " +
              btnCenterY +
              " L " +
              (arrowX + 1) +
              " " +
              (btnCenterY + 3.5),
            fill: "none",
            stroke: textColor,
            "stroke-width": 1.7,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          })
        );
      }

      /* Button label */
      var btnLabelText = isRtl ? "حفظ التغييرات" : "Save changes";
      var btnTextEl = svgEl(
        "text",
        {
          x: btnX + btnW / 2,
          y: btnCenterY + 4.5,
          "text-anchor": "middle",
          "font-size": layoutSpec.btnFontSize,
          "font-weight": 600,
          direction: isRtl ? "rtl" : "ltr"
        },
        btnLabelText
      );
      btnTextEl.style.fill = textColor;
      btnGroup.appendChild(btnTextEl);

      /* Pointer / Touch / Disabled cursor overlay */
      if (state.interaction === "hover" || state.interaction === "pressed") {
        var cursorX = isRtl ? btnX + 34 : btnX + btnW - 26;
        var cursorY = btnY + btnH - 4;
        if (state.layout === "phone") {
          /* Touch indicator ring */
          btnGroup.appendChild(
            svgEl("circle", {
              cx: btnX + btnW / 2,
              cy: btnCenterY,
              r: state.interaction === "pressed" ? 13 : 16,
              fill: "none",
              stroke: textColor,
              "stroke-width": 1.4,
              "stroke-opacity": 0.65,
              "stroke-dasharray": state.interaction === "hover" ? "3 3" : null
            })
          );
        } else {
          /* Pointer cursor arrow */
          btnGroup.appendChild(
            svgEl("path", {
              d:
                "M " +
                cursorX +
                " " +
                cursorY +
                " L " +
                cursorX +
                " " +
                (cursorY + 15) +
                " L " +
                (cursorX + 4) +
                " " +
                (cursorY + 11.5) +
                " L " +
                (cursorX + 7.5) +
                " " +
                (cursorY + 16.5) +
                " L " +
                (cursorX + 9.5) +
                " " +
                (cursorY + 15.2) +
                " L " +
                (cursorX + 6.2) +
                " " +
                (cursorY + 10.2) +
                " L " +
                (cursorX + 11) +
                " " +
                (cursorY + 10.2) +
                " Z",
              fill: palette.ink,
              stroke: palette.canvasBg,
              "stroke-width": 1.2
            })
          );
        }
      } else if (state.interaction === "disabled") {
        var banX = isRtl ? btnX + 34 : btnX + btnW - 24;
        var banY = btnY + btnH + 4;
        btnGroup.appendChild(
          svgEl("circle", {
            cx: banX,
            cy: banY,
            r: 7,
            fill: palette.canvasBg,
            stroke: "var(--color-danger)",
            "stroke-width": 1.6
          })
        );
        btnGroup.appendChild(
          svgEl("line", {
            x1: banX - 4.5,
            y1: banY - 4.5,
            x2: banX + 4.5,
            y2: banY + 4.5,
            stroke: "var(--color-danger)",
            "stroke-width": 1.6
          })
        );
      }

      deviceGroup.appendChild(btnGroup);

      /* Dimension callout bracket for button height */
      var dimX = frameX + frameW + 14;
      deviceGroup.appendChild(
        svgEl("line", {
          x1: dimX,
          y1: btnY,
          x2: dimX,
          y2: btnY + btnH,
          stroke: "var(--color-accent)",
          "stroke-width": 1.25
        })
      );
      deviceGroup.appendChild(
        svgEl("line", {
          x1: dimX - 4,
          y1: btnY,
          x2: dimX + 4,
          y2: btnY,
          stroke: "var(--color-accent)",
          "stroke-width": 1.25
        })
      );
      deviceGroup.appendChild(
        svgEl("line", {
          x1: dimX - 4,
          y1: btnY + btnH,
          x2: dimX + 4,
          y2: btnY + btnH,
          stroke: "var(--color-accent)",
          "stroke-width": 1.25
        })
      );
      deviceGroup.appendChild(
        svgEl(
          "text",
          {
            x: dimX + 8,
            y: btnCenterY + 4,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-mono"
          },
          btnH + "px"
        )
      );

      /* Logical direction indicator inside bottom of device */
      var dirNote = svgEl(
        "text",
        {
          x: frameX + frameW / 2,
          y: frameY + frameH - 7,
          "text-anchor": "middle",
          "font-size": 10,
          class: "svg-mono"
        },
        isRtl ? "dir=\"rtl\" · inline-start → right" : "dir=\"ltr\" · inline-start → left"
      );
      dirNote.style.fill = palette.muted;
      deviceGroup.appendChild(dirNote);

      svg.appendChild(deviceGroup);

      /* ====================================================================
         Bottom Panel: Interactive 4 × 12 Combinatorial Matrix (48 cells)
         ==================================================================== */
      var matrixPanelY = 236;
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: matrixPanelY,
          width: 704,
          height: 176,
          rx: 10,
          fill: "var(--color-surface)",
          stroke: "var(--color-border)",
          "stroke-width": 1
        })
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 24,
            y: matrixPanelY + 22,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          "ALL 48 VARIATIONS (CLICK ANY CELL TO INSPECT)"
        )
      );

      var cellW = 42;
      var cellH = 22;
      var cellGapX = 4;
      var groupGapX = 14;
      var cellGapY = 6;
      var startX = 104;
      var startY = matrixPanelY + 62;

      function getColX(colIdx) {
        var layoutGroup = Math.floor(colIdx / 4);
        return startX + colIdx * (cellW + cellGapX) + layoutGroup * groupGapX;
      }

      /* Column group headers: Layout -> Theme/Direction */
      LAYOUTS.forEach(function (lay, lIdx) {
        var groupStartX = getColX(lIdx * 4);
        var groupWidth = 4 * cellW + 3 * cellGapX;
        svg.appendChild(
          svgEl(
            "text",
            {
              x: groupStartX + groupWidth / 2,
              y: matrixPanelY + 41,
              "text-anchor": "middle",
              "font-size": 10.5,
              "font-weight": 600
            },
            lay.label
          )
        );
        svg.appendChild(
          svgEl("line", {
            x1: groupStartX,
            y1: matrixPanelY + 46,
            x2: groupStartX + groupWidth,
            y2: matrixPanelY + 46,
            stroke: "var(--color-border-strong)",
            "stroke-width": 1
          })
        );

        var subLabels = ["L·LTR", "L·RTL", "D·LTR", "D·RTL"];
        subLabels.forEach(function (lbl, subIdx) {
          var cx = getColX(lIdx * 4 + subIdx) + cellW / 2;
          svg.appendChild(
            svgEl(
              "text",
              {
                x: cx,
                y: matrixPanelY + 56,
                "text-anchor": "middle",
                "font-size": 8.5,
                class: "svg-muted svg-mono"
              },
              lbl
            )
          );
        });
      });

      /* 4 Rows (States) × 12 Columns (Layout × Theme × Direction) */
      STATES.forEach(function (st, sIdx) {
        var rowY = startY + sIdx * (cellH + cellGapY);

        svg.appendChild(
          svgEl(
            "text",
            {
              x: startX - 12,
              y: rowY + cellH / 2 + 4,
              "text-anchor": "end",
              "font-size": 11,
              "font-weight": state.interaction === st.id ? 700 : 500,
              class: state.interaction === st.id ? "" : "svg-muted"
            },
            st.label
          )
        );

        LAYOUTS.forEach(function (lay, lIdx) {
          THEMES.forEach(function (th, tIdx) {
            DIRECTIONS.forEach(function (dir, dIdx) {
              var colIdx = lIdx * 4 + tIdx * 2 + dIdx;
              var cx = getColX(colIdx);
              var num = sIdx * 12 + colIdx + 1;
              var key = st.id + "|" + lay.id + "|" + th.id + "|" + dir.id;
              var isActive =
                state.interaction === st.id &&
                state.layout === lay.id &&
                state.theme === th.id &&
                state.direction === dir.id;
              var wasVisited = Boolean(visited[key]);

              var cellFill = isActive
                ? "var(--color-accent)"
                : wasVisited
                  ? "var(--color-accent-soft)"
                  : "var(--color-surface-elevated)";
              var cellStroke = isActive
                ? "var(--color-accent)"
                : wasVisited
                  ? "var(--color-accent)"
                  : "var(--color-border)";

              var cellRect = svgEl("rect", {
                x: cx,
                y: rowY,
                width: cellW,
                height: cellH,
                rx: 4,
                fill: cellFill,
                stroke: cellStroke,
                "stroke-width": isActive ? 2 : 1,
                class: "ch01-matrix-cell",
                tabindex: "0",
                role: "button",
                "aria-pressed": String(isActive),
                "aria-label":
                  "Variation " +
                  num +
                  " of 48: " +
                  st.label +
                  ", " +
                  lay.label +
                  ", " +
                  th.label +
                  " theme, " +
                  dir.label
              });

              function activateCell() {
                state.interaction = st.id;
                state.layout = lay.id;
                state.theme = th.id;
                state.direction = dir.id;
                markVisited();
                render();
              }

              cellRect.addEventListener("click", activateCell);
              cellRect.addEventListener("keydown", function (ev) {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  activateCell();
                }
              });

              svg.appendChild(cellRect);

              var numText = svgEl(
                "text",
                {
                  x: cx + cellW / 2,
                  y: rowY + cellH / 2 + 3.5,
                  "text-anchor": "middle",
                  "font-size": 9.5,
                  "font-weight": isActive ? 700 : 500,
                  "pointer-events": "none",
                  class: "svg-mono"
                },
                String(num)
              );
              if (isActive) {
                numText.style.fill = "var(--color-accent-contrast)";
              } else if (wasVisited) {
                numText.style.fill = "var(--color-accent)";
              } else {
                numText.style.fill = "var(--color-text-muted)";
              }
              svg.appendChild(numText);
            });
          });
        });
      });

      /* Update readouts and live status */
      var visitedCount = Object.keys(visited).length;
      comboCountValue.textContent = "#" + comboNum + " of 48";
      totalMatrixValue.textContent = "4 × 3 × 2 × 2 = 48";
      geometryValue.textContent = layoutSpec.spec;
      exploredValue.textContent = visitedCount + " / 48";

      liveStatus.textContent =
        "Active: #" +
        comboNum +
        " of 48 — " +
        state.interaction +
        " · " +
        state.layout +
        " · " +
        state.theme +
        " · " +
        state.direction.toUpperCase();
    }

    function render() {
      syncControls();
      renderSvg();
    }

    render();
  }

  function init() {
    var slots = document.querySelectorAll('[data-lab="ch01-button-matrix"]');
    slots.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
