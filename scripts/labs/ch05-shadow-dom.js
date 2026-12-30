/* ==========================================================================
   The Quiet Craft — Chapter 5 Interactive Lab
   Shadow DOM CSS Isolation & Copy-Count Probability Calculator
   Target slot: [data-lab="ch05-shadow-dom"] (also supports ch05-component-isolation)
   Zero dependencies · Theme-aware CSS variables · prefers-reduced-motion safe
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch05-shadow-dom";
  var SELECTOR =
    '[data-lab="ch05-shadow-dom"], [data-lab="ch05-component-isolation"]';
  var SVG_NS = "http://www.w3.org/2000/svg";

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      ".ch05-root { display: grid; gap: var(--space-5); }",
      ".ch05-section { display: grid; gap: var(--space-3); }",
      ".ch05-section + .ch05-section { padding-block-start: var(--space-5); border-block-start: var(--border-thin) solid var(--color-border); }",
      ".ch05-section-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: var(--space-2); }",
      ".ch05-section-title { margin: 0; font-size: var(--text-sm); font-weight: 600; color: var(--color-text); }",
      ".ch05-controls-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--space-3); }",
      ".ch05-slider-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--space-4); align-items: end; }",
      ".ch05-presets { display: flex; flex-wrap: wrap; gap: var(--space-2); }",
      ".ch05-presets .lab-btn { min-block-size: 1.85rem; padding-block: var(--space-1); padding-inline: var(--space-2); }",
      ".ch05-svg-frame { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); padding-block: var(--space-3); padding-inline: var(--space-3); overflow-inline: auto; }",
      ".lab-stage .ch05-svg-frame { background-color: var(--color-bg); }",
      ".ch05-note { margin: 0; font-size: var(--text-xs); line-height: var(--leading-normal); color: var(--color-text-muted); }",
      ".ch05-svg-transition { transition: opacity var(--duration-normal) var(--ease-standard), transform var(--duration-normal) var(--ease-standard); }",
      "@media (prefers-reduced-motion: reduce) { .ch05-svg-transition { transition: none; } }"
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

    var caption = el("figcaption", null, fallbackCaption);
    slot.appendChild(caption);
    return stage;
  }

  function buildTreeSvg(state) {
    var isolated = state.mode === "shadow";
    var globalRule = state.injectGlobal;
    var uid = state.uid;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 760 324",
      role: "img",
      "aria-label": isolated
        ? "Component tree with Shadow DOM boundary blocking global CSS leakage"
        : "Component tree in Light DOM where global CSS overrides inner component elements"
    });

    svg.appendChild(
      svgEl(
        "title",
        null,
        "DOM Component Tree and Shadow DOM CSS Isolation Diagram"
      )
    );

    var defs = svgEl("defs");

    function makeArrow(id, colorVar) {
      var marker = svgEl("marker", {
        id: id,
        viewBox: "0 0 10 10",
        refX: "8.5",
        refY: "5",
        markerWidth: "6",
        markerHeight: "6",
        orient: "auto-start-reverse"
      });
      marker.appendChild(
        svgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: colorVar })
      );
      defs.appendChild(marker);
    }

    makeArrow("ch05-arr-neutral-" + uid, "var(--color-diagram-stroke)");
    makeArrow("ch05-arr-danger-" + uid, "var(--color-danger)");
    makeArrow("ch05-arr-success-" + uid, "var(--color-success)");
    makeArrow("ch05-arr-accent-" + uid, "var(--color-accent)");
    svg.appendChild(defs);

    /* Background subtle grid */
    for (var gx = 40; gx < 760; gx += 40) {
      svg.appendChild(
        svgEl("line", {
          x1: gx,
          y1: 0,
          x2: gx,
          y2: 324,
          class: "svg-grid-line"
        })
      );
    }

    /* Document Root box */
    svg.appendChild(
      svgEl("rect", {
        x: 24,
        y: 16,
        width: 210,
        height: 48,
        rx: 8,
        class: "svg-box svg-box--info"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 129, y: 36, "text-anchor": "middle", "font-size": 12, "font-weight": 600 },
        "Document Root (<html>)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 129, y: 53, "text-anchor": "middle", "font-size": 10.5, class: "svg-muted svg-mono" },
        "Light DOM Tree"
      )
    );

    /* Global <style> box */
    var styleBoxClass = globalRule ? "svg-box svg-box--danger" : "svg-box";
    svg.appendChild(
      svgEl("rect", {
        x: 266,
        y: 16,
        width: 266,
        height: 48,
        rx: 8,
        class: styleBoxClass
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 280,
          y: 35,
          "font-size": 11.5,
          "font-weight": 600,
          fill: globalRule ? "var(--color-danger)" : "var(--color-text)"
        },
        globalRule ? "Global <style> (Active Override)" : "Global <style> (Disabled)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 280, y: 53, "font-size": 10.5, class: "svg-mono svg-muted" },
        "button { background: danger; padding: 2px; }"
      )
    );

    /* Theme CSS Variables pill */
    svg.appendChild(
      svgEl("rect", {
        x: 556,
        y: 16,
        width: 184,
        height: 48,
        rx: 8,
        class: "svg-box svg-box--accent"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 648, y: 35, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: "var(--color-accent)" },
        "Design Tokens (:root)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 648, y: 53, "text-anchor": "middle", "font-size": 10.5, class: "svg-mono svg-muted" },
        "--color-accent, --radius-sm"
      )
    );

    /* Structural DOM edges from Document Root */
    svg.appendChild(
      svgEl("path", {
        d: "M 105 64 L 105 112",
        class: "svg-edge",
        "marker-end": "url(#ch05-arr-neutral-" + uid + ")"
      })
    );
    svg.appendChild(
      svgEl("path", {
        d: "M 165 64 L 165 86 L 368 86 L 368 112",
        class: "svg-edge",
        "marker-end": "url(#ch05-arr-neutral-" + uid + ")"
      })
    );

    /* Left Branch: Regular Page Subtree (<article> + <button>) */
    svg.appendChild(
      svgEl("rect", {
        x: 24,
        y: 114,
        width: 210,
        height: 190,
        rx: 10,
        fill: "var(--color-surface)",
        stroke: "var(--color-border-strong)",
        "stroke-width": 1.25
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 38, y: 136, "font-size": 11.5, "font-weight": 600 },
        "<article> (Page Light DOM)"
      )
    );

    /* Page heading node */
    var leakedIntoPage = !isolated;
    svg.appendChild(
      svgEl("rect", {
        x: 42,
        y: 152,
        width: 174,
        height: 50,
        rx: 6,
        class: leakedIntoPage ? "svg-box svg-box--warning" : "svg-box"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 54, y: 172, "font-size": 11, class: "svg-mono", "font-weight": 600 }, "<h3 class=\"title\">")
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 54,
          y: 190,
          "font-size": 10,
          fill: leakedIntoPage ? "var(--color-warning)" : "var(--color-text-muted)"
        },
        leakedIntoPage ? "Hit by leaked card .title!" : "Clean page typography"
      )
    );

    /* Page button node */
    svg.appendChild(
      svgEl("rect", {
        x: 42,
        y: 222,
        width: 174,
        height: 62,
        rx: 6,
        class: globalRule ? "svg-box svg-box--danger" : "svg-box"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 54, y: 242, "font-size": 11, class: "svg-mono", "font-weight": 600 }, "<button>Page CTA</button>")
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 54,
          y: 260,
          "font-size": 10,
          fill: globalRule ? "var(--color-danger)" : "var(--color-text-muted)"
        },
        globalRule ? "Matched global button rule" : "Uses default page style"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 54, y: 274, "font-size": 9.5, class: "svg-mono svg-muted" },
        globalRule ? "padding: 2px · overridden" : "cascade: normal"
      )
    );

    /* Global cascade arrow into Page Light DOM */
    if (globalRule) {
      svg.appendChild(
        svgEl("path", {
          d: "M 320 64 C 292 104, 245 190, 220 245",
          fill: "none",
          stroke: "var(--color-danger)",
          "stroke-width": 1.75,
          "stroke-dasharray": "5 3",
          "marker-end": "url(#ch05-arr-danger-" + uid + ")"
        })
      );
    }

    /* Right Branch: <ui-card> Host + Shadow Boundary */
    svg.appendChild(
      svgEl("rect", {
        x: 266,
        y: 114,
        width: 474,
        height: 190,
        rx: 10,
        fill: "var(--color-surface)",
        stroke: isolated ? "var(--color-success)" : "var(--color-danger)",
        "stroke-width": 1.5
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 282, y: 136, "font-size": 11.5, "font-weight": 600, class: "svg-mono" },
        "<ui-card> (Component Host)"
      )
    );

    /* Mode badge inside host header */
    svg.appendChild(
      svgEl("rect", {
        x: 548,
        y: 121,
        width: 178,
        height: 22,
        rx: 11,
        fill: isolated ? "var(--color-success-soft)" : "var(--color-danger-soft)",
        stroke: isolated ? "var(--color-success)" : "var(--color-danger)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 637,
          y: 136,
          "text-anchor": "middle",
          "font-size": 10,
          "font-weight": 600,
          fill: isolated ? "var(--color-success)" : "var(--color-danger)"
        },
        isolated ? "#shadow-root (Encapsulated)" : "No Shadow Root (Global Scope)"
      )
    );

    /* Shadow Root Boundary Barrier */
    var boundaryX = 414;
    if (isolated) {
      svg.appendChild(
        svgEl("line", {
          x1: boundaryX,
          y1: 152,
          x2: boundaryX,
          y2: 292,
          stroke: "var(--color-success)",
          "stroke-width": 3,
          "stroke-dasharray": "6 4"
        })
      );
      svg.appendChild(
        svgEl("rect", {
          x: boundaryX - 52,
          y: 152,
          width: 104,
          height: 20,
          rx: 10,
          fill: "var(--color-surface-elevated)",
          stroke: "var(--color-success)",
          "stroke-width": 1.25
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: boundaryX,
            y: 166,
            "text-anchor": "middle",
            "font-size": 9.5,
            "font-weight": 600,
            fill: "var(--color-success)"
          },
          "CSS BOUNDARY"
        )
      );
    } else {
      svg.appendChild(
        svgEl("line", {
          x1: boundaryX,
          y1: 152,
          x2: boundaryX,
          y2: 292,
          stroke: "var(--color-border-strong)",
          "stroke-width": 1,
          "stroke-dasharray": "2 5"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: boundaryX,
            y: 166,
            "text-anchor": "middle",
            "font-size": 9.5,
            fill: "var(--color-danger)",
            "font-weight": 600
          },
          "OPEN CASCADE"
        )
      );
    }

    /* Slot / Host External Area (left side of host) */
    svg.appendChild(
      svgEl("rect", {
        x: 282,
        y: 184,
        width: 112,
        height: 46,
        rx: 6,
        class: "svg-box"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 338, y: 203, "text-anchor": "middle", "font-size": 10.5, class: "svg-mono", "font-weight": 600 }, "Host Shell")
    );
    svg.appendChild(
      svgEl("text", { x: 338, y: 219, "text-anchor": "middle", "font-size": 9.5, class: "svg-muted" }, "Attrs & events")
    );

    /* Internal component subtree (right of boundary) */
    svg.appendChild(
      svgEl("rect", {
        x: 438,
        y: 154,
        width: 286,
        height: 136,
        rx: 8,
        fill: "var(--color-surface-elevated)",
        stroke: isolated ? "var(--color-success)" : "var(--color-border-strong)",
        "stroke-width": 1.25
      })
    );

    /* Internal <style> inside component */
    svg.appendChild(
      svgEl("rect", {
        x: 450,
        y: 164,
        width: 262,
        height: 32,
        rx: 5,
        fill: "var(--color-code-bg)",
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 460, y: 184, "font-size": 10, class: "svg-mono" },
        "<style> .title { ... } button { padding: 10px } </style>"
      )
    );

    /* Internal heading */
    svg.appendChild(
      svgEl("rect", {
        x: 450,
        y: 206,
        width: 124,
        height: 70,
        rx: 6,
        class: isolated ? "svg-box svg-box--success" : "svg-box svg-box--warning"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 460, y: 226, "font-size": 10.5, class: "svg-mono", "font-weight": 600 }, "<h3 class=\"title\">")
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 460,
          y: 244,
          "font-size": 9.5,
          fill: isolated ? "var(--color-success)" : "var(--color-warning)"
        },
        isolated ? "Scoped inside" : "Leaks to page!"
      )
    );
    svg.appendChild(
      svgEl("text", { x: 460, y: 262, "font-size": 9.5, class: "svg-muted" }, isolated ? "Zero outward bleed" : "Global .title clash")
    );

    /* Internal button */
    var btnBroken = !isolated && globalRule;
    svg.appendChild(
      svgEl("rect", {
        x: 586,
        y: 206,
        width: 126,
        height: 70,
        rx: 6,
        class: btnBroken ? "svg-box svg-box--danger" : "svg-box svg-box--success"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 596, y: 226, "font-size": 10.5, class: "svg-mono", "font-weight": 600 }, "<button>Save</button>")
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 596,
          y: 244,
          "font-size": 9.5,
          fill: btnBroken ? "var(--color-danger)" : "var(--color-success)"
        },
        btnBroken ? "BROKEN by global!" : "Intact (10px pad)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 596, y: 262, "font-size": 9.5, class: "svg-muted" },
        btnBroken ? "Global rule won" : "Uses --color-accent"
      )
    );

    /* Global selector ray hitting Shadow Boundary OR piercing through */
    if (globalRule) {
      if (isolated) {
        svg.appendChild(
          svgEl("path", {
            d: "M 400 64 L 400 100 L 298 100 L 298 258 L 406 258",
            fill: "none",
            stroke: "var(--color-danger)",
            "stroke-width": 1.8,
            "stroke-dasharray": "5 3"
          })
        );
        /* Blocked X badge */
        svg.appendChild(
          svgEl("circle", {
            cx: 414,
            cy: 258,
            r: 10,
            fill: "var(--color-danger)",
            stroke: "var(--color-surface-elevated)",
            "stroke-width": 1.5
          })
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: 414,
              y: 262,
              "text-anchor": "middle",
              "font-size": 11,
              "font-weight": 700,
              fill: "var(--color-accent-contrast)"
            },
            "×"
          )
        );
        svg.appendChild(
          svgEl(
            "text",
            { x: 350, y: 277, "text-anchor": "middle", "font-size": 9.5, "font-weight": 600, fill: "var(--color-danger)" },
            "Blocked at root"
          )
        );
      } else {
        svg.appendChild(
          svgEl("path", {
            d: "M 412 64 C 446 95, 560 92, 646 202",
            fill: "none",
            stroke: "var(--color-danger)",
            "stroke-width": 2,
            "stroke-dasharray": "5 3",
            "marker-end": "url(#ch05-arr-danger-" + uid + ")"
          })
        );
        /* Outward leak arrow from .title back to page <h3 class="title"> */
        svg.appendChild(
          svgEl("path", {
            d: "M 450 245 C 370 296, 260 288, 220 184",
            fill: "none",
            stroke: "var(--color-warning)",
            "stroke-width": 1.75,
            "stroke-dasharray": "4 3",
            "marker-end": "url(#ch05-arr-neutral-" + uid + ")"
          })
        );
      }
    } else if (!isolated) {
      /* Even without global button override, component .title still leaks outward in Light DOM */
      svg.appendChild(
        svgEl("path", {
          d: "M 450 245 C 370 296, 260 288, 220 184",
          fill: "none",
          stroke: "var(--color-warning)",
          "stroke-width": 1.75,
          "stroke-dasharray": "4 3",
          "marker-end": "url(#ch05-arr-neutral-" + uid + ")"
        })
      );
    }

    /* CSS Custom Properties intentionally piercing boundary */
    svg.appendChild(
      svgEl("path", {
        d: "M 678 64 L 678 202",
        fill: "none",
        stroke: "var(--color-accent)",
        "stroke-width": 1.5,
        "stroke-dasharray": "3 3",
        "marker-end": "url(#ch05-arr-accent-" + uid + ")"
      })
    );
    svg.appendChild(
      svgEl("rect", {
        x: 618,
        y: 80,
        width: 120,
        height: 18,
        rx: 9,
        fill: "var(--color-surface-elevated)",
        stroke: "var(--color-accent)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 678, y: 92, "text-anchor": "middle", "font-size": 9, "font-weight": 600, fill: "var(--color-accent)" },
        "CSS vars inherit ✓"
      )
    );

    return svg;
  }

  function buildProbabilitySvg(copies, accuracyPct) {
    var p = accuracyPct / 100;
    var allCorrect = Math.pow(p, copies);
    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 760 226",
      role: "img",
      "aria-label":
        "Probability curve of all " +
        copies +
        " duplicated copies being bug-free at " +
        accuracyPct.toFixed(1) +
        "% accuracy: " +
        (allCorrect * 100).toFixed(1) +
        "%"
    });

    svg.appendChild(
      svgEl(
        "title",
        null,
        "Compounding Error Probability Curve and Copy Matrix"
      )
    );

    /* --- Left Panel: Decay Curve (x: 48..424, y: 24..186) --- */
    var x0 = 50;
    var x1 = 424;
    var y0 = 24;
    var y1 = 186;
    var w = x1 - x0;
    var h = y1 - y0;
    var maxN = 100;

    function xFor(n) {
      return x0 + ((n - 1) / (maxN - 1)) * w;
    }
    function yFor(prob) {
      return y1 - prob * h;
    }

    svg.appendChild(
      svgEl(
        "text",
        { x: x0, y: 14, "font-size": 11, "font-weight": 600 },
        "P(all copies correct) = pⁿ  across n = 1…100"
      )
    );

    /* Horizontal grid lines */
    [0, 0.25, 0.5, 0.75, 1].forEach(function (tick) {
      var ty = yFor(tick);
      svg.appendChild(
        svgEl("line", {
          x1: x0,
          y1: ty,
          x2: x1,
          y2: ty,
          class: "svg-grid-line"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: x0 - 8,
            y: ty + 3.5,
            "text-anchor": "end",
            "font-size": 9.5,
            class: "svg-mono svg-muted"
          },
          Math.round(tick * 100) + "%"
        )
      );
    });

    /* Vertical axis ticks */
    [1, 20, 40, 60, 80, 100].forEach(function (nTick) {
      var tx = xFor(nTick);
      svg.appendChild(
        svgEl("line", {
          x1: tx,
          y1: y0,
          x2: tx,
          y2: y1,
          class: "svg-grid-line"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: tx,
            y: y1 + 15,
            "text-anchor": "middle",
            "font-size": 9.5,
            class: "svg-mono svg-muted"
          },
          String(nTick)
        )
      );
    });

    svg.appendChild(
      svgEl(
        "text",
        {
          x: (x0 + x1) / 2,
          y: 218,
          "text-anchor": "middle",
          "font-size": 10,
          class: "svg-muted"
        },
        "Duplicated copies (n)"
      )
    );

    /* Axes */
    svg.appendChild(
      svgEl("path", {
        d: "M " + x0 + " " + y0 + " L " + x0 + " " + y1 + " L " + x1 + " " + y1,
        fill: "none",
        stroke: "var(--color-border-strong)",
        "stroke-width": 1.25
      })
    );

    /* Curve path & area */
    var curvePts = [];
    for (var n = 1; n <= maxN; n += 1) {
      curvePts.push(xFor(n).toFixed(2) + " " + yFor(Math.pow(p, n)).toFixed(2));
    }
    var lineD = "M " + curvePts.join(" L ");
    var areaD =
      lineD +
      " L " +
      x1.toFixed(2) +
      " " +
      y1.toFixed(2) +
      " L " +
      x0.toFixed(2) +
      " " +
      y1.toFixed(2) +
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
        "stroke-width": 2.25
      })
    );

    /* Reference dot at n = 1 (Shared Component) */
    var x1Ref = xFor(1);
    var y1Ref = yFor(p);
    svg.appendChild(
      svgEl("circle", {
        cx: x1Ref,
        cy: y1Ref,
        r: 4.5,
        fill: "var(--color-success)",
        stroke: "var(--color-surface-elevated)",
        "stroke-width": 1.5
      })
    );

    /* Current selection crosshair & dot */
    var cx = xFor(copies);
    var cy = yFor(allCorrect);
    var statusColor =
      allCorrect >= 0.8
        ? "var(--color-success)"
        : allCorrect >= 0.5
          ? "var(--color-warning)"
          : "var(--color-danger)";

    svg.appendChild(
      svgEl("line", {
        x1: cx,
        y1: cy,
        x2: cx,
        y2: y1,
        stroke: statusColor,
        "stroke-width": 1.25,
        "stroke-dasharray": "4 3"
      })
    );
    svg.appendChild(
      svgEl("line", {
        x1: x0,
        y1: cy,
        x2: cx,
        y2: cy,
        stroke: statusColor,
        "stroke-width": 1.25,
        "stroke-dasharray": "4 3"
      })
    );
    svg.appendChild(
      svgEl("circle", {
        cx: cx,
        cy: cy,
        r: 6,
        fill: statusColor,
        stroke: "var(--color-surface-elevated)",
        "stroke-width": 2
      })
    );

    /* Callout badge near dot */
    var calloutX = cx > 305 ? cx - 122 : cx + 10;
    var calloutY = Math.max(y0 + 4, Math.min(y1 - 36, cy - 16));
    svg.appendChild(
      svgEl("rect", {
        x: calloutX,
        y: calloutY,
        width: 112,
        height: 30,
        rx: 5,
        fill: "var(--color-surface-elevated)",
        stroke: statusColor,
        "stroke-width": 1.25
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: calloutX + 56,
          y: calloutY + 13,
          "text-anchor": "middle",
          "font-size": 10.5,
          "font-weight": 700,
          class: "svg-mono",
          fill: statusColor
        },
        (allCorrect * 100).toFixed(1) + "% all-OK"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: calloutX + 56,
          y: calloutY + 25,
          "text-anchor": "middle",
          "font-size": 9,
          class: "svg-mono svg-muted"
        },
        "n=" + copies + " @ " + accuracyPct.toFixed(1) + "%"
      )
    );

    /* --- Right Panel: Visual Copy Fleet (x: 462..744) --- */
    var gridX = 466;
    var gridY = 30;
    var cols = 10;
    var cell = 23;
    var gap = 4;

    svg.appendChild(
      svgEl(
        "text",
        { x: gridX, y: 14, "font-size": 11, "font-weight": 600 },
        "Copy Fleet (" + copies + " manual " + (copies === 1 ? "instance)" : "copies)")
      )
    );

    var expectedBugs = copies * (1 - p);
    var highlightedBugs = copies === 1 ? 0 : Math.min(copies, Math.round(expectedBugs));
    /* If at least 50% chance of a bug but rounded expected < 1, show 1 at-risk tile */
    var atRiskCount = highlightedBugs === 0 && 1 - allCorrect >= 0.35 ? 1 : highlightedBugs;

    for (var i = 0; i < 100; i += 1) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var rx = gridX + col * (cell + gap);
      var ry = gridY + row * 15.5;
      var active = i < copies;
      var isRisk = active && i >= copies - atRiskCount;

      var fill = "var(--color-surface)";
      var stroke = "var(--color-border)";
      if (active) {
        if (copies === 1) {
          fill = "var(--color-success-soft)";
          stroke = "var(--color-success)";
        } else if (isRisk) {
          fill = "var(--color-danger-soft)";
          stroke = "var(--color-danger)";
        } else {
          fill = "var(--color-info-soft)";
          stroke = "var(--color-info)";
        }
      }

      svg.appendChild(
        svgEl("rect", {
          x: rx,
          y: ry,
          width: cell,
          height: 11.5,
          rx: 2.5,
          fill: fill,
          stroke: stroke,
          "stroke-width": active ? 1 : 0.75,
          opacity: active ? 1 : 0.35
        })
      );
    }

    /* Legend under Copy Fleet */
    svg.appendChild(
      svgEl("rect", {
        x: gridX,
        y: 196,
        width: 11,
        height: 9,
        rx: 2,
        fill: copies === 1 ? "var(--color-success-soft)" : "var(--color-info-soft)",
        stroke: copies === 1 ? "var(--color-success)" : "var(--color-info)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: gridX + 16, y: 204, "font-size": 9.5, class: "svg-muted" },
        copies === 1 ? "Single shared component" : "Active copy"
      )
    );

    svg.appendChild(
      svgEl("rect", {
        x: gridX + 128,
        y: 196,
        width: 11,
        height: 9,
        rx: 2,
        fill: "var(--color-danger-soft)",
        stroke: "var(--color-danger)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: gridX + 144, y: 204, "font-size": 9.5, class: "svg-muted" },
        "Expected drift (" + expectedBugs.toFixed(2) + ")"
      )
    );

    return svg;
  }

  function mountLab(slot, index) {
    if (slot.dataset.labMounted === "true") {
      return;
    }
    slot.dataset.labMounted = "true";

    var uid = "i" + index + "_" + Math.random().toString(36).slice(2, 6);
    var state = {
      uid: uid,
      mode: "shadow",
      injectGlobal: true,
      copies: 40,
      accuracy: 98.0
    };

    var mount = prepareMount(
      slot,
      "Shadow DOM Isolation & Compounding Copy Risk",
      "Toggle between Shadow DOM encapsulation and open Light DOM cascade, then vary copy count and per-copy accuracy to see how small inconsistencies compound."
    );

    var root = el("div", { class: "ch05-root" });

    /* ======================================================================
       PART 1: Shadow DOM Isolation Tree
       ====================================================================== */
    var secTree = el("section", {
      class: "ch05-section",
      "aria-label": "Shadow DOM CSS isolation diagram"
    });

    var treeHead = el("div", { class: "ch05-section-head" });
    treeHead.appendChild(
      el("h4", { class: "ch05-section-title" }, "1. Component Tree & Shadow DOM Boundary")
    );
    var treeBadge = el("span", { class: "lab-badge lab-badge--success", "aria-live": "polite" });
    treeHead.appendChild(treeBadge);
    secTree.appendChild(treeHead);

    var treeControls = el("div", { class: "ch05-controls-row" });

    var seg = el("div", {
      class: "lab-segmented",
      role: "group",
      "aria-label": "Encapsulation mode"
    });
    var btnShadow = el(
      "button",
      { type: "button", class: "lab-btn", "aria-pressed": "true" },
      "Shadow DOM (Isolated)"
    );
    var btnLight = el(
      "button",
      { type: "button", class: "lab-btn", "aria-pressed": "false" },
      "Light DOM (Global Cascade)"
    );
    seg.appendChild(btnShadow);
    seg.appendChild(btnLight);
    treeControls.appendChild(seg);

    var btnGlobal = el(
      "button",
      { type: "button", class: "lab-btn", "aria-pressed": "true" },
      "Global override: button { padding: 2px }"
    );
    treeControls.appendChild(btnGlobal);
    secTree.appendChild(treeControls);

    var treeSvgWrap = el("div", { class: "ch05-svg-frame" });
    secTree.appendChild(treeSvgWrap);

    var treeNote = el("p", { class: "ch05-note", "aria-live": "polite" });
    secTree.appendChild(treeNote);
    root.appendChild(secTree);

    /* ======================================================================
       PART 2: Copy-Count Probability Calculator
       ====================================================================== */
    var secCalc = el("section", {
      class: "ch05-section",
      "aria-label": "Copy-count probability calculator"
    });

    var calcHead = el("div", { class: "ch05-section-head" });
    calcHead.appendChild(
      el("h4", { class: "ch05-section-title" }, "2. Duplicated Copies Reliability Calculator")
    );
    var calcBadge = el("span", { class: "lab-badge", "aria-live": "polite" });
    calcHead.appendChild(calcBadge);
    secCalc.appendChild(calcHead);

    var sliderGrid = el("div", { class: "ch05-slider-grid" });

    /* Copies slider */
    var copiesId = "ch05-copies-" + uid;
    var copiesGroup = el("div", { class: "lab-control-group" });
    var copiesLabel = el("label", { class: "lab-label", for: copiesId });
    copiesLabel.appendChild(el("span", null, "Copy count (n)"));
    var copiesValEl = el("span", { class: "svg-mono" }, "40 copies");
    copiesLabel.appendChild(copiesValEl);
    var copiesInput = el("input", {
      id: copiesId,
      type: "range",
      class: "lab-slider",
      min: "1",
      max: "100",
      step: "1",
      value: "40"
    });
    copiesGroup.appendChild(copiesLabel);
    copiesGroup.appendChild(copiesInput);
    sliderGrid.appendChild(copiesGroup);

    /* Accuracy slider */
    var accId = "ch05-acc-" + uid;
    var accGroup = el("div", { class: "lab-control-group" });
    var accLabel = el("label", { class: "lab-label", for: accId });
    accLabel.appendChild(el("span", null, "Per-copy accuracy (p)"));
    var accValEl = el("span", { class: "svg-mono" }, "98.0%");
    accLabel.appendChild(accValEl);
    var accInput = el("input", {
      id: accId,
      type: "range",
      class: "lab-slider",
      min: "85",
      max: "99.9",
      step: "0.1",
      value: "98.0"
    });
    accGroup.appendChild(accLabel);
    accGroup.appendChild(accInput);
    sliderGrid.appendChild(accGroup);

    secCalc.appendChild(sliderGrid);

    /* Quick presets */
    var presets = el("div", { class: "ch05-presets", role: "group", "aria-label": "Copy count presets" });
    [
      { label: "1 (Shared Component)", n: 1, p: 98.0 },
      { label: "10 copies", n: 10, p: 98.0 },
      { label: "40 copies @ 98% (Default)", n: 40, p: 98.0 },
      { label: "80 copies", n: 80, p: 98.0 }
    ].forEach(function (preset) {
      var b = el("button", { type: "button", class: "lab-btn" }, preset.label);
      b.addEventListener("click", function () {
        state.copies = preset.n;
        state.accuracy = preset.p;
        copiesInput.value = String(preset.n);
        accInput.value = String(preset.p);
        renderCalc();
      });
      presets.appendChild(b);
    });
    secCalc.appendChild(presets);

    var calcSvgWrap = el("div", { class: "ch05-svg-frame" });
    secCalc.appendChild(calcSvgWrap);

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

    var outAllOk = makeReadout("All copies correct (pⁿ)");
    var outAtLeastOne = makeReadout("At least 1 bug (1 − pⁿ)");
    var outExpected = makeReadout("Expected drifted copies");
    var outSingle = makeReadout("1 shared component");
    secCalc.appendChild(readouts);

    root.appendChild(secCalc);
    mount.appendChild(root);

    function renderTree() {
      var isolated = state.mode === "shadow";
      btnShadow.setAttribute("aria-pressed", String(isolated));
      btnLight.setAttribute("aria-pressed", String(!isolated));
      btnGlobal.setAttribute("aria-pressed", String(state.injectGlobal));

      treeSvgWrap.innerHTML = "";
      treeSvgWrap.appendChild(buildTreeSvg(state));

      if (isolated) {
        treeBadge.className = "lab-badge lab-badge--success";
        treeBadge.textContent = "Encapsulated · 0 style leaks";
        treeNote.textContent = state.injectGlobal
          ? "The #shadow-root boundary blocks the global button override from entering <ui-card> and keeps .title scoped inside, while CSS custom properties (--color-accent) still theme the component."
          : "Even with no conflicting global rule today, #shadow-root guarantees future page styles cannot break <ui-card> and internal selectors cannot leak outward.";
      } else {
        treeBadge.className = "lab-badge lab-badge--danger";
        treeBadge.textContent = state.injectGlobal
          ? "2-way style collision!"
          : "Outward style leak (.title)";
        treeNote.textContent = state.injectGlobal
          ? "Without Shadow DOM, the global button rule cascades straight into <ui-card>, breaking its Save button, while the component's own .title rule leaks back out onto the page heading."
          : "Even without the global button rule, the component's internal .title selector leaks out into the surrounding Light DOM <article>.";
      }
    }

    function renderCalc() {
      var n = state.copies;
      var acc = state.accuracy;
      var p = acc / 100;
      var allOk = Math.pow(p, n);
      var anyBug = 1 - allOk;
      var expected = n * (1 - p);

      copiesValEl.textContent = n + (n === 1 ? " copy" : " copies");
      accValEl.textContent = acc.toFixed(1) + "%";

      outAllOk.textContent = (allOk * 100).toFixed(1) + "%";
      outAtLeastOne.textContent = (anyBug * 100).toFixed(1) + "%";
      outExpected.textContent = expected.toFixed(2) + " / " + n;
      outSingle.textContent = acc.toFixed(1) + "%";

      if (allOk >= 0.8) {
        calcBadge.className = "lab-badge lab-badge--success";
        calcBadge.textContent =
          n === 1
            ? "Single source of truth · " + (allOk * 100).toFixed(1) + "%"
            : "High confidence · " + (allOk * 100).toFixed(1) + "% all-OK";
      } else if (allOk >= 0.5) {
        calcBadge.className = "lab-badge lab-badge--warning";
        calcBadge.textContent =
          "Compounding drift · ~" + Math.round(allOk * 100) + "% all-OK";
      } else {
        calcBadge.className = "lab-badge lab-badge--danger";
        calcBadge.textContent =
          "More likely broken than clean · ~" +
          Math.round(allOk * 100) +
          "% all-OK";
      }

      calcSvgWrap.innerHTML = "";
      calcSvgWrap.appendChild(buildProbabilitySvg(n, acc));
    }

    btnShadow.addEventListener("click", function () {
      state.mode = "shadow";
      renderTree();
    });
    btnLight.addEventListener("click", function () {
      state.mode = "light";
      renderTree();
    });
    btnGlobal.addEventListener("click", function () {
      state.injectGlobal = !state.injectGlobal;
      renderTree();
    });
    copiesInput.addEventListener("input", function () {
      state.copies = Math.max(1, Math.min(100, parseInt(copiesInput.value, 10) || 1));
      renderCalc();
    });
    accInput.addEventListener("input", function () {
      var parsed = parseFloat(accInput.value);
      if (!Number.isNaN(parsed)) {
        state.accuracy = Math.max(85, Math.min(99.9, parsed));
        renderCalc();
      }
    });

    renderTree();
    renderCalc();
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
  window.QuietCraftLabs.ch05ShadowDom = init;
})();
