/* LAHZA — واجهة الموقع: التنقل، الظهور، الأسئلة، تبويبات النماذج، استوديو QR */
(function () {
  'use strict';
  var CFG = window.LAHZA_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- one scroll pass: all reads, then all writes ---------------- */
  var S = (function () {
    var subs = [], ticking = false;
    function frame() {
      ticking = false;
      var writers = [];
      for (var i = 0; i < subs.length; i++) {
        var w = subs[i]();
        if (w) writers.push(w);
      }
      for (var j = 0; j < writers.length; j++) writers[j]();
    }
    function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    return { add: function (fn) { subs.push(fn); }, kick: kick };
  })();
  window.LAHZA_SCROLL = S;

  /* ---------------- toast ---------------- */
  var toastEl = $('#toast'), toastTimer = null;
  window.LAHZA_TOAST = function (msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 4200);
  };

  /* ---------------- header on scroll ---------------- */
  var header = $('#siteHeader');
  var toTopEl = $('#toTop');
  var wasScrolled = null, wasToTop = null;
  S.add(function () {
    var y = window.scrollY;
    var sc = y > 12, tt = y < 500;
    return function () {
      if (header && sc !== wasScrolled) { wasScrolled = sc; header.classList.toggle('is-scrolled', sc); }
      if (toTopEl && tt !== wasToTop) { wasToTop = tt; toTopEl.hidden = tt; }
    };
  });
  S.kick();

  /* ---------------- icon rail scroll spy ---------------- */
  var railLinks = $$('.icon-rail .rail-link');
  var railSections = railLinks.map(function (a) {
    return document.getElementById((a.getAttribute('href') || '').replace('#', ''));
  }).filter(Boolean);
  function railSetActive(id) {
    railLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  /* header height is cached: reading offsetHeight on every scroll frame forces layout */
  var headerH = header ? header.offsetHeight : 110;
  window.addEventListener('resize', function () { headerH = header ? header.offsetHeight : 110; });
  var lastSpyId = null;
  /* section offsets are measured once and cached: reading eight rects on every
     scroll frame forced a full layout pass each time (105ms of blocking on a 4x phone) */
  var secTops = [];
  function measureSections() {
    var y = window.scrollY;
    secTops = railSections.map(function (sec) {
      var r = sec.getBoundingClientRect();
      return { id: sec.id, top: r.top + y };
    });
  }
  function railBest() {
    if (!secTops.length) return null;
    var y = window.scrollY + headerH;
    var best = secTops[0].id;
    for (var i = 0; i < secTops.length; i++) {
      if (secTops[i].top <= y) best = secTops[i].id;
    }
    return best;
  }
  measureSections();
  window.addEventListener('load', measureSections);
  window.addEventListener('resize', measureSections);
  /* re-measure once the page has settled: a ResizeObserver here fired on every lazy image
     load during a scroll and forced a layout each time */
  var measureTimer = null;
  function measureLater() {
    clearTimeout(measureTimer);
    measureTimer = setTimeout(measureSections, 320);
  }
  window.addEventListener('scroll', measureLater, { passive: true });
  window.addEventListener('resize', measureLater);
  S.add(function () {
    var id = railBest();
    if (!id || id === lastSpyId) return null;
    lastSpyId = id;
    return function () { railSetActive(id); };
  });
  railLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      railSetActive((a.getAttribute('href') || '').replace('#', ''));
    });
  });
  S.kick();

  /* ---------------- mobile menu ---------------- */
  var menu = $('#mobileMenu'), toggle = $('#navToggle'), closeBtn = $('#mobileMenuClose');
  var lastFocus = null;
  function openMenu() {
    if (!menu) return;
    lastFocus = document.activeElement;
    menu.hidden = false;
    requestAnimationFrame(function () { menu.classList.add('is-open'); });
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'إغلاق القائمة');
    document.body.classList.add('is-locked');
    if (closeBtn) closeBtn.focus();
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'فتح القائمة');
    document.body.classList.remove('is-locked');
    setTimeout(function () { menu.hidden = true; }, reduceMotion ? 0 : 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (toggle) toggle.addEventListener('click', function () {
    if (toggle.getAttribute('aria-expanded') === 'true') closeMenu(); else openMenu();
  });
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  if (menu) {
    menu.addEventListener('click', function (e) {
      if (e.target === menu) closeMenu();
      if (e.target.closest('a')) closeMenu();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu && !menu.hidden) closeMenu();
  });

  /* ---------------- reveal on scroll ---------------- */
  var revealEls = $$('.reveal');
  /* a section can put ten reveals on screen in one callback: spread the class writes
     over frames so no single frame restyles a whole section at once */
  var revealQueue = [], revealTicking = false;
  function revealFlush() {
    var n = 0;
    while (revealQueue.length && n < 2) { revealQueue.shift().classList.add('is-in'); n++; }
    if (revealQueue.length) requestAnimationFrame(revealFlush);
    else revealTicking = false;
  }
  function revealPush(el) {
    revealQueue.push(el);
    if (!revealTicking) { revealTicking = true; requestAnimationFrame(revealFlush); }
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          io.unobserve(entry.target);
          revealPush(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- FAQ accordion ---------------- */
  $$('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.hidden = open;
    });
  });

  /* ---------------- back to top ---------------- */
  var toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', function () {
    if (window.LAHZA_GLIDE_TOP) window.LAHZA_GLIDE_TOP();
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  /* never float over the builder's action row */
  var builderSection = document.getElementById('builder');
  if (builderSection && toTop && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { toTop.classList.toggle('is-suppressed', e.isIntersecting); });
    }, { threshold: 0.08 }).observe(builderSection);
  }

  /* ---------------- year + contact + social ---------------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  (function fillContact() {
    var contact = $('#footerContact');
    var waLink = $('#footerWhatsapp');
    var socialWrap = $('#footerSocial');
    var number = (CFG.whatsappNumber || '').replace(/[^0-9]/g, '');
    var parts = [];
    if (number) {
      parts.push('واتساب: ' + (CFG.whatsappDisplay || ('+' + number)));
      if (waLink) {
        waLink.href = 'https://wa.me/' + number;
        waLink.target = '_blank';
        waLink.rel = 'noopener';
        waLink.textContent = 'اطلب على واتساب';
      }
    } else if (waLink) {
      waLink.href = '#builder';
      waLink.textContent = 'ابدأ من صانع المفاجآت';
    }
    if (CFG.contactEmail) parts.push('إيميل: ' + CFG.contactEmail);
    if (CFG.contactNote) parts.push(CFG.contactNote);
    if (contact) contact.textContent = parts.length ? parts.join(' · ') : 'بيانات التواصل هتظهر هنا أول ما تتضاف في الإعدادات.';
    if (socialWrap) {
      socialWrap.innerHTML = '';
      var names = { instagram: 'إنستجرام', tiktok: 'تيك توك', facebook: 'فيسبوك', whatsapp: 'واتساب' };
      Object.keys(names).forEach(function (key) {
        var url = CFG.social && CFG.social[key];
        if (!url) return;
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = names[key];
        socialWrap.appendChild(a);
      });
    }
  })();

  /* ---------------- sections from config ---------------- */
  var testi = $('#testimonials');
  if (testi) testi.hidden = !CFG.showTestimonials;
  var pricing = $('#pricing');
  if (pricing) pricing.hidden = !CFG.showPricing;

  /* ---------------- demo tabs ---------------- */
  var tabs = $$('.demo-tab');
  function activateTab(name, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      if (on && focus) t.focus();
      var panel = document.getElementById('panel-' + t.dataset.tab);
      if (panel) panel.hidden = !on;
    });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { activateTab(tab.dataset.tab); });
    tab.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(tab), next = null;
      if (e.key === 'ArrowLeft') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowRight') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (next) { e.preventDefault(); activateTab(next.dataset.tab, true); }
    });
  });
  $$('[data-demo]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.dataset.demo;
      if (name === 'qr') {
        var q = document.getElementById('qr');
        if (q) { if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(q); else q.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
        return;
      }
      if (window.LAHZA_GALLERY) { window.LAHZA_GALLERY.open(name); return; }
      var g = document.getElementById('gallery');
      if (g) { if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(g); else g.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });
  });

  /* ---------------- category cards → builder ---------------- */
  var catMap = {
    love: { occasion: 'حب ورومانسية', experience: 'رسالة' },
    birthday: { occasion: 'عيد ميلاد', experience: 'صندوق هدية' },
    anniversary: { occasion: 'ذكرى سنوية', experience: 'Timeline' },
    apology: { occasion: 'اعتذار ومصالحة', experience: 'ظرف سري' },
    graduation: { occasion: 'تخرج ونجاح', experience: 'رسالة' },
    friendship: { occasion: 'صداقة وذكريات', experience: 'ألبوم ذكريات' },
    anytime: { occasion: 'مناسبة أخرى', experience: 'ظرف سري' }
  };
  $$('[data-cat-go]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var map = catMap[btn.dataset.catGo];
      if (map && window.LAHZA_BUILDER) window.LAHZA_BUILDER.preselect(map);
      var builder = document.getElementById('builder');
      if (builder) { if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(builder); else builder.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });
  });
  $$('.cat-card').forEach(function (card) {
    card.addEventListener('click', function () {
      var btn = card.querySelector('[data-cat-go]');
      if (btn) btn.click();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var btn = card.querySelector('[data-cat-go]');
        if (btn) btn.click();
      }
    });
  });

  /* ---------------- QR studio ---------------- */
  var canvas = $('#qrCanvas');
  var qrInput = $('#qrInput');
  var qrStatus = $('#qrStatus');
  var qrCurrentText = '';

  var qrLoading = false, qrQueue = null;
  function ensureQR(cb) {
    if (typeof window.qrcode === 'function') { cb(); return; }
    if (qrLoading) { qrQueue = cb; return; }
    qrLoading = true;
    var s = document.createElement('script');
    s.src = 'assets/js/qrcode-generator.js';
    s.onload = function () {
      qrLoading = false;
      var q = qrQueue; qrQueue = null;
      cb();
      if (q) q();
    };
    s.onerror = function () {
      qrLoading = false;
      if (qrStatus) qrStatus.textContent = 'مكتبة توليد الكود لم تتحمّل. جرّب تحديث الصفحة.';
    };
    document.head.appendChild(s);
  }
  function drawQR(text) {
    if (!canvas) return;
    if (typeof window.qrcode !== 'function') { ensureQR(function () { drawQR(text); }); return; }
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(text, 'Byte');
      qr.make();
      var count = qr.getModuleCount();
      var size = 260, quiet = 4;
      var cell = Math.floor(size / (count + quiet * 2));
      var offset = Math.floor((size - cell * count) / 2);
      canvas.width = size; canvas.height = size;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#541C35';
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
        }
      }
      qrCurrentText = text;
      if (qrStatus) qrStatus.textContent = 'الكود اتولد على جهازك من غير أي خدمة خارجية. ده نموذج بس مش لينك هدية منشور.';
    } catch (err) {
      if (qrStatus) qrStatus.textContent = 'النص طويل شوية على كود واحد. قصّره وجرّب تاني.';
    }
  }
  var qrBtn = $('#qrGenerate');
  if (qrBtn) qrBtn.addEventListener('click', function () {
    var text = (qrInput && qrInput.value.trim()) || 'LAHZA | لحظة';
    drawQR(text);
  });
  var qrDl = $('#qrDownload');
  if (qrDl) qrDl.addEventListener('click', function () {
    if (!qrCurrentText) { window.LAHZA_TOAST('ولّد الكود الأول وبعدها حمّله.'); return; }
    try {
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'lahza-qr-demo.png';
      document.body.appendChild(a); a.click(); a.remove();
      window.LAHZA_TOAST('اتحمّل الكود كصورة PNG.');
    } catch (err) {
      window.LAHZA_TOAST('المتصفح منع التحميل. دوس مطوّل على الكود واحفظه.');
    }
  });
  /* the QR library is only fetched once the QR section is close to the screen */
  var qrSection = document.getElementById('qr');
  if (canvas && qrSection && 'IntersectionObserver' in window) {
    var qrIo = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { qrIo.disconnect(); drawQR((qrInput && qrInput.value.trim()) || 'LAHZA | لحظة'); }
    }, { rootMargin: '400px 0px' });
    qrIo.observe(qrSection);
  } else if (canvas) {
    window.addEventListener('load', function () { drawQR((qrInput && qrInput.value.trim()) || 'LAHZA | لحظة'); });
  }
})();

/* ---------- phone performance: rest the endless animations off screen ---------- */
(function () {
  if (!('IntersectionObserver' in window)) return;
  function watch(el, cls, margin) {
    if (!el) return;
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle(cls, !entries[0].isIntersecting);
    }, { rootMargin: margin || '0px' }).observe(el);
  }
  watch(document.querySelector('.hero'), 'hero-away', '120px 0px');
  watch(document.getElementById('galleryGrid'), 'gallery-away', '240px 0px');
})();

/* ---------- calm anchor scrolling: a slow, eased glide with room to breathe ---------- */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var headerEl = document.getElementById('siteHeader');
  var rootEl = document.documentElement;
  var raf = null;
  /* breathing room under the fixed chrome: bar height + this gap */
  var GAP = 40;
  var chromeH = 150;
  function measureChrome() {
    if (!headerEl) return chromeH;
    var h = headerEl.getBoundingClientRect().height;
    /* the scrolled header state is a touch taller; land as if it already applied */
    if (!headerEl.classList.contains('is-scrolled')) h += 12;
    chromeH = Math.round(h);
    rootEl.style.setProperty('--chrome-h', chromeH + 'px');
    return chromeH;
  }
  measureChrome();
  window.addEventListener('resize', measureChrome);
  var wasScrolled = false;
  window.addEventListener('scroll', function () {
    var sc = headerEl && headerEl.classList.contains('is-scrolled');
    if (sc !== wasScrolled) { wasScrolled = sc; measureChrome(); }
  }, { passive: true });
  window.addEventListener('load', measureChrome);
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function maxTop() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function landingFor(target) {
    if (!target || target === document.body || target === document.documentElement) return 0;
    var off = measureChrome() + GAP;
    return Math.max(0, Math.min(maxTop(), Math.round(window.scrollY + target.getBoundingClientRect().top - off)));
  }
  function glideTo(target) {
    stop();
    var top = landingFor(target);
    var from = window.scrollY, dist = top - from;
    if (Math.abs(dist) < 4) return;
    if (reduce) { window.scrollTo(0, top); return; }   /* reduced motion: instant, still clear of the bar */
    /* longer jumps take longer, but never a dash and never a crawl */
    var dur = Math.min(1500, Math.max(800, 520 + Math.abs(dist) * 0.34));
    var t0 = performance.now();
    function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + dist * easeInOut(p));
      raf = p < 1 ? requestAnimationFrame(frame) : null;
    }
    raf = requestAnimationFrame(frame);
  }
  window.LAHZA_GLIDE = function (el) { setTimeout(function () { glideTo(el); }, 0); };
  window.LAHZA_GLIDE_TOP = function () { glideTo(document.body); };
  /* anchors are left to the browser's own smooth scroll: it is compositor-driven and
     costs no main-thread work per frame, unlike stepping window.scrollTo ourselves */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = (a.getAttribute('href') || '').slice(1);
    if (!id || !document.getElementById(id)) return;
    if (reduce) return;                     /* reduced motion: the browser jumps instantly */
    /* the page's own smooth scroll handles the jump; only the URL needs updating */
    try { if (history.replaceState) history.replaceState(null, '', '#' + id); } catch (err) {}
  }, false);
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, stop, { passive: true });
  });
  /* hash on load, including a reload on #section */
  if (location.hash && location.hash.length > 1) {
    var t0el = document.getElementById(location.hash.slice(1));
    if (t0el) setTimeout(function () { window.scrollTo({ top: landingFor(t0el), behavior: 'instant' }); }, 60);
  }
})();
