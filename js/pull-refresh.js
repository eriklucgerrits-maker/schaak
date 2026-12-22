/* MAT pull-to-refresh: trek bovenaan een pagina omlaag om de nieuwste gegevens op te halen.
   Niet op het 3D-bord, in pop-ups, invoervelden of tijdens een gevecht (daar blijft de gewone bediening). */
(function () {
  'use strict';
  var start = null, busy = false, indicator = null;
  function show(t) {
    if (!indicator) { indicator = document.createElement('div'); indicator.id = 'mat-pull'; indicator.setAttribute('role', 'status'); indicator.setAttribute('aria-live', 'polite'); document.body.appendChild(indicator); }
    indicator.textContent = t; indicator.classList.add('visible');
  }
  function hide() { if (indicator) indicator.classList.remove('visible'); }
  document.addEventListener('touchstart', function (e) {
    if (busy || e.touches.length !== 1 || (window.scrollY || 0) > 2 || e.target.closest('.board-wrap,#sheet-host,input,textarea,select,.cinematic-hud')) { start = null; return; }
    start = { y: e.touches[0].clientY, x: e.touches[0].clientX };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!start || e.touches.length !== 1) return;
    var dy = e.touches[0].clientY - start.y, dx = e.touches[0].clientX - start.x;
    if (Math.abs(dx) > 45) { start = null; hide(); return; }
    if (dy > 30 && (window.scrollY || 0) < 3) show(dy > 85 ? 'Loslaten om te verversen' : 'Trek omlaag om te verversen');
  }, { passive: true });
  document.addEventListener('touchend', async function (e) {
    if (!start) return;
    var t = e.changedTouches && e.changedTouches[0], dy = (t ? t.clientY : start.y) - start.y; start = null;
    if (dy < 85) { hide(); return; }
    if (busy) return; busy = true; show('Verversen\u2026');
    try {
      if (window.MAT && MAT.store && MAT.store.refresh) await MAT.store.refresh();
      if (window.MAT && MAT.render) MAT.render({ keepScroll: true });
      show('Bijgewerkt');
    } catch (err) { show('Verversen mislukt'); }
    setTimeout(function () { hide(); busy = false; }, 850);
  }, { passive: true });
  document.addEventListener('touchcancel', function () { start = null; hide(); });
})();
