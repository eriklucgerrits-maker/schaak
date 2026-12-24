/* MAT.HISTORY aanvullen met versie 0.9.8 (groepschat). Laadt NA history-0.9.js; een versie die er al in staat wordt niet dubbel toegevoegd en nieuwe regels komen op de goede plek (nieuwste bovenaan). */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.8', date: '2026-12-24', nl: 'Groepschat: maak een groep met meerdere spelers, geef hem een naam en praat met elkaar. Je ziet wie wat schrijft, wie het gelezen heeft, en je kunt deelnemers toevoegen, verwijderen of de groep verlaten. Meldingen tonen Naam in Groep: bericht.', en: 'Group chat: create a group with several players, give it a name and talk together. You see who writes what and who has read it, and you can add or remove members or leave the group. Notifications show Name in Group: message.' }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
