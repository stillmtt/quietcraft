/* ==========================================================================
   The Quiet Craft — Chapter 7 Interactive Lab
   Hierarchical Login Statechart (online/offline × idle/submitting/success/error)
   contrasted with 4 Impossible Boolean-Flag Combinations
   Target slot: [data-lab="ch07-statechart"]
   Zero dependencies · Theme-aware CSS variables · prefers-reduced-motion safe
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch07-statechart";
  var SELECTOR = '[data-lab="ch07-statechart"]';
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* Explicit finite statechart transition table */
  var TRANSITIONS = {
    "online.idle": {
      submit: { target: "online.submitting", edge: "idle->submitting" },
      edit: { target: "online.idle", edge: "idle->idle" },
      "drop network": { target: "offline", edge: "online->offline" }
    },
    "online.submitting": {
      succeeded: { target: "online.success", edge: "submitting->success" },
      failed: { target: "online.error", edge: "submitting->error" },
      "drop network": { target: "offline", edge: "online->offline" }
    },
    "online.success": {
      edit: { target: "online.idle", edge: "success->idle" },
      "drop network": { target: "offline", edge: "online->offline" }
    },
    "online.error": {
      submit: { target: "online.submitting", edge: "error->submitting" },
      edit: { target: "online.idle", edge: "error->idle" },
      "drop network": { target: "offline", edge: "online->offline" }
    },
    offline: {
      "restore network": { target: "online.idle", edge: "offline->online" }
    }
  };

  var EVENTS = [
    { id: "submit", label: "submit" },
    { id: "succeeded", label: "succeeded" },
    { id: "failed", label: "failed" },
    { id: "edit", label: "edit" },
    { id: "drop network", label: "drop network" },
    { id: "restore network", label: "restore network" }
  ];

  var IMPOSSIBLE_COMBOS = [
    {
      title: "Spinner + Welcome",
      flags: [
        { k: "isLoading", v: true },
        { k: "isSuccess", v: true },
        { k: "hasError", v: false },
        { k: "isOffline", v: false }
      ],
      symptom: "Loading spinner over signed-in view"
    },
    {
      title: "Signed In + Error",
      flags: [
        { k: "isLoading", v: false },
        { k: "isSuccess", v: true },
        { k: "hasError", v: true },
        { k: "isOffline", v: false }
      ],
      symptom: "Welcome banner + 'Bad password'"
    },
    {
      title: "Submitting + Failed",
      flags: [
        { k: "isLoading", v: true },
        { k: "isSuccess", v: false },
        { k: "hasError", v: true },
        { k: "isOffline", v: false }
      ],
      symptom: "Stale error persists during submit"
    },
    {
      title: "Offline + Submitting",
      flags: [
        { k: "isLoading", v: true },
        { k: "isSuccess", v: false },
        { k: "hasError", v: false },
        { k: "isOffline", v: true }
      ],
      symptom: "Infinite spinner with no network"
    }
  ];

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      ".ch07-root { display: grid; gap: var(--space-4); }",
      ".ch07-controls-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }",
      ".ch07-events { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }",
      ".ch07-event-btn[data-valid='true'] { border-color: var(--color-accent); background-color: var(--color-accent-soft); color: var(--color-accent); }",
      ".ch07-event-btn[data-valid='false'] { opacity: 0.62; border-style: dashed; }",
      ".ch07-event-btn[data-valid='true']:hover { background-color: var(--color-accent); color: var(--color-accent-contrast); }",
      ".ch07-svg-frame { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); padding-block: var(--space-3); padding-inline: var(--space-3); overflow-inline: auto; }",
      ".lab-stage .ch07-svg-frame { background-color: var(--color-bg); }",
      ".ch07-log { padding-block: var(--space-2); padding-inline: var(--space-3); border-radius: var(--radius-sm); border: var(--border-thin) solid var(--color-border); background-color: var(--color-code-bg); font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text); }",
      ".ch07-log--ignored { background-color: var(--color-warning-soft); border-color: var(--color-warning); color: var(--color-warning); }",
      ".ch07-log--offline { background-color: var(--color-danger-soft); border-color: var(--color-danger); color: var(--color-danger); }"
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

  function buildDiagramSvg(state, uid) {
    var current = state.current;
    var isOnline = current.indexOf("online.") === 0;
    var lastEdge = state.lastEdge;

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 760 456",
      role: "img",
      "aria-label":
        "Hierarchical login statechart currently in " +
        current +
        ", contrasted with 4 impossible boolean-flag combinations"
    });

    svg.appendChild(
      svgEl(
        "title",
        null,
        "Login Hierarchical Statechart vs Impossible Boolean Flag Combinations"
      )
    );

    var defs = svgEl("defs");
    function addMarker(id, colorVar) {
      var m = svgEl("marker", {
        id: id,
        viewBox: "0 0 10 10",
        refX: "8.5",
        refY: "5",
        markerWidth: "6",
        markerHeight: "6",
        orient: "auto"
      });
      m.appendChild(svgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: colorVar }));
      defs.appendChild(m);
    }
    addMarker("ch07-arr-muted-" + uid, "var(--color-diagram-stroke)");
    addMarker("ch07-arr-accent-" + uid, "var(--color-accent)");
    addMarker("ch07-arr-danger-" + uid, "var(--color-danger)");
    svg.appendChild(defs);

    /* ======================================================================
       PART 1: Hierarchical Statechart (y: 10..268)
       ====================================================================== */
    svg.appendChild(
      svgEl(
        "text",
        { x: 16, y: 20, "font-size": 11, "font-weight": 600 },
        "A. Hierarchical Login Statechart (5 reachable states · 0 impossible states)"
      )
    );

    /* Outer Compound State: online */
    svg.appendChild(
      svgEl("rect", {
        x: 16,
        y: 32,
        width: 534,
        height: 230,
        rx: 12,
        fill: "var(--color-surface)",
        stroke: isOnline ? "var(--color-info)" : "var(--color-border-strong)",
        "stroke-width": isOnline ? 2 : 1.25,
        opacity: isOnline ? 1 : 0.62
      })
    );
    svg.appendChild(
      svgEl("rect", {
        x: 28,
        y: 42,
        width: 96,
        height: 22,
        rx: 11,
        fill: isOnline ? "var(--color-info-soft)" : "var(--color-surface-subtle)",
        stroke: isOnline ? "var(--color-info)" : "var(--color-border-strong)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 76,
          y: 57,
          "text-anchor": "middle",
          "font-size": 10.5,
          "font-weight": 700,
          class: "svg-mono",
          fill: isOnline ? "var(--color-info)" : "var(--color-text-muted)"
        },
        "online"
      )
    );

    /* Initial entry pseudo-state dot -> idle */
    svg.appendChild(
      svgEl("circle", {
        cx: 40,
        cy: 146,
        r: 5,
        fill: isOnline ? "var(--color-info)" : "var(--color-text-muted)"
      })
    );
    svg.appendChild(
      svgEl("line", {
        x1: 45,
        y1: 146,
        x2: 68,
        y2: 146,
        stroke: isOnline ? "var(--color-info)" : "var(--color-text-muted)",
        "stroke-width": 1.5,
        "marker-end": "url(#ch07-arr-muted-" + uid + ")"
      })
    );

    /* Helper to draw directed transition paths */
    function drawEdge(edgeId, pathD, labelX, labelY, labelText, dangerEdge) {
      var active = lastEdge === edgeId;
      var color = active
        ? dangerEdge
          ? "var(--color-danger)"
          : "var(--color-accent)"
        : "var(--color-diagram-stroke)";
      var marker = active
        ? dangerEdge
          ? "ch07-arr-danger-" + uid
          : "ch07-arr-accent-" + uid
        : "ch07-arr-muted-" + uid;

      svg.appendChild(
        svgEl("path", {
          d: pathD,
          fill: "none",
          stroke: color,
          "stroke-width": active ? 2.4 : 1.35,
          "marker-end": "url(#" + marker + ")"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: labelX,
            y: labelY,
            "text-anchor": "middle",
            "font-size": 9.5,
            "font-weight": active ? 700 : 500,
            class: "svg-mono",
            fill: active ? color : "var(--color-text-muted)"
          },
          labelText
        )
      );
    }

    /* Inner transitions inside online */
    /* idle --submit--> submitting */
    drawEdge("idle->submitting", "M 176 138 L 236 138", 206, 129, "submit", false);
    /* submitting --succeeded--> success */
    drawEdge("submitting->success", "M 358 124 C 384 102, 396 96, 418 96", 386, 86, "succeeded", false);
    /* submitting --failed--> error */
    drawEdge("submitting->error", "M 358 164 C 384 186, 396 196, 418 196", 384, 210, "failed", false);
    /* success --edit--> idle (top arc) */
    drawEdge("success->idle", "M 476 74 C 446 42, 160 44, 124 116", 296, 52, "edit", false);
    /* error --submit--> submitting (lower-mid curve) */
    drawEdge("error->submitting", "M 420 212 C 378 228, 326 218, 304 176", 342, 232, "submit", false);
    /* error --edit--> idle (bottom arc) */
    drawEdge("error->idle", "M 420 228 C 330 258, 174 252, 124 178", 252, 250, "edit", false);

    /* Helper to draw a state node */
    function drawStateNode(id, x, y, w, h, title, subtitle, semanticKind) {
      var active = current === id;
      var fill = "var(--color-surface-elevated)";
      var stroke = "var(--color-border-strong)";
      var titleColor = "var(--color-text)";

      if (active) {
        if (semanticKind === "info") {
          fill = "var(--color-info-soft)";
          stroke = "var(--color-info)";
          titleColor = "var(--color-info)";
        } else if (semanticKind === "warning") {
          fill = "var(--color-warning-soft)";
          stroke = "var(--color-warning)";
          titleColor = "var(--color-warning)";
        } else if (semanticKind === "success") {
          fill = "var(--color-success-soft)";
          stroke = "var(--color-success)";
          titleColor = "var(--color-success)";
        } else if (semanticKind === "danger") {
          fill = "var(--color-danger-soft)";
          stroke = "var(--color-danger)";
          titleColor = "var(--color-danger)";
        }
      }

      svg.appendChild(
        svgEl("rect", {
          x: x,
          y: y,
          width: w,
          height: h,
          rx: 8,
          fill: fill,
          stroke: stroke,
          "stroke-width": active ? 2.4 : 1.3
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: x + w / 2,
            y: y + 23,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 700,
            class: "svg-mono",
            fill: titleColor
          },
          title
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: x + w / 2,
            y: y + 41,
            "text-anchor": "middle",
            "font-size": 9.5,
            class: "svg-muted"
          },
          subtitle
        )
      );
      if (active) {
        svg.appendChild(
          svgEl("circle", {
            cx: x + w - 12,
            cy: y + 12,
            r: 4,
            fill: stroke
          })
        );
      }
    }

    drawStateNode("online.idle", 72, 118, 104, 56, "idle", "Ready for input", "info");
    drawStateNode("online.submitting", 240, 118, 118, 56, "submitting", "Awaiting API", "warning");
    drawStateNode("online.success", 422, 74, 112, 54, "success", "Session active", "success");
    drawStateNode("online.error", 422, 174, 112, 54, "error", "Retry or edit", "danger");

    /* Outer transitions: online <-> offline */
    drawEdge("online->offline", "M 550 116 L 622 116", 586, 106, "drop network", true);
    drawEdge("offline->online", "M 626 176 L 554 176", 590, 194, "restore net", false);

    /* Outer Sibling State: offline */
    var isOffline = current === "offline";
    svg.appendChild(
      svgEl("rect", {
        x: 626,
        y: 66,
        width: 118,
        height: 162,
        rx: 12,
        fill: isOffline ? "var(--color-danger-soft)" : "var(--color-surface)",
        stroke: isOffline ? "var(--color-danger)" : "var(--color-border-strong)",
        "stroke-width": isOffline ? 2.4 : 1.4,
        "stroke-dasharray": isOffline ? "none" : "5 3"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 685,
          y: 128,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 700,
          class: "svg-mono",
          fill: isOffline ? "var(--color-danger)" : "var(--color-text)"
        },
        "offline"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 685, y: 148, "text-anchor": "middle", "font-size": 9.8, class: "svg-muted" },
        "No network"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 685, y: 164, "text-anchor": "middle", "font-size": 9.2, class: "svg-muted" },
        "Submit blocked"
      )
    );
    if (isOffline) {
      svg.appendChild(
        svgEl("circle", { cx: 730, cy: 82, r: 4.5, fill: "var(--color-danger)" })
      );
    }

    /* ======================================================================
       PART 2: Contrast — 4 Impossible Boolean-Flag Combinations (y: 282..446)
       ====================================================================== */
    svg.appendChild(
      svgEl("line", {
        x1: 16,
        y1: 278,
        x2: 744,
        y2: 278,
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 16, y: 298, "font-size": 11, "font-weight": 600 },
        "B. Contrast: 4 Booleans (2⁴ = 16 states) — 4 Impossible Combinations Prevented Above"
      )
    );

    var cardW = 172;
    var cardGap = 13;
    var startX = 16;
    var cardY = 310;
    var cardH = 134;

    IMPOSSIBLE_COMBOS.forEach(function (combo, idx) {
      var cx = startX + idx * (cardW + cardGap);

      svg.appendChild(
        svgEl("rect", {
          x: cx,
          y: cardY,
          width: cardW,
          height: cardH,
          rx: 8,
          fill: "var(--color-surface)",
          stroke: "var(--color-danger)",
          "stroke-width": 1.25
        })
      );

      /* Red top header band */
      svg.appendChild(
        svgEl("rect", {
          x: cx,
          y: cardY,
          width: cardW,
          height: 24,
          rx: 8,
          fill: "var(--color-danger-soft)"
        })
      );
      svg.appendChild(
        svgEl("rect", {
          x: cx,
          y: cardY + 14,
          width: cardW,
          height: 10,
          fill: "var(--color-danger-soft)"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx + 10,
            y: cardY + 16,
            "font-size": 9.8,
            "font-weight": 700,
            fill: "var(--color-danger)"
          },
          "× " + combo.title
        )
      );

      /* Flag list */
      combo.flags.forEach(function (f, fi) {
        var fy = cardY + 42 + fi * 17;
        svg.appendChild(
          svgEl(
            "text",
            {
              x: cx + 10,
              y: fy,
              "font-size": 9.5,
              class: "svg-mono",
              fill: f.v ? "var(--color-text)" : "var(--color-text-muted)"
            },
            f.k + ":"
          )
        );
        svg.appendChild(
          svgEl(
            "text",
            {
              x: cx + cardW - 10,
              y: fy,
              "text-anchor": "end",
              "font-size": 9.5,
              "font-weight": f.v ? 700 : 400,
              class: "svg-mono",
              fill: f.v ? "var(--color-danger)" : "var(--color-text-subtle)"
            },
            String(f.v)
          )
        );
      });

      /* Symptom footer */
      svg.appendChild(
        svgEl("line", {
          x1: cx + 8,
          y1: cardY + 108,
          x2: cx + cardW - 8,
          y2: cardY + 108,
          stroke: "var(--color-border)",
          "stroke-width": 0.75
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx + cardW / 2,
            y: cardY + 123,
            "text-anchor": "middle",
            "font-size": 8.6,
            class: "svg-muted"
          },
          combo.symptom
        )
      );
    });

    return svg;
  }

  function mountLab(slot, idx) {
    if (slot.dataset.labMounted === "true") {
      return;
    }
    slot.dataset.labMounted = "true";

    var uid = "i" + idx + "_" + Math.random().toString(36).slice(2, 6);
    var state = {
      current: "online.idle",
      lastEdge: null,
      lastStatus: "ok",
      lastMessage: "Machine initialized in online.idle. Try firing events in any order."
    };

    var mount = prepareMount(
      slot,
      "Login Statechart vs Impossible Boolean Flags",
      "Trigger login and network events to see how a hierarchical statechart allows only valid transitions and eliminates impossible boolean-flag combinations by construction."
    );

    var root = el("div", { class: "ch07-root" });

    var bar = el("div", { class: "ch07-controls-bar" });
    var eventsGroup = el("div", {
      class: "ch07-events",
      role: "group",
      "aria-label": "State machine events"
    });

    var eventButtons = {};
    EVENTS.forEach(function (evObj) {
      var btn = el(
        "button",
        {
          type: "button",
          class: "lab-btn ch07-event-btn",
          "data-event": evObj.id
        },
        evObj.label
      );
      btn.addEventListener("click", function () {
        dispatch(evObj.id);
      });
      eventButtons[evObj.id] = btn;
      eventsGroup.appendChild(btn);
    });
    bar.appendChild(eventsGroup);

    var btnReset = el("button", { type: "button", class: "lab-btn" }, "Reset");
    btnReset.addEventListener("click", function () {
      state.current = "online.idle";
      state.lastEdge = null;
      state.lastStatus = "ok";
      state.lastMessage = "Reset to initial state: online.idle.";
      render();
    });
    bar.appendChild(btnReset);
    root.appendChild(bar);

    var svgWrap = el("div", { class: "ch07-svg-frame" });
    root.appendChild(svgWrap);

    var logEl = el("div", { class: "ch07-log", "aria-live": "polite" });
    root.appendChild(logEl);

    var readouts = el("div", { class: "lab-readouts" });
    function makeReadout(labelText) {
      var card = el("div", { class: "lab-readout" });
      card.appendChild(el("span", { class: "lab-readout-label" }, labelText));
      var val = el("span", { class: "lab-readout-value" }, "—");
      card.appendChild(val);
      readouts.appendChild(card);
      return val;
    }

    var outActive = makeReadout("Active State");
    var outValid = makeReadout("Accepted Events");
    var outReachable = makeReadout("Statechart Space");
    var outFlags = makeReadout("4-Boolean Space");
    root.appendChild(readouts);

    mount.appendChild(root);

    function dispatch(eventName) {
      var table = TRANSITIONS[state.current] || {};
      var match = table[eventName];
      if (!match) {
        state.lastStatus = "ignored";
        state.lastEdge = null;
        state.lastMessage =
          'IGNORED: "' +
          eventName +
          '" has no transition from ' +
          state.current +
          " (prevented illegal state).";
        render();
        return;
      }

      var prev = state.current;
      state.current = match.target;
      state.lastEdge = match.edge;
      state.lastStatus = state.current === "offline" ? "offline" : "ok";
      state.lastMessage =
        prev + "  --[" + eventName + "]-->  " + state.current;
      render();
    }

    function render() {
      var validMap = TRANSITIONS[state.current] || {};
      var validKeys = Object.keys(validMap);

      EVENTS.forEach(function (evObj) {
        var btn = eventButtons[evObj.id];
        var isValid = Object.prototype.hasOwnProperty.call(validMap, evObj.id);
        btn.setAttribute("data-valid", String(isValid));
        btn.setAttribute(
          "title",
          isValid
            ? 'Valid in ' + state.current + ' → ' + validMap[evObj.id].target
            : 'Ignored in ' + state.current + ' (click to test guard)'
        );
      });

      svgWrap.innerHTML = "";
      svgWrap.appendChild(buildDiagramSvg(state, uid));

      logEl.className =
        "ch07-log" +
        (state.lastStatus === "ignored"
          ? " ch07-log--ignored"
          : state.lastStatus === "offline"
            ? " ch07-log--offline"
            : "");
      logEl.textContent = state.lastMessage;

      outActive.textContent = state.current;
      outValid.textContent = validKeys.join(", ");
      outReachable.textContent = "5 valid states";
      outFlags.textContent = "16 combos (11 invalid)";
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
  window.QuietCraftLabs.ch07Statechart = init;
})();
