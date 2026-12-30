/* ==========================================================================
   The Quiet Craft — Chapter 15 Interactive Lab
   Network Waterfall (750ms Sequential vs 550ms Preload, 200ms Saved)
   + 180ms Main-Thread Flame Chart Long-Task Stack Diagram
   Mounts into [data-lab="ch15-network-waterfall"]
   Zero external dependencies; respects Light / Night / Sepia CSS variables
   and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch15-network-waterfall";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var WATERFALL_MAX_MS = 800;

  var SEQUENTIAL_REQUESTS = [
    {
      id: "seq-html",
      name: "index.html",
      type: "Document",
      start: 0,
      end: 150,
      role: "info",
      note: "Initial HTML document arrives at 150 ms. Its <link rel=\"stylesheet\"> reveals styles.css."
    },
    {
      id: "seq-css",
      name: "styles.css",
      type: "Stylesheet",
      start: 150,
      end: 350,
      role: "accent",
      note: "Discovered after HTML arrives. Inside styles.css, an @import hides fonts.css until 350 ms."
    },
    {
      id: "seq-fonts-css",
      name: "fonts.css",
      type: "CSS (@import)",
      start: 350,
      end: 550,
      role: "warning",
      note: "Late-discovered stylesheet. The browser could not request it until styles.css finished downloading and parsing."
    },
    {
      id: "seq-woff2",
      name: "serif.woff2",
      type: "Web Font",
      start: 550,
      end: 750,
      role: "danger",
      note: "Only discovered at 550 ms when @font-face in fonts.css parses—pushing text paint to 750 ms."
    }
  ];

  var PRELOAD_REQUESTS = [
    {
      id: "pre-html",
      name: "index.html",
      type: "Document",
      start: 0,
      end: 150,
      role: "info",
      note: "HTML <head> includes <link rel=\"preload\" href=\"fonts.css\" as=\"style\"> so the preload scanner acts immediately at 150 ms."
    },
    {
      id: "pre-css",
      name: "styles.css",
      type: "Stylesheet",
      start: 150,
      end: 350,
      role: "accent",
      note: "Downloaded in parallel with fonts.css across the same 150–350 ms window."
    },
    {
      id: "pre-fonts-css",
      name: "fonts.css",
      type: "Preloaded CSS",
      start: 150,
      end: 350,
      role: "success",
      preloaded: true,
      note: "Promoted to the first wave via <link rel=\"preload\">. Finishes at 350 ms instead of 550 ms—collapsing one full 200 ms staircase step."
    },
    {
      id: "pre-woff2",
      name: "serif.woff2",
      type: "Web Font",
      start: 350,
      end: 550,
      role: "info",
      note: "Discovered 200 ms earlier at 350 ms, finishing at 550 ms instead of 750 ms (200 ms saved)."
    }
  ];

  /* 180 ms Long Task stack frames (self times sum to exactly 180 ms) */
  var FLAME_TOTAL_MS = 180;
  var LONG_TASK_THRESHOLD_MS = 50;
  var FRAME_BUDGET_MS = 16.67;

  var FLAME_FRAMES = [
    {
      id: "f-task",
      parent: null,
      depth: 0,
      label: "Task (Long Task — 180 ms)",
      start: 0,
      end: 180,
      selfMs: 8,
      role: "danger",
      note: "A single synchronous main-thread task lasting 180 ms—130 ms over the 50 ms Long Task threshold and ~11 dropped frames at 60 fps."
    },
    {
      id: "f-handler",
      parent: "f-task",
      depth: 1,
      label: "onFilterChange()",
      start: 4,
      end: 176,
      selfMs: 10,
      role: "warning",
      note: "Input event handler executing parsing, sorting, DOM measurement, and analytics synchronously before yielding to paint."
    },
    {
      id: "f-parse",
      parent: "f-handler",
      depth: 2,
      label: "parseDataset()",
      start: 8,
      end: 42,
      selfMs: 6,
      role: "info",
      note: "Deserializes cached payload synchronously on the main thread (34 ms total). Candidate for a Web Worker or pre-parsed cache."
    },
    {
      id: "f-json",
      parent: "f-parse",
      depth: 3,
      label: "JSON.parse()",
      start: 10,
      end: 38,
      selfMs: 28,
      role: "info",
      note: "28 ms self time inside V8 JSON parser."
    },
    {
      id: "f-render",
      parent: "f-handler",
      depth: 2,
      label: "renderProductGrid()",
      start: 44,
      end: 156,
      selfMs: 12,
      role: "warning",
      note: "Dominates 112 ms (62.2%) of the long task by interleaving DOM updates with synchronous layout reads."
    },
    {
      id: "f-sort",
      parent: "f-render",
      depth: 3,
      label: "sortAndFilter()",
      start: 46,
      end: 82,
      selfMs: 8,
      role: "accent",
      note: "Filters and sorts 4,000 items (36 ms total). Memoizing filtered keys avoids redoing work on unchanged predicates."
    },
    {
      id: "f-arraysort",
      parent: "f-sort",
      depth: 4,
      label: "Array.sort()",
      start: 50,
      end: 78,
      selfMs: 28,
      role: "accent",
      note: "28 ms self time inside Array.prototype.sort() comparator callbacks."
    },
    {
      id: "f-measure",
      parent: "f-render",
      depth: 3,
      label: "measureRowHeights()",
      start: 84,
      end: 148,
      selfMs: 8,
      role: "danger",
      note: "Primary bottleneck (64 ms): reads layout geometry right after mutating DOM rows, forcing synchronous reflows."
    },
    {
      id: "f-bcr",
      parent: "f-measure",
      depth: 4,
      label: "getBoundingClientRect()",
      start: 88,
      end: 144,
      selfMs: 56,
      role: "danger",
      note: "56 ms self time (31.1% of the entire task!) spent in forced layout recalculation. Batch DOM writes before reads or use ResizeObserver."
    },
    {
      id: "f-analytics",
      parent: "f-handler",
      depth: 2,
      label: "commitAnalytics()",
      start: 158,
      end: 174,
      selfMs: 16,
      role: "muted",
      note: "16 ms of non-critical telemetry work. Defer via requestIdleCallback or sendBeacon after the frame paints."
    }
  ];

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      '.ch15-controls { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-3); margin-block-end: var(--space-4); }',
      '.ch15-section + .ch15-section { margin-block-start: var(--space-5); padding-block-start: var(--space-5); border-block-start: var(--border-thin) solid var(--color-border); }',
      '.ch15-subhead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); margin-block-end: var(--space-3); }',
      '.ch15-subhead-title { margin: 0; font-family: var(--font-ui); font-size: var(--text-xs); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--color-text-muted); }',
      '.ch15-interactive { cursor: pointer; transition: opacity var(--duration-fast) var(--ease-standard); }',
      '.ch15-interactive:hover { opacity: 0.86; }',
      '.ch15-interactive:focus-visible { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: 2px; }',
      '.ch15-detail { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); margin-block-start: var(--space-3); padding-block: var(--space-3); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-inline-start: 3px solid var(--color-accent); border-radius: var(--radius-sm); font-size: var(--text-xs); line-height: var(--leading-normal); }',
      '.ch15-detail-title { font-family: var(--font-mono); font-weight: 700; color: var(--color-text); }',
      '.ch15-detail-note { margin: 0; color: var(--color-text-muted); flex-basis: 100%; }',
      '@media (prefers-reduced-motion: reduce) { .ch15-interactive { transition: none; } }'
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

  function rolePalette(role) {
    if (role === "info") {
      return {
        fill: "var(--color-info-soft)",
        stroke: "var(--color-info)",
        text: "var(--color-info)"
      };
    }
    if (role === "success") {
      return {
        fill: "var(--color-success-soft)",
        stroke: "var(--color-success)",
        text: "var(--color-success)"
      };
    }
    if (role === "warning") {
      return {
        fill: "var(--color-warning-soft)",
        stroke: "var(--color-warning)",
        text: "var(--color-warning)"
      };
    }
    if (role === "danger") {
      return {
        fill: "var(--color-danger-soft)",
        stroke: "var(--color-danger)",
        text: "var(--color-danger)"
      };
    }
    if (role === "accent") {
      return {
        fill: "var(--color-accent-soft)",
        stroke: "var(--color-accent)",
        text: "var(--color-accent)"
      };
    }
    return {
      fill: "var(--color-surface-subtle)",
      stroke: "var(--color-border-strong)",
      text: "var(--color-text-muted)"
    };
  }

  function prepareHost(slot) {
    var existingMount = slot.querySelector("[data-lab-mount]");
    var controlsWrap = el("div", { class: "ch15-controls" });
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
        el("h3", { class: "lab-title" }, "Network Waterfall & Main-Thread Flame Chart")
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
            "Inspect how <link rel=\"preload\"> collapses a 750 ms sequential staircase to 550 ms (200 ms saved), then trace a 180 ms long task down to a 56 ms forced-layout hotspot."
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

  function getAncestorsAndSelf(frameId) {
    var set = {};
    var cur = FLAME_FRAMES.find(function (f) {
      return f.id === frameId;
    });
    while (cur) {
      set[cur.id] = true;
      var parentId = cur.parent;
      cur = parentId
        ? FLAME_FRAMES.find(function (f) {
            return f.id === parentId;
          })
        : null;
    }
    return set;
  }

  function mountLab(slot) {
    if (!slot || slot.dataset.labMounted === "true") {
      return;
    }
    slot.dataset.labMounted = "true";
    injectStyles();

    var host = prepareHost(slot);
    var uid = "ch15-" + Math.random().toString(36).slice(2, 8);

    var state = {
      waterfallMode: "compare", /* "compare" | "sequential" | "preload" */
      selectedReqId: "pre-fonts-css",
      selectedFrameId: "f-bcr"
    };

    /* --- Controls --- */
    var wfGroup = el("div", { class: "lab-control-group" });
    wfGroup.appendChild(
      el("span", { class: "lab-label" }, "Network Waterfall Mode")
    );
    var wfSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Waterfall comparison mode"
    });
    var wfButtons = {};
    [
      { id: "compare", label: "Compare (750ms vs 550ms)" },
      { id: "sequential", label: "Sequential (750ms)" },
      { id: "preload", label: "With Preload (550ms)" }
    ].forEach(function (opt) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn",
          "aria-pressed": String(state.waterfallMode === opt.id)
        },
        opt.label
      );
      btn.addEventListener("click", function () {
        state.waterfallMode = opt.id;
        if (opt.id === "sequential") {
          state.selectedReqId = "seq-fonts-css";
        } else {
          state.selectedReqId = "pre-fonts-css";
        }
        render();
      });
      wfButtons[opt.id] = btn;
      wfSeg.appendChild(btn);
    });
    wfGroup.appendChild(wfSeg);

    var resetGroup = el("div", { class: "lab-control-group" });
    resetGroup.appendChild(
      el("span", { class: "lab-label" }, "Flame Chart Focus")
    );
    var flameSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Jump to flame chart frame"
    });
    var flameFocusBtns = {};
    [
      { id: "f-bcr", label: "Reflow Hotspot (56ms)" },
      { id: "f-render", label: "renderProductGrid (112ms)" },
      { id: "f-task", label: "Full Task (180ms)" }
    ].forEach(function (opt) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn",
          "aria-pressed": String(state.selectedFrameId === opt.id)
        },
        opt.label
      );
      btn.addEventListener("click", function () {
        state.selectedFrameId = opt.id;
        renderFlame();
        renderReadouts();
      });
      flameFocusBtns[opt.id] = btn;
      flameSeg.appendChild(btn);
    });
    resetGroup.appendChild(flameSeg);

    host.controls.appendChild(wfGroup);
    host.controls.appendChild(resetGroup);

    /* --- Part 1: Network Waterfall --- */
    var wfSection = el("section", { class: "ch15-section" });
    var wfHead = el("div", { class: "ch15-subhead" });
    wfHead.appendChild(
      el(
        "h4",
        { class: "ch15-subhead-title" },
        "Part 1 · Critical Request Network Waterfall"
      )
    );
    var wfBadge = el("span", { class: "lab-badge lab-badge--success" }, "200 ms saved (−26.7%)");
    wfHead.appendChild(wfBadge);
    wfSection.appendChild(wfHead);

    var wfSvgWrap = el("div");
    var wfDetail = el("div", { class: "ch15-detail", "aria-live": "polite" });
    wfSection.appendChild(wfSvgWrap);
    wfSection.appendChild(wfDetail);

    /* --- Part 2: 180ms Flame Chart --- */
    var flameSection = el("section", { class: "ch15-section" });
    var flameHead = el("div", { class: "ch15-subhead" });
    flameHead.appendChild(
      el(
        "h4",
        { class: "ch15-subhead-title" },
        "Part 2 · Main-Thread Flame Chart (180 ms Long Task)"
      )
    );
    flameHead.appendChild(
      el("span", { class: "lab-badge lab-badge--danger" }, "180 ms · ~11 dropped frames")
    );
    flameSection.appendChild(flameHead);

    var flameSvgWrap = el("div");
    var flameDetail = el("div", { class: "ch15-detail", "aria-live": "polite" });
    flameSection.appendChild(flameSvgWrap);
    flameSection.appendChild(flameDetail);

    host.stage.appendChild(wfSection);
    host.stage.appendChild(flameSection);

    function renderWaterfall() {
      var showSeq =
        state.waterfallMode === "compare" || state.waterfallMode === "sequential";
      var showPre =
        state.waterfallMode === "compare" || state.waterfallMode === "preload";

      var W = 760;
      var LEFT = 148;
      var RIGHT = 724;
      var TRACK_W = RIGHT - LEFT;
      var xAt = function (ms) {
        return LEFT + (ms / WATERFALL_MAX_MS) * TRACK_W;
      };

      var blockH = 148;
      var H = showSeq && showPre ? 344 : 186;

      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-wf-title " + uid + "-wf-desc"
      });
      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-wf-title" },
          "Network waterfall comparing 750 ms sequential staircase versus 550 ms with preload"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-wf-desc" },
          "Timeline from 0 to 800 milliseconds showing index.html, styles.css, fonts.css, and serif.woff2 finishing at 750 ms sequentially versus 550 ms when fonts.css is preloaded, saving 200 ms."
        )
      );

      /* Time grid lines every 100 ms */
      for (var t = 0; t <= WATERFALL_MAX_MS; t += 100) {
        var gx = xAt(t);
        svg.appendChild(
          svgEl("line", {
            x1: gx,
            y1: 24,
            x2: gx,
            y2: H - 12,
            class: "svg-grid-line"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: gx,
              y: 16,
              "text-anchor": t === WATERFALL_MAX_MS ? "end" : t === 0 ? "start" : "middle",
              class: "svg-mono svg-muted",
              "font-size": 10
            },
            t + " ms"
          )
        );
      }

      /* Saved 200 ms shaded zone in compare mode */
      if (showSeq && showPre) {
        var x550 = xAt(550);
        var x750 = xAt(750);
        svg.appendChild(
          svgEl("rect", {
            x: x550,
            y: 26,
            width: x750 - x550,
            height: H - 38,
            fill: "var(--color-success-soft)",
            "fill-opacity": 0.45
          })
        );
        svg.appendChild(
          svgEl("line", {
            x1: x550,
            y1: 26,
            x2: x550,
            y2: H - 12,
            stroke: "var(--color-success)",
            "stroke-width": 1.4,
            "stroke-dasharray": "4 3"
          })
        );
        svg.appendChild(
          svgEl("line", {
            x1: x750,
            y1: 26,
            x2: x750,
            y2: H - 12,
            stroke: "var(--color-danger)",
            "stroke-width": 1.4,
            "stroke-dasharray": "4 3"
          })
        );
        /* Bracket between 550ms and 750ms at the bottom */
        var brY = H - 22;
        svg.appendChild(
          svgEl("line", {
            x1: x550 + 3,
            y1: brY,
            x2: x750 - 3,
            y2: brY,
            stroke: "var(--color-success)",
            "stroke-width": 1.8
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: (x550 + x750) / 2,
              y: brY - 5,
              "text-anchor": "middle",
              class: "svg-mono",
              "font-size": 10.5,
              "font-weight": 700,
              style: "fill: var(--color-success)"
            },
            "200 ms saved"
          )
        );
      }

      function drawTrack(title, totalMs, totalRole, list, startY) {
        var headColor = rolePalette(totalRole).text;
        svg.appendChild(
          svgEl(
            "text",
            {
              x: 12,
              y: startY + 13,
              "font-size": 11.5,
              "font-weight": 700,
              fill: "var(--color-text)"
            },
            title
          )
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: xAt(totalMs) - 4,
              y: startY + 13,
              "text-anchor": "end",
              class: "svg-mono",
              "font-size": 10.5,
              "font-weight": 700,
              style: "fill: " + headColor
            },
            "Render ready · " + totalMs + " ms"
          )
        );

        var rowH = 24;
        var rowGap = 6;
        var firstRowY = startY + 22;

        list.forEach(function (req, idx) {
          var ry = firstRowY + idx * (rowH + rowGap);
          var x1 = xAt(req.start);
          var x2 = xAt(req.end);
          var bw = Math.max(4, x2 - x1);
          var pal = rolePalette(req.role);
          var isSel = state.selectedReqId === req.id;

          /* Dependency elbow arrow from previous request */
          if (idx > 0) {
            var prev = list[idx - 1];
            /* In preload mode, fonts.css depends on index.html (idx 0), not styles.css */
            var depIdx = req.preloaded ? 0 : idx - 1;
            var depReq = list[depIdx];
            var depEndX = xAt(depReq.end);
            var depMidY = firstRowY + depIdx * (rowH + rowGap) + rowH;
            svg.appendChild(
              svgEl("path", {
                d:
                  "M " +
                  depEndX +
                  " " +
                  depMidY +
                  " L " +
                  depEndX +
                  " " +
                  (ry + rowH / 2) +
                  " L " +
                  x1 +
                  " " +
                  (ry + rowH / 2),
                fill: "none",
                stroke: "var(--color-diagram-stroke)",
                "stroke-width": 1.1,
                "stroke-opacity": 0.45,
                "stroke-dasharray": req.preloaded ? "3 2" : null
              })
            );
          }

          /* Resource label on left */
          svg.appendChild(
            svgEl(
              "text",
              {
                x: 16,
                y: ry + 15.5,
                class: "svg-mono",
                "font-size": 11,
                "font-weight": isSel ? 700 : 500,
                fill: isSel ? "var(--color-text)" : "var(--color-text-muted)"
              },
              req.name
            )
          );

          var g = svgEl("g", {
            class: "ch15-interactive",
            tabindex: "0",
            role: "button",
            "aria-pressed": String(isSel),
            "aria-label":
              req.name +
              " (" +
              req.type +
              "): " +
              req.start +
              " ms to " +
              req.end +
              " ms (" +
              (req.end - req.start) +
              " ms)"
          });

          g.appendChild(
            svgEl("rect", {
              x: x1,
              y: ry,
              width: bw,
              height: rowH,
              rx: 4,
              fill: pal.fill,
              stroke: isSel ? "var(--color-focus)" : pal.stroke,
              "stroke-width": isSel ? 2.2 : 1.4
            })
          );

          g.appendChild(
            svgEl(
              "text",
              {
                x: x1 + bw / 2,
                y: ry + 15.5,
                "text-anchor": "middle",
                class: "svg-mono",
                "font-size": 10,
                "font-weight": 600,
                style: "fill: " + pal.text,
                "pointer-events": "none"
              },
              (req.preloaded ? "preload · " : "") + (req.end - req.start) + " ms"
            )
          );

          var activate = function () {
            state.selectedReqId = req.id;
            renderWaterfall();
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
      }

      var yCursor = 30;
      if (showSeq) {
        drawTrack(
          "A. Sequential Staircase (No Preload)",
          750,
          "danger",
          SEQUENTIAL_REQUESTS,
          yCursor
        );
        yCursor += blockH + 8;
      }
      if (showPre) {
        if (showSeq) {
          svg.appendChild(
            svgEl("line", {
              x1: 12,
              y1: yCursor - 6,
              x2: RIGHT,
              y2: yCursor - 6,
              stroke: "var(--color-border)",
              "stroke-width": 1
            })
          );
        }
        drawTrack(
          "B. With <link rel=\"preload\">",
          550,
          "success",
          PRELOAD_REQUESTS,
          yCursor
        );
      }

      wfSvgWrap.innerHTML = "";
      wfSvgWrap.appendChild(svg);

      /* Update waterfall inspector */
      var allReqs = SEQUENTIAL_REQUESTS.concat(PRELOAD_REQUESTS);
      var activeReq =
        allReqs.find(function (r) {
          return r.id === state.selectedReqId;
        }) || PRELOAD_REQUESTS[2];

      wfDetail.innerHTML = "";
      wfDetail.appendChild(
        el(
          "span",
          { class: "ch15-detail-title" },
          activeReq.name +
            " · " +
            activeReq.start +
            "–" +
            activeReq.end +
            " ms (" +
            (activeReq.end - activeReq.start) +
            " ms)"
        )
      );
      wfDetail.appendChild(
        el(
          "span",
          {
            class:
              "lab-badge " +
              (activeReq.preloaded
                ? "lab-badge--success"
                : activeReq.role === "danger"
                  ? "lab-badge--danger"
                  : "lab-badge--info")
          },
          activeReq.type
        )
      );
      wfDetail.appendChild(el("p", { class: "ch15-detail-note" }, activeReq.note));

      wfBadge.textContent =
        state.waterfallMode === "sequential"
          ? "750 ms critical chain"
          : state.waterfallMode === "preload"
            ? "550 ms with preload (−200 ms)"
            : "750 ms → 550 ms (200 ms saved)";
      wfBadge.className =
        state.waterfallMode === "sequential"
          ? "lab-badge lab-badge--danger"
          : "lab-badge lab-badge--success";
    }

    function renderFlame() {
      var W = 760;
      var H = 224;
      var LEFT = 20;
      var RIGHT = 740;
      var TRACK_W = RIGHT - LEFT;
      var xAt = function (ms) {
        return LEFT + (ms / FLAME_TOTAL_MS) * TRACK_W;
      };

      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-fl-title " + uid + "-fl-desc"
      });
      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-fl-title" },
          "180 millisecond main-thread flame chart showing a long-task call stack"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-fl-desc" },
          "Top-down flame chart of a 180 ms long task exceeding the 50 ms threshold, highlighting onFilterChange, renderProductGrid, measureRowHeights, and a 56 ms getBoundingClientRect forced-layout hotspot."
        )
      );

      /* Time ruler every 30 ms */
      for (var ms = 0; ms <= FLAME_TOTAL_MS; ms += 30) {
        var gx = xAt(ms);
        svg.appendChild(
          svgEl("line", {
            x1: gx,
            y1: 24,
            x2: gx,
            y2: H - 10,
            class: "svg-grid-line"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: gx,
              y: 16,
              "text-anchor": ms === FLAME_TOTAL_MS ? "end" : ms === 0 ? "start" : "middle",
              class: "svg-mono svg-muted",
              "font-size": 10
            },
            ms + " ms"
          )
        );
      }

      /* 16.67 ms 60fps frame budget ticks along top strip */
      for (var f = 1; f * FRAME_BUDGET_MS < FLAME_TOTAL_MS; f++) {
        var fx = xAt(f * FRAME_BUDGET_MS);
        svg.appendChild(
          svgEl("line", {
            x1: fx,
            y1: 24,
            x2: fx,
            y2: 31,
            stroke: "var(--color-border-strong)",
            "stroke-width": 1
          })
        );
      }

      /* 50 ms Long Task threshold vertical marker */
      var x50 = xAt(LONG_TASK_THRESHOLD_MS);
      svg.appendChild(
        svgEl("line", {
          x1: x50,
          y1: 24,
          x2: x50,
          y2: H - 10,
          stroke: "var(--color-danger)",
          "stroke-width": 1.5,
          "stroke-dasharray": "4 3"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: x50 + 5,
            y: 35,
            class: "svg-mono",
            "font-size": 9.5,
            "font-weight": 700,
            style: "fill: var(--color-danger)"
          },
          "50 ms Long-Task threshold (+130 ms blocking)"
        )
      );

      /* Highlighted ancestor path */
      var highlightSet = getAncestorsAndSelf(state.selectedFrameId);
      var rowH = 29;
      var rowGap = 5;
      var startY = 44;

      FLAME_FRAMES.forEach(function (frame) {
        var x1 = xAt(frame.start);
        var x2 = xAt(frame.end);
        var bw = Math.max(8, x2 - x1);
        var ry = startY + frame.depth * (rowH + rowGap);
        var dur = frame.end - frame.start;
        var pal = rolePalette(frame.role);
        var isSel = state.selectedFrameId === frame.id;
        var inPath = Boolean(highlightSet[frame.id]);

        var g = svgEl("g", {
          class: "ch15-interactive",
          tabindex: "0",
          role: "button",
          "aria-pressed": String(isSel),
          "aria-label":
            frame.label +
            ", total " +
            dur +
            " ms, self " +
            frame.selfMs +
            " ms (" +
            frame.start +
            " to " +
            frame.end +
            " ms)",
          opacity: inPath ? "1" : "0.6"
        });

        g.appendChild(
          svgEl("rect", {
            x: x1,
            y: ry,
            width: bw,
            height: rowH,
            rx: 4,
            fill: pal.fill,
            stroke: isSel ? "var(--color-focus)" : pal.stroke,
            "stroke-width": isSel ? 2.4 : 1.3
          })
        );

        /* Clip-safe text display based on bar width */
        var textStr =
          bw >= 150
            ? frame.label + " · " + dur + " ms"
            : bw >= 92
              ? frame.label
              : dur + "ms";

        g.appendChild(
          svgEl(
            "text",
            {
              x: x1 + bw / 2,
              y: ry + 18.5,
              "text-anchor": "middle",
              class: "svg-mono",
              "font-size": 10.5,
              "font-weight": isSel ? 700 : 600,
              style: "fill: " + pal.text,
              "pointer-events": "none"
            },
            textStr
          )
        );

        var activate = function () {
          state.selectedFrameId = frame.id;
          renderFlame();
          renderReadouts();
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

      flameSvgWrap.innerHTML = "";
      flameSvgWrap.appendChild(svg);

      /* Sync quick-jump buttons */
      Object.keys(flameFocusBtns).forEach(function (id) {
        flameFocusBtns[id].setAttribute(
          "aria-pressed",
          String(state.selectedFrameId === id)
        );
      });

      /* Flame detail inspector */
      var activeFrame =
        FLAME_FRAMES.find(function (f) {
          return f.id === state.selectedFrameId;
        }) || FLAME_FRAMES[0];
      var totalDur = activeFrame.end - activeFrame.start;
      var pctOfTask = ((totalDur / FLAME_TOTAL_MS) * 100).toFixed(1);

      flameDetail.innerHTML = "";
      flameDetail.appendChild(
        el(
          "span",
          { class: "ch15-detail-title" },
          activeFrame.label +
            " · Total " +
            totalDur +
            " ms (" +
            pctOfTask +
            "%) · Self " +
            activeFrame.selfMs +
            " ms"
        )
      );
      flameDetail.appendChild(
        el(
          "span",
          {
            class:
              "lab-badge " +
              (activeFrame.role === "danger"
                ? "lab-badge--danger"
                : activeFrame.role === "warning"
                  ? "lab-badge--warning"
                  : "lab-badge--info")
          },
          "Depth " + activeFrame.depth
        )
      );
      flameDetail.appendChild(
        el("p", { class: "ch15-detail-note" }, activeFrame.note)
      );
    }

    function renderReadouts() {
      var activeFrame =
        FLAME_FRAMES.find(function (f) {
          return f.id === state.selectedFrameId;
        }) || FLAME_FRAMES[0];
      var blockingTime = FLAME_TOTAL_MS - LONG_TASK_THRESHOLD_MS; /* 130 ms */
      var droppedFrames = Math.floor(FLAME_TOTAL_MS / FRAME_BUDGET_MS); /* 10 */

      host.readouts.innerHTML = "";
      var cards = [
        {
          label: "Sequential Staircase",
          value: "750 ms"
        },
        {
          label: "With Preload Hint",
          value: "550 ms (−200 ms)"
        },
        {
          label: "Long Task Blocking",
          value: FLAME_TOTAL_MS + " ms (TBT +" + blockingTime + " ms)"
        },
        {
          label: "Selected Frame Self",
          value: activeFrame.selfMs + " ms · " + droppedFrames + "+ frames missed"
        }
      ];

      cards.forEach(function (card) {
        var box = el("div", { class: "lab-readout" });
        box.appendChild(el("span", { class: "lab-readout-label" }, card.label));
        box.appendChild(el("span", { class: "lab-readout-value" }, card.value));
        host.readouts.appendChild(box);
      });
    }

    function syncWaterfallButtons() {
      Object.keys(wfButtons).forEach(function (id) {
        wfButtons[id].setAttribute(
          "aria-pressed",
          String(state.waterfallMode === id)
        );
      });
    }

    function render() {
      syncWaterfallButtons();
      renderWaterfall();
      renderFlame();
      renderReadouts();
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
