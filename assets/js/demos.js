/* LAHZA — النماذج التفاعلية: الظرف، الصندوق، الرسالة، الذكريات، العد التنازلي */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------- envelope ---------------- */
  var env = $('#envDemo');
  function envSet(open) {
    if (!env) return;
    env.dataset.open = open ? 'true' : 'false';
    var btn = $('#envOpenBtn2');
    if (btn) btn.textContent = open ? 'اقفل الظرف' : 'افتح الظرف';
  }
  if (env) {
    env.addEventListener('click', function () { envSet(env.dataset.open !== 'true'); });
    env.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); envSet(env.dataset.open !== 'true'); }
    });
  }
  var envOpen = $('#envOpenBtn2');
  if (envOpen) envOpen.addEventListener('click', function () { envSet(env.dataset.open !== 'true'); });
  var envReset = $('#envReset');
  if (envReset) envReset.addEventListener('click', function () { envSet(false); });

  /* ---------------- gift box ---------------- */
  var box = $('#boxDemo');
  function boxSet(open) {
    if (!box) return;
    box.dataset.open = open ? 'true' : 'false';
    var btn = $('#boxOpenBtn');
    if (btn) btn.textContent = open ? 'اقفل الصندوق' : 'افتح الصندوق';
  }
  if (box) {
    box.addEventListener('click', function () { boxSet(box.dataset.open !== 'true'); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boxSet(box.dataset.open !== 'true'); }
    });
  }
  var boxOpen = $('#boxOpenBtn');
  if (boxOpen) boxOpen.addEventListener('click', function () { boxSet(box.dataset.open !== 'true'); });
  var boxReset = $('#boxReset');
  if (boxReset) boxReset.addEventListener('click', function () { boxSet(false); });

  /* ---------------- letter ---------------- */
  var letter = $('#letterDemo');
  var letterPlay = $('#letterPlay');
  if (letterPlay && letter) letterPlay.addEventListener('click', function () {
    letter.classList.remove('is-playing');
    void letter.offsetWidth;
    letter.classList.add('is-playing');
  });
  var letterReset = $('#letterReset');
  if (letterReset && letter) letterReset.addEventListener('click', function () {
    letter.classList.remove('is-playing');
  });

  /* ---------------- memories ---------------- */
  var slides = $$('#memoryDemo .memory-slide');
  var dots = $$('#memoryDemo .dot');
  var memIndex = 0;
  function memShow(i) {
    if (!slides.length) return;
    memIndex = (i + slides.length) % slides.length;
    slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === memIndex); });
    dots.forEach(function (d, idx) {
      d.classList.toggle('is-active', idx === memIndex);
      d.setAttribute('aria-selected', String(idx === memIndex));
    });
  }
  var memPrev = $('#memPrev'), memNext = $('#memNext');
  if (memPrev) memPrev.addEventListener('click', function () { memShow(memIndex - 1); });
  if (memNext) memNext.addEventListener('click', function () { memShow(memIndex + 1); });
  dots.forEach(function (d) {
    d.addEventListener('click', function () { memShow(parseInt(d.dataset.dot, 10) || 0); });
  });
  var memReset = $('#memReset');
  if (memReset) memReset.addEventListener('click', function () { memShow(0); });

  /* ---------------- countdown ---------------- */
  var cd = $('#countdownDemo');
  var cdTimer = null;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function startCountdown() {
    if (!cd) return;
    var target = Date.now() + (2 * 24 * 60 * 60 + 3 * 60 * 60 + 17 * 60 + 40) * 1000;
    var cells = {
      d: cd.querySelector('[data-cd="d"]'),
      h: cd.querySelector('[data-cd="h"]'),
      m: cd.querySelector('[data-cd="m"]'),
      s: cd.querySelector('[data-cd="s"]')
    };
    function tick() {
      var left = Math.max(0, target - Date.now());
      var total = Math.floor(left / 1000);
      var d = Math.floor(total / 86400);
      var h = Math.floor((total % 86400) / 3600);
      var m = Math.floor((total % 3600) / 60);
      var s = total % 60;
      if (cells.d) cells.d.textContent = pad(d);
      if (cells.h) cells.h.textContent = pad(h);
      if (cells.m) cells.m.textContent = pad(m);
      if (cells.s) cells.s.textContent = pad(s);
      if (left <= 0 && cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    }
    if (cdTimer) clearInterval(cdTimer);
    tick();
    cdTimer = setInterval(tick, 1000);
  }
  startCountdown();
  var bdReset = $('#birthdayReset');
  if (bdReset) bdReset.addEventListener('click', function () {
    startCountdown();
    window.LAHZA_TOAST('العداد اتصفّر على موعد جديد بعد يومين.');
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) startCountdown();
  });
})();
