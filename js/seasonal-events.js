
/**
 * ELWOIC Seasonal Events Engine (seasonal-events.js)
 * Multi-season ready · Auto-expires by Asia/Kolkata (IST) date · Zero dependencies
 *
 * Usage in index.html:
 *   <script src="seasonal-events.js" defer></script>
 *
 * Preview overrides:
 *   ?event=christmas   (force Christmas on)
 *   ?event=newyear     (force New Year on)
 *   ?event=off         (force off)
 *   ?christmas=1 / 0   (backwards-compatible)
 */
(function () {
  "use strict";

  const TZ = "Asia/Kolkata";

  // Configure active & future seasons here.
  // Each event automatically stops after its `end` date (inclusive, IST).
  const EVENTS = {
    christmas: {
      id: "christmas",
      start: { month: 12, day: 20 },
      end: { month: 12, day: 30 },
      hardStopAfter: "2026-12-31",
      pillText: "Merry Christmas · ELWOIC",
      tickerText:
        "✦ Season’s Greetings from ELWOIC — Wishing Elamkulam a safe, bright & joyful Christmas!",
      bulbPalette: ["#ff3b30", "#ffcc00", "#34c759", "#32ade6", "#ff9500", "#ff6b9d"],
      snow: {
        enabled: true,
        desktopCount: 38,
        mobileCount: 18,
        sparkles: 6
      }
    },
    newyear: {
      id: "newyear",
      start: { month: 12, day: 31 },
      end: { month: 1, day: 1 },
      hardStopAfter: "2027-01-02",
      pillText: "Happy New Year 2027 · ELWOIC",
      tickerText:
        "✦ Happy New Year 2027 from ELWOIC — Wishing Elamkulam a safe, peaceful & prosperous year ahead!",
      snow: { enabled: false, desktopCount: 0, mobileCount: 0, sparkles: 0 }
    }
    // Future examples you can enable later:
    // onam: { start: { month: 8, day: 20 }, end: { month: 9, day: 10 }, ... }
  };

  function getISTDateParts() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      iso: `${map.year}-${map.month}-${map.day}`
    };
  }

  function isWithinWindow(ev, now) {
    if (ev.hardStopAfter && now.iso >= ev.hardStopAfter) return false;

    const { month: m, day: d } = now;
    const { start, end } = ev;

    // Wraps across year boundary (e.g., Dec 20 -> Jan 1)
    if (start.month > end.month || (start.month === end.month && start.day > end.day)) {
      const afterStart = m > start.month || (m === start.month && d >= start.day);
      const beforeEnd = m < end.month || (m === end.month && d <= end.day);
      return afterStart || beforeEnd;
    }

    const afterStart = m > start.month || (m === start.month && d >= start.day);
    const beforeEnd = m < end.month || (m === end.month && d <= end.day);
    return afterStart && beforeEnd;
  }

  function resolveActiveEvent() {
    const params = new URLSearchParams(window.location.search);
    const paramEvent = (params.get("event") || "").toLowerCase();
    const legacyXmas = params.get("christmas");

    if (paramEvent === "off" || legacyXmas === "0" || legacyXmas === "false") {
      return null;
    }
    if (paramEvent && EVENTS[paramEvent]) {
      return EVENTS[paramEvent];
    }
    if (legacyXmas === "1" || legacyXmas === "true") {
      return EVENTS.christmas;
    }
    if (window.ELWOIC_SEASONAL_OVERRIDE === false) return null;
    if (typeof window.ELWOIC_SEASONAL_OVERRIDE === "string" && EVENTS[window.ELWOIC_SEASONAL_OVERRIDE]) {
      return EVENTS[window.ELWOIC_SEASONAL_OVERRIDE];
    }

    const now = getISTDateParts();
    for (const key of Object.keys(EVENTS)) {
      if (isWithinWindow(EVENTS[key], now)) return EVENTS[key];
    }
    return null;
  }

  const activeEvent = resolveActiveEvent();
  if (!activeEvent) return;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function injectStyles(ev) {
    if (document.getElementById("elwoic-seasonal-css")) return;
    const style = document.createElement("style");
    style.id = "elwoic-seasonal-css";
    style.textContent = `
      body.elwoic-seasonal-active .top-stripe {
        height: 4px;
        background: linear-gradient(90deg, #0d3d6e, #c9a227, #d62828, #2a9d8f, #c9a227, #0d3d6e) !important;
        background-size: 240% 100% !important;
        animation: elwoicStripeFlow 8s linear infinite;
      }

      /* Quiet New Year treatment: refined colours, no moving decorations */
      body.elwoic-seasonal-newyear .top-stripe {
        height: 3px;
        background: linear-gradient(90deg, #173b63 0%, #2b7180 38%, #d2ad55 72%, #173b63 100%) !important;
        background-size: 100% 100% !important;
        animation: none !important;
      }

      body.elwoic-seasonal-newyear #main-nav {
        border-bottom: 1px solid rgba(43, 113, 128, 0.22);
      }

      body.elwoic-seasonal-newyear .elwoic-season-pill {
        color: #173b63;
        background: linear-gradient(100deg, #f2f8fb, #fffaf0);
        border: 1px solid rgba(43, 113, 128, 0.35);
        letter-spacing: 0.25px;
        box-shadow: 0 1px 5px rgba(23, 59, 99, 0.06);
      }

      @keyframes elwoicStripeFlow {
        0% { background-position: 0% 50%; }
        100% { background-position: 240% 50%; }
      }

      /* Multi-color blinking & chasing bulbs along sticky nav bottom */
      .elwoic-bulb-strand {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding: 0 10px;
        height: 22px;
        background: linear-gradient(180deg, rgba(13,61,110,0.08), rgba(255,255,255,0));
        border-top: 2px solid #1b3652;
        pointer-events: none;
        position: relative;
        z-index: 102;
      }

      .elwoic-bulb-node {
        position: relative;
        width: 10px;
        height: 15px;
        margin-top: 2px;
        border-radius: 50% 50% 45% 45%;
        background: var(--bulb-color);
        box-shadow: 0 0 8px var(--bulb-color), 0 0 16px var(--bulb-color);
        animation: elwoicBulbBlink var(--blink-speed, 1.3s) ease-in-out var(--blink-delay, 0s) infinite;
      }

      .elwoic-bulb-node::before {
        content: "";
        position: absolute;
        top: -3px;
        left: 2px;
        width: 6px;
        height: 4px;
        border-radius: 1px;
        background: #0d3d6e;
      }

      .elwoic-bulb-node::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 2px;
        width: 3px;
        height: 5px;
        border-radius: 50%;
        background: rgba(255,255,255,0.85);
      }

      @keyframes elwoicBulbBlink {
        0%, 100% { filter: brightness(1.35) saturate(1.2); transform: scale(1.06); }
        45%      { filter: brightness(0.35) saturate(0.6); transform: scale(0.92); }
        70%      { filter: brightness(1.5) saturate(1.35); transform: scale(1.1); }
      }

      /* Pill & toggle in utility bar */
      .elwoic-season-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 1px 9px;
        border-radius: 999px;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.6px;
        color: #0d3d6e;
        background: linear-gradient(90deg, #fff7e0, #eef6ff, #ffeef0);
        border: 1px solid #c9a227;
        white-space: nowrap;
      }

      .elwoic-snow-btn {
        margin-right: 6px;
        padding: 2px 7px;
        border-radius: 4px;
        border: 1px solid #8ab4d8;
        background: #eef6ff;
        color: #0d3d6e;
        font-size: 9.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }

      .elwoic-snow-btn:hover { background: #dcebfa; }

      /* Santa hat on left logo */
      body.elwoic-seasonal-christmas .h-logo {
        position: relative !important;
        overflow: visible !important;
      }

      .elwoic-santa-hat {
        position: absolute;
        top: -16px;
        left: -11px;
        width: 40px;
        height: 31px;
        transform: rotate(-16deg);
        pointer-events: none;
        z-index: 6;
        filter: drop-shadow(0 2px 3px rgba(13, 61, 110, 0.25));
      }

      /* High-contrast snow canvas over white backgrounds */
      #elwoic-snow-canvas {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 95;
      }

      @media (max-width: 700px) {
        .elwoic-bulb-strand { padding: 0 4px; height: 18px; }
        .elwoic-bulb-node { width: 7px; height: 11px; }
        .elwoic-season-pill { font-size: 8.5px; padding: 1px 6px; }
        .elwoic-snow-btn { display: none; }
      }

      @media (prefers-reduced-motion: reduce) {
        .elwoic-bulb-node, body.elwoic-seasonal-active .top-stripe { animation: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function mountUtilityUI(ev) {
    const utilLeft = document.querySelector(".util-left");
    if (utilLeft && !document.querySelector(".elwoic-season-pill")) {
      const sep = document.createElement("div");
      sep.className = "util-sep";

      const pill = document.createElement("span");
      pill.className = "elwoic-season-pill";
      pill.textContent = `${ev.id === "christmas" ? "🎄" : "✦"} ${ev.pillText}`;

      utilLeft.append(sep, pill);
    }

    const social = document.querySelector(".util-social");
    if (
      ev.snow &&
      ev.snow.enabled &&
      social &&
      !reducedMotion &&
      !document.getElementById("elwoicSnowToggle")
    ) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "elwoicSnowToggle";
      btn.className = "elwoic-snow-btn";

      const key = "elwoic_snow_off";
      const updateLabel = () => {
        btn.textContent = sessionStorage.getItem(key) === "1" ? "❄ Snow On" : "❄ Snow Off";
      };

      updateLabel();

      btn.addEventListener("click", () => {
        const next = sessionStorage.getItem(key) === "1" ? "0" : "1";
        sessionStorage.setItem(key, next);
        updateLabel();

        const canvas = document.getElementById("elwoic-snow-canvas");
        if (canvas) canvas.style.display = next === "1" ? "none" : "block";
      });

      social.parentNode.insertBefore(btn, social);
    }
  }

  function mountHat() {
    const leftLogo = document.querySelector(".h-logo");
    if (!leftLogo || leftLogo.querySelector(".elwoic-santa-hat")) return;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 64 48");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("elwoic-santa-hat");

    svg.innerHTML = `
      <path d="M8 36 C12 10, 38 4, 54 14 C46 18, 42 26, 42 36 Z" fill="#c92a2a"/>
      <rect x="4" y="34" width="42" height="10" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
      <circle cx="55" cy="16" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
    `;

    leftLogo.appendChild(svg);
  }

  function mountBulbStrand(ev) {
    const nav = document.getElementById("main-nav");
    if (!nav || document.querySelector(".elwoic-bulb-strand")) return;

    const strand = document.createElement("div");
    strand.className = "elwoic-bulb-strand";
    strand.setAttribute("aria-hidden", "true");

    const count = window.innerWidth < 700 ? 16 : 32;

    for (let i = 0; i < count; i++) {
      const bulb = document.createElement("span");
      bulb.className = "elwoic-bulb-node";

      const color = ev.bulbPalette[i % ev.bulbPalette.length];
      bulb.style.setProperty("--bulb-color", color);
      bulb.style.setProperty("--blink-speed", `${(0.95 + (i % 5) * 0.22).toFixed(2)}s`);
      bulb.style.setProperty("--blink-delay", `${((i % 8) * 0.18).toFixed(2)}s`);

      strand.appendChild(bulb);
    }

    nav.insertAdjacentElement("afterend", strand);
  }

  function mountTicker(ev) {
    const ticker = document.querySelector(".ticker-text");
    if (!ticker || ticker.dataset.seasonalDone) return;

    ticker.dataset.seasonalDone = "1";

    const extra = document.createElement("span");
    extra.textContent = `  |  ${ev.tickerText}`;
    ticker.appendChild(extra);
  }

  function mountVisibleSnow(ev) {
    if (reducedMotion || !ev.snow || !ev.snow.enabled) return;
    if (document.getElementById("elwoic-snow-canvas")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "elwoic-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");

    if (sessionStorage.getItem("elwoic_snow_off") === "1") {
      canvas.style.display = "none";
    }

    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const total = w < 700 ? ev.snow.mobileCount : ev.snow.desktopCount;

    const flakes = Array.from({ length: total }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: idx < ev.snow.sparkles ? 4.2 : Math.random() * 2.6 + 1.8,
      vy: Math.random() * 0.75 + 0.35,
      vx: Math.random() * 0.4 - 0.2,
      phase: Math.random() * Math.PI * 2,
      sparkle: idx < ev.snow.sparkles
    }));

    function drawStar(x, y, radius) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = "rgba(201, 162, 39, 0.75)";
      ctx.lineWidth = 1.2;

      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-radius, 0);
        ctx.lineTo(radius, 0);
        ctx.stroke();
      }

      ctx.restore();
    }

    function tick() {
      if (canvas.style.display !== "none" && !document.hidden) {
        ctx.clearRect(0, 0, w, h);

        for (const f of flakes) {
          f.y += f.vy;
          f.phase += 0.025;
          f.x += f.vx + Math.sin(f.phase) * 0.45;

          if (f.y > h + 12) {
            f.y = -12;
            f.x = Math.random() * w;
          }

          if (f.x > w + 12) f.x = -12;
          if (f.x < -12) f.x = w + 12;

          if (f.sparkle) {
            drawStar(f.x, f.y, f.r);
          } else {
            ctx.save();
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);

            // Ice-blue fill + navy rim so it stays crisp on pure white
            ctx.fillStyle = "rgba(186, 222, 251, 0.92)";
            ctx.shadowColor = "rgba(13, 61, 110, 0.35)";
            ctx.shadowBlur = 3;
            ctx.fill();
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = "rgba(30, 96, 155, 0.45)";
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      requestAnimationFrame(tick);
    }

    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }, { passive: true });

    tick();
  }

  function init() {
    document.body.classList.add("elwoic-seasonal-active");
    document.body.classList.add(`elwoic-seasonal-${activeEvent.id}`);

    injectStyles(activeEvent);
    mountUtilityUI(activeEvent);

    if (activeEvent.id === "christmas") {
      mountHat();
      mountBulbStrand(activeEvent);
    }

    mountTicker(activeEvent);
    mountVisibleSnow(activeEvent);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
