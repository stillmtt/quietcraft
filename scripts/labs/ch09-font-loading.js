/* ==========================================================================
   The Quiet Craft — Chapter 9 Interactive Lab
   Font Loading Timelines (FOIT vs FOUT vs font-display: swap),
   unicode-range Slicing (80 KB Latin vs 240 KB total; 80% Japanese reduction),
   and System Weight Slider.
   Pure vanilla JS + inline SVG, zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch09-font-loading";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-" + LAB_ID;

  var MAX_TIME = 4.5;
  var FOIT_BLOCK_LIMIT = 3.0;
  var SWAP_BLOCK_LIMIT = 0.1;

  var NETWORK_PRESETS = [
    { id: "fast", label: "Fast 4G (0.9s)", arrival: 0.9 },
    { id: "slow3g", label: "Slow 3G (2.4s)", arrival: 2.4 },
    { id: "congested", label: "Congested (3.6s)", arrival: 3.6 }
  ];

  var UNICODE_SLICES = [
    {
      id: "latin",
      label: "Basic Latin",
      range: "U+0000–00FF",
      kb: 80,
      required: true,
      tone: "accent"
    },
    {
      id: "latin-ext",
      label: "Latin Extended",
      range: "U+0100–024F",
      kb: 45,
      required: false,
      tone: "info"
    },
    {
      id: "cyrillic",
      label: "Cyrillic",
      range: "U+0400–04FF",
      kb: 55,
      required: false,
      tone: "warning"
    },
    {
      id: "greek",
      label: "Greek & Symbols",
      range: "U+0370–03FF",
      kb: 60,
      required: false,
      tone: "muted"
    }
  ];

  var WEIGHT_PRESETS = [
    { value: 300, name: "Light" },
    { value: 400, name: "Regular" },
    { value: 500, name: "Medium" },
    { value: 600, name: "SemiBold" },
    { value: 700, name: "Bold" },
    { value: 900, name: "Black" }
  ];

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".qc-ch09 { display: grid; gap: var(--space-6); font-family: var(--font-ui); color: var(--color-text); }",
      ".qc-ch09-panel { display: grid; gap: var(--space-4); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); }",
      ".qc-ch09-panel-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); }",
      ".qc-ch09-panel-title { margin: 0; font-size: var(--text-sm); font-weight: 600; color: var(--color-text); }",
      ".qc-ch09-panel-note { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch09-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }",
      ".qc-ch09-slider-row { display: grid; grid-template-columns: auto minmax(8rem, 1fr) auto; align-items: center; gap: var(--space-3); }",
      ".qc-ch09-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: var(--text-xs); }",
      ".qc-ch09-svg-wrap { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); padding-block: var(--space-3); padding-inline: var(--space-3); }",
      ".qc-ch09-preview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(12.5rem, 1fr)); gap: var(--space-3); }",
      ".qc-ch09-card { display: grid; gap: var(--space-2); padding-block: var(--space-3); padding-inline: var(--space-3); background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); }",
      ".qc-ch09-card-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }",
      ".qc-ch09-card-title { font-size: var(--text-xs); font-weight: 600; color: var(--color-text); }",
      ".qc-ch09-specimen-box { position: relative; min-block-size: 4.5rem; padding-block: var(--space-2); padding-inline: var(--space-3); background-color: var(--color-bg); border: var(--border-thin) dashed var(--color-border); border-radius: var(--radius-xs); overflow: hidden; }",
      ".qc-ch09-specimen-text { margin: 0; font-size: 1rem; line-height: 1.45; color: var(--color-text); transition: opacity var(--duration-fast) var(--ease-standard); }",
      ".qc-ch09-specimen-text--blank { opacity: 0; }",
      ".qc-ch09-specimen-text--fallback { font-family: var(--font-sans); letter-spacing: 0.015em; opacity: 1; }",
      ".qc-ch09-specimen-text--webfont { font-family: var(--font-serif); letter-spacing: -0.005em; opacity: 1; }",
      ".qc-ch09-ghost { position: absolute; inset-block-start: var(--space-2); inset-inline: var(--space-3); font-size: var(--text-xs); font-style: italic; color: var(--color-danger); pointer-events: none; }",
      ".qc-ch09-slice-checks { display: flex; flex-wrap: wrap; gap: var(--space-2); }",
      ".qc-ch09-chip { display: inline-flex; align-items: center; gap: var(--space-2); padding-block: var(--space-1); padding-inline: var(--space-3); border-radius: var(--radius-pill); border: var(--border-thin) solid var(--color-border-strong); background-color: var(--color-surface-elevated); color: var(--color-text); font-size: var(--text-xs); font-weight: 500; cursor: pointer; }",
      ".qc-ch09-chip[aria-pressed='true'] { background-color: var(--color-accent-soft); border-color: var(--color-accent); color: var(--color-accent); font-weight: 600; }",
      ".qc-ch09-chip[data-locked='true'] { cursor: default; }",
      ".qc-ch09-weight-stage { display: grid; gap: var(--space-3); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); }",
      ".qc-ch09-weight-sample { margin: 0; font-family: var(--font-sans); font-size: clamp(1.15rem, 1rem + 0.8vw, 1.5rem); line-height: 1.35; letter-spacing: -0.01em; color: var(--color-text); }",
      ".qc-ch09-weight-sub { margin: 0; font-family: var(--font-sans); font-size: var(--text-sm); line-height: 1.5; color: var(--color-text-muted); }",
      ".qc-ch09-code-pill { display: inline-block; padding-block: 0.2rem; padding-inline: var(--space-2); background-color: var(--color-code-bg); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-xs); font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text); }",
      "@media (max-width: 36rem) { .qc-ch09-slider-row { grid-template-columns: 1fr; } }",
      "@media (prefers-reduced-motion: reduce) { .qc-ch09-specimen-text { transition: none; } }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function svgEl(tag, attrs, text) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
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

  function getStrategyPhase(strategy, timeSec, arrivalSec) {
    if (strategy === "foit") {
      var blockEnd = Math.min(arrivalSec, FOIT_BLOCK_LIMIT);
      if (timeSec < blockEnd) {
        return { state: "blank", label: "Invisible (Block)", badge: "lab-badge--danger" };
      }
      if (timeSec < arrivalSec) {
        return { state: "fallback", label: "Fallback (3s timeout)", badge: "lab-badge--warning" };
      }
      return { state: "webfont", label: "Webfont Painted", badge: "lab-badge--success" };
    }

    if (strategy === "fout") {
      if (timeSec < arrivalSec) {
        return { state: "fallback", label: "Fallback Readable", badge: "lab-badge--info" };
      }
      return { state: "webfont", label: "Webfont Swapped", badge: "lab-badge--success" };
    }

    /* font-display: swap */
    if (timeSec < Math.min(SWAP_BLOCK_LIMIT, arrivalSec)) {
      return { state: "blank", label: "100ms Block Sliver", badge: "lab-badge--warning" };
    }
    if (timeSec < arrivalSec) {
      return { state: "fallback", label: "Fallback Readable", badge: "lab-badge--info" };
    }
    return { state: "webfont", label: "Webfont Swapped", badge: "lab-badge--success" };
  }

  function buildTimelineSvg(arrivalSec, currentTimeSec) {
    var width = 760;
    var height = 248;
    var padStart = 152;
    var padEnd = 24;
    var trackW = width - padStart - padEnd;
    var topY = 38;
    var laneH = 38;
    var laneGap = 18;

    function xFor(sec) {
      var clamped = Math.max(0, Math.min(MAX_TIME, sec));
      return padStart + (clamped / MAX_TIME) * trackW;
    }

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "Font loading timeline from 0 to 4.5 seconds comparing FOIT, FOUT, and font-display swap"
    });
    svg.appendChild(
      svgEl("title", null, "FOIT vs FOUT vs font-display: swap Timeline (0s to 4.5s)")
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Three horizontal timelines showing invisible block periods, system fallback visibility, and webfont swap timing between 0 and 4.5 seconds."
      )
    );

    /* Background grid & time axis ticks */
    for (var tick = 0; tick <= 9; tick += 1) {
      var tVal = tick * 0.5;
      var tx = xFor(tVal);
      svg.appendChild(
        svgEl("line", {
          x1: tx.toFixed(1),
          y1: topY - 10,
          x2: tx.toFixed(1),
          y2: height - 34,
          class: "svg-grid-line"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: tx.toFixed(1),
            y: height - 16,
            "text-anchor": "middle",
            "font-size": "11",
            class: "svg-mono svg-muted"
          },
          tVal.toFixed(1) + "s"
        )
      );
    }

    /* 3.0s FOIT timeout marker */
    var x3s = xFor(FOIT_BLOCK_LIMIT);
    svg.appendChild(
      svgEl("line", {
        x1: x3s.toFixed(1),
        y1: topY - 14,
        x2: x3s.toFixed(1),
        y2: height - 34,
        stroke: "var(--color-warning)",
        "stroke-width": "1.25",
        "stroke-dasharray": "4 3"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: x3s.toFixed(1),
          y: 16,
          "text-anchor": "middle",
          "font-size": "10.5",
          fill: "var(--color-warning)",
          "font-weight": "600"
        },
        "3.0s block limit"
      )
    );

    /* Font arrival marker */
    var xArr = xFor(arrivalSec);
    svg.appendChild(
      svgEl("line", {
        x1: xArr.toFixed(1),
        y1: topY - 14,
        x2: xArr.toFixed(1),
        y2: height - 34,
        stroke: "var(--color-success)",
        "stroke-width": "1.5",
        "stroke-dasharray": "5 3"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: xArr.toFixed(1),
          y: 28,
          "text-anchor": "middle",
          "font-size": "10.5",
          fill: "var(--color-success)",
          "font-weight": "600"
        },
        "WOFF2 arrives (" + arrivalSec.toFixed(1) + "s)"
      )
    );

    /* Swimlane definitions */
    var foitBlockEnd = Math.min(arrivalSec, FOIT_BLOCK_LIMIT);
    var swapBlockEnd = Math.min(arrivalSec, SWAP_BLOCK_LIMIT);

    var lanes = [
      {
        title: "FOIT",
        sub: "font-display: block",
        segments: [
          {
            start: 0,
            end: foitBlockEnd,
            cls: "svg-box--danger",
            label: "Invisible (" + foitBlockEnd.toFixed(1) + "s)",
            textFill: "var(--color-danger)"
          }
        ]
          .concat(
            arrivalSec > FOIT_BLOCK_LIMIT
              ? [
                  {
                    start: FOIT_BLOCK_LIMIT,
                    end: arrivalSec,
                    cls: "svg-box--warning",
                    label: "Fallback",
                    textFill: "var(--color-warning)"
                  }
                ]
              : []
          )
          .concat([
            {
              start: arrivalSec,
              end: MAX_TIME,
              cls: "svg-box--success",
              label: "Webfont",
              textFill: "var(--color-success)"
            }
          ])
      },
      {
        title: "FOUT",
        sub: "Fallback first",
        segments: [
          {
            start: 0,
            end: arrivalSec,
            cls: "svg-box--info",
            label: "System fallback (readable at 0s)",
            textFill: "var(--color-info)"
          },
          {
            start: arrivalSec,
            end: MAX_TIME,
            cls: "svg-box--success",
            label: "Webfont swap",
            textFill: "var(--color-success)"
          }
        ]
      },
      {
        title: "swap",
        sub: "font-display: swap",
        segments: [
          {
            start: 0,
            end: swapBlockEnd,
            cls: "svg-box--warning",
            label: "",
            textFill: "var(--color-warning)"
          },
          {
            start: swapBlockEnd,
            end: arrivalSec,
            cls: "svg-box--info",
            label: "Fallback (readable at 0.1s)",
            textFill: "var(--color-info)"
          },
          {
            start: arrivalSec,
            end: MAX_TIME,
            cls: "svg-box--success",
            label: "Webfont swap",
            textFill: "var(--color-success)"
          }
        ]
      }
    ];

    lanes.forEach(function (lane, index) {
      var y = topY + index * (laneH + laneGap);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: 10,
            y: y + 16,
            "font-size": "13",
            "font-weight": "700"
          },
          lane.title
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 10,
            y: y + 31,
            "font-size": "10.5",
            class: "svg-mono svg-muted"
          },
          lane.sub
        )
      );

      lane.segments.forEach(function (seg) {
        var sx = xFor(seg.start);
        var ex = xFor(seg.end);
        var sw = Math.max(2, ex - sx);
        svg.appendChild(
          svgEl("rect", {
            x: sx.toFixed(1),
            y: y,
            width: sw.toFixed(1),
            height: laneH,
            rx: 5,
            class: seg.cls
          })
        );
        if (seg.label && sw >= 64) {
          svg.appendChild(
            svgEl(
              "text",
              {
                x: (sx + sw / 2).toFixed(1),
                y: y + 23,
                "text-anchor": "middle",
                "font-size": "11",
                "font-weight": "600",
                fill: seg.textFill
              },
              seg.label
            )
          );
        }
      });
    });

    /* Playhead */
    var xNow = xFor(currentTimeSec);
    svg.appendChild(
      svgEl("line", {
        x1: xNow.toFixed(1),
        y1: topY - 10,
        x2: xNow.toFixed(1),
        y2: height - 30,
        stroke: "var(--color-accent)",
        "stroke-width": "2.5"
      })
    );
    svg.appendChild(
      svgEl("circle", {
        cx: xNow.toFixed(1),
        cy: topY - 10,
        r: 5,
        fill: "var(--color-accent)"
      })
    );

    return svg;
  }

  function buildUnicodeSvg(activeSliceIds) {
    var width = 760;
    var height = 244;
    var barX = 160;
    var barW = 576;

    var totalKb = 240;
    var downloadedKb = 0;
    UNICODE_SLICES.forEach(function (s) {
      if (activeSliceIds[s.id]) {
        downloadedKb += s.kb;
      }
    });
    var savedPct = Math.round(((totalKb - downloadedKb) / totalKb) * 100);

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "unicode-range font subsetting diagram showing 80 KB Basic Latin vs 240 KB full font and 80 percent Japanese reduction"
    });
    svg.appendChild(
      svgEl(
        "title",
        null,
        "unicode-range Slicing: 80 KB Latin vs 240 KB Full Font & 80% Japanese Reduction"
      )
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Visual comparison of monolithic 240 KB multilingual font versus sliced 80 KB Basic Latin transfer, plus Japanese 2,400 KB font reduced by 80% to 480 KB via dynamic unicode-range chunks."
      )
    );

    /* Section 1: 240 KB Multilingual font sliced */
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 24, "font-size": "12", "font-weight": "700" },
        "Multilingual WOFF2"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 40, "font-size": "10.5", class: "svg-mono svg-muted" },
        "240 KB total bundle"
      )
    );

    var cursorX = barX;
    UNICODE_SLICES.forEach(function (slice) {
      var segW = (slice.kb / totalKb) * barW;
      var active = Boolean(activeSliceIds[slice.id]);
      var fillClass = active
        ? slice.tone === "accent"
          ? "svg-box--accent"
          : slice.tone === "info"
            ? "svg-box--info"
            : slice.tone === "warning"
              ? "svg-box--warning"
              : "svg-box--success"
        : "svg-box";

      var rect = svgEl("rect", {
        x: (cursorX + 1).toFixed(1),
        y: 12,
        width: Math.max(4, segW - 2).toFixed(1),
        height: 46,
        rx: 5,
        class: fillClass
      });
      if (!active) {
        rect.setAttribute("stroke-dasharray", "4 3");
        rect.setAttribute("opacity", "0.55");
      }
      svg.appendChild(rect);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cursorX + segW / 2).toFixed(1),
            y: 31,
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": active ? "700" : "500",
            class: active ? "" : "svg-muted"
          },
          slice.label + " · " + slice.kb + " KB"
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cursorX + segW / 2).toFixed(1),
            y: 47,
            "text-anchor": "middle",
            "font-size": "9.5",
            class: "svg-mono svg-muted"
          },
          active ? slice.range + " (loaded)" : "skipped"
        )
      );

      cursorX += segW;
    });

    /* Downloaded summary bar for Multilingual */
    var dlW = (downloadedKb / totalKb) * barW;
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 84, "font-size": "11.5", "font-weight": "600" },
        "Page Transfer"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 99, "font-size": "10.5", class: "svg-mono svg-muted" },
        downloadedKb + " KB / 240 KB"
      )
    );
    svg.appendChild(
      svgEl("rect", {
        x: barX,
        y: 72,
        width: barW,
        height: 28,
        rx: 5,
        fill: "var(--color-surface)",
        stroke: "var(--color-border)"
      })
    );
    svg.appendChild(
      svgEl("rect", {
        x: barX,
        y: 72,
        width: dlW.toFixed(1),
        height: 28,
        rx: 5,
        class: "svg-box--accent"
      })
    );
    var fitsOutside = barX + dlW <= width - 215;
    svg.appendChild(
      svgEl(
        "text",
        {
          x: (fitsOutside ? barX + dlW + 10 : barX + dlW - 10).toFixed(1),
          y: 90,
          "text-anchor": fitsOutside ? "start" : "end",
          "font-size": "11",
          "font-weight": "600",
          fill: savedPct > 0 ? "var(--color-success)" : "var(--color-accent)"
        },
        savedPct > 0 ? "−" + savedPct + "% saved (" + (totalKb - downloadedKb) + " KB skipped)" : "0% saved (full 240 KB)"
      )
    );

    /* Divider */
    svg.appendChild(
      svgEl("line", {
        x1: 10,
        y1: 122,
        x2: width - 10,
        y2: 122,
        stroke: "var(--color-border)",
        "stroke-width": "1"
      })
    );

    /* Section 2: Japanese Dynamic Subsetting (80% reduction) */
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 148, "font-size": "12", "font-weight": "700" },
        "Japanese CJK Font"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 164, "font-size": "10.5", class: "svg-mono svg-muted" },
        "~7,000+ glyphs"
      )
    );

    /* Full Japanese font bar (2,400 KB) */
    svg.appendChild(
      svgEl("rect", {
        x: barX,
        y: 136,
        width: barW,
        height: 32,
        rx: 5,
        class: "svg-box--danger"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: barX + 12,
          y: 156,
          "font-size": "11",
          "font-weight": "600",
          fill: "var(--color-danger)"
        },
        "Monolithic CJK WOFF2: ~2,400 KB (100% downloaded upfront)"
      )
    );

    /* Sliced Japanese bar (20% loaded -> 80% reduction) */
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 198, "font-size": "11.5", "font-weight": "600" },
        "Sliced Chunks"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 10, y: 214, "font-size": "10.5", class: "svg-mono svg-muted" },
        "~100 ranges"
      )
    );

    /* Draw 20 mini slices to represent frequency-based unicode-range blocks */
    var sliceCount = 20;
    var gap = 3;
    var miniW = (barW - gap * (sliceCount - 1)) / sliceCount;
    for (var i = 0; i < sliceCount; i += 1) {
      var isUsed = i < 4; /* 4 of 20 = 20% loaded => 80% reduction */
      var mx = barX + i * (miniW + gap);
      var miniRect = svgEl("rect", {
        x: mx.toFixed(1),
        y: 184,
        width: miniW.toFixed(1),
        height: 32,
        rx: 3,
        class: isUsed ? "svg-box--success" : "svg-box"
      });
      if (!isUsed) {
        miniRect.setAttribute("opacity", "0.45");
        miniRect.setAttribute("stroke-dasharray", "3 2");
      }
      svg.appendChild(miniRect);
    }

    var usedRight = barX + 4 * (miniW + gap) - gap;
    svg.appendChild(
      svgEl(
        "text",
        {
          x: (usedRight + 12).toFixed(1),
          y: 204,
          "font-size": "11.5",
          "font-weight": "700",
          fill: "var(--color-success)"
        },
        "~480 KB loaded (20%) → 80% Japanese transfer reduction"
      )
    );

    return svg;
  }

  function buildWeightGaugeSvg(weight) {
    var width = 720;
    var height = 56;
    var padX = 28;
    var trackW = width - padX * 2;
    var ratio = (weight - 100) / 800;
    var knobX = padX + ratio * trackW;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label": "Font weight axis gauge at weight " + weight
    });

    svg.appendChild(
      svgEl("line", {
        x1: padX,
        y1: 22,
        x2: width - padX,
        y2: 22,
        stroke: "var(--color-border-strong)",
        "stroke-width": "4",
        "stroke-linecap": "round"
      })
    );
    svg.appendChild(
      svgEl("line", {
        x1: padX,
        y1: 22,
        x2: knobX.toFixed(1),
        y2: 22,
        stroke: "var(--color-accent)",
        "stroke-width": "4",
        "stroke-linecap": "round"
      })
    );

    for (var w = 100; w <= 900; w += 100) {
      var tx = padX + ((w - 100) / 800) * trackW;
      svg.appendChild(
        svgEl("line", {
          x1: tx.toFixed(1),
          y1: 15,
          x2: tx.toFixed(1),
          y2: 29,
          stroke: w === weight ? "var(--color-accent)" : "var(--color-border-strong)",
          "stroke-width": w === weight ? "2" : "1"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: tx.toFixed(1),
            y: 47,
            "text-anchor": "middle",
            "font-size": "10.5",
            class: "svg-mono " + (w === weight ? "" : "svg-muted"),
            "font-weight": w === weight ? "700" : "400"
          },
          String(w)
        )
      );
    }

    svg.appendChild(
      svgEl("circle", {
        cx: knobX.toFixed(1),
        cy: 22,
        r: 7,
        fill: "var(--color-accent)",
        stroke: "var(--color-surface-elevated)",
        "stroke-width": "2"
      })
    );

    return svg;
  }

  function weightNameFor(val) {
    if (val <= 150) return "Thin";
    if (val <= 250) return "ExtraLight";
    if (val <= 350) return "Light";
    if (val <= 450) return "Regular";
    if (val <= 550) return "Medium";
    if (val <= 650) return "SemiBold";
    if (val <= 750) return "Bold";
    if (val <= 850) return "ExtraBold";
    return "Black";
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
      htmlEl("h3", "lab-title", "Font Loading Timeline, unicode-range Slicing & System Weight")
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
    var root = htmlEl("div", "qc-ch09");
    mountTarget.appendChild(root);

    /* =====================================================================
       SECTION 1: Interactive 0s–4.5s Timeline (FOIT vs FOUT vs swap)
       ===================================================================== */
    var timelineState = {
      time: 1.4,
      arrival: 2.4,
      playing: false,
      rafId: null,
      stepTimer: null,
      lastTs: 0
    };

    var p1 = htmlEl("section", "qc-ch09-panel");
    p1.setAttribute("aria-label", "Font loading timeline simulator");
    var p1Head = htmlEl("div", "qc-ch09-panel-head");
    p1Head.appendChild(
      htmlEl("h4", "qc-ch09-panel-title", "1. FOUT vs FOIT vs font-display: swap (0.0s – 4.5s)")
    );
    p1Head.appendChild(
      htmlEl(
        "p",
        "qc-ch09-panel-note",
        "Scrub or play the timeline to compare when readers can actually start reading."
      )
    );
    p1.appendChild(p1Head);

    var controls1 = htmlEl("div", "qc-ch09-controls");

    var playBtn = htmlEl("button", "lab-btn lab-btn--primary", "Play 0s → 4.5s");
    playBtn.type = "button";
    var resetBtn = htmlEl("button", "lab-btn", "Reset");
    resetBtn.type = "button";
    controls1.appendChild(playBtn);
    controls1.appendChild(resetBtn);

    var presetGroup = htmlEl("div", "lab-segmented");
    presetGroup.setAttribute("role", "group");
    presetGroup.setAttribute("aria-label", "Simulated webfont arrival speed");
    var presetBtns = [];

    NETWORK_PRESETS.forEach(function (preset) {
      var btn = htmlEl("button", "lab-btn", preset.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(preset.arrival === timelineState.arrival));
      btn.addEventListener("click", function () {
        timelineState.arrival = preset.arrival;
        presetBtns.forEach(function (item) {
          item.btn.setAttribute("aria-pressed", String(item.arrival === timelineState.arrival));
        });
        renderTimeline();
      });
      presetGroup.appendChild(btn);
      presetBtns.push({ btn: btn, arrival: preset.arrival });
    });
    controls1.appendChild(presetGroup);
    p1.appendChild(controls1);

    var sliderRow = htmlEl("div", "qc-ch09-slider-row");
    var timeSliderId = "qc-ch09-time-" + Math.random().toString(36).slice(2, 7);
    var timeLabel = htmlEl("label", "lab-label", "Timeline position");
    timeLabel.setAttribute("for", timeSliderId);
    var timeSlider = document.createElement("input");
    timeSlider.type = "range";
    timeSlider.id = timeSliderId;
    timeSlider.className = "lab-slider";
    timeSlider.min = "0";
    timeSlider.max = String(MAX_TIME);
    timeSlider.step = "0.05";
    timeSlider.value = String(timelineState.time);
    var timeValueEl = htmlEl("span", "qc-ch09-mono", "1.40s / 4.50s");
    timeValueEl.setAttribute("aria-live", "polite");
    sliderRow.appendChild(timeLabel);
    sliderRow.appendChild(timeSlider);
    sliderRow.appendChild(timeValueEl);
    p1.appendChild(sliderRow);

    var timelineSvgWrap = htmlEl("div", "qc-ch09-svg-wrap");
    p1.appendChild(timelineSvgWrap);

    /* Live 3-card rendering comparison */
    var previewGrid = htmlEl("div", "qc-ch09-preview-grid");
    var strategies = [
      { key: "foit", title: "FOIT (block)" },
      { key: "fout", title: "FOUT (fallback first)" },
      { key: "swap", title: "font-display: swap" }
    ];
    var previewRefs = {};

    strategies.forEach(function (strat) {
      var card = htmlEl("div", "qc-ch09-card");
      var top = htmlEl("div", "qc-ch09-card-top");
      top.appendChild(htmlEl("span", "qc-ch09-card-title", strat.title));
      var badge = htmlEl("span", "lab-badge", "");
      top.appendChild(badge);
      card.appendChild(top);

      var box = htmlEl("div", "qc-ch09-specimen-box");
      var ghost = htmlEl("span", "qc-ch09-ghost", "Invisible text — layout reserved, glyphs hidden");
      var sample = htmlEl(
        "p",
        "qc-ch09-specimen-text",
        "Good typography disappears so the reader can think."
      );
      box.appendChild(ghost);
      box.appendChild(sample);
      card.appendChild(box);
      previewGrid.appendChild(card);

      previewRefs[strat.key] = { badge: badge, sample: sample, ghost: ghost };
    });
    p1.appendChild(previewGrid);

    /* Readouts */
    var readouts1 = htmlEl("div", "lab-readouts");
    function makeReadout(labelText) {
      var box = htmlEl("div", "lab-readout");
      box.appendChild(htmlEl("span", "lab-readout-label", labelText));
      var val = htmlEl("span", "lab-readout-value", "—");
      box.appendChild(val);
      return { box: box, val: val };
    }
    var rFoitBlank = makeReadout("FOIT Invisible Gap");
    var rSwapRead = makeReadout("swap First Readable");
    var rPlayback = makeReadout("Motion Mode");
    readouts1.appendChild(rFoitBlank.box);
    readouts1.appendChild(rSwapRead.box);
    readouts1.appendChild(rPlayback.box);
    p1.appendChild(readouts1);

    function stopPlayback() {
      timelineState.playing = false;
      if (timelineState.rafId !== null) {
        window.cancelAnimationFrame(timelineState.rafId);
        timelineState.rafId = null;
      }
      if (timelineState.stepTimer !== null) {
        window.clearInterval(timelineState.stepTimer);
        timelineState.stepTimer = null;
      }
      playBtn.textContent = "Play 0s → 4.5s";
    }

    function renderTimeline() {
      timeSlider.value = timelineState.time.toFixed(2);
      timeValueEl.textContent =
        timelineState.time.toFixed(2) + "s / " + MAX_TIME.toFixed(2) + "s";

      timelineSvgWrap.innerHTML = "";
      timelineSvgWrap.appendChild(
        buildTimelineSvg(timelineState.arrival, timelineState.time)
      );

      strategies.forEach(function (strat) {
        var phase = getStrategyPhase(
          strat.key,
          timelineState.time,
          timelineState.arrival
        );
        var ref = previewRefs[strat.key];
        ref.badge.className = "lab-badge " + phase.badge;
        ref.badge.textContent = phase.label;
        ref.sample.className =
          "qc-ch09-specimen-text qc-ch09-specimen-text--" + phase.state;
        ref.ghost.hidden = phase.state !== "blank";
      });

      var foitGap = Math.min(timelineState.arrival, FOIT_BLOCK_LIMIT);
      rFoitBlank.val.textContent = foitGap.toFixed(1) + "s blank";
      rSwapRead.val.textContent =
        Math.min(SWAP_BLOCK_LIMIT, timelineState.arrival).toFixed(1) + "s";
      rPlayback.val.textContent = prefersReducedMotion()
        ? "Reduced (stepped)"
        : "Smooth 60fps";
    }

    function startPlayback() {
      if (timelineState.playing) {
        stopPlayback();
        return;
      }
      if (timelineState.time >= MAX_TIME - 0.05) {
        timelineState.time = 0;
      }
      timelineState.playing = true;
      playBtn.textContent = "Pause";

      if (prefersReducedMotion()) {
        var milestones = [0, 0.1, 0.9, 1.5, timelineState.arrival, 3.0, MAX_TIME]
          .filter(function (v, idx, arr) {
            return arr.indexOf(v) === idx;
          })
          .sort(function (a, b) {
            return a - b;
          });
        var nextIdx = milestones.findIndex(function (m) {
          return m > timelineState.time + 0.01;
        });
        if (nextIdx === -1) {
          nextIdx = 0;
        }
        timelineState.time = milestones[nextIdx];
        renderTimeline();
        timelineState.stepTimer = window.setInterval(function () {
          nextIdx += 1;
          if (nextIdx >= milestones.length) {
            stopPlayback();
            return;
          }
          timelineState.time = milestones[nextIdx];
          renderTimeline();
        }, 650);
        return;
      }

      timelineState.lastTs = window.performance.now();
      function frame(now) {
        if (!timelineState.playing) {
          return;
        }
        var dt = (now - timelineState.lastTs) / 1000;
        timelineState.lastTs = now;
        timelineState.time = Math.min(MAX_TIME, timelineState.time + dt);
        renderTimeline();
        if (timelineState.time >= MAX_TIME) {
          stopPlayback();
          return;
        }
        timelineState.rafId = window.requestAnimationFrame(frame);
      }
      timelineState.rafId = window.requestAnimationFrame(frame);
    }

    playBtn.addEventListener("click", startPlayback);
    resetBtn.addEventListener("click", function () {
      stopPlayback();
      timelineState.time = 0;
      renderTimeline();
    });
    timeSlider.addEventListener("input", function () {
      stopPlayback();
      timelineState.time = parseFloat(timeSlider.value) || 0;
      renderTimeline();
    });

    root.appendChild(p1);
    renderTimeline();

    /* =====================================================================
       SECTION 2: unicode-range Slicing SVG (80 KB Latin vs 240 KB; 80% JP)
       ===================================================================== */
    var activeSlices = {
      latin: true,
      "latin-ext": false,
      cyrillic: false,
      greek: false
    };

    var p2 = htmlEl("section", "qc-ch09-panel");
    p2.setAttribute("aria-label", "unicode-range font subsetting diagram");
    var p2Head = htmlEl("div", "qc-ch09-panel-head");
    p2Head.appendChild(
      htmlEl(
        "h4",
        "qc-ch09-panel-title",
        "2. unicode-range Subsetting (80 KB Latin vs 240 KB Total · 80% Japanese Reduction)"
      )
    );
    p2Head.appendChild(
      htmlEl(
        "p",
        "qc-ch09-panel-note",
        "Toggle scripts present on a page — the browser only downloads matching slices."
      )
    );
    p2.appendChild(p2Head);

    var chipRow = htmlEl("div", "qc-ch09-slice-checks");
    chipRow.setAttribute("role", "group");
    chipRow.setAttribute("aria-label", "Scripts used on page");

    var unicodeSvgWrap = htmlEl("div", "qc-ch09-svg-wrap");

    function renderUnicode() {
      unicodeSvgWrap.innerHTML = "";
      unicodeSvgWrap.appendChild(buildUnicodeSvg(activeSlices));
    }

    UNICODE_SLICES.forEach(function (slice) {
      var chip = htmlEl(
        "button",
        "qc-ch09-chip",
        slice.label + " (" + slice.kb + " KB)"
      );
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(Boolean(activeSlices[slice.id])));
      if (slice.required) {
        chip.setAttribute("data-locked", "true");
        chip.title = "Base Latin slice is always required for English prose";
      }
      chip.addEventListener("click", function () {
        if (slice.required) {
          return;
        }
        activeSlices[slice.id] = !activeSlices[slice.id];
        chip.setAttribute("aria-pressed", String(activeSlices[slice.id]));
        renderUnicode();
      });
      chipRow.appendChild(chip);
    });

    p2.appendChild(chipRow);
    p2.appendChild(unicodeSvgWrap);
    root.appendChild(p2);
    renderUnicode();

    /* =====================================================================
       SECTION 3: System Weight Slider
       ===================================================================== */
    var currentWeight = 400;

    var p3 = htmlEl("section", "qc-ch09-panel");
    p3.setAttribute("aria-label", "System font weight slider");
    var p3Head = htmlEl("div", "qc-ch09-panel-head");
    p3Head.appendChild(
      htmlEl("h4", "qc-ch09-panel-title", "3. System & Variable Font Weight Explorer")
    );
    p3Head.appendChild(
      htmlEl(
        "p",
        "qc-ch09-panel-note",
        "Zero-byte system UI stack across weights 100–900 without loading separate static font files."
      )
    );
    p3.appendChild(p3Head);

    var wSliderRow = htmlEl("div", "qc-ch09-slider-row");
    var wSliderId = "qc-ch09-weight-" + Math.random().toString(36).slice(2, 7);
    var wLabel = htmlEl("label", "lab-label", "font-weight");
    wLabel.setAttribute("for", wSliderId);
    var wSlider = document.createElement("input");
    wSlider.type = "range";
    wSlider.id = wSliderId;
    wSlider.className = "lab-slider";
    wSlider.min = "100";
    wSlider.max = "900";
    wSlider.step = "10";
    wSlider.value = String(currentWeight);
    var wValueEl = htmlEl("span", "qc-ch09-mono", "400 · Regular");
    wValueEl.setAttribute("aria-live", "polite");
    wSliderRow.appendChild(wLabel);
    wSliderRow.appendChild(wSlider);
    wSliderRow.appendChild(wValueEl);
    p3.appendChild(wSliderRow);

    var wPresetBar = htmlEl("div", "lab-segmented");
    wPresetBar.setAttribute("role", "group");
    wPresetBar.setAttribute("aria-label", "Common font weight stops");
    var wPresetBtns = [];

    var wStage = htmlEl("div", "qc-ch09-weight-stage");
    var wSample = htmlEl(
      "p",
      "qc-ch09-weight-sample",
      "Sphinx of black quartz, judge my vow — 0123456789"
    );
    var wSub = htmlEl(
      "p",
      "qc-ch09-weight-sub",
      "System stacks render at 0 ms with zero network cost; variable fonts replace 6 separate static files with one interpolated wght axis."
    );
    var wGaugeWrap = htmlEl("div");
    var wCode = htmlEl("code", "qc-ch09-code-pill", "");

    wStage.appendChild(wSample);
    wStage.appendChild(wSub);
    wStage.appendChild(wGaugeWrap);
    wStage.appendChild(wCode);

    function renderWeight() {
      wSlider.value = String(currentWeight);
      var name = weightNameFor(currentWeight);
      wValueEl.textContent = currentWeight + " · " + name;
      wSample.style.fontWeight = String(currentWeight);
      wSub.style.fontWeight = String(Math.max(300, Math.min(700, currentWeight)));
      wCode.textContent =
        "font-family: var(--font-sans); font-weight: " +
        currentWeight +
        "; /* 0 KB extra download */";

      wGaugeWrap.innerHTML = "";
      wGaugeWrap.appendChild(buildWeightGaugeSvg(currentWeight));

      wPresetBtns.forEach(function (item) {
        item.btn.setAttribute("aria-pressed", String(item.value === currentWeight));
      });
    }

    WEIGHT_PRESETS.forEach(function (wp) {
      var btn = htmlEl("button", "lab-btn", wp.value + " " + wp.name);
      btn.type = "button";
      btn.addEventListener("click", function () {
        currentWeight = wp.value;
        renderWeight();
      });
      wPresetBar.appendChild(btn);
      wPresetBtns.push({ btn: btn, value: wp.value });
    });

    wSlider.addEventListener("input", function () {
      currentWeight = parseInt(wSlider.value, 10) || 400;
      renderWeight();
    });

    p3.appendChild(wPresetBar);
    p3.appendChild(wStage);
    root.appendChild(p3);
    renderWeight();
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
