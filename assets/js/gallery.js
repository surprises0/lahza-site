/* ==========================================================================
   LAHZA — design gallery: filters, count, full-screen live design viewer
   Reuses the real demo panels: a panel is moved into the viewer and back.
   ========================================================================== */
(function () {
  'use strict';

  var viewer = document.getElementById('designViewer');
  var grid = document.getElementById('galleryGrid');
  var bank = document.getElementById('demoBank');
  if (!viewer || !grid || !bank) return;

  var stage = document.getElementById('viewerStage');
  var titleEl = document.getElementById('viewerTitle');
  var posEl = document.getElementById('viewerPos');
  var useBtn = document.getElementById('viewerUse');
  var closeBtn = document.getElementById('viewerClose');
  var prevBtn = document.getElementById('viewerPrev');
  var nextBtn = document.getElementById('viewerNext');
  var countEl = document.getElementById('galleryCount');
  var filters = [].slice.call(document.querySelectorAll('.gfilter'));
  var cards = [].slice.call(grid.querySelectorAll('.design-card'));

  /* ---------------- full-screen design ---------------- */
  var fsBtn = document.getElementById('viewerFs');
  var sheet = viewer.querySelector('.viewer-sheet');
  function fsEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function fsOn() {
    return !!fsEl() || viewer.classList.contains('is-faux-fs');
  }
  function fsUI(on) {
    if (!fsBtn) return;
    fsBtn.classList.toggle('is-on', on);
    fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    fsBtn.setAttribute('aria-label', on ? 'اطلع من الشاشة الكبيرة' : 'شاشة كبيرة');
  }
  function enterFs() {
    var req = sheet.requestFullscreen || sheet.webkitRequestFullscreen;
    if (req) {
      try {
        var r = req.call(sheet);
        if (r && typeof r.catch === 'function') {
          r.catch(function () { viewer.classList.add('is-faux-fs'); fsUI(true); });
        }
        fsUI(true);
        return;
      } catch (e) {}
    }
    viewer.classList.add('is-faux-fs');
    fsUI(true);
  }
  function exitFs() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (fsEl() && ex) { try { ex.call(document); } catch (e) {} }
    viewer.classList.remove('is-faux-fs');
    fsUI(false);
  }
  if (fsBtn) {
    fsBtn.addEventListener('click', function () {
      if (fsOn()) exitFs(); else enterFs();
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () { fsUI(fsOn()); });
    });
  }

  /* ---------------- poster carries the gift name ---------------- */
  cards.forEach(function (card) {
    var poster = card.querySelector('.design-poster');
    var h3 = card.querySelector('.design-body h3, h3');
    if (!poster || !h3 || poster.contains(h3)) return;
    h3.classList.add('design-name');
    poster.appendChild(h3);
  });

  var current = null;      // card element open in the viewer
  var anchor = null;       // comment node marking the panel's home
  var lastFocus = null;
  var filter = 'all';

  function num(n) {
    try { return window.LAHZA_I18N ? window.LAHZA_I18N.num(n) : String(n); }
    catch (e) { return String(n); }
  }
  function isEn() {
    try { return window.LAHZA_I18N && window.LAHZA_I18N.lang() === 'en'; }
    catch (e) { return false; }
  }
  function visibleCards() {
    return cards.filter(function (c) { return !c.hidden; });
  }

  /* ---------------- count + filters ---------------- */
  function renderCount() {
    if (!countEl) return;
    var n = visibleCards().length;
    var total = cards.length;
    var word = n === 1 ? 'تصميم' : 'تصميمات';
    if (filter === 'all') {
      countEl.innerHTML = '<b>' + num(n) + '</b> <span>' + word + '</span>';
    } else {
      countEl.innerHTML = '<b>' + num(n) + '</b> <span>من</span> <b>' + num(total) + '</b> <span>' + word + '</span>';
    }
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filter = btn.dataset.filter || 'all';
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      cards.forEach(function (card) {
        var tags = (card.dataset.tags || '').split(/\s+/);
        card.hidden = !(filter === 'all' || tags.indexOf(filter) > -1);
      });
      renderCount();
    });
  });

  /* ---------------- open / close ---------------- */
  function panelFor(card) {
    return bank.querySelector('#panel-' + card.dataset.design);
  }

  var frameEl = null;

  function open(card, fromKeyboard) {
    if (!card) return;
    var isFrame = !!card.dataset.frame;
    var panel = isFrame ? null : panelFor(card);
    if (!isFrame && !panel) return;
    if (current) close(true);

    if (isFrame) {
      frameEl = document.createElement('iframe');
      frameEl.className = 'viewer-frame';
      frameEl.src = card.dataset.frame;
      frameEl.title = card.querySelector('h3') ? card.querySelector('h3').textContent : 'design';
      frameEl.setAttribute('allow', 'autoplay; fullscreen');
      stage.classList.add('is-frame');
      stage.appendChild(frameEl);
    }

    lastFocus = fromKeyboard ? document.activeElement : card.querySelector('[data-open]');
    if (!isFrame) {
      anchor = document.createComment('panel-home');
      panel.parentNode.insertBefore(anchor, panel);
      panel.hidden = false;
      panel.removeAttribute('hidden');
      stage.appendChild(panel);
      panel.classList.add('is-in-viewer');
    }

    titleEl.textContent = card.querySelector('h3') ? card.querySelector('h3').textContent : '';
    if (useBtn) {
      useBtn.textContent = isFrame ? 'اعمل طلب زي ده' : 'اعمل طلب بالتصميم ده';
      useBtn.dataset.mode = isFrame ? 'frame' : 'design';
    }
    current = card;
    viewer.hidden = false;
    document.body.classList.add('viewer-open');
    document.body.classList.add('is-locked');
    updatePos();
    if (closeBtn) closeBtn.focus();
    document.dispatchEvent(new CustomEvent('lahza:viewer', { detail: { open: true, design: card.dataset.design } }));
  }

  function close(silent) {
    if (!current) return;
    if (typeof fsOn === 'function' && fsOn()) exitFs();
    if (frameEl) {
      frameEl.src = 'about:blank';
      if (frameEl.parentNode) frameEl.parentNode.removeChild(frameEl);
      frameEl = null;
      stage.classList.remove('is-frame');
    }
    var panel = stage.querySelector('.demo-panel');
    if (panel && anchor && anchor.parentNode) {
      panel.classList.remove('is-in-viewer');
      panel.setAttribute('hidden', '');
      anchor.parentNode.insertBefore(panel, anchor);
      anchor.parentNode.removeChild(anchor);
    }
    anchor = null;
    viewer.hidden = true;
    document.body.classList.remove('viewer-open');
    document.body.classList.remove('is-locked');
    var back = current;
    current = null;
    if (!silent && lastFocus && document.contains(lastFocus)) {
      try { lastFocus.focus(); } catch (e) {}
    } else if (!silent && back) {
      var b = back.querySelector('[data-open]');
      if (b) { try { b.focus(); } catch (e) {} }
    }
    document.dispatchEvent(new CustomEvent('lahza:viewer', { detail: { open: false } }));
  }

  function updatePos() {
    if (!posEl || !current) return;
    var list = visibleCards();
    var i = list.indexOf(current);
    if (i < 0) list = cards, i = cards.indexOf(current);
    posEl.textContent = num(i + 1) + ' من ' + num(list.length);
    if (prevBtn) prevBtn.disabled = list.length < 2;
    if (nextBtn) nextBtn.disabled = list.length < 2;
  }

  function step(dir) {
    if (!current) return;
    var list = visibleCards();
    if (!list.length) list = cards;
    var i = list.indexOf(current);
    if (i < 0) i = 0;
    var next = list[(i + dir + list.length) % list.length];
    open(next, true);
  }

  /* ---------------- wire cards (and any [data-open] elsewhere on the page) ---------------- */
  document.addEventListener('click', function (e) {
    /* tapping anywhere on a card starts the show; controls keep their own job */
    var cardHit = e.target.closest('.design-card');
    if (cardHit && !e.target.closest('a, button, input, select, textarea, [data-use], [data-use-occasion]')) {
      e.preventDefault();
      open(cardHit, false);
      return;
    }
    var openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      var key = openBtn.dataset.open;
      var card = openBtn.closest('.design-card') ||
        grid.querySelector('.design-card[data-design="' + key + '"]');
      if (card) { e.preventDefault(); open(card, false); }
      return;
    }
    var useEl = e.target.closest('.design-card [data-use], .design-card [data-use-occasion]');
    if (useEl) {
      applyToBuilder(useEl.closest('.design-card'), useEl);
    }
  });

  function applyToBuilder(card, btn) {
    if (!card) return;
    var exp = btn.dataset.use;
    var occ = btn.dataset.useOccasion;
    try {
      if (exp) {
        var radio = document.querySelector('input[name="experience"][value="' + exp + '"]');
        if (radio) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
      }
      if (occ) {
        var oradio = document.querySelector('input[name="occasion"][value="' + occ + '"]');
        if (oradio) { oradio.checked = true; oradio.dispatchEvent(new Event('change', { bubbles: true })); }
      }
    } catch (e) {}
    var builder = document.getElementById('builder');
    if (builder) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(builder);
      else builder.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    if (window.LAHZA_TOAST) {
      window.LAHZA_TOAST(exp ? 'اخترنا لك شكل التجربة في صانع المفاجآت.' : 'اخترنا لك المناسبة في صانع المفاجآت.');
    }
  }

  /* ---------------- viewer controls ---------------- */
  if (closeBtn) closeBtn.addEventListener('click', function () { close(false); });
  viewer.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-viewer-close')) close(false);
  });
  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
  if (useBtn) useBtn.addEventListener('click', function () {
    var card = current;
    if (!card) return;
    var btn = card.querySelector('[data-use], [data-use-occasion]');
    var framed = !!card.dataset.frame;
    close(true);
    if (btn) applyToBuilder(card, btn);
    else if (framed) {
      var builder = document.getElementById('builder');
      if (builder) { if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(builder); else builder.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!current) return;
    if (e.key === 'Escape') { e.preventDefault(); if (fsOn()) { exitFs(); } else { close(false); } }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'Tab') {
      var f = viewer.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* re-render count/pos when the language flips */
  document.addEventListener('lahza:lang', function () {
    renderCount();
    if (current) updatePos();
  });

  renderCount();

  window.LAHZA_GALLERY = {
    open: function (key) {
      var card = grid.querySelector('.design-card[data-design="' + key + '"]');
      if (card) open(card, false);
    },
    close: function () { close(false); },
    filter: function (f) {
      var b = filters.filter(function (x) { return x.dataset.filter === f; })[0];
      if (b) b.click();
    }
  };
})();
