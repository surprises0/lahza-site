/* ==========================================================================
   LAHZA — motion: rail underline, card drift, hero burst, stagger, popovers,
   quick theme toggle. One passive scroll listener, rAF-gated, no layout reads
   inside the loop except cached rects.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- 2. rail underline + active lift ---------------- */
  var rail = document.getElementById('iconRail');
  if (rail) {
    var line = document.createElement('span');
    line.className = 'rail-underline';
    line.setAttribute('aria-hidden', 'true');
    rail.appendChild(line);
    var links = $$('.rail-link', rail);

    var placeLine = function (el) {
      if (!el) return;
      var r = rail.getBoundingClientRect();
      var b = el.getBoundingClientRect();
      var ico = el.querySelector('.rail-ico');
      var ib = ico ? ico.getBoundingClientRect() : null;
      var x = b.left - r.left + b.width / 2 - 11;
      line.style.transform = 'translateX(' + Math.round(x) + 'px)';
      if (ib) line.style.top = Math.round(ib.bottom - r.top + 3) + 'px';
      line.classList.add('is-on');
    };

    var lastActive = null, lineJobs = null;
    var readLine = function (active) {
      var r = rail.getBoundingClientRect();
      var b = active.getBoundingClientRect();
      var ico = active.querySelector('.rail-ico');
      var ib = ico ? ico.getBoundingClientRect() : null;
      return {
        x: Math.round(b.left - r.left + b.width / 2 - 11),
        top: ib ? Math.round(ib.bottom - r.top + 3) : null
      };
    };
    var syncActive = function () {
      var active = $('.rail-link.is-active', rail) || links[0];
      if (active === lastActive) return;
      lastActive = active;
      var pos = readLine(active);                       /* read first */
      links.forEach(function (l) { l.classList.toggle('is-active', l === active); });  /* then write */
      line.style.transform = 'translateX(' + pos.x + 'px)';
      if (pos.top !== null) line.style.top = pos.top + 'px';
      line.classList.add('is-on');
    };

    if (!reduce) {
      links.forEach(function (l) {
        l.addEventListener('mouseenter', function () { placeLine(l); });
        l.addEventListener('focus', function () { placeLine(l); });
      });
      rail.addEventListener('mouseleave', syncActive);
    }
    // the scroll-spy in app.js toggles .is-active; follow it
    var mo = new MutationObserver(function () { syncActive(); });
    links.forEach(function (l) { mo.observe(l, { attributes: true, attributeFilter: ['class'] }); });
    window.addEventListener('resize', syncActive, { passive: true });
    requestAnimationFrame(syncActive);
  }

  /* ---------------- 4. gallery images drift as the page scrolls ---------------- */
  var posters = $$('.design-poster img');
  if (posters.length && !reduce) {
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target);
      });
      kick();
    }, { rootMargin: '120px 0px' });
    posters.forEach(function (p) { io.observe(p); });

    var driftRead = function () {
      var vh = window.innerHeight;
      var jobs = [];
      visible.forEach(function (img) {
        var r = img.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return;   /* off screen: nothing to move */
        var mid = r.top + r.height / 2;
        var p = (mid - vh / 2) / vh;            // -0.5 .. 0.5-ish
        var y = Math.max(-10, Math.min(10, p * 18)).toFixed(1) + 'px';
        if (img.__drift !== y) { img.__drift = y; jobs.push([img, y]); }
      });
      if (!jobs.length) return null;
      return function () {
        for (var i = 0; i < jobs.length; i++) jobs[i][0].style.setProperty('--drift', jobs[i][1]);
      };
    };
    if (window.LAHZA_SCROLL) window.LAHZA_SCROLL.add(driftRead);
    else { var k = function () { var w = driftRead(); if (w) w(); }; window.addEventListener('scroll', k, { passive: true }); }
    if (window.LAHZA_SCROLL) window.LAHZA_SCROLL.kick();
  }

  /* ---------------- 3. the hero envelope throws light and hearts ---------------- */
  var heroPlay = $('.hero-play');
  if (heroPlay && !reduce) {
    var host = heroPlay.closest('.hero-card');
    var heartSvg = '<svg viewBox="0 0 24 24"><path d="M12 20.4s-7.4-4.6-7.4-9.6a4 4 0 0 1 7.4-2.2 4 4 0 0 1 7.4 2.2c0 5-7.4 9.6-7.4 9.6Z"/></svg>';
    var sparkSvg = '<svg viewBox="0 0 24 24"><path d="M12 3.6c.5 3.2 1.7 4.4 4.9 4.9-3.2.5-4.4 1.7-4.9 4.9-.5-3.2-1.7-4.4-4.9-4.9 3.2-.5 4.4-1.7 4.9-4.9Z"/></svg>';
    heroPlay.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var card = heroPlay.closest('.hero-card');
      if (card) card.classList.add('is-opening');
      if (!host || host.querySelector('.hero-burst')) return;
      var layer = document.createElement('div');
      layer.className = 'hero-burst';
      for (var i = 0; i < 9; i++) {
        var el = document.createElement('i');
        el.innerHTML = i % 3 === 0 ? sparkSvg : heartSvg;
        var angle = (-160 + i * 17) * Math.PI / 180;
        var dist = 60 + Math.random() * 70;
        el.style.setProperty('--bx', Math.round(Math.cos(angle) * dist) + 'px');
        el.style.setProperty('--by', Math.round(Math.sin(angle) * dist - 20) + 'px');
        el.style.setProperty('--bs', (0.7 + Math.random() * 0.9).toFixed(2));
        el.style.setProperty('--br', Math.round(-40 + Math.random() * 80) + 'deg');
        el.style.animationDelay = (i * 28) + 'ms';
        el.style.width = el.style.height = (8 + Math.round(Math.random() * 6)) + 'px';
        layer.appendChild(el);
      }
      host.appendChild(layer);
      setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1500);
      setTimeout(function () {
        if (card) card.classList.remove('is-opening');
        if (window.LAHZA_GALLERY) window.LAHZA_GALLERY.open('envelope');
      }, 950);
    }, true);
  }

  /* ---------------- 8. stagger the reveals inside each section ---------------- */
  if (!reduce) {
    $$('.section').forEach(function (sec) {
      $$('.reveal', sec).forEach(function (el, i) {
        if (!el.style.getPropertyValue('--d')) {
          el.style.setProperty('--d', Math.min(i * 70, 280) + 'ms');
        }
      });
    });
  }

  /* ---------------- 9. "copied" out of the button itself ---------------- */
  window.LAHZA_POP = function (anchor, text) {
    if (!anchor) return;
    var host = anchor;
    var cs = getComputedStyle(host);
    if (cs.position === 'static') host.style.position = 'relative';
    var old = host.querySelector('.pop');
    if (old) old.parentNode.removeChild(old);
    var pop = document.createElement('span');
    pop.className = 'pop';
    pop.textContent = text || 'تم النسخ';
    host.appendChild(pop);
    setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 1400);
  };

  /* ---------------- 7. quick theme toggle (sun ↔ moon) ---------------- */
  var themeBtn = document.getElementById('themeQuick');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      if (window.LAHZA_SETTINGS && window.LAHZA_SETTINGS.setTheme) {
        window.LAHZA_SETTINGS.setTheme(now, true);
      } else {
        document.documentElement.setAttribute('data-theme', now);
        try { localStorage.setItem('lahza.theme', now); } catch (e) {}
      }
      themeBtn.setAttribute('aria-pressed', now === 'dark' ? 'true' : 'false');
    });
    themeBtn.setAttribute('aria-pressed', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
  }

  /* ---------------- 5. leave the page softly ---------------- */
  if (!reduce) {
    document.body.classList.add('page-enter');
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download')) return;
      if (/^(mailto|tel|https?:)/i.test(href)) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      document.body.classList.add('page-leaving');
    }, true);
  }
})();
