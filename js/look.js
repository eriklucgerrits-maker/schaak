/* HEEO look.js (0.9.11) - achtergronden voor de app en voor de chat, de spelmodus (alleen het spel zien) en de eigen accentkleur.
   - Achtergronden: 8 illustraties (img/bg/*.jpg, pas geladen als je er een kiest) of een eigen foto. Een schaduwlaag houdt de tekst leesbaar; die wordt
     automatisch afgestemd op hoe licht het beeld is en op Dag of Nacht, met een schuifje om het bij te stellen.
   - De keuze staat op dit toestel (localStorage). Een eigen foto wordt verkleind en als JPEG bewaard.
   - Spelmodus: op een spelscherm verbergt een knop alles behalve het spel. De keuze wordt onthouden.
   Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, H = document.documentElement;
  var ORDER = ['moon', 'sun', 'meadow', 'winter', 'beach', 'desert', 'city', 'jungle'];
  /* per beeld: [helderste, donkerste] 5% als grijswaarde (0-255); daarmee rekent de schaduwlaag uit hoe sterk hij moet zijn */
  var LUM = { moon: [209, 23], sun: [191, 119], meadow: [222, 152], winter: [225, 141], beach: [225, 104], desert: [167, 85], city: [87, 29], jungle: [128, 43] };
  var K = { app: 'mat.bg.app', chat: 'mat.bg.chat', img: 'mat.bg.img.', lum: 'mat.bg.lum.', dim: 'mat.bg.dim', focus: 'mat.focus' };
  var MAXCHARS = 900000;   /* een eigen foto blijft onder ongeveer 650 KB zodat de opslag van het toestel niet vol raakt */
  function t(k, p) { return MAT.t(k, p); }
  function esc(s) { return MAT.util.esc(s); }
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ss(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function choice(tg) { var v = ls(K[tg]); return v || (tg === 'chat' ? 'app' : 'none'); }
  function url(id) { return 'img/bg/' + id + '.jpg?v=' + ((MAT.VERSION && MAT.VERSION.version) || '0'); }
  function thumb(id) { return 'img/bg/' + id + '-t.jpg?v=' + ((MAT.VERSION && MAT.VERSION.version) || '0'); }
  function srcOf(tg) { var c = choice(tg); if (c === 'custom') return ls(K.img + tg) || null; return LUM[c] != null ? url(c) : null; }
  function lumOf(tg) { var c = choice(tg); if (c === 'custom') { var hi = parseFloat(ls(K.lum + tg + '.hi')), lo = parseFloat(ls(K.lum + tg + '.lo')); return isNaN(hi) || isNaN(lo) ? [200, 60] : [hi, lo]; } return LUM[c] || [200, 60]; }
  function adj() { var v = parseInt(ls(K.dim), 10); return isNaN(v) ? 0 : Math.max(-25, Math.min(25, v)); }
  /* de schaduwlaag: donker over een donker thema, licht over een licht thema. De sterkte volgt uit het echte contrast: bij de helderste (Nacht) of donkerste (Dag) 5% van het beeld moet
     gewone tekst minstens 4,5:1 halen en grijze tekst minstens 3:1. Het schuifje past dat een stap naar boven of naar beneden aan. */
  function lin(g) { g /= 255; return g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4); }
  function ctr(a, b) { var hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); }
  function alphaFor(st, dark) {
    var worst = dark ? st[0] : st[1], sc = dark ? 9 : 242, main = dark ? lin(245) : lin(26), mute = dark ? lin(168) : lin(102), a;
    for (a = 0.2; a <= 0.86; a += 0.02) { var y = lin(worst * (1 - a) + sc * a); if (ctr(main, y) >= 4.5 && ctr(mute, y) >= 3.5) return a; }
    return 0.86;
  }
  function scrimParts(st) {
    var dark = H.getAttribute('data-theme') !== 'light', a = Math.max(0.15, Math.min(0.92, alphaFor(st, dark) + adj() / 100));
    return { c: dark ? [9, 9, 11] : [243, 241, 236], a: a };
  }
  function scrim(st) { var p = scrimParts(st); return 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + p.a.toFixed(3) + ')'; }

  /* ---------- de lagen ---------- */
  var root = null, la = null, lc = null;
  function ensure() {
    if (root || !document.body) return !!root;
    root = document.createElement('div'); root.id = 'heeo-bg'; root.setAttribute('aria-hidden', 'true');
    la = document.createElement('div'); la.className = 'hb-l hb-app'; lc = document.createElement('div'); lc.className = 'hb-l hb-chat';
    root.appendChild(la); root.appendChild(lc); document.body.insertBefore(root, document.body.firstChild); return true;
  }
  function paint(el, u, l, plain) {
    if (u) { el.style.backgroundImage = 'url("' + u + '")'; el.style.setProperty('--hb-scrim', scrim(l)); el.classList.remove('plain'); el.classList.add('on'); }
    else { el.style.backgroundImage = ''; el.style.removeProperty('--hb-scrim'); el.classList.toggle('plain', !!plain); el.classList.toggle('on', !!plain); }
  }
  function apply() {
    if (!ensure()) return;
    var a = srcOf('app'), own = choice('chat') !== 'app', c = own ? srcOf('chat') : null;
    paint(la, a, lumOf('app'), false); paint(lc, c, lumOf('chat'), own && !c);
    H.classList.toggle('has-bg', !!a); H.classList.toggle('has-chatbg', own ? !!c : !!a);
    edgeUpdate('app', a, lumOf('app')); edgeUpdate('chat', own ? c : a, own ? lumOf('chat') : lumOf('app'));
  }
  /* ---------- kleur van de onderrand (0.9.13) ----------
     Valt er onderin een strook buiten de pagina (iOS-gedrag, zie look.css), dan vult iOS die met de achtergrondkleur van <html>. We meten daarom de gemiddelde kleur van de onderste
     rand van de gekozen achtergrond, leggen de schaduwlaag eroverheen en zetten het resultaat als achtergrondkleur van <html>. Zonder achtergrond blijft de gewone kleur staan. */
  var EDGE = { app: null, chat: null }, EDGEKEY = { app: '', chat: '' };
  function edgeUpdate(tg, src, st) {
    var key = (src || '') + '|' + (src ? scrim(st) : '');
    if (EDGEKEY[tg] === key) return; EDGEKEY[tg] = key;
    if (!src) { EDGE[tg] = null; edgePaint(); return; }
    var img = new Image();
    img.onload = function () {
      if (EDGEKEY[tg] !== key) return;
      try {
        var h = img.naturalHeight || img.height, w = img.naturalWidth || img.width, sh = Math.max(1, Math.round(h * 0.05)), cv = document.createElement('canvas'); cv.width = 24; cv.height = 4;
        var cx = cv.getContext('2d'); cx.drawImage(img, 0, h - sh, w, sh, 0, 0, 24, 4);
        var d = cx.getImageData(0, 0, 24, 4).data, r = 0, g = 0, b = 0, n = 0, i; for (i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        var p = scrimParts(st), f = 0.5; r = r / n; g = g / n; b = b / n;
        /* onderaan het scherm legt de app nog een verloop naar de gewone achtergrond en het menu overheen (look.css, neo.css): dat nemen we mee, anders valt de strook lichter uit dan het scherm erboven */
        r = r * (1 - p.a) + p.c[0] * p.a; g = g * (1 - p.a) + p.c[1] * p.a; b = b * (1 - p.a) + p.c[2] * p.a;
        EDGE[tg] = [Math.round(r * (1 - f) + p.c[0] * f), Math.round(g * (1 - f) + p.c[1] * f), Math.round(b * (1 - f) + p.c[2] * f)];
      } catch (e) { EDGE[tg] = null; }
      edgePaint();
    };
    img.onerror = function () { if (EDGEKEY[tg] === key) { EDGE[tg] = null; edgePaint(); } };
    img.src = src;
  }
  function edgePaint() {
    var c = (H.classList.contains('cv-on') && choice('chat') !== 'app') ? EDGE.chat : EDGE.app;
    if (H.classList.contains('cv-on') && choice('chat') === 'app') c = EDGE.app;
    H.style.backgroundColor = c ? 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' : '';
  }
  if (window.MutationObserver) new window.MutationObserver(function () { edgePaint(); }).observe(H, { attributes: true, attributeFilter: ['class'] });
  function name(tg) { var c = choice(tg); if (c === 'app') return t('bg.same'); if (c === 'none') return t('bg.none'); if (c === 'custom') return t('bg.custom'); return LUM[c] != null ? t('bg.' + c) : t('bg.none'); }

  /* ---------- eigen foto: verkleinen en lichtheid meten ---------- */
  function readPhoto(file, tg, done) {
    if (!file || !/^image\//.test(file.type || '')) { done(new Error('notimage')); return; }
    var fr = new FileReader();
    fr.onerror = function () { done(new Error('fail')); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { done(new Error('fail')); };
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, sc = Math.min(1, 1280 / Math.max(w, h)), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cw, ch);
          var q = 0.82, out = cv.toDataURL('image/jpeg', q);
          while (out.length > MAXCHARS && q > 0.3) { q -= 0.12; out = cv.toDataURL('image/jpeg', q); }
          if (out.length > MAXCHARS) { done(new Error('toobig')); return; }
          var sm = document.createElement('canvas'); sm.width = 24; sm.height = 36; var sx = sm.getContext('2d'); sx.drawImage(img, 0, 0, 24, 36);
          var d = sx.getImageData(0, 0, 24, 36).data, ys = [], i;
          for (i = 0; i < d.length; i += 4) ys.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
          ys.sort(function (x, y) { return x - y; });
          var gray = function (y) { return Math.round(255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(y, 1 / 2.4) - 0.055)); };
          done(null, out, [gray(ys[Math.floor(ys.length * 0.95)]), gray(ys[Math.floor(ys.length * 0.05)])]);
        } catch (e) { done(new Error('fail')); }
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------- keuzeblad ---------- */
  function tile(tg, id, label, thumbUrl, on) {
    return '<button type="button" class="bg-tile' + (on ? ' on' : '') + '" data-act="look.bgpick" data-t="' + tg + '" data-id="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="bgt-img' + (thumbUrl ? '' : ' none') + '"' + (thumbUrl ? ' style="background-image:url(\'' + thumbUrl + '\')"' : '') + '>' + (thumbUrl ? '' : '<i></i>') + '</span><span class="bgt-name">' + esc(label) + '</span></button>';
  }
  function tilesHtml(tg) {
    var cur = choice(tg), h = '', hasCustom = !!ls(K.img + tg);
    if (tg === 'chat') h += tile(tg, 'app', t('bg.same'), '', cur === 'app');
    h += tile(tg, 'none', t('bg.none'), '', cur === 'none');
    ORDER.forEach(function (id) { h += tile(tg, id, t('bg.' + id), thumb(id), cur === id); });
    if (hasCustom) h += tile(tg, 'custom', t('bg.custom'), ls(K.img + tg), cur === 'custom');
    return h;
  }
  function open(tg) {
    var sh = MAT.ui.sheet('<div class="bg-sheet"><h2 class="sheet-title center">' + esc(t('bg.title.' + tg)) + '</h2><div class="bg-grid" id="bg-grid">' + tilesHtml(tg) + '</div>' +
      '<label class="btn btn-ghost btn-block bg-photo" for="bg-file"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10.5" r="1.7"/><path d="M21 16l-5-5-8 8"/></svg><span>' + esc(t('bg.pick')) + '</span></label><input type="file" id="bg-file" class="vh" accept="image/*" aria-label="' + esc(t('bg.pick')) + '">' +
      '<div class="bg-dim" id="bg-dim"><span class="bg-dim-t">' + esc(t('bg.dim')) + '</span><div class="bg-dim-r"><small>' + esc(t('bg.less')) + '</small><input type="range" id="bg-range" min="-25" max="25" step="5" value="' + adj() + '" aria-label="' + esc(t('bg.dim')) + '"><small>' + esc(t('bg.more')) + '</small></div></div>' +
      '<p class="sheet-text center bg-msg" id="bg-msg" role="status" aria-live="polite"></p><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>');
    var grid = sh.querySelector('#bg-grid'), msg = sh.querySelector('#bg-msg'), rng = sh.querySelector('#bg-range'), file = sh.querySelector('#bg-file');
    function dimShow() { var c = choice(tg), shown = c !== 'none' && !(tg === 'chat' && c === 'app'); sh.querySelector('#bg-dim').hidden = !shown; }
    function redraw() { grid.innerHTML = tilesHtml(tg); dimShow(); }
    rng.addEventListener('input', function () { ss(K.dim, String(rng.value)); apply(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return; msg.textContent = t('bg.working');
      readPhoto(f, tg, function (err, data, lum) {
        if (err) { msg.textContent = t(err.message === 'notimage' ? 'bg.notImage' : err.message === 'toobig' ? 'bg.tooBig' : 'bg.fail'); return; }
        if (!ss(K.img + tg, data)) { msg.textContent = t('bg.tooBig'); return; }
        ss(K.lum + tg + '.hi', String(lum[0])); ss(K.lum + tg + '.lo', String(lum[1])); ss(K[tg], 'custom'); msg.textContent = ''; apply(); redraw(); refreshRows();
      });
      file.value = '';
    });
    MAT.look._grid = { grid: grid, redraw: redraw, tg: tg };
    dimShow();
  }
  function pick(tg, id) {
    if (id === 'custom' && !ls(K.img + tg)) return;
    if ((tg === 'app' && id === 'app') || (id !== 'app' && id !== 'none' && id !== 'custom' && LUM[id] == null)) return;
    ss(K[tg], id); if (id !== 'custom' && id !== 'none' && id !== 'app') { /* een gekozen illustratie laat een eventuele eigen foto staan (kan weer gekozen worden) */ }
    apply(); var g = MAT.look._grid; if (g && g.tg === tg) g.redraw(); refreshRows();
  }
  function refreshRows() { var a = document.querySelector('[data-bgrow="app"] .row-sub'), c = document.querySelector('[data-bgrow="chat"] .row-sub'); if (a) a.textContent = name('app'); if (c) c.textContent = name('chat'); }

  /* ---------- spelmodus ---------- */
  var fbtn = null, ICON_IN = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      ICON_OUT = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function focusOn() { return ls(K.focus) === '1'; }
  function onGame() { var r = MAT.route && MAT.route(); return !!(r && (r.name === 'game' || (r.name === 'play' && r.id))); }
  function syncFocus() {
    var game = onGame(), on = game && focusOn();
    H.classList.toggle('focus', on);
    if (!fbtn && document.body) { fbtn = document.createElement('button'); fbtn.type = 'button'; fbtn.id = 'focus-btn'; fbtn.className = 'focus-btn'; fbtn.setAttribute('data-act', 'look.focus'); document.body.appendChild(fbtn); }
    if (fbtn) { fbtn.hidden = !game; fbtn.innerHTML = on ? ICON_OUT : ICON_IN; fbtn.setAttribute('aria-label', t(on ? 'focus.exit' : 'focus.enter')); fbtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    var sw = document.querySelector('[data-look="focus"]'); if (sw) sw.checked = focusOn();
  }
  function setFocus(v) { ss(K.focus, v ? '1' : '0'); syncFocus(); }

  /* ---------- acties en gebeurtenissen ---------- */
  MAT.act = MAT.act || {};
  MAT.act['look.bg'] = function (el) { open(el.getAttribute('data-t') === 'chat' ? 'chat' : 'app'); };
  MAT.act['look.bgpick'] = function (el) { pick(el.getAttribute('data-t') === 'chat' ? 'chat' : 'app', el.getAttribute('data-id')); };
  MAT.act['look.focus'] = function () { setFocus(!focusOn()); };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    if (el.getAttribute('data-look') === 'focus') setFocus(!!el.checked);
    else if (el.id === 'acc-custom' && MAT.accent && MAT.accent.setCustom) { MAT.accent.setCustom(el.value); if (MAT.render) MAT.render({ keepScroll: true }); }
  });
  document.addEventListener('input', function (e) { var el = e.target; if (el && el.id === 'acc-custom' && MAT.accent && MAT.accent.setCustom) MAT.accent.setCustom(el.value); });
  document.addEventListener('heeo-look', function () { apply(); });   /* thema of accent gewijzigd: schaduwlaag opnieuw berekenen */
  if (MAT.onRender) MAT.onRender(function () { syncFocus(); });

  /* 0.9.12: als de app op het beginscherm staat loopt de pagina onder de statusbalk door; dan hebben we in Dag een zachte donkere sluier nodig voor de witte tijd en batterij */
  try { if (window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)) H.classList.add('standalone'); } catch (e) {}
  MAT.look = { apply: apply, edge: function () { return { app: EDGE.app, chat: EDGE.chat }; }, choice: choice, name: name, open: open, focusOn: focusOn, setFocus: setFocus, order: ORDER, _scrim: scrim, _alpha: alphaFor, _stats: LUM, _grid: null };
  if (document.body) { apply(); syncFocus(); } else document.addEventListener('DOMContentLoaded', function () { apply(); syncFocus(); });
})();
