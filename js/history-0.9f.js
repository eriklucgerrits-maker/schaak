/* MAT.HISTORY aanvullen met versie 0.9.12. Laadt na history-0.9e.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.12', date: '2026-12-24', nl: "Rustiger en strakker: de achtergrond loopt nu tot bovenaan achter de statusbalk. Wisselen tussen Home, Spellen en Chat gaat zacht, de kaarten Verder waar je was op Spellen staan er meteen, en je foto rechtsboven is weer een cirkel.", en: "Calmer and tighter: the background now runs all the way up behind the status bar. Switching between Home, Games and Chat is smooth, the Continue cards on Games appear straight away, and your photo at the top right is a circle again." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
