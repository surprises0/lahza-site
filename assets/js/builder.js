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
      d.classList.toggle('is-active', i + 1 === state.step);
      d.classList.toggle('is-done', i + 1 < state.step);
    });
    if (progress) progress.style.width = (state.step / total * 100) + '%';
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
      ['الصور', state.photos.length ? (state.photos.length + ' صورة — هتترفع وتتحفظ في قاعدة بيانات D1') : 'مفيش صور مضافة'],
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

  /* ---------------- photos ---------------- */
  var photoInput = $('#photos');
  if (photoInput) photoInput.addEventListener('change', function () {
    state.photos.forEach(function (p) { URL.revokeObjectURL(p.url); });
    state.photos = [];
    var files = Array.prototype.slice.call(photoInput.files || []).slice(0, 6);
    files.forEach(function (file) {
      state.photos.push({ name: file.name, file: file, url: URL.createObjectURL(file) });
    });
    var thumbs = $('#photoThumbs');
    if (thumbs) {
      thumbs.innerHTML = '';
      state.photos.forEach(function (p) {
        var img = document.createElement('img');
        img.src = p.url; img.alt = p.name;
        thumbs.appendChild(img);
      });
    }
    var countEl = $('#fileCount');
    if (countEl) countEl.textContent = files.length ? (files.length + ' صور مختارة') : 'مفيش صور مختارة';
    if (files.length === 0) return;
    if (photoInput.files.length > 6) window.LAHZA_TOAST('٦ صور كحد أقصى في المعاينة. الباقي ابعته على واتساب.');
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
    window.open(url, '_blank', 'noopener');
    if (note) note.textContent = 'فتحنا واتساب برسالة الطلب جاهزة. ابعت الرسالة وهنرد عليك بالتفاصيل والسعر.';
  });

  /* ---------------- gift link: real D1 record, random id only ---------------- */
  var makeLink = $('#makeGiftLink');
  if (makeLink) makeLink.addEventListener('click', function () {
    readFields();
    var note = $('#giftLinkNote');
    if (!state.personName || !state.message) {
      if (note) note.textContent = 'اكتب اسم الشخص والرسالة الأول، وبعدها اعمل اللينك.';
      return;
    }
    makeLink.disabled = true;
    if (note) note.textContent = 'بنحفظ الهدية والصور في قاعدة بيانات D1 ونجهز الرابط…';
    var data = { to: state.personName, from: state.senderName, msg: state.message, exp: state.experience, tone: state.tone, occ: state.occasion, date: state.date, since: state.togetherSince };
    fetch('/api/gifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error('API'); return r.json(); })
      .then(function (result) {
        var done = Promise.resolve();
        if (state.photos.length) {
          var fd = new FormData();
          state.photos.forEach(function (photo) { fd.append('files', photo.file, photo.name); });
          done = fetch('/api/gifts/' + encodeURIComponent(result.id) + '/media', { method: 'POST', headers: { 'Authorization': 'Bearer ' + result.ownerToken }, body: fd })
            .then(function (r) { if (!r.ok) throw new Error('UPLOAD'); });
        }
        return done.then(function () { return result; });
      })
      .then(function (result) {
        var field = $('#giftLinkField'), openA = $('#openGiftLink'), out = $('#giftLinkOut');
        if (field) field.value = result.url;
        if (openA) openA.href = result.url;
        if (out) out.hidden = false;
        if (note) note.textContent = 'اتحفظت الهدية والصور في قاعدة بيانات D1، والرابط فيه معرّف عشوائي بس.';
      })
      .catch(function () {
        if (note) note.textContent = 'حصلت مشكلة في حفظ الهدية على السيرفر. جرّب تاني.';
      })
      .finally(function () { makeLink.disabled = false; });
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
