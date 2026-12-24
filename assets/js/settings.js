/* LAHZA — الإعدادات: المظهر واللغة، وزر واتساب العائم */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var html = document.documentElement;
  var KEY_T = 'lahza.theme', KEY_L = 'lahza.lang';

  /* ---------------- theme ---------------- */
  function currentTheme() { return html.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function applyTheme(theme, save) {
    var t = theme === 'light' ? 'light' : 'dark';
    html.setAttribute('data-theme', t);
    $$('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
    if (save) { try { localStorage.setItem(KEY_T, t); } catch (e) {} }
  }

  /* ---------------- language ---------------- */
  function applyLang(lang, save) {
    var l = lang === 'en' ? 'en' : 'ar';
    if (window.LAHZA_I18N) window.LAHZA_I18N.setLang(l, { silent: !save });
    $$('[data-lang-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang-set') === l));
    });
    if (save) { try { localStorage.setItem(KEY_L, l); } catch (e) {} }
  }
  function currentLang() { return html.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }

  /* ---------------- panel ---------------- */
  var panel = $('#settingsPanel');
  var openBtn = $('#settingsOpen');
  var closeBtn = $('#settingsClose');
  var scrim = $('#settingsScrim');
  var lastFocus = null;

  function openPanel() {
    if (!panel) return;
    lastFocus = document.activeElement;
    panel.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('is-open'); });
    if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    if (closeBtn) closeBtn.focus();
  }
  function closePanel() {
    if (!panel || panel.hidden) return;
    panel.classList.remove('is-open');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    setTimeout(function () { panel.hidden = true; }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    else if (openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener('click', function () {
    if (panel && panel.hidden) openPanel(); else closePanel();
  });
  if (closeBtn) closeBtn.addEventListener('click', closePanel);
  if (scrim) scrim.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel && !panel.hidden) closePanel();
  });
  $$('[data-theme-set]').forEach(function (b) {
    b.addEventListener('click', function () { applyTheme(b.getAttribute('data-theme-set'), true); });
  });
  $$('[data-lang-set]').forEach(function (b) {
    b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang-set'), true); });
  });

  /* ---------------- floating whatsapp ---------------- */
  var fab = $('#waFab');
  if (fab) {
    fab.addEventListener('click', function (e) {
      var CFG = window.LAHZA_CONFIG || {};
      var number = (CFG.whatsappNumber || '').replace(/[^0-9]/g, '');
      if (number) {
        fab.setAttribute('href', 'https://wa.me/' + number);
        return;
      }
      e.preventDefault();
      var msg = window.LAHZA_T ? window.LAHZA_T('رقم واتساب لسه مش متضاف.') : 'رقم واتساب لسه مش متضاف.';
      if (window.LAHZA_TOAST) window.LAHZA_TOAST(msg);
      var builder = document.getElementById('builder');
      if (builder) { if (window.LAHZA_GLIDE) window.LAHZA_GLIDE(builder); else builder.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  }

  /* ---------------- hide the fab over interactive zones ---------------- */
  var zones = ['builder', 'demos', 'qr'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if (zones.length && 'IntersectionObserver' in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen.set(en.target, en.isIntersecting); });
      var any = false;
      seen.forEach(function (v) { if (v) { any = true; } });
      document.body.classList.toggle('builder-in-view', any);
    }, { threshold: 0.12 });
    zones.forEach(function (z) { io.observe(z); });
  }

  /* ---------------- init ---------------- */
  applyTheme(currentTheme(), false);
  applyLang(currentLang(), false);
  document.addEventListener('lahza:lang', function () {
    applyLang(currentLang(), false);
  });
  window.LAHZA_SETTINGS = { setTheme: applyTheme, setLang: applyLang, theme: currentTheme, lang: currentLang };
})();
