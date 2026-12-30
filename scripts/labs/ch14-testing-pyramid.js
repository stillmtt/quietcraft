/* ==========================================================================
   The Quiet Craft — Chapter 14 Interactive Lab
   Testing Pyramid Time Budget + Flaky-Test Probability Calculator (0.99^N)
   Mounts into [data-lab="ch14-testing-pyramid"]
   Zero external dependencies; respects Light / Night / Sepia CSS variables
   and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch14-testing-pyramid";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var LAYERS = [
    {
      id: "e2e",
      name: "End-to-End (E2E)",
      shortName: "E2E",
      count: 15,
      perTestLabel: "20 s / test",
      totalSec: 300,
      totalLabel: "300 s (5m 00s)",
      role: "danger",
      detail:
        "Full browser automation across real routes, network, and storage. High confidence per test, but 15 tests consume 87.6% of the entire 342.5 s CI budget."
    },
    {
      id: "integration",
      name: "Integration",
      shortName: "Integration",
      count: 80,
      perTestLabel: "500 ms / test",
      totalSec: 40,
      totalLabel: "40 s",
      role: "info",
      detail:
        "Mounted component trees with mocked network boundaries. Verifies DOM wiring, focus flow, and state transitions in 40 s across 80 tests."
    },
    {
      id: "unit",
      name: "Unit",
      shortName: "Unit",
      count: 500,
      perTestLabel: "5 ms / test",
      totalSec: 2.5,
      totalLabel: "2.5 s",
      role: "success",
      detail:
        "Pure functions, reducers, formatters, and edge-case math. 500 unit tests account for 84.0% of the suite yet finish in 2.5 s (0.7% of CI time)."
    }
  ];

  var TOTAL_TESTS = 595;
  var TOTAL_SECONDS = 342.5;

  var PASS_RATES = [
    { value: 0.99, label: "99.0% (0.99)" },
    { value: 0.995, label: "99.5% (0.995)" },
    { value: 0.999, label: "99.9% (0.999)" },
    { value: 0.98, label: "98.0% (0.98)" },
    { value: 0.95, label: "95.0% (0.95)" }
  ];

  var N_PRESETS = [
    { n: 15, label: "15 (E2E)" },
    { n: 50, label: "50" },
    { n: 80, label: "80 (Int.)" },
    { n: 100, label: "100" },
    { n: 500, label: "500 (Unit)" }
  ];

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      '.ch14-section + .ch14-section { margin-block-start: var(--space-5); padding-block-start: var(--space-5); border-block-start: var(--border-thin) solid var(--color-border); }',
      '.ch14-subhead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); margin-block-end: var(--space-3); }',
      '.ch14-subhead-title { margin: 0; font-family: var(--font-ui); font-size: var(--text-xs); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--color-text-muted); }',
      '.ch14-tier { cursor: pointer; transition: opacity var(--duration-fast) var(--ease-standard); }',
      '.ch14-tier:hover { opacity: 0.88; }',
      '.ch14-tier:focus-visible { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: 2px; }',
      '.ch14-note { margin-block-start: var(--space-3); padding-block: var(--space-3); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-inline-start: 3px solid var(--color-accent); border-radius: var(--radius-sm); font-size: var(--text-xs); line-height: var(--leading-normal); color: var(--color-text-muted); }',
      '.ch14-note strong { color: var(--color-text); }',
      '.ch14-calc-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--space-4); margin-block-end: var(--space-4); align-items: end; }',
      '.ch14-presets { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-block-start: var(--space-2); }',
      '.ch14-presets .lab-btn { min-block-size: 1.75rem; padding-block: 0.2rem; padding-inline: var(--space-2); }',
      '.ch14-runs-strip { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-block-start: var(--space-3); font-size: var(--text-xs); color: var(--color-text-muted); }',
      '.ch14-pips { display: inline-flex; gap: 4px; align-items: center; }',
      '.ch14-pip { inline-size: 0.875rem; block-size: 0.875rem; border-radius: 3px; border: 1px solid var(--color-border-strong); }',
      '.ch14-pip--pass { background-color: var(--color-success-soft); border-color: var(--color-success); }',
      '.ch14-pip--fail { background-color: var(--color-danger-soft); border-color: var(--color-danger); }',
      '@media (prefers-reduced-motion: reduce) { .ch14-tier { transition: none; } }'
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

  function roleColors(role) {
    if (role === "danger") {
      return {
        fill: "var(--color-danger-soft)",
        stroke: "var(--color-danger)",
        text: "var(--color-danger)"
      };
    }
    if (role === "info") {
      return {
        fill: "var(--color-info-soft)",
        stroke: "var(--color-info)",
        text: "var(--color-info)"
      };
    }
    return {
      fill: "var(--color-success-soft)",
      stroke: "var(--color-success)",
      text: "var(--color-success)"
    };
  }

  function prepareHost(slot) {
    var existingMount = slot.querySelector("[data-lab-mount]");
    var readoutsWrap = el("div", { class: "lab-readouts", "aria-live": "polite" });
    var stageEl;

    if (existingMount && existingMount.classList.contains("lab-stage")) {
      existingMount.innerHTML = "";
      stageEl = existingMount;
      if (stageEl.nextSibling) {
        slot.insertBefore(readoutsWrap, stageEl.nextSibling);
      } else {
        slot.appendChild(readoutsWrap);
      }
    } else if (existingMount) {
      existingMount.innerHTML = "";
      stageEl = el("div", { class: "lab-stage" });
      existingMount.appendChild(stageEl);
      existingMount.appendChild(readoutsWrap);
    } else {
      var existingCaption = slot.querySelector("figcaption");
      slot.innerHTML = "";
      var header = el("div", { class: "lab-header" });
      header.appendChild(
        el("h3", { class: "lab-title" }, "Testing Pyramid Time Budget & Flaky-Test Decay")
      );
      header.appendChild(el("span", { class: "lab-tag" }, "Interactive Lab"));
      stageEl = el("div", { class: "lab-stage" });
      slot.appendChild(header);
      slot.appendChild(stageEl);
      slot.appendChild(readoutsWrap);
      if (existingCaption) {
        slot.appendChild(existingCaption);
      } else {
        slot.appendChild(
          el(
            "figcaption",
            null,
            "Compare test count against CI execution time (500 unit in 2.5 s, 80 integration in 40 s, 15 E2E in 300 s) and explore how per-test flakiness compounds via p^N."
          )
        );
      }
    }

    return {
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
    var uid = "ch14-" + Math.random().toString(36).slice(2, 8);

    var state = {
      selectedLayerId: "e2e",
      n: 100,
      passRate: 0.99
    };

    /* --- Section 1: Pyramid + Time Budget --- */
    var pyramidSec = el("section", { class: "ch14-section" });
    var pyramidHead = el("div", { class: "ch14-subhead" });
    pyramidHead.appendChild(
      el("h4", { class: "ch14-subhead-title" }, "Part 1 · Testing Pyramid vs. CI Time Budget")
    );
    pyramidHead.appendChild(
      el("span", { class: "lab-badge" }, "595 tests · 342.5 s total")
    );
    pyramidSec.appendChild(pyramidHead);

    var pyramidSvgWrap = el("div");
    var pyramidNote = el("div", { class: "ch14-note", "aria-live": "polite" });
    pyramidSec.appendChild(pyramidSvgWrap);
    pyramidSec.appendChild(pyramidNote);

    /* --- Section 2: Flaky-Test Calculator --- */
    var flakySec = el("section", { class: "ch14-section" });
    var flakyHead = el("div", { class: "ch14-subhead" });
    flakyHead.appendChild(
      el("h4", { class: "ch14-subhead-title" }, "Part 2 · Compounding Flaky-Test Calculator (p^N)")
    );
    var flakyBadge = el("span", { class: "lab-badge" });
    flakyHead.appendChild(flakyBadge);
    flakySec.appendChild(flakyHead);

    var calcControls = el("div", { class: "ch14-calc-controls" });

    /* Slider for N */
    var nGroup = el("div", { class: "lab-control-group" });
    var nInputId = uid + "-n-slider";
    var nLabelRow = el("label", { class: "lab-label", for: nInputId });
    nLabelRow.appendChild(document.createTextNode("Test Suite Size (N)"));
    var nValueOut = el("span", { class: "svg-mono" }, String(state.n));
    nLabelRow.appendChild(nValueOut);
    nGroup.appendChild(nLabelRow);

    var nSlider = el("input", {
      id: nInputId,
      type: "range",
      class: "lab-slider",
      min: "1",
      max: "500",
      step: "1",
      value: String(state.n)
    });
    nSlider.addEventListener("input", function () {
      state.n = parseInt(nSlider.value, 10) || 1;
      renderFlaky();
    });
    nGroup.appendChild(nSlider);

    var presetsRow = el("div", {
      class: "ch14-presets",
      role: "group",
      "aria-label": "Test count presets"
    });
    var presetBtns = [];
    N_PRESETS.forEach(function (preset) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn",
          "aria-pressed": String(state.n === preset.n)
        },
        preset.label
      );
      btn.addEventListener("click", function () {
        state.n = preset.n;
        nSlider.value = String(preset.n);
        renderFlaky();
      });
      presetBtns.push({ n: preset.n, btn: btn });
      presetsRow.appendChild(btn);
    });
    nGroup.appendChild(presetsRow);

    /* Selector for per-test pass probability p */
    var pGroup = el("div", { class: "lab-control-group" });
    var pSelectId = uid + "-p-select";
    pGroup.appendChild(
      el("label", { class: "lab-label", for: pSelectId }, "Single-Test Pass Rate (p)")
    );
    var pSelect = el("select", {
      id: pSelectId,
      class: "lab-select"
    });
    PASS_RATES.forEach(function (rate) {
      var opt = el("option", { value: String(rate.value) }, rate.label);
      if (rate.value === state.passRate) {
        opt.selected = true;
      }
      pSelect.appendChild(opt);
    });
    pSelect.addEventListener("change", function () {
      state.passRate = parseFloat(pSelect.value) || 0.99;
      renderFlaky();
    });
    pGroup.appendChild(pSelect);

    calcControls.appendChild(nGroup);
    calcControls.appendChild(pGroup);
    flakySec.appendChild(calcControls);

    var curveSvgWrap = el("div");
    var runsStrip = el("div", { class: "ch14-runs-strip" });
    flakySec.appendChild(curveSvgWrap);
    flakySec.appendChild(runsStrip);

    host.stage.appendChild(pyramidSec);
    host.stage.appendChild(flakySec);

    function renderPyramid() {
      var W = 760;
      var H = 264;
      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-pyr-title " + uid + "-pyr-desc"
      });

      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-pyr-title" },
          "Testing pyramid comparing test counts against CI execution time"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-pyr-desc" },
          "Three-tier pyramid showing 15 E2E tests taking 300 seconds, 80 integration tests taking 40 seconds, and 500 unit tests taking 2.5 seconds."
        )
      );

      /* Column headings */
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 170,
            y: 20,
            "text-anchor": "middle",
            class: "svg-muted",
            "font-size": 11,
            "font-weight": 700
          },
          "TEST VOLUME (595 TOTAL)"
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 540,
            y: 20,
            "text-anchor": "middle",
            class: "svg-muted",
            "font-size": 11,
            "font-weight": 700
          },
          "CI EXECUTION TIME BUDGET (342.5 s TOTAL)"
        )
      );

      /* Vertical grid lines for the right time-bar chart (0s to 300s) */
      var BAR_X = 390;
      var BAR_MAX_W = 310;
      [0, 100, 200, 300].forEach(function (sec) {
        var gx = BAR_X + (sec / 300) * BAR_MAX_W;
        svg.appendChild(
          svgEl("line", {
            x1: gx,
            y1: 32,
            x2: gx,
            y2: 236,
            class: "svg-grid-line"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: gx,
              y: 252,
              "text-anchor": sec === 300 ? "end" : sec === 0 ? "start" : "middle",
              class: "svg-mono svg-muted",
              "font-size": 10
            },
            sec + " s"
          )
        );
      });

      /* Geometry for 3 stacked trapezoids centered at x = 176 */
      var cx = 176;
      var tiersGeo = [
        { id: "e2e", y1: 36, y2: 96, topW: 56, botW: 152 },
        { id: "integration", y1: 102, y2: 162, topW: 158, botW: 242 },
        { id: "unit", y1: 168, y2: 228, topW: 248, botW: 326 }
      ];

      tiersGeo.forEach(function (geo, idx) {
        var layer = LAYERS[idx];
        var colors = roleColors(layer.role);
        var isSelected = state.selectedLayerId === layer.id;
        var midY = (geo.y1 + geo.y2) / 2;
        var timePct = ((layer.totalSec / TOTAL_SECONDS) * 100).toFixed(1);
        var countPct = ((layer.count / TOTAL_TESTS) * 100).toFixed(1);
        var barW = Math.max(5, (layer.totalSec / 300) * BAR_MAX_W);

        var pts = [
          cx - geo.topW / 2 + "," + geo.y1,
          cx + geo.topW / 2 + "," + geo.y1,
          cx + geo.botW / 2 + "," + geo.y2,
          cx - geo.botW / 2 + "," + geo.y2
        ].join(" ");

        var g = svgEl("g", {
          class: "ch14-tier",
          tabindex: "0",
          role: "button",
          "aria-pressed": String(isSelected),
          "aria-label":
            layer.name +
            ": " +
            layer.count +
            " tests (" +
            countPct +
            "% of suite), " +
            layer.totalLabel +
            " (" +
            timePct +
            "% of CI time)"
        });

        /* Connecting guide line between pyramid tier and time bar */
        g.appendChild(
          svgEl("line", {
            x1: cx + geo.botW / 2 - 4,
            y1: midY,
            x2: BAR_X - 8,
            y2: midY,
            class: "svg-edge svg-edge--dashed",
            "stroke-opacity": isSelected ? "0.9" : "0.35"
          })
        );

        /* Pyramid polygon */
        g.appendChild(
          svgEl("polygon", {
            points: pts,
            fill: colors.fill,
            stroke: isSelected ? "var(--color-focus)" : colors.stroke,
            "stroke-width": isSelected ? 2.4 : 1.5,
            "stroke-linejoin": "round"
          })
        );

        /* Text inside pyramid tier */
        g.appendChild(
          svgEl(
            "text",
            {
              x: cx,
              y: midY - 3,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 700,
              style: "fill: " + colors.text
            },
            layer.count + " " + layer.shortName
          )
        );
        g.appendChild(
          svgEl(
            "text",
            {
              x: cx,
              y: midY + 13,
              "text-anchor": "middle",
              class: "svg-mono svg-muted",
              "font-size": 9.8
            },
            (layer.id === "e2e" ? "20s" : layer.perTestLabel) + " · " + countPct + "%"
          )
        );

        /* Time budget bar on right */
        g.appendChild(
          svgEl("rect", {
            x: BAR_X,
            y: midY - 16,
            width: barW,
            height: 32,
            rx: 4,
            fill: colors.fill,
            stroke: isSelected ? "var(--color-focus)" : colors.stroke,
            "stroke-width": isSelected ? 2.2 : 1.4
          })
        );

        /* Bar label placed inside for wide E2E bar, outside for narrow bars */
        var labelInside = barW >= 145;
        g.appendChild(
          svgEl(
            "text",
            {
              x: labelInside ? BAR_X + 10 : BAR_X + barW + 10,
              y: midY + 4,
              "text-anchor": "start",
              class: "svg-mono",
              "font-size": 11.5,
              "font-weight": 700,
              style: "fill: " + colors.text
            },
            layer.totalLabel + " (" + timePct + "%)"
          )
        );

        var activate = function () {
          state.selectedLayerId = layer.id;
          renderPyramid();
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

      pyramidSvgWrap.innerHTML = "";
      pyramidSvgWrap.appendChild(svg);

      var activeLayer =
        LAYERS.find(function (l) {
          return l.id === state.selectedLayerId;
        }) || LAYERS[0];
      pyramidNote.innerHTML = "";
      pyramidNote.appendChild(
        el(
          "strong",
          null,
          activeLayer.name +
            " — " +
            activeLayer.count +
            " tests in " +
            activeLayer.totalLabel +
            ": "
        )
      );
      pyramidNote.appendChild(document.createTextNode(activeLayer.detail));
    }

    function renderFlaky() {
      var n = state.n;
      var p = state.passRate;
      var passProb = Math.pow(p, n);
      var passPct = passProb * 100;
      var failPct = (1 - passProb) * 100;
      var expectedRuns = passProb > 0.0001 ? 1 / passProb : Infinity;

      nValueOut.textContent = n + (n === 1 ? " test" : " tests");
      presetBtns.forEach(function (item) {
        item.btn.setAttribute("aria-pressed", String(item.n === n));
      });

      var toneClass =
        passPct >= 80
          ? "lab-badge lab-badge--success"
          : passPct >= 50
            ? "lab-badge lab-badge--warning"
            : "lab-badge lab-badge--danger";
      flakyBadge.className = toneClass;
      flakyBadge.textContent =
        p + "^" + n + " = " + (passPct < 0.1 ? passPct.toFixed(2) : passPct.toFixed(1)) + "% pass";

      /* Inline SVG decay curve */
      var W = 760;
      var H = 205;
      var PAD_L = 54;
      var PAD_R = 24;
      var PAD_T = 22;
      var PAD_B = 34;
      var PLOT_W = W - PAD_L - PAD_R;
      var PLOT_H = H - PAD_T - PAD_B;
      var MAX_X = 500;

      var xAt = function (xVal) {
        return PAD_L + (xVal / MAX_X) * PLOT_W;
      };
      var yAt = function (prob) {
        return PAD_T + (1 - prob) * PLOT_H;
      };

      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-curve-title " + uid + "-curve-desc"
      });
      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-curve-title" },
          "Suite pass probability decay curve for p to the power of N"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-curve-desc" },
          "Exponential decay curve plotting suite pass probability from 1 to 500 tests at per-test reliability " +
            (p * 100).toFixed(1) +
            "%. Currently N=" +
            n +
            " yields " +
            passPct.toFixed(1) +
            "%."
        )
      );

      /* Horizontal grid lines (0%, 25%, 50%, 75%, 100%) */
      [0, 0.25, 0.5, 0.75, 1].forEach(function (val) {
        var y = yAt(val);
        svg.appendChild(
          svgEl("line", {
            x1: PAD_L,
            y1: y,
            x2: W - PAD_R,
            y2: y,
            class: val === 0.5 ? "svg-edge svg-edge--dashed" : "svg-grid-line",
            "stroke-opacity": val === 0.5 ? "0.45" : null
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: PAD_L - 8,
              y: y + 3.5,
              "text-anchor": "end",
              class: "svg-mono svg-muted",
              "font-size": 10
            },
            Math.round(val * 100) + "%"
          )
        );
      });

      /* 50% coin-flip annotation */
      svg.appendChild(
        svgEl(
          "text",
          {
            x: W - PAD_R - 4,
            y: yAt(0.5) - 5,
            "text-anchor": "end",
            class: "svg-mono svg-muted",
            "font-size": 9.5
          },
          "50% coin-flip line"
        )
      );

      /* X-axis ticks */
      [0, 100, 200, 300, 400, 500].forEach(function (tick) {
        var x = xAt(tick);
        svg.appendChild(
          svgEl("line", {
            x1: x,
            y1: PAD_T,
            x2: x,
            y2: PAD_T + PLOT_H,
            class: "svg-grid-line"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: x,
              y: H - 12,
              "text-anchor": tick === 500 ? "end" : tick === 0 ? "start" : "middle",
              class: "svg-mono svg-muted",
              "font-size": 10
            },
            "N=" + tick
          )
        );
      });

      /* Build path points */
      var curvePts = [];
      for (var step = 0; step <= 100; step++) {
        var xv = (step / 100) * MAX_X;
        var yv = Math.pow(p, xv);
        curvePts.push(
          (step === 0 ? "M " : "L ") +
            xAt(xv).toFixed(1) +
            " " +
            yAt(yv).toFixed(1)
        );
      }
      var lineD = curvePts.join(" ");
      var areaD =
        lineD +
        " L " +
        xAt(MAX_X).toFixed(1) +
        " " +
        yAt(0).toFixed(1) +
        " L " +
        xAt(0).toFixed(1) +
        " " +
        yAt(0).toFixed(1) +
        " Z";

      svg.appendChild(
        svgEl("path", {
          d: areaD,
          fill: "var(--color-accent-soft)",
          stroke: "none"
        })
      );
      svg.appendChild(
        svgEl("path", {
          d: lineD,
          fill: "none",
          stroke: "var(--color-accent)",
          "stroke-width": 2.2
        })
      );

      /* Active N crosshair & dot */
      var curX = xAt(n);
      var curY = yAt(passProb);
      var markerColor =
        passPct >= 80
          ? "var(--color-success)"
          : passPct >= 50
            ? "var(--color-warning)"
            : "var(--color-danger)";

      svg.appendChild(
        svgEl("line", {
          x1: curX,
          y1: PAD_T,
          x2: curX,
          y2: PAD_T + PLOT_H,
          stroke: markerColor,
          "stroke-width": 1.4,
          "stroke-dasharray": "4 3"
        })
      );
      svg.appendChild(
        svgEl("circle", {
          cx: curX,
          cy: curY,
          r: 5.5,
          fill: "var(--color-surface-elevated)",
          stroke: markerColor,
          "stroke-width": 2.5
        })
      );

      /* Callout pill near active point */
      var calloutW = 148;
      var calloutH = 24;
      var placeLeft = curX + calloutW + 14 > W - PAD_R;
      var boxX = placeLeft ? curX - calloutW - 10 : curX + 10;
      var boxY = Math.max(PAD_T + 2, Math.min(PAD_T + PLOT_H - calloutH - 2, curY - 12));
      svg.appendChild(
        svgEl("rect", {
          x: boxX,
          y: boxY,
          width: calloutW,
          height: calloutH,
          rx: 4,
          fill: "var(--color-surface-elevated)",
          stroke: markerColor,
          "stroke-width": 1.4
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: boxX + calloutW / 2,
            y: boxY + 15.5,
            "text-anchor": "middle",
            class: "svg-mono",
            "font-size": 10.5,
            "font-weight": 700,
            style: "fill: " + markerColor
          },
          p + "^" + n + " = " + (passPct < 0.1 ? passPct.toFixed(2) : passPct.toFixed(1)) + "%"
        )
      );

      curveSvgWrap.innerHTML = "";
      curveSvgWrap.appendChild(svg);

      /* Expected outcome across 10 CI runs */
      var expectedGreenOf10 = Math.round(passProb * 10);
      runsStrip.innerHTML = "";
      runsStrip.appendChild(
        el("span", null, "Expected out of 10 CI runs:")
      );
      var pips = el("span", {
        class: "ch14-pips",
        "aria-label":
          expectedGreenOf10 +
          " green builds and " +
          (10 - expectedGreenOf10) +
          " false-failure reruns out of 10"
      });
      for (var i = 0; i < 10; i++) {
        pips.appendChild(
          el("span", {
            class: "ch14-pip " + (i < expectedGreenOf10 ? "ch14-pip--pass" : "ch14-pip--fail"),
            title: i < expectedGreenOf10 ? "Green CI run" : "Spurious flaky failure"
          })
        );
      }
      runsStrip.appendChild(pips);
      runsStrip.appendChild(
        el(
          "span",
          { class: "svg-mono" },
          expectedGreenOf10 + " pass / " + (10 - expectedGreenOf10) + " flake"
        )
      );

      /* Update bottom readouts */
      host.readouts.innerHTML = "";
      var readouts = [
        {
          label: "Pass Formula",
          value: p + "^" + n
        },
        {
          label: "Green Build Chance",
          value: (passPct < 0.1 ? passPct.toFixed(2) : passPct.toFixed(1)) + "%"
        },
        {
          label: "Spurious Failure Chance",
          value: (failPct > 99.9 ? failPct.toFixed(2) : failPct.toFixed(1)) + "%"
        },
        {
          label: "Avg. Runs for 1 Green",
          value:
            expectedRuns === Infinity
              ? "> 10,000 runs"
              : expectedRuns >= 100
                ? Math.round(expectedRuns).toLocaleString("en-US") + " runs"
                : expectedRuns.toFixed(1) + " runs"
        }
      ];

      readouts.forEach(function (card) {
        var box = el("div", { class: "lab-readout" });
        box.appendChild(el("span", { class: "lab-readout-label" }, card.label));
        box.appendChild(el("span", { class: "lab-readout-value" }, card.value));
        host.readouts.appendChild(box);
      });
    }

    renderPyramid();
    renderFlaky();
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
