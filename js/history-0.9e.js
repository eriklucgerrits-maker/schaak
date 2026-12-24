/* MAT.HISTORY aanvullen met versie 0.9.11. Laadt na history-0.9d.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.11', date: '2026-12-24', nl: "Meer kleuren: acht nieuwe accentkleuren en een eigen kleur. Kies een achtergrond voor de app en voor de chat (maan, zon, groene weide, winter, zon en strand, woestijn, stad bij nacht, jungle) of gebruik een eigen foto. Spelmodus laat bij een spel alleen het spel zien. Het meldingenblad is netjes uitgelijnd.", en: "More colours: eight new accent colours and your own colour. Choose a background for the app and for the chat (moon, sun, green meadow, winter, sun and beach, desert, city at night, jungle) or use your own photo. Game mode shows only the game while you play. The notifications sheet is neatly aligned." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
