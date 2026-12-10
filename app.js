(function(){
'use strict';
var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
var FINE    = matchMedia('(hover: hover) and (pointer: fine)').matches;
var GSAP_OK = typeof gsap !== 'undefined';
var ST_OK   = GSAP_OK && typeof ScrollTrigger !== 'undefined';
if (ST_OK) gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
if (!REDUCED && typeof Lenis !== 'undefined') {
  var lenis = new Lenis({ lerp: 0.1 });
  var raf = function(t){ lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  if (ST_OK) lenis.on('scroll', ScrollTrigger.update);
  /* :not(.cta) — the demo buttons open the booking modal instead of scrolling.
     Their href="#demo" stays as the no-JS fallback. */
  document.querySelectorAll('a[href^="#"]:not(.cta)').forEach(function(a){
    a.addEventListener('click', function(e){
      var t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -(74 + 24) }); }
    });
  });
}

/* ---------- keep ScrollTrigger honest ----------
   Lazy images below the fold change layout after the triggers cache their
   start/end values. Without a refresh every position downstream is stale. */
var refreshT;
function stRefresh(){
  if (!ST_OK) return;
  clearTimeout(refreshT);
  refreshT = setTimeout(function(){ ScrollTrigger.refresh(); }, 160);
}
addEventListener('load', stRefresh);
document.querySelectorAll('img[loading="lazy"]').forEach(function(im){
  if (im.complete) return;
  im.addEventListener('load', stRefresh);
  im.addEventListener('error', stRefresh);
});

/* ---------- uptime strip (vanilla — must render even if the CDN dies) ---------- */
(function(){
  var up = document.getElementById('upBars');
  if (!up) return;
  var h = '';
  for (var i = 0; i < 90; i++) {
    /* one degraded day, 72 days back — matches the "last incident" label */
    var warn = (i === 18);
    h += '<span class="up__b' + (warn ? ' is-warn' : '') + '" style="height:' + (warn ? 56 : 100) + '%"></span>';
  }
  up.innerHTML = h;
})();

/* ---------- base-layer scroll reveals ---------- */
if (ST_OK && !REDUCED) {
  document.querySelectorAll('[data-reveal]').forEach(function(el){
    gsap.from(el, { y: 30, opacity: 0, duration: 0.85, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });
  /* homepage-only — guarded so pages without the uptime strip stay warning-free */
  if (document.querySelector('.up')) {
    gsap.from('.up__b', { scaleY: 0, transformOrigin: 'bottom', duration: 0.5, ease: 'power3.out',
      stagger: 0.007, scrollTrigger: { trigger: '.up', start: 'top 82%', once: true } });
  }
}

/* ---------- metric count-up (plays once, never loops — the hero owns the loop) ---------- */
if (ST_OK && !REDUCED) {
  document.querySelectorAll('[data-count]').forEach(function(el){
    var end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0),
        pre = el.dataset.pre || '', suf = el.dataset.suf || '', o = { v: 0 };
    el.textContent = pre + (0).toFixed(dec) + suf;
    gsap.to(o, { v: end, duration: 1.7, ease: 'power3.out',
      onUpdate: function(){ el.textContent = pre + o.v.toFixed(dec) + suf; },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
}

/* ---------- nav stuck state (no scroll listener) ---------- */
var sent = document.getElementById('top-sentinel'), nav = document.getElementById('nav');
if (sent && nav && 'IntersectionObserver' in window) {
  new IntersectionObserver(function(e){
    nav.classList.toggle('is-stuck', !e[0].isIntersecting);
  }, { rootMargin: '-40px 0px 0px 0px' }).observe(sent);
}

/* ---------- mobile menu ---------- */
(function(){
  var b = document.getElementById('burger'), m = document.getElementById('navMenu');
  if (!b || !m) return;
  function set(open){
    m.classList.toggle('is-open', open);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  b.addEventListener('click', function(){ set(!m.classList.contains('is-open')); });
  m.addEventListener('click', function(e){ if (e.target.closest('a')) set(false); });
  addEventListener('keydown', function(e){ if (e.key === 'Escape') set(false); });
  matchMedia('(min-width:901px)').addEventListener('change', function(e){ if (e.matches) set(false); });
})();

/* ---------- headline entrance ---------- */
function splitWords(el){
  var words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map(function(w){ return '<span class="w"><span class="wi">'+w+'</span></span>'; }).join(' ');
  return el.querySelectorAll('.wi');
}
if (GSAP_OK && !REDUCED) {
  var h = document.getElementById('heroH'), hw = [];
  if (h) {                                   /* the whole entrance is hero-only */
    h.querySelectorAll('.ln').forEach(function(l){
      hw = hw.concat(Array.prototype.slice.call(splitWords(l)));
    });
    gsap.from(hw, { yPercent: 112, duration: 1.05, ease: 'power4.out', stagger: 0.055, delay: 0.1 });
    gsap.from('.hero__sub, .hero__cta, .metrics li', { y: 22, opacity: 0, duration: 0.85, ease: 'power3.out', stagger: 0.06, delay: 0.42 });
    if (document.querySelector('.stage')) {
      gsap.from('.stage', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.62 });
    }
  }
}

/* ---------- hero loop ---------- */
(function heroLoop(){
  var co = document.getElementById('co'), po = document.getElementById('po');
  if (!co || !po) return;
  var num = document.getElementById('cardNum'), caret = document.getElementById('caret'),
      mk = document.getElementById('brandmk'), ds = document.getElementById('ds3'),
      dsBar = document.getElementById('dsBar'), done = document.getElementById('done'),
      pay = document.getElementById('payBtn'), seamG = document.getElementById('seamG'),
      expV = document.getElementById('expV'), cvcV = document.getElementById('cvcV'),
      rows = document.querySelectorAll('[data-ev]'), poRows = document.querySelectorAll('[data-po]'),
      idle = document.getElementById('evIdle');
  var CARD = '4242 4242 4242 4242';

  if (!GSAP_OK || REDUCED) {                 /* static composed frame — tells the whole story */
    co.style.opacity = '0'; co.style.pointerEvents = 'none';
    po.style.opacity = '1'; po.removeAttribute('aria-hidden');
    if (idle) idle.style.display = 'none';
    return;
  }

  gsap.set(rows, { opacity: 0, y: 6 });
  gsap.set(poRows, { opacity: 0, y: 8 });
  gsap.set([ds, done], { opacity: 0 });
  gsap.set(ds, { yPercent: 10 });
  gsap.set(done, { scale: 0.92 });
  gsap.set(po, { opacity: 0, y: 12 });
  gsap.set(mk, { opacity: 0 });
  gsap.set(dsBar, { scaleX: 0 });
  num.textContent = ''; expV.textContent = ''; cvcV.textContent = '';

  function sweep(tl, t){
    tl.fromTo(seamG, { yPercent: -120, opacity: 0 }, { yPercent: 430, opacity: 0.95, duration: 0.8, ease: 'power2.out' }, t)
      .to(seamG, { opacity: 0, duration: 0.3 }, t + 0.62);
  }
  function row(tl, i, t){
    tl.to(rows[i], { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, t);
  }

  var typ = { i: 0 };
  var tl = gsap.timeline({ repeat: -1 });

  /* beat 1 — idle */
  tl.to({}, { duration: 1.2 });
  sweep(tl, 1.15);

  /* beat 2 — entry */
  tl.to(typ, { i: CARD.length, duration: 1.45, ease: 'none',
      onUpdate: function(){ num.textContent = CARD.slice(0, Math.round(typ.i)); } }, 1.2);
  tl.to(idle, { opacity: 0, duration: 0.3, ease: 'power2.inOut' }, 1.62);
  row(tl, 0, 1.85);
  tl.to(mk, { opacity: 1, duration: 0.3, ease: 'power3.out' }, 2.62)
    .call(function(){ expV.textContent = '09 / 29'; }, null, 2.8)
    .call(function(){ cvcV.textContent = '•••'; }, null, 2.95)
    .set(caret, { autoAlpha: 0 }, 3.0);   /* autoAlpha, not opacity — the blink keyframes outrank inline opacity */

  /* beat 3 — authorize */
  tl.to(pay, { scale: 0.975, duration: 0.12, ease: 'power2.out' }, 3.05)
    .to(pay, { scale: 1, duration: 0.22, ease: 'power3.out' }, 3.17)
    .call(function(){ pay.textContent = 'Authorizing…'; }, null, 3.12)
    .to(ds, { opacity: 1, yPercent: 0, duration: 0.42, ease: 'power3.out' }, 3.2)
    .to(dsBar, { scaleX: 1, duration: 0.82, ease: 'power2.inOut' }, 3.34);
  row(tl, 1, 3.95);
  tl.to(ds, { opacity: 0, yPercent: -6, duration: 0.34, ease: 'power3.inOut' }, 4.14);

  /* beat 4 — success */
  tl.to(pay, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 4.22)
    .to(done, { opacity: 1, scale: 1, duration: 0.42, ease: 'power3.out' }, 4.32)
    .call(function(){ pay.textContent = 'Pay $1,249.00'; }, null, 4.5);
  row(tl, 2, 4.45);
  sweep(tl, 4.3);

  /* beat 5 — the turn: checkout becomes payout */
  tl.to(co, { opacity: 0, y: -14, duration: 0.5, ease: 'power3.inOut' }, 5.2)
    .to(po, { opacity: 1, y: 0, duration: 0.56, ease: 'power3.out' }, 5.42);
  sweep(tl, 5.3);
  row(tl, 3, 5.72);
  tl.to(poRows[0], { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, 6.05);
  row(tl, 4, 6.15);
  tl.to(poRows[1], { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, 6.55);
  row(tl, 5, 6.65);
  tl.to(poRows[2], { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, 7.05);
  row(tl, 6, 7.15);

  /* beat 6 — rest */
  tl.to({}, { duration: 1.5 }, 7.5);

  /* beat 7 — reset */
  tl.to(po, { opacity: 0, y: -10, duration: 0.5, ease: 'power3.inOut' }, 9.0)
    .to(rows, { opacity: 0, duration: 0.4, stagger: 0.015, ease: 'power2.inOut' }, 9.0)
    .set(poRows, { opacity: 0, y: 8 }, 9.55)
    .call(function(){ num.textContent = ''; expV.textContent = ''; cvcV.textContent = ''; }, null, 9.55)
    .set(idle, { opacity: 1 }, 9.55)
    .set(mk, { opacity: 0 }, 9.55)
    .set(done, { opacity: 0, scale: 0.92 }, 9.55)
    .set(pay, { opacity: 1 }, 9.55)
    .set(dsBar, { scaleX: 0 }, 9.55)
    .set(caret, { autoAlpha: 1 }, 9.55)
    .to(co, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 9.55)
    .to({}, { duration: 0.2 }, 9.8);

  tl.timeScale(0.68);   /* ~14.7s per cycle — the beats keep their rhythm, just calmer */
})();

/* ---------- FAQ accordion (vanilla — must work even if the CDN dies) ---------- */
(function(){
  var list = document.getElementById('faqList');
  if (!list) return;
  var items = [].slice.call(list.querySelectorAll('.faq__it'));
  function setH(it, open){
    var a = it.querySelector('.faq__a');
    a.style.height = open ? a.firstElementChild.offsetHeight + 'px' : '0px';
  }
  function close(it){
    it.classList.remove('is-open');
    it.querySelector('.faq__q').setAttribute('aria-expanded', 'false');
    setH(it, false);
  }
  items.forEach(function(it){
    var a = it.querySelector('.faq__a');
    if (!REDUCED) a.style.transition = 'height .42s cubic-bezier(.4,0,.2,1)';
    setH(it, it.classList.contains('is-open'));
    it.querySelector('.faq__q').addEventListener('click', function(){
      var opening = !it.classList.contains('is-open');
      items.forEach(close);
      if (opening) {
        it.classList.add('is-open');
        it.querySelector('.faq__q').setAttribute('aria-expanded', 'true');
        setH(it, true);
      }
      setTimeout(stRefresh, 460);   /* panel height changed — positions below it moved */
    });
  });
  addEventListener('resize', function(){
    items.forEach(function(it){ setH(it, it.classList.contains('is-open')); });
  });
})();

/* ---------- trust-centre scroll spy ---------- */
if (ST_OK && !REDUCED) {
  var dosNav = [].slice.call(document.querySelectorAll('.dos__i'));
  var dosPanels = [].slice.call(document.querySelectorAll('.dos__p'));
  /* onEnter/onEnterBack, not onToggle: the gaps between panels are dead zones where
     no trigger is active, and onToggle would leave the highlight stranded there. */
  var setDos = function(i){
    return function(){ dosNav.forEach(function(n, j){ n.classList.toggle('is-on', j === i); }); };
  };
  dosPanels.forEach(function(p, i){
    var on = setDos(i);
    ScrollTrigger.create({ trigger: p, start: 'top 50%', end: 'bottom 50%',
      onEnter: on, onEnterBack: on });
  });
  gsap.from('.off', { y: 20, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06,
    scrollTrigger: { trigger: '.offices', start: 'top 90%', once: true } });
}

/* ---------- hero currency sphere ----------
   Second WebGL context on the page. Both scenes render only while their own
   container intersects the viewport, so in practice they are never drawing at
   the same time — the hero is long gone before the platform cards arrive. */
(function(){
  var host = document.getElementById('heroSphere');
  if (!host || typeof FinverseCurrencySphere === 'undefined') return;
  try {
    FinverseCurrencySphere.mount({
      container: host,
      scrollTrigger: '.hero',
      ariaLabel: 'A slowly rotating sphere of currency codes representing the ' +
                 '135 currencies Finverse settles in.',
      onReady: stRefresh
    });
  } catch (e) { /* the hero must never die for a decoration */ }
})();

/* ---------- 3D platform cards ----------
   No `scrollTrigger` option: that mode needs a ~250vh host with a sticky child,
   which this two-column section is not. Static floating + pointer parallax.
   The component falls back to flat card faces without WebGL, so no blank box. */
(function(){
  var host = document.getElementById('platVisual');
  if (!host || typeof FinverseCards3D === 'undefined') return;
  try {
    var scene = FinverseCards3D.mount({
      container: host,
      /* its default display face is Plus Jakarta Sans, which this page does not
         load — without this the canvas text silently falls back to system-ui */
      fonts: {
        display: '"Space Grotesk", system-ui, sans-serif',
        body: '"Inter", system-ui, sans-serif',
        mono: '"JetBrains Mono", ui-monospace, monospace'
      },
      ariaLabel: 'Four floating payment cards showing collection, processing, ' +
                 'fraud protection and instant payout screens.',
      onReady: stRefresh          /* canvas sizing can shift the page height */
    });
    addEventListener('resize', function(){ scene.refresh && scene.refresh(); }, { passive: true });
  } catch (e) { /* never let the visual take the page down */ }
})();

/* ---------- magnetic CTAs ---------- */
if (GSAP_OK && FINE && !REDUCED) {
  document.querySelectorAll('[data-magnet]').forEach(function(el){
    var s = parseFloat(el.dataset.magnet) || 0.22;
    el.addEventListener('pointermove', function(e){
      var r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * s,
                    y: (e.clientY - r.top - r.height / 2) * s,
                    duration: 0.4, ease: 'power2.out' });
    });
    el.addEventListener('pointerleave', function(){
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'power3.out' });
    });
  });
}

/* ---------- book-a-demo modal ----------
   Injected once from here so all four pages share one definition. Vanilla on
   purpose: the booking form is the site's only conversion path and must survive
   a dead CDN. NOTE: submit is not wired to a backend — it shows the confirmation
   state locally. Point the form at a real endpoint before this goes live. */
(function(){
  var ctas = document.querySelectorAll('a.cta');
  if (!ctas.length || document.getElementById('demoModal')) return;

  var host = document.createElement('div');
  host.innerHTML =
  '<div class="mdl" id="demoModal" role="dialog" aria-modal="true" aria-labelledby="mdlTitle" hidden>' +
    '<div class="mdl__bd" data-close></div>' +
    '<div class="mdl__box">' +
      '<button class="mdl__x" type="button" data-close aria-label="Close">&#10005;</button>' +
      '<div class="mdl__form">' +
        '<p class="eyebrow">Book a demo</p>' +
        '<h2 class="mdl__t" id="mdlTitle">Pick a time that suits you.</h2>' +
        '<p class="mdl__s">Thirty minutes, in the sandbox, with your own payment rails connected. Tell us where to reach you.</p>' +
        '<form class="frm" id="demoForm" novalidate>' +
          '<div class="fg"><label for="dfName">Full name</label>' +
            '<input id="dfName" name="name" type="text" placeholder="Priya Raman" autocomplete="name" required></div>' +
          '<div class="fg"><label for="dfOrg">Organization name</label>' +
            '<input id="dfOrg" name="organization" type="text" placeholder="Atlas Goods Ltd." autocomplete="organization" required></div>' +
          '<div class="fg"><label for="dfEmail">Work email address</label>' +
            '<input id="dfEmail" name="email" type="email" placeholder="priya@atlasgoods.com" autocomplete="email" required></div>' +
          '<div class="fg"><label for="dfPhone">Phone number</label>' +
            '<input id="dfPhone" name="phone" type="tel" placeholder="+1 415 890 4320" autocomplete="tel" required></div>' +
          '<div class="frm__row">' +
            '<div class="fg"><label for="dfDate">Preferred date</label>' +
              '<input id="dfDate" name="date" type="date" required></div>' +
            '<div class="fg"><label for="dfTime">Preferred time</label>' +
              '<input id="dfTime" name="time" type="time" required></div>' +
          '</div>' +
          '<div class="mdl__sub">' +
            '<button class="cta" type="submit">' +
              '<span>Request this slot</span>' +
              '<span class="lock" aria-hidden="true">' +
                '<svg viewBox="0 0 9 15"><path d="M1.5 2 L7 7.5 L1.5 13"/></svg>' +
                '<svg viewBox="0 0 9 15"><path d="M1.5 2 L7 7.5 L1.5 13"/></svg>' +
                '<span class="lock__ln"></span></span>' +
            '</button>' +
          '</div>' +
        '</form>' +
        '<p class="mdl__note">A confirmation email will be sent from the <b>Finverse Payment</b> team to the address above to confirm your appointment. Sales hours are Mon&ndash;Fri, 8:00&ndash;20:00 local.</p>' +
      '</div>' +
      '<div class="mdl__ok" role="status">' +
        '<div class="mdl__tick" aria-hidden="true">&#10003;</div>' +
        '<p class="mdl__okt">Request received.</p>' +
        '<p class="mdl__okd">A confirmation email will be sent from the Finverse Payment team to <b data-echo></b> to confirm your appointment.</p>' +
      '</div>' +
    '</div>' +
  '</div>';
  var mdl = host.firstChild;
  document.body.appendChild(mdl);

  var box   = mdl.querySelector('.mdl__box'),
      form  = mdl.querySelector('#demoForm'),
      echo  = mdl.querySelector('[data-echo]'),
      dateI = mdl.querySelector('#dfDate'),
      root  = document.documentElement,
      opener = null;

  /* no past appointments */
  var t = new Date();
  dateI.min = t.getFullYear() + '-' +
              ('0' + (t.getMonth() + 1)).slice(-2) + '-' +
              ('0' + t.getDate()).slice(-2);

  function focusables(){
    return [].slice.call(box.querySelectorAll(
      'button:not([disabled]),input:not([disabled]),a[href]'))
      .filter(function(el){ return el.offsetParent !== null; });
  }

  function open(trigger){
    opener = trigger || null;
    /* hiding the scrollbar would shift the page left — hold the width */
    var sbw = window.innerWidth - root.clientWidth;
    if (sbw > 0) root.style.paddingRight = sbw + 'px';
    mdl.hidden = false;
    mdl.classList.add('is-open');
    root.classList.add('mdl-open');
    if (lenis) lenis.stop();
    /* the close button comes first in the DOM — start on the first real field */
    (mdl.querySelector('#dfName') || focusables()[0]).focus();
  }

  function close(){
    mdl.classList.remove('is-open');
    mdl.hidden = true;
    root.classList.remove('mdl-open');
    root.style.paddingRight = '';
    if (lenis) lenis.start();
    if (opener && opener.focus) opener.focus();
    opener = null;
    /* back to a blank form, so a second booking does not reopen on the receipt */
    if (mdl.classList.contains('is-done')) {
      mdl.classList.remove('is-done');
      form.reset();
    }
  }

  ctas.forEach(function(a){
    a.addEventListener('click', function(e){ e.preventDefault(); open(a); });
  });

  mdl.addEventListener('click', function(e){
    if (e.target.closest('[data-close]')) close();
  });

  addEventListener('keydown', function(e){
    if (!mdl.classList.contains('is-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables();
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    /* novalidate on the form, so ask the browser for the check explicitly —
       this keeps the native messages but lets us control when they appear */
    if (!form.checkValidity()) { form.reportValidity(); return; }
    echo.textContent = form.email.value;
    mdl.classList.add('is-done');
    box.scrollTop = 0;
    mdl.querySelector('.mdl__x').focus();   /* keep focus inside the dialog */
  });
})();

/* ---------- viewfinder cursor ---------- */
if (GSAP_OK && FINE && !REDUCED) {
  var vf = document.getElementById('vf'), vfl = document.getElementById('vfl');
  var c = { x: -60, y: -60, w: 22, h: 22 }, t = { x: -60, y: -60, w: 22, h: 22 }, lock = null;
  document.documentElement.classList.add('vf-on');

  addEventListener('pointermove', function(e){
    vf.style.opacity = vf.classList.contains('is-soft') ? '' : '1';
    if (lock) return;
    t.x = e.clientX - 11; t.y = e.clientY - 11; t.w = 22; t.h = 22;
  }, { passive: true });
  addEventListener('pointerleave', function(){ vf.style.opacity = '0'; });

  document.querySelectorAll('[data-vf]').forEach(function(el){
    el.addEventListener('pointerenter', function(){
      lock = el;
      vfl.textContent = el.dataset.vf; vfl.style.opacity = '1';
    });
    el.addEventListener('pointerleave', function(){
      lock = null; vfl.style.opacity = '0';
    });
  });

  var stage = document.getElementById('stage');
  if (stage) {
    stage.addEventListener('pointerenter', function(){ vf.classList.add('is-soft'); vf.style.opacity = ''; });
    stage.addEventListener('pointerleave', function(){ vf.classList.remove('is-soft'); vf.style.opacity = '1'; });
  }

  gsap.ticker.add(function(){
    if (lock) {                                  /* re-measure each frame — magnets move */
      var b = lock.getBoundingClientRect();
      t.x = b.left - 7; t.y = b.top - 7; t.w = b.width + 14; t.h = b.height + 14;
    }
    c.x += (t.x - c.x) * 0.2; c.y += (t.y - c.y) * 0.2;
    c.w += (t.w - c.w) * 0.2; c.h += (t.h - c.h) * 0.2;
    vf.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)';
    vf.style.width = c.w.toFixed(1) + 'px';
    vf.style.height = c.h.toFixed(1) + 'px';
  });
}
})();
