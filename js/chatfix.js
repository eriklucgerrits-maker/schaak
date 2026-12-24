/* HEEO chatfix (0.9.6) - het gesprek in de chat gedraagt zich nu zoals je verwacht. Laadt NA chat.js en wijzigt dat bestand niet.
   Oorzaak van het "chat opent bovenaan": MAT.render (core.js) zet het scrollen direct NA het openen van een pagina terug naar boven
   (window.scrollTo(0, scroll)), en dat overschrijft het scrollen naar beneden dat chat.js zelf al deed. Daarom:
   1  na het openen van een gesprek blijft de pagina onderaan staan tot de indeling klaar is (of tot je zelf scrolt);
   2  komt het toetsenbord omhoog, dan blijft het nieuwste bericht zichtbaar boven de invoerbalk, en zakt het toetsenbord weer netjes;
   3  tik op het gesprek (niet op knoppen of de invoerbalk) en het toetsenbord gaat weg;
   4  de invoerbalk groeit mee (antwoordbalk, meerdere regels, emoji's) zonder dat de laatste berichten erachter verdwijnen;
   5  veeg naar links en je bent terug bij al je chats. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var KEY = null, stick = true, touched = false, timers = [], ro = null, roEl = null, sw = null, tap = null, styled = false;

  function conv() { var r = MAT.route && MAT.route(); return !!(r && r.name === 'chat' && r.id); }
  function docH() { var b = document.body, e = document.documentElement; return Math.max(b ? b.scrollHeight : 0, e ? e.scrollHeight : 0); }
  function scrolled() { return window.scrollY || window.pageYOffset || 0; }
  function near(px) { return window.innerHeight + scrolled() >= docH() - (px == null ? 160 : px); }
  function toBottom() { window.scrollTo(0, docH()); }
  function clear() { var i; for (i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
  function inputFocused() { var a = document.activeElement; return !!(a && a.classList && a.classList.contains('cv-input')); }
  function blurInput() { var a = document.activeElement; if (a && a.classList && a.classList.contains('cv-input') && a.blur) a.blur(); }
  function sheetOpen() { return !!(MAT.ui && MAT.ui.isSheetOpen && MAT.ui.isSheetOpen()); }

  /* blijf onderaan terwijl de pagina nog indeling krijgt (animatie, lettertypen, foto's, toetsenbord) */
  function follow(delays) {
    var d = delays || [0, 60, 180, 400, 800, 1400], i;
    clear(); toBottom();
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { if (conv() && stick && !touched) toBottom(); });
    for (i = 0; i < d.length; i++) (function (ms) { timers.push(setTimeout(function () { if (conv() && stick && !touched) toBottom(); }, ms)); })(d[i]);
  }
  function followKeyboard() { follow([0, 80, 200, 400, 700]); }

  /* ---------- ruimte onder de berichten = hoogte van de invoerbalk (die kan groeien) ---------- */
  function addStyle() {
    if (styled) return; styled = true;
    var st = document.createElement('style'); st.setAttribute('data-mat', 'chatfix');
    st.textContent = '.cv-page .cv-list{padding-bottom:calc(var(--dock-h,90px) + var(--sa-b,0px) + 30px + var(--kb,0px))!important}' +
      '.cv-page .cv-dock{-webkit-transform:translateZ(0);transform:translateZ(0)}';
    document.head.appendChild(st);
  }
  function setDock(h) { try { document.documentElement.style.setProperty('--dock-h', h + 'px'); } catch (e) {} }
  function watchDock() {
    unwatchDock(); var dock = document.querySelector('.cv-page .cv-dock'); if (!dock) return;
    function upd() { setDock(Math.ceil(dock.getBoundingClientRect().height)); if (stick && conv()) toBottom(); }
    upd(); roEl = dock;
    if (window.ResizeObserver) { ro = new window.ResizeObserver(function () { upd(); }); ro.observe(dock); }
  }
  function unwatchDock() { if (ro) { try { ro.disconnect(); } catch (e) {} } ro = null; roEl = null; try { document.documentElement.style.removeProperty('--dock-h'); } catch (e2) {} }

  /* ---------- openen van een gesprek ---------- */
  function onRender(r) {
    if (r && r.name === 'chat' && r.id) {
      if (KEY !== r.id) { KEY = r.id; stick = true; touched = false; addStyle(); watchDock(); follow(); }
      else if (!roEl || !document.body.contains(roEl)) watchDock();
    } else if (KEY) { KEY = null; clear(); unwatchDock(); blurInput(); }
  }
  if (MAT.onRender) MAT.onRender(onRender);

  /* zelf scrollen = niet meer automatisch naar beneden; weer onderaan = wel weer meelopen */
  function userTouch(e) {
    if (!conv()) return;
    var el = e && e.target;
    if (el && el.closest && el.closest('.cv-composer,.cv-emojis,.cv-bar')) return;
    touched = true; clear();
  }
  document.addEventListener('touchstart', userTouch, { passive: true });
  document.addEventListener('wheel', userTouch, { passive: true });
  window.addEventListener('scroll', function () { if (conv() && touched) stick = near(); }, { passive: true });

  /* ---------- toetsenbord ---------- */
  document.addEventListener('focusin', function (e) {
    if (!conv()) return; var t = e.target;
    if (t && t.classList && t.classList.contains('cv-input')) { stick = near(240); touched = false; followKeyboard(); }
  });
  document.addEventListener('focusout', function (e) {
    if (!conv()) return; var t = e.target;
    if (t && t.classList && t.classList.contains('cv-input')) setTimeout(function () { if (conv() && !inputFocused() && stick) { touched = false; followKeyboard(); } }, 50);
  });
  function onVV() { if (conv() && stick) { touched = false; followKeyboard(); } }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', onVV); window.visualViewport.addEventListener('scroll', onVV); }

  /* ---------- tik op het gesprek: toetsenbord weg ---------- */
  var KEEP = '.cv-composer,.cv-bar,.cv-emojis,.cv-down,.cv-more,.cv-search,#sheet-host,a,button,input,textarea,select,label,[data-act],[data-a],[data-q],[data-rx],.cm-q,.rx,.cm-img,.cv-top';
  document.addEventListener('touchstart', function (e) {
    tap = null; if (!conv() || e.touches.length !== 1) return;
    tap = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), el: e.target };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var s = tap; tap = null; if (!s || !conv() || !inputFocused()) return;
    var c = e.changedTouches && e.changedTouches[0]; if (!c) return;
    if (Math.abs(c.clientX - s.x) > 10 || Math.abs(c.clientY - s.y) > 10 || Date.now() - s.t > 600) return;   /* scrollen of lang indrukken is geen tik */
    if (!s.el || !s.el.closest || s.el.closest(KEEP)) return;
    blurInput();
  }, { passive: true });

  /* ---------- veeg naar links: terug naar al je chats ---------- */
  document.addEventListener('touchstart', function (e) {
    sw = null; if (!conv() || e.touches.length !== 1 || sheetOpen()) return;
    var el = e.target; if (!el || !el.closest || el.closest('input,textarea,select,.cv-emojis,.cv-bar,.cv-search,#sheet-host,.pv')) return;
    sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var s = sw; sw = null; if (!s || !conv() || sheetOpen()) return;
    var c = e.changedTouches && e.changedTouches[0]; if (!c) return;
    var dx = c.clientX - s.x, dy = c.clientY - s.y;
    if (dx <= -80 && Math.abs(dx) >= 2.2 * Math.abs(dy) && Date.now() - s.t <= 900) { blurInput(); if (MAT.go) MAT.go('chat'); }
  }, { passive: true });

  MAT.chatfix = { version: '0.9.6', follow: follow, near: near };
})();
