/* ==========================================================================
   The Quiet Craft — Chapter 04 Interactive Lab
   12-Column Grid Calculator & Desktop vs Phone grid-template-areas Map
   Zero-dependency vanilla JS + inline SVG.
   Respects Light / Night / Sepia CSS custom properties and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-ch04-grid-calculator";

  var DEFAULTS = {
    width: 1200,
    cols: 12,
    gutter: 24,
    viewport: "desktop",
    activeArea: "main"
  };

  var AREAS = [
    {
      id: "header",
      label: "header",
      desc: "Top Masthead",
      colorVar: "var(--color-accent)",
      softVar: "var(--color-accent-soft)",
      desktopStartCol: 0,
      desktopSpanRatio: 1 /* full width */
    },
    {
      id: "nav",
      label: "nav",
      desc: "Navigation",
      colorVar: "var(--color-info)",
      softVar: "var(--color-info-soft)",
      desktopStartCol: 0,
      desktopSpanRatio: 0.25 /* 3 of 12 */
    },
    {
      id: "main",
      label: "main",
      desc: "Primary Article",
      colorVar: "var(--color-success)",
      softVar: "var(--color-success-soft)",
      desktopStartCol: 0.25,
      desktopSpanRatio: 0.5 /* 6 of 12 */
    },
    {
      id: "aside",
      label: "aside",
      desc: "Margin Notes",
      colorVar: "var(--color-warning)",
      softVar: "var(--color-warning-soft)",
      desktopStartCol: 0.75,
      desktopSpanRatio: 0.25 /* 3 of 12 */
    },
    {
      id: "footer",
      label: "footer",
      desc: "Colophon",
      colorVar: "var(--color-diagram-stroke)",
      softVar: "var(--color-surface-subtle)",
      desktopStartCol: 0,
      desktopSpanRatio: 1
    }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      '[data-lab="ch04-grid-calculator"] .ch04-toolbar {' +
      "  display: flex;" +
      "  flex-wrap: wrap;" +
      "  align-items: flex-end;" +
      "  justify-content: space-between;" +
      "  gap: var(--space-3);" +
      "  margin-block-end: var(--space-4);" +
      "}" +
      '[data-lab="ch04-grid-calculator"] .ch04-sliders {' +
      "  display: grid;" +
      "  grid-template-columns: repeat(auto-fit, minmax(11.5rem, 1fr));" +
      "  gap: var(--space-3);" +
      "  margin-block-end: var(--space-4);" +
      "}" +
      '[data-lab="ch04-grid-calculator"] .ch04-slider-card {' +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: var(--space-1);" +
      "  padding-block: var(--space-3);" +
      "  padding-inline: var(--space-3);" +
      "  background-color: var(--color-surface);" +
      "  border: var(--border-thin) solid var(--color-border);" +
      "  border-radius: var(--radius-sm);" +
      "}" +
      '[data-lab="ch04-grid-calculator"] .ch04-area-hit {' +
      "  cursor: pointer;" +
      "  transition: opacity var(--duration-fast) var(--ease-standard);" +
      "}" +
      '[data-lab="ch04-grid-calculator"] .ch04-area-hit:focus-visible {' +
      "  outline: 2px solid var(--color-focus);" +
      "  outline-offset: 2px;" +
      "}" +
      "@media (prefers-reduced-motion: reduce) {" +
      '  [data-lab="ch04-grid-calculator"] .ch04-area-hit {' +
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

  function fmtNum(num) {
    var rounded = Math.round(num * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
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
    title.textContent = "12-Column Grid Calculator & Template Areas Map";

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
      "Explore the 1200px Swiss grid (11 × 24px gutters = 264px; 12 × 78px columns = 936px), adjust track parameters, and switch between Desktop and Phone grid-template-areas maps.";

    slot.appendChild(header);
    slot.appendChild(mount);
    slot.appendChild(caption);
    return mount;
  }

  function computeGridMath(width, cols, gutter) {
    var gutterCount = Math.max(0, cols - 1);
    var totalGutters = gutterCount * gutter;
    var availableCols = Math.max(0, width - totalGutters);
    var colWidth = cols > 0 ? availableCols / cols : 0;

    return {
      width: width,
      cols: cols,
      gutter: gutter,
      gutterCount: gutterCount,
      totalGutters: totalGutters,
      availableCols: availableCols,
      colWidth: colWidth
    };
  }

  function getDesktopAreaCols(cols) {
    if (cols <= 4) {
      return {
        header: { start: 0, span: cols },
        nav: { start: 0, span: 1 },
        main: { start: 1, span: Math.max(1, cols - 2) },
        aside: { start: cols - 1, span: 1 },
        footer: { start: 0, span: cols }
      };
    }
    var navSpan = Math.max(1, Math.round(cols * 0.25));
    var asideSpan = Math.max(1, Math.round(cols * 0.25));
    var mainSpan = Math.max(1, cols - navSpan - asideSpan);
    return {
      header: { start: 0, span: cols },
      nav: { start: 0, span: navSpan },
      main: { start: navSpan, span: mainSpan },
      aside: { start: navSpan + mainSpan, span: asideSpan },
      footer: { start: 0, span: cols }
    };
  }

  function mountLab(slot) {
    if (slot.getAttribute("data-lab-initialized") === "true") {
      return;
    }
    slot.setAttribute("data-lab-initialized", "true");
    injectStyles();

    var mount = ensureMount(slot);

    var state = {
      width: DEFAULTS.width,
      cols: DEFAULTS.cols,
      gutter: DEFAULTS.gutter,
      viewport: DEFAULTS.viewport,
      activeArea: DEFAULTS.activeArea
    };

    /* --- Toolbar: Desktop vs Phone Toggle + Reset --- */
    var toolbar = document.createElement("div");
    toolbar.className = "ch04-toolbar";

    var viewGroup = document.createElement("div");
    viewGroup.className = "lab-control-group";

    var viewLabel = document.createElement("div");
    viewLabel.className = "lab-label";
    viewLabel.textContent = "grid-template-areas Map";

    var seg = document.createElement("div");
    seg.className = "lab-segmented";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Layout map viewport");

    var desktopBtn = document.createElement("button");
    desktopBtn.type = "button";
    desktopBtn.className = "lab-btn";
    desktopBtn.textContent = "Desktop (12-Col Map)";
    desktopBtn.setAttribute("aria-pressed", "true");

    var phoneBtn = document.createElement("button");
    phoneBtn.type = "button";
    phoneBtn.className = "lab-btn";
    phoneBtn.textContent = "Phone (1-Col Stack)";
    phoneBtn.setAttribute("aria-pressed", "false");

    seg.appendChild(desktopBtn);
    seg.appendChild(phoneBtn);
    viewGroup.appendChild(viewLabel);
    viewGroup.appendChild(seg);

    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "lab-btn";
    resetBtn.textContent = "Reset 1200px · 12 cols · 24px";

    toolbar.appendChild(viewGroup);
    toolbar.appendChild(resetBtn);

    /* --- Grid Parameter Sliders --- */
    var slidersWrap = document.createElement("div");
    slidersWrap.className = "ch04-sliders";

    function createSliderCard(labelText, min, max, step, initialVal, suffix, onChange) {
      var card = document.createElement("div");
      card.className = "ch04-slider-card";

      var lbl = document.createElement("label");
      lbl.className = "lab-label";
      var txt = document.createElement("span");
      txt.textContent = labelText;
      var valEl = document.createElement("span");
      valEl.className = "lab-badge";
      valEl.textContent = initialVal + suffix;
      lbl.appendChild(txt);
      lbl.appendChild(valEl);

      var input = document.createElement("input");
      input.type = "range";
      input.className = "lab-slider";
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(initialVal);
      input.setAttribute("aria-label", labelText);

      input.addEventListener("input", function () {
        onChange(parseInt(input.value, 10));
      });

      card.appendChild(lbl);
      card.appendChild(input);
      slidersWrap.appendChild(card);

      return { input: input, valEl: valEl, suffix: suffix };
    }

    var widthCtrl = createSliderCard(
      "Container Width",
      720,
      1440,
      24,
      state.width,
      "px",
      function (v) {
        state.width = v;
        render();
      }
    );
    var colsCtrl = createSliderCard(
      "Columns",
      4,
      16,
      1,
      state.cols,
      " cols",
      function (v) {
        state.cols = v;
        render();
      }
    );
    var gutterCtrl = createSliderCard(
      "Gutter Size",
      0,
      40,
      4,
      state.gutter,
      "px",
      function (v) {
        state.gutter = v;
        render();
      }
    );

    desktopBtn.addEventListener("click", function () {
      state.viewport = "desktop";
      render();
    });
    phoneBtn.addEventListener("click", function () {
      state.viewport = "phone";
      render();
    });
    resetBtn.addEventListener("click", function () {
      state.width = DEFAULTS.width;
      state.cols = DEFAULTS.cols;
      state.gutter = DEFAULTS.gutter;
      state.viewport = DEFAULTS.viewport;
      state.activeArea = DEFAULTS.activeArea;
      render();
    });

    /* --- Inline SVG Diagram --- */
    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 720 460",
      role: "img",
      "aria-label":
        "12-column grid calculator showing column and gutter dimensions paired with a Desktop and Phone grid-template-areas visual map"
    });

    /* --- Readout Cards --- */
    var readouts = document.createElement("div");
    readouts.className = "lab-readouts";

    function createReadout(labelText) {
      var card = document.createElement("div");
      card.className = "lab-readout";
      var rLbl = document.createElement("span");
      rLbl.className = "lab-readout-label";
      rLbl.textContent = labelText;
      var rVal = document.createElement("span");
      rVal.className = "lab-readout-value";
      card.appendChild(rLbl);
      card.appendChild(rVal);
      readouts.appendChild(card);
      return rVal;
    }

    var totalWidthReadout = createReadout("Container Width");
    var guttersReadout = createReadout("Total Gutters");
    var colWidthReadout = createReadout("Each Column");
    var areaSpanReadout = createReadout("Selected Area");

    var liveStatus = document.createElement("span");
    liveStatus.className = "sr-only";
    liveStatus.setAttribute("aria-live", "polite");

    mount.appendChild(toolbar);
    mount.appendChild(slidersWrap);
    mount.appendChild(svg);
    mount.appendChild(readouts);
    mount.appendChild(liveStatus);

    function syncControls() {
      var isDesktop = state.viewport === "desktop";
      desktopBtn.setAttribute("aria-pressed", String(isDesktop));
      phoneBtn.setAttribute("aria-pressed", String(!isDesktop));

      widthCtrl.input.value = String(state.width);
      widthCtrl.valEl.textContent = state.width + "px";
      colsCtrl.input.value = String(state.cols);
      colsCtrl.valEl.textContent = state.cols + " cols";
      gutterCtrl.input.value = String(state.gutter);
      gutterCtrl.valEl.textContent = state.gutter + "px";
    }

    function renderSvg(grid) {
      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      var isDesktop = state.viewport === "desktop";
      var areaCols = getDesktopAreaCols(grid.cols);
      var activeSpan = areaCols[state.activeArea] || areaCols.main;

      /* ==================================================================
         TOP PANEL: Track Geometry (12 Columns & 11 Gutters)
         ================================================================== */
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: 8,
          width: 704,
          height: 184,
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
            y: 30,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          "TRACK MATH: " +
            grid.width +
            "px = " +
            grid.cols +
            " × " +
            fmtNum(grid.colWidth) +
            "px COLS + " +
            grid.gutterCount +
            " × " +
            grid.gutter +
            "px GUTTERS (" +
            grid.totalGutters +
            "px)"
        )
      );

      /* Draw scaled column & gutter tracks inside x = 24 .. 696 (width = 672) */
      var trackOriginX = 24;
      var trackTotalSvgW = 672;
      var trackY = 50;
      var trackH = 92;
      var scale = grid.width > 0 ? trackTotalSvgW / grid.width : 0;

      /* Outer container ruler frame */
      svg.appendChild(
        svgEl("rect", {
          x: trackOriginX,
          y: trackY,
          width: trackTotalSvgW,
          height: trackH,
          rx: 6,
          fill: "var(--color-surface-elevated)",
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );

      var cursor = 0;
      for (var c = 0; c < grid.cols; c += 1) {
        var colX = trackOriginX + cursor * scale;
        var colW = grid.colWidth * scale;
        var inActiveArea =
          isDesktop &&
          c >= activeSpan.start &&
          c < activeSpan.start + activeSpan.span;

        /* Column bar */
        svg.appendChild(
          svgEl("rect", {
            x: colX,
            y: trackY + 4,
            width: Math.max(1, colW),
            height: trackH - 8,
            rx: 3,
            fill: inActiveArea
              ? "var(--color-accent-soft)"
              : "var(--color-info-soft)",
            stroke: inActiveArea ? "var(--color-accent)" : "var(--color-info)",
            "stroke-width": inActiveArea ? 1.5 : 1
          })
        );

        /* Column index number */
        if (colW >= 20) {
          svg.appendChild(
            svgEl(
              "text",
              {
                x: colX + colW / 2,
                y: trackY + 34,
                "text-anchor": "middle",
                "font-size": 10.5,
                "font-weight": 700,
                class: "svg-mono"
              },
              String(c + 1)
            )
          );
          if (colW >= 32) {
            svg.appendChild(
              svgEl(
                "text",
                {
                  x: colX + colW / 2,
                  y: trackY + 54,
                  "text-anchor": "middle",
                  "font-size": 9,
                  class: "svg-muted svg-mono"
                },
                fmtNum(grid.colWidth) + "px"
              )
            );
          }
        }

        cursor += grid.colWidth;

        /* Gutter bar between columns */
        if (c < grid.cols - 1 && grid.gutter > 0) {
          var gutX = trackOriginX + cursor * scale;
          var gutW = grid.gutter * scale;
          svg.appendChild(
            svgEl("rect", {
              x: gutX,
              y: trackY + 12,
              width: Math.max(1, gutW),
              height: trackH - 24,
              fill: "var(--color-warning-soft)",
              stroke: "var(--color-warning)",
              "stroke-width": 0.6,
              "stroke-dasharray": "2 2"
            })
          );
          cursor += grid.gutter;
        }
      }

      /* Bottom dimension callout bar under track diagram */
      var dimY = trackY + trackH + 18;
      svg.appendChild(
        svgEl("line", {
          x1: trackOriginX,
          y1: dimY,
          x2: trackOriginX + trackTotalSvgW,
          y2: dimY,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );
      svg.appendChild(
        svgEl("line", {
          x1: trackOriginX,
          y1: dimY - 5,
          x2: trackOriginX,
          y2: dimY + 5,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );
      svg.appendChild(
        svgEl("line", {
          x1: trackOriginX + trackTotalSvgW,
          y1: dimY - 5,
          x2: trackOriginX + trackTotalSvgW,
          y2: dimY + 5,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );

      /* Legend pill labels below ruler */
      svg.appendChild(
        svgEl("rect", {
          x: 24,
          y: dimY + 10,
          width: 10,
          height: 10,
          rx: 2,
          fill: "var(--color-info-soft)",
          stroke: "var(--color-info)",
          "stroke-width": 1
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 40,
            y: dimY + 19,
            "font-size": 10,
            class: "svg-muted svg-mono"
          },
          "Columns: " +
            grid.cols +
            " × " +
            fmtNum(grid.colWidth) +
            "px = " +
            fmtNum(grid.availableCols) +
            "px"
        )
      );

      svg.appendChild(
        svgEl("rect", {
          x: 274,
          y: dimY + 10,
          width: 10,
          height: 10,
          rx: 2,
          fill: "var(--color-warning-soft)",
          stroke: "var(--color-warning)",
          "stroke-width": 1
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 290,
            y: dimY + 19,
            "font-size": 10,
            class: "svg-muted svg-mono"
          },
          "Gutters: " +
            grid.gutterCount +
            " × " +
            grid.gutter +
            "px = " +
            grid.totalGutters +
            "px"
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 696,
            y: dimY + 19,
            "text-anchor": "end",
            "font-size": 10,
            "font-weight": 700,
            class: "svg-mono"
          },
          "Total: " + grid.width + "px"
        )
      );

      /* ==================================================================
         BOTTOM PANEL: Desktop vs Phone grid-template-areas Visual Map
         ================================================================== */
      var mapPanelY = 204;
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: mapPanelY,
          width: 704,
          height: 248,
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
            y: mapPanelY + 24,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          isDesktop
            ? "GRID-TEMPLATE-AREAS: DESKTOP (CLICK ANY AREA TO INSPECT SPAN)"
            : "GRID-TEMPLATE-AREAS: PHONE (SINGLE-COLUMN REFLOW, ZERO HTML CHANGES)"
        )
      );

      /* Left side: Visual Area Wireframe (x = 24 .. 414) */
      var wireX = 24;
      var wireY = mapPanelY + 40;
      var wireW = 390;
      var wireH = 194;

      function attachAreaInteraction(rectEl, areaId) {
        rectEl.setAttribute("class", "ch04-area-hit");
        rectEl.setAttribute("tabindex", "0");
        rectEl.setAttribute("role", "button");
        rectEl.setAttribute("aria-pressed", String(state.activeArea === areaId));
        rectEl.setAttribute("aria-label", "Inspect grid area " + areaId);
        rectEl.addEventListener("click", function () {
          state.activeArea = areaId;
          render();
        });
        rectEl.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            state.activeArea = areaId;
            render();
          }
        });
      }

      if (isDesktop) {
        /* Desktop container outline */
        svg.appendChild(
          svgEl("rect", {
            x: wireX,
            y: wireY,
            width: wireW,
            height: wireH,
            rx: 8,
            fill: "var(--color-surface-elevated)",
            stroke: "var(--color-border-strong)",
            "stroke-width": 1.25
          })
        );

        var pad = 8;
        var innerW = wireW - pad * 2;
        var gapPx = 6;
        var topH = 38;
        var midH = 92;
        var botH = 36;

        var navRatio = areaCols.nav.span / grid.cols;
        var mainRatio = areaCols.main.span / grid.cols;
        var asideRatio = areaCols.aside.span / grid.cols;
        var midAvailW = innerW - gapPx * 2;

        var desktopBoxes = [
          {
            area: AREAS[0],
            x: wireX + pad,
            y: wireY + pad,
            w: innerW,
            h: topH
          },
          {
            area: AREAS[1],
            x: wireX + pad,
            y: wireY + pad + topH + gapPx,
            w: midAvailW * navRatio,
            h: midH
          },
          {
            area: AREAS[2],
            x: wireX + pad + midAvailW * navRatio + gapPx,
            y: wireY + pad + topH + gapPx,
            w: midAvailW * mainRatio,
            h: midH
          },
          {
            area: AREAS[3],
            x: wireX + pad + midAvailW * (navRatio + mainRatio) + gapPx * 2,
            y: wireY + pad + topH + gapPx,
            w: midAvailW * asideRatio,
            h: midH
          },
          {
            area: AREAS[4],
            x: wireX + pad,
            y: wireY + pad + topH + midH + gapPx * 2,
            w: innerW,
            h: botH
          }
        ];

        desktopBoxes.forEach(function (box) {
          var isSelected = state.activeArea === box.area.id;
          var spanInfo = areaCols[box.area.id];
          var spanPx =
            spanInfo.span * grid.colWidth +
            Math.max(0, spanInfo.span - 1) * grid.gutter;

          var rect = svgEl("rect", {
            x: box.x,
            y: box.y,
            width: box.w,
            height: box.h,
            rx: 5,
            fill: box.area.softVar,
            stroke: box.area.colorVar,
            "stroke-width": isSelected ? 2.2 : 1.2
          });
          attachAreaInteraction(rect, box.area.id);
          svg.appendChild(rect);

          svg.appendChild(
            svgEl(
              "text",
              {
                x: box.x + box.w / 2,
                y: box.y + box.h / 2 - (box.h > 44 ? 4 : -4),
                "text-anchor": "middle",
                "font-size": 11.5,
                "font-weight": 700,
                "pointer-events": "none",
                class: "svg-mono"
              },
              box.area.label
            )
          );

          if (box.h > 44) {
            svg.appendChild(
              svgEl(
                "text",
                {
                  x: box.x + box.w / 2,
                  y: box.y + box.h / 2 + 13,
                  "text-anchor": "middle",
                  "font-size": 9.5,
                  "pointer-events": "none",
                  class: "svg-muted svg-mono"
                },
                spanInfo.span + " cols · " + fmtNum(spanPx) + "px"
              )
            );
          } else {
            svg.appendChild(
              svgEl(
                "text",
                {
                  x: box.x + box.w - 10,
                  y: box.y + box.h / 2 + 4,
                  "text-anchor": "end",
                  "font-size": 9.5,
                  "pointer-events": "none",
                  class: "svg-muted svg-mono"
                },
                spanInfo.span + " cols · " + fmtNum(spanPx) + "px"
              )
            );
          }
        });
      } else {
        /* Phone 1-column centered bezel inside left region */
        var phoneW = 196;
        var phoneX = wireX + Math.round((wireW - phoneW) / 2);
        svg.appendChild(
          svgEl("rect", {
            x: phoneX,
            y: wireY,
            width: phoneW,
            height: wireH,
            rx: 16,
            fill: "var(--color-surface-elevated)",
            stroke: "var(--color-border-strong)",
            "stroke-width": 1.75
          })
        );

        var pPad = 12;
        var pGap = 5;
        var heights = [24, 24, 58, 28, 24];
        var py = wireY + 11;

        AREAS.forEach(function (area, idx) {
          var isSelected = state.activeArea === area.id;
          var h = heights[idx];
          var rect = svgEl("rect", {
            x: phoneX + pPad,
            y: py,
            width: phoneW - pPad * 2,
            height: h,
            rx: 4,
            fill: area.softVar,
            stroke: area.colorVar,
            "stroke-width": isSelected ? 2.2 : 1.2
          });
          attachAreaInteraction(rect, area.id);
          svg.appendChild(rect);

          svg.appendChild(
            svgEl(
              "text",
              {
                x: phoneX + phoneW / 2,
                y: py + h / 2 + 4,
                "text-anchor": "middle",
                "font-size": 10.5,
                "font-weight": 700,
                "pointer-events": "none",
                class: "svg-mono"
              },
              area.label + (idx === 2 ? " (1fr)" : "")
            )
          );
          py += h + pGap;
        });
      }

      /* Right side: Synchronized CSS grid-template-areas Code Block (x = 432 .. 696) */
      var cssX = 432;
      var cssY = wireY;
      var cssW = 264;
      var cssH = wireH;

      svg.appendChild(
        svgEl("rect", {
          x: cssX,
          y: cssY,
          width: cssW,
          height: cssH,
          rx: 8,
          fill: "var(--color-code-bg)",
          stroke: "var(--color-border-strong)",
          "stroke-width": 1
        })
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cssX + 14,
            y: cssY + 22,
            "font-size": 10,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          isDesktop ? "DESKTOP CSS (min-width: 64rem)" : "PHONE CSS (default 1-col)"
        )
      );

      var cssLines = isDesktop
        ? [
            { text: ".page-grid {", area: null },
            { text: "  display: grid;", area: null },
            {
              text: "  grid-template-columns:",
              area: null
            },
            {
              text: "    repeat(" + grid.cols + ", 1fr);",
              area: null
            },
            { text: "  gap: " + grid.gutter + "px;", area: null },
            { text: "  grid-template-areas:", area: null },
            { text: '    "header header header header"', area: "header" },
            { text: '    "nav    main   main   aside"', area: "main" },
            { text: '    "footer footer footer footer";', area: "footer" },
            { text: "}", area: null }
          ]
        : [
            { text: ".page-grid {", area: null },
            { text: "  display: grid;", area: null },
            { text: "  grid-template-columns: 1fr;", area: null },
            { text: "  gap: 16px;", area: null },
            { text: "  grid-template-areas:", area: null },
            { text: '    "header"', area: "header" },
            { text: '    "nav"', area: "nav" },
            { text: '    "main"', area: "main" },
            { text: '    "aside"', area: "aside" },
            { text: '    "footer";', area: "footer" },
            { text: "}", area: null }
          ];

      var lineStep = isDesktop ? 15.5 : 14.2;
      var lineStartY = isDesktop ? 40 : 38;
      cssLines.forEach(function (item, idx) {
        var isHi =
          item.area &&
          (item.area === state.activeArea ||
            (isDesktop &&
              item.area === "main" &&
              (state.activeArea === "nav" || state.activeArea === "aside")));

        if (isHi) {
          svg.appendChild(
            svgEl("rect", {
              x: cssX + 8,
              y: cssY + lineStartY - 10 + idx * lineStep,
              width: cssW - 16,
              height: lineStep,
              rx: 3,
              fill: "var(--color-accent-soft)"
            })
          );
        }

        var t = svgEl(
          "text",
          {
            x: cssX + 14,
            y: cssY + lineStartY + idx * lineStep,
            "font-size": 9.8,
            "font-weight": isHi ? 700 : 400,
            class: "svg-mono"
          },
          item.text
        );
        if (isHi) {
          t.style.fill = "var(--color-accent)";
        }
        svg.appendChild(t);
      });

      /* Update Readouts */
      var selPx =
        activeSpan.span * grid.colWidth +
        Math.max(0, activeSpan.span - 1) * grid.gutter;

      totalWidthReadout.textContent = grid.width + "px";
      guttersReadout.textContent =
        grid.gutterCount + " × " + grid.gutter + "px = " + grid.totalGutters + "px";
      colWidthReadout.textContent =
        grid.cols + " × " + fmtNum(grid.colWidth) + "px";
      areaSpanReadout.textContent = isDesktop
        ? state.activeArea + " (" + activeSpan.span + " cols = " + fmtNum(selPx) + "px)"
        : state.activeArea + " (100% stack)";

      liveStatus.textContent =
        grid.width +
        "px grid with " +
        grid.cols +
        " columns of " +
        fmtNum(grid.colWidth) +
        "px and " +
        grid.gutterCount +
        " gutters of " +
        grid.gutter +
        "px totaling " +
        grid.totalGutters +
        "px. Map mode: " +
        state.viewport +
        ".";
    }

    function render() {
      syncControls();
      var grid = computeGridMath(state.width, state.cols, state.gutter);
      renderSvg(grid);
    }

    render();
  }

  function init() {
    var slots = document.querySelectorAll('[data-lab="ch04-grid-calculator"]');
    slots.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
