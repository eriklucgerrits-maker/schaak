/* MAT.HISTORY aanvullen met versie 0.9.10. Laadt na history-0.9c.js; een versie die er al in staat wordt niet dubbel toegevoegd en nieuwe regels komen op de goede plek (nieuwste bovenaan). */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.10', date: '2026-12-24', nl: "Je kiest nu zelf je code: na je eerste keer inloggen, of via Profiel > Code wijzigen. De beheerder kan een nieuwe code maken. Veeg een spel op Home naar links voor remise of opgeven; helemaal doorvegen be\u00ebindigt het spel, met 5 seconden om het ongedaan te maken. Het gezin is van Home gehaald.", en: "You now choose your own code: after your first login, or via Profile > Change code. The admin can make a new code. Swipe a game on Home to the left for a draw or to resign; swiping all the way ends the game, with 5 seconds to undo it. The family block is gone from Home." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
