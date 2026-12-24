/* LAHZA — hero gift scene: hover peeks, tap opens, and it peeks on its own */
(function () {
  'use strict';
  var scene = document.getElementById('giftScene');
  if (!scene) return;
  if (window.matchMedia('(max-width: 900px)').matches) {
    /* phones show a still scene: tapping it opens the full envelope demo */
    var still = document.querySelector('.hero-scene-img');
    if (still) {
      var openDemo = function () {
        if (window.LAHZA_GALLERY) { window.LAHZA_GALLERY.open('envelope'); return; }
        var demos = document.getElementById('demos');
        if (demos) window.location.hash = '#demos';
      };
      still.addEventListener('click', openDemo);
      still.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDemo(); }
      });
    }
    return;
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hovered = false;
  var timer = null;

  function setOpen(on) {
    scene.classList.toggle('is-open', !!on);
    scene.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function isOpen() { return scene.classList.contains('is-open'); }

  /* pointer: hovering peeks it open, leaving closes it */
  scene.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'touch') return;
    hovered = true;
    scene.classList.remove('is-peek');
    setOpen(true);
  });
  scene.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'touch') return;
    hovered = false;
    setOpen(false);
  });

  /* tap / click toggles on touch and also works with a mouse */
  scene.addEventListener('click', function () {
    setOpen(!isOpen());
  });
  scene.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      setOpen(!isOpen());
    }
  });

  /* a slow self-peek so the card never looks like a still image */
  if (!reduce) {
    timer = window.setInterval(function () {
      if (hovered || isOpen() || document.hidden) return;
      scene.classList.add('is-peek');
      window.setTimeout(function () { scene.classList.remove('is-peek'); }, 1400);
    }, 5200);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && timer) { window.clearInterval(timer); timer = null; }
    else if (!document.hidden && !timer && !reduce) {
      timer = window.setInterval(function () {
        if (hovered || isOpen() || document.hidden) return;
        scene.classList.add('is-peek');
        window.setTimeout(function () { scene.classList.remove('is-peek'); }, 1400);
      }, 5200);
    }
  });
})();
