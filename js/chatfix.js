/* HEEO chatfix (0.9.7) - het gesprek in de chat gedraagt zich rustig en netjes. Laadt NA chat.js en wijzigt dat bestand niet.

   Wat het doet
   1  Een gesprek opent onderaan (core.js zet het scrollen na het openen terug naar boven, dat wordt direct hersteld).
   2  Geen flikkering bij het openen: neo.css laat elke nieuwe pagina 0,44 s inschuiven met een transform. Zolang die animatie
      loopt (en nog ruim daarna) telt de pagina als referentie voor alles wat position:fixed is, dus de invoerbalk stond even
      ruim 60 px te hoog en sprong dan naar beneden. In een gesprek staat die inschuif-animatie daarom uit.
   3  Lichter voor iOS: de bewegende achtergrond (aurora) staat stil en de vervaging achter de berichtbellen staat uit zolang je in
      een gesprek bent (de bellen zien er hetzelfde uit; de invoerbalk behoudt zijn glas-effect). Tientallen vervaagde bellen op
      een bewegende achtergrond zijn voor Safari erg zwaar.
   4  Het toetsenbord: het nieuwste bericht blijft zichtbaar boven de invoerbalk. Er wordt hooguit een paar keer rustig naar
      beneden gescrold, nooit terwijl je vinger op het scherm ligt, en nooit als je omhoog bent gescrold om te lezen.
   5  Een tik op het gesprek (niet op knoppen of de invoerbalk) sluit het toetsenbord.
   6  Veeg naar links en je bent terug bij al je chats. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var HTML = document.documentElement;
  var KEY = null;                 /* het gesprek dat open staat (spelers-id); anders null */
  var stick = true;               /* stond je onderaan? Dan lopen nieuwe berichten en het toetsenbord mee */
  var finger = false;             /* ligt je vinger op het scherm? */
  var lastProg = 0;               /* wanneer we zelf voor het laatst hebben gescrold */
  var pend = 0, kbT = 0, timers = [], lastDock = -1;
  var ro = null, host = null, styled = false, tap = null, sw = null;

  function conv() { return !!KEY; }
  function now() { return Date.now(); }
  function docH() { var b = document.body, e = HTML; return Math.max(b ? b.scrollHeight : 0, e ? e.scrollHeight : 0); }
  function scrolled() { return window.scrollY || window.pageYOffset || 0; }
  function near(px) { return window.innerHeight + scrolled() >= docH() - (px == null ? 160 : px); }
  function toBottom() { lastProg = now(); window.scrollTo(0, docH()); }
  function clear() { var i; for (i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
  function isInput(el) { return !!(el && el.classList && el.classList.contains('cv-input')); }
  function inputFocused() { return isInput(document.activeElement); }
  function blurInput() { var a = document.activeElement; if (isInput(a) && a.blur) a.blur(); }
  function sheetOpen() { return !!(MAT.ui && MAT.ui.isSheetOpen && MAT.ui.isSheetOpen()); }
  function inBar(el) { return !!(el && el.closest && el.closest('.cv-composer,.cv-emojis,.cv-bar')); }

  /* Naar beneden, hooguit een keer per beeldscherm-frame, alleen als je onderaan stond en je vinger er niet op ligt. */
  function snap() {
    if (pend || !window.requestAnimationFrame) return;
    pend = window.requestAnimationFrame(function () { pend = 0; if (conv() && stick && !finger) toBottom(); });
  }
  function later(list) { var i; for (i = 0; i < list.length; i++) timers.push(setTimeout(snap, list[i])); }

  function addStyle() {
    if (styled) return; styled = true;
    var st = document.createElement('style'); st.setAttribute('data-mat', 'chatfix');
    st.textContent =
      /* ruimte onder de berichten = hoogte van de invoerbalk (die groeit mee met meerdere regels, een antwoordbalk of emoji) */
      '.cv-page .cv-list{padding-bottom:calc(var(--dock-h,90px) + var(--sa-b,0px) + 30px + var(--kb,0px))!important}' +
      /* geen inschuif-animatie in een gesprek: die verplaatst de invoerbalk (position:fixed) tijdelijk */
      'html.cv-on .page.view-enter{animation:none!important}' +
      /* lichter voor Safari: bewegende achtergrond staat stil (blijft staan waar hij was) en geen vervaging achter de berichtbellen */
      'html.cv-on body::before{animation-play-state:paused!important}' +
      'html.cv-on .cv-page .theirs .cm-b,html.cv-on .cv-page .cv-day span,html.cv-on .cv-page .rx{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
    document.head.appendChild(st);
  }

  /* de hoogte van de invoerbalk meten (alleen als hij echt verandert) en volgen als de lijst groeit (foto's, nieuwe berichten) */
  function watch() {
    unwatch(); host = document.querySelector('.cv-page'); if (!host) return;
    var dock = host.querySelector('.cv-dock'), list = host.querySelector('.cv-list');
    function dockSize() { if (!dock) return; var h = Math.ceil(dock.getBoundingClientRect().height); if (h !== lastDock) { lastDock = h; host.style.setProperty('--dock-h', h + 'px'); } }
    dockSize();
    if (window.ResizeObserver) {
      ro = new window.ResizeObserver(function () { dockSize(); snap(); });
      if (dock) ro.observe(dock); if (list) ro.observe(list);
    }
  }
  function unwatch() {
    if (ro) { try { ro.disconnect(); } catch (e) {} } ro = null;
    if (host) { try { host.style.removeProperty('--dock-h'); } catch (e2) {} } host = null; lastDock = -1;
  }

  /* ---------- een gesprek openen of verlaten ---------- */
  function onRender(r) {
    if (r && r.name === 'chat' && r.id) {
      if (KEY !== r.id) {
        KEY = r.id; stick = true; finger = false; addStyle(); HTML.classList.add('cv-on'); watch();
        toBottom();            /* meteen, nog voor het eerste beeld: geen flits van de bovenkant */
        later([80, 300, 700]); /* daarna een paar keer rustig bijstellen (lettertypen, foto's) */
      } else if (!host || !document.body.contains(host)) watch();
    } else if (KEY) { KEY = null; clear(); unwatch(); HTML.classList.remove('cv-on'); blurInput(); }
  }
  if (MAT.onRender) MAT.onRender(onRender);

  /* ---------- vinger en scrollen ---------- */
  document.addEventListener('touchstart', function (e) { if (!conv() || inBar(e.target)) return; finger = true; clear(); }, { passive: true });
  function up() { finger = false; }
  document.addEventListener('touchend', up, { passive: true });
  document.addEventListener('touchcancel', up, { passive: true });
  document.addEventListener('wheel', function () { if (conv()) clear(); }, { passive: true });
  /* elke scroll die niet van onszelf is, bepaalt of je nog onderaan staat */
  window.addEventListener('scroll', function () { if (conv() && now() - lastProg > 120) stick = near(120); }, { passive: true });

  /* ---------- toetsenbord ---------- */
  function afterKeyboard() { clearTimeout(kbT); kbT = setTimeout(function () { if (conv() && stick) snap(); }, 140); }
  document.addEventListener('focusin', function (e) { if (!conv() || !isInput(e.target)) return; stick = near(240); afterKeyboard(); timers.push(setTimeout(snap, 420)); });
  document.addEventListener('focusout', function (e) { if (conv() && isInput(e.target)) afterKeyboard(); });
  /* alleen als het toetsenbord komt of gaat (resize). Niet bij elke 'scroll' van de visualViewport: iOS stuurt die ook als je zelf scrolt. */
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (conv()) afterKeyboard(); });

  /* ---------- tik op het gesprek: toetsenbord weg ---------- */
  var KEEP = '.cv-composer,.cv-bar,.cv-emojis,.cv-down,.cv-more,.cv-search,#sheet-host,a,button,input,textarea,select,label,[data-act],[data-a],[data-q],[data-rx],.cm-q,.rx,.cm-img,.cv-top';
  document.addEventListener('touchstart', function (e) {
    tap = null; if (!conv() || e.touches.length !== 1) return;
    tap = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: now(), el: e.target };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var s = tap; tap = null; if (!s || !conv() || !inputFocused()) return;
    var c = e.changedTouches && e.changedTouches[0]; if (!c) return;
    if (Math.abs(c.clientX - s.x) > 10 || Math.abs(c.clientY - s.y) > 10 || now() - s.t > 600) return;   /* scrollen of lang indrukken is geen tik */
    if (!s.el || !s.el.closest || s.el.closest(KEEP)) return;
    blurInput();
  }, { passive: true });

  /* ---------- veeg naar links: terug naar al je chats ---------- */
  document.addEventListener('touchstart', function (e) {
    sw = null; if (!conv() || e.touches.length !== 1 || sheetOpen()) return;
    var el = e.target; if (!el || !el.closest || el.closest('input,textarea,select,.cv-emojis,.cv-bar,.cv-search,#sheet-host,.pv')) return;
    sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: now() };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var s = sw; sw = null; if (!s || !conv() || sheetOpen()) return;
    var c = e.changedTouches && e.changedTouches[0]; if (!c) return;
    var dx = c.clientX - s.x, dy = c.clientY - s.y;
    if (dx <= -80 && Math.abs(dx) >= 2.2 * Math.abs(dy) && now() - s.t <= 900) { blurInput(); if (MAT.go) MAT.go('chat'); }
  }, { passive: true });

  MAT.chatfix = { version: '0.9.7', near: near, snap: snap };
})();
