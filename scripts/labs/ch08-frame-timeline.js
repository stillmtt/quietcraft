/* ==========================================================================
   The Quiet Craft — Chapter 8 Interactive Lab
   Frame Timeline: 60Hz (16.67ms) vs 120Hz (8.33ms), setInterval(10ms) vs rAF,
   and Layout height Reflow vs GPU transform/opacity Compositor Layers
   Target slot: [data-lab="ch08-frame-timeline"]
   Zero dependencies · Theme-aware CSS variables · prefers-reduced-motion safe
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch08-frame-timeline";
  var SELECTOR = '[data-lab="ch08-frame-timeline"]';
  var SVG_NS = "http://www.w3.org/2000/svg";

  var BUDGET_60 = 16.67;
  var BUDGET_120 = 8.33;
  var WINDOW_MS = 50.0;

  /* Fixed stage costs (ms) added to main-thread JS work */
  var COST_GPU = { style: 0.8, layout: 0.0, paint: 0.0, composite: 0.8 };
  var COST_REFLOW = { style: 1.4, layout: 4.4, paint: 3.2, composite: 0.8 };

  function totalMs(jsMs, isReflow) {
    var c = isReflow ? COST_REFLOW : COST_GPU;
    return jsMs + c.style + c.layout + c.paint + c.composite;
  }

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      ".ch08-root { display: grid; gap: var(--space-4); }",
      ".ch08-controls { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-3); }",
      ".ch08-controls-left { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }",
      ".ch08-slider-wrap { min-inline-size: 13rem; flex: 1 1 13rem; max-inline-size: 19rem; }",
      ".ch08-svg-frame { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); padding-block: var(--space-3); padding-inline: var(--space-3); overflow-inline: auto; }",
      ".lab-stage .ch08-svg-frame { background-color: var(--color-bg); }",
      ".ch08-status { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); padding-block: var(--space-2); padding-inline: var(--space-3); border-radius: var(--radius-sm); background-color: var(--color-code-bg); border: var(--border-thin) solid var(--color-border); font-size: var(--text-xs); color: var(--color-text); }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  function prepareMount(slot, fallbackTitle, fallbackCaption) {
    var existingMount = slot.querySelector("[data-lab-mount]");
    if (existingMount) {
      existingMount.innerHTML = "";
      return existingMount;
    }
    slot.innerHTML = "";
    var header = el("div", { class: "lab-header" });
    header.appendChild(el("h3", { class: "lab-title" }, fallbackTitle));
    header.appendChild(el("span", { class: "lab-tag" }, "Interactive Lab"));
    slot.appendChild(header);

    var stage = el("div", { class: "lab-stage", "data-lab-mount": "" });
    slot.appendChild(stage);
    slot.appendChild(el("figcaption", null, fallbackCaption));
    return stage;
  }

  function buildTimelineSvg(state) {
    var jsMs = state.jsMs;
    var activeReflow = state.property === "height";
    var rateView = state.rate; /* "both" | "60" | "120" */
    var gpuTime = totalMs(jsMs, false);
    var reflowTime = totalMs(jsMs, true);
    var activeTime = activeReflow ? reflowTime : gpuTime;

    var xStart = 138;
    var xEnd = 738;
    var spanPx = xEnd - xStart; /* 600px for 50ms -> 12px per ms */
    function msToX(ms) {
      return xStart + (Math.min(WINDOW_MS, Math.max(0, ms)) / WINDOW_MS) * spanPx;
    }

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 760 484",
      role: "img",
      "aria-label":
        "Frame timeline comparing 60Hz (16.67ms) and 120Hz (8.33ms) budgets, setInterval(10ms) uneven ticks versus requestAnimationFrame VSync, and height reflow versus GPU transform and opacity layers."
    });

    svg.appendChild(
      svgEl(
        "title",
        null,
        "Browser Frame Budget, Timer Synchronization, and Rendering Pipeline Comparison"
      )
    );

    /* ======================================================================
       BAND 1: 60Hz (16.67ms) vs 120Hz (8.33ms) Frame Budgets (y: 12..152)
       ====================================================================== */
    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: 20, "font-size": 11, "font-weight": 600 },
        "1. Display Frame Budgets (50 ms window · active cost: " +
          activeTime.toFixed(1) +
          " ms via " +
          (activeReflow ? "height reflow)" : "GPU transform/opacity)")
      )
    );

    /* Millisecond ruler ticks */
    [0, 8.33, 16.67, 25, 33.33, 41.67, 50].forEach(function (ms) {
      var tx = msToX(ms);
      svg.appendChild(
        svgEl("line", {
          x1: tx,
          y1: 36,
          x2: tx,
          y2: 298,
          class: "svg-grid-line"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: tx,
            y: 33,
            "text-anchor": "middle",
            "font-size": 9,
            class: "svg-mono svg-muted"
          },
          ms === 0 ? "0ms" : ms % 1 === 0 ? ms + "ms" : ms.toFixed(2) + "ms"
        )
      );
    });

    function drawBudgetRow(y, label, sublabel, budgetMs, frameCount, dimmed) {
      var rowG = svgEl("g", { opacity: dimmed ? 0.35 : 1 });

      rowG.appendChild(
        svgEl("text", { x: 14, y: y + 17, "font-size": 11, "font-weight": 700, class: "svg-mono" }, label)
      );
      rowG.appendChild(
        svgEl("text", { x: 14, y: y + 32, "font-size": 9.5, class: "svg-muted svg-mono" }, sublabel)
      );

      var fits = activeTime <= budgetMs;
      var slotW = (budgetMs / WINDOW_MS) * spanPx;

      for (var f = 0; f < frameCount; f += 1) {
        var fx = xStart + f * slotW;
        /* Budget frame slot */
        rowG.appendChild(
          svgEl("rect", {
            x: fx,
            y: y + 4,
            width: slotW - 2,
            height: 36,
            rx: 5,
            fill: "var(--color-surface)",
            stroke: "var(--color-border-strong)",
            "stroke-width": 1
          })
        );

        /* Work bar inside slot (for missed frames, show overrun across next slot on alternating frames) */
        var isDroppedSlot = !fits && f % 2 === 1;
        if (!isDroppedSlot) {
          var drawMs = Math.min(activeTime, WINDOW_MS - f * budgetMs);
          var barW = Math.max(4, (drawMs / WINDOW_MS) * spanPx - 2);
          rowG.appendChild(
            svgEl("rect", {
              x: fx + 1,
              y: y + 9,
              width: barW,
              height: 26,
              rx: 3.5,
              fill: fits ? "var(--color-success-soft)" : "var(--color-danger-soft)",
              stroke: fits ? "var(--color-success)" : "var(--color-danger)",
              "stroke-width": 1.3
            })
          );
          if (barW >= 42) {
            rowG.appendChild(
              svgEl(
                "text",
                {
                  x: fx + 6,
                  y: y + 25,
                  "font-size": 9,
                  "font-weight": 600,
                  class: "svg-mono",
                  fill: fits ? "var(--color-success)" : "var(--color-danger)"
                },
                fits ? activeTime.toFixed(1) + "ms" : "JANK (" + activeTime.toFixed(1) + "ms)"
              )
            );
          }
        } else {
          rowG.appendChild(
            svgEl(
              "text",
              {
                x: fx + slotW / 2,
                y: y + 25,
                "text-anchor": "middle",
                "font-size": 8.5,
                "font-weight": 600,
                class: "svg-mono",
                fill: "var(--color-danger)"
              },
              "MISSED"
            )
          );
        }
      }

      svg.appendChild(rowG);
    }

    drawBudgetRow(44, "60 Hz", "16.67 ms / frame", BUDGET_60, 3, rateView === "120");
    drawBudgetRow(96, "120 Hz", "8.33 ms / frame", BUDGET_120, 6, rateView === "60");

    /* ======================================================================
       BAND 2: setInterval(10ms) vs requestAnimationFrame (y: 162..306)
       ====================================================================== */
    svg.appendChild(
      svgEl("line", {
        x1: 14,
        y1: 152,
        x2: 744,
        y2: 152,
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );
    var syncBudget = rateView === "120" ? BUDGET_120 : BUDGET_60;
    var syncLabel = rateView === "120" ? "120 Hz VSync (8.33 ms)" : "60 Hz VSync (16.67 ms)";

    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: 170, "font-size": 11, "font-weight": 600 },
        "2. Timer Alignment: setInterval(10ms) Uneven Ticks vs requestAnimationFrame (" + syncLabel + ")"
      )
    );

    /* VSync vertical dashed guides across Band 2 */
    var vsyncCount = rateView === "120" ? 6 : 3;
    for (var v = 0; v <= vsyncCount; v += 1) {
      var vx = msToX(v * syncBudget);
      svg.appendChild(
        svgEl("line", {
          x1: vx,
          y1: 182,
          x2: vx,
          y2: 298,
          stroke: "var(--color-info)",
          "stroke-width": 1.1,
          "stroke-dasharray": "3 3",
          opacity: 0.7
        })
      );
    }

    /* Lane A: setInterval(fn, 10) */
    var siY = 186;
    svg.appendChild(
      svgEl("text", { x: 14, y: siY + 18, "font-size": 10.5, "font-weight": 700, class: "svg-mono" }, "setInterval(10)")
    );
    svg.appendChild(
      svgEl("text", { x: 14, y: siY + 33, "font-size": 9, fill: "var(--color-warning)" }, "Drifts out of phase")
    );
    svg.appendChild(
      svgEl("rect", {
        x: xStart,
        y: siY + 4,
        width: spanPx,
        height: 40,
        rx: 5,
        fill: "var(--color-surface)",
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );

    /* Ticks at 0, 10, 20, 30, 40, 50 ms */
    [0, 10, 20, 30, 40, 50].forEach(function (tMs, ti) {
      var tx = msToX(tMs);
      /* At 60Hz: Frame 0 has 0 & 10 (0 overwritten by 10); Frame 1 has 20 & 30 (20 overwritten); Frame 2 has 40 */
      var isWasted = rateView !== "120" && (tMs === 0 || tMs === 20);
      svg.appendChild(
        svgEl("rect", {
          x: tx - (tMs === 50 ? 10 : 0),
          y: siY + 10,
          width: 10,
          height: 28,
          rx: 2.5,
          fill: isWasted ? "var(--color-danger-soft)" : "var(--color-warning-soft)",
          stroke: isWasted ? "var(--color-danger)" : "var(--color-warning)",
          "stroke-width": 1.3
        })
      );
      if (tMs < 50) {
        svg.appendChild(
          svgEl(
            "text",
            {
              x: tx + 14,
              y: siY + 28,
              "font-size": 8.5,
              class: "svg-mono",
              fill: isWasted ? "var(--color-danger)" : "var(--color-text-muted)"
            },
            isWasted ? tMs + "ms (overwritten)" : tMs + "ms"
          )
        );
      }
      if (ti === 0 && rateView !== "120") {
        /* Per-frame uneven cadence annotation */
        var fWidths = [
          { x: msToX(8.3), txt: "2 ticks" },
          { x: msToX(25.0), txt: "2 ticks" },
          { x: msToX(41.7), txt: "1 tick!" }
        ];
        fWidths.forEach(function (fw) {
          svg.appendChild(
            svgEl(
              "text",
              {
                x: fw.x,
                y: siY + 2,
                "text-anchor": "middle",
                "font-size": 8.5,
                "font-weight": 600,
                class: "svg-mono",
                fill: "var(--color-warning)"
              },
              fw.txt
            )
          );
        });
      }
    });

    /* Lane B: requestAnimationFrame(fn) */
    var rafY = 246;
    svg.appendChild(
      svgEl("text", { x: 14, y: rafY + 18, "font-size": 10.5, "font-weight": 700, class: "svg-mono" }, "rAF (VSync)")
    );
    svg.appendChild(
      svgEl("text", { x: 14, y: rafY + 33, "font-size": 9, fill: "var(--color-success)" }, "1 tick / frame")
    );
    svg.appendChild(
      svgEl("rect", {
        x: xStart,
        y: rafY + 4,
        width: spanPx,
        height: 40,
        rx: 5,
        fill: "var(--color-surface)",
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );

    for (var rf = 0; rf < vsyncCount; rf += 1) {
      var rx = msToX(rf * syncBudget);
      svg.appendChild(
        svgEl("rect", {
          x: rx + 1,
          y: rafY + 10,
          width: 12,
          height: 28,
          rx: 2.5,
          fill: "var(--color-success-soft)",
          stroke: "var(--color-success)",
          "stroke-width": 1.4
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: rx + 18,
            y: rafY + 28,
            "font-size": 8.8,
            class: "svg-mono",
            fill: "var(--color-success)"
          },
          rateView === "120" ? "F" + (rf + 1) : "Frame " + (rf + 1) + " · synced"
        )
      );
    }

    /* Animated Playhead Line (updated cleanly via transform in rAF loop) */
    var playhead = svgEl("line", {
      x1: xStart,
      y1: 36,
      x2: xStart,
      y2: 298,
      stroke: "var(--color-accent)",
      "stroke-width": 2,
      opacity: state.playheadVisible ? 0.9 : 0,
      "data-playhead": "true"
    });
    var pxOffset = (state.playheadMs / WINDOW_MS) * spanPx;
    playhead.setAttribute("transform", "translate(" + pxOffset.toFixed(2) + " 0)");
    svg.appendChild(playhead);

    /* ======================================================================
       BAND 3: Rendering Pipeline — height Reflow vs GPU transform/opacity
       (y: 314..476)
       ====================================================================== */
    svg.appendChild(
      svgEl("line", {
        x1: 14,
        y1: 310,
        x2: 744,
        y2: 310,
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: 328, "font-size": 11, "font-weight": 600 },
        "3. Rendering Pipeline: Animating height (Main-Thread Reflow) vs transform / opacity (GPU Layer)"
      )
    );

    function drawPipelineRow(y, title, sub, stages, total, highlighted, isBadPath) {
      var g = svgEl("g", { opacity: highlighted ? 1 : 0.62 });

      /* Row container */
      g.appendChild(
        svgEl("rect", {
          x: 14,
          y: y,
          width: 730,
          height: 62,
          rx: 8,
          fill: highlighted
            ? isBadPath
              ? "var(--color-danger-soft)"
              : "var(--color-success-soft)"
            : "var(--color-surface)",
          stroke: highlighted
            ? isBadPath
              ? "var(--color-danger)"
              : "var(--color-success)"
            : "var(--color-border)",
          "stroke-width": highlighted ? 1.6 : 1
        })
      );

      g.appendChild(
        svgEl("text", { x: 26, y: y + 25, "font-size": 10.5, "font-weight": 700, class: "svg-mono" }, title)
      );
      g.appendChild(
        svgEl("text", { x: 26, y: y + 43, "font-size": 9.2, class: "svg-muted" }, sub)
      );

      var boxX = 166;
      var boxW = 92;
      var boxGap = 14;
      stages.forEach(function (st, si) {
        var bx = boxX + si * (boxW + boxGap);
        var skipped = st.skipped;
        var hot = st.hot;

        var fill = skipped
          ? "var(--color-surface)"
          : hot
            ? "var(--color-danger-soft)"
            : st.gpu
              ? "var(--color-success-soft)"
              : "var(--color-surface-elevated)";
        var stroke = skipped
          ? "var(--color-border)"
          : hot
            ? "var(--color-danger)"
            : st.gpu
              ? "var(--color-success)"
              : "var(--color-border-strong)";

        g.appendChild(
          svgEl("rect", {
            x: bx,
            y: y + 11,
            width: boxW,
            height: 40,
            rx: 5,
            fill: fill,
            stroke: stroke,
            "stroke-width": skipped ? 1 : 1.35,
            "stroke-dasharray": skipped ? "3 3" : "none"
          })
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: bx + boxW / 2,
              y: y + 28,
              "text-anchor": "middle",
              "font-size": 10,
              "font-weight": 600,
              fill: skipped
                ? "var(--color-text-subtle)"
                : hot
                  ? "var(--color-danger)"
                  : st.gpu
                    ? "var(--color-success)"
                    : "var(--color-text)"
            },
            st.name
          )
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: bx + boxW / 2,
              y: y + 43,
              "text-anchor": "middle",
              "font-size": 9,
              class: "svg-mono",
              fill: skipped ? "var(--color-text-subtle)" : "var(--color-text-muted)"
            },
            skipped ? "skipped" : st.ms.toFixed(1) + " ms"
          )
        );

        /* Connector arrow between stages */
        if (si < stages.length - 1) {
          g.appendChild(
            svgEl("line", {
              x1: bx + boxW + 2,
              y1: y + 31,
              x2: bx + boxW + boxGap - 2,
              y2: y + 31,
              stroke: "var(--color-border-strong)",
              "stroke-width": 1.25
            })
          );
        }
      });

      /* Total ms pill on far right */
      var fits60 = total <= BUDGET_60;
      var fits120 = total <= BUDGET_120;
      g.appendChild(
        svgEl(
          "text",
          {
            x: 734,
            y: y + 27,
            "text-anchor": "end",
            "font-size": 12,
            "font-weight": 700,
            class: "svg-mono",
            fill: fits120
              ? "var(--color-success)"
              : fits60
                ? "var(--color-warning)"
                : "var(--color-danger)"
          },
          total.toFixed(1) + " ms"
        )
      );
      g.appendChild(
        svgEl(
          "text",
          {
            x: 734,
            y: y + 44,
            "text-anchor": "end",
            "font-size": 8.8,
            class: "svg-mono svg-muted"
          },
          fits120 ? "60 & 120Hz OK" : fits60 ? "60Hz OK · 120✗" : "Drops @ 60Hz!"
        )
      );

      svg.appendChild(g);
    }

    drawPipelineRow(
      340,
      "height (Reflow)",
      "Main-thread geometry",
      [
        { name: "JS", ms: jsMs },
        { name: "Style", ms: COST_REFLOW.style },
        { name: "Layout", ms: COST_REFLOW.layout, hot: true },
        { name: "Paint", ms: COST_REFLOW.paint, hot: true },
        { name: "Composite", ms: COST_REFLOW.composite }
      ],
      reflowTime,
      activeReflow,
      true
    );

    drawPipelineRow(
      412,
      "transform / opacity",
      "GPU compositor layer",
      [
        { name: "JS", ms: jsMs },
        { name: "Style", ms: COST_GPU.style },
        { name: "Layout", ms: 0, skipped: true },
        { name: "Paint", ms: 0, skipped: true },
        { name: "GPU Layer", ms: COST_GPU.composite, gpu: true }
      ],
      gpuTime,
      !activeReflow,
      false
    );

    return svg;
  }

  function mountLab(slot, idx) {
    if (slot.dataset.labMounted === "true") {
      return;
    }
    slot.dataset.labMounted = "true";

    var uid = "i" + idx + "_" + Math.random().toString(36).slice(2, 6);
    var state = {
      rate: "both",
      property: "gpu",
      jsMs: 4.5,
      playing: false,
      playheadVisible: false,
      playheadMs: 0,
      rafId: null,
      lastTs: null
    };

    var mount = prepareMount(
      slot,
      "Frame Budget, VSync Timing & GPU Compositing Timeline",
      "Compare 60Hz (16.67ms) and 120Hz (8.33ms) frame budgets, inspect why setInterval(10ms) drifts against VSync while requestAnimationFrame stays locked, and see how height reflow triggers Layout and Paint compared with GPU transform and opacity."
    );

    var root = el("div", { class: "ch08-root" });

    var controls = el("div", { class: "ch08-controls" });
    var leftGroup = el("div", { class: "ch08-controls-left" });

    /* Rate segmented toggle */
    var rateSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Display refresh rate"
    });
    var btnBoth = el("button", { type: "button", class: "lab-btn", "aria-pressed": "true" }, "60Hz + 120Hz");
    var btn60 = el("button", { type: "button", class: "lab-btn", "aria-pressed": "false" }, "60Hz (16.67ms)");
    var btn120 = el("button", { type: "button", class: "lab-btn", "aria-pressed": "false" }, "120Hz (8.33ms)");
    rateSeg.appendChild(btnBoth);
    rateSeg.appendChild(btn60);
    rateSeg.appendChild(btn120);
    leftGroup.appendChild(rateSeg);

    /* Property segmented toggle */
    var propSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Animated CSS property"
    });
    var btnGpu = el("button", { type: "button", class: "lab-btn", "aria-pressed": "true" }, "GPU: transform/opacity");
    var btnReflow = el("button", { type: "button", class: "lab-btn", "aria-pressed": "false" }, "Layout: height (reflow)");
    propSeg.appendChild(btnGpu);
    propSeg.appendChild(btnReflow);
    leftGroup.appendChild(propSeg);

    /* Playhead sweep button */
    var btnPlay = el("button", { type: "button", class: "lab-btn", "aria-pressed": "false" }, "Sweep Playhead");
    leftGroup.appendChild(btnPlay);

    controls.appendChild(leftGroup);

    /* Main-thread JS work slider */
    var jsId = "ch08-js-" + uid;
    var sliderWrap = el("div", { class: "lab-control-group ch08-slider-wrap" });
    var jsLabel = el("label", { class: "lab-label", for: jsId });
    jsLabel.appendChild(el("span", null, "Main-thread JS work"));
    var jsValEl = el("span", { class: "svg-mono" }, "4.5 ms");
    jsLabel.appendChild(jsValEl);
    var jsInput = el("input", {
      id: jsId,
      type: "range",
      class: "lab-slider",
      min: "1.5",
      max: "12.0",
      step: "0.5",
      value: "4.5"
    });
    sliderWrap.appendChild(jsLabel);
    sliderWrap.appendChild(jsInput);
    controls.appendChild(sliderWrap);

    root.appendChild(controls);

    var svgWrap = el("div", { class: "ch08-svg-frame" });
    root.appendChild(svgWrap);

    var statusEl = el("div", { class: "ch08-status", "aria-live": "polite" });
    root.appendChild(statusEl);

    /* Readouts */
    var readouts = el("div", { class: "lab-readouts" });
    function makeReadout(labelText) {
      var card = el("div", { class: "lab-readout" });
      card.appendChild(el("span", { class: "lab-readout-label" }, labelText));
      var val = el("span", { class: "lab-readout-value" }, "—");
      card.appendChild(val);
      readouts.appendChild(card);
      return val;
    }

    var out60 = makeReadout("60 Hz (16.67 ms)");
    var out120 = makeReadout("120 Hz (8.33 ms)");
    var outReflow = makeReadout("height Reflow Cost");
    var outGpu = makeReadout("GPU Layer Cost");
    root.appendChild(readouts);

    mount.appendChild(root);

    var currentPlayheadEl = null;

    function stopSweep() {
      if (state.rafId !== null) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      state.playing = false;
      state.lastTs = null;
      btnPlay.textContent = "Sweep Playhead";
      btnPlay.setAttribute("aria-pressed", "false");
    }

    function stepSweep(ts) {
      if (!state.playing || prefersReducedMotion()) {
        stopSweep();
        return;
      }
      if (state.lastTs === null) {
        state.lastTs = ts;
      }
      var dt = ts - state.lastTs;
      state.lastTs = ts;
      /* Slow-motion 50ms timeline: 1 real second = 20 simulated ms (2.5s per full sweep) */
      state.playheadMs = (state.playheadMs + dt * 0.02) % WINDOW_MS;
      if (currentPlayheadEl) {
        var px = (state.playheadMs / WINDOW_MS) * 600;
        currentPlayheadEl.setAttribute("transform", "translate(" + px.toFixed(2) + " 0)");
        currentPlayheadEl.setAttribute("opacity", "0.9");
      }
      state.rafId = window.requestAnimationFrame(stepSweep);
    }

    function render() {
      btnBoth.setAttribute("aria-pressed", String(state.rate === "both"));
      btn60.setAttribute("aria-pressed", String(state.rate === "60"));
      btn120.setAttribute("aria-pressed", String(state.rate === "120"));
      btnGpu.setAttribute("aria-pressed", String(state.property === "gpu"));
      btnReflow.setAttribute("aria-pressed", String(state.property === "height"));

      jsValEl.textContent = state.jsMs.toFixed(1) + " ms";

      var gpuCost = totalMs(state.jsMs, false);
      var reflowCost = totalMs(state.jsMs, true);
      var activeCost = state.property === "height" ? reflowCost : gpuCost;

      out60.textContent =
        activeCost <= BUDGET_60
          ? "Fits (" + (BUDGET_60 - activeCost).toFixed(1) + "ms spare)"
          : "Drops (+" + (activeCost - BUDGET_60).toFixed(1) + "ms)";
      out120.textContent =
        activeCost <= BUDGET_120
          ? "Fits (" + (BUDGET_120 - activeCost).toFixed(1) + "ms spare)"
          : "Drops (+" + (activeCost - BUDGET_120).toFixed(1) + "ms)";
      outReflow.textContent = reflowCost.toFixed(1) + " ms";
      outGpu.textContent = gpuCost.toFixed(1) + " ms";

      var saved = reflowCost - gpuCost;
      statusEl.textContent =
        state.property === "height"
          ? "Animating height forces Layout (" +
            COST_REFLOW.layout.toFixed(1) +
            "ms) + Paint (" +
            COST_REFLOW.paint.toFixed(1) +
            "ms) every frame — adding " +
            saved.toFixed(1) +
            "ms over GPU transform/opacity."
          : "Animating transform or opacity bypasses Layout and Paint, saving " +
            saved.toFixed(1) +
            "ms per frame so work completes on the GPU compositor.";

      svgWrap.innerHTML = "";
      var svg = buildTimelineSvg(state);
      svgWrap.appendChild(svg);
      currentPlayheadEl = svg.querySelector('[data-playhead="true"]');
    }

    btnBoth.addEventListener("click", function () {
      state.rate = "both";
      render();
    });
    btn60.addEventListener("click", function () {
      state.rate = "60";
      render();
    });
    btn120.addEventListener("click", function () {
      state.rate = "120";
      render();
    });
    btnGpu.addEventListener("click", function () {
      state.property = "gpu";
      render();
    });
    btnReflow.addEventListener("click", function () {
      state.property = "height";
      render();
    });
    jsInput.addEventListener("input", function () {
      var parsed = parseFloat(jsInput.value);
      if (!Number.isNaN(parsed)) {
        state.jsMs = Math.max(1.5, Math.min(12.0, parsed));
        render();
      }
    });
    btnPlay.addEventListener("click", function () {
      if (state.playing) {
        stopSweep();
        return;
      }
      if (prefersReducedMotion()) {
        /* Step playhead discretely by one 16.67ms frame without continuous animation */
        state.playheadVisible = true;
        state.playheadMs = (state.playheadMs + BUDGET_60) % WINDOW_MS;
        render();
        statusEl.textContent =
          "Reduced motion active: stepped playhead discretely to " +
          state.playheadMs.toFixed(1) +
          " ms instead of running continuous animation.";
        return;
      }
      state.playing = true;
      state.playheadVisible = true;
      state.lastTs = null;
      btnPlay.textContent = "Pause Playhead";
      btnPlay.setAttribute("aria-pressed", "true");
      state.rafId = window.requestAnimationFrame(stepSweep);
    });

    /* Stop animation immediately if OS reduced-motion preference turns on */
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (mq && typeof mq.addEventListener === "function") {
        mq.addEventListener("change", function (ev) {
          if (ev.matches && state.playing) {
            stopSweep();
          }
        });
      }
    }

    render();
  }

  function init() {
    injectStyles();
    var slots = document.querySelectorAll(SELECTOR);
    slots.forEach(function (slot, idx) {
      mountLab(slot, idx);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  window.QuietCraftLabs = window.QuietCraftLabs || {};
  window.QuietCraftLabs.ch08FrameTimeline = init;
})();
