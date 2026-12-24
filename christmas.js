/**
 * ELWOIC Christmas Edition — Seasonal Overlay System
 * Specially designed for Elamkulam Local Weather Observation & Information Centre
 *
 * Activation window: December 20 – January 1 (inclusive), Asia/Kolkata (IST)
 * Manual preview:    ?christmas=1  (force ON)  |  ?christmas=0  (force OFF)
 *                    or window.ELWOIC_XMAS_PREVIEW = true in console + reload/call
 * Zero dependencies · Respects prefers-reduced-motion · Non-obstructive
 */
(function () {
  "use strict";

  const CONFIG = {
    timezone: "Asia/Kolkata",
    startMonth: 12,
    startDay: 20,
    endMonth: 1,
    endDay: 1,
    snowCountDesktop: 28,
    snowCountMobile: 14,
    lightColorSet: ["#c9a227", "#ffffff", "#7ec8e3", "#d64545", "#2d7a4d"], // Gold, ice white, weather blue, subtle crimson & pine
    storageKey: "elwoic_xmas_snow_paused"
  };

  /* --------------------------------------------------------------------------
     1. DATE & PREVIEW CHECK (Asia/Kolkata IST)
     -------------------------------------------------------------------------- */
  function isChristmasSeason() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("christmas") === "1" || params.get("christmas") === "true") return true;
    if (params.get("christmas") === "0" || params.get("christmas") === "false") return false;
    if (window.ELWOIC_XMAS_PREVIEW === true) return true;
    if (window.ELWOIC_XMAS_PREVIEW === false) return false;

    try {
      const parts = new Intl.DateTimeFormat("en-IN", {
        timeZone: CONFIG.timezone,
        month: "numeric",
        day: "numeric"
      }).formatToParts(new Date());

      const month = Number(parts.find(p => p.type === "month")?.value);
      const day   = Number(parts.find(p => p.type === "day")?.value);

      if (month === CONFIG.startMonth && day >= CONFIG.startDay) return true;
      if (month === CONFIG.endMonth && day <= CONFIG.endDay) return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  if (!isChristmasSeason()) return;

  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     2. SCOPED CSS INJECTION (matches ELWOIC #0d3d6e & #c9a227 palette)
     -------------------------------------------------------------------------- */
  function injectStyles() {
    if (document.getElementById("elwoic-xmas-styles")) return;
    const style = document.createElement("style");
    style.id = "elwoic-xmas-styles";
    style.textContent = `
      /* Top accent stripe subtle festive shimmer */
      body.elwoic-xmas .top-stripe {
        background: linear-gradient(90deg, #0d3d6e 0%, #0d3d6e 40%, #c9a227 55%, #b83232 72%, #c9a227 86%, #0d3d6e 100%) !important;
        background-size: 200% 100% !important;
        animation: elwoic-stripe-shift 12s ease-in-out infinite alternate;
      }
      @keyframes elwoic-stripe-shift {
        0%   { background-position: 0% 50%; }
        100% { background-position: 100% 50%; }
      }

      /* Institutional Seasonal Greeting Pill inside Utility Bar */
      .elwoic-xmas-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.7px;
        text-transform: uppercase;
        color: #0d3d6e;
        background: linear-gradient(135deg, #fffdf4, #f7eed1);
        border: 1px solid #c9a227;
        border-radius: 999px;
        padding: 1px 8px;
        white-space: nowrap;
        line-height: 1.5;
      }
      .elwoic-xmas-pill .xmas-star {
        color: #b08f1e;
        font-size: 10px;
        line-height: 1;
      }

      /* Snow toggle button in Utility Bar */
      .elwoic-xmas-toggle {
        background: none;
        border: 1px solid #d5e2ef;
        color: #0d3d6e;
        font-size: 9.5px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 3px;
        cursor: pointer;
        margin-right: 6px;
        transition: all 0.15s ease;
        white-space: nowrap;
      }
      .elwoic-xmas-toggle:hover {
        background: #e6eff8;
        border-color: #0d3d6e;
      }

      /* Subtle Frost Accent on Main Header */
      body.elwoic-xmas .main-header {
        position: relative;
        background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
      }

      /* Santa Hat SVG anchored cleanly to Left Logo (.h-logo) */
      body.elwoic-xmas .h-logo {
        position: relative !important;
        overflow: visible !important;
      }
      .elwoic-santa-hat {
        position: absolute;
        top: -15px;
        left: -10px;
        width: 38px;
        height: 30px;
        transform: rotate(-16deg);
        pointer-events: none;
        z-index: 5;
        filter: drop-shadow(0 2px 2px rgba(13, 61, 110, 0.22));
      }

      /* Right Logo subtle gold holiday badge dot */
      body.elwoic-xmas .h-logo-right {
        position: relative !important;
        overflow: visible !important;
      }
      .elwoic-holly-corner {
        position: absolute;
        top: -8px;
        right: -8px;
        width: 24px;
        height: 24px;
        pointer-events: none;
        z-index: 5;
      }

      /* Replace gold-rule with a refined star-centered holiday divider */
      body.elwoic-xmas .gold-rule {
        position: relative;
        width: 72px !important;
        background: linear-gradient(90deg, transparent, #c9a227, transparent) !important;
      }
      body.elwoic-xmas .gold-rule::after {
        content: "✦";
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: #c9a227;
        background: #ffffff;
        padding: 0 4px;
        font-size: 9px;
        line-height: 1;
      }

      /* Festive String Lights tucked cleanly under the Sticky Nav Bar */
      .elwoic-xmas-lights {
        position: relative;
        width: 100%;
        height: 14px;
        background: transparent;
        pointer-events: none;
        display: flex;
        justify-content: space-around;
        align-items: flex-start;
        overflow: hidden;
        margin-top: -1px;
        z-index: 101;
      }
      .elwoic-xmas-lights::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: rgba(13, 61, 110, 0.35);
      }
      .elwoic-bulb {
        position: relative;
        width: 5px;
        height: 7px;
        border-radius: 50% 50% 60% 60%;
        margin-top: 2px;
        background: var(--b-color, #c9a227);
        box-shadow: 0 0 6px var(--b-color, #c9a227);
        opacity: 0.9;
        animation: elwoic-twinkle var(--b-dur, 2.8s) ease-in-out var(--b-delay, 0s) infinite alternate;
      }
      .elwoic-bulb::before {
        content: "";
        position: absolute;
        top: -2px;
        left: 1px;
        width: 3px;
        height: 2px;
        background: #1a2d40;
      }
      @keyframes elwoic-twinkle {
        0%   { opacity: 0.45; transform: scale(0.92); }
        100% { opacity: 1;    transform: scale(1.06); }
      }

      /* Subtle Snowfall Canvas (pointer-events: none so it never blocks clicks) */
      #elwoic-xmas-snow {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 95; /* Below sticky-shell (100), WhatsApp (1000), & popups (2000) */
      }

      /* Mobile refinements */
      @media (max-width: 700px) {
        .elwoic-xmas-pill {
          font-size: 8.5px;
          padding: 1px 6px;
        }
        .elwoic-xmas-pill .xmas-text-full { display: none; }
        .elwoic-santa-hat {
          width: 28px;
          height: 22px;
          top: -11px;
          left: -7px;
        }
        .elwoic-holly-corner {
          width: 18px;
          height: 18px;
          top: -6px;
          right: -6px;
        }
      }

      @media (max-width: 520px) {
        .elwoic-xmas-toggle { display: none; }
        .elwoic-santa-hat {
          width: 22px;
          height: 18px;
          top: -9px;
          left: -6px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        body.elwoic-xmas .top-stripe,
        .elwoic-bulb {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /* --------------------------------------------------------------------------
     3. DOM INTEGRATIONS (non-destructive)
     -------------------------------------------------------------------------- */
  function addUtilityBarElements() {
    const utilLeft = document.querySelector(".util-left");
    if (utilLeft && !document.querySelector(".elwoic-xmas-pill")) {
      const sep = document.createElement("div");
      sep.className = "util-sep";

      const pill = document.createElement("span");
      pill.className = "elwoic-xmas-pill";
      pill.setAttribute("aria-label", "Season's Greetings from ELWOIC");
      pill.innerHTML = `<span class="xmas-star">✦</span><span class="xmas-text-full">Season’s Greetings</span><span class="xmas-text-short"> · Merry Christmas</span>`;
      utilLeft.appendChild(sep);
      utilLeft.appendChild(pill);
    }

    const utilSocial = document.querySelector(".util-social");
    if (utilSocial && !prefersReducedMotion && !document.querySelector(".elwoic-xmas-toggle")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "elwoic-xmas-toggle";
      btn.id = "elwoicSnowToggle";
      const isPaused = sessionStorage.getItem(CONFIG.storageKey) === "1";
      btn.textContent = isPaused ? "❄ Snow On" : "❄ Snow Off";
      btn.title = "Toggle festive snowfall overlay";
      btn.addEventListener("click", () => {
        const paused = sessionStorage.getItem(CONFIG.storageKey) === "1";
        sessionStorage.setItem(CONFIG.storageKey, paused ? "0" : "1");
        btn.textContent = paused ? "❄ Snow Off" : "❄ Snow On";
        const canvas = document.getElementById("elwoic-xmas-snow");
        if (canvas) canvas.style.display = paused ? "block" : "none";
      });
      utilSocial.parentNode.insertBefore(btn, utilSocial);
    }
  }

  function addLogoDecorations() {
    const leftLogo = document.querySelector(".h-logo");
    if (leftLogo && !leftLogo.querySelector(".elwoic-santa-hat")) {
      const hat = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      hat.setAttribute("viewBox", "0 0 64 48");
      hat.setAttribute("aria-hidden", "true");
      hat.classList.add("elwoic-santa-hat");
      hat.innerHTML = `
        <path d="M8 36 C12 10, 38 4, 54 14 C46 18, 42 26, 42 36 Z" fill="#b83232"/>
        <path d="M12 32 C16 14, 34 10, 46 15" fill="none" stroke="#d44c4c" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
        <rect x="4" y="34" width="42" height="10" rx="5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
        <circle cx="55" cy="16" r="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      `;
      leftLogo.appendChild(hat);
    }

    const rightLogo = document.querySelector(".h-logo-right");
    if (rightLogo && !rightLogo.querySelector(".elwoic-holly-corner")) {
      const holly = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      holly.setAttribute("viewBox", "0 0 32 32");
      holly.setAttribute("aria-hidden", "true");
      holly.classList.add("elwoic-holly-corner");
      holly.innerHTML = `
        <path d="M16 16 C8 14, 4 6, 12 4 C14 8, 16 12, 16 16 Z" fill="#2d7a4d"/>
        <path d="M16 16 C24 14, 28 22, 20 26 C18 22, 16 18, 16 16 Z" fill="#225e3b"/>
        <circle cx="16" cy="16" r="3" fill="#b83232"/>
        <circle cx="13" cy="18" r="2.2" fill="#d44c4c"/>
        <circle cx="19" cy="18" r="2.2" fill="#b83232"/>
      `;
      rightLogo.appendChild(holly);
    }
  }

  function addFestiveLights() {
    const navBar = document.getElementById("main-nav");
    if (!navBar || document.querySelector(".elwoic-xmas-lights")) return;

    const lights = document.createElement("div");
    lights.className = "elwoic-xmas-lights";
    lights.setAttribute("aria-hidden", "true");

    const count = window.innerWidth < 700 ? 14 : 26;
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement("span");
      bulb.className = "elwoic-bulb";
      const color = CONFIG.lightColorSet[i % CONFIG.lightColorSet.length];
      bulb.style.setProperty("--b-color", color);
      bulb.style.setProperty("--b-dur", (2.2 + (i % 4) * 0.5).toFixed(1) + "s");
      bulb.style.setProperty("--b-delay", ((i % 5) * 0.4).toFixed(1) + "s");
      lights.appendChild(bulb);
    }
    navBar.insertAdjacentElement("afterend", lights);
  }

  function appendTickerGreeting() {
    const tickerText = document.querySelector(".ticker-text");
    if (!tickerText || tickerText.dataset.xmasAdded) return;
    tickerText.dataset.xmasAdded = "1";
    const span = document.createElement("span");
    span.innerHTML = `&nbsp;&nbsp;|&nbsp;&nbsp;<span class="hl">✦ Season’s Greetings from ELWOIC — Wishing Elamkulam a safe &amp; joyful Christmas &amp; New Year!</span>`;
    tickerText.appendChild(span);
  }

  /* --------------------------------------------------------------------------
     4. LIGHTWEIGHT SNOWFALL CANVAS (paused if reduced-motion or user toggled)
     -------------------------------------------------------------------------- */
  function initSnowfall() {
    if (prefersReducedMotion) return;
    if (document.getElementById("elwoic-xmas-snow")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "elwoic-xmas-snow";
    canvas.setAttribute("aria-hidden", "true");
    if (sessionStorage.getItem(CONFIG.storageKey) === "1") {
      canvas.style.display = "none";
    }
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const flakeCount = w < 700 ? CONFIG.snowCountMobile : CONFIG.snowCountDesktop;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.1 + 0.9,
      vy: Math.random() * 0.55 + 0.25,
      vx: Math.random() * 0.3 - 0.15,
      alpha: Math.random() * 0.45 + 0.25
    }));

    let rafId;
    function render() {
      if (canvas.style.display !== "none" && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(f.y * 0.01) * 0.15;
          if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
          if (f.x > w + 5) f.x = -5;
          if (f.x < -5) f.x = w + 5;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(213, 226, 239, ${f.alpha})`; // matches --border frost blue
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(render);
    }

    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }, { passive: true });

    render();
  }

  /* --------------------------------------------------------------------------
     5. BOOTSTRAP
     -------------------------------------------------------------------------- */
  function init() {
    document.body.classList.add("elwoic-xmas");
    injectStyles();
    addUtilityBarElements();
    addLogoDecorations();
    addFestiveLights();
    appendTickerGreeting();
    initSnowfall();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
