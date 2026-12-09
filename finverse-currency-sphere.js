/*!
 * FinverseCurrencySphere v1.0.0 — a rotating sphere of currency codes in WebGL
 * -----------------------------------------------------------------------------
 * Currency codes distributed on a Fibonacci sphere as billboarded canvas-texture
 * sprites, a point-cloud shell for form, great-circle arcs between a few pairs
 * with travelling pulses, and a soft additive core.
 *
 * Rotation is driven by scroll (scrubbed through `scrollTrigger`) on top of a
 * slow constant drift, so the object is alive when the page is still and
 * responds when it is not.
 *
 * REQUIRES  three (global THREE, r150+)
 * OPTIONAL  gsap + ScrollTrigger — only for the scroll-scrubbed rotation.
 *           Without them it simply drifts.
 *
 *   FinverseCurrencySphere.mount({
 *     container: '#heroSphere',
 *     scrollTrigger: '.hero',      // optional
 *     accent: ['USD','EUR','INR','BRL','SGD']
 *   });
 *
 * PERF   Renders only while the container intersects the viewport, so it stops
 *        costing frames the moment the hero scrolls away. Pixel ratio is capped
 *        at 2. One WebGL context.
 *
 * A11Y   The canvas carries role="img" + a label. Without WebGL it renders a
 *        plain flowed list of the same codes, so the slot is never empty.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  var CURRENCIES = [
    'USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'SGD',
    'AED', 'BRL', 'MXN', 'ZAR', 'CHF', 'SEK', 'NOK', 'PLN',
    'THB', 'IDR', 'MYR', 'PHP', 'KRW', 'CNY', 'HKD', 'NZD',
    'TRY', 'DKK', 'ILS', 'SAR', 'NGN', 'KES', 'VND', 'CZK'
  ];

  var THEME = {
    base: '#C3CFDF',
    accent: '#19E3B1',
    arc: '#54B8FF',
    shell: '#2A3647',
    core: '#1B3FA0'
  };

  var ACCENT = ['USD', 'EUR', 'INR', 'BRL', 'SGD'];

  /* arcs are authored as index pairs into CURRENCIES so the routes stay stable */
  var ROUTES = [[0, 3], [1, 9], [7, 8], [3, 20], [2, 11]];

  function resolve(v) {
    return typeof v === 'string' ? document.querySelector(v) : v;
  }

  function webglOK() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext &&
                (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  /* Fibonacci sphere — even distribution without clustering at the poles */
  function fib(n, R) {
    var pts = [], off = 2 / n, inc = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var y = i * off - 1 + off / 2;
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var phi = i * inc;
      pts.push(new THREE.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r).multiplyScalar(R));
    }
    return pts;
  }

  function labelTexture(code, colour, dpr) {
    var pad = 10, fs = 46 * dpr;
    var c = document.createElement('canvas');
    var x = c.getContext('2d');
    x.font = '500 ' + fs + 'px "JetBrains Mono", ui-monospace, monospace';
    var w = Math.ceil(x.measureText(code).width) + pad * 2 * dpr;
    var h = Math.ceil(fs * 1.5);
    c.width = w; c.height = h;
    x = c.getContext('2d');
    x.font = '500 ' + fs + 'px "JetBrains Mono", ui-monospace, monospace';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = colour;
    x.fillText(code, w / 2, h / 2 + fs * 0.04);
    var t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in t) t.encoding = 3001;
    return { tex: t, aspect: w / h };
  }

  function mount(opts) {
    opts = opts || {};

    var container = resolve(opts.container);
    if (!container) throw new Error('[FinverseCurrencySphere] container not found');
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';

    var codes = opts.currencies || CURRENCIES;
    var accent = opts.accent || ACCENT;
    var theme = opts.theme || THEME;
    var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
    var GSAP_OK = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
    var label = opts.ariaLabel ||
      'A slowly rotating sphere of currency codes representing the currencies Finverse settles in.';

    /* ---- fallback: no three / no webgl ---------------------------------- */
    if (typeof THREE === 'undefined' || !webglOK()) {
      var fb = document.createElement('div');
      fb.setAttribute('role', 'img');
      fb.setAttribute('aria-label', label);
      fb.style.cssText = 'position:absolute;inset:0;display:flex;flex-wrap:wrap;gap:10px 18px;' +
        'align-content:center;justify-content:center;padding:8%;' +
        'font-family:"JetBrains Mono",ui-monospace,monospace;font-size:14px;letter-spacing:.08em';
      codes.forEach(function (code, i) {
        var s = document.createElement('span');
        s.textContent = code;
        s.style.color = accent.indexOf(code) > -1 ? theme.accent : theme.base;
        s.style.opacity = accent.indexOf(code) > -1 ? '1' : (0.28 + (i % 5) * 0.11).toFixed(2);
        fb.appendChild(s);
      });
      container.appendChild(fb);
      container.setAttribute('data-fvcs', 'fallback');
      if (opts.onReady) opts.onReady({ fallback: true });
      return {
        fallback: true, refresh: function () {}, pause: function () {},
        destroy: function () { if (fb.parentNode) fb.parentNode.removeChild(fb); }
      };
    }

    /* ---- scene ----------------------------------------------------------- */
    var R = 2.5;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(dpr);
    var canvas = renderer.domElement;
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;' +
      'opacity:0;transition:opacity 1s ease';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    container.appendChild(canvas);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    /* pivot carries the entrance drop; root carries the running rotation, so
       the two never fight over the same transform */
    var pivot = new THREE.Group();
    var root = new THREE.Group();
    pivot.add(root);
    scene.add(pivot);
    var inner = new THREE.Group();        // the world globe, counter-rotating
    root.add(inner);

    var disposables = [];
    function track(o) { disposables.push(o); return o; }

    /* point-cloud shell — gives the sphere a readable silhouette */
    var shellPts = fib(620, R * 0.985);
    var shellGeo = track(new THREE.BufferGeometry().setFromPoints(shellPts));
    var shellMat = track(new THREE.PointsMaterial({
      color: new THREE.Color('#5B718F'), size: 0.023, sizeAttenuation: true,
      transparent: true, opacity: 0.95, depthWrite: false
    }));
    root.add(new THREE.Points(shellGeo, shellMat));

    /* three great-circle rings on different axes — an armillary frame. Without
       these the depth-faded labels read as a flat scatter, not a sphere. */
    [[0, 0, 0], [Math.PI / 2.1, 0.42, 0], [0.38, Math.PI / 2.3, 0.6]].forEach(function (rot, i) {
      var g = track(new THREE.TorusGeometry(R * (i === 0 ? 1.0 : 0.995), 0.0055, 8, 160));
      var m = track(new THREE.MeshBasicMaterial({
        color: new THREE.Color(i === 0 ? theme.arc : theme.shell),
        transparent: true, opacity: i === 0 ? 0.5 : 0.32, depthWrite: false
      }));
      var ring = new THREE.Mesh(g, m);
      ring.rotation.set(rot[0], rot[1], rot[2]);
      root.add(ring);
    });

    /* ---- the world globe, inside ---------------------------------------
       Continents are sampled from an equirectangular Earth image into a point
       cloud. A near-black occluder sits just under them, otherwise the far-side
       dots show through the near side and it reads as a ball of confetti rather
       than a planet. An additive BackSide shell gives the atmospheric rim. */
    var GR = R * 0.56;

    var occGeo = track(new THREE.SphereGeometry(GR * 0.99, 48, 32));
    var occMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#080C13') }));
    inner.add(new THREE.Mesh(occGeo, occMat));

    /* 1.055 not 1.1 — the wider the shell, the thicker the rim reads, and past
       about 1.08 it stops being atmosphere and becomes a plastic ring */
    var atmGeo = track(new THREE.SphereGeometry(GR * 1.055, 48, 32));
    var atmMat = track(new THREE.MeshBasicMaterial({
      color: new THREE.Color('#2C56C4'), transparent: true, opacity: 0.34,
      side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    inner.add(new THREE.Mesh(atmGeo, atmMat));

    var EARTH = opts.earth || 'https://unpkg.com/three-globe/example/img/earth-dark.jpg';
    /* earth-dark.jpg is genuinely dark: measured max luminance is 29, mean 11.
       Land sits above ~16, which lands at 32% of pixels — about right for an
       equirectangular projection, where the poles are stretched wide. */
    var LAND = opts.landThreshold == null ? 16 : opts.landThreshold;

    (function buildGlobe() {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onerror = function () { /* no globe rather than a broken one */ };
      img.onload = function () {
        var W = 420, H = 210, data;
        var cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        var cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0, W, H);
        try { data = cx.getImageData(0, 0, W, H).data; }
        catch (e) {                                  // tainted canvas — map it instead
          var t = new THREE.Texture(img); t.needsUpdate = true;
          var mm = track(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85 }));
          inner.add(new THREE.Mesh(track(new THREE.SphereGeometry(GR, 48, 32)), mm));
          return;
        }

        var N = 11000, off = 2 / N, incr = Math.PI * (3 - Math.sqrt(5)), pts = [];
        for (var i = 0; i < N; i++) {
          var y = i * off - 1 + off / 2;
          var rad = Math.sqrt(Math.max(0, 1 - y * y));
          var phi = i * incr;
          var vx = Math.cos(phi) * rad, vz = Math.sin(phi) * rad;
          var u = 0.5 + Math.atan2(vz, vx) / (Math.PI * 2);
          var v = 0.5 - Math.asin(y) / Math.PI;
          var px = Math.min(W - 1, Math.max(0, (u * W) | 0));
          var py = Math.min(H - 1, Math.max(0, (v * H) | 0));
          var o = (py * W + px) * 4;
          var lum = data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114;
          if (lum > LAND) pts.push(new THREE.Vector3(vx, y, vz).multiplyScalar(GR));
        }
        if (!pts.length) return;

        var lg = track(new THREE.BufferGeometry().setFromPoints(pts));
        var lm = track(new THREE.PointsMaterial({
          color: new THREE.Color('#45E8BC'), size: 0.0185, sizeAttenuation: true,
          transparent: true, opacity: 1, depthWrite: false
        }));
        inner.add(new THREE.Points(lg, lm));
      };
      img.src = EARTH;
    })();

    /* currency labels */
    var nodes = fib(codes.length, R);
    var sprites = [];
    codes.forEach(function (code, i) {
      var isA = accent.indexOf(code) > -1;
      var l = labelTexture(code, isA ? theme.accent : theme.base, dpr);
      track(l.tex);
      var m = track(new THREE.SpriteMaterial({
        map: l.tex, transparent: true, depthWrite: false, depthTest: false,
        opacity: 1
      }));
      var s = new THREE.Sprite(m);
      var h = isA ? 0.335 : 0.265;
      s.scale.set(h * l.aspect, h, 1);
      s.position.copy(nodes[i]);
      s.renderOrder = 2;
      root.add(s);
      sprites.push({ s: s, m: m, base: isA ? 1 : 0.94 });
    });

    /* great-circle arcs with travelling pulses */
    var pulses = [];
    ROUTES.forEach(function (pair) {
      var a = nodes[pair[0] % nodes.length].clone().normalize();
      var b = nodes[pair[1] % nodes.length].clone().normalize();
      var pts = [];
      for (var i = 0; i <= 56; i++) {
        var t = i / 56;
        var p = a.clone().lerp(b, t).normalize();
        pts.push(p.multiplyScalar(R * (1 + 0.1 * Math.sin(Math.PI * t))));
      }
      var curve = new THREE.CatmullRomCurve3(pts);
      var geo = track(new THREE.TubeGeometry(curve, 64, 0.011, 6, false));
      var mat = track(new THREE.MeshBasicMaterial({
        color: new THREE.Color(theme.arc), transparent: true, opacity: 0.75, depthWrite: false
      }));
      root.add(new THREE.Mesh(geo, mat));

      var pg = track(new THREE.SphereGeometry(0.038, 12, 10));
      var pm = track(new THREE.MeshBasicMaterial({
        color: new THREE.Color(theme.accent), transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      var dot = new THREE.Mesh(pg, pm);
      dot.renderOrder = 3;
      root.add(dot);
      pulses.push({ curve: curve, dot: dot, t: Math.random(), speed: 0.09 + Math.random() * 0.07 });
    });

    /* ---- sizing ---------------------------------------------------------- */
    function size() {
      var w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return false;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      var vFov = camera.fov * Math.PI / 180;
      /* sphere is 2R, arcs lift to 1.1R, and sprites are centred ON the surface
         so half a label hangs past it — 2.8R is what actually clears */
      var need = R * 2.66;
      var dH = (need / 2) / Math.tan(vFov / 2);
      var dW = dH / camera.aspect;
      camera.position.z = Math.max(dH, dW);
      camera.updateProjectionMatrix();
      return true;
    }
    size();

    /* ---- rotation: constant drift + scroll scrub ------------------------- */
    var spin = { scroll: 0 };
    var st = null;
    var scrollEl = resolve(opts.scrollTrigger);
    if (GSAP_OK && scrollEl && !REDUCED) {
      st = ScrollTrigger.create({
        trigger: scrollEl, start: 'top top', end: 'bottom top', scrub: 0.6,
        onUpdate: function (self) { spin.scroll = self.progress; }
      });
    }

    /* ---- pointer parallax ------------------------------------------------ */
    var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    function onMove(e) {
      var r = container.getBoundingClientRect();
      ptr.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ptr.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    if (FINE && !REDUCED) addEventListener('pointermove', onMove, { passive: true });

    /* ---- loop ------------------------------------------------------------ */
    var clock = new THREE.Clock();
    var raf = null, visible = true, paused = false, destroyed = false;
    var camDir = new THREE.Vector3();
    var prevScroll = 0;

    function frame() {
      if (destroyed) return;
      var dt = Math.min(clock.getDelta(), 0.05);

      if (!REDUCED) {
        /* scroll contributes a delta, not an absolute — so scrubbing back
           unwinds the rotation instead of fighting the constant drift */
        root.rotation.y += (spin.scroll - prevScroll) * Math.PI * 2.1;
        prevScroll = spin.scroll;
        root.rotation.y += dt * 0.085;                 // constant drift
        root.rotation.x = -0.18 + Math.sin(clock.elapsedTime * 0.22) * 0.05;
        /* the globe turns the other way — the parallax between the two shells
           is what actually makes the depth readable */
        inner.rotation.y -= dt * 0.155;
        ptr.x += (ptr.tx - ptr.x) * 0.045;
        ptr.y += (ptr.ty - ptr.y) * 0.045;
        root.rotation.y += ptr.x * 0.0012;
        camera.position.y = ptr.y * -0.22;
        camera.lookAt(0, 0, 0);

        pulses.forEach(function (p) {
          p.t = (p.t + dt * p.speed) % 1;
          p.dot.position.copy(p.curve.getPointAt(p.t));
          p.dot.material.opacity = 0.35 + 0.6 * Math.sin(Math.PI * p.t);
        });
      }

      /* depth fade — labels on the far side recede instead of cluttering */
      camera.getWorldDirection(camDir);
      sprites.forEach(function (o) {
        var wp = o.s.getWorldPosition(new THREE.Vector3()).normalize();
        var facing = -wp.dot(camDir);               // 1 = front, -1 = back
        var k = (facing + 1) / 2;
        /* higher floor and gentler falloff than before — the back of the sphere
           should recede, not disappear */
        o.m.opacity = o.base * (0.16 + Math.pow(k, 1.7) * 0.84);
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!raf && !destroyed) { clock.getDelta(); raf = requestAnimationFrame(frame); } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    /* render only while on screen */
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !paused) start(); else stop();
      }, { rootMargin: '120px' });
      io.observe(container);
    } else { start(); }

    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { size(); });
      ro.observe(container);
    } else { addEventListener('resize', size); }

    /* ---- entrance: drop in from above ------------------------------------
       Falls on the pivot, tilting as it settles, so you read the object as
       solid and three-dimensional before it starts its slow idle. */
    function entrance() {
      if (!GSAP_OK || REDUCED || opts.entrance === false) return;
      var d = opts.entranceDelay == null ? 0.28 : opts.entranceDelay;
      gsap.set(pivot.position, { y: R * 3.4 });
      gsap.set(pivot.rotation, { x: -0.62, z: 0.14 });
      gsap.to(pivot.position, { y: 0, duration: 1.65, ease: 'power3.out', delay: d });
      gsap.to(pivot.rotation, { x: 0, z: 0, duration: 2.1, ease: 'power3.out', delay: d });
    }

    function reveal() {
      size();
      entrance();
      renderer.render(scene, camera);
      canvas.style.opacity = '1';
      if (opts.onReady) opts.onReady({ fallback: false });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reveal).catch(reveal);
    else reveal();

    start();
    if (REDUCED) { stop(); size(); renderer.render(scene, camera); }

    return {
      fallback: false,
      refresh: function () { size(); if (st) ScrollTrigger.refresh(); },
      pause: function (v) { paused = !!v; if (paused) stop(); else if (visible) start(); },
      destroy: function () {
        destroyed = true; stop();
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        if (st) st.kill();
        removeEventListener('pointermove', onMove);
        disposables.forEach(function (d) { if (d && d.dispose) d.dispose(); });
        renderer.dispose();
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  global.FinverseCurrencySphere = { mount: mount, version: VERSION };
})(window);
