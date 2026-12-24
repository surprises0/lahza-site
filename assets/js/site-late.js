/* ==== demos.js ==== */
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

/* ==== builder.js ==== */
/* LAHZA — صانع المفاجآت: ٥ خطوات، تحقق، معاينة حقيقية، وملخص طلب على واتساب */
(function () {
  'use strict';
  var CFG = window.LAHZA_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var app = $('#builderApp');
  if (!app) return;

  var steps = $$('.builder-step', app);
  var dots = $$('.step', app);
  var progress = $('#progressBar');
  var counter = $('#stepCounter');
  var prevBtn = $('#prevStep');
  var nextBtn = $('#nextStep');
  var form = $('#builderForm');
  var total = steps.length;

  var state = {
    step: 1,
    occasion: '', experience: '', personName: '', senderName: '',
    message: '', date: '', tone: 'burgundy', photos: [], openAt: '', togetherSince: ''
  };

  var toneLabels = { burgundy: 'نبيتي كلاسيك', rose: 'وردي هادي', gold: 'ذهبي احتفالي' };

  function T(s, v) { return window.LAHZA_T ? window.LAHZA_T(s, v) : s; }
  function num(n) { return window.LAHZA_I18N ? window.LAHZA_I18N.num(n) : toArabic(n); }
  function langNow() { return (window.LAHZA_I18N && window.LAHZA_I18N.lang()) || 'ar'; }

  /* ---------------- validation ---------------- */
  function setError(key, msg) {
    var el = document.querySelector('[data-error-for="' + key + '"]');
    if (el) el.textContent = msg || '';
  }
  function markInvalid(input, bad) {
    if (!input) return;
    input.classList.toggle('is-invalid', !!bad);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  }
  function readFields() {
    state.personName = ($('#personName') || {}).value ? $('#personName').value.trim() : '';
    state.senderName = ($('#senderName') || {}).value ? $('#senderName').value.trim() : '';
    state.message = ($('#message') || {}).value ? $('#message').value.trim() : '';
    state.date = ($('#occasionDate') || {}).value || '';
    state.openAt = ($('#openAt') || {}).value || '';
    state.togetherSince = ($('#togetherSince') || {}).value || '';
    state.tone = ($('#tone') || {}).value || 'burgundy';
    var occ = form.querySelector('input[name="occasion"]:checked');
    var exp = form.querySelector('input[name="experience"]:checked');
    state.occasion = occ ? occ.value : '';
    state.experience = exp ? exp.value : '';
  }
  function validate(step) {
    readFields();
    var ok = true;
    if (step === 1) {
      setError('occasion', '');
      if (!state.occasion) { setError('occasion', 'اختار نوع المناسبة الأول.'); ok = false; }
    }
    if (step === 2) {
      setError('experience', '');
      if (!state.experience) { setError('experience', 'اختار شكل التجربة.'); ok = false; }
    }
    if (step === 3) {
      var nameEl = $('#personName'), senderEl = $('#senderName'), msgEl = $('#message');
      setError('personName', ''); setError('senderName', ''); setError('message', '');
      markInvalid(nameEl, false); markInvalid(senderEl, false); markInvalid(msgEl, false);
      if (state.personName.length < 2) { setError('personName', 'اكتب اسم الشخص (حرفين على الأقل).'); markInvalid(nameEl, true); ok = false; }
      if (state.senderName.length < 2) { setError('senderName', 'اكتب اسمك أو اسم المرسل.'); markInvalid(senderEl, true); ok = false; }
      if (state.message.length < 10) { setError('message', 'اكتب رسالة من ١٠ حروف على الأقل. جملة واحدة صادقة تكفي.'); markInvalid(msgEl, true); ok = false; }
    }
    if (!ok) {
      var firstInvalid = step === 1 ? form.querySelector('input[name="occasion"]') :
        step === 2 ? form.querySelector('input[name="experience"]') :
        [$('#personName'), $('#senderName'), $('#message')].filter(function (el) { return el && el.classList.contains('is-invalid'); })[0];
      if (firstInvalid && typeof firstInvalid.focus === 'function') {
        firstInvalid.focus({ preventScroll: true });
        firstInvalid.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      }
    }
    return ok;
  }

  /* ---------------- render ---------------- */
  function render() {
    steps.forEach(function (s, i) {
      var on = i + 1 === state.step;
      s.classList.toggle('is-active', on);
      s.hidden = !on;
    });
    dots.forEach(function (d, i) {
      var active = i + 1 === state.step;
      d.classList.toggle('is-active', active);
      d.classList.toggle('is-done', i + 1 < state.step);
      if (active) d.setAttribute('aria-current', 'step');
      else d.removeAttribute('aria-current');
    });
    if (progress) {
      progress.style.width = (state.step / total * 100) + '%';
      progress.setAttribute('aria-valuenow', String(state.step));
      progress.setAttribute('aria-valuemax', String(total));
    }
    if (counter) counter.textContent = T('خطوة {a} من {b}', { a: num(state.step), b: num(total) });
    if (prevBtn) prevBtn.style.visibility = state.step === 1 ? 'hidden' : 'visible';
    if (nextBtn) {
      nextBtn.hidden = state.step === total;
      nextBtn.textContent = state.step === 3 ? 'وريني المعاينة' : (state.step === 4 ? 'بص على الطلب' : 'التالي');
    }
    if (state.step === 4) renderPreview();
    if (state.step === 5) renderSummary();
  }
  function toArabic(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

  /* ---------------- preview ---------------- */
  function formatDate(value) {
    if (!value) return '';
    try {
      var d = new Date(value + 'T12:00:00');
      return d.toLocaleDateString(langNow() === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return value; }
  }
  function renderPreview() {
    readFields();
    var frame = $('#previewFrame');
    if (frame) frame.dataset.tone = state.tone;
    var occ = $('#pvOccasion'); if (occ) occ.textContent = state.occasion || 'مناسبة';
    var to = $('#pvTo'); if (to) to.textContent = state.personName ? ('لـ ' + state.personName) : 'لـ ...';
    var msg = $('#pvMessage'); if (msg) msg.textContent = state.message || 'رسالتك هتظهر هنا.';
    var from = $('#pvFrom'); if (from) from.textContent = state.senderName ? ('— من ' + state.senderName) : '— من ...';
    var date = $('#pvDate'); if (date) date.textContent = formatDate(state.date);
    var mOcc = $('#pvMetaOccasion'); if (mOcc) mOcc.textContent = state.occasion || '—';
    var mExp = $('#pvMetaExp'); if (mExp) mExp.textContent = state.experience || '—';
    var mTone = $('#pvMetaTone'); if (mTone) mTone.textContent = toneLabels[state.tone] || state.tone;
    var wrap = $('#pvPhotos');
    if (wrap) {
      wrap.innerHTML = '';
      state.photos.slice(0, 4).forEach(function (p) {
        var img = document.createElement('img');
        img.src = p.url; img.alt = 'صورة من اختيارك: ' + p.name;
        wrap.appendChild(img);
      });
    }
  }

  /* ---------------- summary ---------------- */
  function renderSummary() {
    readFields();
    var box = $('#orderSummary');
    if (!box) return;
    var rows = [
      ['المناسبة', state.occasion || '—'],
      ['شكل التجربة', state.experience || '—'],
      ['اسم الشخص', state.personName || '—'],
      ['اسم المرسل', state.senderName || '—'],
      ['تاريخ المناسبة', state.date ? formatDate(state.date) : 'مش محدد'],
      ['طابع التصميم', toneLabels[state.tone] || state.tone],
      ['الصور', state.photos.length ? (state.photos.length + ' صورة — هتتبعت على واتساب') : 'مفيش صور مضافة'],
      ['الرسالة', state.message || '—']
    ];
    box.innerHTML = '';
    rows.forEach(function (row) {
      var div = document.createElement('div');
      div.className = 'summary-row';
      var dt = document.createElement('dt'); dt.textContent = row[0];
      var dd = document.createElement('dd'); dd.textContent = row[1];
      div.appendChild(dt); div.appendChild(dd);
      box.appendChild(div);
    });
    var note = $('#orderNote');
    if (note) note.textContent = '';
  }

  function buildMessage() {
    readFields();
    var lines = [];
    lines.push(T(CFG.orderGreeting || 'مرحبًا LAHZA'));
    lines.push('');
    lines.push(T(CFG.orderIntro || 'حابب أطلب هدية رقمية.'));
    lines.push('');
    lines.push(T('المناسبة: ') + T(state.occasion || '—'));
    lines.push(T('نوع التجربة: ') + T(state.experience || '—'));
    lines.push(T('اسم الشخص: ') + (state.personName || '—'));
    lines.push(T('اسم المرسل: ') + (state.senderName || '—'));
    if (state.date) lines.push(T('تاريخ المناسبة: ') + formatDate(state.date));
    lines.push(T('طابع التصميم: ') + T(toneLabels[state.tone] || state.tone));
    lines.push('');
    lines.push(T('الرسالة:'));
    lines.push(state.message || '—');
    lines.push('');
    lines.push(T('تفاصيل إضافية: ') + (state.photos.length ? (T('عندي ') + num(state.photos.length) + T(' صورة هبعتهم هنا.')) : T('مفيش صور، هبعت التفاصيل هنا.')));
    lines.push('');
    lines.push(T(CFG.orderClosing || 'ممكن أعرف التفاصيل والتكلفة؟'));
    return lines.join('\n');
  }

  /* ---------------- navigation ---------------- */
  function go(step) {
    if (step < 1 || step > total) return;
    state.step = step;
    render();
    var head = app.querySelector('.builder-head');
    if (head) {
      if (window.LAHZA_GLIDE) { window.LAHZA_GLIDE(head); return; }
      var y = head.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: y, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  if (nextBtn) nextBtn.addEventListener('click', function () {
    if (!validate(state.step)) return;
    go(state.step + 1);
  });
  if (prevBtn) prevBtn.addEventListener('click', function () { go(state.step - 1); });

  /* ---------------- photos: validate, preview and remove individually ---------------- */
  var photoInput = $('#photos');
  var MAX_PHOTOS = 6;
  var MAX_PHOTO_BYTES = 5 * 1024 * 1024;
  function renderPhotos() {
    var thumbs = $('#photoThumbs');
    if (thumbs) {
      thumbs.innerHTML = '';
      state.photos.forEach(function (p, index) {
        var item = document.createElement('div');
        item.className = 'photo-thumb-item';
        var img = document.createElement('img');
        img.src = p.url;
        img.alt = p.name;
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'photo-remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', 'حذف الصورة ' + p.name);
        remove.addEventListener('click', function () {
          URL.revokeObjectURL(p.url);
          state.photos.splice(index, 1);
          syncPhotoInput();
          renderPhotos();
        });
        item.appendChild(img);
        item.appendChild(remove);
        thumbs.appendChild(item);
      });
    }
    var countEl = $('#fileCount');
    if (countEl) countEl.textContent = state.photos.length ? (state.photos.length + ' من ٦ صور مختارة') : 'مفيش صور مختارة';
  }
  function syncPhotoInput() {
    if (!photoInput || typeof DataTransfer === 'undefined') return;
    try {
      var transfer = new DataTransfer();
      state.photos.forEach(function (p) { transfer.items.add(p.file); });
      photoInput.files = transfer.files;
    } catch (e) { /* Preview and order summary remain available on older browsers. */ }
  }
  if (photoInput) photoInput.addEventListener('change', function () {
    state.photos.forEach(function (p) { URL.revokeObjectURL(p.url); });
    state.photos = [];
    var selected = Array.prototype.slice.call(photoInput.files || []);
    var valid = selected.filter(function (file) {
      if (!file.type || file.type.indexOf('image/') !== 0) {
        window.LAHZA_TOAST('اختار ملفات صور فقط.');
        return false;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        window.LAHZA_TOAST('حجم الصورة الواحدة لازم يكون ٥ ميجابايت أو أقل.');
        return false;
      }
      return true;
    }).slice(0, MAX_PHOTOS);
    valid.forEach(function (file) {
      state.photos.push({ name: file.name, file: file, url: URL.createObjectURL(file) });
    });
    syncPhotoInput();
    renderPhotos();
    if (selected.length > MAX_PHOTOS) window.LAHZA_TOAST('٦ صور كحد أقصى. تم الاحتفاظ بأول ٦ صور صالحة.');
  });
  window.addEventListener('pagehide', function () {
    state.photos.forEach(function (p) { URL.revokeObjectURL(p.url); });
  });

  /* ---------------- message counter ---------------- */
  var msgInput = $('#message'), msgCount = $('#messageCount');
  if (msgInput && msgCount) msgInput.addEventListener('input', function () {
    msgCount.textContent = msgInput.value.length + ' / 600';
  });

  /* ---------------- order actions ---------------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        ta.remove();
        resolve();
      } catch (err) { reject(err); }
    });
  }

  var waBtn = $('#whatsappBtn');
  if (waBtn) waBtn.addEventListener('click', function () {
    var text = buildMessage();
    var number = (CFG.whatsappNumber || '').replace(/[^0-9]/g, '');
    var note = $('#orderNote');
    if (!number) {
      copyText(text).then(function () {
        if (note) note.textContent = CFG.missingNumberMessage || 'رقم واتساب لسه مش متضاف. ملخص الطلب اتنسخ، ابعته لنا على أي حاجة توصلنا.';
        window.LAHZA_TOAST('ملخص الطلب اتنسخ. الصقه في أي محادثة.');
      }).catch(function () {
        if (note) note.textContent = (CFG.missingNumberMessage || 'رقم واتساب لسه مش متضاف.') + ' انسخ الملخص من الزر اللي تحت.';
      });
      return;
    }
    var url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
    var savedLink = $('#giftLinkField');
    if (savedLink && savedLink.value) {
      try {
        var giftId = new URL(savedLink.value, location.href).searchParams.get('id');
        if (giftId) fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ giftId: giftId }) }).catch(function () {});
      } catch (e) { /* WhatsApp order remains available if order logging is unavailable. */ }
    }
    window.open(url, '_blank', 'noopener');
    if (note) note.textContent = 'فتحنا واتساب برسالة الطلب جاهزة. ابعت الرسالة وهنرد عليك بالتفاصيل والسعر.';
  });

  /* ---------------- gift link ---------------- */
  function b64url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function buildGiftUrl() {
    readFields();
    var data = {
      v: 1,
      to: state.personName,
      from: state.senderName,
      msg: state.message,
      exp: state.experience,
      tone: state.tone,
      occ: state.occasion
    };
    if (state.date) data.date = state.date;
    if (state.openAt) {
      var d = new Date(state.openAt);
      if (!isNaN(d.getTime())) data.at = d.toISOString();
    }
    if (state.togetherSince) data.since = state.togetherSince;
    var base = location.href.replace(/[^\/]*$/, '');
    return base + 'gift.html#d=' + encodeURIComponent(b64url(JSON.stringify(data)));
  }

  var makeLink = $('#makeGiftLink');
  if (makeLink) makeLink.addEventListener('click', function () {
    readFields();
    var note = $('#giftLinkNote');
    if (!state.personName || !state.message) {
      if (note) note.textContent = 'اكتب اسم الشخص والرسالة الأول، وبعدها اعمل اللينك.';
      return;
    }
    var out = $('#giftLinkOut');
    var field = $('#giftLinkField');
    var openA = $('#openGiftLink');
    var data = { to: state.personName, from: state.senderName, msg: state.message, exp: state.experience, tone: state.tone, occ: state.occasion, date: state.date, since: state.togetherSince };
    if (state.openAt) { var openDate = new Date(state.openAt); if (!isNaN(openDate.getTime())) data.at = openDate.toISOString(); }
    if (note) note.textContent = 'بنحفظ الهدية ونجهز الرابط…';
    if (makeLink) makeLink.disabled = true;
    fetch('/api/gifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (response) { if (!response.ok) throw new Error('API_UNAVAILABLE'); return response.json(); })
      .then(function (result) {
        window.LAHZA_PENDING_GIFT = { id: result.id, ownerToken: result.ownerToken };
        var uploads = [];
        if (state.photos.length && result.ownerToken) {
          var fd = new FormData(); state.photos.forEach(function (photo) { fd.append('files', photo.file, photo.name); });
          uploads.push(fetch('/api/gifts/' + encodeURIComponent(result.id) + '/media', { method: 'POST', headers: { 'Authorization': 'Bearer ' + result.ownerToken }, body: fd }).then(function (r) { if (!r.ok) throw new Error('UPLOAD_FAILED'); }));
        }
        return Promise.all(uploads).then(function () { return result; });
      })
      .then(function (result) {
        if (field) field.value = result.url;
        if (openA) openA.href = result.url;
        if (out) out.hidden = false;
        window.LAHZA_PENDING_GIFT = null;
        if (note) note.textContent = 'اتحفظت الهدية والصور، والرابط الدائم جاهز للمشاركة.';
        if (window.LAHZA_TOAST) window.LAHZA_TOAST('تم حفظ الهدية بنجاح.');
      })
      .catch(function () {
        var pending = window.LAHZA_PENDING_GIFT;
        if (pending) {
          fetch('/api/gifts/' + encodeURIComponent(pending.id), { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + pending.ownerToken } }).catch(function () {});
          window.LAHZA_PENDING_GIFT = null;
        }
        var url = buildGiftUrl();
        if (field) field.value = url;
        if (openA) openA.href = url;
        if (out) out.hidden = false;
        if (note) note.textContent = 'الخادم غير متصل حاليًا؛ ده رابط معاينة محلي لا يحفظ الصور أو الهدية على السيرفر.';
        if (window.LAHZA_TOAST) window.LAHZA_TOAST('تم إنشاء رابط معاينة مؤقت.');
      })
      .finally(function () { if (makeLink) makeLink.disabled = false; });
  });

  var copyLink = $('#copyGiftLink');
  if (copyLink) copyLink.addEventListener('click', function () {
    var field = $('#giftLinkField');
    if (!field || !field.value) return;
    copyText(field.value).then(function () {
      if (window.LAHZA_POP) window.LAHZA_POP(copyLink, 'تم النسخ');
      else if (window.LAHZA_TOAST) window.LAHZA_TOAST('لينك الهدية اتنسخ.');
    }).catch(function () { field.select(); });
  });

  var shareLink = $('#shareGiftLink');
  if (shareLink) shareLink.addEventListener('click', function () {
    var field = $('#giftLinkField');
    if (!field || !field.value) return;
    var text = 'هدية ليك: ' + field.value;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  var copyBtn = $('#copyOrderBtn');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    copyText(buildMessage()).then(function () {
      if (window.LAHZA_POP && copyBtn) window.LAHZA_POP(copyBtn, 'تم النسخ');
      else window.LAHZA_TOAST('ملخص الطلب اتنسخ.');
      var note = $('#orderNote');
      if (note) note.textContent = 'الملخص اتنسخ على جهازك. الصقه في واتساب أو أي محادثة.';
    }).catch(function () {
      window.LAHZA_TOAST('المتصفح منع النسخ. اختار النص وانسخه يدوي.');
    });
  });

  /* ---------------- preselect from a category card ---------------- */
  function preselect(map) {
    if (!map) return;
    var occ = form.querySelector('input[name="occasion"][value="' + map.occasion + '"]');
    if (occ) occ.checked = true;
    var exp = form.querySelector('input[name="experience"][value="' + map.experience + '"]');
    if (exp) exp.checked = true;
    readFields();
    state.step = 3;
    render();
    window.LAHZA_TOAST('جهزنا لك المناسبة وشكل التجربة. لو عايز تغيرهم ارجع.');
  }
  window.LAHZA_BUILDER = { preselect: preselect, state: state };

  if (form) form.addEventListener('submit', function (e) { e.preventDefault(); });

  document.addEventListener('lahza:lang', function () { render(); });

  render();
})();

/* ==== message-library.js ==== */
/* ==========================================================================
   LAHZA — مكتبة الكلام: short ready-made lines the customer can drop into
   the message box and edit. All lines are written for LAHZA, not copied.
   ========================================================================== */
(function () {
  'use strict';

  var LIB = [
    {
      key: 'love', ar: 'حب ورومانسية', en: 'Love',
      lines: [
        { ar: 'كل سنة وأنا بختارك من جديد، وكل مرة بختارك فيها بحس إني كسبت.', en: 'Every year I choose you again, and every time it feels like I won.' },
        { ar: 'مش محتاج مناسبة عشان أقولك إنك أحلى حاجة حصلتلي.', en: 'I do not need an occasion to tell you that you are the best thing that happened to me.' },
        { ar: 'لو رجع بيا الزمن، هختارك تاني بنفس الحماس.', en: 'If time went back, I would choose you again with the same excitement.' },
        { ar: 'أنا مش بحبك عشان حاجة بعينها، أنا بحبك وخلاص.', en: 'I do not love you for one particular thing. I just love you.' }
      ]
    },
    {
      key: 'birthday', ar: 'عيد ميلاد', en: 'Birthday',
      lines: [
        { ar: 'كل سنة وأنت طيب، وكل سنة وأنا معاك.', en: 'Happy birthday, and may I be beside you every year.' },
        { ar: 'النهارده يومك، وأنا مبسوط إنك موجود في حياتي.', en: 'Today is your day, and I am glad you are in my life.' },
        { ar: 'يا رب السنة الجاية تكون أحلى من اللي فاتت، وأنا أكون جنبك فيها.', en: 'May next year be better than the last, and may I be next to you in it.' },
        { ar: 'كبرت سنة، بس لسه نفس الشخص اللي بحبه.', en: 'You are a year older, and still the same person I love.' }
      ]
    },
    {
      key: 'anniversary', ar: 'ذكرى سنوية', en: 'Anniversary',
      lines: [
        { ar: 'سنة ورا سنة، ولسه بحس إننا في أول الطريق.', en: 'Year after year, and it still feels like the start of the road.' },
        { ar: 'النهارده ذكرى البداية، وكل يوم بعدها كان اختيار.', en: 'Today marks the beginning, and every day since has been a choice.' },
        { ar: 'مهما عدت السنين، اليوم ده يفضل أحلى يوم.', en: 'However many years pass, that day stays the best one.' }
      ]
    },
    {
      key: 'apology', ar: 'اعتذار', en: 'Apology',
      lines: [
        { ar: 'غلطت، وعارف إن الكلمة مش بتمسح، بس مفيش حد يستاهل زعلي قدك.', en: 'I got it wrong, and I know a word does not erase it, but no one deserves my sulking less than you.' },
        { ar: 'مش عايز الحق، عايز أرجعلك.', en: 'I do not want to be right. I want to come back to you.' },
        { ar: 'أنا آسف، وبجد مش هكررها.', en: 'I am sorry, and I truly will not do it again.' }
      ]
    },
    {
      key: 'congrats', ar: 'تهنئة وتخرج', en: 'Congratulations',
      lines: [
        { ar: 'مبروك، تعبت وإنت تستاهل كل حاجة حلوة.', en: 'Congratulations. You worked for it and you deserve every good thing.' },
        { ar: 'أول خطوة من طريق طويل، وأنا فخور بيك.', en: 'The first step of a long road, and I am proud of you.' },
        { ar: 'النجاح اللي جاي هيكون أحلى، وهكون أول اللي يزغرط.', en: 'The next success will be even sweeter, and I will be the first to cheer.' }
      ]
    },
    {
      key: 'friendship', ar: 'صداقة', en: 'Friendship',
      lines: [
        { ar: 'عدت سنين وإحنا سوا، وده أحلى استثمار.', en: 'Years have passed and we are still together. Best investment there is.' },
        { ar: 'الصحاب الحقيقين مش كتير، وأنا محظوظ إنك واحد منهم.', en: 'Real friends are few, and I am lucky you are one of them.' }
      ]
    }
  ];

  var host = document.getElementById('msgLibrary');
  var toggle = document.getElementById('msgLibraryToggle');
  var field = document.getElementById('message');
  if (!host || !toggle || !field) return;

  function lang() {
    try { return window.LAHZA_I18N ? window.LAHZA_I18N.lang() : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function toast(msg) {
    if (window.LAHZA_TOAST) window.LAHZA_TOAST(msg);
  }

  var open = false;
  var active = 'love';

  function render() {
    var en = lang() === 'en';
    var tabs = LIB.map(function (c) {
      return '<button type="button" class="lib-tab' + (c.key === active ? ' is-active' : '') +
        '" data-lib-cat="' + c.key + '" aria-pressed="' + (c.key === active) + '">' + (en ? c.en : c.ar) + '</button>';
    }).join('');
    var cat = LIB.filter(function (c) { return c.key === active; })[0] || LIB[0];
    var lines = cat.lines.map(function (l, i) {
      var text = en ? l.en : l.ar;
      return '<li><button type="button" class="lib-line" data-lib-line="' + i + '">' + text + '</button></li>';
    }).join('');
    host.innerHTML = '<div class="lib-tabs" role="group" aria-label="' + (en ? 'Message categories' : 'أقسام الكلام') + '">' + tabs + '</div>' +
      '<ul class="lib-lines" role="list">' + lines + '</ul>' +
      '<p class="lib-hint">' + (en ? 'Tap a line to drop it into the message box, then edit it however you like.' : 'دوس على أي جملة تتحط في خانة الرسالة، وعدّلها براحتك بعدها.') + '</p>';
  }

  host.addEventListener('click', function (e) {
    var tab = e.target.closest('[data-lib-cat]');
    if (tab) { active = tab.dataset.libCat; render(); return; }
    var line = e.target.closest('[data-lib-line]');
    if (line) {
      var cat = LIB.filter(function (c) { return c.key === active; })[0];
      var idx = parseInt(line.dataset.libLine, 10);
      var item = cat && cat.lines[idx];
      if (!item) return;
      var text = lang() === 'en' ? item.en : item.ar;
      field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.focus();
      try { field.setSelectionRange(text.length, text.length); } catch (err) {}
      toast(lang() === 'en' ? 'Added to your message. Edit it however you like.' : 'اتحطت في الرسالة. عدّلها براحتك.');
    }
  });

  toggle.addEventListener('click', function () {
    open = !open;
    host.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) render();
  });

  document.addEventListener('lahza:lang', function () { if (open) render(); });
})();
