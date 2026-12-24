/* HEEO - de naam van de app (0.9.6). De app heette eerst MAT. Veel teksten staan in vertaalbestanden die hier niet allemaal worden aangepast;
   dit bestand laadt direct na core.js en zet in elke vertaalde tekst het woord MAT om in HEEO, zodat er nergens een oude naam blijft staan.
   Het verandert geen sleutels, opslagnamen (mat.*) of bestandsnamen, en laat berichten van spelers met rust (die gaan niet door MAT.t). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var NAME = 'HEEO', orig = (typeof MAT.t === 'function') ? MAT.t : null;
  MAT.APP_NAME = NAME;
  function swap(s) { return (typeof s === 'string' && s.indexOf('MAT') >= 0) ? s.replace(/\bMAT\b/g, NAME) : s; }
  function wrapped(k, p) { return swap(orig ? orig(k, p) : k); }
  /* MAT.t wordt hier vervangen. Bestanden die MAT.t daarna in een variabele bewaren (zoals pages.js) krijgen dus meteen deze versie.
     Wordt MAT.t later nog eens toegewezen, dan nemen we die als nieuwe bron en blijft de vervanging actief. */
  try {
    Object.defineProperty(MAT, 't', { configurable: true, enumerable: true, get: function () { return wrapped; }, set: function (f) { if (typeof f === 'function' && f !== wrapped) orig = f; } });
  } catch (e) { if (orig) MAT.t = wrapped; }
  /* de kleine versieregel onder het menu wordt door menu.js met een vaste tekst gezet ("MAT 0.9.5"); die zetten we om */
  function fixVersion(el) { var s = el && el.textContent; if (s && s.indexOf('MAT ') === 0) el.textContent = NAME + ' ' + s.slice(4); }
  var watched = null;
  function watch() {
    var el = document.getElementById('mat-nav-version'); if (!el) return;
    fixVersion(el);
    if (watched === el || !window.MutationObserver) return;
    watched = el; new window.MutationObserver(function () { fixVersion(el); }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  if (MAT.onRender) MAT.onRender(function () { watch(); setTimeout(watch, 0); setTimeout(watch, 300); });
})();
