/* ==========================================================================
   The Quiet Craft — Chapter 13 Interactive Lab
   Bundle Waterfall & Code-Splitting Visualizer
   Mounts into [data-lab="ch13-bundle-splitter"]
   Zero external dependencies; respects Light / Night / Sepia CSS variables
   and prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch13-bundle-splitter";
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* Exact KB budget:
     450 (vendor) + 180 (home) + 260 (catalog) + 200 (checkout)
     + 230 (account) + 260 (admin) + 420 (dead code) = 2,000 KB.
     Tree-shaking removes 420 KB -> 1,580 KB.
     Route splitting:
       - Initial homepage: vendor (450) + home (180) = 630 KB.
       - Returning-visit checkout update: vendor & home cached (0 KB),
         only checkout chunk re-downloaded = 200 KB. */
  var CHUNKS = [
    {
      id: "vendor",
      name: "vendor.a8f2c1.js",
      shortName: "vendor",
      label: "Shared Runtime & Vendor",
      kb: 450,
      role: "info",
      initialHome: true,
      returningCheckout: false,
      cachedOnReturn: true,
      dead: false,
      note: "Core framework runtime and shared utilities. Content-hashed so returning visitors read all 450 KB directly from disk cache when checkout changes."
    },
    {
      id: "home",
      name: "home.4d19e0.js",
      shortName: "home",
      label: "Homepage Route",
      kb: 180,
      role: "success",
      initialHome: true,
      returningCheckout: false,
      cachedOnReturn: true,
      dead: false,
      note: "Loaded alongside vendor on first visit (450 + 180 = 630 KB). Its hash stays unchanged when checkout ships, costing 0 KB on return."
    },
    {
      id: "checkout",
      name: "checkout.b190f3.js",
      shortName: "checkout",
      label: "Checkout Route (Updated)",
      kb: 200,
      role: "accent",
      initialHome: false,
      returningCheckout: true,
      cachedOnReturn: false,
      dead: false,
      note: "Deferred from initial homepage load. After a checkout deploy changes its hash, returning visitors fetch only this 200 KB chunk."
    },
    {
      id: "catalog",
      name: "catalog.9c31b4.js",
      shortName: "catalog",
      label: "Catalog & Search Route",
      kb: 260,
      role: "muted",
      initialHome: false,
      returningCheckout: false,
      cachedOnReturn: false,
      dead: false,
      note: "Split behind dynamic import(). Never downloaded until a visitor opens the catalog view."
    },
    {
      id: "account",
      name: "account.2f88d1.js",
      shortName: "account",
      label: "Account & Settings Route",
      kb: 230,
      role: "muted",
      initialHome: false,
      returningCheckout: false,
      cachedOnReturn: false,
      dead: false,
      note: "Isolated route chunk. Stays on the server during homepage and checkout visits."
    },
    {
      id: "admin",
      name: "admin.6a04c7.js",
      shortName: "admin",
      label: "Admin & Reporting Route",
      kb: 260,
      role: "muted",
      initialHome: false,
      returningCheckout: false,
      cachedOnReturn: false,
      dead: false,
      note: "Heavy internal dashboard code. Route splitting keeps it out of every customer's initial transfer."
    },
    {
      id: "dead",
      name: "unused-exports.js",
      shortName: "unused",
      label: "Unused Exports (Dead Code)",
      kb: 420,
      role: "danger",
      initialHome: false,
      returningCheckout: false,
      cachedOnReturn: false,
      dead: true,
      note: "Unreferenced utility functions, legacy polyfills, and unused icon modules. Eliminated statically by ES module tree-shaking (−420 KB)."
    }
  ];

  var TOTAL_MONOLITH_KB = 2000;
  var DEAD_CODE_KB = 420;
  var TREE_SHAKEN_KB = TOTAL_MONOLITH_KB - DEAD_CODE_KB; /* 1580 */
  var INITIAL_HOME_KB = 630;
  var RETURNING_CHECKOUT_KB = 200;

  var NETWORK_PROFILES = {
    "3g": { id: "3g", label: "Fast 3G (1.6 Mbps)", mbps: 1.6 },
    "4g": { id: "4g", label: "4G (10 Mbps)", mbps: 10 }
  };

  var STAGES = [
    { id: "monolith", label: "1. Monolith (2,000 KB)" },
    { id: "treeshake", label: "2. Tree-Shaking (−420 KB)" },
    { id: "split", label: "3. Route Chunks" }
  ];

  var VISITS = [
    { id: "initial", label: "Initial Homepage (630 KB)" },
    { id: "returning", label: "Returning Checkout Update (200 KB)" }
  ];

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      '.ch13-controls-wrap { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-3); margin-block-end: var(--space-4); }',
      '.ch13-svg-segment { cursor: pointer; transition: opacity var(--duration-fast) var(--ease-standard); }',
      '.ch13-svg-segment:hover { opacity: 0.86; }',
      '.ch13-svg-segment:focus-visible { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: 2px; }',
      '.ch13-row-card { transition: opacity var(--duration-fast) var(--ease-standard); }',
      '.ch13-inspector { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); margin-block-start: var(--space-3); padding-block: var(--space-3); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-inline-start: 3px solid var(--color-accent); border-radius: var(--radius-sm); font-size: var(--text-xs); line-height: var(--leading-normal); }',
      '.ch13-inspector-title { font-family: var(--font-mono); font-weight: 600; color: var(--color-text); }',
      '.ch13-inspector-note { margin: 0; color: var(--color-text-muted); flex-basis: 100%; }',
      '.ch13-legend { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-block-start: var(--space-3); font-size: var(--text-xs); color: var(--color-text-muted); }',
      '.ch13-legend-item { display: inline-flex; align-items: center; gap: var(--space-2); }',
      '.ch13-legend-swatch { inline-size: 0.75rem; block-size: 0.75rem; border-radius: 2px; border: 1px solid var(--color-border-strong); flex-shrink: 0; }',
      '@media (prefers-reduced-motion: reduce) { .ch13-svg-segment, .ch13-row-card { transition: none; } }'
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

  function formatKb(kb) {
    return kb.toLocaleString("en-US") + " KB";
  }

  function formatTransferTime(kb, mbps) {
    /* 1 KB = 8 kilobits; mbps * 1000 kilobits per second */
    var seconds = (kb * 8) / (mbps * 1000);
    if (seconds < 1) {
      return Math.round(seconds * 1000) + " ms";
    }
    return seconds.toFixed(2) + " s";
  }

  function roleFill(role) {
    if (role === "info") return "var(--color-info-soft)";
    if (role === "success") return "var(--color-success-soft)";
    if (role === "accent") return "var(--color-accent-soft)";
    if (role === "danger") return "var(--color-danger-soft)";
    return "var(--color-surface-subtle)";
  }

  function roleStroke(role) {
    if (role === "info") return "var(--color-info)";
    if (role === "success") return "var(--color-success)";
    if (role === "accent") return "var(--color-accent)";
    if (role === "danger") return "var(--color-danger)";
    return "var(--color-border-strong)";
  }

  function roleText(role) {
    if (role === "info") return "var(--color-info)";
    if (role === "success") return "var(--color-success)";
    if (role === "accent") return "var(--color-accent)";
    if (role === "danger") return "var(--color-danger)";
    return "var(--color-text-muted)";
  }

  function prepareHost(slot) {
    var existingMount = slot.querySelector("[data-lab-mount]");
    var controlsWrap = el("div", { class: "ch13-controls-wrap" });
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
        el("h3", { class: "lab-title" }, "Bundle Waterfall & Code Splitting")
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
            "Step from a 2,000 KB monolith through −420 KB of tree-shaking to content-hashed route chunks: 630 KB on first homepage load and 200 KB on a returning checkout deploy."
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
    var uid = "ch13-" + Math.random().toString(36).slice(2, 8);

    var state = {
      stage: "split",
      visit: "initial",
      network: "3g",
      selectedChunkId: "checkout"
    };

    /* --- Controls --- */
    var stageGroup = el("div", { class: "lab-control-group" });
    stageGroup.appendChild(el("span", { class: "lab-label" }, "Build Stage"));
    var stageSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Bundle optimization stage"
    });
    var stageBtns = {};
    STAGES.forEach(function (item) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn",
          "aria-pressed": String(state.stage === item.id)
        },
        item.label
      );
      btn.addEventListener("click", function () {
        state.stage = item.id;
        render();
      });
      stageBtns[item.id] = btn;
      stageSeg.appendChild(btn);
    });
    stageGroup.appendChild(stageSeg);

    var visitGroup = el("div", { class: "lab-control-group" });
    visitGroup.appendChild(el("span", { class: "lab-label" }, "Visit Scenario"));
    var visitSeg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Visitor navigation scenario"
    });
    var visitBtns = {};
    VISITS.forEach(function (item) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn",
          "aria-pressed": String(state.visit === item.id)
        },
        item.label
      );
      btn.addEventListener("click", function () {
        state.visit = item.id;
        state.stage = "split";
        state.selectedChunkId = item.id === "initial" ? "vendor" : "checkout";
        render();
      });
      visitBtns[item.id] = btn;
      visitSeg.appendChild(btn);
    });
    visitGroup.appendChild(visitSeg);

    var netGroup = el("div", { class: "lab-control-group" });
    var netSelectId = uid + "-net";
    netGroup.appendChild(
      el("label", { class: "lab-label", for: netSelectId }, "Connection")
    );
    var netSelect = el("select", {
      id: netSelectId,
      class: "lab-select",
      "aria-label": "Simulated network speed"
    });
    Object.keys(NETWORK_PROFILES).forEach(function (key) {
      var opt = el("option", { value: key }, NETWORK_PROFILES[key].label);
      if (key === state.network) {
        opt.selected = true;
      }
      netSelect.appendChild(opt);
    });
    netSelect.addEventListener("change", function () {
      state.network = netSelect.value;
      render();
    });
    netGroup.appendChild(netSelect);

    host.controls.appendChild(stageGroup);
    host.controls.appendChild(visitGroup);
    host.controls.appendChild(netGroup);

    /* --- Stage containers --- */
    var svgWrap = el("div");
    var legendEl = el("div", { class: "ch13-legend" });
    var inspectorEl = el("div", {
      class: "ch13-inspector",
      "aria-live": "polite"
    });
    host.stage.appendChild(svgWrap);
    host.stage.appendChild(legendEl);
    host.stage.appendChild(inspectorEl);

    function buildLegend() {
      legendEl.innerHTML = "";
      var items = [
        { bg: "var(--color-info-soft)", border: "var(--color-info)", label: "Shared vendor chunk (450 KB)" },
        { bg: "var(--color-success-soft)", border: "var(--color-success)", label: "Homepage chunk (180 KB)" },
        { bg: "var(--color-accent-soft)", border: "var(--color-accent)", label: "Checkout update chunk (200 KB)" },
        { bg: "var(--color-danger-soft)", border: "var(--color-danger)", label: "Dead code pruned (−420 KB)" },
        { bg: "transparent", border: "var(--color-border-strong)", dashed: true, label: "Deferred / cached (0 KB wire)" }
      ];
      items.forEach(function (item) {
        var span = el("span", { class: "ch13-legend-item" });
        var swatch = el("span", { class: "ch13-legend-swatch" });
        swatch.style.backgroundColor = item.bg;
        swatch.style.borderColor = item.border;
        if (item.dashed) {
          swatch.style.borderStyle = "dashed";
        }
        span.appendChild(swatch);
        span.appendChild(document.createTextNode(item.label));
        legendEl.appendChild(span);
      });
    }

    function computeMetrics() {
      var transferKb;
      var cachedKb = 0;
      var deferredKb = 0;
      var summaryLabel;

      if (state.stage === "monolith") {
        transferKb = TOTAL_MONOLITH_KB;
        summaryLabel = "Full monolith downloaded";
      } else if (state.stage === "treeshake") {
        transferKb = TREE_SHAKEN_KB;
        summaryLabel = "Tree-shaken bundle downloaded";
      } else if (state.visit === "initial") {
        transferKb = INITIAL_HOME_KB;
        deferredKb = TREE_SHAKEN_KB - INITIAL_HOME_KB; /* 950 */
        summaryLabel = "Initial homepage (vendor + home)";
      } else {
        transferKb = RETURNING_CHECKOUT_KB;
        cachedKb = INITIAL_HOME_KB; /* 630 */
        deferredKb = TREE_SHAKEN_KB - INITIAL_HOME_KB - RETURNING_CHECKOUT_KB; /* 750 */
        summaryLabel = "Returning visit (only checkout)";
      }

      var savedKb = TOTAL_MONOLITH_KB - transferKb;
      var savedPct = ((savedKb / TOTAL_MONOLITH_KB) * 100).toFixed(1);
      var profile = NETWORK_PROFILES[state.network] || NETWORK_PROFILES["3g"];
      var downloadTime = formatTransferTime(transferKb, profile.mbps);
      var monoTime = formatTransferTime(TOTAL_MONOLITH_KB, profile.mbps);

      return {
        transferKb: transferKb,
        savedKb: savedKb,
        savedPct: savedPct,
        cachedKb: cachedKb,
        deferredKb: deferredKb,
        downloadTime: downloadTime,
        monoTime: monoTime,
        summaryLabel: summaryLabel
      };
    }

    function renderSvg() {
      var W = 760;
      var H = 404;
      var LEFT = 152;
      var RIGHT = 724;
      var TRACK_W = RIGHT - LEFT; /* 572px for 2,000 KB */
      var scale = function (kb) {
        return (kb / TOTAL_MONOLITH_KB) * TRACK_W;
      };

      var svg = svgEl("svg", {
        class: "lab-svg",
        viewBox: "0 0 " + W + " " + H,
        role: "img",
        "aria-labelledby": uid + "-title " + uid + "-desc"
      });

      svg.appendChild(
        svgEl(
          "title",
          { id: uid + "-title" },
          "Bundle size waterfall from 2,000 KB monolith to 630 KB initial homepage and 200 KB returning checkout update"
        )
      );
      svg.appendChild(
        svgEl(
          "desc",
          { id: uid + "-desc" },
          "Four-row waterfall chart comparing a 2,000 KB monolith, a 1,580 KB tree-shaken bundle after pruning 420 KB of dead code, a 630 KB route-split initial homepage transfer, and a 200 KB returning-visit checkout update."
        )
      );

      /* Hatch pattern for pruned dead code */
      var defs = svgEl("defs");
      var hatch = svgEl("pattern", {
        id: uid + "-hatch",
        width: 8,
        height: 8,
        patternUnits: "userSpaceOnUse",
        patternTransform: "rotate(45)"
      });
      hatch.appendChild(
        svgEl("line", {
          x1: 0,
          y1: 0,
          x2: 0,
          y2: 8,
          stroke: "var(--color-danger)",
          "stroke-width": 1.5,
          "stroke-opacity": 0.45
        })
      );
      defs.appendChild(hatch);

      var cachePattern = svgEl("pattern", {
        id: uid + "-cache",
        width: 6,
        height: 6,
        patternUnits: "userSpaceOnUse",
        patternTransform: "rotate(-45)"
      });
      cachePattern.appendChild(
        svgEl("line", {
          x1: 0,
          y1: 0,
          x2: 0,
          y2: 6,
          stroke: "var(--color-success)",
          "stroke-width": 1.2,
          "stroke-opacity": 0.35
        })
      );
      defs.appendChild(cachePattern);
      svg.appendChild(defs);

      /* Vertical KB grid & ruler */
      var ticks = [0, 500, 1000, 1500, 2000];
      ticks.forEach(function (kb) {
        var x = LEFT + scale(kb);
        svg.appendChild(
          svgEl("line", {
            x1: x,
            y1: 28,
            x2: x,
            y2: H - 14,
            class: "svg-grid-line"
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: x,
              y: 18,
              "text-anchor": kb === 2000 ? "end" : kb === 0 ? "start" : "middle",
              class: "svg-mono svg-muted",
              "font-size": 10.5
            },
            formatKb(kb)
          )
        );
      });

      /* Row definitions */
      var rows = [
        {
          key: "monolith",
          y: 44,
          h: 44,
          title: "1. Monolith",
          sub: "app.bundle.js",
          totalText: "2,000 KB",
          active: state.stage === "monolith"
        },
        {
          key: "treeshake",
          y: 132,
          h: 44,
          title: "2. Tree-Shaken",
          sub: "−420 KB dead code",
          totalText: "1,580 KB",
          active: state.stage === "treeshake"
        },
        {
          key: "split-initial",
          y: 226,
          h: 44,
          title: "3a. Route Split",
          sub: "Initial homepage",
          totalText: "630 KB wire",
          active: state.stage === "split" && state.visit === "initial"
        },
        {
          key: "split-return",
          y: 332,
          h: 44,
          title: "3b. Route Split",
          sub: "Checkout deploy",
          totalText: "200 KB wire",
          active: state.stage === "split" && state.visit === "returning"
        }
      ];

      /* Connector annotations between waterfall stages */
      var arrow1X = LEFT + scale(TREE_SHAKEN_KB);
      svg.appendChild(
        svgEl("path", {
          d:
            "M " +
            (LEFT + scale(TOTAL_MONOLITH_KB) - 10) +
            " 92 L " +
            (LEFT + scale(TOTAL_MONOLITH_KB) - 10) +
            " 110 L " +
            arrow1X +
            " 110 L " +
            arrow1X +
            " 126",
          fill: "none",
          stroke: "var(--color-danger)",
          "stroke-width": 1.4,
          "stroke-dasharray": "4 3"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: RIGHT,
            y: 104,
            "text-anchor": "end",
            class: "svg-mono",
            "font-size": 10.5,
            "font-weight": 600,
            style: "fill: var(--color-danger)"
          },
          "Tree-shaking: −420 KB unused exports"
        )
      );

      var arrow2X = LEFT + scale(INITIAL_HOME_KB);
      svg.appendChild(
        svgEl("path", {
          d:
            "M " +
            arrow1X +
            " 180 L " +
            arrow1X +
            " 198 L " +
            arrow2X +
            " 198 L " +
            arrow2X +
            " 220",
          fill: "none",
          stroke: "var(--color-success)",
          "stroke-width": 1.4,
          "stroke-dasharray": "4 3"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: arrow2X + 10,
            y: 193,
            class: "svg-mono",
            "font-size": 10.5,
            "font-weight": 600,
            style: "fill: var(--color-success)"
          },
          "Route splitting: −950 KB deferred off homepage"
        )
      );

      var arrow3X = LEFT + scale(RETURNING_CHECKOUT_KB);
      svg.appendChild(
        svgEl("path", {
          d:
            "M " +
            arrow2X +
            " 274 L " +
            arrow2X +
            " 296 L " +
            arrow3X +
            " 296 L " +
            arrow3X +
            " 326",
          fill: "none",
          stroke: "var(--color-accent)",
          "stroke-width": 1.4,
          "stroke-dasharray": "4 3"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: arrow3X + 10,
            y: 291,
            class: "svg-mono",
            "font-size": 10.5,
            "font-weight": 600,
            style: "fill: var(--color-accent)"
          },
          "Content hashes: 630 KB cached · only 200 KB checkout fetched"
        )
      );

      function addInteractiveSegment(parent, cfg) {
        var g = svgEl("g", {
          class: "ch13-svg-segment",
          tabindex: "0",
          role: "button",
          "aria-label": cfg.ariaLabel
        });
        var isSelected = state.selectedChunkId === cfg.chunk.id;
        var rect = svgEl("rect", {
          x: cfg.x,
          y: cfg.y,
          width: Math.max(2, cfg.w),
          height: cfg.h,
          rx: 4,
          fill: cfg.fill,
          stroke: isSelected ? "var(--color-focus)" : cfg.stroke,
          "stroke-width": isSelected ? 2.2 : cfg.strokeWidth || 1.3,
          "stroke-dasharray": cfg.dashed ? "4 3" : null
        });
        g.appendChild(rect);

        if (cfg.overlayFill) {
          g.appendChild(
            svgEl("rect", {
              x: cfg.x,
              y: cfg.y,
              width: Math.max(2, cfg.w),
              height: cfg.h,
              rx: 4,
              fill: cfg.overlayFill,
              "pointer-events": "none"
            })
          );
        }

        if (cfg.w >= 44) {
          g.appendChild(
            svgEl(
              "text",
              {
                x: cfg.x + cfg.w / 2,
                y: cfg.y + 18,
                "text-anchor": "middle",
                "font-size": 10.5,
                "font-weight": 600,
                style: "fill: " + (cfg.labelColor || "var(--color-text)"),
                "pointer-events": "none"
              },
              cfg.line1
            )
          );
          g.appendChild(
            svgEl(
              "text",
              {
                x: cfg.x + cfg.w / 2,
                y: cfg.y + 32,
                "text-anchor": "middle",
                class: "svg-mono",
                "font-size": 9.5,
                style: "fill: " + (cfg.subColor || "var(--color-text-muted)"),
                "pointer-events": "none"
              },
              cfg.line2
            )
          );
        }

        var activate = function () {
          state.selectedChunkId = cfg.chunk.id;
          render();
        };
        g.addEventListener("click", activate);
        g.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            activate();
          }
        });

        parent.appendChild(g);
      }

      /* Render each row */
      rows.forEach(function (row) {
        var rowG = svgEl("g", {
          class: "ch13-row-card",
          opacity: row.active ? "1" : "0.52"
        });

        /* Active row left indicator */
        if (row.active) {
          rowG.appendChild(
            svgEl("rect", {
              x: 4,
              y: row.y + 4,
              width: 4,
              height: row.h - 8,
              rx: 2,
              fill: "var(--color-accent)"
            })
          );
        }

        /* Row labels */
        rowG.appendChild(
          svgEl(
            "text",
            {
              x: 16,
              y: row.y + 18,
              "font-size": 12,
              "font-weight": row.active ? 700 : 600,
              fill: "var(--color-text)"
            },
            row.title
          )
        );
        rowG.appendChild(
          svgEl(
            "text",
            {
              x: 16,
              y: row.y + 34,
              class: "svg-mono svg-muted",
              "font-size": 10.5
            },
            row.sub
          )
        );

        var cursorX = LEFT;

        if (row.key === "monolith") {
          CHUNKS.forEach(function (chunk) {
            var w = scale(chunk.kb);
            addInteractiveSegment(rowG, {
              chunk: chunk,
              x: cursorX + 0.5,
              y: row.y,
              w: w - 1,
              h: row.h,
              fill: roleFill(chunk.role),
              overlayFill: chunk.dead ? "url(#" + uid + "-hatch)" : null,
              stroke: roleStroke(chunk.role),
              labelColor: roleText(chunk.role),
              line1: chunk.shortName,
              line2: chunk.kb + " KB",
              ariaLabel:
                chunk.label +
                ", " +
                chunk.kb +
                " KB, included in 2,000 KB monolith"
            });
            cursorX += w;
          });
        } else if (row.key === "treeshake") {
          CHUNKS.forEach(function (chunk) {
            var w = scale(chunk.kb);
            if (chunk.dead) {
              /* Pruned ghost outline */
              addInteractiveSegment(rowG, {
                chunk: chunk,
                x: cursorX + 2,
                y: row.y,
                w: w - 2,
                h: row.h,
                fill: "transparent",
                overlayFill: "url(#" + uid + "-hatch)",
                stroke: "var(--color-danger)",
                dashed: true,
                labelColor: "var(--color-danger)",
                subColor: "var(--color-danger)",
                line1: "Pruned",
                line2: "−420 KB",
                ariaLabel: "Dead code pruned by tree-shaking, minus 420 KB"
              });
            } else {
              addInteractiveSegment(rowG, {
                chunk: chunk,
                x: cursorX + 0.5,
                y: row.y,
                w: w - 1,
                h: row.h,
                fill: roleFill(chunk.role),
                stroke: roleStroke(chunk.role),
                labelColor: roleText(chunk.role),
                line1: chunk.shortName,
                line2: chunk.kb + " KB",
                ariaLabel:
                  chunk.label +
                  ", " +
                  chunk.kb +
                  " KB, kept in 1,580 KB tree-shaken bundle"
              });
            }
            cursorX += w;
          });
        } else if (row.key === "split-initial") {
          /* Loaded on initial homepage: vendor (450) + home (180) = 630 KB */
          var liveChunks = CHUNKS.filter(function (c) {
            return !c.dead;
          });
          liveChunks.forEach(function (chunk) {
            var w = scale(chunk.kb);
            var isLoaded = chunk.initialHome;
            addInteractiveSegment(rowG, {
              chunk: chunk,
              x: cursorX + 1,
              y: row.y,
              w: w - 2,
              h: row.h,
              fill: isLoaded ? roleFill(chunk.role) : "transparent",
              stroke: isLoaded
                ? roleStroke(chunk.role)
                : "var(--color-border-strong)",
              dashed: !isLoaded,
              labelColor: isLoaded
                ? roleText(chunk.role)
                : "var(--color-text-muted)",
              line1: chunk.shortName,
              line2: isLoaded ? chunk.kb + " KB" : "lazy",
              ariaLabel:
                chunk.label +
                ", " +
                chunk.kb +
                " KB, " +
                (isLoaded
                  ? "downloaded on initial homepage visit"
                  : "deferred via dynamic import")
            });
            cursorX += w;
          });

          /* Bracket callout for 630 KB */
          var x630 = LEFT + scale(INITIAL_HOME_KB);
          rowG.appendChild(
            svgEl(
              "text",
              {
                x: x630 + 10,
                y: row.y - 6,
                class: "svg-mono",
                "font-size": 10,
                "font-weight": 700,
                style: "fill: var(--color-success)"
              },
              "630 KB initial wire (−68.5%)"
            )
          );
        } else if (row.key === "split-return") {
          /* Returning visit checkout deploy: checkout (200 KB) downloaded at LEFT,
             vendor (450 KB) + home (180 KB) served from cache */
          var checkoutChunk = CHUNKS.find(function (c) {
            return c.id === "checkout";
          });
          var vendorChunk = CHUNKS.find(function (c) {
            return c.id === "vendor";
          });
          var homeChunk = CHUNKS.find(function (c) {
            return c.id === "home";
          });

          var wCheckout = scale(checkoutChunk.kb);
          addInteractiveSegment(rowG, {
            chunk: checkoutChunk,
            x: cursorX + 1,
            y: row.y,
            w: wCheckout - 2,
            h: row.h,
            fill: roleFill("accent"),
            stroke: roleStroke("accent"),
            strokeWidth: 1.8,
            labelColor: roleText("accent"),
            line1: "checkout",
            line2: "200 KB",
            ariaLabel:
              "Updated checkout chunk, 200 KB downloaded on returning visit"
          });
          cursorX += wCheckout + 8;

          [vendorChunk, homeChunk].forEach(function (chunk) {
            var w = scale(chunk.kb);
            var isNarrow = w < 80;
            addInteractiveSegment(rowG, {
              chunk: chunk,
              x: cursorX + 1,
              y: row.y,
              w: w - 2,
              h: row.h,
              fill: "transparent",
              overlayFill: "url(#" + uid + "-cache)",
              stroke: "var(--color-success)",
              dashed: true,
              labelColor: "var(--color-success)",
              subColor: "var(--color-text-muted)",
              line1: isNarrow ? chunk.shortName : chunk.shortName + " (cached)",
              line2: isNarrow ? "cached" : "0 KB wire",
              ariaLabel:
                chunk.label +
                ", " +
                chunk.kb +
                " KB served from browser cache (0 KB transferred)"
            });
            cursorX += w;
          });

          rowG.appendChild(
            svgEl(
              "text",
              {
                x: LEFT + scale(RETURNING_CHECKOUT_KB) + 10,
                y: row.y - 6,
                class: "svg-mono",
                "font-size": 10,
                "font-weight": 700,
                style: "fill: var(--color-accent)"
              },
              "200 KB wire (−90.0%) · 630 KB disk cache hit"
            )
          );
        }

        svg.appendChild(rowG);
      });

      svgWrap.innerHTML = "";
      svgWrap.appendChild(svg);
    }

    function renderInspector() {
      var chunk =
        CHUNKS.find(function (c) {
          return c.id === state.selectedChunkId;
        }) || CHUNKS[0];

      var statusText;
      var badgeClass = "lab-badge";
      if (state.stage === "monolith") {
        statusText = "Bundled in 2,000 KB monolith";
        badgeClass = chunk.dead ? "lab-badge lab-badge--danger" : "lab-badge lab-badge--warning";
      } else if (state.stage === "treeshake") {
        statusText = chunk.dead ? "Pruned (−420 KB)" : "Bundled in 1,580 KB output";
        badgeClass = chunk.dead ? "lab-badge lab-badge--success" : "lab-badge lab-badge--info";
      } else if (state.visit === "initial") {
        if (chunk.dead) {
          statusText = "Pruned at build time";
          badgeClass = "lab-badge lab-badge--success";
        } else if (chunk.initialHome) {
          statusText = "Downloaded on initial homepage";
          badgeClass = "lab-badge lab-badge--info";
        } else {
          statusText = "Deferred (0 KB on homepage)";
          badgeClass = "lab-badge";
        }
      } else {
        if (chunk.dead) {
          statusText = "Pruned at build time";
          badgeClass = "lab-badge lab-badge--success";
        } else if (chunk.returningCheckout) {
          statusText = "Re-downloaded (new content hash)";
          badgeClass = "lab-badge lab-badge--warning";
        } else if (chunk.cachedOnReturn) {
          statusText = "Cache hit (0 KB wire)";
          badgeClass = "lab-badge lab-badge--success";
        } else {
          statusText = "Deferred (0 KB wire)";
          badgeClass = "lab-badge";
        }
      }

      inspectorEl.innerHTML = "";
      inspectorEl.appendChild(
        el(
          "span",
          { class: "ch13-inspector-title" },
          chunk.name + " · " + formatKb(chunk.kb)
        )
      );
      inspectorEl.appendChild(el("span", { class: badgeClass }, statusText));
      inspectorEl.appendChild(el("p", { class: "ch13-inspector-note" }, chunk.note));
    }

    function renderReadouts() {
      var m = computeMetrics();
      host.readouts.innerHTML = "";

      var cards = [
        {
          label: "Wire Transfer",
          value: formatKb(m.transferKb)
        },
        {
          label: "Saved vs Monolith",
          value:
            m.savedKb === 0
              ? "0 KB (baseline)"
              : "−" + formatKb(m.savedKb) + " (−" + m.savedPct + "%)"
        },
        {
          label: "Disk Cache Reuse",
          value:
            m.cachedKb > 0 ? formatKb(m.cachedKb) + " reused" : "0 KB (cold / busted)"
        },
        {
          label: "Est. Download Time",
          value: m.downloadTime + " (was " + m.monoTime + ")"
        }
      ];

      cards.forEach(function (card) {
        var box = el("div", { class: "lab-readout" });
        box.appendChild(el("span", { class: "lab-readout-label" }, card.label));
        box.appendChild(el("span", { class: "lab-readout-value" }, card.value));
        host.readouts.appendChild(box);
      });
    }

    function syncButtons() {
      Object.keys(stageBtns).forEach(function (id) {
        stageBtns[id].setAttribute("aria-pressed", String(state.stage === id));
      });
      Object.keys(visitBtns).forEach(function (id) {
        var active = state.stage === "split" && state.visit === id;
        visitBtns[id].setAttribute("aria-pressed", String(active));
      });
    }

    function render() {
      syncButtons();
      renderSvg();
      renderInspector();
      renderReadouts();
    }

    buildLegend();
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
