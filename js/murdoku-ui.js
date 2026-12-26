/* MAT murdoku-ui.js (0.9.26) - Murdoku (alleen-spel): zet elke verdachte op de plattegrond, vind het slachtoffer en ontdek wie de dader is.
   De regels staan in murdoku-logic.js, de tekeningen in murdoku-art.js en de puzzels (elk met precies een oplossing, zonder gokken) in murdoku-data.js.
   Alles wat er gebeurt is te zien: een verdachte zet je met een val-animatie neer, zijn rij en kolom lichten op en alle vakjes die daardoor vervallen krijgen een kruisje,
   een aanwijzing lichtgroen of rood als hij klopt of niet, en aan het eind valt het licht uit en wijst een rode lijn de dader aan. Alleen ES5, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}; MAT.solo = MAT.solo || {};
  var t = function (k, p) { return MAT.t(k, p); };
  var A = function () { return MAT.mdArt; }, L = function () { return MAT.murdokuLogic; }, D = function () { return MAT.murdokuData; }, H = function () { return MAT.solo.ui.helpers; };
  var U = 40, FRAME = { city: '#3b4a6b', snow: '#6f93b5', warm: '#8f4a2e', farm: '#4f6e3b', manor: '#5a3d8a', night: '#262a52' }, RK = 'mat.md.recent';
  var ONV = { chair: 'sit', sofa: 'sit', bench: 'sit', bed: 'lie', rug: 'stand' };
  var SUB = { easy: '6 x 6', medium: '7 x 7', hard: '8 x 8', expert: '8 x 8' };
  function esc(s) { return A().esc(s); }
  function lang() { return (MAT.i18n && MAT.i18n.lang === 'en') ? 'en' : 'nl'; }
  function fmtT(s) { return MAT.boardGames.fmtTime(s); }
  function recent() { try { var a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function remember(id) { try { var a = recent().filter(function (x) { return x !== id; }); a.push(id); localStorage.setItem(RK, JSON.stringify(a.slice(-14))); } catch (e) {} }
  function mapOf(id) { var m = D().maps, i; for (i = 0; i < m.length; i++) if (m[i].id === id) return m[i]; return null; }
  function pickPuzzle(mode, rnd) {
    var all = D().puzzles.filter(function (p) { return p.d === mode; }), rec = recent(), pool = all.filter(function (p) { return rec.indexOf(p.id) < 0; }), fp = null, i;
    if (MAT.murdoku && MAT.murdoku.force !== undefined) { for (i = 0; i < D().puzzles.length; i++) if (D().puzzles[i].id === MAT.murdoku.force) fp = D().puzzles[i]; if (fp) return fp; }   /* alleen voor testen: een vaste puzzel */
    if (!pool.length) pool = all; return pool[Math.floor(rnd() * pool.length)];
  }

  /* ---------- teksten ---------- */
  function roomPhrase(map, M, j) { var r = map.rooms[M.keys[j]]; return lang() === 'en' ? (r.pe || 'in') + ' the ' + r.en.toLowerCase() : (r.pn || 'in') + ' ' + r.art + ' ' + r.nl.toLowerCase(); }   /* "in de keuken", "op het balkon" */
  function roomLabel(map, M, j) { var r = map.rooms[M.keys[j]]; return r[lang()] || r.nl; }
  function pname(S, i) { return A().ROSTER[S.puz.ro[i]].n; }
  function nameSpan(S, i) { return '<span class="md-nm" style="--pc:' + A().ROSTER[S.puz.ro[i]].bg + '">' + esc(pname(S, i)) + '</span>'; }
  function clueHtml(S, cl) {
    var key = 'md.c.' + cl.t, prm = { p: '\u0001P', q: '\u0001Q', room: '', obj: '' }, s;
    if (cl.t === 'in' || cl.t === 'notin') prm.room = roomPhrase(S.map, S.M, cl.a);
    else if (cl.t === 'on') { key = 'md.on.' + (ONV[cl.a] || 'stand'); prm.obj = t('md.k.' + cl.a); }
    else if (cl.t === 'nextobj' || cl.t === 'nonextobj') prm.obj = t('md.k.' + cl.a);
    s = esc(t(key, prm)).replace('\u0001P', nameSpan(S, cl.p));
    if (cl.q !== undefined) s = s.replace('\u0001Q', nameSpan(S, cl.q));
    return s;
  }
  function rulesSheet() {
    var h = '', i; for (i = 1; i <= 7; i++) h += '<li>' + esc(t('md.rules.' + i)) + '</li>';
    MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('md.rules.title')) + '</h2><ol class="md-rules">' + h + '</ol><button type="button" class="btn btn-primary btn-block mt" data-act="ui.closeSheet">' + esc(t('md.rules.close')) + '</button>');
  }

  /* ---------- het scherm bouwen ---------- */
  function boardHtml(S) {
    var M = S.M, n = M.n, W = n * U, s = A().board(S.map, M, lang()), i, x, cx, cy, rm = S.puz.ns;
    s += '<g class="md-bands">'; for (i = 0; i < n; i++) s += '<rect class="md-band" data-r="' + i + '" x="0" y="' + i * U + '" width="' + W + '" height="' + U + '"/>'; for (i = 0; i < n; i++) s += '<rect class="md-band" data-c="' + i + '" x="' + i * U + '" y="0" width="' + U + '" height="' + W + '"/>'; s += '</g>';
    s += '<g class="md-xs">'; for (x = 0; x < M.cells; x++) { if (M.blocked[x]) continue; cx = (x % n) * U + U / 2; cy = ((x / n) | 0) * U + U / 2; s += '<path class="md-x" data-c="' + x + '" d="M' + (cx - 5.5) + ' ' + (cy - 5.5) + 'l11 11M' + (cx + 5.5) + ' ' + (cy - 5.5) + 'l-11 11"/>'; } s += '</g>';
    s += '<rect class="md-dark" x="-4" y="-4" width="' + (W + 8) + '" height="' + (W + 8) + '"/><g class="md-hl" id="md-hl"></g><g class="md-help" id="md-help"></g><g class="md-mx" id="md-mx"></g><g class="md-ghost" id="md-ghost"><circle r="13" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="800" fill="#fff" stroke="#222" stroke-width=".6">?</text></g>';
    s += '<g class="md-line" id="md-line"></g><g class="md-toks" id="md-toks">';
    for (i = 0; i < rm; i++) s += '<g class="md-tok off" data-p="' + i + '"><g class="md-tin"><rect class="md-tbg" x="-16" y="-16" width="32" height="32" rx="6.5" fill="#fff"/><use href="#mdav-' + S.puz.ro[i] + '" x="-14.5" y="-14.5" width="29" height="29"/><rect class="md-ring" x="-16" y="-16" width="32" height="32" rx="6.5" fill="none"/><path class="md-star" d="M12 -17l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/></g></g>';
    s += '</g><g class="md-vtok off" id="md-vtok"><g class="md-tin"><rect x="-21" y="-21" width="42" height="42" rx="8" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 3" opacity=".9"/><rect x="-16" y="-16" width="32" height="32" rx="6.5" fill="#fff"/><use href="#mdav-v" x="-14.5" y="-14.5" width="29" height="29"/><rect x="-16" y="-16" width="32" height="32" rx="6.5" fill="none" stroke="#1d1b24" stroke-width="2"/></g></g>';
    s += '<g class="md-stamp off" id="md-stamp"><rect x="-27" y="-8" width="54" height="16" rx="3" fill="#c0392b" stroke="#fff" stroke-width="1.4"/><text y="4.4" text-anchor="middle" font-size="10.5" font-weight="900" letter-spacing="1" fill="#fff" font-family="system-ui,-apple-system,sans-serif">' + esc(t('md.stamp')) + '</text></g>';
    s += '<g class="md-hit">';
    for (x = 0; x < M.cells; x++) s += '<rect class="md-c" data-c="' + x + '" role="button" aria-label="' + esc(t('md.cell', { r: ((x / n) | 0) + 1, c: (x % n) + 1 })) + '" x="' + (x % n) * U + '" y="' + ((x / n) | 0) * U + '" width="' + U + '" height="' + U + '" fill="transparent"/>';
    return s + '</g></svg>';
  }
  function trayHtml(S) {
    var h = '', i; for (i = 0; i < S.puz.ns; i++) h += '<button type="button" class="md-p" data-p="' + i + '" style="--pc:' + A().ROSTER[S.puz.ro[i]].bg + '" aria-label="' + esc(pname(S, i)) + '">' + A().avatar('' + S.puz.ro[i], 40) + '<b>' + esc(pname(S, i)) + '</b><i class="md-ok" aria-hidden="true"></i></button>';
    return h + '<div class="md-p md-pv" aria-label="' + esc(t('md.victim')) + '">' + A().avatar('v', 40, 'md-avv') + '<b>' + esc(t('md.victim')) + '</b></div>';
  }
  function cluesHtml(S) {
    var h = '', i, cl, a, b; for (i = 0; i < S.puz.c.length; i++) { cl = S.puz.c[i]; a = A().avatar('' + S.puz.ro[cl.p], 26); b = cl.q !== undefined ? A().avatar('' + S.puz.ro[cl.q], 26) : ''; h += '<li class="md-cl" data-i="' + i + '" tabindex="0" role="button"><span class="md-cav">' + a + b + '</span><span class="md-ct">' + clueHtml(S, cl) + '</span><span class="md-st" aria-hidden="true"></span></li>'; }
    return h;
  }

  MAT.solo.register('murdoku', {
    modesTitle: 'solo.difficulty',
    modes: function () {
      return ['easy', 'medium', 'hard', 'expert'].map(function (m) { return { id: m, label: t('solo.mode.murdoku.' + m), sub: t('md.sub.' + m) }; });
    },
    create: function (o) {
      var S = null, rnd = Math.random, timer = 0, t0 = 0, elapsed = 0, dead = false, hints = 0, sel = -1, crossMode = false, aid = false, hist = [], last = -1, hlT = 0, busyT = [], root = o.area, el = {};
      o.area.innerHTML = A().defs() + '<div class="md-wrap"><div class="md-head"><b class="md-map" id="md-map"></b><div class="md-hb"><button type="button" class="md-info md-stop" data-md="stop">' + esc(t('md.stop')) + '</button><button type="button" class="md-info" data-md="rules">' + esc(t('md.rules.btn')) + '</button></div></div><div class="md-board" id="md-board"><p class="md-making">' + esc(t('solo.murdoku.making')) + '</p></div><p class="md-msg" id="md-msg" aria-live="polite"></p><div class="md-tray" id="md-tray" role="group" aria-label="' + esc(t('md.tray.aria')) + '"></div>' +
        '<div class="sd-tools md-tools"><button type="button" data-md="cross" aria-pressed="false">' + MAT.icon('x') + '<span>' + esc(t('md.t.cross')) + '</span></button><button type="button" data-md="erase">' + MAT.icon('del') + '<span>' + esc(t('solo.erase')) + '</span></button><button type="button" data-md="undo">' + MAT.icon('refresh') + '<span>' + esc(t('solo.undo')) + '</span></button><button type="button" data-md="hint">' + MAT.icon('info') + '<span>' + esc(t('solo.hint')) + '</span></button><button type="button" data-md="aid" aria-pressed="false">' + MAT.icon('crown') + '<span>' + esc(t('md.t.help')) + '</span></button></div>' +
        '<h3 class="md-h">' + esc(t('md.clues.title')) + '</h3><ol class="md-clues" id="md-clues"></ol></div>';
      o.hud.innerHTML = H().hudHtml([[t('solo.time'), 'time', '0:00'], [t('solo.hintsUsed'), 'hints', '0'], [t('md.done'), 'done', '0']]);
      o.controls.innerHTML = '';
      function q(id) { return document.getElementById(id); }
      function cellOf(p) { return S.pos[p]; }
      function who(c) { var i; for (i = 0; i < S.puz.ns; i++) if (S.pos[i] === c) return i; return -1; }
      function xy(c) { return { x: (c % S.M.n) * U + U / 2, y: ((c / S.M.n) | 0) * U + U / 2 }; }
      function placedN() { var i, k = 0; for (i = 0; i < S.puz.ns; i++) if (S.pos[i] >= 0) k++; return k; }
      function snap() { return JSON.stringify({ pos: S.pos.slice(), cross: S.cross, hinted: S.hinted }); }
      function pushHist() { hist.push(snap()); if (hist.length > 120) hist.shift(); }
      function unlock(fn, ms) { var id = setTimeout(fn, ms); busyT.push(id); return id; }

      /* de stand uitrekenen: wie staat fout, welke aanwijzingen kloppen */
      function evaluate() {
        var n = S.M.n, rowO = {}, colO = {}, bad = {}, dup = null, i, c, r, cl, v, st = [], viol = null, out;
        for (i = 0; i < S.puz.ns; i++) { c = S.pos[i]; if (c < 0) continue; r = (c / n) | 0; c = c % n;
          if (rowO[r] !== undefined) { bad[i] = 1; bad[rowO[r]] = 1; dup = dup || [i, rowO[r]]; } else rowO[r] = i;
          if (colO[c] !== undefined) { bad[i] = 1; bad[colO[c]] = 1; dup = dup || [i, colO[c]]; } else colO[c] = i; }
        for (i = 0; i < S.puz.c.length; i++) { cl = S.puz.c[i]; v = L().evalClue(S.M, cl, S.pos); st.push(v); if (v === 0) { bad[cl.p] = 1; if (cl.q !== undefined) bad[cl.q] = 1; viol = viol || i; } }
        out = { rowO: rowO, colO: colO, bad: bad, dup: dup, st: st, viol: viol };
        if (placedN() === S.puz.ns) out.fin = L().finish(S.M, S.pos, S.puz.ns);
        out.vc = (placedN() === S.puz.ns) ? L().victimCell(S.M, S.pos, S.puz.ns) : -1;
        return out;
      }
      /* de vakjes waar een verdachte nog kan staan (de hulp) */
      function cands(p) {
        var n = S.M.n, pos = S.pos.slice(), ur = {}, uc = {}, res = [], x, i, ok, cl, other;
        for (i = 0; i < S.puz.ns; i++) if (i !== p && pos[i] >= 0) { ur[(pos[i] / n) | 0] = 1; uc[pos[i] % n] = 1; }
        for (x = 0; x < S.M.cells; x++) {
          if (S.M.blocked[x] || ur[(x / n) | 0] || uc[x % n]) continue; pos[p] = x; ok = true;
          for (i = 0; i < S.puz.c.length; i++) { cl = S.puz.c[i]; if ((cl.p === p || cl.q === p) && L().evalClue(S.M, cl, pos) === 0) { ok = false; break; } }
          if (ok) res.push(x);
        }
        return res;
      }

      /* alles op het scherm bijwerken */
      function paint(quiet) {
        var ev = evaluate(), n = S.M.n, i, x, p, tok, cs, e, bands, bc, d, sp, ghost, msg, done = placedN();
        S.ev = ev;
        // rijen en kolommen van wie staat: lichtbanden (de sudoku-regel)
        bands = q('md-board').querySelectorAll('.md-band');
        for (i = 0; i < bands.length; i++) {
          e = bands[i]; var rr = e.getAttribute('data-r'), cc = e.getAttribute('data-c'), own = rr !== null ? ev.rowO[+rr] : ev.colO[+cc], on = own !== undefined;
          if (on) { bc = ev.bad[own] ? '#e74c3c' : A().ROSTER[S.puz.ro[own]].bg; e.style.setProperty('--bc', bc); var cell = xy(S.pos[own]), WW = S.M.n * U; e.style.transformOrigin = rr !== null ? (cell.x / WW * 100) + '% 50%' : '50% ' + (cell.y / WW * 100) + '%'; }
          if (on !== e.classList.contains('on')) e.classList.toggle('on', on);
        }
        // kruisjes op alle vakjes die door een rij of kolom van een ander vervallen
        cs = q('md-board').querySelectorAll('.md-x');
        for (i = 0; i < cs.length; i++) {
          e = cs[i]; x = +e.getAttribute('data-c'); var r2 = (x / n) | 0, c2 = x % n, hit = (ev.rowO[r2] !== undefined || ev.colO[c2] !== undefined) && who(x) < 0;
          if (hit && !e.classList.contains('on')) { sp = last >= 0 ? xy(last) : xy(x); d = Math.abs(xy(x).x - sp.x) + Math.abs(xy(x).y - sp.y); e.style.setProperty('--d', Math.round(d * 2.2) + 'ms'); }
          if (hit !== e.classList.contains('on')) e.classList.toggle('on', hit);
        }
        // de spelers
        for (p = 0; p < S.puz.ns; p++) {
          tok = q('md-toks').querySelector('[data-p="' + p + '"]'); var c3 = S.pos[p], was = tok.getAttribute('data-at'), xy2;
          if (c3 < 0) { if (!tok.classList.contains('off')) { tok.classList.add('off'); } tok.removeAttribute('data-at'); }
          else {
            xy2 = xy(c3);
            if (tok.classList.contains('off') || was === null) { tok.style.transition = 'none'; tok.style.transform = 'translate(' + xy2.x + 'px,' + xy2.y + 'px)'; tok.classList.remove('off'); void tok.getBoundingClientRect(); tok.style.transition = ''; if (!quiet) { pulse(tok.firstChild, 'md-drop', 760); flashCell(c3, 'land'); } }
            else if (+was !== c3) { tok.style.transform = 'translate(' + xy2.x + 'px,' + xy2.y + 'px)'; if (!quiet) pulse(tok.firstChild, 'md-hop', 520); }
            tok.setAttribute('data-at', c3);
          }
          tok.classList.toggle('bad', !!ev.bad[p]); tok.classList.toggle('sel', p === sel); tok.classList.toggle('hint', !!S.hinted[p]);
        }
        // het vak van de verdachten onderaan
        var chips = q('md-tray').querySelectorAll('.md-p[data-p]');
        for (i = 0; i < chips.length; i++) { p = +chips[i].getAttribute('data-p'); chips[i].classList.toggle('sel', p === sel); chips[i].classList.toggle('pl', S.pos[p] >= 0); chips[i].classList.toggle('bad', !!ev.bad[p]); chips[i].setAttribute('aria-pressed', p === sel ? 'true' : 'false'); }
        // de aanwijzingen
        var lis = q('md-clues').querySelectorAll('.md-cl');
        for (i = 0; i < lis.length; i++) { var s2 = ev.st[i], cur = lis[i].getAttribute('data-s'), nw = s2 === 1 ? 'ok' : (s2 === 0 ? 'bad' : ''); if (cur !== nw) { lis[i].setAttribute('data-s', nw); if (!quiet && nw) pulse(lis[i], nw === 'ok' ? 'md-okpop' : 'md-badshake', 600); } }
        // het slachtoffer (spook) zodra alle verdachten staan
        ghost = q('md-ghost');
        if (ev.vc >= 0 && !dead) { var gp = xy(ev.vc); ghost.style.transform = 'translate(' + gp.x + 'px,' + gp.y + 'px)'; ghost.classList.add('on'); ghost.classList.toggle('bad', !ev.fin || !ev.fin.ok); } else ghost.classList.remove('on');
        // de gekruiste vakjes van de gekozen verdachte
        var mx = '', cr = sel >= 0 ? S.cross[sel] : null, k;
        if (cr) for (k in cr) if (cr.hasOwnProperty(k) && who(+k) < 0) { var cp = xy(+k); mx += '<path class="md-mxp" d="M' + (cp.x - 8) + ' ' + (cp.y - 8) + 'l16 16M' + (cp.x + 8) + ' ' + (cp.y - 8) + 'l-16 16" stroke="' + A().ROSTER[S.puz.ro[sel]].bg + '"/>'; }
        q('md-mx').innerHTML = mx;
        // de hulp: stippen op de vakjes waar de gekozen verdachte nog kan staan
        var hp = '', cl2; if (aid && sel >= 0 && !dead) { cl2 = cands(sel); for (i = 0; i < cl2.length; i++) { var hq = xy(cl2[i]); if (S.pos[sel] !== cl2[i] && who(cl2[i]) < 0) hp += '<circle class="md-dot" cx="' + hq.x + '" cy="' + hq.y + '" r="3.6" style="--d:' + (i * 26) + 'ms" fill="' + A().ROSTER[S.puz.ro[sel]].bg + '"/>'; } }
        q('md-help').innerHTML = hp;
        // de knoppen en de meldingen
        root.querySelector('[data-md="cross"]').setAttribute('aria-pressed', crossMode ? 'true' : 'false'); root.querySelector('[data-md="cross"]').classList.toggle('on', crossMode);
        root.querySelector('[data-md="aid"]').setAttribute('aria-pressed', aid ? 'true' : 'false'); root.querySelector('[data-md="aid"]').classList.toggle('on', aid);
        H().setHud(o.hud, 'done', done + '/' + S.puz.ns); H().setHud(o.hud, 'hints', String(hints));
        msg = message(ev, done); setMsg(msg[0], msg[1]);
        return ev;
      }
      function message(ev, done) {
        var n = S.puz.ns;
        if (ev.dup) return [t('md.msg.dup', { a: pname(S, ev.dup[0]), b: pname(S, ev.dup[1]) }), 'bad'];
        if (ev.viol !== null) return [t('md.msg.clue', { name: pname(S, S.puz.c[ev.viol].p) }), 'bad'];
        if (ev.fin && !ev.fin.ok) return [t('md.fin.' + (ev.fin.why === 'none' ? 'blocked' : ev.fin.why)), 'bad'];
        if (crossMode) return [t('md.cross.on'), ''];
        if (aid && sel >= 0) return [t('md.help.on'), ''];
        if (sel >= 0) return [t('md.msg.sel', { name: pname(S, sel) }), ''];
        if (done === 0) return [t('md.intro', { map: S.map.name[lang()] }), ''];
        return [done < n ? t('md.msg.progress', { n: done, t: n }) : t('md.msg.pick'), ''];
      }
      function setMsg(text, cls) { var m = q('md-msg'); if (!m) return; if (m.__t !== text + cls) { m.__t = text + cls; m.textContent = text; m.className = 'md-msg' + (cls ? ' ' + cls : ''); } }
      function pulse(node, cls, ms) { if (!node) return; node.classList.remove(cls); void node.getBoundingClientRect(); node.classList.add(cls); unlock(function () { if (node) node.classList.remove(cls); }, ms || 600); }
      function flashCell(c, cls) {
        var hl = q('md-hl'), p = xy(c), g = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); g.setAttribute('class', 'md-flash ' + cls); g.setAttribute('x', p.x - U / 2); g.setAttribute('y', p.y - U / 2); g.setAttribute('width', U); g.setAttribute('height', U); hl.appendChild(g); unlock(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 800);
      }

      /* aanwijzing tikken: laat zien waar het over gaat */
      function focusClue(i) {
        var cl = S.puz.c[i], hl = q('md-hl'), h = '', cells = [], cls = 'obj', x, k, nb, p;
        clearTimeout(hlT);
        if (cl.t === 'in' || cl.t === 'notin') { cells = S.M.roomCells[cl.a]; cls = cl.t === 'in' ? 'room' : 'notroom'; }
        else if (cl.t === 'on' || cl.t === 'nextobj' || cl.t === 'nonextobj') { for (x = 0; x < S.M.cells; x++) if (S.M.kind[x] === cl.a) { cells.push(x); } cls = cl.t === 'nonextobj' ? 'notroom' : 'obj'; if (cl.t === 'nextobj') { for (k = 0; k < cells.length; k++) { nb = S.M.nb[cells[k]]; nb.forEach(function (y) { if (S.M.item[y] !== S.M.item[cells[k]] && !S.M.blocked[y] && cells.indexOf(y) < 0) h += '<rect class="md-hlr near" x="' + (y % S.M.n) * U + '" y="' + ((y / S.M.n) | 0) * U + '" width="' + U + '" height="' + U + '"/>'; }); } } }
        for (k = 0; k < cells.length; k++) h += '<rect class="md-hlr ' + cls + '" x="' + (cells[k] % S.M.n) * U + '" y="' + ((cells[k] / S.M.n) | 0) * U + '" width="' + U + '" height="' + U + '"/>';
        hl.innerHTML = h;
        [cl.p, cl.q].forEach(function (pp) { if (pp === undefined) return; var tk = q('md-toks').querySelector('[data-p="' + pp + '"]'), chip = q('md-tray').querySelector('[data-p="' + pp + '"]'); if (tk && !tk.classList.contains('off')) pulse(tk.firstChild, 'md-look', 1500); pulse(chip, 'md-look', 1500); });
        hlT = setTimeout(function () { if (q('md-hl')) q('md-hl').innerHTML = ''; }, 2200);
      }

      /* een verdachte zetten, verplaatsen of weghalen */
      function place(p, c, fromHint) {
        var was = S.pos[p];
        pushHist(); S.pos[p] = c; last = c; if (S.cross[p]) delete S.cross[p][c];
        if (!fromHint) delete S.hinted[p];
        var next = -1, i; if (was < 0) for (i = 1; i <= S.puz.ns; i++) { var cand = (p + i) % S.puz.ns; if (S.pos[cand] < 0) { next = cand; break; } }
        if (!fromHint && was < 0) sel = next >= 0 ? next : p;
        var ev = paint(); saveNow(); checkDone(ev);
      }
      function removeP(p) { if (S.pos[p] < 0) return; pushHist(); last = S.pos[p]; S.pos[p] = -1; delete S.hinted[p]; paint(); saveNow(); }
      function toggleCross(p, c) { pushHist(); S.cross[p] = S.cross[p] || {}; if (S.cross[p][c]) delete S.cross[p][c]; else S.cross[p][c] = 1; paint(); saveNow(); }
      function onCell(c) {
        var occ, ob;
        if (dead || !S) return; occ = who(c);
        if (S.M.blocked[c]) { flashCell(c, 'no'); ob = S.M.kind[c]; setMsg(t('md.msg.blocked', { obj: t('md.k.' + ob) }), 'bad'); return; }
        if (occ >= 0) { if (sel === occ && !crossMode) removeP(occ); else { sel = occ; crossMode = false; paint(); } return; }
        if (sel < 0) { var ch = q('md-tray'); pulse(ch, 'md-look', 900); setMsg(t('md.msg.pick'), ''); return; }
        if (crossMode) { toggleCross(sel, c); return; }
        place(sel, c, false);
      }

      /* klaar? dan valt het licht uit, het slachtoffer valt neer en een rode lijn wijst de dader aan */
      function checkDone(ev) {
        var fin = ev.fin, k, vp, kp, line, box, nm, v, i, cells, h;
        if (dead || !fin || !fin.ok || ev.viol !== null || ev.dup) return;
        dead = true; clearInterval(timer); tickT(); saveClear();
        k = fin.k; v = fin.v; vp = xy(v); kp = xy(S.pos[k]); box = q('md-board'); nm = pname(S, k);
        box.classList.add('md-reveal'); sel = -1; paint(true); q('md-ghost').classList.remove('on'); q('md-help').innerHTML = '';
        unlock(function () {
          var vt = q('md-vtok'); vt.style.transform = 'translate(' + vp.x + 'px,' + vp.y + 'px)'; vt.classList.remove('off'); pulse(vt.firstChild, 'md-vdrop', 1100); box.classList.add('md-shake'); unlock(function () { box.classList.remove('md-shake'); }, 600);
          setMsg(t('md.msg.victim', { room: roomPhrase(S.map, S.M, S.M.room[v]) }), 'bad');
        }, 700);
        unlock(function () {
          cells = S.M.roomCells[S.M.room[v]]; h = ''; for (i = 0; i < cells.length; i++) h += '<rect class="md-hlr guilty" x="' + (cells[i] % S.M.n) * U + '" y="' + ((cells[i] / S.M.n) | 0) * U + '" width="' + U + '" height="' + U + '"/>';
          q('md-hl').innerHTML = h; q('md-line').innerHTML = '<path class="md-ln" d="M' + kp.x + ' ' + kp.y + 'L' + vp.x + ' ' + vp.y + '" pathLength="1"/><circle class="md-lnc" cx="' + vp.x + '" cy="' + vp.y + '" r="19"/>';
          var tk = q('md-toks').querySelector('[data-p="' + k + '"]'); tk.classList.add('guilty'); pulse(tk.firstChild, 'md-look', 2600);
          var st = q('md-stamp'); st.style.transform = 'translate(' + kp.x + 'px,' + (kp.y - 27) + 'px) rotate(-8deg)'; st.classList.remove('off'); pulse(st.firstChild, 'md-stampin', 800);
          setMsg(t('md.msg.dader', { name: nm }), 'win');
        }, 1900);
        unlock(function () { o.over(elapsed + hints * 30, nm + ' \u00b7 ' + t('solo.murdoku.summary', { t: fmtT(elapsed), h: hints }), true, t('solo.murdoku.solved')); }, 4300);
      }

      /* het spel stoppen (zoals "Spel beeindigen" bij schaken en de andere spellen): na een bevestiging wordt het bewaarde spel gewist en sta je weer op het startscherm van Murdoku */
      async function stopGame() {
        var yes;
        if (dead || !S) return;
        yes = await MAT.ui.confirmDlg({ title: t('bev.more.end'), text: t('md.stop.q'), ok: t('bev.more.end'), danger: true });
        if (!yes || dead) return;
        dead = true; clearInterval(timer); clearTimeout(hlT); busyT.forEach(clearTimeout);
        try { if (MAT.saves && MAT.saves.del) await MAT.saves.del('murdoku'); } catch (e) {}
        if (MAT.act['solo.menu']) MAT.act['solo.menu']();
      }
      /* hint: zet de verdachte met de minste mogelijkheden op zijn goede plek */
      function doHint() {
        var best = -1, bn = 1e9, i, c, blocker;
        if (dead) return;
        for (i = 0; i < S.puz.ns; i++) { if (S.pos[i] === S.puz.sol[i]) continue; c = cands(i).length; if (c < bn) { bn = c; best = i; } }
        if (best < 0) return;
        pushHist(); blocker = who(S.puz.sol[best]); if (blocker >= 0 && blocker !== best) S.pos[blocker] = -1;
        hints++; S.hinted[best] = true; sel = best; S.pos[best] = -1; place2(best, S.puz.sol[best]);
      }
      function place2(p, c) { S.pos[p] = c; last = c; if (S.cross[p]) delete S.cross[p][c]; var ev = paint(); saveNow(); checkDone(ev); }
      function undo() { var h = hist.pop(), st; if (!h || dead) return; st = JSON.parse(h); S.pos = st.pos; S.cross = st.cross || {}; S.hinted = st.hinted || {}; paint(); saveNow(); }

      /* bewaren en hervatten */
      function tickT() { elapsed = Math.floor((Date.now() - t0) / 1000); H().setHud(o.hud, 'time', fmtT(elapsed)); }
      function saveNow() { if (dead || !S) return; elapsed = Math.floor((Date.now() - t0) / 1000); o.save({ id: S.puz.id, pos: S.pos, cross: S.cross, hinted: S.hinted, hints: hints, elapsed: elapsed }, t('solo.sum.murdoku', { p: placedN(), n: S.puz.ns, t: fmtT(elapsed) })); }
      function saveClear() { try { if (MAT.saves && MAT.saves.del) MAT.saves.del('murdoku'); } catch (e) {} }

      function begin(puz, st) {
        var map = mapOf(puz.m), M = L().prep(map), i;
        puz.ns = puz.n - 1;
        S = { puz: puz, map: map, M: M, pos: [], cross: {}, hinted: {} };
        for (i = 0; i < puz.ns; i++) S.pos.push(st && st.pos && st.pos[i] !== undefined ? st.pos[i] : -1);
        if (st) { S.cross = st.cross || {}; S.hinted = st.hinted || {}; hints = st.hints || 0; }
        elapsed = st ? (st.elapsed || 0) : 0; t0 = Date.now() - elapsed * 1000;
        q('md-map').textContent = map.name[lang()];
        var box = q('md-board'); box.style.setProperty('--frame', FRAME[map.theme] || '#5a3d8a'); box.innerHTML = boardHtml(S); box.querySelector('svg').classList.add('md-intro');
        q('md-tray').innerHTML = trayHtml(S); q('md-clues').innerHTML = cluesHtml(S);
        unlock(function () { var sv = box.querySelector('svg'); if (sv) sv.classList.remove('md-intro'); }, 2700);
        sel = -1; for (i = 0; i < puz.ns; i++) if (S.pos[i] < 0) { sel = i; break; }
        timer = setInterval(function () { tickT(); if (elapsed % 10 === 0) saveNow(); }, 1000); tickT(); paint(!!st);
        if (!st) { saveNow(); } remember(puz.id);
      }

      /* tikken en klikken */
      function onClick(e) {
        var b, c, i;
        if (!S) return;
        b = e.target.closest ? e.target.closest('[data-md]') : null;
        if (b) {
          i = b.getAttribute('data-md');
          if (i === 'rules') { rulesSheet(); return; }
          if (dead) return;
          if (i === 'cross') { crossMode = !crossMode; if (crossMode && sel < 0) { var f1 = 0; for (f1 = 0; f1 < S.puz.ns; f1++) if (S.pos[f1] < 0) { sel = f1; break; } } paint(); }
          else if (i === 'aid') { aid = !aid; paint(); }
          else if (i === 'undo') undo();
          else if (i === 'hint') doHint();
          else if (i === 'stop') stopGame();
          else if (i === 'erase') { if (sel >= 0 && S.pos[sel] >= 0) removeP(sel); else if (sel >= 0 && S.cross[sel]) { pushHist(); S.cross[sel] = {}; paint(); saveNow(); } }
          return;
        }
        b = e.target.closest ? e.target.closest('.md-p[data-p]') : null;
        if (b) { if (dead) return; i = +b.getAttribute('data-p'); sel = i; paint(); return; }
        b = e.target.closest ? e.target.closest('.md-cl') : null;
        if (b) { focusClue(+b.getAttribute('data-i')); return; }
        b = e.target.closest ? e.target.closest('.md-c') : null;
        if (b) { c = +b.getAttribute('data-c'); onCell(c); }
      }
      function onKey(e) { var b = e.target && e.target.closest ? e.target.closest('.md-cl') : null; if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); focusClue(+b.getAttribute('data-i')); } }
      root.addEventListener('click', onClick); root.addEventListener('keydown', onKey);

      var gen = setTimeout(function () {
        var r = o.resume, puz = null, i, all = D().puzzles;
        if (r && r.id !== undefined && r.pos) { for (i = 0; i < all.length; i++) if (all[i].id === r.id) puz = JSON.parse(JSON.stringify(all[i])); if (puz) { begin(puz, r); return; } }
        begin(JSON.parse(JSON.stringify(pickPuzzle(o.mode, rnd))), null);
      }, 30);
      MAT.murdoku.live = function () { return S ? { S: S, sel: sel, hints: hints, dead: dead, cands: cands, evaluate: evaluate } : null; };
      return { destroy: function () { saveNow(); dead = true; clearTimeout(gen); clearInterval(timer); clearTimeout(hlT); busyT.forEach(clearTimeout); root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); MAT.murdoku.live = function () { return null; }; } };
    }
  });
  MAT.murdoku = { live: function () { return null; }, pick: pickPuzzle, recent: recent, clueHtml: clueHtml };
  /* het icoontje van de tegel: een plattegrond met een vergrootglas */
  MAT.gameIconPaths = MAT.gameIconPaths || {};
  MAT.gameIconPaths.murdoku = '<rect x="3" y="3.5" width="12.5" height="12.5" rx="1.6"/><path d="M9.2 3.5v12.5M3 9.8h12.5"/><circle cx="16.2" cy="16.2" r="3.8"/><path d="M19 19l2.6 2.6"/>';
})();
