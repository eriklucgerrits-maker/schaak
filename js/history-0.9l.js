/* MAT.HISTORY aanvullen met versie 0.9.18. Laadt na history-0.9k.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.18', date: '2026-12-25', nl: "De chat in WhatsApp-stijl: een grote kop Chat, vlakke rijen met de tijd rechts en de teller eronder, bubbels met de tijd erin en een staart (in een donkere tint van je accent), een pil met foto en naam bovenin en losse ronde knoppen onderin. Alle functies zijn hetzelfde gebleven.", en: "The chat in WhatsApp style: a large Chat title, flat rows with the time on the right and the counter below it, bubbles with the time inside and a tail (in a dark shade of your accent), a pill with photo and name at the top and separate round buttons at the bottom. All features are unchanged." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
