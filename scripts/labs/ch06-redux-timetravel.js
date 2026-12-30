/* ==========================================================================
   The Quiet Craft — Chapter 6 Interactive Lab
   Redux Time-Travel Tape & Buggy Double-Discount Replay
   Target slot: [data-lab="ch06-redux-timetravel"]
   Basket sequence: $54 -> $78 -> $87 -> $63 -> $56.70 (buggy replay: $51.03)
   Zero dependencies · Theme-aware CSS variables · prefers-reduced-motion safe
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch06-redux-timetravel";
  var SELECTOR = '[data-lab="ch06-redux-timetravel"]';
  var SVG_NS = "http://www.w3.org/2000/svg";

  var INITIAL_STATE = {
    items: [
      { id: "book", name: "Typography Book", price: 36.0 },
      { id: "notebook", name: "Grid Notebook", price: 18.0 }
    ],
    subtotal: 54.0,
    discountRate: 0,
    discountApplications: 0,
    total: 54.0
  };

  var BASE_ACTIONS = [
    {
      id: "a1",
      type: "ADD_ITEM",
      shortLabel: "+ Ink $24",
      payloadText: '{ name: "Archival Ink", price: 24 }',
      payload: { id: "ink", name: "Archival Ink", price: 24.0 }
    },
    {
      id: "a2",
      type: "ADD_ITEM",
      shortLabel: "+ Ruler $9",
      payloadText: '{ name: "Brass Ruler", price: 9 }',
      payload: { id: "ruler", name: "Brass Ruler", price: 9.0 }
    },
    {
      id: "a3",
      type: "REMOVE_ITEM",
      shortLabel: "− Ink $24",
      payloadText: '{ id: "ink", price: -24 }',
      payload: { id: "ink" }
    },
    {
      id: "a4",
      type: "APPLY_DISCOUNT",
      shortLabel: "−10% CRAFT10",
      payloadText: '{ code: "CRAFT10", pct: 10 }',
      payload: { code: "CRAFT10", pct: 10 }
    }
  ];

  var DUPLICATE_DISCOUNT_ACTION = {
    id: "a5",
    type: "APPLY_DISCOUNT",
    shortLabel: "−10% (2× BUG)",
    payloadText: '{ code: "CRAFT10", pct: 10 } // duplicate',
    payload: { code: "CRAFT10", pct: 10 },
    isBugStep: true
  };

  function roundCents(num) {
    return Math.round(num * 100) / 100;
  }

  function formatMoney(num) {
    return num % 1 === 0 ? "$" + num.toFixed(0) : "$" + num.toFixed(2);
  }

  function formatMoneyExact(num) {
    return "$" + num.toFixed(2);
  }

  function reduceBasket(state, action, buggyMode) {
    var nextItems = state.items.slice();
    var nextSubtotal = state.subtotal;
    var nextDiscountRate = state.discountRate;
    var nextApps = state.discountApplications;
    var nextTotal = state.total;

    if (action.type === "ADD_ITEM") {
      nextItems.push(action.payload);
      nextSubtotal = roundCents(nextSubtotal + action.payload.price);
      nextTotal = roundCents(nextSubtotal * (1 - nextDiscountRate));
    } else if (action.type === "REMOVE_ITEM") {
      var removedPrice = 0;
      nextItems = nextItems.filter(function (item) {
        if (item.id === action.payload.id) {
          removedPrice = item.price;
          return false;
        }
        return true;
      });
      nextSubtotal = roundCents(nextSubtotal - removedPrice);
      nextTotal = roundCents(nextSubtotal * (1 - nextDiscountRate));
    } else if (action.type === "APPLY_DISCOUNT") {
      var factor = 1 - action.payload.pct / 100;
      if (buggyMode) {
        /* Buggy reducer mutates/compounds running total instead of deriving from subtotal */
        nextApps = state.discountApplications + 1;
        nextTotal = roundCents(state.total * factor);
        nextDiscountRate = roundCents((1 - nextTotal / nextSubtotal) * 100) / 100;
      } else {
        /* Pure idempotent reducer derives total from subtotal + single discount rate */
        nextApps = 1;
        nextDiscountRate = action.payload.pct / 100;
        nextTotal = roundCents(nextSubtotal * (1 - nextDiscountRate));
      }
    }

    return {
      items: nextItems,
      subtotal: nextSubtotal,
      discountRate: nextDiscountRate,
      discountApplications: nextApps,
      total: nextTotal
    };
  }

  function buildTimeline(buggyMode) {
    var actions = buggyMode
      ? BASE_ACTIONS.concat([DUPLICATE_DISCOUNT_ACTION])
      : BASE_ACTIONS.slice();
    var snapshots = [
      {
        index: 0,
        action: null,
        prevState: null,
        state: INITIAL_STATE,
        isBug: false
      }
    ];
    var current = INITIAL_STATE;
    actions.forEach(function (act, idx) {
      var next = reduceBasket(current, act, buggyMode);
      snapshots.push({
        index: idx + 1,
        action: act,
        prevState: current,
        state: next,
        isBug: Boolean(act.isBugStep && buggyMode)
      });
      current = next;
    });
    return snapshots;
  }

  function injectStyles() {
    if (document.querySelector('style[data-lab-style="' + LAB_ID + '"]')) {
      return;
    }
    var style = document.createElement("style");
    style.setAttribute("data-lab-style", LAB_ID);
    style.textContent = [
      ".ch06-root { display: grid; gap: var(--space-4); }",
      ".ch06-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }",
      ".ch06-transport { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }",
      ".ch06-svg-frame { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); padding-block: var(--space-3); padding-inline: var(--space-3); overflow-inline: auto; }",
      ".lab-stage .ch06-svg-frame { background-color: var(--color-bg); }",
      ".ch06-node-hit { cursor: pointer; }",
      ".ch06-node-hit:focus-visible rect { stroke: var(--color-focus); stroke-width: 2.5; }",
      ".ch06-bug-toggle[aria-pressed='true'] { background-color: var(--color-danger-soft); border-color: var(--color-danger); color: var(--color-danger); }",
      ".ch06-diff-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); padding-block: var(--space-2); padding-inline: var(--space-3); border-radius: var(--radius-sm); background-color: var(--color-code-bg); border: var(--border-thin) solid var(--color-border); font-size: var(--text-xs); }",
      ".ch06-diff-bar--bug { background-color: var(--color-danger-soft); border-color: var(--color-danger); color: var(--color-danger); }",
      ".ch06-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }"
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

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function buildTapeSvg(snapshots, stepIndex, buggyMode, uid, onSelectStep) {
    var count = snapshots.length;
    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 760 296",
      role: "img",
      "aria-label":
        "Redux time-travel tape at step " +
        stepIndex +
        " of " +
        (count - 1) +
        ", basket total " +
        formatMoneyExact(snapshots[stepIndex].state.total)
    });

    svg.appendChild(
      svgEl("title", null, "Redux Time-Travel Tape and Pure Reducer Pipeline")
    );

    var defs = svgEl("defs");
    function addMarker(id, fillVar) {
      var m = svgEl("marker", {
        id: id,
        viewBox: "0 0 10 10",
        refX: "8.5",
        refY: "5",
        markerWidth: "5.5",
        markerHeight: "5.5",
        orient: "auto"
      });
      m.appendChild(svgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: fillVar }));
      defs.appendChild(m);
    }
    addMarker("ch06-arr-ok-" + uid, "var(--color-diagram-stroke)");
    addMarker("ch06-arr-accent-" + uid, "var(--color-accent)");
    addMarker("ch06-arr-bug-" + uid, "var(--color-danger)");
    svg.appendChild(defs);

    /* Band 1 Header */
    svg.appendChild(
      svgEl(
        "text",
        { x: 16, y: 20, "font-size": 11, "font-weight": 600 },
        "Action Tape (click any state snapshot to time-travel)"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 744,
          y: 20,
          "text-anchor": "end",
          "font-size": 10.5,
          class: "svg-mono",
          fill: buggyMode ? "var(--color-danger)" : "var(--color-success)"
        },
        buggyMode
          ? "Replay mode: BUGGY reducer (compounds total × 0.9)"
          : "Replay mode: PURE reducer (idempotent discount)"
      )
    );

    /* Tape rail background */
    svg.appendChild(
      svgEl("rect", {
        x: 16,
        y: 32,
        width: 728,
        height: 108,
        rx: 8,
        fill: "var(--color-surface)",
        stroke: "var(--color-border)",
        "stroke-width": 1
      })
    );

    /* Compute evenly spaced state nodes */
    var marginX = 32;
    var nodeW = count === 6 ? 88 : 96;
    var nodeH = 54;
    var nodeY = 64;
    var usableW = 760 - marginX * 2 - nodeW;
    var stepX = count > 1 ? usableW / (count - 1) : 0;

    /* Draw connecting action arrows first */
    for (var i = 1; i < count; i += 1) {
      var prevX = marginX + (i - 1) * stepX + nodeW;
      var currX = marginX + i * stepX;
      var midX = (prevX + currX) / 2;
      var midY = nodeY + nodeH / 2;
      var isFuture = i > stepIndex;
      var isCurrentEdge = i === stepIndex;
      var snap = snapshots[i];
      var edgeColor = snap.isBug
        ? "var(--color-danger)"
        : isCurrentEdge
          ? "var(--color-accent)"
          : "var(--color-diagram-stroke)";
      var markerId = snap.isBug
        ? "ch06-arr-bug-" + uid
        : isCurrentEdge
          ? "ch06-arr-accent-" + uid
          : "ch06-arr-ok-" + uid;

      svg.appendChild(
        svgEl("line", {
          x1: prevX + 2,
          y1: midY,
          x2: currX - 4,
          y2: midY,
          stroke: edgeColor,
          "stroke-width": isCurrentEdge ? 2.2 : 1.4,
          "stroke-dasharray": isFuture ? "4 3" : "none",
          opacity: isFuture ? 0.45 : 1,
          "marker-end": "url(#" + markerId + ")"
        })
      );

      /* Action label above arrow */
      svg.appendChild(
        svgEl(
          "text",
          {
            x: midX,
            y: nodeY - 10,
            "text-anchor": "middle",
            "font-size": count === 6 ? 8.8 : 9.5,
            "font-weight": isCurrentEdge || snap.isBug ? 700 : 500,
            class: "svg-mono",
            fill: snap.isBug
              ? "var(--color-danger)"
              : isCurrentEdge
                ? "var(--color-accent)"
                : "var(--color-text-muted)",
            opacity: isFuture ? 0.55 : 1
          },
          snap.action.shortLabel
        )
      );
    }

    /* Draw clickable state nodes */
    snapshots.forEach(function (snap, idx) {
      var nx = marginX + idx * stepX;
      var isCurrent = idx === stepIndex;
      var isFuture = idx > stepIndex;

      var g = svgEl("g", {
        class: "ch06-node-hit",
        role: "button",
        tabindex: "0",
        "aria-label":
          "Jump to state S" +
          idx +
          ": " +
          formatMoneyExact(snap.state.total) +
          (snap.action ? " after " + snap.action.type : " (initial state)")
      });

      var fill = "var(--color-surface-elevated)";
      var stroke = "var(--color-border-strong)";
      if (snap.isBug) {
        fill = "var(--color-danger-soft)";
        stroke = "var(--color-danger)";
      } else if (isCurrent) {
        fill = "var(--color-accent-soft)";
        stroke = "var(--color-accent)";
      } else if (!isFuture) {
        fill = "var(--color-surface-elevated)";
        stroke = "var(--color-info)";
      }

      /* Playhead triangle marker above active node */
      if (isCurrent) {
        var cx = nx + nodeW / 2;
        svg.appendChild(
          svgEl("path", {
            d: "M " + (cx - 6) + " 36 L " + (cx + 6) + " 36 L " + cx + " 44 Z",
            fill: snap.isBug ? "var(--color-danger)" : "var(--color-accent)"
          })
        );
      }

      g.appendChild(
        svgEl("rect", {
          x: nx,
          y: nodeY,
          width: nodeW,
          height: nodeH,
          rx: 7,
          fill: fill,
          stroke: stroke,
          "stroke-width": isCurrent ? 2.4 : 1.3,
          opacity: isFuture ? 0.52 : 1
        })
      );

      g.appendChild(
        svgEl(
          "text",
          {
            x: nx + nodeW / 2,
            y: nodeY + 18,
            "text-anchor": "middle",
            "font-size": 9.5,
            "font-weight": 600,
            class: "svg-mono",
            fill: snap.isBug ? "var(--color-danger)" : "var(--color-text-muted)",
            opacity: isFuture ? 0.65 : 1
          },
          idx === 0 ? "S0 · Init" : snap.isBug ? "S5 · BUG" : "S" + idx + " · t=" + idx
        )
      );

      g.appendChild(
        svgEl(
          "text",
          {
            x: nx + nodeW / 2,
            y: nodeY + 40,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 700,
            class: "svg-mono",
            fill: snap.isBug
              ? "var(--color-danger)"
              : isCurrent
                ? "var(--color-accent)"
                : "var(--color-text)",
            opacity: isFuture ? 0.6 : 1
          },
          formatMoney(snap.state.total)
        )
      );

      g.addEventListener("click", function () {
        onSelectStep(idx);
      });
      g.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onSelectStep(idx);
        }
      });

      svg.appendChild(g);
    });

    /* ======================================================================
       Band 2: Pure Reducer Transition View (prevState + action -> nextState)
       ====================================================================== */
    var activeSnap = snapshots[stepIndex];
    var py = 160;
    var bh = 122;

    svg.appendChild(
      svgEl(
        "text",
        { x: 16, y: 154, "font-size": 11, "font-weight": 600 },
        "Reducer Inspection:  (prevState, action) => nextState"
      )
    );

    /* Box 1: Previous State */
    svg.appendChild(
      svgEl("rect", {
        x: 16,
        y: py,
        width: 214,
        height: bh,
        rx: 8,
        class: "svg-box"
      })
    );
    svg.appendChild(
      svgEl("text", { x: 28, y: py + 21, "font-size": 10.5, "font-weight": 600, class: "svg-muted" },
        activeSnap.prevState ? "PREVIOUS STATE (S" + (stepIndex - 1) + ")" : "INITIAL SEED"
      )
    );
    if (activeSnap.prevState) {
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 44, "font-size": 11, class: "svg-mono" },
          "items: " + activeSnap.prevState.items.length
        )
      );
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 64, "font-size": 11, class: "svg-mono" },
          "subtotal: " + formatMoneyExact(activeSnap.prevState.subtotal)
        )
      );
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 84, "font-size": 11, class: "svg-mono" },
          "discount: " + Math.round(activeSnap.prevState.discountRate * 100) + "%"
        )
      );
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 106, "font-size": 12.5, "font-weight": 700, class: "svg-mono" },
          "total: " + formatMoneyExact(activeSnap.prevState.total)
        )
      );
    } else {
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 54, "font-size": 11, class: "svg-muted" },
          "No action dispatched yet."
        )
      );
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 76, "font-size": 10.5, class: "svg-mono svg-muted" },
          "Store boots at S0 ($54.00)"
        )
      );
      svg.appendChild(
        svgEl("text", { x: 28, y: py + 98, "font-size": 10.5, class: "svg-muted" },
          "Step forward to dispatch."
        )
      );
    }

    /* Arrow 1 -> 2 */
    svg.appendChild(
      svgEl("line", {
        x1: 232,
        y1: py + bh / 2,
        x2: 262,
        y2: py + bh / 2,
        stroke: "var(--color-diagram-stroke)",
        "stroke-width": 1.6,
        "marker-end": "url(#ch06-arr-ok-" + uid + ")"
      })
    );

    /* Box 2: Dispatched Action & Reducer Formula */
    svg.appendChild(
      svgEl("rect", {
        x: 266,
        y: py,
        width: 228,
        height: bh,
        rx: 8,
        class: activeSnap.isBug
          ? "svg-box svg-box--danger"
          : activeSnap.action
            ? "svg-box svg-box--info"
            : "svg-box"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 278,
          y: py + 21,
          "font-size": 10.5,
          "font-weight": 600,
          fill: activeSnap.isBug ? "var(--color-danger)" : "var(--color-info)"
        },
        activeSnap.action ? "DISPATCHED ACTION #" + stepIndex : "REDUCER IDLE"
      )
    );
    if (activeSnap.action) {
      svg.appendChild(
        svgEl("text", { x: 278, y: py + 44, "font-size": 11.5, "font-weight": 700, class: "svg-mono" },
          'type: "' + activeSnap.action.type + '"'
        )
      );
      svg.appendChild(
        svgEl("text", { x: 278, y: py + 64, "font-size": 9.8, class: "svg-mono svg-muted" },
          activeSnap.action.payloadText
        )
      );
      svg.appendChild(
        svgEl("line", {
          x1: 278,
          y1: py + 78,
          x2: 482,
          y2: py + 78,
          stroke: "var(--color-border)",
          "stroke-width": 1
        })
      );
      var formulaText = activeSnap.isBug
        ? "BUG: $56.70 × 0.90 = $51.03"
        : activeSnap.action.type === "APPLY_DISCOUNT"
          ? "PURE: $63.00 × 0.90 = $56.70"
          : "PURE: sum(items) = " + formatMoneyExact(activeSnap.state.total);
      svg.appendChild(
        svgEl(
          "text",
          {
            x: 278,
            y: py + 102,
            "font-size": 10.5,
            "font-weight": 600,
            class: "svg-mono",
            fill: activeSnap.isBug ? "var(--color-danger)" : "var(--color-success)"
          },
          formulaText
        )
      );
    } else {
      svg.appendChild(
        svgEl("text", { x: 278, y: py + 58, "font-size": 11, class: "svg-mono svg-muted" },
          "@@redux/INIT"
        )
      );
      svg.appendChild(
        svgEl("text", { x: 278, y: py + 82, "font-size": 10.5, class: "svg-muted" },
          "Pure function · zero side effects"
        )
      );
    }

    /* Arrow 2 -> 3 */
    svg.appendChild(
      svgEl("line", {
        x1: 496,
        y1: py + bh / 2,
        x2: 526,
        y2: py + bh / 2,
        stroke: activeSnap.isBug ? "var(--color-danger)" : "var(--color-accent)",
        "stroke-width": 1.8,
        "marker-end":
          "url(#" +
          (activeSnap.isBug ? "ch06-arr-bug-" : "ch06-arr-accent-") +
          uid +
          ")"
      })
    );

    /* Box 3: Resulting Immutable State */
    svg.appendChild(
      svgEl("rect", {
        x: 530,
        y: py,
        width: 214,
        height: bh,
        rx: 8,
        class: activeSnap.isBug ? "svg-box svg-box--danger" : "svg-box svg-box--accent"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 542,
          y: py + 21,
          "font-size": 10.5,
          "font-weight": 600,
          fill: activeSnap.isBug ? "var(--color-danger)" : "var(--color-accent)"
        },
        "CURRENT STATE (S" + stepIndex + ")"
      )
    );
    svg.appendChild(
      svgEl("text", { x: 542, y: py + 44, "font-size": 11, class: "svg-mono" },
        "items: " + activeSnap.state.items.length
      )
    );
    svg.appendChild(
      svgEl("text", { x: 542, y: py + 64, "font-size": 11, class: "svg-mono" },
        "subtotal: " + formatMoneyExact(activeSnap.state.subtotal)
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 542,
          y: py + 84,
          "font-size": 11,
          class: "svg-mono",
          fill: activeSnap.isBug ? "var(--color-danger)" : "var(--color-text)"
        },
        activeSnap.isBug
          ? "discount: 10% + 10% (19%!)"
          : "discount: " + Math.round(activeSnap.state.discountRate * 100) + "%"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: 542,
          y: py + 106,
          "font-size": 13,
          "font-weight": 700,
          class: "svg-mono",
          fill: activeSnap.isBug ? "var(--color-danger)" : "var(--color-accent)"
        },
        "total: " + formatMoneyExact(activeSnap.state.total)
      )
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
      step: 0,
      buggyMode: false,
      playing: false,
      timerId: null
    };

    var mount = prepareMount(
      slot,
      "Redux Time-Travel Tape & Deterministic Bug Replay",
      "Step forward and backward through the four basket actions ($54 → $78 → $87 → $63 → $56.70), or toggle the buggy double-discount replay ($51.03) to see how an action log reproduces state bugs deterministically."
    );

    var root = el("div", { class: "ch06-root" });

    /* Controls toolbar */
    var toolbar = el("div", { class: "ch06-toolbar" });
    var transport = el("div", {
      class: "ch06-transport",
      role: "group",
      "aria-label": "Time-travel tape controls"
    });

    var btnReset = el("button", { type: "button", class: "lab-btn" }, "⏮ Reset");
    var btnBack = el("button", { type: "button", class: "lab-btn" }, "◀ Step Back");
    var btnFwd = el("button", { type: "button", class: "lab-btn lab-btn--primary" }, "Step Forward ▶");
    var btnPlay = el("button", { type: "button", class: "lab-btn" }, "Replay Tape");

    transport.appendChild(btnReset);
    transport.appendChild(btnBack);
    transport.appendChild(btnFwd);
    transport.appendChild(btnPlay);
    toolbar.appendChild(transport);

    var btnBug = el(
      "button",
      {
        type: "button",
        class: "lab-btn ch06-bug-toggle",
        "aria-pressed": "false"
      },
      "Buggy double discount ($51.03)"
    );
    toolbar.appendChild(btnBug);
    root.appendChild(toolbar);

    var svgWrap = el("div", { class: "ch06-svg-frame" });
    root.appendChild(svgWrap);

    var diffBar = el("div", { class: "ch06-diff-bar", "aria-live": "polite" });
    root.appendChild(diffBar);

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

    var outStep = makeReadout("Tape Position");
    var outItems = makeReadout("Basket Contents");
    var outSubtotal = makeReadout("Subtotal");
    var outTotal = makeReadout("Basket Total");
    root.appendChild(readouts);

    mount.appendChild(root);

    function stopPlayback() {
      if (state.timerId !== null) {
        window.clearInterval(state.timerId);
        state.timerId = null;
      }
      state.playing = false;
      btnPlay.textContent = "Replay Tape";
      btnPlay.setAttribute("aria-pressed", "false");
    }

    function render() {
      var snapshots = buildTimeline(state.buggyMode);
      var maxStep = snapshots.length - 1;
      if (state.step > maxStep) {
        state.step = maxStep;
      }
      var snap = snapshots[state.step];

      btnReset.disabled = state.step === 0;
      btnBack.disabled = state.step === 0;
      btnFwd.disabled = state.step === maxStep;
      btnBug.setAttribute("aria-pressed", String(state.buggyMode));

      svgWrap.innerHTML = "";
      svgWrap.appendChild(
        buildTapeSvg(snapshots, state.step, state.buggyMode, uid, function (targetIdx) {
          stopPlayback();
          state.step = targetIdx;
          render();
        })
      );

      outStep.textContent = "S" + state.step + " / S" + maxStep;
      outItems.textContent =
        snap.state.items.length +
        " items (" +
        snap.state.items
          .map(function (it) {
            return it.name.split(" ").pop();
          })
          .join(", ") +
        ")";
      outSubtotal.textContent = formatMoneyExact(snap.state.subtotal);
      outTotal.textContent = formatMoneyExact(snap.state.total);

      if (snap.isBug) {
        diffBar.className = "ch06-diff-bar ch06-diff-bar--bug";
        diffBar.textContent =
          "Double-discount bug reproduced: APPLY_DISCOUNT ran twice against state.total ($63.00 → $56.70 → $51.03, losing an extra $5.67). Fix: derive total from subtotal × (1 − discountRate).";
      } else if (state.step === 0) {
        diffBar.className = "ch06-diff-bar";
        diffBar.textContent =
          "Initial store snapshot S0 ($54.00): Typography Book ($36) + Grid Notebook ($18). Step forward or click any node on the tape.";
      } else {
        diffBar.className = "ch06-diff-bar";
        var delta = roundCents(snap.state.total - snap.prevState.total);
        var sign = delta >= 0 ? "+" : "−";
        diffBar.textContent =
          "Action #" +
          state.step +
          " (" +
          snap.action.type +
          "): " +
          formatMoneyExact(snap.prevState.total) +
          " → " +
          formatMoneyExact(snap.state.total) +
          " (" +
          sign +
          formatMoneyExact(Math.abs(delta)) +
          "). State history remains immutable.";
      }
    }

    btnReset.addEventListener("click", function () {
      stopPlayback();
      state.step = 0;
      render();
    });

    btnBack.addEventListener("click", function () {
      stopPlayback();
      if (state.step > 0) {
        state.step -= 1;
        render();
      }
    });

    btnFwd.addEventListener("click", function () {
      stopPlayback();
      var maxStep = buildTimeline(state.buggyMode).length - 1;
      if (state.step < maxStep) {
        state.step += 1;
        render();
      }
    });

    btnPlay.addEventListener("click", function () {
      if (state.playing) {
        stopPlayback();
        return;
      }
      var maxStep = buildTimeline(state.buggyMode).length - 1;
      if (prefersReducedMotion()) {
        /* Under reduced motion, step immediately to end without timed animation */
        state.step = state.step >= maxStep ? 0 : maxStep;
        render();
        return;
      }
      state.step = 0;
      state.playing = true;
      btnPlay.textContent = "Pause Replay";
      btnPlay.setAttribute("aria-pressed", "true");
      render();

      state.timerId = window.setInterval(function () {
        var currentMax = buildTimeline(state.buggyMode).length - 1;
        if (state.step >= currentMax) {
          stopPlayback();
          return;
        }
        state.step += 1;
        render();
      }, 750);
    });

    btnBug.addEventListener("click", function () {
      stopPlayback();
      state.buggyMode = !state.buggyMode;
      if (state.buggyMode) {
        /* Jump directly to the buggy double-discount snapshot so $51.03 is immediately clear */
        state.step = 5;
      } else if (state.step > 4) {
        state.step = 4;
      }
      render();
    });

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
  window.QuietCraftLabs.ch06ReduxTimetravel = init;
})();
