/* MAT.HISTORY aanvullen met de versies 0.9.19 tot en met 0.9.22. Laadt na history-0.9l.js; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [{ version: '0.9.22', date: '2026-12-25', nl: "Nieuw: de pagina Week, een eigen tab in de onderste balk naast Home, Spellen en Chat (alleen voor het gezin). Het overzicht toont vanavond, wat aandacht vraagt, het weekmenu, de boodschappen en jouw taken in een oogopslag. Slim invullen van het menu, ingredienten voor de boodschappen en een winkelmodus.", en: "New: the Week page, its own tab in the bottom bar next to Home, Games and Chat (family only). The overview shows tonight, what needs attention, the weekly menu, the groceries and your tasks at a glance. Smart menu filling, ingredients for the groceries and a shopping mode." }, { version: '0.9.21', date: '2026-12-25', nl: "Meldingen voor Gezin: je krijgt een melding als iemand je een taak geeft, en op zondagochtend om 8 uur een herinnering om boodschappen te doen. Aan of uit te zetten bij de meldingen (Gezin).", en: "Notifications for Family: you get a notification when someone gives you a task, and a grocery reminder on Sunday morning at 8. Can be turned on or off in the notification settings (Family)." }, { version: '0.9.20', date: '2026-12-25', nl: "Gezin heeft nu een eigen overzicht met vier subpagina's: Weekmenu, Boodschappen, Taken en Geschiedenis. Op het overzicht zie je vanavond en de week op een rij, voeg je snel iets toe en zie je wat vandaag aandacht vraagt.", en: "Family now has its own overview with four subpages: Weekly menu, Groceries, Tasks and History. The overview shows tonight and the week at a glance, lets you add things quickly and shows what needs attention today." }, { version: '0.9.19', date: '2026-12-25', nl: "Nieuw: Gezin, alleen voor Erik, Eva, Oscar en Hanna. Een weekmenu van zondag tot en met zaterdag met ideeen en stemmen, een gedeelde boodschappenlijst en taken die je aan elkaar kunt geven. Weken die geweest zijn gaan vanzelf naar de geschiedenis.", en: "New: Family, only for Erik, Eva, Oscar and Hanna. A weekly menu from Sunday to Saturday with ideas and votes, a shared grocery list and tasks you can give to each other. Weeks that have passed move to the history by themselves." }];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
