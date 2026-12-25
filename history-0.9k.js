/* MAT.HISTORY aanvullen met versie 0.9.17. Laadt na history-0.9j.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.17', date: '2026-12-25', nl: "Op Home zijn alle partij-blokken precies even groot als het blok Verder waar je was: dezelfde hoogte, hetzelfde icoon en dezelfde tekstkolom, bij elk spel.", en: "On Home all game blocks are exactly as big as the Continue where you left off block: same height, same icon and same text column, for every game." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
