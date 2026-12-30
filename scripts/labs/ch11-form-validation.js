/* ==========================================================================
   The Quiet Craft — Chapter 11 Interactive Lab
   Email Validation Timing Comparison: "Every Keystroke" (noisy premature
   errors) vs "On Blur" (polite checking + early clear on fix).
   Pure vanilla JS + inline SVG, zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var LAB_ID = "ch11-form-validation";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STYLE_ID = "qc-style-" + LAB_ID;
  var SAMPLE_EMAIL = "maria.lopez@mail.com";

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
      ".qc-ch11 { display: grid; gap: var(--space-5); font-family: var(--font-ui); color: var(--color-text); }",
      ".qc-ch11-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }",
      ".qc-ch11-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }",
      ".qc-ch11-form-card { display: grid; gap: var(--space-3); padding-block: var(--space-4); padding-inline: var(--space-4); background-color: var(--color-surface); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-md); }",
      ".qc-ch11-field-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-2); align-items: start; }",
      ".qc-ch11-label { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2); font-size: var(--text-xs); font-weight: 600; color: var(--color-text); }",
      ".qc-ch11-hint { font-weight: 400; color: var(--color-text-muted); }",
      ".qc-ch11-input { inline-size: 100%; min-block-size: 2.5rem; padding-block: var(--space-2); padding-inline: var(--space-3); background-color: var(--color-surface-elevated); color: var(--color-text); border: var(--border-medium) solid var(--color-border-strong); border-radius: var(--radius-sm); font-family: var(--font-mono); font-size: var(--text-sm); }",
      ".qc-ch11-input[data-state='error'] { border-color: var(--color-danger); }",
      ".qc-ch11-input[data-state='valid'] { border-color: var(--color-success); }",
      ".qc-ch11-feedback { display: flex; align-items: center; gap: var(--space-2); min-block-size: 1.75rem; padding-block: var(--space-1); padding-inline: var(--space-2); border-radius: var(--radius-xs); font-size: var(--text-xs); line-height: 1.4; transition: opacity var(--duration-fast) var(--ease-standard); }",
      ".qc-ch11-feedback[data-state='idle'] { color: var(--color-text-muted); background-color: transparent; padding-inline: 0; }",
      ".qc-ch11-feedback[data-state='typing'] { color: var(--color-info); background-color: var(--color-info-soft); }",
      ".qc-ch11-feedback[data-state='error'] { color: var(--color-danger); background-color: var(--color-danger-soft); font-weight: 600; }",
      ".qc-ch11-feedback[data-state='valid'] { color: var(--color-success); background-color: var(--color-success-soft); font-weight: 600; }",
      ".qc-ch11-svg-wrap { background-color: var(--color-surface-elevated); border: var(--border-thin) solid var(--color-border); border-radius: var(--radius-sm); padding-block: var(--space-3); padding-inline: var(--space-3); }",
      ".qc-ch11-svg-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--space-2); margin-block-end: var(--space-2); }",
      ".qc-ch11-svg-title { margin: 0; font-size: var(--text-xs); font-weight: 600; color: var(--color-text); }",
      ".qc-ch11-svg-sub { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }",
      "@media (max-width: 34rem) { .qc-ch11-field-row { grid-template-columns: 1fr; } }",
      "@media (prefers-reduced-motion: reduce) { .qc-ch11-feedback { transition: none; } }"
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

  function validateEmail(raw) {
    var val = (raw || "").trim();
    if (!val) {
      return { valid: false, empty: true, reason: "Enter an email address." };
    }
    if (/\s/.test(val)) {
      return { valid: false, empty: false, reason: "Email addresses cannot contain spaces." };
    }
    var atIdx = val.indexOf("@");
    if (atIdx === -1) {
      return { valid: false, empty: false, reason: 'Include an "@" symbol (e.g. maria.lopez@mail.com).' };
    }
    if (atIdx === 0) {
      return { valid: false, empty: false, reason: 'Add a mailbox name before "@".' };
    }
    var domain = val.slice(atIdx + 1);
    if (!domain) {
      return { valid: false, empty: false, reason: 'Add a domain after "@" (e.g. mail.com).' };
    }
    var dotIdx = domain.lastIndexOf(".");
    if (dotIdx <= 0) {
      return { valid: false, empty: false, reason: 'Add a domain extension such as ".com".' };
    }
    var tld = domain.slice(dotIdx + 1);
    if (tld.length < 2) {
      return { valid: false, empty: false, reason: "Finish the domain extension (at least 2 letters)." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
      return { valid: false, empty: false, reason: "Enter a valid email address." };
    }
    return { valid: true, empty: false, reason: "Valid email address — ready to continue." };
  }

  function buildStatusIcon(state) {
    var svg = svgEl("svg", {
      width: 16,
      height: 16,
      viewBox: "0 0 16 16",
      "aria-hidden": "true"
    });
    if (state === "valid") {
      svg.appendChild(
        svgEl("circle", { cx: 8, cy: 8, r: 7, fill: "none", stroke: "currentColor", "stroke-width": "1.5" })
      );
      svg.appendChild(
        svgEl("path", { d: "M 4.5 8.2 L 7 10.6 L 11.5 5.6", fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" })
      );
    } else if (state === "error") {
      svg.appendChild(
        svgEl("circle", { cx: 8, cy: 8, r: 7, fill: "none", stroke: "currentColor", "stroke-width": "1.5" })
      );
      svg.appendChild(
        svgEl("line", { x1: 8, y1: 4.5, x2: 8, y2: 8.8, stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round" })
      );
      svg.appendChild(
        svgEl("circle", { cx: 8, cy: 11.3, r: 0.9, fill: "currentColor" })
      );
    } else {
      svg.appendChild(
        svgEl("circle", { cx: 8, cy: 8, r: 5.5, fill: "none", stroke: "currentColor", "stroke-width": "1.4", "stroke-dasharray": "2.5 2" })
      );
    }
    return svg;
  }

  function buildKeystrokeTimelineSvg(typedValue, blurred, activeMode) {
    var text = typedValue.length > 0 ? typedValue : SAMPLE_EMAIL;
    var isPreview = typedValue.length === 0;
    var chars = text.slice(0, 24).split("");
    var width = 760;
    var height = 186;
    var labelW = 132;
    var rightPad = 76;
    var usableW = width - labelW - rightPad;
    var cellGap = 3;
    var cellW = Math.min(26, Math.max(16, (usableW - cellGap * (chars.length - 1)) / Math.max(1, chars.length)));

    var svg = svgEl("svg", {
      class: "lab-svg",
      viewBox: "0 0 " + width + " " + height,
      role: "img",
      "aria-label":
        "Keystroke validation timeline comparing Every Keystroke noisy errors against On Blur polite checking for " +
        text
    });
    svg.appendChild(
      svgEl("title", null, "Keystroke-by-Keystroke Validation Timing Comparison")
    );
    svg.appendChild(
      svgEl(
        "desc",
        null,
        "Top row shows Every Keystroke validation flagging almost every intermediate character as an error; bottom row shows On Blur waiting calmly until focus leaves the field."
      )
    );

    /* Track header highlight for active mode */
    var topY = 34;
    var botY = 108;

    svg.appendChild(
      svgEl("rect", {
        x: 4,
        y: activeMode === "keystroke" ? topY - 12 : botY - 12,
        width: width - 8,
        height: 62,
        rx: 7,
        fill: activeMode === "keystroke" ? "var(--color-danger-soft)" : "var(--color-success-soft)",
        opacity: "0.45"
      })
    );

    /* Track labels */
    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: topY + 14, "font-size": "12", "font-weight": "700" },
        "Every Keystroke"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: topY + 30, "font-size": "10", class: "svg-mono svg-muted" },
        "on input event"
      )
    );

    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: botY + 14, "font-size": "12", "font-weight": "700" },
        "On Blur"
      )
    );
    svg.appendChild(
      svgEl(
        "text",
        { x: 14, y: botY + 30, "font-size": "10", class: "svg-mono svg-muted" },
        "on blur + early fix"
      )
    );

    /* Evaluate prefix at each character */
    var eagerErrors = 0;
    var prefix = "";
    var endX = labelW;

    chars.forEach(function (ch, idx) {
      prefix += ch;
      var check = validateEmail(prefix);
      var cx = labelW + idx * (cellW + cellGap);
      endX = cx + cellW;

      if (!check.valid) {
        eagerErrors += 1;
      }

      /* Top track cell (Every Keystroke) */
      svg.appendChild(
        svgEl("rect", {
          x: cx.toFixed(1),
          y: topY,
          width: cellW.toFixed(1),
          height: 28,
          rx: 4,
          class: check.valid ? "svg-box--success" : "svg-box--danger",
          opacity: isPreview ? "0.75" : "1"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cx + cellW / 2).toFixed(1),
            y: topY + 18,
            "text-anchor": "middle",
            "font-size": "11",
            "font-weight": "600",
            class: "svg-mono",
            fill: check.valid ? "var(--color-success)" : "var(--color-danger)"
          },
          ch
        )
      );
      /* Tiny marker under top cell */
      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cx + cellW / 2).toFixed(1),
            y: topY + 41,
            "text-anchor": "middle",
            "font-size": "9",
            fill: check.valid ? "var(--color-success)" : "var(--color-danger)"
          },
          check.valid ? "✓" : "!"
        )
      );

      /* Bottom track cell (On Blur — calm while typing) */
      svg.appendChild(
        svgEl("rect", {
          x: cx.toFixed(1),
          y: botY,
          width: cellW.toFixed(1),
          height: 28,
          rx: 4,
          class: "svg-box",
          opacity: isPreview ? "0.75" : "1"
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cx + cellW / 2).toFixed(1),
            y: botY + 18,
            "text-anchor": "middle",
            "font-size": "11",
            class: "svg-mono svg-muted"
          },
          ch
        )
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: (cx + cellW / 2).toFixed(1),
            y: botY + 41,
            "text-anchor": "middle",
            "font-size": "9",
            class: "svg-muted"
          },
          "·"
        )
      );
    });

    /* Blur check node at end of bottom track */
    var finalCheck = validateEmail(text);
    var blurBoxX = Math.min(width - 68, endX + 8);
    var blurIsChecked = isPreview || blurred;
    svg.appendChild(
      svgEl("rect", {
        x: blurBoxX.toFixed(1),
        y: botY,
        width: 58,
        height: 28,
        rx: 5,
        class: !blurIsChecked
          ? "svg-box--info"
          : finalCheck.valid
            ? "svg-box--success"
            : "svg-box--warning"
      })
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: (blurBoxX + 29).toFixed(1),
          y: botY + 18,
          "text-anchor": "middle",
          "font-size": "10.5",
          "font-weight": "700",
          fill: !blurIsChecked
            ? "var(--color-info)"
            : finalCheck.valid
              ? "var(--color-success)"
              : "var(--color-warning)"
        },
        !blurIsChecked ? "Wait…" : finalCheck.valid ? "Blur ✓" : "Blur !"
      )
    );

    /* Right summary counts */
    svg.appendChild(
      svgEl(
        "text",
        {
          x: width - 10,
          y: 17,
          "text-anchor": "end",
          "font-size": "10.5",
          class: "svg-mono svg-muted"
        },
        (isPreview ? 'Reference trace for "' + SAMPLE_EMAIL + '": ' : "Live trace: ") +
          eagerErrors +
          " premature error" +
          (eagerErrors === 1 ? "" : "s") +
          " vs 0 while typing"
      )
    );

    svg.appendChild(
      svgEl(
        "text",
        {
          x: 14,
          y: height - 8,
          "font-size": "10.5",
          class: "svg-muted"
        },
        "! = premature error shown mid-word   ·   · = quiet while typing   ·   Blur ✓ = validated once user finishes"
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
      htmlEl("h3", "lab-title", "Email Validation Timing: Every Keystroke vs On Blur")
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
    var root = htmlEl("div", "qc-ch11");
    mountTarget.appendChild(root);

    var state = {
      mode: "keystroke", /* "keystroke" | "blur" */
      value: "",
      touched: false,
      blurred: false,
      hasShownErrorOnBlur: false,
      keystrokes: 0,
      prematureErrors: 0,
      autoTimer: null
    };

    /* Top controls */
    var controlsRow = htmlEl("div", "qc-ch11-controls");
    var seg = htmlEl("div", "lab-segmented");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Validation timing strategy");

    var btnKeystroke = htmlEl("button", "lab-btn", "Every Keystroke");
    btnKeystroke.type = "button";
    var btnBlur = htmlEl("button", "lab-btn", "On Blur (Polite)");
    btnBlur.type = "button";
    seg.appendChild(btnKeystroke);
    seg.appendChild(btnBlur);

    var actions = htmlEl("div", "qc-ch11-actions");
    var demoBtn = htmlEl("button", "lab-btn lab-btn--primary", "Auto-type maria.lopez@mail.com");
    demoBtn.type = "button";
    var resetBtn = htmlEl("button", "lab-btn", "Reset");
    resetBtn.type = "button";
    actions.appendChild(demoBtn);
    actions.appendChild(resetBtn);

    controlsRow.appendChild(seg);
    controlsRow.appendChild(actions);
    root.appendChild(controlsRow);

    /* Form card */
    var formCard = htmlEl("div", "qc-ch11-form-card");
    var inputId = "qc-ch11-email-" + Math.random().toString(36).slice(2, 7);
    var feedbackId = inputId + "-feedback";

    var labelEl = htmlEl("label", "qc-ch11-label");
    labelEl.setAttribute("for", inputId);
    labelEl.appendChild(htmlEl("span", "", "Email address"));
    labelEl.appendChild(
      htmlEl("span", "qc-ch11-hint", "Try typing maria.lopez@mail.com, then Tab or click Continue")
    );
    formCard.appendChild(labelEl);

    var fieldRow = htmlEl("div", "qc-ch11-field-row");
    var input = document.createElement("input");
    input.type = "email";
    input.id = inputId;
    input.className = "qc-ch11-input";
    input.placeholder = SAMPLE_EMAIL;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-describedby", feedbackId);
    input.setAttribute("aria-invalid", "false");

    var continueBtn = htmlEl("button", "lab-btn", "Continue");
    continueBtn.type = "button";
    continueBtn.title = "Moves focus out of the email field to trigger blur validation";

    fieldRow.appendChild(input);
    fieldRow.appendChild(continueBtn);
    formCard.appendChild(fieldRow);

    var feedback = htmlEl("div", "qc-ch11-feedback");
    feedback.id = feedbackId;
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    formCard.appendChild(feedback);

    root.appendChild(formCard);

    /* SVG Timeline Card */
    var svgCard = htmlEl("div", "qc-ch11-svg-wrap");
    var svgHead = htmlEl("div", "qc-ch11-svg-head");
    svgHead.appendChild(
      htmlEl("h4", "qc-ch11-svg-title", "Keystroke Interruption Timeline")
    );
    svgHead.appendChild(
      htmlEl("p", "qc-ch11-svg-sub", "Compare error interrupts per keystroke across both strategies.")
    );
    svgCard.appendChild(svgHead);
    var svgSlot = htmlEl("div");
    svgCard.appendChild(svgSlot);
    root.appendChild(svgCard);

    /* Readouts */
    var readouts = htmlEl("div", "lab-readouts");
    function makeReadout(label) {
      var box = htmlEl("div", "lab-readout");
      box.appendChild(htmlEl("span", "lab-readout-label", label));
      var val = htmlEl("span", "lab-readout-value", "—");
      box.appendChild(val);
      return { box: box, val: val };
    }
    var rMode = makeReadout("Validation Strategy");
    var rErrors = makeReadout("Noisy Premature Errors");
    var rKeys = makeReadout("Keystrokes Typed");
    var rStatus = makeReadout("Field Feedback");
    readouts.appendChild(rMode.box);
    readouts.appendChild(rErrors.box);
    readouts.appendChild(rStatus.box);
    readouts.appendChild(rKeys.box);
    root.appendChild(readouts);

    function stopAutoType() {
      if (state.autoTimer !== null) {
        window.clearInterval(state.autoTimer);
        state.autoTimer = null;
      }
      demoBtn.disabled = false;
    }

    function computeVisualState() {
      var check = validateEmail(state.value);
      if (!state.touched && !state.blurred) {
        return {
          ui: "idle",
          statusText: "Idle",
          message: "Start typing maria.lopez@mail.com to observe validation timing."
        };
      }

      if (state.mode === "keystroke") {
        if (check.valid) {
          return { ui: "valid", statusText: "Valid", message: check.reason };
        }
        return { ui: "error", statusText: "Premature error", message: check.reason };
      }

      /* On Blur mode (punish late, reward early) */
      if (state.blurred) {
        if (check.valid) {
          return { ui: "valid", statusText: "Valid (on blur)", message: check.reason };
        }
        return { ui: "error", statusText: "Polite error (on blur)", message: check.reason };
      }

      /* User is still typing */
      if (state.hasShownErrorOnBlur) {
        if (check.valid) {
          return {
            ui: "valid",
            statusText: "Cleared early",
            message: "Fixed! Error cleared immediately once valid."
          };
        }
        return { ui: "error", statusText: "Fixing error", message: check.reason };
      }

      return {
        ui: "typing",
        statusText: "Typing quietly",
        message: "Waiting politely until you finish typing and leave the field…"
      };
    }

    function render() {
      btnKeystroke.setAttribute("aria-pressed", String(state.mode === "keystroke"));
      btnBlur.setAttribute("aria-pressed", String(state.mode === "blur"));

      var visual = computeVisualState();
      input.setAttribute("data-state", visual.ui);
      input.setAttribute("aria-invalid", String(visual.ui === "error"));

      feedback.setAttribute("data-state", visual.ui);
      feedback.innerHTML = "";
      feedback.appendChild(buildStatusIcon(visual.ui));
      feedback.appendChild(htmlEl("span", "", visual.message));

      svgSlot.innerHTML = "";
      svgSlot.appendChild(
        buildKeystrokeTimelineSvg(state.value, state.blurred, state.mode)
      );

      rMode.val.textContent =
        state.mode === "keystroke" ? "Every Keystroke" : "On Blur";
      rErrors.val.textContent = String(state.prematureErrors);
      rErrors.val.style.color =
        state.prematureErrors > 0 ? "var(--color-danger)" : "var(--color-success)";
      rKeys.val.textContent = String(state.keystrokes);
      rStatus.val.textContent = visual.statusText;
    }

    function resetState() {
      stopAutoType();
      state.value = "";
      state.touched = false;
      state.blurred = false;
      state.hasShownErrorOnBlur = false;
      state.keystrokes = 0;
      state.prematureErrors = 0;
      input.value = "";
      render();
    }

    function handleTypedChar(nextValue) {
      state.value = nextValue;
      state.touched = true;
      state.blurred = false;
      state.keystrokes += 1;

      var check = validateEmail(state.value);
      if (state.mode === "keystroke" && !check.valid) {
        state.prematureErrors += 1;
      }
      if (state.mode === "blur" && state.hasShownErrorOnBlur && check.valid) {
        state.hasShownErrorOnBlur = false;
      }
      render();
    }

    function handleBlurEvent() {
      if (!state.touched && !state.value) {
        return;
      }
      state.blurred = true;
      var check = validateEmail(state.value);
      if (state.mode === "blur" && !check.valid) {
        state.hasShownErrorOnBlur = true;
      }
      render();
    }

    input.addEventListener("input", function () {
      stopAutoType();
      handleTypedChar(input.value);
    });

    input.addEventListener("blur", handleBlurEvent);

    continueBtn.addEventListener("click", function () {
      state.touched = true;
      handleBlurEvent();
    });

    btnKeystroke.addEventListener("click", function () {
      state.mode = "keystroke";
      resetState();
    });

    btnBlur.addEventListener("click", function () {
      state.mode = "blur";
      resetState();
    });

    resetBtn.addEventListener("click", function () {
      resetState();
      input.focus();
    });

    demoBtn.addEventListener("click", function () {
      resetState();
      demoBtn.disabled = true;

      if (prefersReducedMotion()) {
        for (var i = 0; i < SAMPLE_EMAIL.length; i += 1) {
          var slice = SAMPLE_EMAIL.slice(0, i + 1);
          input.value = slice;
          handleTypedChar(slice);
        }
        handleBlurEvent();
        demoBtn.disabled = false;
        return;
      }

      var idx = 0;
      state.autoTimer = window.setInterval(function () {
        idx += 1;
        if (idx <= SAMPLE_EMAIL.length) {
          var slice = SAMPLE_EMAIL.slice(0, idx);
          input.value = slice;
          handleTypedChar(slice);
        } else {
          stopAutoType();
          handleBlurEvent();
        }
      }, 95);
    });

    render();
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
