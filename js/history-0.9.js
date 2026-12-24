/* MAT.HISTORY aanvullen met de versies 0.9.x. Dit bestand laadt NA history.js en laat alle oudere regels staan; een versie die er al in staat wordt niet dubbel toegevoegd. */
(function () {
  'use strict';
  window.MAT = window.MAT || {};
  var H = window.MAT.HISTORY = window.MAT.HISTORY || [];
  var add = [
    { version: '0.9.7', date: '2026-12-24', nl: 'De chat flikkert niet meer. Bij het openen van een gesprek stond de invoerbalk even te hoog en sprong dan naar beneden; dat is opgelost. Met het toetsenbord open kun je weer rustig omhoog scrollen. De bewegende achtergrond en de vervaging achter de berichten staan stil zolang je in een gesprek bent.', en: 'The chat no longer flickers. When opening a conversation the input bar sat too high for a moment and then jumped down; that is fixed. With the keyboard open you can scroll up calmly again. The moving background and the blur behind the messages are paused while you are in a conversation.' },
    { version: '0.9.6', date: '2026-12-24', nl: 'De app heet nu HEEO, met een nieuw, fris icoon. De chat opent weer onderaan, het toetsenbord gaat weg als je op het gesprek tikt, en met een veeg naar links ga je terug naar al je chats. Meldingen tonen nu Naam: bericht.', en: 'The app is now called HEEO, with a new fresh icon. The chat opens at the bottom again, the keyboard closes when you tap the conversation, and a swipe to the left takes you back to all your chats. Notifications now show Name: message.' },
    { version: '0.9.5', date: '2026-12-24', nl: 'Meldingen op je telefoon: berichten, uitdagingen, wie aan zet is, remise- en terugneemverzoeken, de uitslag van een partij en bijna geen tijd meer. Per soort aan of uit, tekst verbergen, stille uren, en een testknop bij Profiel > Meldingen.', en: 'Notifications on your phone: messages, challenges, whose turn it is, draw and take-back requests, game results and low time. Per type on or off, hide text, quiet hours, and a test button under Profile > Notifications.' },
    { version: '0.9.4', date: '2026-12-23', nl: 'Schaakbord van bovenaf: kies onder het bord tussen 3D (schuin), Boven (3D van bovenaf) en 2D (plat, met eigen stukken). Je keuze wordt onthouden.', en: 'Chess board from above: choose below the board between 3D (tilted), Top (3D from above) and 2D (flat, with its own pieces). Your choice is remembered.' },
    { version: '0.9.3', date: '2026-12-23', nl: 'Schaken: zet terugnemen vragen, tijd per zet, lijst met zetten om door te lopen, tip en uitleg van de zet van de computer. Vechtscène: elk stuk een eigen houw, nog eens kijken en een instelling wanneer je de scène ziet.', en: 'Chess: ask to take back a move, time per move, a move list you can step through, tips and explanations of the computer moves. Fight scene: every piece has its own cut, watch again, and a setting for when the scene shows.' },
    { version: '0.9.2', date: '2026-12-23', nl: 'Vechtscène in first person: alleen de twee stukken in een donkere arena, het zwaard zwaait door het midden en het stuk wordt echt doorgesneden. Pion en loper zien er nu duidelijk verschillend uit.', en: 'First-person fight scene: only the two pieces in a dark arena, the sword cuts right through the middle and the piece is really split. Pawn and bishop now look clearly different.' },
    { version: '0.9.1', date: '2026-12-23', nl: 'Profiel onder de foto rechtsboven, mooier live-bolletje, menu met drie tabs en alle spellen in het Neo-uiterlijk.', en: 'Profile under the top-right photo, nicer live dot, three-tab menu and all games in the Neo look.' }
  ];
  function num(v) { var p = String(v).split('.'); return (+p[0] || 0) * 10000 + (+p[1] || 0) * 100 + (+p[2] || 0); }
  /* elke ontbrekende versie komt vóór de eerste regel met een lager versienummer (nieuwste bovenaan) */
  add.forEach(function (e) {
    var dup = false, k, at = H.length;
    for (k = 0; k < H.length; k++) if (H[k].version === e.version) dup = true;
    if (dup) return;
    for (k = 0; k < H.length; k++) if (num(H[k].version) < num(e.version)) { at = k; break; }
    H.splice(at, 0, e);
  });
})();
