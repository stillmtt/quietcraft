/* ==========================================================================
   The Quiet Craft — Chapter 03 Interactive Lab
   Flexbox 900px Shelf (flex-grow) & 480px Narrow-Screen Squeeze (flex-shrink)
   Zero-dependency vanilla JS + inline SVG.
   Respects Light / Night / Sepia CSS custom properties and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-ch03-flexbox-shelf";

  var BASIS = 200;
  var WIDE_SHELF = 900;
  var NARROW_SHELF = 480;

  var BOX_META = [
    { id: "A", label: "Box A", boxClass: "svg-box--info", colorVar: "var(--color-info)", softVar: "var(--color-info-soft)" },
    { id: "B", label: "Box B", boxClass: "svg-box--success", colorVar: "var(--color-success)", softVar: "var(--color-success-soft)" },
    { id: "C", label: "Box C", boxClass: "svg-box--accent", colorVar: "var(--color-accent)", softVar: "var(--color-accent-soft)" }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      '[data-lab="ch03-flexbox-shelf"] .ch03-toolbar {' +
      "  display: flex;" +
      "  flex-wrap: wrap;" +
      "  align-items: flex-end;" +
      "  justify-content: space-between;" +
      "  gap: var(--space-3);" +
      "  margin-block-end: var(--space-4);" +
      "}" +
      '[data-lab="ch03-flexbox-shelf"] .ch03-factors {' +
      "  display: grid;" +
      "  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));" +
      "  gap: var(--space-3);" +
      "  margin-block-end: var(--space-4);" +
      "}" +
      '[data-lab="ch03-flexbox-shelf"] .ch03-factor-card {' +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: var(--space-2);" +
      "  padding-block: var(--space-3);" +
      "  padding-inline: var(--space-3);" +
      "  background-color: var(--color-surface);" +
      "  border: var(--border-thin) solid var(--color-border);" +
      "  border-radius: var(--radius-sm);" +
      "}" +
      '[data-lab="ch03-flexbox-shelf"] .ch03-factor-row {' +
      "  display: flex;" +
      "  align-items: center;" +
      "  gap: var(--space-2);" +
      "}" +
      '[data-lab="ch03-flexbox-shelf"] .ch03-num-input {' +
      "  inline-size: 3.75rem;" +
      "  min-block-size: 2rem;" +
      "  padding-inline: var(--space-2);" +
      "  text-align: center;" +
      "  font-family: var(--font-mono);" +
      "  font-weight: 600;" +
      "  font-variant-numeric: tabular-nums;" +
      "}" +
      '[data-lab="ch03-flexbox-shelf"] .ch03-svg-bar {' +
      "  transition: opacity var(--duration-fast) var(--ease-standard);" +
      "}" +
      "@media (prefers-reduced-motion: reduce) {" +
      '  [data-lab="ch03-flexbox-shelf"] .ch03-svg-bar {' +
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

  function fmtPx(num) {
    var rounded = Math.round(num * 10) / 10;
    return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + "px";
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
    title.textContent = "Flexbox Shelf Calculator (flex-grow & flex-shrink)";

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
      "Adjust flex-grow factors across three 200px-basis boxes on a 900px shelf (default 1:1:2 yields 275 / 275 / 350px), or toggle the 480px narrow-screen squeeze to watch flex-shrink resolve a 120px deficit.";

    slot.appendChild(header);
    slot.appendChild(mount);
    slot.appendChild(caption);
    return mount;
  }

  function computeLayout(mode, growFactors, shrinkFactors) {
    var containerW = mode === "wide" ? WIDE_SHELF : NARROW_SHELF;
    var baseSum = BASIS * 3; /* 600 */
    var deltaTotal = containerW - baseSum; /* +300 or -120 */
    var boxes = [];

    if (deltaTotal >= 0) {
      var growSum = growFactors[0] + growFactors[1] + growFactors[2];
      for (var i = 0; i < 3; i += 1) {
        var added = growSum > 0 ? (deltaTotal * growFactors[i]) / growSum : 0;
        boxes.push({
          basis: BASIS,
          factor: growFactors[i],
          delta: added,
          finalW: BASIS + added
        });
      }
      var unusedSpace = growSum > 0 ? 0 : deltaTotal;
      return {
        containerW: containerW,
        baseSum: baseSum,
        deltaTotal: deltaTotal,
        factorSum: growSum,
        unusedSpace: unusedSpace,
        overflowSpace: 0,
        boxes: boxes
      };
    } else {
      var deficit = Math.abs(deltaTotal); /* 120 */
      var weightedSum =
        BASIS * shrinkFactors[0] +
        BASIS * shrinkFactors[1] +
        BASIS * shrinkFactors[2];
      for (var j = 0; j < 3; j += 1) {
        var shrunk =
          weightedSum > 0
            ? (deficit * (BASIS * shrinkFactors[j])) / weightedSum
            : 0;
        boxes.push({
          basis: BASIS,
          factor: shrinkFactors[j],
          delta: -shrunk,
          finalW: Math.max(0, BASIS - shrunk)
        });
      }
      var overflowSpace = weightedSum > 0 ? 0 : deficit;
      return {
        containerW: containerW,
        baseSum: baseSum,
        deltaTotal: deltaTotal,
        factorSum: shrinkFactors[0] + shrinkFactors[1] + shrinkFactors[2],
        unusedSpace: 0,
        overflowSpace: overflowSpace,
        boxes: boxes
      };
    }
  }

  function mountLab(slot) {
    if (slot.getAttribute("data-lab-initialized") === "true") {
      return;
    }
    slot.setAttribute("data-lab-initialized", "true");
    injectStyles();

    var mount = ensureMount(slot);

    var state = {
      mode: "wide", /* "wide" (900px) | "narrow" (480px) */
      grow: [1, 1, 2],
      shrink: [1, 1, 1]
    };

    /* --- Toolbar: Shelf width toggle + Reset --- */
    var toolbar = document.createElement("div");
    toolbar.className = "ch03-toolbar";

    var modeGroup = document.createElement("div");
    modeGroup.className = "lab-control-group";

    var modeLabel = document.createElement("div");
    modeLabel.className = "lab-label";
    modeLabel.textContent = "Container Width";

    var seg = document.createElement("div");
    seg.className = "lab-segmented";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Shelf container width");

    var wideBtn = document.createElement("button");
    wideBtn.type = "button";
    wideBtn.className = "lab-btn";
    wideBtn.textContent = "900px Shelf (flex-grow)";
    wideBtn.setAttribute("aria-pressed", "true");

    var narrowBtn = document.createElement("button");
    narrowBtn.type = "button";
    narrowBtn.className = "lab-btn";
    narrowBtn.textContent = "480px Narrow Squeeze (flex-shrink)";
    narrowBtn.setAttribute("aria-pressed", "false");

    seg.appendChild(wideBtn);
    seg.appendChild(narrowBtn);
    modeGroup.appendChild(modeLabel);
    modeGroup.appendChild(seg);

    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "lab-btn";
    resetBtn.textContent = "Reset 1 : 1 : 2";

    toolbar.appendChild(modeGroup);
    toolbar.appendChild(resetBtn);

    /* --- Editable Factor Controls (3 boxes) --- */
    var factorsWrap = document.createElement("div");
    factorsWrap.className = "ch03-factors";

    var factorControls = BOX_META.map(function (meta, idx) {
      var card = document.createElement("div");
      card.className = "ch03-factor-card";

      var labelRow = document.createElement("label");
      labelRow.className = "lab-label";
      var nameSpan = document.createElement("span");
      nameSpan.textContent = meta.label + " · flex-grow";
      var valBadge = document.createElement("span");
      valBadge.className = "lab-badge";
      valBadge.textContent = String(state.grow[idx]);
      labelRow.appendChild(nameSpan);
      labelRow.appendChild(valBadge);

      var row = document.createElement("div");
      row.className = "ch03-factor-row";

      var slider = document.createElement("input");
      slider.type = "range";
      slider.className = "lab-slider";
      slider.min = "0";
      slider.max = "4";
      slider.step = "1";
      slider.value = String(state.grow[idx]);
      slider.setAttribute("aria-label", meta.label + " flex-grow factor");

      var numInput = document.createElement("input");
      numInput.type = "number";
      numInput.className = "lab-input ch03-num-input";
      numInput.min = "0";
      numInput.max = "8";
      numInput.step = "1";
      numInput.value = String(state.grow[idx]);
      numInput.setAttribute("aria-label", meta.label + " flex-grow numeric value");

      function updateFactor(rawVal) {
        var parsed = parseInt(rawVal, 10);
        if (Number.isNaN(parsed)) {
          parsed = 0;
        }
        parsed = Math.max(0, Math.min(8, parsed));
        if (state.mode === "wide") {
          state.grow[idx] = parsed;
        } else {
          state.shrink[idx] = parsed;
        }
        render();
      }

      slider.addEventListener("input", function () {
        updateFactor(slider.value);
      });
      numInput.addEventListener("input", function () {
        updateFactor(numInput.value);
      });

      row.appendChild(slider);
      row.appendChild(numInput);
      card.appendChild(labelRow);
      card.appendChild(row);
      factorsWrap.appendChild(card);

      return {
        nameSpan: nameSpan,
        valBadge: valBadge,
        slider: slider,
        numInput: numInput
      };
    });

    wideBtn.addEventListener("click", function () {
      state.mode = "wide";
      render();
    });

    narrowBtn.addEventListener("click", function () {
      state.mode = "narrow";
      render();
    });

    resetBtn.addEventListener("click", function () {
      if (state.mode === "wide") {
        state.grow = [1, 1, 2];
      } else {
        state.shrink = [1, 1, 1];
      }
      render();
    });

    /* --- Inline SVG Diagram --- */
    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 720 340",
      role: "img",
      "aria-label":
        "Flexbox shelf diagram comparing initial 200px flex-basis boxes with resolved widths under flex-grow and flex-shrink"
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

    var boxAReadout = createReadout("Box A Width");
    var boxBReadout = createReadout("Box B Width");
    var boxCReadout = createReadout("Box C Width");
    var spaceReadout = createReadout("Space Delta");

    var liveStatus = document.createElement("span");
    liveStatus.className = "sr-only";
    liveStatus.setAttribute("aria-live", "polite");

    mount.appendChild(toolbar);
    mount.appendChild(factorsWrap);
    mount.appendChild(svg);
    mount.appendChild(readouts);
    mount.appendChild(liveStatus);

    function syncControls() {
      var isWide = state.mode === "wide";
      wideBtn.setAttribute("aria-pressed", String(isWide));
      narrowBtn.setAttribute("aria-pressed", String(!isWide));
      resetBtn.textContent = isWide ? "Reset 1 : 1 : 2" : "Reset 1 : 1 : 1";

      var propName = isWide ? "flex-grow" : "flex-shrink";
      var activeArr = isWide ? state.grow : state.shrink;

      factorControls.forEach(function (ctrl, idx) {
        ctrl.nameSpan.textContent = BOX_META[idx].label + " · " + propName;
        ctrl.valBadge.textContent = String(activeArr[idx]);
        ctrl.slider.value = String(Math.min(4, activeArr[idx]));
        ctrl.slider.setAttribute("aria-label", BOX_META[idx].label + " " + propName);
        ctrl.numInput.value = String(activeArr[idx]);
        ctrl.numInput.setAttribute(
          "aria-label",
          BOX_META[idx].label + " " + propName + " numeric value"
        );
      });
    }

    function renderSvg(calc) {
      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      var isWide = state.mode === "wide";
      var originX = 36;
      var scale = 648 / WIDE_SHELF; /* 0.72 SVG px per CSS px -> 900px = 648px */
      var toX = function (px) {
        return originX + px * scale;
      };
      var toW = function (px) {
        return px * scale;
      };

      /* Outer panel */
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: 8,
          width: 704,
          height: 324,
          rx: 10,
          fill: "var(--color-surface)",
          stroke: "var(--color-border)",
          "stroke-width": 1
        })
      );

      /* Top Scale Ruler (0 .. 900px) */
      var rulerY = 44;
      svg.appendChild(
        svgEl("line", {
          x1: toX(0),
          y1: rulerY,
          x2: toX(WIDE_SHELF),
          y2: rulerY,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );

      var ticks = [0, 200, 400, 480, 600, 900];
      ticks.forEach(function (px) {
        var tx = toX(px);
        var isActiveEdge = px === calc.containerW;
        svg.appendChild(
          svgEl("line", {
            x1: tx,
            y1: rulerY - (isActiveEdge ? 7 : 4),
            x2: tx,
            y2: isActiveEdge ? 268 : rulerY + 4,
            stroke: isActiveEdge
              ? isWide
                ? "var(--color-accent)"
                : "var(--color-danger)"
              : "var(--color-diagram-grid)",
            "stroke-width": isActiveEdge ? 1.5 : 1,
            "stroke-dasharray": isActiveEdge ? "4 3" : null
          })
        );
        var tickTxt = svgEl(
          "text",
          {
            x: tx,
            y: rulerY - 12,
            "text-anchor":
              px === 0 ? "start" : px === WIDE_SHELF ? "end" : "middle",
            "font-size": 10,
            "font-weight": isActiveEdge ? 700 : 500,
            class: isActiveEdge ? "svg-mono" : "svg-muted svg-mono"
          },
          px + "px"
        );
        if (isActiveEdge) {
          tickTxt.style.fill = isWide
            ? "var(--color-accent)"
            : "var(--color-danger)";
        }
        svg.appendChild(tickTxt);
      });

      /* ==================================================================
         ROW 1: Initial flex-basis (3 × 200px = 600px)
         ================================================================== */
      var row1Y = 74;
      var row1H = 54;

      svg.appendChild(
        svgEl(
          "text",
          {
            x: originX,
            y: row1Y - 8,
            "font-size": 10.5,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          "STEP 1 · INITIAL FLEX-BASIS (3 × 200px = 600px)"
        )
      );

      /* Container boundary ghost on Row 1 */
      svg.appendChild(
        svgEl("rect", {
          x: toX(0),
          y: row1Y,
          width: toW(calc.containerW),
          height: row1H,
          rx: 6,
          fill: "var(--color-surface-elevated)",
          stroke: "var(--color-border-strong)",
          "stroke-width": 1.25
        })
      );

      /* Three 200px basis boxes */
      for (var b = 0; b < 3; b += 1) {
        var bx = toX(b * BASIS);
        var bw = toW(BASIS);
        svg.appendChild(
          svgEl("rect", {
            x: bx + 1.5,
            y: row1Y + 4,
            width: bw - 3,
            height: row1H - 8,
            rx: 5,
            fill: "var(--color-surface-subtle)",
            stroke: "var(--color-border-strong)",
            "stroke-width": 1.25
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: bx + bw / 2,
              y: row1Y + 25,
              "text-anchor": "middle",
              "font-size": 11,
              "font-weight": 600
            },
            BOX_META[b].label
          )
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: bx + bw / 2,
              y: row1Y + 40,
              "text-anchor": "middle",
              "font-size": 10,
              class: "svg-muted svg-mono"
            },
            "basis: 200px"
          )
        );
      }

      /* Free Space (+300px) OR Overflow Deficit (-120px) indicator on Row 1 */
      if (isWide) {
        svg.appendChild(
          svgEl("rect", {
            x: toX(600) + 2,
            y: row1Y + 4,
            width: toW(300) - 4,
            height: row1H - 8,
            rx: 5,
            fill: "var(--color-accent-soft)",
            stroke: "var(--color-accent)",
            "stroke-width": 1.4,
            "stroke-dasharray": "5 3"
          })
        );
        var freeLbl = svgEl(
          "text",
          {
            x: toX(750),
            y: row1Y + 25,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 700,
            class: "svg-mono"
          },
          "+300px FREE SPACE"
        );
        freeLbl.style.fill = "var(--color-accent)";
        svg.appendChild(freeLbl);
        svg.appendChild(
          svgEl(
            "text",
            {
              x: toX(750),
              y: row1Y + 40,
              "text-anchor": "middle",
              "font-size": 9.5,
              class: "svg-muted svg-mono"
            },
            "Distributed by flex-grow"
          )
        );
      } else {
        svg.appendChild(
          svgEl("rect", {
            x: toX(480) + 1,
            y: row1Y + 4,
            width: toW(120) - 2,
            height: row1H - 8,
            rx: 4,
            fill: "var(--color-danger-soft)",
            stroke: "var(--color-danger)",
            "stroke-width": 1.5,
            "stroke-dasharray": "4 3"
          })
        );
        var defLbl = svgEl(
          "text",
          {
            x: toX(540),
            y: row1Y + 25,
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 700,
            class: "svg-mono"
          },
          "-120px"
        );
        defLbl.style.fill = "var(--color-danger)";
        svg.appendChild(defLbl);
        svg.appendChild(
          svgEl(
            "text",
            {
              x: toX(540),
              y: row1Y + 40,
              "text-anchor": "middle",
              "font-size": 9.5,
              class: "svg-mono"
            },
            "OVERFLOW"
          )
        );
      }

      /* ==================================================================
         ROW 2: Resolved Flexbox Shelf
         ================================================================== */
      var row2Y = 166;
      var row2H = 88;

      svg.appendChild(
        svgEl(
          "text",
          {
            x: originX,
            y: row2Y - 10,
            "font-size": 10.5,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          isWide
            ? "STEP 2 · RESOLVED 900px SHELF (FLEX-GROW " +
                state.grow.join(" : ") +
                ")"
            : "STEP 2 · RESOLVED 480px NARROW SCREEN (FLEX-SHRINK " +
                state.shrink.join(" : ") +
                ")"
        )
      );

      /* Active container shell */
      svg.appendChild(
        svgEl("rect", {
          x: toX(0),
          y: row2Y,
          width: toW(calc.containerW),
          height: row2H,
          rx: 7,
          fill: "var(--color-surface-elevated)",
          stroke: isWide ? "var(--color-accent)" : "var(--color-danger)",
          "stroke-width": 1.8
        })
      );

      /* Draw resolved boxes sequentially */
      var cursorPx = 0;
      calc.boxes.forEach(function (box, idx) {
        var meta = BOX_META[idx];
        var rx = toX(cursorPx);
        var rw = toW(box.finalW);
        var basisW = toW(Math.min(box.basis, box.finalW));

        var g = svgEl("g", { class: "ch03-svg-bar" });

        /* Full resolved box */
        g.appendChild(
          svgEl("rect", {
            x: rx + 2,
            y: row2Y + 6,
            width: Math.max(0, rw - 4),
            height: row2H - 12,
            rx: 5,
            fill: meta.softVar,
            stroke: meta.colorVar,
            "stroke-width": 1.6
          })
        );

        /* Subtle dashed divider showing where 200px basis ends when grown */
        if (isWide && box.delta > 0.5) {
          g.appendChild(
            svgEl("line", {
              x1: rx + basisW,
              y1: row2Y + 8,
              x2: rx + basisW,
              y2: row2Y + row2H - 8,
              stroke: meta.colorVar,
              "stroke-width": 1,
              "stroke-dasharray": "3 3",
              "stroke-opacity": 0.7
            })
          );
        }

        /* Labels inside box (only if wide enough) */
        if (rw >= 52) {
          g.appendChild(
            svgEl(
              "text",
              {
                x: rx + rw / 2,
                y: row2Y + 28,
                "text-anchor": "middle",
                "font-size": 11.5,
                "font-weight": 700
              },
              meta.label + " (" + box.factor + ")"
            )
          );

          var sizeTxt = svgEl(
            "text",
            {
              x: rx + rw / 2,
              y: row2Y + 50,
              "text-anchor": "middle",
              "font-size": 15,
              "font-weight": 700,
              class: "svg-mono"
            },
            fmtPx(box.finalW)
          );
          sizeTxt.style.fill = meta.colorVar;
          g.appendChild(sizeTxt);

          var deltaStr =
            box.delta > 0
              ? "+" + fmtPx(box.delta)
              : box.delta < 0
                ? "-" + fmtPx(Math.abs(box.delta))
                : "±0px";
          g.appendChild(
            svgEl(
              "text",
              {
                x: rx + rw / 2,
                y: row2Y + 69,
                "text-anchor": "middle",
                "font-size": 10,
                class: "svg-muted svg-mono"
              },
              deltaStr
            )
          );
        }

        svg.appendChild(g);
        cursorPx += box.finalW;
      });

      /* Unused free space indicator if grow sum == 0 */
      if (calc.unusedSpace > 0) {
        var ux = toX(cursorPx);
        var uw = toW(calc.unusedSpace);
        svg.appendChild(
          svgEl("rect", {
            x: ux + 2,
            y: row2Y + 6,
            width: uw - 4,
            height: row2H - 12,
            rx: 5,
            fill: "none",
            stroke: "var(--color-border-strong)",
            "stroke-width": 1.25,
            "stroke-dasharray": "4 3"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: ux + uw / 2,
              y: row2Y + 48,
              "text-anchor": "middle",
              "font-size": 10.5,
              class: "svg-muted svg-mono"
            },
            "Unused: " + fmtPx(calc.unusedSpace)
          )
        );
      }

      /* Overflow callout if shrink sum == 0 in narrow mode */
      if (calc.overflowSpace > 0) {
        svg.appendChild(
          svgEl(
            "text",
            {
              x: toX(540),
              y: row2Y - 10,
              "text-anchor": "middle",
              "font-size": 10,
              "font-weight": 700,
              class: "svg-mono"
            },
            "OVERFLOWS BY 120px!"
          )
        );
      }

      /* ==================================================================
         ROW 3: Live Formula Breakdown Strip
         ================================================================== */
      var stripY = 278;
      svg.appendChild(
        svgEl("rect", {
          x: originX,
          y: stripY,
          width: 648,
          height: 38,
          rx: 6,
          fill: "var(--color-code-bg)",
          stroke: "var(--color-border)",
          "stroke-width": 1
        })
      );

      var formulaLine;
      if (isWide) {
        if (calc.factorSum > 0) {
          var perShare = calc.deltaTotal / calc.factorSum;
          formulaLine =
            "Free = 900 - 600 = 300px  |  Shares = " +
            state.grow.join("+") +
            " = " +
            calc.factorSum +
            " (" +
            fmtPx(perShare) +
            "/share)  →  " +
            calc.boxes
              .map(function (b) {
                return fmtPx(b.finalW);
              })
              .join(" / ");
        } else {
          formulaLine =
            "All flex-grow = 0  |  Boxes keep 200px basis  |  300px remains unallocated";
        }
      } else {
        if (calc.factorSum > 0) {
          formulaLine =
            "Deficit = 600 - 480 = 120px  |  Shrink = " +
            state.shrink.join(":") +
            "  →  " +
            calc.boxes
              .map(function (b) {
                return fmtPx(b.finalW);
              })
              .join(" / ") +
            " (sum = 480px)";
        } else {
          formulaLine =
            "All flex-shrink = 0  |  Boxes refuse to shrink  |  600px overflows 480px shelf by 120px";
        }
      }

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 360,
            y: stripY + 23,
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 600,
            class: "svg-mono"
          },
          formulaLine
        )
      );

      /* Update Readouts */
      boxAReadout.textContent = fmtPx(calc.boxes[0].finalW);
      boxBReadout.textContent = fmtPx(calc.boxes[1].finalW);
      boxCReadout.textContent = fmtPx(calc.boxes[2].finalW);
      spaceReadout.textContent = isWide ? "+300px free" : "-120px deficit";

      liveStatus.textContent =
        (isWide ? "900px shelf" : "480px narrow screen") +
        ": Box A " +
        fmtPx(calc.boxes[0].finalW) +
        ", Box B " +
        fmtPx(calc.boxes[1].finalW) +
        ", Box C " +
        fmtPx(calc.boxes[2].finalW) +
        ".";
    }

    function render() {
      syncControls();
      var calc = computeLayout(state.mode, state.grow, state.shrink);
      renderSvg(calc);
    }

    render();
  }

  function init() {
    var slots = document.querySelectorAll('[data-lab="ch03-flexbox-shelf"]');
    slots.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
