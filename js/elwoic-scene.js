/* ELWOIC realistic hero scene — replaces the SVG/particle scene inside .wx-scene-stage
   Load AFTER weather-widget.js:  <script src="js/elwoic-scene.js" defer></script>
   Reads window.ElwoicEngineState (set by weather-widget.js) when present; otherwise falls back to the IST clock + #wd-condition/#wd-wind text.
   Public API:
     ElwoicScene.set({time, cloud, rain, fog, wind, storm})  // manual override (all 0..1, time 0..24)
     ElwoicScene.auto()                                      // back to automatic (clock + #wd-condition + #wd-wind)
*/
(function () {
  'use strict';
  const stage = document.querySelector('.wx-scene-stage');
  if (!stage) return;
  ['wx-scene-svg', 'wx-particle-canvas'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; });
  const cv = document.createElement('canvas');
  cv.className = 'elwoic-scene';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  stage.prepend(cv);
  const ctx = cv.getContext('2d');
  const mk = () => document.createElement('canvas');
  const land = mk(), lx = land.getContext('2d'), cl = mk(), cx = cl.getContext('2d');
 
  let W = 0, H = 0, D = 1, HZ = 0, season = 0, running = false, last = 0, flash = 0, bolt = null, spawnT = 2;
  const P = { time: 12, cloud: .2, rain: 0, fog: .08, wind: .3, birds: .5, e: .8, dir: 1 };   // current (smoothed)
  const T = { cloud: .2, rain: 0, fog: .08, wind: .3, e: .8, dir: 1, storm: false };          // target
  let morning = true;                                                           // manual time override
  const SE = [108, 64];
 
  const R = Array.from({ length: 256 }, Math.random);
  const vn = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return R[i & 255] * (1 - u) + R[(i + 1) & 255] * u; };
  const fbm = (x, o = 4) => { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { s += a * vn(x); n += a; x *= 2.07; a *= .5; } return s / n; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const c01 = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const HB = [.60, .69, .79, .90], HA = [.03, .05, .06, .05];
  const hillY = (L, x) => H * HB[L] + H * HA[L] * (fbm(x * .0045 * (1 + L * .6) * (1200 / Math.max(W, 400)) + L * 31, 3) - .5) * 4;
 
  let mt = [], hl = [], spr = [], trees = [], blades = [], flowers = [], clouds = [], cspr = [], stars = [], flies = [], drops = [], flocks = [];
 
  function layer() { const c = mk(); c.width = W * D; c.height = H * D; const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); return [c, g]; }
 
  function buildMountains() {
    const defs = [[.30, 215, 22, 68, .0055, 3], [.22, 208, 20, 54, .009, 17], [.15, 185, 22, 40, .013, 41], [.09, 150, 26, 27, .02, 77]];
    const sk = 1200 / Math.max(W, 400);
    mt = defs.map(([amp, hue, sat, li, sc, seed]) => {
      const [c, g] = layer(), base = HZ + H * .05, top = HZ - amp * H;
      sc *= sk;
      const hy = x => { const f = fbm(x * sc + seed, 5), r = 1 - Math.abs(fbm(x * sc * .7 + seed + 9, 4) * 2 - 1); return HZ - amp * H * (.18 + .82 * (.55 * f + .45 * r * r)); };
      const gr = g.createLinearGradient(0, top, 0, base);
      gr.addColorStop(0, `hsl(${hue},${sat}%,${li + 10}%)`); gr.addColorStop(1, `hsl(${hue},${sat}%,${li - 4}%)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, base);
      for (let x = 0; x <= W + 2; x += 2) g.lineTo(x, hy(x));
      g.lineTo(W, base); g.fill();
      for (let x = 0; x < W; x += 2) {
        const y = hy(x), s = hy(x + 3) - hy(x - 3), a = c01(Math.abs(s) * .05 * (H / 400 < 1 ? 1.6 : 1), 0, .4);
        const len = (base - y) * (.25 + .75 * vn(x * .08 * sk + seed));
        g.fillStyle = s > 0 ? `rgba(255,248,215,${a * .5})` : `rgba(8,18,40,${a})`;
        g.fillRect(x, y, 2, len);
      }
      return c;
    });
  }
 
  function buildHills() {
    hl = []; const hu = SE[season], ls = [[34, 46, 36], [48, 40, 30], [58, 32, 24], [62, 26, 18]];
    for (let L = 0; L < 4; L++) {
      const [c, g] = layer(), [s, l1, l2] = ls[L];
      const gr = g.createLinearGradient(0, H * HB[L] - H * .03, 0, H * (HB[L] + .2));
      gr.addColorStop(0, `hsl(${hu},${s}%,${l1}%)`); gr.addColorStop(1, `hsl(${hu},${s}%,${l2}%)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, hillY(L, x));
      g.lineTo(W, H); g.fill(); g.save(); g.clip();
      for (let i = 0; i < 14; i++) {
        const x = rnd(0, W), y = rnd(H * HB[L], H), r = rnd(40, 160), rg = g.createRadialGradient(x, y, 0, x, y, r), col = i % 2 ? '255,255,190' : '0,40,0';
        rg.addColorStop(0, `rgba(${col},.1)`); rg.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      const n = Math.max(250, [1200, 2200, 3600, 4200][L] * (W * H / 1e6) / 1.2 | 0);
      for (let i = 0; i < n; i++) {
        const x = rnd(0, W), y = hillY(L, x) + Math.random() * H * .25;
        g.fillStyle = `hsla(${hu + rnd(-12, 12)},${s + rnd(-10, 10)}%,${l1 + rnd(-9, 10)}%,.55)`;
        g.fillRect(x, y, 1, 2 + L * 2);
      }
      g.restore(); hl.push(c);
    }
  }
 
  function leafy() {
    const c = mk(), w = 240, h = 300; c.width = w; c.height = h; const g = c.getContext('2d'), hu = SE[season];
    const tg = g.createLinearGradient(100, 0, 140, 0); tg.addColorStop(0, '#6a5038'); tg.addColorStop(.6, '#3b2b1f'); tg.addColorStop(1, '#241911');
    g.fillStyle = tg; g.beginPath(); g.moveTo(102, 300); g.lineTo(138, 300); g.quadraticCurveTo(128, 220, 128, 150); g.lineTo(112, 150); g.quadraticCurveTo(112, 220, 102, 300); g.fill();
    g.strokeStyle = '#3b2b1f'; g.lineWidth = 7; g.lineCap = 'round';
    [[120, 170, 80, 110], [120, 165, 165, 100], [120, 150, 120, 70]].forEach(b => { g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.stroke(); });
    const p = [];
    for (let i = 0; i < 120; i++) { const a = rnd(0, 6.283), d = Math.sqrt(Math.random()); p.push([120 + Math.cos(a) * d * 98, 105 + Math.sin(a) * d * 72, rnd(15, 33)]); }
    p.sort((a, b) => b[1] - a[1]);
    for (const [x, y, r] of p) {
      const l = c01(30 - (x - 120) * .07 - (y - 105) * .16 + rnd(-5, 5), 12, 48), rg = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
      rg.addColorStop(0, `hsl(${hu + rnd(-10, 10)},55%,${l + 15}%)`); rg.addColorStop(1, `hsl(${hu},55%,${l - 6}%)`);
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    return c;
  }
  function palm() {
    const c = mk(), w = 240, h = 300; c.width = w; c.height = h; const g = c.getContext('2d'), hu = SE[season];
    for (let t = 0; t <= 1; t += .015) {
      const x = (1 - t) * (1 - t) * 110 + 2 * t * (1 - t) * 100 + t * t * 150, y = (1 - t) * (1 - t) * 300 + 2 * t * (1 - t) * 190 + t * t * 80, r = 6.5 - 3 * t;
      g.fillStyle = `hsl(30,14%,${30 + (t * 7 % 2) * 8}%)`; g.beginPath(); g.ellipse(x, y, r, 3.5, 0, 0, 7); g.fill();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI + i / 11 * Math.PI + rnd(-.1, .1), L = rnd(75, 105), ex = 150 + Math.cos(a) * L, ey = 80 + Math.sin(a) * L * .7 + L * .35 * Math.abs(Math.cos(a));
      const cx2 = 150 + Math.cos(a) * L * .5, cy2 = 80 + Math.sin(a) * L * .7 - 18;
      g.strokeStyle = `hsl(${hu + 8},45%,22%)`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(150, 80); g.quadraticCurveTo(cx2, cy2, ex, ey); g.stroke();
      for (let t = .12; t < 1; t += .05) {
        const x = (1 - t) * (1 - t) * 150 + 2 * t * (1 - t) * cx2 + t * t * ex, y = (1 - t) * (1 - t) * 80 + 2 * t * (1 - t) * cy2 + t * t * ey, ll = 15 * (1 - t * .5);
        g.strokeStyle = `hsl(${hu + rnd(-6, 6)},52%,${rnd(28, 44)}%)`; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - ll * .3, y + ll); g.moveTo(x, y); g.lineTo(x + ll * .3, y + ll); g.stroke();
      }
    }
    return c;
  }
  function placeTrees() {
    trees = []; const k = Math.max(.35, W / 1200), cnt = [16, 10, 5].map(n => Math.max(3, Math.round(n * k))), sz = [.11, .19, .32];
    for (let L = 0; L < 3; L++) for (let i = 0; i < cnt[L]; i++) {
      const x = rnd(-.02, 1.02) * W, t = Math.random() < .3 ? 2 : (Math.random() < .5 ? 0 : 1);
      trees.push({ L, x, y: hillY(L, x) + rnd(2, H * .04), s: H * sz[L] * rnd(.8, 1.2) * (t == 2 ? 1.25 : 1), t, ph: rnd(0, 6.28) });
    }
    trees.sort((a, b) => a.L - b.L || a.y - b.y);
  }
  function buildGrass() {
    blades = []; const n = Math.min(2400, W * 2.2 | 0);
    for (let i = 0; i < n; i++) { const z = Math.pow(Math.random(), .8); blades.push({ x: rnd(-10, W + 10), y: H * (.82 + .18 * z) + rnd(0, 6), h: H * (.02 + .07 * z) * rnd(.6, 1.3), k: Math.floor(rnd(0, 6)) * 2 + (z > .6 ? 1 : 0), p: rnd(0, 6.28) }); }
    flowers = []; const fc = ['#ffffff', '#ffe14d', '#ff8fb1', '#c9a7ff'];
    for (let i = 0; i < 60; i++) flowers.push({ x: rnd(0, W), y: H * rnd(.84, .99), h: H * rnd(.03, .07), c: fc[i % 4], p: rnd(0, 6.28) });
  }
  function mkCloud() {
    const c = mk(); c.width = 360; c.height = 140; const g = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const x = rnd(50, 310), y = rnd(40, 95) - Math.abs(x - 180) * .12, r = rnd(20, 46) * (1 - Math.abs(x - 180) / 380), sh = c01((y - 35) / 70);
      const col = `${255 - sh * 55 | 0},${255 - sh * 50 | 0},${255 - sh * 35 | 0}`, rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${col},.85)`); rg.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    return c;
  }
 
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    D = Math.min(devicePixelRatio || 1, 1.5); W = w; H = h; HZ = H * .56;
    const m = new Date().getMonth(); season = (m >= 2 && m <= 4) ? 1 : 0;   // Mar–May: drier, golden-green
    for (const c of [cv, land, cl]) { c.width = W * D; c.height = H * D; }
    [ctx, lx, cx].forEach(c => c.setTransform(D, 0, 0, D, 0, 0));
    buildMountains(); buildHills(); spr = [leafy(), leafy(), palm()]; placeTrees(); buildGrass();
  }
  function init() {
    cspr = [mkCloud(), mkCloud(), mkCloud()];
    clouds = Array.from({ length: 11 }, (_, i) => ({ x: Math.random() * 1.5 - .25, y: rnd(.04, .34), s: rnd(.22, .5), sp: rnd(.6, 1.4), th: i / 11 * .9, v: i % 3 }));
    stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random() * .55, r: rnd(.4, 1.2), p: rnd(0, 6.28) }));
    flies = Array.from({ length: 30 }, () => ({ x: Math.random(), y: rnd(.62, .95), p: rnd(0, 6.28) }));
    drops = Array.from({ length: 700 }, () => ({ x: rnd(-100, 2000), y: rnd(0, 1200), v: rnd(14, 24), l: rnd(8, 18) }));
    build();
  }
 
  const ST = [[-.25, [4, 7, 22], [12, 18, 44]], [-.05, [28, 36, 84], [200, 100, 80]], [.12, [70, 115, 190], [250, 190, 140]], [.45, [44, 118, 206], [186, 220, 242]]];
  function skyCols(e) {
    if (e <= ST[0][0]) return [ST[0][1], ST[0][2]];
    for (let i = 1; i < ST.length; i++) if (e <= ST[i][0]) { const t = (e - ST[i - 1][0]) / (ST[i][0] - ST[i - 1][0]); return [mix(ST[i - 1][1], ST[i][1], t), mix(ST[i - 1][2], ST[i][2], t)]; }
    return [ST[3][1], ST[3][2]];
  }
  const gray = c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return [l * .92, l * .95, l]; };
  function tint(g, e, gy) {
    g.globalCompositeOperation = 'source-atop';
    const dk = c01((.18 - e) / .4) * .72; if (dk > .01) { g.fillStyle = `rgba(8,14,44,${dk})`; g.fillRect(0, 0, W, H); }
    const wm = Math.exp(-(((e - .03) / .16) ** 2)) * .24; if (wm > .01) { g.fillStyle = `rgba(255,120,50,${wm})`; g.fillRect(0, 0, W, H); }
    if (gy > .01) { g.fillStyle = `rgba(70,78,92,${gy})`; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
  }
  function haze(g, col, a0, a1, y0, y1) {
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgb(col, c01(a0))); gr.addColorStop(1, rgb(col, c01(a1)));
    g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); g.globalCompositeOperation = 'source-over';
  }
  function spawn() {
    const dir = Math.random() < .5 ? 1 : -1, n = Math.floor(rnd(3, 8)), s = rnd(.5, .9) * Math.max(.6, H / 360), f = { x: dir > 0 ? -60 : W + 60, y: rnd(.1, .4) * H, v: dir * rnd(40, 70) * s, s, b: [] };
    for (let i = 0; i < n; i++) { const row = (i + 1) >> 1, side = i % 2 ? 1 : -1; f.b.push({ ox: -dir * row * 20 * s, oy: side * row * 10 * s, ph: rnd(0, 6.28) }); }
    flocks.push(f);
  }
 
  function draw(t, dt) {
    for (const k of ['cloud', 'rain', 'fog', 'wind', 'e']) P[k] += (T[k] - P[k]) * Math.min(1, dt * 1.5);
    P.dir = T.dir;
    const e = c01(P.e, -1, 1), a = morning ? Math.asin(e) : Math.PI - Math.asin(e), cov = Math.max(P.cloud, P.rain * .9);
    let [top, bot] = skyCols(e);
    const k = cov * .75; top = mix(top, gray(top), k); bot = mix(bot, gray(bot), k);
    const dm = 1 - .28 * P.rain; top = top.map(v => v * dm); bot = bot.map(v => v * dm);
    const g = ctx.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const sa = c01(-e * 4 - .1) * (1 - cov);
    if (sa > .02) for (const s of stars) { ctx.fillStyle = `rgba(255,255,245,${sa * (.5 + .5 * Math.sin(t * 2 + s.p))})`; ctx.fillRect(s.x * W, s.y * H, s.r, s.r); }
    const sx = W * (.05 + .9 * (.5 - .5 * Math.cos(a))), sy = HZ + H * .03 - Math.sin(a) * H * .5;
    if (e > -.12) {
      const al = c01((e + .12) * 4) * (1 - cov * .85), wc = mix([255, 250, 235], [255, 150, 70], c01(1 - e * 3));
      const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * .55);
      rg.addColorStop(0, rgb(wc, .9 * al)); rg.addColorStop(.1, rgb(wc, .35 * al)); rg.addColorStop(1, rgb(wc, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgb([255, 252, 240], al); ctx.beginPath(); ctx.arc(sx, sy, H * .035, 0, 7); ctx.fill();
    }
    const me = -e;
    if (me > -.05) {
      const mx = W * (.05 + .9 * (.5 + .5 * Math.cos(a))), my = HZ + H * .03 - me * H * .5, al = c01((me + .05) * 4) * (1 - cov * .9), r = H * .032;
      const rg = ctx.createRadialGradient(mx, my, 0, mx, my, r * 6); rg.addColorStop(0, `rgba(200,215,255,${.3 * al})`); rg.addColorStop(1, 'rgba(200,215,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(mx - r * 6, my - r * 6, r * 12, r * 12);
      ctx.fillStyle = `rgba(238,238,224,${al})`; ctx.beginPath(); ctx.arc(mx, my, r, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(170,175,170,${.35 * al})`; [[-.3, -.2, .25], [.25, .1, .3], [-.1, .4, .18]].forEach(c => { ctx.beginPath(); ctx.arc(mx + c[0] * r, my + c[1] * r, c[2] * r, 0, 7); ctx.fill(); });
    }
    cx.clearRect(0, 0, W, H);
    for (const c of clouds) {
      c.x += dt * .004 * c.sp * (1 + P.wind * 4) * P.dir; if (c.x > 1.25) c.x -= 1.5; else if (c.x < -.25) c.x += 1.5;
      const al = c01((cov * 1.15 - c.th) * 3) * .95; if (al < .01) continue;
      const w = c.s * W * .9 * (1 + P.rain * .3), h = w * 140 / 360, x = c.x * W;
      cx.globalAlpha = al; cx.drawImage(cspr[c.v], x, c.y * H, w, h);
    }
    cx.globalAlpha = 1; tint(cx, e, P.rain * .55 + cov * .2); ctx.drawImage(cl, 0, 0, W, H);
    spawnT -= dt;
    if (spawnT <= 0) { if (e > .05 && P.rain < .5 && flocks.length < 2) spawn(); spawnT = rnd(8, 18); }
    ctx.lineCap = 'round';
    for (let i = flocks.length - 1; i >= 0; i--) {
      const f = flocks[i]; f.x += f.v * dt; f.y += Math.sin(t * .3 + i) * .1;
      if (f.x < -100 || f.x > W + 100) { flocks.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(15,18,24,${.55 + .3 * c01(e * 2)})`; ctx.lineWidth = 1.5 * f.s; ctx.beginPath();
      for (const b of f.b) {
        const x = f.x + b.ox, y = f.y + b.oy + Math.sin(t * .8 + b.ph) * 3, fl = Math.sin(t * 9 + b.ph), s = f.s;
        ctx.moveTo(x - 10 * s, y + fl * 7 * s); ctx.quadraticCurveTo(x - 4 * s, y - 3 * s - fl * 2, x, y); ctx.quadraticCurveTo(x + 4 * s, y - 3 * s - fl * 2, x + 10 * s, y + fl * 7 * s);
      }
      ctx.stroke();
    }
    // land
    lx.clearRect(0, 0, W, H);
    const ha = [.34, .27, .18, .08];
    mt.forEach((m, i) => { lx.drawImage(m, 0, 0, W, H); haze(lx, bot, (ha[i] + P.fog * .35) * .3, ha[i] + P.fog * .35, HZ - H * .34, HZ + H * .05); });
    const sdx = (W / 2 - sx) / W; let ti = 0;
    for (let L = 0; L < 4; L++) {
      lx.drawImage(hl[L], 0, 0, W, H);
      while (ti < trees.length && trees[ti].L === L) {
        const tr = trees[ti++], dh = tr.s, dw = dh * .8, sw = Math.sin(t * 1.3 + tr.ph) * (.012 + P.wind * .05) + P.wind * .03 * P.dir;
        lx.fillStyle = 'rgba(0,22,0,.28)'; lx.beginPath(); lx.ellipse(tr.x + sdx * dw * .8, tr.y, dw * .42, dh * .03, 0, 0, 7); lx.fill();
        lx.save(); lx.translate(tr.x, tr.y); lx.rotate(sw); lx.drawImage(spr[tr.t], -dw / 2, -dh, dw, dh); lx.restore();
      }
      if (L < 2) haze(lx, bot, .22 - L * .1 + P.fog * .3, 0, HZ, HZ + H * .25);
    }
    const hu = SE[season], kb = [...Array(12)].map(() => []);
    for (const b of blades) kb[b.k].push(b);
    for (let k2 = 0; k2 < 12; k2++) {
      lx.strokeStyle = `hsl(${hu + (k2 >> 1) * 3 - 6},${52 + (k2 >> 1) * 2}%,${17 + (k2 >> 1) * 4}%)`; lx.lineWidth = k2 & 1 ? 2 : 1.1; lx.beginPath();
      for (const b of kb[k2]) {
        const gust = Math.sin(t * .6 + b.x * .004) * .5 + .5, tip = (Math.sin(t * 2.2 + b.x * .014 + b.p) * 3 + P.dir * (gust * P.wind * 28 + P.wind * 8)) * (b.h / 50);
        lx.moveTo(b.x, b.y); lx.quadraticCurveTo(b.x + tip * .2, b.y - b.h * .6, b.x + tip, b.y - b.h);
      }
      lx.stroke();
    }
    for (const f of flowers) {
      const tip = (Math.sin(t * 2.2 + f.x * .014 + f.p) * 3 + P.wind * 20 * P.dir) * (f.h / 50);
      lx.strokeStyle = `hsl(${hu},45%,24%)`; lx.lineWidth = 1.1; lx.beginPath(); lx.moveTo(f.x, f.y); lx.quadraticCurveTo(f.x + tip * .2, f.y - f.h * .6, f.x + tip, f.y - f.h); lx.stroke();
      lx.fillStyle = f.c; lx.beginPath(); lx.arc(f.x + tip, f.y - f.h, 2, 0, 7); lx.fill();
    }
    tint(lx, e, cov * .25 + P.rain * .15); ctx.drawImage(land, 0, 0, W, H);
    if (P.fog > .01) {
      const y0 = HZ - H * .3, p = (HZ - y0) / (H - y0), fg = ctx.createLinearGradient(0, y0, 0, H);
      fg.addColorStop(0, rgb(bot, 0)); fg.addColorStop(p, rgb(bot, P.fog * .7)); fg.addColorStop(1, rgb(bot, P.fog * .2));
      ctx.fillStyle = fg; ctx.fillRect(0, y0, W, H - y0);
    }
    const fa = c01(-e * 3 - .05) * (1 - P.rain);
    if (fa > .02) {
      ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(200,255,100,.9)';
      for (const f of flies) {
        const x = (f.x * W + Math.sin(t * .4 + f.p) * 30 + W) % W, y = f.y * H + Math.sin(t * .7 + f.p * 2) * 12, bl = Math.max(0, Math.sin(t * 1.6 + f.p * 3));
        ctx.fillStyle = `rgba(215,255,120,${fa * bl})`; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    const n = Math.floor(P.rain * drops.length);
    if (n > 0) {
      const vx = (2 + P.wind * 8) * P.dir;
      ctx.strokeStyle = `rgba(195,210,230,${.25 + P.rain * .25})`; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const d = drops[i]; d.y += d.v * dt * 60; d.x += vx * dt * 60;
        if (d.y > H || d.x < -150 || d.x > W + 150) { d.y = rnd(-30, -5); d.x = rnd(-100, W + 100); }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - vx * 1.4, d.y - d.l);
      }
      ctx.stroke();
    }
    if (T.storm && P.rain > .55 && flash <= 0 && Math.random() < .004) {
      flash = 1; let x = rnd(.2, .8) * W, y = 0; bolt = [[x, y]];
      while (y < HZ) { x += rnd(-20, 20); y += rnd(10, 26); bolt.push([x, y]); }
    }
    if (flash > 0) {
      ctx.fillStyle = `rgba(220,230,255,${flash * .4 * (.6 + .4 * Math.random())})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(255,255,255,${flash})`; ctx.lineWidth = 2; ctx.beginPath(); bolt.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
      flash -= dt * 2.6;
    }
  }
 
  // ---- automatic inputs: IST clock + the widget's own text ----
  const txt = id => (document.getElementById(id) || {}).textContent || '';
  function istHours() { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 330) * 60000); return d.getHours() + d.getMinutes() / 60; }
  function readDom() {
    const c = txt('wd-condition').toLowerCase();
    let cloud = .2, rain = 0, fog = .08, storm = false;
    if (/thunder|storm|ഇടി/.test(c)) { cloud = 1; rain = .95; fog = .3; storm = true; }
    else if (/heavy|extreme|torrential/.test(c) && /rain|shower|മഴ/.test(c)) { cloud = 1; rain = .9; fog = .35; }
    else if (/rain|shower|drizzle|മഴ|ചാറ്റ/.test(c)) { cloud = .9; rain = /light|drizzle|ചാറ്റ/.test(c) ? .3 : .6; fog = .25; }
    else if (/fog|mist|haze|മൂടൽ|പുക/.test(c)) { cloud = .5; fog = .85; }
    else if (/overcast/.test(c)) { cloud = .95; fog = .15; }
    else if (/broken|mostly/.test(c)) cloud = .7;
    else if (/partly|scattered|few/.test(c)) cloud = .4;
    else if (/cloud|മേഘ/.test(c)) cloud = .65;
    else if (/clear|sunny|fair|തെളി/.test(c)) cloud = .08;
    const wt = txt('wd-wind'), m = wt.match(/[\d.]+/); let wind = .3;
    if (m) { let v = parseFloat(m[0]); if (/m\/s/i.test(wt) || /m\/s/i.test(txt('wd-wind-detail'))) v *= 3.6; wind = c01(v / 40); }
    Object.assign(T, { cloud, rain, fog, wind, storm });
  }
  let isAuto = true;
  function fromEngine(S) {
    const r = S.rainRateMmHr || 0; let rain = 0;
    if (S.isRaining) rain = r < .5 ? .22 : r < 2 ? .35 : r < 5 ? .5 : r < 15 ? .68 : r < 30 ? .85 : 1;
    else if (S.isDrizzle) rain = .15;
    let cloud = c01((S.cloudCoverPct || 0) / 100);
    if (rain > 0) cloud = Math.max(cloud, .6 + rain * .4);
    if (S.isStorm) { rain = Math.max(rain, .8); cloud = 1; } else if (S.stormReportedNearby) cloud = Math.max(cloud, .75);
    const vis = S.visibilityMeters != null ? S.visibilityMeters : 10000;
    const fog = .06 + (1 - Math.min(1, vis / 10000)) * .8 + c01(((S.humidity || 70) - 75) / 25) * .1 + c01((S.pm25 || 0) / 400) * .1;
    Object.assign(T, { cloud, rain, fog: c01(fog, 0, .95), wind: c01(((S.windSpeed || 0) + (S.windGust || 0) * .4) / 35), dir: S.windSign || 1, storm: !!S.isStorm });
  }
  function setTime(h) { const a = (h - 6.2) / 12.2 * Math.PI; T.e = Math.sin(a); morning = h < 12.3; }
  function tick() {
    if (!isAuto) return;
    const S = window.ElwoicEngineState, h = istHours();
    if (S) fromEngine(S); else readDom();
    if (S && S.solarElevationLive) { T.e = Math.sin(c01(S.solarElevation, -30, 90) * Math.PI / 180); morning = h < 12.3; } else setTime(h);
  }
  const mo = new MutationObserver(() => { if (isAuto && !window.ElwoicEngineState) readDom(); });
  ['wd-condition', 'wd-wind', 'wd-wind-detail'].forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true, characterData: true, subtree: true }); });
 
  // ---- loop (30 fps, paused off-screen / hidden tab; 1 fps with reduced motion) ----
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vis = true;
  function loop(ms) {
    if (!running) return;
    requestAnimationFrame(loop);
    const gap = reduce ? 1000 : 33;
    if (ms - last < gap) return;
    const dt = Math.min(.1, (ms - last) / 1000 || .033); last = ms;
    if (W) draw(ms / 1000, dt);
  }
  function setRun() { const want = vis && !document.hidden; if (want && !running) { running = true; last = 0; requestAnimationFrame(loop); } else if (!want) running = false; }
  new IntersectionObserver(es => { vis = es[0].isIntersecting; setRun(); }).observe(stage);
  document.addEventListener('visibilitychange', setRun);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 200); }).observe(stage);
 
  window.ElwoicScene = {
    set(o) { isAuto = false; if (o.time != null) setTime(o.time); if (o.elev != null) T.e = Math.sin(o.elev * Math.PI / 180); if (o.dir != null) T.dir = o.dir < 0 ? -1 : 1; for (const k of ['cloud', 'rain', 'fog', 'wind']) if (o[k] != null) T[k] = o[k]; if (o.storm != null) T.storm = !!o.storm; },
    auto() { isAuto = true; tick(); },
    birds() { spawn(); }
  };
 
  init(); tick(); P.e = T.e; P.dir = T.dir; setInterval(tick, 2000); setRun();
})();
 
