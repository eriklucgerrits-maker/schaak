/* MAT.HISTORY aanvullen met versie 0.9.14. Laadt na history-0.9g.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.14', date: '2026-12-24', nl: "Nieuw spel: Beverbende, een kaartspel met verborgen kaarten. Speel het tegen een van jullie of tegen de computer (drie niveaus), kies zelf het aantal rondes of speel oneindig door, en zet de geheugenhulp aan als je wilt zien wat je al gezien hebt.", en: "New game: Beverbende, a card game with hidden cards. Play it against one of you or against the computer (three levels), choose the number of rounds or play endlessly, and turn on the memory aid if you want to see what you have already seen." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
