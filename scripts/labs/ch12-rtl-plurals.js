/* ==========================================================================
   The Quiet Craft — Chapter 12 Interactive Lab
   LTR <-> RTL Mirroring Card using CSS Logical Properties (nav, back arrow,
   and progress bar flip while analog clock and phone number stay fixed)
   + Polish / Arabic / English Plural Count Selector (0, 1, 2, 4, 5, 12, 22).
   Pure vanilla JS + inline SVG, zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch12-rtl-plurals";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-" + LAB_ID;

  var COUNTS = [0, 1, 2, 4, 5, 12, 22];
  var CLDR_CATEGORIES = ["zero", "one", "two", "few", "many", "other"];

  var LANG_CONFIG = [
    {
      code: "en",
      name: "English",
      formsLabel: "2 forms",
      supported: ["one", "other"],
      dir: "ltr",
      ruleFor: function (n) {
        return n === 1 ? "one" : "other";
      },
      format: function (n) {
        return {
          text: n === 1 ? "1 file" : n + " files",
          gloss: n === 1 ? "singular (one)" : "general plural (other)",
          rule: "n === 1 → one; all other counts (including 0) → other"
        };
      }
    },
    {
      code: "pl",
      name: "Polish",
      formsLabel: "3 integer forms",
      supported: ["one", "few", "many", "other"],
      dir: "ltr",
      ruleFor: function (n) {
        var mod10 = n % 10;
        var mod100 = n % 100;
        if (n === 1) return "one";
        if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) {
          return "few";
        }
        return "many";
      },
      format: function (n, cat) {
        var noun = cat === "one" ? "plik" : cat === "few" ? "pliki" : "plików";
        var note =
          cat === "one"
            ? "singular (1)"
            : cat === "few"
              ? "ends in 2–4, excluding teens 12–14"
              : n === 12
                ? "teen exception (12–14 → many)"
                : "0, 5–21, or ends in 0, 1, 5–9 → many";
        return {
          text: n + " " + noun,
          gloss: note,
          rule: "1 → one; ends in 2–4 (not 12–14) → few; else → many"
        };
      }
    },
    {
      code: "ar",
      name: "Arabic",
      formsLabel: "6 forms",
      supported: ["zero", "one", "two", "few", "many", "other"],
      dir: "rtl",
      ruleFor: function (n) {
        if (n === 0) return "zero";
        if (n === 1) return "one";
        if (n === 2) return "two";
        var mod100 = n % 100;
        if (mod100 >= 3 && mod100 <= 10) return "few";
        if (mod100 >= 11 && mod100 <= 99) return "many";
        return "other";
      },
      format: function (n, cat) {
        if (cat === "zero") {
          return {
            text: "٠ ملفات (لا توجد ملفات)",
            gloss: "0 malaffāt — dedicated zero form",
            rule: "n === 0 → zero"
          };
        }
        if (cat === "one") {
          return {
            text: "ملف واحد",
            gloss: "malaff wāḥid — singular",
            rule: "n === 1 → one"
          };
        }
        if (cat === "two") {
          return {
            text: "ملفان",
            gloss: "malaffān — dedicated dual form",
            rule: "n === 2 → two (grammatical dual)"
          };
        }
        if (cat === "few") {
          return {
            text: n + " ملفات",
            gloss: n + " malaffāt — plural for 3–10",
            rule: "n mod 100 in 3..10 → few"
          };
        }
        return {
          text: n + " ملفًا",
          gloss: n + " malaffan — accusative singular for 11–99",
          rule: "n mod 100 in 11..99 → many"
        };
      }
    }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".qc-ch12 { display: grid; gap: var(--space-6); font-family: var(--font-ui); color: var(--color-text); }",
      ".qc-ch12-panel { display: grid; gap: var(--space-4); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); }",
      ".qc-ch12-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); }",
      ".qc-ch12-title { margin: 0; font-size: var(--text-sm); font-weight: 600; color: var(--color-text); }",
      ".qc-ch12-note { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch12-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }",
      ".qc-ch12-mirror-card { display: grid; gap: var(--space-4); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border-strong); border-radius: var(--radius-md); text-align: start; }",
      ".qc-ch12-nav { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding-block-end: var(--space-3); border-block-end: var(--border-thin) solid var(--color-border); }",
      ".qc-ch12-nav-start { display: inline-flex; align-items: center; gap: var(--space-2); min-inline-size: 0; }",
      ".qc-ch12-back-btn { display: inline-flex; align-items: center; gap: var(--space-1); padding-block: var(--space-1); padding-inline: var(--space-2); background-color: var(--color-accent-soft); color: var(--color-accent); border: var(--border-thin) solid var(--color-accent); border-radius: var(--radius-xs); font-family: var(--font-ui); font-size: var(--text-xs); font-weight: 600; }",
      ".qc-ch12-flip-icon { display: inline-block; flex-shrink: 0; transition: transform var(--duration-normal) var(--ease-standard); }",
      "[dir='rtl'] .qc-ch12-flip-icon { transform: scaleX(-1); }",
      ".qc-ch12-crumb { display: inline-flex; align-items: center; gap: var(--space-1); font-size: var(--text-sm); font-weight: 600; color: var(--color-text); }",
      ".qc-ch12-nav-end { display: inline-flex; align-items: center; gap: var(--space-2); font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch12-progress-block { display: grid; gap: var(--space-2); }",
      ".qc-ch12-progress-meta { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch12-progress-track { block-size: 0.5rem; inline-size: 100%; background-color: var(--color-surface-subtle); border-radius: var(--radius-pill); overflow: hidden; }",
      ".qc-ch12-progress-fill { display: block; inline-size: 100%; block-size: 100%; background-color: var(--color-accent); transform-origin: 0 50%; transform: scaleX(0.68); }",
      "[dir='rtl'] .qc-ch12-progress-fill { transform-origin: 100% 50%; }",
      ".qc-ch12-callout { margin: 0; padding-block: var(--space-2); padding-inline-start: var(--space-3); padding-inline-end: var(--space-3); border-inline-start: 3px solid var(--color-accent); background-color: var(--color-accent-soft); border-start-end-radius: var(--radius-xs); border-end-end-radius: var(--radius-xs); font-size: var(--text-xs); line-height: 1.5; color: var(--color-text); }",
      ".qc-ch12-fixed-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--space-3); }",
      ".qc-ch12-fixed-box { display: flex; align-items: center; gap: var(--space-3); padding-block: var(--space-3); padding-inline: var(--space-3); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); }",
      ".qc-ch12-fixed-info { display: grid; gap: 0.2rem; min-inline-size: 0; }",
      ".qc-ch12-fixed-label { font-size: var(--text-xs); font-weight: 600; color: var(--color-text); }",
      ".qc-ch12-fixed-val { font-family: var(--font-mono); font-size: var(--text-sm); font-weight: 600; color: var(--color-info); unicode-bidi: isolate; }",
      ".qc-ch12-svg-wrap { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); padding-block: var(--space-3); padding-inline: var(--space-3); }",
      ".qc-ch12-plural-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(12.5rem, 1fr)); gap: var(--space-3); }",
      ".qc-ch12-plural-card { display: grid; gap: var(--space-2); padding-block: var(--space-3); padding-inline: var(--space-3); background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); }",
      ".qc-ch12-plural-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }",
      ".qc-ch12-plural-lang { font-size: var(--text-xs); font-weight: 700; color: var(--color-text); }",
      ".qc-ch12-plural-phrase { margin: 0; padding-block: var(--space-2); padding-inline: var(--space-3); background-color: var(--color-bg); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-xs); font-size: var(--text-md); font-weight: 600; color: var(--color-text); }",
      ".qc-ch12-plural-gloss { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch12-plural-rule { margin: 0; font-family: var(--font-mono); font-size: 0.7rem; color: var(--color-text-subtle); }",
      "@media (prefers-reduced-motion: reduce) { .qc-ch12-flip-icon { transition: none; } }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function svgEl(tag, attrs, text) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          el.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (text !== undefined) {
      el.textContent = text;
    }
    return el;
  }

  function htmlEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (text !== undefined) {
      el.textContent = text;
    }
    return el;
  }

  function buildArrowIcon(isChevron) {
    var svg = svgEl("svg", {
      class: "qc-ch12-flip-icon",
      width: 14,
      height: 14,
      viewBox: "0 0 16 16",
      "aria-hidden": "true"
    });
    if (isChevron) {
      svg.appendChild(
        svgEl("path", {
          d: "M 6 3.5 L 10.5 8 L 6 12.5",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        })
      );
    } else {
      svg.appendChild(
        svgEl("path", {
          d: "M 13 8 L 3.5 8 M 7.5 4 L 3.5 8 L 7.5 12",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        })
      );
    }
    return svg;
  }

  function buildClockSvg() {
    var svg = svgEl("svg", {
      width: 52,
      height: 52,
      viewBox: "0 0 56 56",
      role: "img",
      "aria-label": "Analog clock showing 10:10 with clockwise direction unchanged in RTL"
    });
    svg.appendChild(svgEl("title", null, "Fixed Clockwise Analog Clock"));
    svg.appendChild(
      svgEl("circle", {
        cx: 28,
        cy: 28,
        r: 23,
        fill: "var(--color-surface-elevated)",
        stroke: "var(--color-info)",
        "stroke-width": "1.75"
      })
    );
    /* 12, 3, 6, 9 ticks */
    [
      [28, 8, 28, 12],
      [48, 28, 44, 28],
      [28, 48, 28, 44],
      [8, 28, 12, 28]
    ].forEach(function (t) {
      svg.appendChild(
        svgEl("line", {
          x1: t[0],
          y1: t[1],
          x2: t[2],
          y2: t[3],
          stroke: "var(--color-border-strong)",
          "stroke-width": "1.5",
          "stroke-linecap": "round"
        })
      );
    });
    /* Clockwise arc cue */
    svg.appendChild(
      svgEl("path", {
        d: "M 32 14 A 14 14 0 0 1 41 24",
        fill: "none",
        stroke: "var(--color-accent)",
        "stroke-width": "1.2",
        "stroke-dasharray": "2 2"
      })
    );
    /* Hour hand (10) & Minute hand (2 / :10) */
    svg.appendChild(
      svgEl("line", {
        x1: 28,
        y1: 28,
        x2: 19,
        y2: 22,
        stroke: "var(--color-text)",
        "stroke-width": "2.2",
        "stroke-linecap": "round"
      })
    );
    svg.appendChild(
      svgEl("line", {
        x1: 28,
        y1: 28,
        x2: 39,
        y2: 20,
        stroke: "var(--color-info)",
        "stroke-width": "1.75",
        "stroke-linecap": "round"
      })
    );
    svg.appendChild(svgEl("circle", { cx: 28, cy: 28, r: 2.3, fill: "var(--color-accent)" }));
    return svg;
  }

  function buildPhoneIconSvg() {
    var svg = svgEl("svg", {
      width: 44,
      height: 44,
      viewBox: "0 0 44 44",
      "aria-hidden": "true"
    });
    svg.appendChild(
      svgEl("rect", {
        x: 2,
        y: 2,
        width: 40,
        height: 40,
        rx: 8,
        fill: "var(--color-info-soft)",
        stroke: "var(--color-info)",
        "stroke-width": "1.5"
      })
    );
    svg.appendChild(
      svgEl("path", {
        d: "M 15 13 C 15 24, 20 29, 31 29 L 31 25 L 26.5 23.5 L 24.5 25.5 C 21.8 24.3, 19.7 22.2, 18.5 19.5 L 20.5 17.5 L 19 13 Z",
        fill: "none",
        stroke: "var(--color-info)",
        "stroke-width": "1.75",
        "stroke-linejoin": "round"
      })
    );
    return svg;
  }

  function buildLogicalAxisSvg(dir) {
    var isRtl = dir === "rtl";
    var width = 760;
    var height = 104;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "CSS logical property inline axis diagram currently set to " +
        dir.toUpperCase()
    });
    svg.appendChild(svgEl("title", null, "CSS Logical Properties Axis Mapping"));

    /* Outer box */
    svg.appendChild(
      svgEl("rect", {
        x: 16,
        y: 12,
        width: width - 32,
        height: 78,
        rx: 8,
        class: "svg-box"
      })
    );

    /* Accent inline-start edge bar */
    var startEdgeX = isRtl ? width - 24 : 16;
    svg.appendChild(
      svgEl("rect", {
        x: startEdgeX,
        y: 12,
        width: 8,
        height: 78,
        rx: 3,
        fill: "var(--color-accent)"
      })
    );

    /* Left & Right edge labels */
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 34,
          y: 38,
          "font-size": "11.5",
          "font-weight": "700",
          fill: isRtl ? "var(--color-text-muted)" : "var(--color-accent)"
        },
        isRtl ? "inline-end (Physical Left)" : "inline-start (Physical Left)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 34,
          y: 55,
          "font-size": "10.5",
          class: "svg-mono svg-muted"
        },
        isRtl ? "nav end · progress end" : "border-inline-start · Back arrow"
      )
    );

    svg.appendChild(
      svgEl(
        "text",
        {
          x: width - 34,
          y: 38,
          "text-anchor": "end",
          "font-size": "11.5",
          "font-weight": "700",
          fill: isRtl ? "var(--color-accent)" : "var(--color-text-muted)"
        },
        isRtl ? "inline-start (Physical Right)" : "inline-end (Physical Right)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: width - 34,
          y: 55,
          "text-anchor": "end",
          "font-size": "10.5",
          class: "svg-mono svg-muted"
        },
        isRtl ? "border-inline-start · Back arrow" : "nav end · progress end"
      )
    );

    /* Center reading-flow arrow */
    var arrowY = 74;
    svg.appendChild(
      svgEl("line", {
        x1: 260,
        y1: arrowY,
        x2: 500,
        y2: arrowY,
        stroke: "var(--color-accent)",
        "stroke-width": "2"
      })
    );
    if (isRtl) {
      svg.appendChild(
        svgEl("polygon", { points: "264,69 252,74 264,79", fill: "var(--color-accent)" })
      );
    } else {
      svg.appendChild(
        svgEl("polygon", { points: "496,69 508,74 496,79", fill: "var(--color-accent)" })
      );
    }
    svg.appendChild(
      svgEl(
        "text",
        {
          x: width / 2,
          y: arrowY - 8,
          "text-anchor": "middle",
          "font-size": "10.5",
          "font-weight": "600",
          fill: "var(--color-accent)"
        },
        isRtl
          ? 'dir="rtl" · Reading & progress flow Right → Left'
          : 'dir="ltr" · Reading & progress flow Left → Right'
      )
    );

    return svg;
  }

  function buildPluralMatrixSvg(count) {
    var width = 760;
    var height = 188;
    var labelW = 148;
    var cols = CLDR_CATEGORIES.length;
    var colGap = 8;
    var padEnd = 16;
    var colW = (width - labelW - padEnd - colGap * (cols - 1)) / cols;
    var headerY = 24;
    var rowH = 38;
    var rowGap = 12;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "CLDR plural category matrix for count " +
        count +
        " across English, Polish, and Arabic"
    });
    svg.appendChild(
      svgEl("title", null, "CLDR Plural Categories Matrix (English, Polish, Arabic)")
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Matrix mapping count " +
          count +
          " to active CLDR plural categories across English (2 forms), Polish (3 integer forms), and Arabic (6 forms)."
      )
    );

    /* Column headers */
    CLDR_CATEGORIES.forEach(function (cat, ci) {
      var cx = labelW + ci * (colW + colGap) + colW / 2;
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx.toFixed(1),
            y: headerY,
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "700",
            class: "svg-mono svg-muted"
          },
          cat
        )
      );
    });

    /* Language rows */
    LANG_CONFIG.forEach(function (lang, ri) {
      var y = headerY + 14 + ri * (rowH + rowGap);
      var activeCat = lang.ruleFor(count);

      svg.appendChild(
        svgEl(
          "text",
          { x: 10, y: y + 16, "font-size": "12.5", "font-weight": "700" },
          lang.name + " (" + lang.code + ")"
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          { x: 10, y: y + 31, "font-size": "10", class: "svg-mono svg-muted" },
          lang.formsLabel
        )
      );

      CLDR_CATEGORIES.forEach(function (cat, ci) {
        var x = labelW + ci * (colW + colGap);
        var supported = lang.supported.indexOf(cat) !== -1;
        var isActive = cat === activeCat;

        var rect = svgEl("rect", {
          x: x.toFixed(1),
          y: y,
          width: colW.toFixed(1),
          height: rowH,
          rx: 6,
          class: isActive ? "svg-box--accent" : "svg-box"
        });
        if (!supported) {
          rect.setAttribute("opacity", "0.35");
          rect.setAttribute("stroke-dasharray", "4 3");
        }
        svg.appendChild(rect);

        svg.appendChild(
          svgEl(
            "text",
            {
              x: (x + colW / 2).toFixed(1),
              y: y + 23,
              "text-anchor": "middle",
              "font-size": isActive ? "11.5" : "10.5",
              "font-weight": isActive ? "700" : "500",
              class: isActive ? "svg-mono" : "svg-mono svg-muted",
              fill: isActive ? "var(--color-accent)" : undefined
            },
            !supported ? "—" : isActive ? "● " + count : cat
          )
        );
      });
    });

    return svg;
  }

  function resolveMountTarget(container) {
    var existingMount = container.querySelector("[data-lab-mount]");
    if (existingMount) {
      existingMount.innerHTML = "";
      return existingMount;
    }

    container.innerHTML = "";
    if (!container.classList.contains("lab-slot")) {
      container.classList.add("lab-slot");
    }

    var header = htmlEl("div", "lab-header");
    header.appendChild(
      htmlEl("h3", "lab-title", "LTR ↔ RTL Logical Properties & Multilingual Plurals")
    );
    header.appendChild(htmlEl("span", "lab-tag", "Interactive Lab"));
    container.appendChild(header);

    var stage = htmlEl("div", "lab-stage");
    stage.setAttribute("data-lab-mount", "");
    container.appendChild(stage);

    return stage;
  }

  function mountLab(container) {
    if (!container || container.dataset.labMounted === "true") {
      return;
    }
    container.dataset.labMounted = "true";
    injectStyles();

    var mountTarget = resolveMountTarget(container);
    var root = htmlEl("div", "qc-ch12");
    mountTarget.appendChild(root);

    /* =====================================================================
       SECTION 1: Interactive LTR <-> RTL Mirroring Card
       ===================================================================== */
    var dirState = "ltr";

    var p1 = htmlEl("section", "qc-ch12-panel");
    p1.setAttribute("aria-label", "LTR to RTL layout mirroring card");
    var p1Head = htmlEl("div", "qc-ch12-head");
    p1Head.appendChild(
      htmlEl("h4", "qc-ch12-title", "1. LTR ↔ RTL Mirroring with CSS Logical Properties")
    );
    p1Head.appendChild(
      htmlEl(
        "p",
        "qc-ch12-note",
        "Navigation, back arrow, and progress flip automatically; clock and phone number stay fixed."
      )
    );
    p1.appendChild(p1Head);

    var dirControls = htmlEl("div", "qc-ch12-controls");
    var dirSeg = htmlEl("div", "lab-segmented");
    dirSeg.setAttribute("role", "group");
    dirSeg.setAttribute("aria-label", "Writing direction");

    var btnLtr = htmlEl("button", "lab-btn", 'LTR · English (dir="ltr")');
    btnLtr.type = "button";
    var btnRtl = htmlEl("button", "lab-btn", 'RTL · Arabic (dir="rtl")');
    btnRtl.type = "button";
    dirSeg.appendChild(btnLtr);
    dirSeg.appendChild(btnRtl);
    dirControls.appendChild(dirSeg);
    p1.appendChild(dirControls);

    /* Live Mirroring Card */
    var card = htmlEl("div", "qc-ch12-mirror-card");

    /* Nav Bar (Flips) */
    var nav = htmlEl("div", "qc-ch12-nav");
    var navStart = htmlEl("div", "qc-ch12-nav-start");
    var backBtn = htmlEl("span", "qc-ch12-back-btn");
    var backText = htmlEl("span", "", "Back");
    backBtn.appendChild(buildArrowIcon(false));
    backBtn.appendChild(backText);

    var crumb = htmlEl("span", "qc-ch12-crumb");
    var crumbRoot = htmlEl("span", "", "Chapters");
    var crumbLeaf = htmlEl("span", "", "Global UI");
    crumb.appendChild(crumbRoot);
    crumb.appendChild(buildArrowIcon(true));
    crumb.appendChild(crumbLeaf);

    navStart.appendChild(backBtn);
    navStart.appendChild(crumb);

    var navEnd = htmlEl("div", "qc-ch12-nav-end");
    var navFlipBadge = htmlEl("span", "lab-badge lab-badge--warning", "Nav & Back Arrow: Flips");
    navEnd.appendChild(navFlipBadge);

    nav.appendChild(navStart);
    nav.appendChild(navEnd);
    card.appendChild(nav);

    /* Progress Bar (Flips) */
    var progBlock = htmlEl("div", "qc-ch12-progress-block");
    var progMeta = htmlEl("div", "qc-ch12-progress-meta");
    var progLabel = htmlEl("span", "", "Chapter progress · 68%");
    var progBadge = htmlEl("span", "lab-badge lab-badge--warning", "Progress Bar: Flips");
    progMeta.appendChild(progLabel);
    progMeta.appendChild(progBadge);

    var progTrack = htmlEl("div", "qc-ch12-progress-track");
    var progFill = htmlEl("span", "qc-ch12-progress-fill");
    progTrack.appendChild(progFill);
    progBlock.appendChild(progMeta);
    progBlock.appendChild(progTrack);
    card.appendChild(progBlock);

    /* Logical-property callout */
    var callout = htmlEl("p", "qc-ch12-callout", "");
    card.appendChild(callout);

    /* Fixed (Non-Mirrored) Elements: Clock + Phone Number */
    var fixedGrid = htmlEl("div", "qc-ch12-fixed-grid");

    var clockBox = htmlEl("div", "qc-ch12-fixed-box");
    clockBox.appendChild(buildClockSvg());
    var clockInfo = htmlEl("div", "qc-ch12-fixed-info");
    var clockTitle = htmlEl("span", "qc-ch12-fixed-label", "Local Time · 10:10");
    var clockBadge = htmlEl("span", "lab-badge lab-badge--info", "Clock: Stays Fixed (Clockwise)");
    clockInfo.appendChild(clockTitle);
    clockInfo.appendChild(clockBadge);
    clockBox.appendChild(clockInfo);

    var phoneBox = htmlEl("div", "qc-ch12-fixed-box");
    phoneBox.appendChild(buildPhoneIconSvg());
    var phoneInfo = htmlEl("div", "qc-ch12-fixed-info");
    var phoneTitle = htmlEl("span", "qc-ch12-fixed-label", "Support Phone");
    var phoneBdi = document.createElement("bdi");
    phoneBdi.className = "qc-ch12-fixed-val";
    phoneBdi.setAttribute("dir", "ltr");
    phoneBdi.textContent = "+1 (415) 555-0194";
    var phoneBadge = htmlEl("span", "lab-badge lab-badge--info", 'Phone: Stays Fixed (dir="ltr")');
    phoneInfo.appendChild(phoneTitle);
    phoneInfo.appendChild(phoneBdi);
    phoneInfo.appendChild(phoneBadge);
    phoneBox.appendChild(phoneInfo);

    fixedGrid.appendChild(clockBox);
    fixedGrid.appendChild(phoneBox);
    card.appendChild(fixedGrid);

    p1.appendChild(card);

    var axisSvgWrap = htmlEl("div", "qc-ch12-svg-wrap");
    p1.appendChild(axisSvgWrap);

    function renderDirection() {
      var isRtl = dirState === "rtl";
      btnLtr.setAttribute("aria-pressed", String(!isRtl));
      btnRtl.setAttribute("aria-pressed", String(isRtl));

      card.setAttribute("dir", dirState);
      card.setAttribute("lang", isRtl ? "ar" : "en");

      backText.textContent = isRtl ? "رجوع" : "Back";
      crumbRoot.textContent = isRtl ? "الفصول" : "Chapters";
      crumbLeaf.textContent = isRtl ? "واجهات عالمية" : "Global UI";
      progLabel.textContent = isRtl ? "تقدم القراءة · 68%" : "Chapter progress · 68%";
      clockTitle.textContent = isRtl ? "الساعة · 10:10" : "Local Time · 10:10";
      phoneTitle.textContent = isRtl ? "هاتف الدعم" : "Support Phone";

      callout.textContent = isRtl
        ? "border-inline-start و padding-inline-start ينتقلان تلقائيًا إلى اليمين دون تغيير قواعد CSS."
        : "border-inline-start and padding-inline-start anchor to the reading start edge with zero duplicate CSS rules.";

      axisSvgWrap.innerHTML = "";
      axisSvgWrap.appendChild(buildLogicalAxisSvg(dirState));
    }

    btnLtr.addEventListener("click", function () {
      dirState = "ltr";
      renderDirection();
    });
    btnRtl.addEventListener("click", function () {
      dirState = "rtl";
      renderDirection();
    });

    root.appendChild(p1);
    renderDirection();

    /* =====================================================================
       SECTION 2: Polish / Arabic / English Plural Count Selector
       ===================================================================== */
    var selectedCount = 2;

    var p2 = htmlEl("section", "qc-ch12-panel");
    p2.setAttribute("aria-label", "Multilingual pluralization count selector");
    var p2Head = htmlEl("div", "qc-ch12-head");
    p2Head.appendChild(
      htmlEl("h4", "qc-ch12-title", "2. English, Polish & Arabic Plural Rules (Intl.PluralRules)")
    );
    p2Head.appendChild(
      htmlEl(
        "p",
        "qc-ch12-note",
        "Select a count to see why English's two-branch ternary (n === 1) breaks in Polish and Arabic."
      )
    );
    p2.appendChild(p2Head);

    var countControls = htmlEl("div", "qc-ch12-controls");
    countControls.appendChild(htmlEl("span", "lab-label", "Count:"));
    var countSeg = htmlEl("div", "lab-segmented");
    countSeg.setAttribute("role", "group");
    countSeg.setAttribute("aria-label", "Plural count selector");
    var countBtns = [];

    var matrixWrap = htmlEl("div", "qc-ch12-svg-wrap");
    var pluralCards = htmlEl("div", "qc-ch12-plural-cards");
    pluralCards.setAttribute("aria-live", "polite");

    function renderPlurals() {
      countBtns.forEach(function (item) {
        item.btn.setAttribute("aria-pressed", String(item.count === selectedCount));
      });

      matrixWrap.innerHTML = "";
      matrixWrap.appendChild(buildPluralMatrixSvg(selectedCount));

      pluralCards.innerHTML = "";
      LANG_CONFIG.forEach(function (lang) {
        var cat = lang.ruleFor(selectedCount);
        var formatted = lang.format(selectedCount, cat);

        var c = htmlEl("div", "qc-ch12-plural-card");
        var top = htmlEl("div", "qc-ch12-plural-top");
        top.appendChild(
          htmlEl("span", "qc-ch12-plural-lang", lang.name + " (" + lang.code + ")")
        );
        top.appendChild(htmlEl("span", "lab-badge lab-badge--info", "CLDR: " + cat));
        c.appendChild(top);

        var phrase = htmlEl("p", "qc-ch12-plural-phrase", formatted.text);
        phrase.setAttribute("dir", lang.dir);
        phrase.setAttribute("lang", lang.code);
        c.appendChild(phrase);

        c.appendChild(htmlEl("p", "qc-ch12-plural-gloss", formatted.gloss));
        c.appendChild(htmlEl("p", "qc-ch12-plural-rule", formatted.rule));
        pluralCards.appendChild(c);
      });
    }

    COUNTS.forEach(function (n) {
      var btn = htmlEl("button", "lab-btn", String(n));
      btn.type = "button";
      btn.addEventListener("click", function () {
        selectedCount = n;
        renderPlurals();
      });
      countSeg.appendChild(btn);
      countBtns.push({ btn: btn, count: n });
    });

    countControls.appendChild(countSeg);
    p2.appendChild(countControls);
    p2.appendChild(matrixWrap);
    p2.appendChild(pluralCards);

    root.appendChild(p2);
    renderPlurals();
  }

  function initAll() {
    var nodes = document.querySelectorAll('[data-lab="' + LAB_ID + '"]');
    nodes.forEach(mountLab);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }

  window.QuietCraftLabs = window.QuietCraftLabs || {};
  window.QuietCraftLabs[LAB_ID] = mountLab;
})();
