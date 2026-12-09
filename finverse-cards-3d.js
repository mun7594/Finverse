/*!
 * FinverseCards3D v1.0.0 — floating 3D payment cards in WebGL
 * -----------------------------------------------------------------------------
 * Four real extruded Three.js meshes whose faces are fintech interfaces drawn
 * into 2D canvases and used as textures. Not CSS 3D — genuine geometry, bevels,
 * studio lighting and an environment map.
 *
 * REQUIRES  three (global THREE, r150+; the last UMD build is 0.160.1)
 * OPTIONAL  gsap + ScrollTrigger — only for the scrubbed four-phase scroll story.
 *           Without them the composition still renders, floats and parallaxes.
 *
 *   <script src="https://unpkg.com/three@0.160.1/build/three.min.js"></script>
 *   <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
 *   <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
 *   <script src="finverse-cards-3d.js"></script>
 *
 *   var scene = FinverseCards3D.mount({
 *     container: '#visual',          // must have a height; canvas fills it
 *     scrollTrigger: '#hero',        // optional, see SCROLL below
 *     onPhase: function (i, p) {}    // optional, i = 0..3
 *   });
 *   // scene.seek(0.5) · scene.pause(true) · scene.refresh() · scene.destroy()
 *
 * SCROLL  Point `scrollTrigger` at a tall element (≈250vh) containing a
 *         position:sticky child of 100svh. The timeline scrubs across it.
 *         Omit it for a static floating composition.
 *
 * LENIS   This component does NOT create a smooth-scroller. If the host page
 *         uses Lenis, wire it yourself: lenis.on('scroll', ScrollTrigger.update)
 *
 * NOTE    One WebGL context per page. Mounting several instances is possible
 *         but browsers cap active contexts (~8–16) — prefer one.
 *
 * PERF    Transmission is intentionally off: it costs an extra scene render per
 *         transmissive mesh and measured 3fps on Intel UHD 620 at 2x. The glass
 *         read comes from the environment map, clearcoat and the bevelled rim.
 *         The renderer supersamples instead, which is what keeps the card
 *         interfaces sharp. See `quality` in the options.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  /* ========================================================================
     DEFAULTS
     ======================================================================== */

  var THEME = {
    ink: '#111817',   // primary text on the card faces
    ink2: '#69736F',  // secondary text
    em: '#13A879',    // accent: graphics, icons, dots, lines
    emDeep: '#0C7E59',// accent for small text + filled buttons (AA on white)
    mint: '#8CE4C2',
    glow: '#D6F8E9',
    line: '#E8EEEB',
    soft: '#F7F9F8',
    panel: '#FFFFFF'
  };

  var FONTS = {
    display: '"Plus Jakarta Sans", system-ui, sans-serif',
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace'
  };

  var CONTENT = [
    {
      label: 'PAYMENT COLLECTION', badge: 'LIVE',
      amount: '$12,450.00', caption: 'Payment received',
      card: '•••• 4242', status: 'Authorized',
      action: 'Confirm payment'
    },
    {
      label: 'SMART PROCESSING',
      title: ['Transaction', 'Verified'],
      steps: ['Authorize', 'Route', 'Settle'],
      ref: 'TXN-8F42-19C4'
    },
    {
      label: 'FRAUD PROTECTION',
      title: 'Protected', caption: 'Monitoring active',
      scoreLabel: 'RISK SCORE', score: '0.18 · Low', scorePct: 0.18,
      foot: 'LAST SCAN 2s AGO'
    },
    {
      label: 'INSTANT PAYOUTS',
      amount: '$8,240.00', caption: 'Transferred',
      account: 'Operating A/C', speed: '0.9s'
    }
  ];

  /* Card geometry + texture authoring space. `width` is in world units;
     height is derived from the texture aspect so nothing is ever stretched. */
  var SPECS = [
    { key: 'collect', w: 1024, h: 693, r: 46, width: 4.05, depth: 0.125 },
    { key: 'process', w: 940, h: 660, r: 44, width: 2.98, depth: 0.102 },
    { key: 'protect', w: 940, h: 660, r: 44, width: 2.98, depth: 0.102 },
    { key: 'payout', w: 820, h: 620, r: 42, width: 2.30, depth: 0.094 }
  ];

  /* Keyframes: resting → separated → networked → rebalanced.
     [x, y, z, rotX, rotY, rotZ] */
  var LAYOUT = [
    { home: [-0.30, 0.22, 0.62, -0.085, 0.215, -0.028],
      spread: [-0.55, 0.26, 1.25, -0.105, 0.325, -0.048],
      ring: [-0.62, 0.26, 0.15, -0.095, 0.285, -0.042],
      final: [-0.26, 0.20, 0.78, -0.075, 0.185, -0.024] },
    { home: [-1.85, 2.55, -1.25, -0.120, 0.420, 0.062],
      spread: [-2.45, 3.10, -0.40, -0.150, 0.565, 0.094],
      ring: [-2.48, 3.06, -0.12, -0.135, 0.505, 0.082],
      final: [-1.95, 2.60, -1.12, -0.112, 0.400, 0.058] },
    { home: [1.78, -2.74, -0.95, -0.048, -0.300, -0.058],
      spread: [2.26, -3.26, -0.22, -0.065, -0.470, -0.090],
      ring: [2.30, -3.22, -0.08, -0.058, -0.405, -0.078],
      final: [1.86, -2.80, -0.86, -0.046, -0.286, -0.054] },
    { home: [1.92, 2.18, -0.15, -0.160, -0.215, 0.080],
      spread: [2.62, 2.74, 0.65, -0.195, -0.360, 0.118],
      ring: [2.64, 2.72, 0.06, -0.180, -0.305, 0.105],
      final: [1.98, 2.22, -0.05, -0.152, -0.200, 0.074] }
  ];

  var FLOAT = [
    { f: 0.46, a: 0.108, p: 0.0, rf: 0.33, ra: 0.020 },
    { f: 0.61, a: 0.136, p: 1.9, rf: 0.42, ra: 0.027 },
    { f: 0.53, a: 0.124, p: 3.4, rf: 0.37, ra: 0.024 },
    { f: 0.72, a: 0.152, p: 5.1, rf: 0.49, ra: 0.031 }
  ];

  /* viewport tiers: `pos` tightens the arrangement on small screens while
     `card` shrinks the cards less, so each card is proportionally larger */
  var TIERS = [
    { max: 560, pos: 0.70, card: 0.86, w: 5.4, h: 5.6 },
    { max: 900, pos: 0.86, card: 0.94, w: 6.3, h: 6.7 },
    { max: Infinity, pos: 1.00, card: 1.00, w: 7.3, h: 7.85 }
  ];

  /* A closed cycle rather than a mesh: it draws on in narrative order and
     gives every edge exactly one hop label. Override with `opts.flow`. */
  var FLOW = [
    { from: 0, to: 1, title: 'Collect → Process', note: 'Authorized in 240ms' },
    { from: 1, to: 2, title: 'Process → Protect', note: 'Risk scored before settlement' },
    { from: 2, to: 3, title: 'Protect → Payout', note: 'Cleared funds released' },
    { from: 3, to: 0, title: 'Payout → Collect', note: 'Reconciled automatically' }
  ];
  var FLOW_PER_EDGE = 4;

  /* ========================================================================
     CANVAS PRIMITIVES
     ======================================================================== */

  function rr(x, X, Y, W, H, R) {
    R = Math.min(R, W / 2, H / 2);
    x.beginPath();
    x.moveTo(X + R, Y);
    x.arcTo(X + W, Y, X + W, Y + H, R);
    x.arcTo(X + W, Y + H, X, Y + H, R);
    x.arcTo(X, Y + H, X, Y, R);
    x.arcTo(X, Y, X + W, Y, R);
    x.closePath();
  }

  function trackW(x, t, sp) {
    var w = 0;
    for (var i = 0; i < t.length; i++) w += x.measureText(t[i]).width + sp;
    return w - sp;
  }
  function track(x, t, X, Y, sp) {
    var cx = X;
    for (var i = 0; i < t.length; i++) { x.fillText(t[i], cx, Y); cx += x.measureText(t[i]).width + sp; }
    return cx - X - sp;
  }

  function hair(x, C, X, Y, W) { x.fillStyle = C.line; x.fillRect(X, Y, W, 1.6); }

  function check(x, cx, cy, s, color, lw) {
    x.save();
    x.strokeStyle = color; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(cx - s * 0.42, cy + s * 0.03);
    x.lineTo(cx - s * 0.09, cy + s * 0.35);
    x.lineTo(cx + s * 0.45, cy - s * 0.33);
    x.stroke();
    x.restore();
  }

  function pill(x, X, Y, W, H, bg, border) {
    rr(x, X, Y, W, H, H / 2);
    x.fillStyle = bg; x.fill();
    if (border) { x.lineWidth = 1.6; x.strokeStyle = border; x.stroke(); }
  }

  function dot(x, cx, cy, r, color, ring) {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fillStyle = color; x.fill();
    if (ring) { x.lineWidth = r * 0.9; x.strokeStyle = ring; x.globalAlpha = 0.5; x.stroke(); x.globalAlpha = 1; }
  }

  function arrowR(x, X, Y, len, color, lw) {
    x.save();
    x.strokeStyle = color; x.lineWidth = lw; x.lineCap = 'round';
    x.beginPath(); x.moveTo(X, Y); x.lineTo(X + len - lw * 1.9, Y); x.stroke();
    var h = lw * 1.55;
    x.beginPath();
    x.moveTo(X + len - h * 1.25, Y - h);
    x.lineTo(X + len + h * 0.25, Y);
    x.lineTo(X + len - h * 1.25, Y + h);
    x.closePath();
    x.fillStyle = color; x.fill();
    x.restore();
  }

  function shield(x, cx, cy, w, h) {
    var X = cx - w / 2, Y = cy - h / 2;
    x.beginPath();
    x.moveTo(cx, Y);
    x.lineTo(X + w, Y + h * 0.19);
    x.lineTo(X + w, Y + h * 0.52);
    x.quadraticCurveTo(X + w, Y + h * 0.87, cx, Y + h);
    x.quadraticCurveTo(X, Y + h * 0.87, X, Y + h * 0.52);
    x.lineTo(X, Y + h * 0.19);
    x.closePath();
  }

  /* ========================================================================
     CARD FACES
     Type sizes are tuned so nothing lands under ~11px on screen at the
     composition's default scale. If you shrink the stage a lot, scale these.
     ======================================================================== */

  function shell(x, C, W, H, R) {
    x.clearRect(0, 0, W, H);
    rr(x, 0, 0, W, H, R);
    x.save(); x.clip();

    x.fillStyle = C.panel; x.fillRect(0, 0, W, H);

    var g = x.createLinearGradient(0, 0, W * 0.5, H);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(244,248,246,0.92)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    var b = x.createRadialGradient(W * 0.14, -H * 0.12, 8, W * 0.14, -H * 0.12, H);
    b.addColorStop(0, 'rgba(214,248,233,0.34)');
    b.addColorStop(1, 'rgba(214,248,233,0)');
    x.fillStyle = b; x.fillRect(0, 0, W, H);

    x.restore();
  }

  /* diagonal glass sweep + rim, baked inside the rounded clip so the texture's
     own corners stay transparent and line up with the 3D bevel */
  function gloss(x, W, H, R) {
    rr(x, 0, 0, W, H, R);
    x.save(); x.clip();
    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0.00, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.16, 'rgba(255,255,255,0.14)');
    g.addColorStop(0.30, 'rgba(214,248,233,0.22)');
    g.addColorStop(0.46, 'rgba(255,255,255,0.00)');
    g.addColorStop(0.82, 'rgba(255,255,255,0.00)');
    g.addColorStop(0.94, 'rgba(255,255,255,0.20)');
    g.addColorStop(1.00, 'rgba(140,228,194,0.16)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.restore();

    rr(x, 1.4, 1.4, W - 2.8, H - 2.8, R - 1.4);
    x.lineWidth = 2.8; x.strokeStyle = '#DCE6E1'; x.stroke();

    rr(x, 3.6, 3.6, W - 7.2, H - 7.2, R - 3.6);
    x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,0.92)'; x.stroke();
  }

  function head(x, C, F, W, pad, label, pillText, fs) {
    x.font = '500 ' + fs + 'px ' + F.mono; x.fillStyle = C.ink2;
    track(x, label, pad, pad + fs, fs * 0.19);
    if (!pillText) return;
    var pf = Math.round(fs * 0.92);
    x.font = '500 ' + pf + 'px ' + F.mono;
    var tw = trackW(x, pillText, pf * 0.16);
    var pw = tw + pf * 2.7, ph = pf * 2.0, px = W - pad - pw, py = pad - ph * 0.14;
    pill(x, px, py, pw, ph, C.glow);
    dot(x, px + pf, py + ph / 2, pf * 0.28, C.em);
    x.fillStyle = C.emDeep;
    track(x, pillText, px + pf * 1.72, py + ph / 2 + pf * 0.35, pf * 0.16);
  }

  function card1(x, C, F, d, W, H, R) {
    var pad = 60;
    shell(x, C, W, H, R);
    head(x, C, F, W, pad, d.label, d.badge, 32);

    x.font = '800 100px ' + F.display; x.fillStyle = C.ink;
    x.fillText(d.amount, pad, 220);

    dot(x, pad + 19, 266, 19, C.em);
    check(x, pad + 19, 266, 19, '#FFFFFF', 4.2);
    x.font = '600 36px ' + F.body; x.fillStyle = C.emDeep;
    x.fillText(d.caption, pad + 54, 279);

    hair(x, C, pad, 330, W - pad * 2);

    rr(x, pad, 360, W - pad * 2, 122, 26);
    x.fillStyle = C.soft; x.fill();
    x.lineWidth = 2; x.strokeStyle = C.line; x.stroke();

    rr(x, pad + 30, 392, 92, 58, 11); x.fillStyle = C.ink; x.fill();
    rr(x, pad + 40, 414, 72, 10, 5); x.fillStyle = C.mint; x.fill();

    x.font = '600 36px ' + F.body; x.fillStyle = C.ink;
    x.fillText(d.card, pad + 148, 434);
    x.font = '500 32px ' + F.body; x.fillStyle = C.emDeep; x.textAlign = 'right';
    x.fillText(d.status, W - pad - 30, 434);
    x.textAlign = 'left';

    rr(x, pad, 520, W - pad * 2, 112, 28);
    x.fillStyle = C.emDeep; x.fill();
    x.font = '700 40px ' + F.display; x.fillStyle = '#FFFFFF';
    var btw = x.measureText(d.action).width, gap = 22, arw = 38;
    var bx = W / 2 - (btw + gap + arw) / 2;
    x.fillText(d.action, bx, 591);
    arrowR(x, bx + btw + gap, 576, arw, '#FFFFFF', 4.2);

    gloss(x, W, H, R);
  }

  function card2(x, C, F, d, W, H, R) {
    var pad = 56;
    shell(x, C, W, H, R);
    head(x, C, F, W, pad, d.label, null, 44);

    dot(x, 126, 252, 68, C.glow);
    x.beginPath(); x.arc(126, 252, 68, 0, Math.PI * 2);
    x.lineWidth = 6; x.strokeStyle = C.em; x.stroke();
    check(x, 126, 252, 52, C.em, 9.5);

    x.font = '800 66px ' + F.display; x.fillStyle = C.ink;
    x.fillText(d.title[0], 226, 236);
    x.fillText(d.title[1], 226, 306);

    hair(x, C, pad, 374, W - pad * 2);

    var nodes = [150, 470, 790], ny = 446;
    x.strokeStyle = C.em; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(nodes[0] + 32, ny); x.lineTo(nodes[2] - 32, ny); x.stroke();
    for (var i = 0; i < 3; i++) {
      dot(x, nodes[i], ny, 29, C.em, C.glow);
      check(x, nodes[i], ny, 23, '#FFFFFF', 5.5);
      x.font = '500 42px ' + F.body; x.fillStyle = C.ink; x.textAlign = 'center';
      x.fillText(d.steps[i], nodes[i], ny + 90);
    }
    x.textAlign = 'left';

    x.font = '500 46px ' + F.mono; x.fillStyle = C.ink2;
    x.fillText(d.ref, pad, 612);

    gloss(x, W, H, R);
  }

  function card3(x, C, F, d, W, H, R) {
    var pad = 56;
    shell(x, C, W, H, R);
    head(x, C, F, W, pad, d.label, null, 44);

    shield(x, 126, 250, 116, 140);
    x.fillStyle = 'rgba(214,248,233,0.9)'; x.fill();
    x.lineWidth = 6; x.strokeStyle = C.em; x.stroke();
    check(x, 126, 246, 42, C.em, 8.5);

    x.font = '800 70px ' + F.display; x.fillStyle = C.ink;
    x.fillText(d.title, 226, 240);
    dot(x, 240, 292, 10, C.em);
    x.font = '400 42px ' + F.body; x.fillStyle = C.ink2;
    x.fillText(d.caption, 266, 305);

    hair(x, C, pad, 376, W - pad * 2);

    x.font = '500 42px ' + F.mono; x.fillStyle = C.ink2;
    x.fillText(d.scoreLabel, pad, 462);
    x.font = '600 46px ' + F.body; x.fillStyle = C.emDeep; x.textAlign = 'right';
    x.fillText(d.score, W - pad, 462);
    x.textAlign = 'left';

    var tw = W - pad * 2;
    rr(x, pad, 502, tw, 22, 11); x.fillStyle = C.line; x.fill();
    rr(x, pad, 502, Math.max(22, tw * d.scorePct), 22, 11); x.fillStyle = C.em; x.fill();

    x.font = '500 40px ' + F.mono; x.fillStyle = C.ink2;
    x.fillText(d.foot, pad, 600);

    gloss(x, W, H, R);
  }

  function card4(x, C, F, d, W, H, R) {
    var pad = 54;
    shell(x, C, W, H, R);
    head(x, C, F, W, pad, d.label, null, 46);

    arrowR(x, pad + 4, 176, 104, C.em, 9);
    arrowR(x, pad + 4, 226, 70, C.mint, 9);

    x.font = '800 86px ' + F.display; x.fillStyle = C.ink;
    x.fillText(d.amount, pad, 372);
    x.font = '400 44px ' + F.body; x.fillStyle = C.ink2;
    x.fillText(d.caption, pad, 430);

    hair(x, C, pad, 478, W - pad * 2);

    x.font = '600 46px ' + F.body; x.fillStyle = C.ink;
    x.fillText(d.account, pad, 554);

    x.font = '500 40px ' + F.mono;
    var tw2 = trackW(x, d.speed, 3) + 62;
    pill(x, W - pad - tw2, 512, tw2, 62, C.glow);
    x.fillStyle = C.emDeep;
    track(x, d.speed, W - pad - tw2 + 31, 553, 3);

    gloss(x, W, H, R);
  }

  var DRAW = [card1, card2, card3, card4];

  function renderFace(spec, idx, theme, fonts, content, scale) {
    var c = document.createElement('canvas');
    c.width = Math.round(spec.w * scale);
    c.height = Math.round(spec.h * scale);
    var x = c.getContext('2d');
    x.scale(scale, scale);
    x.textBaseline = 'alphabetic';
    DRAW[idx](x, theme, fonts, content[idx], spec.w, spec.h, spec.r);
    return c;
  }

  /* Canvas text silently falls back to a system font if the webfont has not
     loaded yet, so textures are only drawn once fonts are settled. */
  function fontsReady(fonts) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var probes = [
      '800 100px ' + fonts.display, '800 66px ' + fonts.display,
      '600 36px ' + fonts.body, '400 42px ' + fonts.body,
      '500 44px ' + fonts.mono
    ];
    var jobs = probes.map(function (f) {
      return document.fonts.load(f, '0123456789$·•ABCabc').catch(function () {});
    });
    jobs.push(document.fonts.ready);
    return Promise.race([
      Promise.all(jobs),
      new Promise(function (r) { setTimeout(r, 2500); })
    ]);
  }

  /* ========================================================================
     MOUNT
     ======================================================================== */

  /* Browsers cap live WebGL contexts (~16). The probe context MUST be released
     or it burns a slot for the lifetime of the page — which can starve the real
     renderer, or any other WebGL on the host page. */
  function webglOK() {
    try {
      if (!window.WebGLRenderingContext) return false;
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (e) { return false; }
  }

  function resolve(v) {
    return typeof v === 'string' ? document.querySelector(v) : (v || null);
  }

  function assign(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over) if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = over[k];
    return out;
  }

  function mount(opts) {
    opts = opts || {};

    var container = resolve(opts.container);
    if (!container) throw new Error('[FinverseCards3D] `container` not found');

    var theme = assign(THEME, opts.theme);
    var fonts = assign(FONTS, opts.fonts);
    var content = opts.cards || CONTENT;
    var onPhase = opts.onPhase || function () {};
    var onReady = opts.onReady || function () {};

    var REDUCED = opts.respectReducedMotion === false
      ? false
      : matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
    var GSAP_OK = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
    var scrollEl = resolve(opts.scrollTrigger);

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';

    /* ---- static fallback (no WebGL / no three) -------------------------- */
    function buildFallback() {
      container.setAttribute('data-fv3d', 'fallback');
      var grid = document.createElement('div');
      grid.style.cssText = 'position:absolute;inset:0;display:grid;' +
        'grid-template-columns:1fr 1fr;gap:14px;align-content:center';
      SPECS.forEach(function (spec, i) {
        var c = renderFace(spec, i, theme, fonts, content, 1);
        c.style.cssText = 'width:100%;height:auto;border-radius:14px;' +
          'box-shadow:0 1px 2px rgba(17,24,23,.05),0 18px 40px -26px rgba(17,24,23,.3)';
        grid.appendChild(c);
      });
      container.appendChild(grid);
      onReady({ fallback: true });
      return {
        el: null, fallback: true,
        seek: function () {}, pause: function () {}, refresh: function () {},
        destroy: function () { if (grid.parentNode) grid.parentNode.removeChild(grid); }
      };
    }

    if (typeof THREE === 'undefined' || !webglOK()) {
      var stub = { destroy: function () {} };
      fontsReady(fonts).then(function () { stub._r = buildFallback(); });
      return {
        el: null, fallback: true,
        seek: function () {}, pause: function () {}, refresh: function () {},
        destroy: function () { if (stub._r) stub._r.destroy(); }
      };
    }

    /* ---- live scene ------------------------------------------------------ */
    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;' +
      'opacity:0;transition:opacity .9s ease';
    if (opts.ariaLabel !== null) {
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', opts.ariaLabel ||
        'Three-dimensional composition of four floating payment cards.');
    }
    container.appendChild(canvas);

    var renderer, scene, camera, cardsGroup, shadowGroup, cards = [], net = null, dust = null;
    var disposables = [], rafId = null, clock = null, running = true, destroyed = false;
    var tl = null, ro = null;
    var LOW = !FINE || window.innerWidth < 760;
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var phase = { lines: 0, dolly: 0 };
    var flow = opts.flow || FLOW;
    /* per-edge draw-on progress; tweened in sequence by the scroll timeline */
    var drawn = flow.map(function () { return { t: 0 }; });
    var labelEls = [], labelHost = null;

    var fitScale = 1, cardScale = 1, baseZ = 11;
    /* adaptive quality: supersampling that is free on a dGPU can cost half the
       frame rate on integrated graphics, and this component ships to unknown
       hardware. Measure real frame times and step the resolution down. */
    var ssBias = 1;
    var perf = { last: 0, n: 0, sum: 0, steps: 0, armed: false };

    function keep(o) { disposables.push(o); return o; }

    function radialTexture(rgb, alpha, pow) {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var x = c.getContext('2d');
      var g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (var i = 0; i <= 10; i++) {
        var t = i / 10;
        g.addColorStop(t, 'rgba(' + rgb + ',' + (alpha * Math.pow(1 - t, pow)).toFixed(3) + ')');
      }
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return keep(tex);
    }

    function buildEnvironment() {
      var c = document.createElement('canvas'); c.width = 256; c.height = 128;
      var x = c.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, '#f3f8f6');
      g.addColorStop(0.74, '#e2ebe7'); g.addColorStop(1, '#d6e0dc');
      x.fillStyle = g; x.fillRect(0, 0, 256, 128);
      function blob(cx, cy, r, col) {
        var s = x.createRadialGradient(cx, cy, 1, cx, cy, r);
        s.addColorStop(0, col); s.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        x.fillStyle = s; x.fillRect(0, 0, 256, 128);
      }
      blob(74, 24, 68, 'rgba(255,255,255,1)');
      blob(196, 40, 56, 'rgba(214,248,233,0.95)');
      blob(140, 108, 50, 'rgba(255,255,255,0.7)');
      var tex = new THREE.CanvasTexture(c);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      var pm = new THREE.PMREMGenerator(renderer);
      var env = pm.fromEquirectangular(tex).texture;
      pm.dispose(); tex.dispose();
      return keep(env);
    }

    function roundedShape(w, h, r) {
      var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
      s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
      s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
      return s;
    }

    function applyKey(t, k, s) {
      t.px = k[0] * s; t.py = k[1] * s; t.pz = k[2] * s;
      t.rx = k[3]; t.ry = k[4]; t.rz = k[5];
    }

    function build() {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance'
      });
      renderer.setClearAlpha(0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      scene = new THREE.Scene();
      scene.environment = buildEnvironment();
      camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 0, 11);

      cardsGroup = new THREE.Group();
      shadowGroup = new THREE.Group();
      scene.add(shadowGroup, cardsGroup);

      scene.add(new THREE.HemisphereLight(0xffffff, 0xe6efeb, 1.25));
      scene.add(new THREE.AmbientLight(0xffffff, 0.45));
      var key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4.2, 5.6, 6.4);
      var fill = new THREE.DirectionalLight(0xd6f8e9, 0.85); fill.position.set(-5.4, 1.8, 3.2);
      var rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(-1.2, -3.4, -4.5);
      scene.add(key, fill, rim);

      /* transmission off on purpose — see the PERF note at the top */
      var glass = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: 0.17, metalness: 0,
        transmission: 0,
        clearcoat: 1, clearcoatRoughness: 0.12,
        transparent: true, opacity: 1, envMapIntensity: 1.15
      });

      var shadowTex = radialTexture('17,33,28', 0.46, 2.1);
      var shadowMat = keep(new THREE.MeshBasicMaterial({
        map: shadowTex, transparent: true, depthWrite: false, opacity: 0
      }));
      var shadowGeo = keep(new THREE.PlaneGeometry(1, 1));
      var texScale = LOW ? 1 : 1.35;

      SPECS.forEach(function (spec, i) {
        var aspect = spec.w / spec.h;
        var w = spec.width, h = w / aspect, d = spec.depth;
        var radius = Math.min(w, h) * 0.072;

        var geo = keep(new THREE.ExtrudeGeometry(roundedShape(w, h, radius), {
          depth: d, bevelEnabled: true,
          bevelThickness: d * 0.26, bevelSize: d * 0.24,
          bevelSegments: LOW ? 2 : 3, curveSegments: LOW ? 8 : 14
        }));
        geo.translate(0, 0, -d / 2);

        var body = new THREE.Mesh(geo, keep(glass.clone()));

        var tex = keep(new THREE.CanvasTexture(
          renderFace(spec, i, theme, fonts, content, texScale)));
        tex.colorSpace = THREE.SRGBColorSpace;
        /* cards sit at ~12deg: take all the anisotropy on offer */
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        tex.minFilter = THREE.LinearMipmapLinearFilter;

        var faceGeo = keep(new THREE.PlaneGeometry(w * 0.955, h * 0.955));
        var face = new THREE.Mesh(faceGeo, keep(new THREE.MeshBasicMaterial({
          map: tex, transparent: true, depthWrite: false, opacity: 0
        })));
        face.position.z = d / 2 + d * 0.28;
        face.renderOrder = 2;

        var g = new THREE.Group();
        g.add(body, face);
        cardsGroup.add(g);

        var shadow = new THREE.Mesh(shadowGeo, keep(shadowMat.clone()));
        shadow.renderOrder = -1;
        shadowGroup.add(shadow);

        var anim = {};
        applyKey(anim, LAYOUT[i].home, 1);
        cards.push({
          group: g, body: body, face: face, shadow: shadow, anim: anim,
          enter: { y: -2.4, z: -3.2, s: 0.78, o: 0 },
          w: w, h: h, float: FLOAT[i]
        });
      });
      glass.dispose();

      buildNetwork();
      buildDust();
      buildLabels();
      clock = new THREE.Clock();
      layout();
      canvas.style.opacity = '1';
    }

    function buildNetwork() {
      var lineGeo = keep(new THREE.BufferGeometry());
      lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flow.length * 6), 3));
      var lineMat = keep(new THREE.LineBasicMaterial({
        color: new THREE.Color(theme.em), transparent: true, opacity: 0, depthWrite: false
      }));
      var lines = new THREE.LineSegments(lineGeo, lineMat);
      lines.frustumCulled = false;

      var n = flow.length * FLOW_PER_EDGE;
      var flowGeo = keep(new THREE.BufferGeometry());
      flowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      var flowMat = keep(new THREE.PointsMaterial({
        color: new THREE.Color(theme.em), size: 0.17,
        map: radialTexture('255,255,255', 1, 1.8),
        transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true
      }));
      /* NOT `flow` — that name is the edge config in the enclosing scope and
         a local var would hoist over it before this line runs */
      var flowPts = new THREE.Points(flowGeo, flowMat);
      flowPts.frustumCulled = false;

      cardsGroup.add(lines, flowPts);
      net = { lines: lines, flow: flowPts, lineGeo: lineGeo, flowGeo: flowGeo, mat: lineMat, fmat: flowMat };
    }

    /* Hop labels are HTML, not sprites: they stay vector-crisp at any size and
       cost nothing in the texture budget. Positioned by projecting each edge's
       midpoint to screen space every frame. Fully self-contained styling. */
    function buildLabels() {
      if (opts.labels === false) return;
      labelHost = document.createElement('div');
      labelHost.style.cssText =
        'position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden';
      container.appendChild(labelHost);

      labelEls = flow.map(function (f) {
        var el = document.createElement('div');
        el.style.cssText =
          'position:absolute;left:0;top:0;opacity:0;will-change:transform,opacity;' +
          'padding:7px 11px;border-radius:11px;white-space:nowrap;' +
          'background:rgba(255,255,255,.92);border:1px solid ' + theme.line + ';' +
          '-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);' +
          'box-shadow:0 1px 2px rgba(17,24,23,.04),0 10px 26px -14px rgba(17,24,23,.4);' +
          'transition:opacity .25s ease';
        var b = document.createElement('b');
        b.textContent = f.title.toUpperCase();
        b.style.cssText = 'display:block;font-family:' + fonts.mono + ';font-weight:500;' +
          'font-size:9px;letter-spacing:.12em;color:' + theme.emDeep + '';
        var s = document.createElement('span');
        s.textContent = f.note;
        s.style.cssText = 'display:block;margin-top:2px;font-family:' + fonts.body + ';' +
          'font-size:11.5px;line-height:1.3;color:' + theme.ink + '';
        el.appendChild(b); el.appendChild(s);
        labelHost.appendChild(el);
        return el;
      });
      measureLabels();
    }

    /* cached so the per-frame clamp never forces a layout read */
    function measureLabels() {
      for (var i = 0; i < labelEls.length; i++) {
        labelEls[i]._hw = labelEls[i].offsetWidth / 2;
        labelEls[i]._hh = labelEls[i].offsetHeight / 2;
      }
    }

    function buildDust() {
      var n = LOW ? 28 : 70;
      var pos = new Float32Array(n * 3), seed = [];
      for (var i = 0; i < n; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 11;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
        seed.push({ f: 0.12 + Math.random() * 0.22, p: Math.random() * 6.28, a: 0.12 + Math.random() * 0.3 });
      }
      var geo = keep(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = keep(new THREE.PointsMaterial({
        color: new THREE.Color(theme.em), size: 0.055,
        map: radialTexture('255,255,255', 1, 2.4),
        transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true
      }));
      var pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      scene.add(pts);
      dust = { geo: geo, mat: mat, base: pos.slice(), seed: seed, n: n };
    }

    /* Resolution only — safe to call every frame-budget adjustment without
       tearing down the ScrollTrigger that layout() rebuilds. */
    function applyResolution() {
      var w = container.clientWidth, h = container.clientHeight;
      if (!w || !h || !renderer) return false;

      /* Supersample rather than match CSS pixels: at DPR 1 a card spans ~350
         device px and the GPU drops to a blurred mip. Rendering above CSS
         resolution and downsampling is what keeps the interfaces readable.
         Clamped by a pixel budget so big monitors keep their frame time. */
      var dpr = window.devicePixelRatio || 1;
      var ss = LOW ? Math.min(Math.max(dpr, 1.5), 2) : Math.min(Math.max(dpr, 2), 2.25);
      if (opts.quality === 'low') ss = Math.min(dpr, 1);
      if (opts.quality === 'high') ss = Math.min(Math.max(dpr, 2.25), 3);
      var budget = LOW ? 2.6e6 : 5.2e6;
      if (w * h * ss * ss > budget) ss = Math.max(1, Math.sqrt(budget / (w * h)));
      ss = Math.max(1, ss * ssBias);

      renderer.setPixelRatio(ss);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      return true;
    }

    function layout() {
      if (!applyResolution()) return;
      var w = container.clientWidth;

      var tier = TIERS.filter(function (t) { return w <= t.max; })[0];
      fitScale = tier.pos; cardScale = tier.card;

      var vFov = camera.fov * Math.PI / 180;
      var dH = (tier.h / 2) / Math.tan(vFov / 2);
      var dW = (tier.w / 2) / (Math.tan(vFov / 2) * camera.aspect);
      baseZ = Math.max(dH, dW) * 1.06;
      camera.position.z = baseZ;

      if (labelEls.length) measureLabels();   // webfonts may land after mount

      var p = tl && tl.scrollTrigger ? tl.scrollTrigger.progress : 0;
      cards.forEach(function (c, i) { if (p < 0.001) applyKey(c.anim, LAYOUT[i].home, fitScale); });
      if (tl) { buildTimeline(); tl.progress(p); }
      if (REDUCED && clock) frame();
    }

    function buildTimeline() {
      if (!GSAP_OK || REDUCED || !scrollEl) return;
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); }
      var s = fitScale;
      tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: scrollEl, start: 'top top', end: 'bottom bottom',
          scrub: 0.7, invalidateOnRefresh: true,
          onUpdate: function (self) { report(self.progress); }
        }
      });
      cards.forEach(function (c, i) {
        var k = LAYOUT[i];
        tl.to(c.anim, { px: k.spread[0] * s, py: k.spread[1] * s, pz: k.spread[2] * s,
          rx: k.spread[3], ry: k.spread[4], rz: k.spread[5], duration: 0.30 }, 0.18 + i * 0.015);
        tl.to(c.anim, { px: k.ring[0] * s, py: k.ring[1] * s, pz: k.ring[2] * s,
          rx: k.ring[3], ry: k.ring[4], rz: k.ring[5], duration: 0.18 }, 0.50);
        tl.to(c.anim, { px: k.final[0] * s, py: k.final[1] * s, pz: k.final[2] * s,
          rx: k.final[3], ry: k.final[4], rz: k.final[5], duration: 0.24, ease: 'power3.inOut' },
          0.76 + i * 0.012);
      });
      tl.to(phase, { lines: 1, duration: 0.10, ease: 'power1.out' }, 0.44);
      /* each hop draws from its source card to its target, in narrative order,
         so the loop visibly closes rather than all four fading in at once */
      drawn.forEach(function (d, i) {
        tl.fromTo(d, { t: 0 },
          { t: 1, duration: 0.095, ease: 'power2.inOut' }, 0.46 + i * 0.065);
      });
      tl.to(phase, { lines: 0, duration: 0.12, ease: 'power1.in' }, 0.80);
      tl.to(phase, { dolly: 2.4, duration: 0.34 }, 0.18);
      tl.to(phase, { dolly: 0, duration: 0.24 }, 0.76);
      tl.to({}, { duration: 0.02 }, 0.98);
    }

    var lastPhase = -1;
    function report(p) {
      var i = REDUCED || !scrollEl ? 3 : p < 0.20 ? 0 : p < 0.46 ? 1 : p < 0.76 ? 2 : 3;
      if (i !== lastPhase) { lastPhase = i; onPhase(i, p); }
    }

    function entrance() {
      if (!GSAP_OK || REDUCED) {
        cards.forEach(function (c) { c.enter.y = 0; c.enter.z = 0; c.enter.s = 1; c.enter.o = 1; });
        if (dust) dust.mat.opacity = 0.44;
        return;
      }
      var t = gsap.timeline({ delay: 0.12 });
      cards.forEach(function (c, n) {
        t.to(c.enter, { y: 0, z: 0, s: 1, o: 1, duration: 1.25, ease: 'power3.out' }, n * 0.16);
      });
      t.to(dust.mat, { opacity: 0.44, duration: 1.4, ease: 'power1.out' }, 0.5);
    }

    var _v = new THREE.Vector3();   // scratch for world -> screen projection

    /* fraction along (dx,dy) at which the ray leaves a hw x hh ellipse */
    function exitT(dx, dy, hw, hh) {
      if (Math.sqrt(dx * dx + dy * dy) < 1e-4) return 0;
      var u = dx / hw, v = dy / hh, m = Math.sqrt(u * u + v * v);
      return m < 1e-4 ? 0 : Math.min(0.48, 1 / m);
    }

    function frame() {
      if (!renderer) return;
      var t = clock.getElapsedTime();

      /* sampled only after the entrance has settled, so load jank is excluded;
         at most two downgrades, and never below CSS resolution */
      if (opts.quality !== 'low' && opts.quality !== 'high' && perf.steps < 2 && !REDUCED) {
        var now = performance.now();
        if (!perf.armed) {
          if (t > 2.4) { perf.armed = true; perf.sum = 0; perf.n = 0; }
        } else if (perf.last) {
          var dt = now - perf.last;
          if (dt < 100) { perf.sum += dt; perf.n++; }   // ignore tab-switch gaps
        }
        perf.last = now;
        if (perf.n >= 70) {
          if (perf.sum / perf.n > 20.5) {               // slower than ~48fps
            perf.steps++; ssBias *= 0.78; applyResolution();
          }
          perf.n = 0; perf.sum = 0;
        }
      }

      if (FINE && !REDUCED) {
        pointer.x += (pointer.tx - pointer.x) * 0.055;
        pointer.y += (pointer.ty - pointer.y) * 0.055;
      }

      for (var i = 0; i < cards.length; i++) {
        var c = cards[i], a = c.anim, f = c.float, e = c.enter, depth = 0.6 + i * 0.16;
        var fy = 0, fx = 0, rfx = 0, rfy = 0;
        if (!REDUCED) {
          fy = Math.sin(t * f.f * 2 * Math.PI * 0.16 + f.p) * f.a;
          fx = Math.cos(t * f.f * 2 * Math.PI * 0.11 + f.p * 1.3) * f.a * 0.42;
          rfx = Math.sin(t * f.rf * 0.6 + f.p) * f.ra;
          rfy = Math.cos(t * f.rf * 0.47 + f.p * 0.7) * f.ra * 1.25;
        }
        c.group.position.set(
          a.px + fx + pointer.x * 0.42 * depth,
          a.py + fy + e.y + pointer.y * 0.30 * depth,
          a.pz + e.z);
        c.group.rotation.set(
          a.rx + rfx - pointer.y * 0.085,
          a.ry + rfy + pointer.x * 0.115,
          a.rz + rfx * 0.35);
        c.group.scale.setScalar(e.s * cardScale);

        c.body.material.opacity = e.o;
        c.face.material.opacity = e.o;

        c.shadow.position.set(
          c.group.position.x + 0.20,
          c.group.position.y - 0.30,
          c.group.position.z - 0.55);
        c.shadow.scale.set(c.w * 1.6 * e.s * cardScale, c.h * 1.7 * e.s * cardScale, 1);
        c.shadow.material.opacity = 0.9 * e.o;
      }

      if (net) {
        var op = phase.lines;
        net.mat.opacity = op * 0.85;
        net.fmat.opacity = op;
        net.lines.visible = net.flow.visible = op > 0.005;
        var cw = container.clientWidth, ch = container.clientHeight;
        var compact = cw < 520;
        /* resolved BEFORE the draw loop — computing it inside would make every
           edge match itself and show all four labels at once */
        var newest = -1;
        for (var ni = 0; ni < drawn.length; ni++) if (drawn[ni].t > 0.12) newest = ni;

        if (net.lines.visible) {
          var lp = net.lineGeo.attributes.position.array;
          var fp = net.flowGeo.attributes.position.array;
          for (var e2 = 0; e2 < flow.length; e2++) {
            var ca = cards[flow[e2].from], cb = cards[flow[e2].to];
            var A = ca.group.position, B = cb.group.position;
            var dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
            var sa = ca.enter.s * cardScale, sb = cb.enter.s * cardScale;
            var ka = exitT(dx, dy, ca.w * 0.5 * sa, ca.h * 0.5 * sa);
            var kb = exitT(dx, dy, cb.w * 0.5 * sb, cb.h * 0.5 * sb);
            if (ka + kb > 0.9) { ka = kb = 0; }
            var a0 = ka * 1.04, b0 = 1 - kb * 1.04;
            var ax = A.x + dx * a0, ay = A.y + dy * a0, az = A.z + dz * a0;
            var ex = A.x + dx * b0, ey = A.y + dy * b0, ez = A.z + dz * b0;

            /* draw-on: the far end is the source point until the hop completes */
            var dt2 = drawn[e2].t;
            var bx = ax + (ex - ax) * dt2, by = ay + (ey - ay) * dt2, bz = az + (ez - az) * dt2;

            lp[e2 * 6] = ax; lp[e2 * 6 + 1] = ay; lp[e2 * 6 + 2] = az;
            lp[e2 * 6 + 3] = bx; lp[e2 * 6 + 4] = by; lp[e2 * 6 + 5] = bz;

            for (var k = 0; k < FLOW_PER_EDGE; k++) {
              var idx = e2 * FLOW_PER_EDGE + k;
              /* particles ride only the drawn span, so none run ahead of the line */
              var tt = (((t * 0.26) + k / FLOW_PER_EDGE + e2 * 0.13) % 1) * dt2;
              fp[idx * 3] = ax + (bx - ax) * tt;
              fp[idx * 3 + 1] = ay + (by - ay) * tt;
              fp[idx * 3 + 2] = az + (bz - az) * tt;
            }

            if (labelEls.length) {
              var el = labelEls[e2];
              var vis = op * Math.max(0, (dt2 - 0.45) / 0.45);
              if (compact) {
                /* too cramped to pin four labels to the lines: show the hop
                   currently drawing, parked at the foot of the stage */
                el.style.opacity = (e2 === newest && op > 0.02) ? String(Math.min(1, op)) : '0';
                el.style.transform = 'translate(-50%,-100%) translate(' +
                  (cw / 2) + 'px,' + (ch - 6) + 'px)';
              } else if (vis > 0.01) {
                /* Project BOTH ends: the offset has to be perpendicular in
                   screen space (world Y is up, screen Y is down), and the
                   edges all converge near the centre, so anchor off-midpoint
                   and push outward or the four labels stack on each other. */
                _v.set(ax, ay, az).project(camera);
                var sax = (_v.x * 0.5 + 0.5) * cw, say = (-_v.y * 0.5 + 0.5) * ch;
                _v.set(bx, by, bz).project(camera);
                var sbx = (_v.x * 0.5 + 0.5) * cw, sby = (-_v.y * 0.5 + 0.5) * ch;

                var sx = sax + (sbx - sax) * 0.42;
                var sy = say + (sby - say) * 0.42;
                var ddx = sbx - sax, ddy = sby - say;
                var plen = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
                var pxv = -ddy / plen, pyv = ddx / plen;
                if (pxv * (sx - cw / 2) + pyv * (sy - ch / 2) < 0) { pxv = -pxv; pyv = -pyv; }
                sx += pxv * 34; sy += pyv * 34;

                /* The hops converge on the primary card, so a perpendicular
                   nudge alone still parks labels over it. Hold them out on a
                   ring clear of the central cluster. */
                var rx = sx - cw / 2, ry = sy - ch / 2;
                var rlen = Math.sqrt(rx * rx + ry * ry) || 1;
                var minR = Math.min(cw, ch) * 0.36;
                if (rlen < minR) {
                  sx = cw / 2 + (rx / rlen) * minR;
                  sy = ch / 2 + (ry / rlen) * minR;
                }
                /* clamp by the label's own box, not its centre, or it bleeds
                   out of the stage on narrower containers */
                var hw = el._hw || 80, hh = el._hh || 23;
                sx = Math.max(hw + 6, Math.min(cw - hw - 6, sx));
                sy = Math.max(hh + 6, Math.min(ch - hh - 6, sy));

                el.style.opacity = String(Math.min(1, vis));
                el.style.transform = 'translate(-50%,-50%) translate(' +
                  sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
              } else {
                el.style.opacity = '0';
              }
            }
          }
          net.lineGeo.attributes.position.needsUpdate = true;
          net.flowGeo.attributes.position.needsUpdate = true;
        } else if (labelEls.length) {
          for (var li = 0; li < labelEls.length; li++) labelEls[li].style.opacity = '0';
        }
      }

      if (dust && dust.mat.opacity > 0.01 && !REDUCED) {
        var dp = dust.geo.attributes.position.array;
        for (var d2 = 0; d2 < dust.n; d2++) {
          var sd = dust.seed[d2];
          dp[d2 * 3 + 1] = dust.base[d2 * 3 + 1] + Math.sin(t * sd.f + sd.p) * sd.a;
          dp[d2 * 3] = dust.base[d2 * 3] + Math.cos(t * sd.f * 0.7 + sd.p) * sd.a * 0.6;
        }
        dust.geo.attributes.position.needsUpdate = true;
      }

      camera.position.x += (pointer.x * 0.26 - camera.position.x) * 0.05;
      camera.position.y += (pointer.y * 0.18 - camera.position.y) * 0.05;
      camera.position.z = baseZ + phase.dolly;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }

    function loop() {
      rafId = requestAnimationFrame(loop);
      if (running) frame();
    }

    function onPointerMove(ev) {
      pointer.tx = (ev.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = -(ev.clientY / window.innerHeight - 0.5) * 2;
    }

    function onVisibility() { running = !document.hidden; }

    var api = {
      el: canvas,
      fallback: false,
      version: VERSION,
      seek: function (p) { if (tl) tl.progress(p); report(p); },
      pause: function (v) { running = !v; },
      refresh: function () { layout(); if (GSAP_OK) ScrollTrigger.refresh(); },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
        if (ro) ro.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('visibilitychange', onVisibility);
        disposables.forEach(function (o) { if (o && o.dispose) o.dispose(); });
        disposables.length = 0;
        if (renderer) {
          renderer.dispose();
          var gl = renderer.getContext();
          var ext = gl && gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
          renderer = null;
        }
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (labelHost && labelHost.parentNode) labelHost.parentNode.removeChild(labelHost);
        labelEls = []; labelHost = null;
        scene = null; cards = []; net = null; dust = null;
      }
    };

    fontsReady(fonts).then(function () {
      if (destroyed) return;
      try { build(); }
      catch (err) {
        console.error('[FinverseCards3D] scene failed, using static fallback', err);
        api.destroy(); destroyed = false; buildFallback();
        return;
      }
      entrance();
      buildTimeline();
      report(0);
      if (FINE && !REDUCED) window.addEventListener('pointermove', onPointerMove, { passive: true });
      ro = new ResizeObserver(function () {
        layout();
        if (GSAP_OK && scrollEl) ScrollTrigger.refresh();
      });
      ro.observe(container);
      document.addEventListener('visibilitychange', onVisibility);
      onReady(api);
      if (REDUCED) frame(); else rafId = requestAnimationFrame(loop);
    });

    return api;
  }

  global.FinverseCards3D = {
    mount: mount,
    version: VERSION,
    defaults: { theme: THEME, fonts: FONTS, cards: CONTENT }
  };

})(typeof window !== 'undefined' ? window : this);
