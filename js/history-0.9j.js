/* MAT.HISTORY aanvullen met versie 0.9.16. Laadt na history-0.9i.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.16', date: '2026-12-25', nl: "Beverbende met de echte kaarten en met animaties: je ziet wie een kaart pakt, wie wat ruilt, wie spiekt en wie klopt. De beurt van de computer speelt rustig af (tik om over te slaan) en je kunt de animaties en het cijfer op de kaarten in het menu uitzetten.", en: "Beverbende with the real cards and with animations: you see who draws a card, who swaps what, who peeks and who knocks. The computer turn plays calmly (tap to skip) and you can turn the animations and the number on the cards off in the menu." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
