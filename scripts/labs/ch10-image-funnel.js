/* ==========================================================================
   The Quiet Craft — Chapter 10 Interactive Lab
   Resolution & Decoded RAM Funnel (4000x3000px 12MP / 3MB JPEG / 48MB RAM
   -> 1080x810px / ~135KB WebP / ~100KB AVIF / 3.5MB RAM)
   + Desktop vs Mobile Art-Direction Crop Comparison SVG.
   Pure vanilla JS + inline SVG, zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch10-image-funnel";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-" + LAB_ID;

  var MASTER = {
    width: 4000,
    height: 3000,
    mp: 12.0,
    jpegKb: 3000,
    ramMb: 48.0
  };

  var TARGET_SLOTS = [
    {
      id: "1080",
      label: "1080 × 810 (Desktop Slot)",
      width: 1080,
      height: 810,
      jpegKb: 260,
      webpKb: 135,
      avifKb: 100
    },
    {
      id: "720",
      label: "720 × 540 (Tablet Slot)",
      width: 720,
      height: 540,
      jpegKb: 125,
      webpKb: 64,
      avifKb: 48
    },
    {
      id: "480",
      label: "480 × 360 (Mobile Slot)",
      width: 480,
      height: 360,
      jpegKb: 62,
      webpKb: 32,
      avifKb: 24
    }
  ];

  var CODECS = [
    { id: "avif", label: "AVIF" },
    { id: "webp", label: "WebP" },
    { id: "jpeg", label: "Resized JPEG" }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".qc-ch10 { display: grid; gap: var(--space-6); font-family: var(--font-ui); color: var(--color-text); }",
      ".qc-ch10-panel { display: grid; gap: var(--space-4); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); }",
      ".qc-ch10-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); }",
      ".qc-ch10-title { margin: 0; font-size: var(--text-sm); font-weight: 600; color: var(--color-text); }",
      ".qc-ch10-note { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }",
      ".qc-ch10-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }",
      ".qc-ch10-svg-wrap { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); padding-block: var(--space-3); padding-inline: var(--space-3); }",
      ".qc-ch10-code { margin: 0; padding-block: var(--space-3); padding-inline: var(--space-3); background-color: var(--color-code-bg); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); font-family: var(--font-mono); font-size: var(--text-xs); line-height: 1.5; color: var(--color-text); overflow-inline: auto; white-space: pre; }",
      ".qc-ch10-insight { margin: 0; padding-block: var(--space-2); padding-inline: var(--space-3); border-inline-start: 3px solid var(--color-info); background-color: var(--color-info-soft); border-radius: var(--radius-xs); font-size: var(--text-xs); line-height: 1.5; color: var(--color-text); }"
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

  function computeSlotMetrics(slot) {
    var pixels = slot.width * slot.height;
    var mp = pixels / 1000000;
    var ramMb = (pixels * 4) / 1000000;
    var ramSavedPct = (1 - ramMb / MASTER.ramMb) * 100;
    return {
      pixels: pixels,
      mp: mp,
      ramMb: ramMb,
      ramSavedPct: ramSavedPct
    };
  }

  function buildFunnelSvg(slot, activeCodec) {
    var width = 760;
    var height = 342;
    var center = width / 2;
    var m = computeSlotMetrics(slot);

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "Image optimization funnel from 4000 by 3000 pixel 3 MB JPEG and 48 MB RAM down to " +
        slot.width +
        " by " +
        slot.height +
        " pixel " +
        slot.webpKb +
        " KB WebP or " +
        slot.avifKb +
        " KB AVIF and " +
        m.ramMb.toFixed(1) +
        " MB RAM"
    });
    svg.appendChild(
      svgEl(
        "title",
        null,
        "Resolution, Wire Size, and Decoded RAM Funnel"
      )
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Tapering funnel showing how resizing from 4000x3000px to 1080x810px cuts decoded RAM from 48 MB to 3.5 MB, while WebP and AVIF shrink network transfer from 3 MB JPEG to roughly 135 KB and 100 KB."
      )
    );

    /* Stage 1: Camera Master (4000x3000 / 12MP / 3MB JPEG / 48MB RAM) */
    var s1W = 680;
    var s1X = center - s1W / 2;
    svg.appendChild(
      svgEl("rect", {
        x: s1X,
        y: 12,
        width: s1W,
        height: 66,
        rx: 8,
        class: "svg-box--danger"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 35,
          "text-anchor": "middle",
          "font-size": "13.5",
          "font-weight": "700",
          fill: "var(--color-danger)"
        },
        "1. Camera Master · 4000 × 3000 px (12 MP)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 57,
          "text-anchor": "middle",
          "font-size": "12",
          class: "svg-mono"
        },
        "3 MB JPEG on wire   ·   48 MB decoded RAM (4000 × 3000 × 4 B RGBA)"
      )
    );

    /* Tapering funnel polygon from Stage 1 -> Stage 2 */
    var s2W = slot.width === 1080 ? 450 : slot.width === 720 ? 370 : 320;
    var s2X = center - s2W / 2;
    svg.appendChild(
      svgEl("polygon", {
        points:
          s1X + 24 + ",78 " +
          (s1X + s1W - 24) + ",78 " +
          (s2X + s2W - 14) + ",122 " +
          (s2X + 14) + ",122",
        fill: "var(--color-surface)",
        stroke: "var(--color-border-strong)",
        "stroke-width": "1.25"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 105,
          "text-anchor": "middle",
          "font-size": "11",
          "font-weight": "600",
          fill: "var(--color-accent)"
        },
        "Resize to slot (srcset / sizes)  →  −" +
          m.ramSavedPct.toFixed(1) +
          "% pixels & decoded RAM"
      )
    );

    /* Stage 2: Resized Slot (e.g. 1080x810 / 3.5 MB RAM) */
    var s2Active = activeCodec === "jpeg";
    svg.appendChild(
      svgEl("rect", {
        x: s2X,
        y: 122,
        width: s2W,
        height: 66,
        rx: 8,
        class: s2Active ? "svg-box--accent" : "svg-box--warning"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 145,
          "text-anchor": "middle",
          "font-size": "13",
          "font-weight": "700",
          fill: s2Active ? "var(--color-accent)" : "var(--color-warning)"
        },
        "2. Resized Display Candidate · " +
          slot.width +
          " × " +
          slot.height +
          " px (" +
          m.mp.toFixed(2) +
          " MP)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 167,
          "text-anchor": "middle",
          "font-size": "11.5",
          class: "svg-mono"
        },
        "~" +
          slot.jpegKb +
          " KB JPEG   ·   " +
          m.ramMb.toFixed(1) +
          " MB decoded RAM"
      )
    );

    /* Branch connectors to Stage 3: WebP and AVIF */
    var leftCardX = 88;
    var rightCardX = 398;
    var cardW = 274;
    var cardY = 232;
    var cardH = 74;

    svg.appendChild(
      svgEl("path", {
        d:
          "M " +
          (center - 60) +
          " 188 C " +
          (center - 60) +
          " 212, " +
          (leftCardX + cardW / 2) +
          " 208, " +
          (leftCardX + cardW / 2) +
          " " +
          cardY,
        class: "svg-edge",
        stroke: activeCodec === "webp" ? "var(--color-info)" : "var(--color-diagram-stroke)"
      })
    );
    svg.appendChild(
      svgEl("path", {
        d:
          "M " +
          (center + 60) +
          " 188 C " +
          (center + 60) +
          " 212, " +
          (rightCardX + cardW / 2) +
          " 208, " +
          (rightCardX + cardW / 2) +
          " " +
          cardY,
        class: "svg-edge",
        stroke: activeCodec === "avif" ? "var(--color-success)" : "var(--color-diagram-stroke)"
      })
    );

    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 213,
          "text-anchor": "middle",
          "font-size": "10.5",
          class: "svg-muted"
        },
        "Modern codec compression (wire bytes only)"
      )
    );

    /* WebP card */
    var webpSaved = ((1 - slot.webpKb / MASTER.jpegKb) * 100).toFixed(1);
    svg.appendChild(
      svgEl("rect", {
        x: leftCardX,
        y: cardY,
        width: cardW,
        height: cardH,
        rx: 8,
        class: activeCodec === "webp" ? "svg-box--info" : "svg-box"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: leftCardX + cardW / 2,
          y: cardY + 24,
          "text-anchor": "middle",
          "font-size": "13",
          "font-weight": "700",
          fill: activeCodec === "webp" ? "var(--color-info)" : "currentColor"
        },
        "3a. WebP · ~" + slot.webpKb + " KB"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: leftCardX + cardW / 2,
          y: cardY + 44,
          "text-anchor": "middle",
          "font-size": "11",
          class: "svg-mono"
        },
        "−" + webpSaved + "% wire vs 3 MB master"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: leftCardX + cardW / 2,
          y: cardY + 61,
          "text-anchor": "middle",
          "font-size": "10.5",
          class: "svg-mono svg-muted"
        },
        "Decoded RAM unchanged: " + m.ramMb.toFixed(1) + " MB"
      )
    );

    /* AVIF card */
    var avifSaved = ((1 - slot.avifKb / MASTER.jpegKb) * 100).toFixed(1);
    svg.appendChild(
      svgEl("rect", {
        x: rightCardX,
        y: cardY,
        width: cardW,
        height: cardH,
        rx: 8,
        class: activeCodec === "avif" ? "svg-box--success" : "svg-box"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: rightCardX + cardW / 2,
          y: cardY + 24,
          "text-anchor": "middle",
          "font-size": "13",
          "font-weight": "700",
          fill: activeCodec === "avif" ? "var(--color-success)" : "currentColor"
        },
        "3b. AVIF · ~" + slot.avifKb + " KB"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: rightCardX + cardW / 2,
          y: cardY + 44,
          "text-anchor": "middle",
          "font-size": "11",
          class: "svg-mono"
        },
        "−" + avifSaved + "% wire vs 3 MB master"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: rightCardX + cardW / 2,
          y: cardY + 61,
          "text-anchor": "middle",
          "font-size": "10.5",
          class: "svg-mono svg-muted"
        },
        "Decoded RAM unchanged: " + m.ramMb.toFixed(1) + " MB"
      )
    );

    /* Bottom annotation */
    svg.appendChild(
      svgEl(
        "text",
        {
          x: center,
          y: 329,
          "text-anchor": "middle",
          "font-size": "11",
          class: "svg-muted"
        },
        "Compression shrinks network bytes; only reducing pixel dimensions shrinks decoded GPU/RAM bitmaps."
      )
    );

    return svg;
  }

  function drawSceneArtwork(parentGroup, x, y, w, h, clipId, mode) {
    /* Reusable architectural coastal lighthouse / studio scene in theme tokens */
    var defs = svgEl("defs");
    var clip = svgEl("clipPath", { id: clipId });
    clip.appendChild(svgEl("rect", { x: x, y: y, width: w, height: h, rx: 4 }));
    defs.appendChild(clip);
    parentGroup.appendChild(defs);

    var g = svgEl("g", { "clip-path": "url(#" + clipId + ")" });

    /* Sky backdrop */
    g.appendChild(
      svgEl("rect", {
        x: x,
        y: y,
        width: w,
        height: h,
        fill: "var(--color-info-soft)"
      })
    );

    if (mode === "wide") {
      /* Full 16:9 landscape scene */
      /* Distant sun */
      g.appendChild(
        svgEl("circle", {
          cx: x + w * 0.22,
          cy: y + h * 0.3,
          r: h * 0.11,
          fill: "var(--color-warning-soft)",
          stroke: "var(--color-warning)",
          "stroke-width": "1.5"
        })
      );
      /* Far hills */
      g.appendChild(
        svgEl("path", {
          d:
            "M " + x + " " + (y + h * 0.72) +
            " Q " + (x + w * 0.22) + " " + (y + h * 0.45) + ", " + (x + w * 0.48) + " " + (y + h * 0.66) +
            " T " + (x + w) + " " + (y + h * 0.62) +
            " L " + (x + w) + " " + (y + h) +
            " L " + x + " " + (y + h) + " Z",
          fill: "var(--color-surface-subtle)",
          stroke: "var(--color-border-strong)",
          "stroke-width": "1"
        })
      );
      /* Foreground ridge */
      g.appendChild(
        svgEl("path", {
          d:
            "M " + x + " " + (y + h * 0.84) +
            " Q " + (x + w * 0.58) + " " + (y + h * 0.7) + ", " + (x + w) + " " + (y + h * 0.8) +
            " L " + (x + w) + " " + (y + h) +
            " L " + x + " " + (y + h) + " Z",
          fill: "var(--color-surface)",
          stroke: "var(--color-border-strong)",
          "stroke-width": "1"
        })
      );

      /* Focal Subject: Lighthouse tower at x = 0.68w */
      var fx = x + w * 0.68;
      var baseY = y + h * 0.76;
      var towerH = h * 0.44;
      /* Tower body */
      g.appendChild(
        svgEl("polygon", {
          points:
            (fx - 13) + "," + baseY + " " +
            (fx + 13) + "," + baseY + " " +
            (fx + 8) + "," + (baseY - towerH) + " " +
            (fx - 8) + "," + (baseY - towerH),
          fill: "var(--color-surface-elevated)",
          stroke: "var(--color-accent)",
          "stroke-width": "1.75"
        })
      );
      /* Lantern cap */
      g.appendChild(
        svgEl("rect", {
          x: fx - 9,
          y: baseY - towerH - 12,
          width: 18,
          height: 12,
          rx: 2,
          fill: "var(--color-warning-soft)",
          stroke: "var(--color-accent)",
          "stroke-width": "1.5"
        })
      );
      g.appendChild(
        svgEl("polygon", {
          points:
            (fx - 11) + "," + (baseY - towerH - 12) + " " +
            (fx + 11) + "," + (baseY - towerH - 12) + " " +
            fx + "," + (baseY - towerH - 22),
          fill: "var(--color-accent)"
        })
      );
      /* Keeper house */
      g.appendChild(
        svgEl("rect", {
          x: fx + 12,
          y: baseY - 22,
          width: 28,
          height: 22,
          fill: "var(--color-accent-soft)",
          stroke: "var(--color-accent)",
          "stroke-width": "1.5"
        })
      );
    } else if (mode === "portrait-crop") {
      /* Tight 3:4 art-directed crop around the focal lighthouse */
      g.appendChild(
        svgEl("path", {
          d:
            "M " + x + " " + (y + h * 0.72) +
            " Q " + (x + w * 0.45) + " " + (y + h * 0.62) + ", " + (x + w) + " " + (y + h * 0.7) +
            " L " + (x + w) + " " + (y + h) +
            " L " + x + " " + (y + h) + " Z",
          fill: "var(--color-surface-subtle)",
          stroke: "var(--color-border-strong)",
          "stroke-width": "1"
        })
      );
      g.appendChild(
        svgEl("path", {
          d:
            "M " + x + " " + (y + h * 0.84) +
            " Q " + (x + w * 0.5) + " " + (y + h * 0.76) + ", " + (x + w) + " " + (y + h * 0.82) +
            " L " + (x + w) + " " + (y + h) +
            " L " + x + " " + (y + h) + " Z",
          fill: "var(--color-surface)",
          stroke: "var(--color-border-strong)",
          "stroke-width": "1"
        })
      );

      var cx = x + w * 0.44;
      var by = y + h * 0.8;
      var th = h * 0.5;
      g.appendChild(
        svgEl("polygon", {
          points:
            (cx - 21) + "," + by + " " +
            (cx + 21) + "," + by + " " +
            (cx + 13) + "," + (by - th) + " " +
            (cx - 13) + "," + (by - th),
          fill: "var(--color-surface-elevated)",
          stroke: "var(--color-accent)",
          "stroke-width": "2"
        })
      );
      /* Horizontal accent stripe */
      g.appendChild(
        svgEl("rect", {
          x: cx - 16,
          y: by - th * 0.52,
          width: 32,
          height: 12,
          fill: "var(--color-accent-soft)",
          stroke: "var(--color-accent)",
          "stroke-width": "1"
        })
      );
      g.appendChild(
        svgEl("rect", {
          x: cx - 15,
          y: by - th - 18,
          width: 30,
          height: 18,
          rx: 2,
          fill: "var(--color-warning-soft)",
          stroke: "var(--color-accent)",
          "stroke-width": "1.75"
        })
      );
      g.appendChild(
        svgEl("polygon", {
          points:
            (cx - 18) + "," + (by - th - 18) + " " +
            (cx + 18) + "," + (by - th - 18) + " " +
            cx + "," + (by - th - 33),
          fill: "var(--color-accent)"
        })
      );
      g.appendChild(
        svgEl("rect", {
          x: cx + 19,
          y: by - 36,
          width: 44,
          height: 36,
          fill: "var(--color-accent-soft)",
          stroke: "var(--color-accent)",
          "stroke-width": "1.75"
        })
      );
    }

    parentGroup.appendChild(g);
  }

  function buildArtDirectionSvg(mode, uid) {
    var width = 760;
    var height = 282;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        mode === "art-directed"
          ? "Desktop 16 by 9 hero compared with art-directed 3 by 4 portrait mobile crop keeping the subject clear"
          : "Desktop 16 by 9 hero compared with naive scaling on mobile where the subject shrinks to a tiny sliver"
    });
    svg.appendChild(
      svgEl(
        "title",
        null,
        "Desktop vs Mobile Art-Direction Crop Comparison"
      )
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Side-by-side comparison of a 16:9 desktop hero and a mobile phone screen showing either an art-directed 3:4 portrait crop or naive downscaling."
      )
    );

    /* Desktop Monitor Frame */
    var deskX = 24;
    var deskY = 34;
    var deskW = 384;
    var deskH = 216; /* 16:9 */

    svg.appendChild(
      svgEl(
        "text",
        { x: deskX, y: 22, "font-size": "12", "font-weight": "700" },
        "Desktop Hero · 16:9 (1200 × 675)"
      )
    );
    svg.appendChild(
      svgEl("rect", {
        x: deskX - 4,
        y: deskY - 4,
        width: deskW + 8,
        height: deskH + 8,
        rx: 8,
        fill: "var(--color-surface)",
        stroke: "var(--color-border-strong)",
        "stroke-width": "1.5"
      })
    );

    drawSceneArtwork(svg, deskX, deskY, deskW, deskH, "qc-ch10-desk-" + uid, "wide");

    /* Highlight crop rectangle on desktop canvas */
    var cropX = deskX + deskW * 0.52;
    var cropY = deskY + 12;
    var cropW = 144;
    var cropH = 192; /* 3:4 */

    if (mode === "art-directed") {
      svg.appendChild(
        svgEl("rect", {
          x: cropX,
          y: cropY,
          width: cropW,
          height: cropH,
          rx: 4,
          fill: "none",
          stroke: "var(--color-accent)",
          "stroke-width": "2",
          "stroke-dasharray": "6 4"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cropX + cropW / 2,
            y: cropY + 16,
            "text-anchor": "middle",
            "font-size": "10",
            "font-weight": "700",
            fill: "var(--color-accent)"
          },
          "3:4 mobile crop"
        )
      );
    }

    /* Connector arrow between Desktop and Mobile */
    svg.appendChild(
      svgEl("path", {
        d: "M 426 142 L 498 142",
        stroke: mode === "art-directed" ? "var(--color-success)" : "var(--color-warning)",
        "stroke-width": "2",
        "stroke-dasharray": mode === "art-directed" ? "none" : "4 3"
      })
    );
    svg.appendChild(
      svgEl("polygon", {
        points: "496,136 508,142 496,148",
        fill: mode === "art-directed" ? "var(--color-success)" : "var(--color-warning)"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 465,
          y: 132,
          "text-anchor": "middle",
          "font-size": "10",
          "font-weight": "600",
          fill: mode === "art-directed" ? "var(--color-success)" : "var(--color-warning)"
        },
        mode === "art-directed" ? "<picture>" : "Naive scale"
      )
    );

    /* Mobile Phone Frame */
    var mobX = 532;
    var mobY = 34;
    var mobW = 162;
    var mobH = 216; /* 3:4 */

    svg.appendChild(
      svgEl(
        "text",
        { x: mobX, y: 22, "font-size": "12", "font-weight": "700" },
        "Mobile Slot · 3:4 (390px)"
      )
    );
    svg.appendChild(
      svgEl("rect", {
        x: mobX - 8,
        y: mobY - 8,
        width: mobW + 16,
        height: mobH + 16,
        rx: 14,
        fill: "var(--color-surface)",
        stroke: "var(--color-border-strong)",
        "stroke-width": "1.75"
      })
    );

    if (mode === "art-directed") {
      drawSceneArtwork(
        svg,
        mobX,
        mobY,
        mobW,
        mobH,
        "qc-ch10-mob-art-" + uid,
        "portrait-crop"
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: mobX + mobW / 2,
            y: 272,
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "600",
            fill: "var(--color-success)"
          },
          "Subject fills ~62% of frame — clear focal point"
        )
      );
    } else {
      /* Naive scaling: full 16:9 image squished into 162px width => only 91px tall */
      svg.appendChild(
        svgEl("rect", {
          x: mobX,
          y: mobY,
          width: mobW,
          height: mobH,
          rx: 4,
          fill: "var(--color-bg)",
          stroke: "var(--color-border)"
        })
      );
      var naiveH = Math.round((mobW * 9) / 16); /* 91px */
      var naiveY = mobY + 24;
      drawSceneArtwork(
        svg,
        mobX,
        naiveY,
        mobW,
        naiveH,
        "qc-ch10-mob-naive-" + uid,
        "wide"
      );
      /* Placeholder mobile text lines underneath */
      svg.appendChild(
        svgEl("rect", {
          x: mobX + 12,
          y: naiveY + naiveH + 18,
          width: mobW - 24,
          height: 8,
          rx: 3,
          fill: "var(--color-border)"
        })
      );
      svg.appendChild(
        svgEl("rect", {
          x: mobX + 12,
          y: naiveY + naiveH + 34,
          width: mobW - 48,
          height: 8,
          rx: 3,
          fill: "var(--color-border)"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: mobX + mobW / 2,
            y: naiveY + naiveH + 66,
            "text-anchor": "middle",
            "font-size": "10",
            fill: "var(--color-danger)",
            "font-weight": "600"
          },
          "Focal subject shrunk tiny"
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: mobX + mobW / 2,
            y: 272,
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "600",
            fill: "var(--color-danger)"
          },
          "16:9 scaled down — subject is <16% of viewport"
        )
      );
    }

    svg.appendChild(
      svgEl(
        "text",
        {
          x: deskX + deskW / 2,
          y: 272,
          "text-anchor": "middle",
          "font-size": "11",
          class: "svg-muted"
        },
        "Wide composition breathes with landscape context"
      )
    );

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
      htmlEl("h3", "lab-title", "Image Resolution & RAM Funnel + Art-Direction Crop")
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

    var uid = Math.random().toString(36).slice(2, 7);
    var mountTarget = resolveMountTarget(container);
    var root = htmlEl("div", "qc-ch10");
    mountTarget.appendChild(root);

    /* =====================================================================
       SECTION 1: Resolution & Decoded RAM Funnel
       ===================================================================== */
    var state = {
      slotId: "1080",
      codec: "avif",
      cropMode: "art-directed"
    };

    var p1 = htmlEl("section", "qc-ch10-panel");
    p1.setAttribute("aria-label", "Image resolution and decoded RAM funnel");
    var p1Head = htmlEl("div", "qc-ch10-head");
    p1Head.appendChild(
      htmlEl(
        "h4",
        "qc-ch10-title",
        "1. Resolution, Wire Transfer & Decoded RAM Funnel"
      )
    );
    p1Head.appendChild(
      htmlEl(
        "p",
        "qc-ch10-note",
        "Compare the 12 MP camera master against resized WebP and AVIF candidates."
      )
    );
    p1.appendChild(p1Head);

    var controls1 = htmlEl("div", "qc-ch10-controls");

    var slotGroup = htmlEl("div", "lab-segmented");
    slotGroup.setAttribute("role", "group");
    slotGroup.setAttribute("aria-label", "Target display resolution");
    var slotBtns = [];

    TARGET_SLOTS.forEach(function (slot) {
      var btn = htmlEl("button", "lab-btn", slot.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(slot.id === state.slotId));
      btn.addEventListener("click", function () {
        state.slotId = slot.id;
        slotBtns.forEach(function (item) {
          item.btn.setAttribute("aria-pressed", String(item.id === state.slotId));
        });
        renderFunnel();
      });
      slotGroup.appendChild(btn);
      slotBtns.push({ btn: btn, id: slot.id });
    });

    var codecGroup = htmlEl("div", "lab-segmented");
    codecGroup.setAttribute("role", "group");
    codecGroup.setAttribute("aria-label", "Output image codec");
    var codecBtns = [];

    CODECS.forEach(function (codec) {
      var btn = htmlEl("button", "lab-btn", codec.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(codec.id === state.codec));
      btn.addEventListener("click", function () {
        state.codec = codec.id;
        codecBtns.forEach(function (item) {
          item.btn.setAttribute("aria-pressed", String(item.id === state.codec));
        });
        renderFunnel();
      });
      codecGroup.appendChild(btn);
      codecBtns.push({ btn: btn, id: codec.id });
    });

    controls1.appendChild(slotGroup);
    controls1.appendChild(codecGroup);
    p1.appendChild(controls1);

    var funnelWrap = htmlEl("div", "qc-ch10-svg-wrap");
    p1.appendChild(funnelWrap);

    var readouts = htmlEl("div", "lab-readouts");
    function makeReadout(label) {
      var box = htmlEl("div", "lab-readout");
      box.appendChild(htmlEl("span", "lab-readout-label", label));
      var val = htmlEl("span", "lab-readout-value", "—");
      box.appendChild(val);
      return { box: box, val: val };
    }
    var rRes = makeReadout("Served Resolution");
    var rWire = makeReadout("Wire Transfer");
    var rRam = makeReadout("Decoded Bitmap RAM");
    var rSaved = makeReadout("Wire Saved vs 3 MB");
    readouts.appendChild(rRes.box);
    readouts.appendChild(rWire.box);
    readouts.appendChild(rRam.box);
    readouts.appendChild(rSaved.box);
    p1.appendChild(readouts);

    var insightEl = htmlEl("p", "qc-ch10-insight", "");
    p1.appendChild(insightEl);

    function currentSlot() {
      return (
        TARGET_SLOTS.find(function (s) {
          return s.id === state.slotId;
        }) || TARGET_SLOTS[0]
      );
    }

    function renderFunnel() {
      var slot = currentSlot();
      var m = computeSlotMetrics(slot);
      var wireKb =
        state.codec === "avif"
          ? slot.avifKb
          : state.codec === "webp"
            ? slot.webpKb
            : slot.jpegKb;
      var wireSaved = ((1 - wireKb / MASTER.jpegKb) * 100).toFixed(1);

      funnelWrap.innerHTML = "";
      funnelWrap.appendChild(buildFunnelSvg(slot, state.codec));

      rRes.val.textContent = slot.width + " × " + slot.height + " px";
      rWire.val.textContent = "~" + wireKb + " KB (" + state.codec.toUpperCase() + ")";
      rRam.val.textContent = m.ramMb.toFixed(1) + " MB (from 48 MB)";
      rSaved.val.textContent = "−" + wireSaved + "%";

      insightEl.textContent =
        "Decoded RAM formula: " +
        slot.width +
        " × " +
        slot.height +
        " × 4 bytes (RGBA) = " +
        (m.pixels * 4).toLocaleString() +
        " bytes (≈ " +
        m.ramMb.toFixed(1) +
        " MB), down from 48,000,000 bytes (48 MB) for the 4000 × 3000 master.";
    }

    root.appendChild(p1);
    renderFunnel();

    /* =====================================================================
       SECTION 2: Desktop vs Mobile Art-Direction Crop Comparison SVG
       ===================================================================== */
    var p2 = htmlEl("section", "qc-ch10-panel");
    p2.setAttribute("aria-label", "Desktop and mobile art-direction crop comparison");
    var p2Head = htmlEl("div", "qc-ch10-head");
    p2Head.appendChild(
      htmlEl("h4", "qc-ch10-title", "2. Desktop vs Mobile Art-Direction Crop Comparison")
    );
    p2Head.appendChild(
      htmlEl(
        "p",
        "qc-ch10-note",
        "Switch between <picture> art-directed cropping and naive proportional downscaling."
      )
    );
    p2.appendChild(p2Head);

    var cropControls = htmlEl("div", "lab-segmented");
    cropControls.setAttribute("role", "group");
    cropControls.setAttribute("aria-label", "Mobile cropping strategy");

    var btnArt = htmlEl("button", "lab-btn", "Art-Directed <picture>");
    btnArt.type = "button";
    var btnNaive = htmlEl("button", "lab-btn", "Naive Scaling (<img> only)");
    btnNaive.type = "button";
    cropControls.appendChild(btnArt);
    cropControls.appendChild(btnNaive);
    p2.appendChild(cropControls);

    var cropSvgWrap = htmlEl("div", "qc-ch10-svg-wrap");
    p2.appendChild(cropSvgWrap);

    var codePre = htmlEl("pre", "qc-ch10-code", "");
    p2.appendChild(codePre);

    function renderCrop() {
      btnArt.setAttribute("aria-pressed", String(state.cropMode === "art-directed"));
      btnNaive.setAttribute("aria-pressed", String(state.cropMode === "naive"));

      cropSvgWrap.innerHTML = "";
      cropSvgWrap.appendChild(buildArtDirectionSvg(state.cropMode, uid));

      if (state.cropMode === "art-directed") {
        codePre.textContent = [
          "<picture>",
          '  <source media="(max-width: 600px)" type="image/avif" srcset="hero-3x4.avif">',
          '  <source media="(max-width: 600px)" type="image/webp" srcset="hero-3x4.webp">',
          '  <source type="image/avif" srcset="hero-1080.avif">',
          '  <source type="image/webp" srcset="hero-1080.webp">',
          '  <img src="hero-1080.jpg" width="1080" height="810" alt="Coastal lighthouse">',
          "</picture>"
        ].join("\n");
      } else {
        codePre.textContent = [
          "<!-- Naive scaling: one 16:9 crop forced into a narrow portrait viewport -->",
          '<img src="hero-1080.jpg" width="1080" height="608" alt="Coastal lighthouse">'
        ].join("\n");
      }
    }

    btnArt.addEventListener("click", function () {
      state.cropMode = "art-directed";
      renderCrop();
    });
    btnNaive.addEventListener("click", function () {
      state.cropMode = "naive";
      renderCrop();
    });

    root.appendChild(p2);
    renderCrop();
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
