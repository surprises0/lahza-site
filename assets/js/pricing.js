/* ==========================================================================
   LAHZA — pricing: drop real numbers into assets/js/config.js and the cards
   show them; while a price is null the card keeps "عرض سعر".
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.LAHZA_CONFIG || {};
  var P = CFG.pricing || {};
  var tiers = P.tiers || {};
  var addons = P.addons || {};
  var currency = P.currency || '';
  var fromLabel = P.fromLabel || '';

  function fmt(entry) {
    if (!entry || entry.price == null || entry.price === '') return null;
    var n = entry.price;
    var num = (typeof n === 'number') ? String(n) : String(n);
    var parts = [];
    if (entry.from !== false && fromLabel) parts.push(fromLabel);
    parts.push(num);
    if (currency) parts.push(currency);
    return parts.join(' ');
  }

  function fill(selector, entry) {
    var text = fmt(entry);
    if (!text) return;
    [].slice.call(document.querySelectorAll(selector)).forEach(function (el) {
      el.textContent = text;
      el.classList.add('has-price');
    });
  }

  Object.keys(tiers).forEach(function (k) { fill('[data-price="' + k + '"]', tiers[k]); });
  Object.keys(addons).forEach(function (k) { fill('[data-addon-price="' + k + '"]', addons[k]); });
})();
