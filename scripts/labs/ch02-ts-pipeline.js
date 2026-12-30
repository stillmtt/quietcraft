/* ==========================================================================
   The Quiet Craft — Chapter 02 Interactive Lab
   TypeScript-to-JS Stripping Pipeline, Checkout Bug Toggle & 15% Bug-Catch Chart
   Zero-dependency vanilla JS + inline SVG.
   Respects Light / Night / Sepia CSS custom properties and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-ch02-ts-pipeline";

  var MODES = [
    {
      id: "js-bug",
      label: 'JS Bug: "10" + 5 = "105"',
      badgeText: "Runtime Coercion Bug",
      badgeClass: "lab-badge--danger",
      expression: '"10" + 5',
      result: '"105"',
      checkoutDisplay: "$105",
      stageStatus: "Silently shipped to browser",
      inputType: "string",
      tsCodeLines: [
        "function total(price, ship) {",
        "  return price + ship;",
        "}",
        'total("10", 5); // untyped'
      ],
      jsCodeLines: [
        "function total(price, ship) {",
        "  return price + ship;",
        "}",
        'total("10", 5); // -> "105"'
      ],
      checkerNote: "Skipped (plain .js)",
      erasureNote: "Nothing stripped",
      runtimeNote: 'Coerces 5 → "5", charges $105',
      blocked: false
    },
    {
      id: "ts-caught",
      label: 'TS Caught: "10" Rejected',
      badgeText: "Blocked at Compile Time",
      badgeClass: "lab-badge--warning",
      expression: 'total("10", 5)',
      result: "TS2345 Error",
      checkoutDisplay: "Build halted",
      stageStatus: "Caught before bundle emit",
      inputType: "string → number mismatch",
      tsCodeLines: [
        "function total(p: number, s: number) {",
        "  return p + s;",
        "}",
        'total("10", 5); // TS2345 error'
      ],
      jsCodeLines: [
        "// Emit blocked by type error",
        "// Fix input before shipping:",
        "// total(Number(raw), 5)"
      ],
      checkerNote: "TS2345: string ≠ number",
      erasureNote: "Emit halted safely",
      runtimeNote: "Bug never reaches user",
      blocked: true
    },
    {
      id: "ts-fixed",
      label: "TS Fixed: 10 + 5 = 15",
      badgeText: "Type-Safe & Zero Overhead",
      badgeClass: "lab-badge--success",
      expression: "10 + 5",
      result: "15",
      checkoutDisplay: "$15",
      stageStatus: "Types erased, clean JS runs",
      inputType: "number",
      tsCodeLines: [
        "function total(p: number, s: number) {",
        "  return p + s;",
        "}",
        "total(10, 5); // verified"
      ],
      jsCodeLines: [
        "function total(p, s) {",
        "  return p + s;",
        "}",
        "total(10, 5); // -> 15 (0 B)"
      ],
      checkerNote: "Pass: number + number",
      erasureNote: "Strips : number annotations",
      runtimeNote: "Numeric addition → $15",
      blocked: false
    }
  ];

  var BUG_DATA = {
    total: 400,
    caught: 60,
    uncaught: 340,
    caughtPct: 15,
    uncaughtPct: 85
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      '.ch02-lab-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); margin-block-end: var(--space-4); }' +
      '.ch02-svg-group { transition: opacity var(--duration-fast) var(--ease-standard); }' +
      '.ch02-chart-segment { cursor: pointer; }' +
      '.ch02-chart-segment:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }' +
      "@media (prefers-reduced-motion: reduce) {" +
      "  .ch02-svg-group { transition: none; }" +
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
    title.textContent = "TypeScript Stripping Pipeline & Empirical Bug Catch";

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
      'Toggle between the untyped checkout coercion bug ("10" + 5 = "105"), compile-time rejection, and type-safe stripped output (10 + 5 = 15). Below, the empirical 60-of-400 (15%) chart shows where static types help—and why tests still matter.';

    slot.appendChild(header);
    slot.appendChild(mount);
    slot.appendChild(caption);
    return mount;
  }

  function getMode(id) {
    for (var i = 0; i < MODES.length; i += 1) {
      if (MODES[i].id === id) {
        return MODES[i];
      }
    }
    return MODES[0];
  }

  function mountLab(slot) {
    if (slot.getAttribute("data-lab-initialized") === "true") {
      return;
    }
    slot.setAttribute("data-lab-initialized", "true");
    injectStyles();

    var mount = ensureMount(slot);

    var state = {
      modeId: "js-bug",
      selectedBar: "caught" /* "caught" | "uncaught" */
    };

    /* --- Controls Bar --- */
    var topBar = document.createElement("div");
    topBar.className = "ch02-lab-top";

    var controlGroup = document.createElement("div");
    controlGroup.className = "lab-control-group";

    var lbl = document.createElement("div");
    lbl.className = "lab-label";
    lbl.textContent = "Checkout Calculation Scenario";

    var segmented = document.createElement("div");
    segmented.className = "lab-segmented";
    segmented.setAttribute("role", "group");
    segmented.setAttribute("aria-label", "Checkout scenario toggle");

    var modeButtons = [];
    MODES.forEach(function (mode) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lab-btn";
      btn.textContent = mode.label;
      btn.setAttribute("data-mode", mode.id);
      btn.setAttribute("aria-pressed", String(state.modeId === mode.id));
      btn.addEventListener("click", function () {
        state.modeId = mode.id;
        render();
      });
      modeButtons.push(btn);
      segmented.appendChild(btn);
    });

    controlGroup.appendChild(lbl);
    controlGroup.appendChild(segmented);

    var statusBadge = document.createElement("span");
    statusBadge.className = "lab-badge";
    statusBadge.setAttribute("aria-live", "polite");

    topBar.appendChild(controlGroup);
    topBar.appendChild(statusBadge);

    /* --- Inline SVG --- */
    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 720 468",
      role: "img",
      "aria-label":
        "TypeScript to JavaScript type-stripping pipeline diagram, checkout total comparison, and 15 percent bug catch bar chart"
    });

    /* --- Readouts --- */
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

    var exprReadout = createReadout("Evaluation");
    var checkoutReadout = createReadout("Checkout Total");
    var runtimeReadout = createReadout("Type Overhead");
    var studyReadout = createReadout("Empirical Catch Rate");

    mount.appendChild(topBar);
    mount.appendChild(svg);
    mount.appendChild(readouts);

    function drawArrow(parent, x1, y1, x2, y2, color, dashed) {
      parent.appendChild(
        svgEl("line", {
          x1: x1,
          y1: y1,
          x2: x2 - 6,
          y2: y2,
          stroke: color,
          "stroke-width": 1.8,
          "stroke-dasharray": dashed ? "4 3" : null
        })
      );
      parent.appendChild(
        svgEl("polygon", {
          points:
            x2 +
            "," +
            y2 +
            " " +
            (x2 - 8) +
            "," +
            (y2 - 4.5) +
            " " +
            (x2 - 8) +
            "," +
            (y2 + 4.5),
          fill: color
        })
      );
    }

    function renderSvg() {
      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      var mode = getMode(state.modeId);

      /* ==================================================================
         SECTION 1: TypeScript-to-JS Stripping Pipeline (y = 8 .. 290)
         ================================================================== */
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: 8,
          width: 704,
          height: 282,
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
          "PIPELINE: BUILD-TIME TYPE CHECKING & TYPE ERASURE"
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 696,
            y: 30,
            "text-anchor": "end",
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          mode.stageStatus.toUpperCase()
        )
      );

      /* 4 Pipeline Stage Nodes */
      var stageY = 46;
      var stageH = 68;
      var stageW = 148;
      var stageGap = 24;
      var stageStartX = 24;

      var stages = [
        {
          title: mode.id === "js-bug" ? "1. Source (.js)" : "1. Source (.ts)",
          sub: mode.id === "js-bug" ? "Untyped inputs" : "Annotated types",
          boxClass: "svg-box--info"
        },
        {
          title: "2. Type Checker",
          sub: mode.checkerNote,
          boxClass:
            mode.id === "js-bug"
              ? "svg-box"
              : mode.blocked
                ? "svg-box--danger"
                : "svg-box--success"
        },
        {
          title: "3. Strip Types",
          sub: mode.erasureNote,
          boxClass: mode.blocked ? "svg-box" : "svg-box--accent"
        },
        {
          title: "4. Browser JS",
          sub: mode.runtimeNote,
          boxClass:
            mode.id === "js-bug"
              ? "svg-box--danger"
              : mode.blocked
                ? "svg-box"
                : "svg-box--success"
        }
      ];

      stages.forEach(function (st, idx) {
        var sx = stageStartX + idx * (stageW + stageGap);
        var faded = mode.blocked && idx >= 2;
        var g = svgEl("g", {
          class: "ch02-svg-group",
          opacity: faded ? 0.45 : 1
        });

        g.appendChild(
          svgEl("rect", {
            x: sx,
            y: stageY,
            width: stageW,
            height: stageH,
            rx: 8,
            class: st.boxClass,
            "stroke-dasharray":
              (mode.id === "js-bug" && idx === 1) || faded ? "4 3" : null
          })
        );

        g.appendChild(
          svgEl(
            "text",
            {
              x: sx + stageW / 2,
              y: stageY + 27,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 700
            },
            st.title
          )
        );

        g.appendChild(
          svgEl(
            "text",
            {
              x: sx + stageW / 2,
              y: stageY + 47,
              "text-anchor": "middle",
              "font-size": 10,
              class: "svg-muted"
            },
            st.sub
          )
        );

        svg.appendChild(g);

        /* Connectors between stages */
        if (idx < stages.length - 1) {
          var ax1 = sx + stageW + 3;
          var ax2 = sx + stageW + stageGap - 3;
          var ay = stageY + stageH / 2;
          var isBlockedArrow = mode.blocked && idx >= 1;
          var arrowColor = isBlockedArrow
            ? "var(--color-danger)"
            : mode.id === "ts-fixed"
              ? "var(--color-success)"
              : "var(--color-diagram-stroke)";
          drawArrow(svg, ax1, ay, ax2, ay, arrowColor, isBlockedArrow);

          if (mode.blocked && idx === 1) {
            /* Stop X mark on blocked arrow */
            var mx = (ax1 + ax2) / 2;
            svg.appendChild(
              svgEl("circle", {
                cx: mx,
                cy: ay,
                r: 8,
                fill: "var(--color-surface)",
                stroke: "var(--color-danger)",
                "stroke-width": 1.6
              })
            );
            svg.appendChild(
              svgEl("path", {
                d:
                  "M " +
                  (mx - 3.5) +
                  " " +
                  (ay - 3.5) +
                  " L " +
                  (mx + 3.5) +
                  " " +
                  (ay + 3.5) +
                  " M " +
                  (mx + 3.5) +
                  " " +
                  (ay - 3.5) +
                  " L " +
                  (mx - 3.5) +
                  " " +
                  (ay + 3.5),
                stroke: "var(--color-danger)",
                "stroke-width": 1.6,
                "stroke-linecap": "round"
              })
            );
          }
        }
      });

      /* Code comparison boxes + Checkout Receipt Card (y = 132 .. 274) */
      var codeY = 132;
      var codeH = 142;

      /* Left box: Authoring Code */
      svg.appendChild(
        svgEl("rect", {
          x: 24,
          y: codeY,
          width: 248,
          height: codeH,
          rx: 7,
          fill: "var(--color-code-bg)",
          stroke: "var(--color-border-strong)",
          "stroke-width": 1
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 36,
            y: codeY + 20,
            "font-size": 10,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          mode.id === "js-bug" ? "INPUT: checkout.js" : "INPUT: checkout.ts"
        )
      );
      mode.tsCodeLines.forEach(function (line, i) {
        var isErrLine = mode.blocked && i === 3;
        var t = svgEl(
          "text",
          {
            x: 34,
            y: codeY + 44 + i * 20,
            "font-size": 9.5,
            class: "svg-mono"
          },
          line
        );
        if (isErrLine) {
          t.style.fill = "var(--color-danger)";
          t.setAttribute("font-weight", "600");
        }
        svg.appendChild(t);
      });

      /* Highlight stripped annotations badge in TS fixed mode */
      if (mode.id === "ts-fixed") {
        svg.appendChild(
          svgEl("rect", {
            x: 36,
            y: codeY + 114,
            width: 224,
            height: 20,
            rx: 4,
            fill: "var(--color-accent-soft)"
          })
        );
        var stripTxt = svgEl(
          "text",
          {
            x: 148,
            y: codeY + 128,
            "text-anchor": "middle",
            "font-size": 9.5,
            "font-weight": 600,
            class: "svg-mono"
          },
          "Stripped: : number (0 bytes in JS)"
        );
        stripTxt.style.fill = "var(--color-accent)";
        svg.appendChild(stripTxt);
      }

      /* Middle box: Emitted JS */
      svg.appendChild(
        svgEl("rect", {
          x: 288,
          y: codeY,
          width: 236,
          height: codeH,
          rx: 7,
          fill: "var(--color-code-bg)",
          stroke: mode.blocked
            ? "var(--color-danger)"
            : "var(--color-border-strong)",
          "stroke-width": 1,
          "stroke-dasharray": mode.blocked ? "4 3" : null
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 300,
            y: codeY + 20,
            "font-size": 10,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          "EMITTED: checkout.js"
        )
      );
      mode.jsCodeLines.forEach(function (line, i) {
        var t = svgEl(
          "text",
          {
            x: 298,
            y: codeY + 44 + i * 20,
            "font-size": 9.5,
            class: "svg-mono"
          },
          line
        );
        if (mode.blocked) {
          t.style.fill = "var(--color-text-muted)";
        } else if (mode.id === "js-bug" && i === 3) {
          t.style.fill = "var(--color-danger)";
          t.setAttribute("font-weight", "600");
        } else if (mode.id === "ts-fixed" && i === 3) {
          t.style.fill = "var(--color-success)";
          t.setAttribute("font-weight", "600");
        }
        svg.appendChild(t);
      });

      /* Right box: Live Checkout Result Card */
      var cardX = 540;
      var cardW = 156;
      var cardBoxClass =
        mode.id === "js-bug"
          ? "svg-box--danger"
          : mode.blocked
            ? "svg-box--warning"
            : "svg-box--success";

      svg.appendChild(
        svgEl("rect", {
          x: cardX,
          y: codeY,
          width: cardW,
          height: codeH,
          rx: 8,
          class: cardBoxClass
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cardX + cardW / 2,
            y: codeY + 22,
            "text-anchor": "middle",
            "font-size": 10,
            "font-weight": 700,
            class: "svg-muted svg-mono"
          },
          "CHECKOUT TOTAL"
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cardX + cardW / 2,
            y: codeY + 44,
            "text-anchor": "middle",
            "font-size": 11,
            class: "svg-mono"
          },
          mode.expression
        )
      );

      var bigTotal = svgEl(
        "text",
        {
          x: cardX + cardW / 2,
          y: codeY + 86,
          "text-anchor": "middle",
          "font-size": mode.blocked ? 18 : 28,
          "font-weight": 700,
          class: "svg-mono"
        },
        mode.checkoutDisplay
      );
      bigTotal.style.fill =
        mode.id === "js-bug"
          ? "var(--color-danger)"
          : mode.blocked
            ? "var(--color-warning)"
            : "var(--color-success)";
      svg.appendChild(bigTotal);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cardX + cardW / 2,
            y: codeY + 112,
            "text-anchor": "middle",
            "font-size": 10,
            class: "svg-mono"
          },
          mode.id === "js-bug"
            ? "Expected $15 (+$90 bug)"
            : mode.blocked
              ? "Zero bad deploys"
              : "Exact numeric sum"
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cardX + cardW / 2,
            y: codeY + 130,
            "text-anchor": "middle",
            "font-size": 9.5,
            class: "svg-muted svg-mono"
          },
          "Result: " + mode.result
        )
      );

      /* ==================================================================
         SECTION 2: 15% Bug-Catch Empirical Bar Chart (60 of 400 bugs)
         ================================================================== */
      var chartY = 304;
      svg.appendChild(
        svgEl("rect", {
          x: 8,
          y: chartY,
          width: 704,
          height: 156,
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
            y: chartY + 24,
            "font-size": 11,
            "font-weight": 600,
            class: "svg-muted svg-mono"
          },
          "EMPIRICAL STUDY (400 PUBLIC JS BUGS): STATIC TYPE DETECTION SHARE"
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 696,
            y: chartY + 24,
            "text-anchor": "end",
            "font-size": 11,
            "font-weight": 700,
            class: "svg-mono"
          },
          "60 / 400 = 15%"
        )
      );

      var barX = 24;
      var barY = chartY + 46;
      var barTotalW = 672;
      var barH = 42;
      var caughtW = Math.round((BUG_DATA.caught / BUG_DATA.total) * barTotalW); /* 101px */
      var uncaughtW = barTotalW - caughtW; /* 571px */

      /* Caught 15% segment (60 bugs) */
      var caughtRect = svgEl("rect", {
        x: barX,
        y: barY,
        width: caughtW,
        height: barH,
        rx: 5,
        fill:
          state.selectedBar === "caught"
            ? "var(--color-success)"
            : "var(--color-success-soft)",
        stroke: "var(--color-success)",
        "stroke-width": state.selectedBar === "caught" ? 2 : 1.5,
        class: "ch02-chart-segment",
        tabindex: "0",
        role: "button",
        "aria-pressed": String(state.selectedBar === "caught"),
        "aria-label":
          "60 of 400 bugs (15 percent) caught by static type checking"
      });
      caughtRect.addEventListener("click", function () {
        state.selectedBar = "caught";
        renderSvg();
      });
      caughtRect.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          state.selectedBar = "caught";
          renderSvg();
        }
      });
      svg.appendChild(caughtRect);

      var caughtText = svgEl(
        "text",
        {
          x: barX + caughtW / 2,
          y: barY + 25,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 700,
          "pointer-events": "none",
          class: "svg-mono"
        },
        "15% (60)"
      );
      caughtText.style.fill =
        state.selectedBar === "caught"
          ? "var(--color-accent-contrast)"
          : "var(--color-success)";
      svg.appendChild(caughtText);

      /* Uncaught 85% segment (340 bugs) */
      var uncaughtRect = svgEl("rect", {
        x: barX + caughtW + 4,
        y: barY,
        width: uncaughtW - 4,
        height: barH,
        rx: 5,
        fill:
          state.selectedBar === "uncaught"
            ? "var(--color-info-soft)"
            : "var(--color-surface-elevated)",
        stroke:
          state.selectedBar === "uncaught"
            ? "var(--color-info)"
            : "var(--color-border-strong)",
        "stroke-width": state.selectedBar === "uncaught" ? 2 : 1.25,
        class: "ch02-chart-segment",
        tabindex: "0",
        role: "button",
        "aria-pressed": String(state.selectedBar === "uncaught"),
        "aria-label":
          "340 of 400 bugs (85 percent) require tests, design, and runtime checks"
      });
      uncaughtRect.addEventListener("click", function () {
        state.selectedBar = "uncaught";
        renderSvg();
      });
      uncaughtRect.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          state.selectedBar = "uncaught";
          renderSvg();
        }
      });
      svg.appendChild(uncaughtRect);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: barX + caughtW + 4 + (uncaughtW - 4) / 2,
            y: barY + 25,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 600,
            "pointer-events": "none",
            class: "svg-mono"
          },
          "85% (340 bugs) — Logic, state, timing & spec bugs"
        )
      );

      /* Scale ticks 0 .. 400 */
      var ticks = [0, 60, 100, 200, 300, 400];
      var axisY = barY + barH + 14;
      svg.appendChild(
        svgEl("line", {
          x1: barX,
          y1: axisY,
          x2: barX + barTotalW,
          y2: axisY,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1
        })
      );

      ticks.forEach(function (val) {
        var tx = barX + (val / BUG_DATA.total) * barTotalW;
        svg.appendChild(
          svgEl("line", {
            x1: tx,
            y1: axisY - 4,
            x2: tx,
            y2: axisY + 4,
            stroke:
              val === 60 ? "var(--color-success)" : "var(--color-border-strong)",
            "stroke-width": val === 60 ? 1.8 : 1
          })
        );
        var tickLabel = svgEl(
          "text",
          {
            x: tx,
            y: axisY + 17,
            "text-anchor":
              val === 0 ? "start" : val === 400 ? "end" : "middle",
            "font-size": 9.5,
            "font-weight": val === 60 ? 700 : 500,
            class: val === 60 ? "svg-mono" : "svg-muted svg-mono"
          },
          val === 60 ? "60 (15%)" : String(val)
        );
        if (val === 60) {
          tickLabel.style.fill = "var(--color-success)";
        }
        svg.appendChild(tickLabel);
      });

      /* Interactive detail note at bottom of chart */
      var detailText =
        state.selectedBar === "caught"
          ? "60 of 400 bugs (15%): caught automatically before code runs—null dereferences, typos, and string/number coercions."
          : "340 of 400 bugs (85%): still need unit/integration tests, clear state models, and code review.";
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 24,
            y: chartY + 144,
            "font-size": 10.5,
            class: "svg-muted"
          },
          detailText
        )
      );

      /* Update readouts & badge */
      statusBadge.className = "lab-badge " + mode.badgeClass;
      statusBadge.textContent = mode.badgeText;

      exprReadout.textContent = mode.expression + " → " + mode.result;
      checkoutReadout.textContent = mode.checkoutDisplay;
      runtimeReadout.textContent = "0 B (erased)";
      studyReadout.textContent = "15% (60 / 400)";
    }

    function syncControls() {
      modeButtons.forEach(function (btn) {
        btn.setAttribute(
          "aria-pressed",
          String(btn.getAttribute("data-mode") === state.modeId)
        );
      });
    }

    function render() {
      syncControls();
      renderSvg();
    }

    render();
  }

  function init() {
    var slots = document.querySelectorAll(
      '[data-lab="ch02-ts-pipeline"], [data-lab="ch02-type-pipeline"]'
    );
    slots.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
