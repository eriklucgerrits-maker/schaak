/* MAT.HISTORY aanvullen met versie 0.9.9. Laadt na history-0.9b.js; een versie die er al in staat wordt niet dubbel toegevoegd en nieuwe regels komen op de goede plek (nieuwste bovenaan). */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.9', date: '2026-12-24', nl: 'HEEO is nu een gezinsapp. Inloggen doe je met je foto en je code, Home toont het gezin, je laatste chats en je lopende spelletjes, en het profiel is opgeruimd (tik op je foto om hem te wijzigen). Er is geen rating of ranglijst meer, alleen je eigen records. Home en de zettenlijst bij het schaken haperen niet meer.', en: 'HEEO is now a family app. You log in with your photo and your code, Home shows the family, your latest chats and your running games, and the profile is tidied up (tap your photo to change it). There is no rating or leaderboard any more, only your own records. Home and the move list in chess no longer stutter.' }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
