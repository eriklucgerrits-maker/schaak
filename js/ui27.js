/* MAT 0.7 – iOS-gedrag: pop-ups naar beneden wegvegen, toetsenbord-ruimte, themakeuze. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  MAT.act = MAT.act || {};

  /* ruimte boven het toetsenbord (chat) */
  function vv() {
    var v = window.visualViewport, r = document.documentElement.style; if (!v) return;
    var kb = Math.max(0, window.innerHeight - v.height - v.offsetTop);
    r.setProperty('--vvh', Math.round(v.height) + 'px'); r.setProperty('--kb', kb > 80 ? Math.round(kb) + 'px' : '0px');
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', vv); window.visualViewport.addEventListener('scroll', vv); vv(); }

  MAT.act['theme.set'] = function (el) { if (MAT.theme) MAT.theme.set(el.getAttribute('data-v')); if (MAT.render) MAT.render({ keepScroll: true }); };

  /* ---- pop-up omlaag vegen om te sluiten ---- */
  var drag = null;
  function host() { return document.getElementById('sheet-host'); }
  function scrolledAway(el, stop) {
    while (el && el !== stop) {
      if (el.scrollHeight > el.clientHeight + 1 && el.scrollTop > 0) { var o = getComputedStyle(el).overflowY; if (o === 'auto' || o === 'scroll') return true; }
      el = el.parentNode;
    }
    return false;
  }
  document.addEventListener('touchstart', function (e) {
    var h = host(); drag = null;
    if (!h || h.hidden || e.touches.length !== 1 || !e.target.closest) return;
    var sheet = e.target.closest('#sheet-host .sheet'); if (!sheet) return;
    var y = e.touches[0].clientY, grab = !!e.target.closest('.sheet-grab, .sheet-title, .chat-sheet-head');
    if (!grab && e.target.closest('input,textarea,select,.chat-list,.chat-quick,[data-noswipe]')) return;
    var eligible = grab || (y - sheet.getBoundingClientRect().top < 84) || !scrolledAway(e.target, sheet.parentNode);
    drag = { sheet: sheet, y0: y, dy: 0, v: 0, lastY: y, lastT: Date.now(), active: false, eligible: eligible };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!drag || !drag.eligible || e.touches.length !== 1) return;
    var y = e.touches[0].clientY, dy = y - drag.y0;
    if (!drag.active) {
      if (dy > 10) { drag.active = true; drag.sheet.style.transition = 'none'; }
      else { if (dy < -10) drag = null; return; }
    }
    if (e.cancelable) e.preventDefault();
    var now = Date.now(); drag.v = (y - drag.lastY) / Math.max(1, now - drag.lastT); drag.lastY = y; drag.lastT = now;
    drag.dy = Math.max(0, dy); drag.sheet.style.transform = 'translateY(' + drag.dy + 'px)';
    var bd = host() && host().querySelector('.sheet-backdrop'); if (bd) { bd.style.transition = 'none'; bd.style.opacity = String(Math.max(0, 1 - drag.dy / ((drag.sheet.offsetHeight || 400) * 1.1))); }
  }, { passive: false });
  function end() {
    if (!drag) return; var d = drag; drag = null; if (!d.active) return;
    var h = d.sheet.offsetHeight || 400, bd = host() && host().querySelector('.sheet-backdrop');
    var close = (d.dy > Math.min(130, h * 0.28) || d.v > 0.55) && !(MAT.ui && MAT.ui._locked);
    if (close) {
      d.sheet.style.transition = 'transform .24s cubic-bezier(.4,0,1,1)'; d.sheet.style.transform = 'translateY(' + (h + 80) + 'px)';
      if (bd) { bd.style.transition = 'opacity .2s'; bd.style.opacity = '0'; }
      setTimeout(function () { if (MAT.ui) MAT.ui.closeSheet(); }, 180);
    } else {
      d.sheet.style.transition = 'transform .4s cubic-bezier(.34,1.56,.64,1)'; d.sheet.style.transform = '';
      if (bd) { bd.style.transition = 'opacity .25s'; bd.style.opacity = ''; }
      setTimeout(function () { d.sheet.style.transition = ''; if (bd) bd.style.transition = ''; }, 420);
    }
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });
})();
