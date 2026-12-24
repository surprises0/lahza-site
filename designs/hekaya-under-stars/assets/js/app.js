/* ============================================================
   LAHZA — MEMORY JOURNEY · app
   يربط المشاهد والحركة والصوت والتفاعل مع بعض
   ============================================================ */

import { content, heartPhotos } from './content.js';
import { AmbientAudio } from './audio.js';
import { createPortal } from './portal.js';
import { createWorld } from './world.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lowPower =
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
  /Android.*(SM-A0|SM-J|Redmi 6|Redmi 7)/i.test(navigator.userAgent);

const state = {
  scene: 'loading',
  chapter: 0,
  starting: false,
  audio: new AmbientAudio(),
  portal: null,
  world: null,
  lbList: [],
  lbIndex: 0,
  hintShown: false,
  heartBuilt: false
};

/* ------------------------------------------------------------
   boot
------------------------------------------------------------ */
boot();

function boot() {
  fillStaticText();
  bindHud();
  bindOverlays();
  startPreload();
}

function fillStaticText() {
  const { opening, recipient, finale, timeline } = content;

  $('#portal-line1').textContent = opening.line1;
  $('#portal-line2').textContent = opening.line2;
  $('.btn-primary .btn-label').textContent = opening.cta;
  $('#portal-hint').textContent = opening.hint;
  $('#loader-note').textContent = content.loading.note;
  $('.recipient-for').textContent = recipient.prefix;

  // Arabic is cursive: animate whole words, never single letters
  const nameEl = $('#recipient-name');
  nameEl.innerHTML = recipient.name
    .split(' ')
    .map((w) => `<span class="ch">${w}</span>`)
    .join(' ');

  $('#finale-line').textContent = finale.line;
  $('#finale-from').textContent = finale.from
    .replace('{sender}', content.sender.name)
    .replace('{recipient}', recipient.name);
  $('#finale-tag').textContent = finale.tag;
  $('#restart').textContent = finale.restart;
  $('.tl-kicker').textContent = timeline.kicker;
  $('.tl-title').textContent = timeline.title;
  $('.tl-sub').textContent = timeline.sub;
  $('#to-finale .btn-label').textContent = timeline.cta;
  document.title = `${content.brand.ar} · ${content.brand.en} — ${content.recipient.name}`;
}

/* ------------------------------------------------------------
   preload
------------------------------------------------------------ */
function allImageSources() {
  const list = [];
  content.chapters.forEach((c) => {
    c.photos.forEach((p) => { list.push(p.card); list.push(p.full); });
    if (c.discovery && c.discovery.photo) list.push(c.discovery.photo.full);
  });
  content.timeline.items.forEach((it) => list.push(it.photo));
  return Array.from(new Set(list));
}

function loadImage(src, timeout = 8000) {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(src); } };
    img.onload = finish;
    img.onerror = finish;
    setTimeout(finish, timeout);
    img.src = src;
  });
}

async function startPreload() {
  const fill = $('#loader-fill');
  const note = $('#loader-note');
  const essentials = [];
  content.chapters.slice(0, 2).forEach((c) => c.photos.forEach((p) => essentials.push(p.card)));

  const startedAt = performance.now();
  let done = 0;
  const total = essentials.length + 1;

  const tick = () => {
    done += 1;
    fill.style.width = Math.round((done / total) * 100) + '%';
  };

  const tasks = essentials.map((src) => loadImage(src, 6000).then(tick));
  tasks.push(new Promise((r) => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { tick(); r(); });
    } else { tick(); r(); }
  }));

  setTimeout(() => { if (note) note.textContent = content.loading.noteSlow; }, 2600);

  await Promise.race([
    Promise.all(tasks),
    new Promise((r) => setTimeout(r, 6500))
  ]);

  fill.style.width = '100%';

  const elapsed = performance.now() - startedAt;
  const wait = Math.max(0, (reduceMotion ? 300 : 900) - elapsed);
  setTimeout(() => {
    enterPortal();
    preloadRest();
  }, wait);
}

function preloadRest() {
  const rest = allImageSources();
  let i = 0;
  const step = () => {
    if (i >= rest.length) return;
    loadImage(rest[i++], 12000).then(() => setTimeout(step, 120));
  };
  step();
}

/* ------------------------------------------------------------
   scenes
------------------------------------------------------------ */
function showScene(name) {
  const current = $('.scene.is-active');
  const next = $(`.scene[data-scene="${name}"]`);
  if (!next) return;
  if (current && current !== next) current.classList.remove('is-active');
  next.classList.add('is-active');
  state.scene = name;

  document.body.classList.toggle('hud-on', name !== 'loading' && name !== 'portal');

  if (state.portal) state.portal.setVisible(name === 'portal');
  if (state.world) state.world.setVisible(name === 'world');

  if (name === 'timeline') buildTimeline();
  if (name === 'finale') buildFinale();
}

function veilTo(fn, ms = 420) {
  const veil = $('#veil');
  veil.classList.add('on');
  setTimeout(() => {
    fn();
    setTimeout(() => veil.classList.remove('on'), 90);
  }, reduceMotion ? 60 : ms);
}

/* انتقال بين المشاهد بحركة كاميرا حقيقية بدل ما الشاشة تبيض أو تعمل fade */
function cineSwap(fn) {
  const g = window.gsap;
  const cur = $('.scene.is-active');
  if (!g || reduceMotion) { veilTo(fn, 240); return; }
  const tl = g.timeline();
  if (cur) {
    tl.to(cur, { opacity: 0, scale: 0.962, filter: 'blur(9px)', duration: 0.6, ease: 'power2.in' });
  }
  tl.add(() => {
    fn();
    const next = $('.scene.is-active');
    if (!next) return;
    g.set(next, { opacity: 1, scale: 1.04, filter: 'blur(8px)' });
    g.to(next, {
      scale: 1, filter: 'blur(0px)', duration: 1.05, ease: 'power2.out',
      clearProps: 'transform,filter,opacity'
    });
  });
  if (cur) tl.add(() => g.set(cur, { clearProps: 'transform,filter,opacity' }), '-=0.85');
}

function flash() {
  const el = $('.veil-flash');
  el.classList.remove('fire');
  void el.offsetWidth;
  el.classList.add('fire');
}

/* ------------------------------------------------------------
   portal
------------------------------------------------------------ */
function enterPortal() {
  showScene('portal');
  if (!state.portal) {
    state.portal = createPortal($('#portal-canvas'), {
      quality: lowPower ? 'low' : 'high',
      reduceMotion
    });
  }
  state.portal.setVisible(true);
  animatePortalIntro();
  setTimeout(() => { if (state.portal) state.portal.resize(); }, 1400);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (state.portal) state.portal.resize(); });
  }
}

function animatePortalIntro() {
  const g = window.gsap;
  const l1 = $('#portal-line1');
  const l2 = $('#portal-line2');
  const chars = $$('#recipient-name .ch');
  const btn = $('#start-btn');
  const hint = $('#portal-hint');

  if (!g) {
    [l1, l2, btn, hint].forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
    chars.forEach((c) => { c.style.opacity = 1; c.style.transform = 'none'; c.style.filter = 'none'; });
    return;
  }

  // أول ثانيتين هدوء: الباب والنجوم بس، وبعدها الكلام يظهر
  const tl = g.timeline({ defaults: { ease: 'power2.out' }, delay: 2.0 });
  tl.to(l1, { opacity: 1, duration: 1.1 }, 0)
    .to(l2, { opacity: 1, duration: 1.3 }, 0.55)
    .to($('.recipient-for'), { opacity: 1, duration: 0.8 }, 1.35)
    .to(chars, {
      opacity: 1,
      y: 0,
      rotate: 0,
      filter: 'blur(0px)',
      duration: 1.4,
      stagger: 0.16,
      ease: 'power3.out'
    }, 1.5)
    .to(btn, { opacity: 1, y: 0, duration: 1.0 }, 2.2)
    .to(hint, { opacity: 1, duration: 1.0 }, 2.6);
}

/* ------------------------------------------------------------
   المرور من الباب: نور بيطلع من الفتحة ويكبر لحد ما يغطي الشاشة
------------------------------------------------------------ */
function gateEl() { return $('#gate-light'); }
function gateCore() { const el = gateEl(); return el ? el.querySelector('.gl-core') : null; }
function gateRays() { const el = gateEl(); return el ? el.querySelector('.gl-rays') : null; }

function gateOpen() {
  const el = gateEl();
  if (!el) return;
  const g = window.gsap;
  el.style.opacity = '1';
  if (!g) return;
  g.set(el, { opacity: 1 });
  g.fromTo(gateCore(), { scale: 0.04, opacity: 0.25 },
    { scale: 0.17, opacity: 0.85, duration: 1.25, ease: 'power2.in' });
  g.fromTo(gateRays(), { scale: 0.12, opacity: 0, rotation: 0 },
    { scale: 0.34, opacity: 0.22, rotation: 14, duration: 1.4, ease: 'power2.out', delay: 0.2 });
}

function gateFlood() {
  const g = window.gsap;
  const el = gateEl();
  if (!g || !el) return;
  g.to(gateCore(), { scale: 4.6, opacity: 1, duration: 1.0, ease: 'power2.in' });
  g.to(gateRays(), { scale: 1.7, opacity: 0.62, duration: 1.0, ease: 'power2.in' }, 0);
}

function gateFade(ms) {
  const el = gateEl();
  if (!el) return;
  const g = window.gsap;
  const d = (ms || 900) / 1000;
  if (g) {
    g.to(el, { opacity: 0, duration: d, ease: 'power2.out', onComplete: () => { el.style.opacity = '0'; } });
  } else {
    el.style.opacity = '0';
  }
}

/* اكتشاف الباب: نعدّي من الباب مش نغيّر مشهد */
function doorPassage(go) {
  if (reduceMotion || !window.gsap) { go(); return; }
  gateOpen();
  setTimeout(() => {
    gateFlood();
    setTimeout(() => { go(); gateFade(1100); }, 520);
  }, 380);
}

$('#start-btn').addEventListener('click', startJourney);

async function startJourney() {
  if (state.starting) return;
  state.starting = true;
  const btn = $('#start-btn');
  btn.disabled = true;
  btn.style.pointerEvents = 'none';

  // شبكة أمان: مهما حصل، البوابة بتفتح — مفيش طريق يرجع منه المستخدم لشاشة واقفة
  setTimeout(() => { if (state.scene === 'portal') enterWorld(); }, 7800);

  // الكلام يختفي عشان المشهد يبقى سينمائي
  if (window.gsap) {
    window.gsap.to('.portal-ui', { opacity: 0, y: -18, duration: 0.7, ease: 'power2.in' });
  } else {
    const ui = document.querySelector('.portal-ui');
    if (ui) ui.style.opacity = '0';
  }

  try { state.audio.start(); } catch (e) { /* audio is optional */ }
  setTimeout(() => $('#audio-toggle').setAttribute('aria-pressed', state.audio.playing ? 'true' : 'false'), 900);

  let finish = Promise.resolve();
  try {
    finish = state.portal ? Promise.resolve(state.portal.activate()) : Promise.resolve();
  } catch (e) { finish = Promise.resolve(); }

  setTimeout(gateOpen, reduceMotion ? 0 : 800);

  setTimeout(() => {
    flash();
    state.audio.whoosh(2.6);
  }, reduceMotion ? 100 : 4780);

  setTimeout(gateFlood, reduceMotion ? 150 : 4830);

  setTimeout(() => {
    const vg = document.querySelector('#enter-vignette');
    if (vg && window.gsap) window.gsap.to(vg, { opacity: 1, duration: 0.9, ease: 'power2.in' });
    else if (vg) vg.style.opacity = '1';
  }, reduceMotion ? 120 : 4520);

  setTimeout(() => state.audio.swell(), reduceMotion ? 200 : 2600);

  // لو أنيميشن البوابة اتعلق (تاب في الخلفية، جهاز بطيء، سياق WebGL وقع) منستناش أكتر من ٤.٢ ثانية
  await Promise.race([
    finish.catch(() => {}),
    new Promise((r) => setTimeout(r, 7000))
  ]);
  enterWorld(true);
}

/* ------------------------------------------------------------
   world
------------------------------------------------------------ */
function enterWorld(viaLight) {
  if (state.entered) return;
  state.entered = true;

  const gl = gateEl();
  const lightOn = !!viaLight || (gl && parseFloat(gl.style.opacity || '0') > 0.15);
  const veil = $('#veil');
  if (veil && !lightOn) veil.classList.add('on');

  const go = () => {
    const vg = document.querySelector('#enter-vignette');
    if (vg && window.gsap) window.gsap.to(vg, { opacity: 0, duration: 1.0, ease: 'power1.out' });
    else if (vg) vg.style.opacity = '0';
    // ١) نقفل سياق WebGL بتاع البوابة الأول: سياقين مع بعض بيوقفوا الموبايل
    try {
      if (state.portal) {
        state.portal.dispose();
        state.portal = null;
      }
    } catch (e) { state.portal = null; }

    // ٢) المشهد الجديد يظهر فوراً، والعالم يتبني بعده
    showScene('world');

    let built = null;
    try {
      built = createWorld($('#world-canvas'), {
        quality: lowPower ? 'low' : 'high',
        reduceMotion
      });
    } catch (e) {
      try {
        built = createWorld($('#world-canvas'), { quality: 'low', reduceMotion: true });
      } catch (e2) { built = null; }
    }
    state.world = built;

    if (state.world) {
      try { state.world.setVisible(true); } catch (e) {}
    } else {
      document.body.classList.add('no-webgl');
    }

    renderChapter(0, true);
    worldIntro();

    if (lightOn) {
      // العالم بيبان من جوه النور
      gateFlood();
      setTimeout(() => gateFade(1100), 120);
    } else {
      setTimeout(() => { if (veil) veil.classList.remove('on'); }, 180);
    }
  };

  // فريم واحد الأول عشان المتصفح يرسم المشهد قبل بناء العالم
  requestAnimationFrame(() => requestAnimationFrame(go));
}

function worldIntro() {
  const el = document.createElement('div');
  el.className = 'world-intro';
  el.innerHTML = `<span class="wi-line"></span><span class="wi-title">عالم الذكريات</span><span class="wi-sub">كل صورة هنا ليها حكاية… خد وقتك</span>`;
  $('#scene-world').appendChild(el);
  const g = window.gsap;
  if (g) {
    g.timeline({ delay: 0.35 })
      .to(el, { opacity: 1, duration: 0.9 })
      .to(el, { opacity: 0, duration: 1.1, delay: 2.1, onComplete: () => el.remove() });
  } else {
    setTimeout(() => el.remove(), 2600);
  }
}

function buildRail() {
  const rail = $('#chapter-rail');
  rail.innerHTML = '';
  content.chapters.forEach((ch, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail-item';
    b.innerHTML = `<span class="ri-num">${ch.num}</span><span class="ri-name">${ch.title}</span>`;
    b.setAttribute('aria-label', `الفصل ${ch.num}: ${ch.title}`);
    b.addEventListener('click', () => {
      if (i === state.chapter) return;
      state.audio.sparkle();
      if (typeof cinematicTo === 'function') cinematicTo(i); else renderChapter(i);
    });
    rail.appendChild(b);
  });
}

const discoverySpots = [
  { left: '12%', top: '24%' },
  { left: '86%', top: '30%' },
  { left: '10%', top: '66%' },
  { left: '88%', top: '60%' },
  { left: '76%', top: '82%' },
  { left: '24%', top: '84%' },
  { left: '50%', top: '19%' },
  { left: '50%', top: '88%' },
  { left: '18%', top: '44%' },
  { left: '82%', top: '45%' }
];

const DISCOVERY_ICONS = {
  star: `<svg viewBox="0 0 48 48" fill="none"><path d="M24 4l5.2 13.4L44 20l-11 9.4L36.4 44 24 35.6 11.6 44 15 29.4 4 20l14.8-2.6z" fill="url(#dg1)" stroke="#F8F5FF" stroke-width="1.2" stroke-linejoin="round"/><defs><linearGradient id="dg1" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F8F5FF"/><stop offset="1" stop-color="#D9BB83"/></linearGradient></defs></svg>`,
  flower: `<svg viewBox="0 0 48 48" fill="none"><g stroke="#F8F5FF" stroke-width="1.2"><circle cx="24" cy="24" r="4.6" fill="#D9BB83" stroke="none"/><ellipse cx="24" cy="11" rx="5.4" ry="8" fill="#B9A8F0" opacity=".85"/><ellipse cx="24" cy="37" rx="5.4" ry="8" fill="#B9A8F0" opacity=".85"/><ellipse cx="11" cy="24" rx="8" ry="5.4" fill="#B9A8F0" opacity=".85"/><ellipse cx="37" cy="24" rx="8" ry="5.4" fill="#B9A8F0" opacity=".85"/></g></svg>`,
  constellation: `<svg viewBox="0 0 48 48" fill="none"><path d="M10 34L20 16l10 10 8-14" stroke="#B9A8F0" stroke-width="1.1" stroke-dasharray="2 3"/><g fill="#F8F5FF"><circle cx="10" cy="34" r="2.4"/><circle cx="20" cy="16" r="3"/><circle cx="30" cy="26" r="2.2"/><circle cx="38" cy="12" r="2.8"/></g></svg>`,
  lantern: `<svg viewBox="0 0 48 48" fill="none"><path d="M18 12h12M24 6v6" stroke="#D9BB83" stroke-width="1.4"/><path d="M16 14h16l-2 24H18z" fill="#B9A8F0" opacity=".35" stroke="#D9BB83" stroke-width="1.3"/><circle cx="24" cy="26" r="5" fill="#F8F5FF" opacity=".9"/><path d="M20 38h8" stroke="#D9BB83" stroke-width="1.4"/></svg>`,
  door: `<svg viewBox="0 0 48 48" fill="none"><path d="M12 42V18a12 12 0 0124 0v24" fill="#B9A8F0" opacity=".28" stroke="#D9BB83" stroke-width="1.4"/><path d="M24 20v10" stroke="#F8F5FF" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="34" r="1.8" fill="#D9BB83"/></svg>`
};

/* ------------------------------------------------------------
   عناوين الفصول: نقيس نزول الحرف الحقيقي (الخط ده له ذيل طويل)
   ونحجز مسافة كفاية قبل سطر الوصف — على كل الفصول وكل المقاسات
------------------------------------------------------------ */
const headCtx = document.createElement('canvas').getContext('2d');
function fitChapterHead() {
  const t = $('#chapter-title');
  const intro = $('#chapter-intro');
  if (!t || !intro) return;
  const cs = getComputedStyle(t);
  const fs = parseFloat(cs.fontSize) || 40;
  const lh = parseFloat(cs.lineHeight) || fs * 1.2;
  let inkDesc = 0, fbAsc = fs * 0.82, fbDesc = fs * 0.22;
  try {
    headCtx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    const m = headCtx.measureText(t.textContent || '');
    if (typeof m.actualBoundingBoxDescent === 'number') inkDesc = m.actualBoundingBoxDescent;
    if (typeof m.fontBoundingBoxAscent === 'number') fbAsc = m.fontBoundingBoxAscent;
    if (typeof m.fontBoundingBoxDescent === 'number') fbDesc = m.fontBoundingBoxDescent;
  } catch (e) { /* القياس مش متاح: نسيب المسافة الافتراضية */ }
  const baselineFromTop = (lh - (fbAsc + fbDesc)) / 2 + fbAsc;
  const inkBottom = baselineFromTop + inkDesc;
  const overflow = Math.max(0, inkBottom - lh);
  const pad = Math.max(8, Math.ceil(overflow) + 10);
  t.style.paddingBottom = pad + 'px';
}

function renderChapter(i, first = false) {
  state.chapter = i;
  const ch = content.chapters[i];
  const g = window.gsap;

  const head = $('#chapter-head');
  $('#chapter-num').textContent = ch.num;
  $('#chapter-title').textContent = ch.title;
  $('#chapter-intro').textContent = ch.intro;
  fitChapterHead();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitChapterHead);

  // gallery
  const gallery = $('#gallery');
  gallery.innerHTML = '';
  gallery.classList.toggle('single', ch.photos.length === 1);
  gallery.hidden = false;
  if (ch.photos.length === 0) {
    gallery.classList.remove('single');
    gallery.innerHTML = `<div class="chapter-focus">
      <span class="cf-orn">✦</span>
      <p class="cf-line">${ch.focusText || ch.intro}</p>
      <span class="cf-hint">المس الأشياء المتوهجة حواليك</span>
    </div>`;
  }
  ch.photos.forEach((photo, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'photo-card ' + (idx % 2 === 0 ? 'is-float-a' : 'is-float-b');
    card.style.marginTop = idx % 2 === 0 ? '-10px' : '20px';
    card.setAttribute('aria-label', `${photo.caption} — افتح الصورة`);
    card.innerHTML = `
      <span class="ph-inner" style="background:linear-gradient(150deg, ${photo.tint}, #171233)">
        <img src="${photo.card}" alt="${photo.caption}" loading="eager" decoding="async">
        <span class="ph-veil"></span>
        <span class="ph-cap"><span class="ph-date">${photo.date}</span>${photo.caption}</span>
      </span>`;
    const img = $('img', card);
    img.addEventListener('error', () => { card.classList.add('img-missing'); img.remove(); });
    card.addEventListener('click', () => {
      state.audio.reveal();
      openLightbox(ch.photos, idx, card);
    });
    gallery.appendChild(card);
  });

  // discoveries — كل فصل ممكن يكون فيه أكتر من واحد
  const layer = $('#discovery-layer');
  layer.innerHTML = '';
  const discList = ch.discoveries || (ch.discovery ? [ch.discovery] : []);
  discList.forEach((disc, k) => {
    const spot = (ch.spots && ch.spots[k]) || discoverySpots[(i * 2 + k) % discoverySpots.length];
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'discovery';
    d.style.left = spot.left;
    d.style.top = spot.top;
    d.style.animationDelay = (k * 0.8) + 's';
    d.setAttribute('aria-label', `اكتشاف: ${disc.label}`);
    d.innerHTML = `
      <span class="disc-halo"></span>
      ${DISCOVERY_ICONS[disc.type] || DISCOVERY_ICONS.star}
      <span class="disc-label">${disc.label}</span>`;
    d.addEventListener('click', () => openDiscovery(disc));
    layer.appendChild(d);
  });

  // جو الفصل: نور ولون مختلف لكل فصل
  const mood = ch.mood || {};
  const moodEl = $('#mood-layer');
  if (moodEl) {
    moodEl.style.setProperty('--mood-a', mood.a || 'rgba(185,168,240,.35)');
    moodEl.style.setProperty('--mood-b', mood.b || 'rgba(217,187,131,.22)');
    moodEl.style.setProperty('--mood-op', mood.op != null ? mood.op : 0.18);
  }

  // عالم الفصل نفسه: مدينة / ورق / فجر
  const look = ch.look || 'night';
  const worldEl = $('#scene-world');
  if (worldEl) worldEl.dataset.look = look;
  if (state.world && state.world.setTheme) {
    try { state.world.setTheme(look); } catch (e) {}
  }

  // rail
  buildRailIfNeeded();
  $$('.rail-item').forEach((el, idx) => {
    el.classList.toggle('is-active', idx === i);
    el.classList.toggle('is-done', idx < i);
  });

  // next button
  const nextBtn = $('#next-btn');
  const last = i === content.chapters.length - 1;
  $('#next-label').textContent = last ? 'الخط الزمني' : 'الفصل التالي';
  nextBtn.hidden = false;

  if (state.world) state.world.setChapter(i);
  try { state.audio.setMood(i); } catch (e) {}

  // animate: كل حاجة بتوصل معاك بالترتيب، وإيقاع كل فصل على مزاجه
  const paceKey = ch.pace || (i === 2 ? 'quick' : i === 0 ? 'slow' : 'calm');
  const pace = paceKey === 'quick' ? 0.7 : paceKey === 'slow' ? 1.25 : 1;
  if (g && !reduceMotion) {
    g.killTweensOf('.photo-card, .chapter-focus, .discovery');
    // الترتيب: الرقم ← العنوان ← الوصف. الوصف مبيبدأش غير بعد ما العنوان يستقر خالص،
    // فمفيش لحظة العنوان بيتقاطع فيها مع الوصف.
    const titleAt = 0.14 * pace;
    const titleDur = 0.95 * pace;
    const titleLanded = titleAt + titleDur;
    const introAt = titleLanded + 0.05 * pace;
    const cardsAt = introAt + 0.32 * pace;
    const discAt = cardsAt + 0.45 * pace;
    g.timeline()
      // النص بيدخل بالحركة والبلور بس، من غير ما شفافيته تقل:
      // عشان أي جسم لامع في العالم ميقدرش يبان من ورا الحروف.
      .fromTo('#chapter-num', { y: 14, scale: 0.9, opacity: 1 },
        { y: 0, scale: 1, opacity: 1, duration: 0.55 * pace, ease: 'power2.out' }, 0)
      .fromTo(head.querySelector('.chapter-title'), { y: 28, filter: 'blur(10px)', opacity: 1 },
        { y: 0, filter: 'blur(0px)', opacity: 1, duration: titleDur, ease: 'power3.out' }, titleAt)
      .fromTo('#chapter-intro', { y: 20, filter: 'blur(6px)', opacity: 1 },
        { y: 0, filter: 'blur(0px)', opacity: 1, duration: 0.85 * pace, ease: 'power2.out' }, introAt)
      .fromTo('.photo-card, .chapter-focus',
        { opacity: 0, y: 58, scale: 0.9, rotate: (k) => (k % 2 ? 2.4 : -2.4) },
        { opacity: 1, y: 0, scale: 1, rotate: 0, duration: 1.1 * pace, stagger: 0.16, ease: 'power3.out' }, cardsAt)
      .fromTo('.discovery', { opacity: 0, scale: 0.35, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.85, stagger: 0.13, ease: 'back.out(1.7)' }, discAt)
      // وبعد ما يستقر، الكارت بيفضل يعوم بهدوء طول ما هو في الشاشة
      .to('.photo-card', { y: 9, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.6, from: 'random' } }, discAt + 0.9);
  } else if (g) {
    g.set(['#chapter-num', head.querySelector('.chapter-title'), '#chapter-intro', '.photo-card', '.chapter-focus', '.discovery'],
      { opacity: 1, y: 0, scale: 1, rotate: 0, filter: 'none', clearProps: 'transform' });
  }

  if (i === 0 && !state.hintShown) {
    state.hintShown = true;
    setTimeout(() => toast(content.hints.discoveries), 2600);
  }
  if (last) {
    setTimeout(() => toast(content.hints.finalChapter), 3200);
  }
}

let railBuilt = false;
function buildRailIfNeeded() {
  if (railBuilt) return;
  buildRail();
  railBuilt = true;
}


/* انتقال سينمائي بين الفصول: ستارة + حركة كاميرا (~٣.٢ ثانية) */
function cinematicTo(i) {
  const g = window.gsap;
  const veil = $('#cine-veil');
  if (!g || reduceMotion || !veil) { renderChapter(i); return; }
  if (state.cine) return;
  state.cine = true;
  const stage = $('.world-layer');
  const dir = i > state.chapter ? 1 : -1;
  try { state.audio.whoosh(2.4); } catch (e) {}
  // كاميرا العالم بتتراجع وبعدين تدخل، والمحتوى بيتبدّل بعمق مش بستارة
  if (state.world && state.world.pushTransition) { try { state.world.pushTransition(dir); } catch (e) {} }
  g.timeline({ onComplete: () => { state.cine = false; } })
    .to(stage, { scale: 0.93, y: 30 * dir, opacity: 0, filter: 'blur(9px)', duration: 0.5, ease: 'power2.in' })
    .add(() => { renderChapter(i); })
    .fromTo(stage, { scale: 1.05, y: -34 * dir, opacity: 0, filter: 'blur(12px)' },
      { scale: 1, y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out' });
}

$('#next-btn').addEventListener('click', () => {
  const last = state.chapter === content.chapters.length - 1;
  state.audio.sparkle();
  if (last) {
    goTimeline();
  } else {
    cinematicTo(state.chapter + 1);
  }
});

/* ------------------------------------------------------------
   lightbox
------------------------------------------------------------ */
function openLightbox(list, index, originEl) {
  state.lbList = list;
  state.lbIndex = index;
  paintLightbox();
  const lb = $('#lightbox');
  lb.hidden = false;
  requestAnimationFrame(() => {
    lb.classList.add('is-open');
    const g = window.gsap;
    const fig = $('.lb-figure');
    if (g && !reduceMotion && fig && originEl) {
      const o = originEl.getBoundingClientRect();
      const f = fig.getBoundingClientRect();
      if (o.width && f.width) {
        const sx = o.width / f.width, sy = o.height / f.height;
        g.fromTo(fig, {
          x: (o.left + o.width / 2) - (f.left + f.width / 2),
          y: (o.top + o.height / 2) - (f.top + f.height / 2),
          scaleX: sx, scaleY: sy, opacity: 0.5, transformOrigin: '50% 50%'
        }, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.72, ease: 'power3.out' });
      }
    } else if (g && !reduceMotion) {
      g.fromTo('.lb-figure', { scale: 0.9, opacity: 0, y: 20 },
        { scale: 1, opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
      g.fromTo('.lb-text', { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.55, delay: 0.15, ease: 'power2.out' });
    }
  });
  document.body.classList.add('lb-open');
}

function paintLightbox() {
  const photo = state.lbList[state.lbIndex];
  if (!photo) return;
  const img = $('#lb-img');
  img.style.opacity = 0;
  img.src = photo.full;
  img.alt = photo.caption;
  const show = () => {
    const g = window.gsap;
    if (g) g.to(img, { opacity: 1, duration: 0.4 }); else img.style.opacity = 1;
  };
  if (img.complete) show(); else img.onload = show;
  img.onerror = () => { img.style.opacity = 0; };

  $('#lb-date').textContent = photo.dateAr || photo.date || '';
  $('#lb-caption').textContent = photo.caption || '';
  $('#lb-msg').textContent = photo.msg || '';

  const multi = state.lbList.length > 1;
  $('.lb-prev').style.display = multi ? '' : 'none';
  $('.lb-next').style.display = multi ? '' : 'none';
}

function closeLightbox() {
  const lb = $('#lightbox');
  lb.classList.remove('is-open');
  document.body.classList.remove('lb-open');
  setTimeout(() => { lb.hidden = true; }, 400);
}

function stepLightbox(dir) {
  if (state.lbList.length < 2) return;
  state.lbIndex = (state.lbIndex + dir + state.lbList.length) % state.lbList.length;
  paintLightbox();
  state.audio.sparkle();
}

$('.lb-prev').addEventListener('click', () => stepLightbox(-1));
$('.lb-next').addEventListener('click', () => stepLightbox(1));

/* ------------------------------------------------------------
   discovery modal
------------------------------------------------------------ */
function openDiscovery(d) {
  const body = $('#disc-body');
  const gs = window.gsap;
  const photoHtml = d.photo
    ? `<div class="disc-photo"><img src="${d.photo.full}" alt="${d.photo.caption}"></div>`
    : '';
  const symbolHtml = d.symbol ? `<div class="disc-symbol">${d.symbol}</div>` : '';
  const actionHtml = d.action === 'timeline'
    ? `<div class="disc-actions"><button type="button" class="btn-primary small" id="disc-go"><span class="btn-label">افتح الباب</span></button></div>`
    : `<div class="disc-actions"><button type="button" class="btn-ghost" id="disc-close">تمام</button></div>`;

  body.innerHTML = `
    <div class="disc-icon">${DISCOVERY_ICONS[d.type] || DISCOVERY_ICONS.star}</div>
    <div class="disc-kicker">اكتشاف</div>
    <h3 class="disc-title">${d.title}</h3>
    ${symbolHtml}
    <p class="disc-text">${d.text}</p>
    ${photoHtml}
    ${actionHtml}`;

  const modal = $('#discovery');
  modal.hidden = false;
  requestAnimationFrame(() => {
    modal.classList.add('is-open');
    const g = window.gsap;
    if (g && !reduceMotion) {
      g.fromTo('.disc-body', { scale: 0.88, opacity: 0, y: 24 },
        { scale: 1, opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' });
      // المكافأة: كل اكتشاف ليه حركة فرحته
      const icon = $('.disc-icon', body);
      if (icon) g.fromTo(icon, { scale: 0.4, opacity: 0, rotate: -10 },
        { scale: 1, opacity: 1, rotate: 0, duration: 0.8, ease: 'back.out(2.1)', delay: 0.06 });
      const sym = $('.disc-symbol', body);
      if (sym) {
        const pay = {
          lantern: [{ y: 30, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out' }],
          constellation: [{ opacity: 0, scale: 0.82 }, { opacity: 1, scale: 1, duration: 1.15, ease: 'power2.out' }],
          door: [{ scaleY: 0.35, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.95, ease: 'power3.out' }],
          flower: [{ scale: 0.55, opacity: 0, y: -20 }, { scale: 1, opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' }],
          star: [{ scale: 0.5, opacity: 0, y: -16 }, { scale: 1, opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' }]
        }[d.type] || [{ opacity: 0 }, { opacity: 1, duration: 0.9 }];
        g.fromTo(sym, pay[0], Object.assign({ delay: 0.14 }, pay[1]));
      }
      const txt = $('.disc-text', body);
      if (txt) g.fromTo(txt, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.3 });
    }
  });

  state.audio.reveal();

  const go = $('#disc-go', body);
  if (go) go.addEventListener('click', () => {
    if (d.action === 'timeline' || d.type === 'door') {
      doorPassage(() => { closeDiscovery(); goTimeline(); });
    } else {
      closeDiscovery();
      goTimeline();
    }
  });
  const cl = $('#disc-close', body);
  if (cl) cl.addEventListener('click', closeDiscovery);
}

function closeDiscovery() {
  const modal = $('#discovery');
  modal.classList.remove('is-open');
  setTimeout(() => { modal.hidden = true; }, 380);
}

/* ------------------------------------------------------------
   timeline
------------------------------------------------------------ */
let timelineBuilt = false;
function buildTimeline() {
  if (timelineBuilt) return;
  timelineBuilt = true;
  const track = $('#tl-track');
  const g = window.gsap;

  content.timeline.items.forEach((item, i) => {
    const node = document.createElement('div');
    node.className = 'tl-node';
    node.innerHTML = `
      <span class="tl-dot">${String(i + 1).padStart(2, '0')}</span>
      <button type="button" class="tl-card" aria-expanded="false">
        <span class="tl-date">${item.date}</span>
        <div class="tl-name">${item.title}</div>
        <div class="tl-body">
          <div class="tl-body-inner">
            <div class="tl-photo"><img src="${item.photo}" alt="${item.title}" loading="lazy"></div>
            <p class="tl-desc">${item.desc}</p>
            <p class="tl-quote">${item.msg}</p>
          </div>
        </div>
      </button>`;

    const card = $('.tl-card', node);
    const body = $('.tl-body', node);

    const toggle = () => {
      const isOpen = node.classList.contains('is-open');
      $$('.tl-node').forEach((n) => {
        n.classList.remove('is-open');
        $('.tl-card', n).setAttribute('aria-expanded', 'false');
        const b = $('.tl-body', n);
        if (b.style.maxHeight === 'none') b.style.maxHeight = b.scrollHeight + 'px';
        void b.offsetHeight;
        if (g) g.to(b, { maxHeight: 0, duration: 0.5, ease: 'power2.inOut' });
        else b.style.maxHeight = '0px';
      });
      if (!isOpen) {
        node.classList.add('is-open');
        card.setAttribute('aria-expanded', 'true');
        const target = body.scrollHeight + 8;
        if (g) {
          g.to(body, {
            maxHeight: target, duration: 0.7, ease: 'power2.out',
            onComplete: () => { body.style.maxHeight = 'none'; }
          });
        } else body.style.maxHeight = 'none';
        state.audio.sparkle();
      }
    };

    card.addEventListener('click', toggle);
    track.appendChild(node);
  });

  // open the first moment by default
  setTimeout(() => {
    const first = $('.tl-node');
    if (first) {
      first.classList.add('is-open');
      const b = $('.tl-body', first);
      const card = $('.tl-card', first);
      card.setAttribute('aria-expanded', 'true');
      const h = b.scrollHeight + 8;
      b.style.maxHeight = '0px';
      if (g) g.to(b, { maxHeight: h, duration: 0.8, ease: 'power2.out', onComplete: () => { b.style.maxHeight = 'none'; } });
      else b.style.maxHeight = 'none';
    }
  }, 420);

  // الخط الزمني بيوصل بنفس أسلوب الفصول: العنوان الأول، وبعده اللحظات واحدة ورا التانية
  if (g && !reduceMotion) {
    g.fromTo('#scene-timeline .tl-head > *',
      { opacity: 0, y: 26, filter: 'blur(8px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.85, stagger: 0.14, ease: 'power3.out', delay: 0.45 });
    g.fromTo('.tl-node',
      { opacity: 0, x: 30, scale: 0.965 },
      { opacity: 1, x: 0, scale: 1, duration: 0.75, stagger: 0.09, ease: 'power3.out', delay: 0.72 });
    g.fromTo('.tl-foot',
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', delay: 0.9 + 0.09 * content.timeline.items.length });
  } else if (g) {
    g.set(['#scene-timeline .tl-head > *', '.tl-node', '.tl-foot'], { opacity: 1, x: 0, y: 0, scale: 1, filter: 'none', clearProps: 'transform,filter' });
  }
}

function goTimeline() {
  cineSwap(() => {
    showScene('timeline');
    const sc = $('#scene-timeline');
    if (sc) sc.scrollTop = 0;
  });
}

$('#to-finale').addEventListener('click', goFinale);

function goFinale() {
  cineSwap(() => {
    showScene('finale');
    if (state.audio.playing) state.audio.swell();
  });
}

/* ------------------------------------------------------------
   finale
------------------------------------------------------------ */
function buildFinale() {
  if (state.heartBuilt) return;
  state.heartBuilt = true;

  const stage = $('#heart-stage');
  const g = window.gsap;
  const n = heartPhotos.length;

  // هندسة القلب — محسوبة من أبعاد الشاشة، ونقدر نعيدها لو الشاشة اتغيرت
  const geom = (w, h) => {
    const s = Math.min((w * 0.74) / 32, (h * 0.42) / 30);
    const cy = h * 0.28;
    return {
      w, h, s, cy,
      point: (t) => {
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        return { x: w / 2 + hx * s, y: cy + hy * s };
      }
    };
  };
  let G = geom(window.innerWidth, window.innerHeight);

  const heartD = (gm) => {
    const steps = 160;
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const pt = gm.point((i / steps) * Math.PI * 2 - Math.PI / 2);
      d += (i === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ' ';
    }
    return d;
  };

  // خط القلب المتوهج
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'heart-path');
  svg.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
      <linearGradient id="heartGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#D9BB83"/><stop offset=".5" stop-color="#F8F5FF"/><stop offset="1" stop-color="#B9A8F0"/>
      </linearGradient>
    </defs>
    <path d="${heartD(G)}" fill="none" stroke="url(#heartGrad)" stroke-width="1.6" stroke-linecap="round"/>`;
  stage.appendChild(svg);
  const pathEl = svg.querySelector('path');

  // نجوم صغيرة جوّه القلب تملاه نور (إحداثيات نسبية عشان تفضل مظبوطة مع أي مقاس)
  const sparks = [];
  let tries = 0;
  while (sparks.length < 34 && tries < 900) {
    tries++;
    const hx = (Math.random() * 2 - 1) * 16;
    const hy = (Math.random() * 2 - 1) * 17;
    const nx = hx / 16, ny = -hy / 16;
    const f = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * Math.pow(ny, 3);
    if (f <= 0) sparks.push({ ux: hx, uy: hy });
  }
  const sparkEls = sparks.map((pt) => {
    const el = document.createElement('span');
    el.className = 'heart-spark';
    el.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
    stage.appendChild(el);
    return el;
  });
  const placeSparks = () => sparkEls.forEach((el, i) => {
    el.style.left = (G.w / 2 + sparks[i].ux * G.s) + 'px';
    el.style.top = (G.cy + sparks[i].uy * G.s) + 'px';
  });
  placeSparks();

  const cards = heartPhotos.map((p) => {
    const el = document.createElement('div');
    el.className = 'heart-card';
    el.innerHTML = `<img src="${p.card}" alt="">`;
    stage.appendChild(el);
    return el;
  });

  const positions = cards.map((el, i) => G.point((i / n) * Math.PI * 2 - Math.PI / 2));

  if (!g) {
    cards.forEach((el, i) => {
      el.style.left = positions[i].x + 'px';
      el.style.top = positions[i].y + 'px';
      el.style.transform = 'translate(-50%,-50%)';
    });
    showFinaleCopy();
    return;
  }

  const len = pathEl.getTotalLength ? pathEl.getTotalLength() : 1200;
  g.set(pathEl, { strokeDasharray: len, strokeDashoffset: len, opacity: 0.55 });

  cards.forEach((el, i) => {
    g.set(el, {
      xPercent: -50, yPercent: -50,
      x: (Math.random() - 0.5) * G.w * 1.5,
      y: (Math.random() - 0.5) * G.h * 1.2,
      rotate: (Math.random() - 0.5) * 70,
      scale: 0.45,
      opacity: 0
    });
  });

  g.timeline({ delay: 0.35 })
    .to(cards, { opacity: 1, scale: 1, duration: 0.8, stagger: 0.035, ease: 'power2.out' })
    .to(sparkEls, { opacity: 1, duration: 0.8, stagger: 0.02, ease: 'power1.out' }, 0.5)
    .to(cards, {
      x: (i) => positions[i].x,
      y: (i) => positions[i].y,
      rotate: 0,
      duration: 1.7,
      ease: 'power3.inOut',
      stagger: 0.045
    }, 0.15)
    .to(pathEl, { strokeDashoffset: 0, opacity: 0.7, duration: 2.4, ease: 'power2.inOut' }, 0.5)
    .add(() => {
      showFinaleCopy();
      state.audio.chime(0.25);
    }, 2.3);

  // بعد ما القلب يتقفل: تنفّس هادي للكروت، فالمشهد مش واقف
  g.to(cards, {
    scale: 1.045,
    rotate: (i) => (i % 2 ? 1.8 : -1.8),
    duration: 3.4, yoyo: true, repeat: -1, ease: 'sine.inOut',
    stagger: { each: 0.12, from: 'random' }, delay: 3.2
  });

  // بارالاكس خفيف للمشهد كله مع حركة المؤشر (ديسكتوب فقط)
  if (!reduceMotion && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      stage.style.transform = `translate3d(${(-nx * 16).toFixed(1)}px,${(-ny * 11).toFixed(1)}px,0)`;
    }, { passive: true });
  }

  // لو الشاشة اتغيرت (موبايل اتدوّر أو نافذة اتكبّرت) نعيد رصف القلب
  let rzT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      G = geom(window.innerWidth, window.innerHeight);
      svg.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
      pathEl.setAttribute('d', heartD(G));
      placeSparks();
      cards.forEach((el, i) => {
        const p = G.point((i / n) * Math.PI * 2 - Math.PI / 2);
        positions[i] = p;
        g.set(el, { x: p.x, y: p.y });
      });
    }, 220);
  });
}

function showFinaleCopy() {
  const g = window.gsap;
  const items = [$('#finale-line'), $('#finale-from'), $('.finale-brand'), $('#finale-tag'), $('.finale-actions')];
  if (!g) {
    items.forEach((el) => { el.style.opacity = 1; });
    return;
  }
  g.timeline({ defaults: { ease: 'power2.out' } })
    .to($('#finale-line'), { opacity: 1, duration: 1.5 }, 0)
    .to($('#finale-from'), { opacity: 1, duration: 1.0 }, 1.2)
    .to($('.finale-brand'), { opacity: 1, duration: 1.2 }, 1.8)
    .to($('#finale-tag'), { opacity: 1, duration: 1.0 }, 2.5)
    .to($('.finale-actions'), { opacity: 1, duration: 0.8 }, 3.1);
}

$('#restart').addEventListener('click', () => {
  veilTo(() => window.location.reload(), 300);
});

/* ------------------------------------------------------------
   hud / audio
------------------------------------------------------------ */
function bindHud() {
  const btn = $('#audio-toggle');
  const vol = $('#vol');
  const paintVol = () => { if (vol) vol.style.setProperty('--v', vol.value + '%'); };
  if (vol) {
    paintVol();
    vol.addEventListener('input', () => {
      paintVol();
      state.audio.setVolume(Math.max(0, Math.min(1, vol.value / 100)) * 0.9);
    });
    vol.addEventListener('change', () => { try { state.audio.sparkle(); } catch (e) {} });
  }
  btn.addEventListener('click', async () => {
    if (!state.audio.ready) {
      await state.audio.start();
      if (vol) state.audio.setVolume((vol.value / 100) * 0.9);
      btn.setAttribute('aria-pressed', 'true');
      toast('الموسيقى اشتغلت 🎵');
      return;
    }
    const on = state.audio.toggle();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    toast(on ? 'الموسيقى اشتغلت 🎵' : 'الموسيقى اتقفلت');
  });
}

/* ------------------------------------------------------------
   overlays / keyboard
------------------------------------------------------------ */
function bindOverlays() {
  $$('#lightbox [data-close]').forEach((el) => el.addEventListener('click', closeLightbox));
  $$('#discovery [data-close]').forEach((el) => el.addEventListener('click', closeDiscovery));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#lightbox').hidden) closeLightbox();
      if (!$('#discovery').hidden) closeDiscovery();
    }
    if (!$('#lightbox').hidden) {
      if (e.key === 'ArrowLeft') stepLightbox(1);
      if (e.key === 'ArrowRight') stepLightbox(-1);
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const focused = document.activeElement;
      if (focused && focused.classList && focused.classList.contains('photo-card')) {
        e.preventDefault();
        focused.click();
      }
    }
  });
}

/* ------------------------------------------------------------
   toast
------------------------------------------------------------ */
let toastTimer = null;
function toast(text, ms = 3600) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ------------------------------------------------------------
   resize
------------------------------------------------------------ */
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.portal) state.portal.resize();
    if (state.world) state.world.resize();
    fitChapterHead();
  }, 180);
});

/* expose a tiny hook for QA scripts */
window.__lahza = state;


/* ------------------------------------------------------------
   كروت الصور بتميل شوية مع مؤشر الماوس (ديسكتوب فقط)
------------------------------------------------------------ */
(() => {
  if (reduceMotion) return;
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = null, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => {
    px = e.clientX; py = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      const cards = document.querySelectorAll('.photo-card .ph-inner');
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const dx = (px - (r.left + r.width / 2)) / r.width;
        const dy = (py - (r.top + r.height / 2)) / r.height;
        el.style.setProperty('--tx', (-dy * 5).toFixed(2) + 'deg');
        el.style.setProperty('--ty', (dx * 6.5).toFixed(2) + 'deg');
        el.style.setProperty('--sx', (dx * 3).toFixed(1) + 'px');
        el.style.setProperty('--sy', (dy * 3).toFixed(1) + 'px');
      }
    });
  }, { passive: true });
})();
