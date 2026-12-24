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
