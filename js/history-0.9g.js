/* MAT.HISTORY aanvullen met versie 0.9.13. Laadt na history-0.9f.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.13', date: '2026-12-24', nl: "De zwarte strook onderin is aangepakt: de pagina vraagt nu de volle schermhoogte, en de strook (als iOS die toch laat staan) heeft de kleur van de onderkant van je achtergrond in plaats van zwart.", en: "The black strip at the bottom is addressed: the page now asks for the full screen height, and the strip (if iOS still leaves one) takes the colour of the bottom of your background instead of black." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
