/* MAT wordoku-ui.js (0.9.24) - Wordoku (alleen-spel): een sudoku met negen verschillende letters in plaats van cijfers.
   De puzzel zelf komt uit solo-logic.js (Sudoku.generate: altijd precies een oplossing). De oplossing krijgt de letters van een verborgen woord van negen verschillende letters:
   in een gemarkeerde rij of kolom staat het woord van links naar rechts (of van boven naar onder). Een rij of kolom van een sudoku-oplossing heeft alle negen cijfers precies een keer,
   dus elk woord van negen verschillende letters past, op elke rij of kolom. Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}; MAT.solo = MAT.solo || {};
  var L = function () { return MAT.solo.logic; }, t = function (k, p) { return MAT.t(k, p); }, H = function () { return MAT.solo.ui.helpers; }, esc = function (s) { return MAT.util.esc(s); };
  function fmtT(s) { return MAT.boardGames.fmtTime(s); }

  /* woorden van precies negen VERSCHILLENDE letters, met een kort thema als aanwijzing (nl, en). Een woord dat niet voldoet wordt overgeslagen, dus je kunt hier veilig woorden bij zetten. */
  var WORDS = [
    ['WINTERJAS', 'Kleding voor de kou', 'Clothing for the cold'], ['WINTERPAK', 'Kleding voor de sneeuw', 'Clothing for the snow'], ['BIJZONDER', 'Niet gewoon', 'Not ordinary'],
    ['OVERZICHT', 'Alles in een oogopslag', 'Everything at a glance'], ['SCHRIJVEN', 'Met pen en papier', 'With pen and paper'], ['COMPUTERS', 'Zitten in bijna elk huis', 'Found in almost every home'],
    ['BRANDSTOF', 'Zit in de tank', 'Goes in the tank'], ['BIJENKORF', 'Hier wonen bijen', 'Where bees live'], ['FRAMBOZEN', 'Rood fruit', 'Red fruit'],
    ['SCHUIMPJE', 'Zoet en luchtig', 'Sweet and airy'], ['SCHADUWEN', 'Je ziet ze bij zonlicht', 'You see them in sunlight'], ['DUIKSPORT', 'Onder water', 'Under water'],
    ['LICHTBRON', 'Geeft licht', 'Gives light'], ['ONDERWIJS', 'Leren op school', 'Learning at school'], ['LIJFWACHT', 'Beschermt een belangrijk persoon', 'Protects an important person'],
    ['KAMPVUREN', 'Gezellig buiten', 'Cosy outdoors'], ['DANSVLOER', 'Op een feest', 'At a party'], ['VUILWAGEN', 'Haalt het afval op', 'Collects the rubbish'],
    ['WINTERDAG', 'Koud en weinig daglicht', 'Cold with little daylight'], ['HERFSTDAG', 'Bladeren vallen', 'Leaves fall'], ['DANKBRIEF', 'Voor een cadeautje', 'For a gift'], ['ZIJDEWORM', 'Maakt zijde', 'Makes silk']
  ];
  function okWord(w) { var seen = {}, i; if (!/^[A-Z]{9}$/.test(w)) return false; for (i = 0; i < 9; i++) { if (seen[w.charAt(i)]) return false; seen[w.charAt(i)] = 1; } return true; }
  function words() { return WORDS.filter(function (x) { return okWord(x[0]); }); }
  var RK = 'mat.wd.recent';
  function recent() { try { var a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function remember(w) { try { var a = recent().filter(function (x) { return x !== w; }); a.push(w); localStorage.setItem(RK, JSON.stringify(a.slice(-8))); } catch (e) {} }
  /* een woord kiezen dat niet een van de laatste woorden is */
  function pickWord(rnd) {
    var all = words(), rec = recent(), pool = all.filter(function (x) { return rec.indexOf(x[0]) < 0; });
    if (!pool.length) pool = all;
    return pool[Math.floor(rnd() * pool.length)];
  }
  function themeOf(w) { var i, all = words(); for (i = 0; i < all.length; i++) if (all[i][0] === w) return (MAT.i18n && MAT.i18n.lang === 'en') ? all[i][2] : all[i][1]; return ''; }
  /* de puzzel: de sudoku-oplossing met de letters van het woord op een gemarkeerde rij of kolom */
  function setup(S, rnd, clues, entry) {
    var g = S.generate(rnd, clues, 1600), isRow = rnd() < 0.5, k = Math.floor(rnd() * 9), line = [], map = [0], i, w = entry[0];
    for (i = 0; i < 9; i++) line.push(isRow ? k * 9 + i : i * 9 + k);
    for (i = 0; i < 9; i++) map[g.solution[line[i]]] = w.charAt(i);
    return { puz: g.puzzle.slice(), sol: g.solution, line: line, map: map, word: w, row: isRow };
  }

  MAT.solo.register('wordoku', {
    modesTitle: 'solo.difficulty',
    modes: function () {
      var c = (MAT.store.settings && MAT.store.settings() && MAT.store.settings().solo && MAT.store.settings().solo.wordoku) || { easy: 44, medium: 36, hard: 30, expert: 25 };
      return ['easy', 'medium', 'hard', 'expert'].map(function (m) { return { id: m, label: t('solo.mode.wordoku.' + m), sub: t('solo.wordoku.hints', { n: c[m] }) }; });
    },
    create: function (o) {
      var S = L().Sudoku, rnd = Math.random, st = null, sel = -1, notesOn = false, hist = [], hints = 0, t0 = 0, elapsed = 0, timer = 0, dead = false, cells = [], map = [], alpha = [], lineSet = {}, letterDigit = {};
      o.area.innerHTML = '<div class="sd-wrap wd-wrap"><div class="wd-word" id="wd-word" aria-live="polite"></div><div class="sd-grid" role="grid" aria-label="Wordoku"></div><p class="sd-busy">' + esc(t('solo.wordoku.making')) + '</p></div>';
      var grid = o.area.querySelector('.sd-grid'), busy = o.area.querySelector('.sd-busy'), strip = o.area.querySelector('#wd-word');
      o.hud.innerHTML = H().hudHtml([[t('solo.time'), 'time', '0:00'], [t('solo.hintsUsed'), 'hints', '0']]);
      o.controls.innerHTML = '<div class="sd-tools"><button type="button" data-t="notes" aria-pressed="false">' + MAT.icon('list') + '<span>' + esc(t('solo.notes')) + '</span></button><button type="button" data-t="erase">' + MAT.icon('del') + '<span>' + esc(t('solo.erase')) + '</span></button><button type="button" data-t="undo">' + MAT.icon('refresh') + '<span>' + esc(t('solo.undo')) + '</span></button><button type="button" data-t="hint">' + MAT.icon('info') + '<span>' + esc(t('solo.hint')) + '</span></button></div><div class="sd-pad wd-pad" role="group" aria-label="' + esc(t('wd.pad')) + '"></div>';
      var clues = (o.cfg && o.cfg[o.mode]) || { easy: 44, medium: 36, hard: 30, expert: 25 }[o.mode];
      function build() {
        grid.innerHTML = ''; cells = [];
        for (var i = 0; i < 81; i++) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sd-c'; b.setAttribute('data-i', i); b.setAttribute('role', 'gridcell'); if (i % 9 === 2 || i % 9 === 5) b.classList.add('br'); if (Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) b.classList.add('bb'); grid.appendChild(b); cells.push(b); }
      }
      function buildPad() {
        var pad = o.controls.querySelector('.wd-pad'), h = '', j; if (!pad) return;
        for (j = 0; j < 9; j++) h += '<button type="button" data-n="' + alpha[j] + '" aria-label="' + esc(t('wd.letter', { l: map[alpha[j]] })) + '">' + map[alpha[j]] + '<i></i></button>';
        pad.innerHTML = h;
      }
      function paint() {
        var conf = {}; S.conflicts(st.cur).forEach(function (i) { conf[i] = 1; });
        var sv = sel >= 0 ? st.cur[sel] : 0, peers = sel >= 0 ? S.peers[sel] : [], counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i, n, j, c, v, cls, h;
        for (i = 0; i < 81; i++) {
          c = cells[i]; v = st.cur[i]; cls = 'sd-c' + ((i % 9 === 2 || i % 9 === 5) ? ' br' : '') + ((Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) ? ' bb' : '') + (lineSet[i] ? ' wl' : '');
          if (st.puz[i]) cls += ' given'; if (i === sel) cls += ' sel'; else if (sel >= 0 && peers.indexOf(i) >= 0) cls += ' peer'; if (sv && v === sv && i !== sel) cls += ' same'; if (conf[i] && !st.puz[i]) cls += ' err'; if (st.hinted[i]) cls += ' hinted';
          c.className = cls; if (v) counts[v]++;
          if (v) c.innerHTML = '<b>' + map[v] + '</b>';
          else if (st.notes[i]) { h = '<span class="nt">'; for (j = 0; j < 9; j++) { n = alpha[j]; h += '<i>' + ((st.notes[i] & (1 << n)) ? map[n] : '') + '</i>'; } c.innerHTML = h + '</span>'; }
          else c.innerHTML = '';
          c.setAttribute('aria-label', (v ? map[v] : '\u2014') + ', ' + (Math.floor(i / 9) + 1) + '/' + (i % 9 + 1));
        }
        o.controls.querySelectorAll('[data-n]').forEach(function (b) { var d = +b.getAttribute('data-n'); b.classList.toggle('done', counts[d] >= 9); b.disabled = counts[d] >= 9; });
        var nb = o.controls.querySelector('[data-t="notes"]'); nb.setAttribute('aria-pressed', String(notesOn)); nb.classList.toggle('on', notesOn);
        H().setHud(o.hud, 'hints', String(hints)); paintWord();
      }
      /* de woordstrook: een letter verschijnt zodra het vakje in de gemarkeerde lijn goed is ingevuld */
      function paintWord() {
        var h = '', k, cell, on, all = true;
        for (k = 0; k < 9; k++) { cell = st.line[k]; on = st.cur[cell] === st.sol[cell]; if (!on) all = false; h += '<span class="wd-l' + (on ? ' on' : '') + '"><b>' + (on ? esc(map[st.sol[cell]]) : '') + '</b></span>'; }
        strip.className = 'wd-word' + (all ? ' done' : '');
        strip.innerHTML = '<div class="wd-letters" role="img" aria-label="' + esc(t('wd.word')) + '">' + h + '</div><small>' + esc(t('wd.theme', { x: themeOf(st.word) })) + ' \u00b7 ' + esc(t(st.row ? 'wd.row' : 'wd.col')) + '</small>';
      }
      function tickT() { elapsed = Math.floor((Date.now() - t0) / 1000); H().setHud(o.hud, 'time', fmtT(elapsed)); }
      function push(i) { hist.push({ i: i, v: st.cur[i], n: st.notes[i], h: !!st.hinted[i], peers: S.peers[i].map(function (p) { return [p, st.notes[p]]; }) }); if (hist.length > 200) hist.shift(); }
      function place(n) {
        if (sel < 0 || st.puz[sel] || dead) return;
        if (notesOn && !st.cur[sel]) { push(sel); st.notes[sel] ^= (1 << n); paint(); saveNow(); return; }
        if (st.cur[sel] === n) return; push(sel); st.cur[sel] = n; st.notes[sel] = 0; S.peers[sel].forEach(function (p) { st.notes[p] &= ~(1 << n); });
        paint(); saveNow(); if (S.complete(st.cur)) finish();
      }
      function finish() {
        dead = true; clearInterval(timer); tickT(); var score = elapsed + hints * 30; remember(st.word);
        setTimeout(function () { o.over(score, st.word + ' \u00b7 ' + t('solo.wordoku.summary', { t: fmtT(elapsed), h: hints }), true, t('solo.wordoku.solved')); }, 1100);
      }
      function erase() { if (sel < 0 || st.puz[sel] || dead) return; push(sel); st.cur[sel] = 0; st.notes[sel] = 0; paint(); saveNow(); }
      function undo() { var h = hist.pop(); if (!h) return; st.cur[h.i] = h.v; st.notes[h.i] = h.n; st.hinted[h.i] = h.h; h.peers.forEach(function (p) { st.notes[p[0]] = p[1]; }); sel = h.i; paint(); saveNow(); }
      function hint() {
        if (dead) return; var i = sel, open, k;
        if (i < 0 || st.puz[i] || st.cur[i] === st.sol[i]) { open = []; for (k = 0; k < 81; k++) if (st.cur[k] !== st.sol[k]) open.push(k); if (!open.length) return; i = open[Math.floor(rnd() * open.length)]; sel = i; }
        push(i); st.cur[i] = st.sol[i]; st.notes[i] = 0; st.hinted[i] = true; hints++; S.peers[i].forEach(function (p) { st.notes[p] &= ~(1 << st.sol[i]); }); paint(); saveNow(); if (S.complete(st.cur)) finish();
      }
      grid.addEventListener('click', function (e) { var b = e.target.closest('.sd-c'); if (!b) return; sel = +b.getAttribute('data-i'); if (st) paint(); });
      o.controls.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || dead || !st) return;
        if (b.getAttribute('data-n')) place(+b.getAttribute('data-n'));
        else { var k = b.getAttribute('data-t'); if (k === 'notes') { notesOn = !notesOn; paint(); } else if (k === 'erase') erase(); else if (k === 'undo') undo(); else if (k === 'hint') hint(); }
      });
      var offKey = H().keyHandler(function (e) {
        if (!st || dead) return false;
        if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { var d = letterDigit[e.key.toUpperCase()]; if (d) { place(d); return true; } return false; }
        if (e.key === 'Backspace' || e.key === 'Delete') { erase(); return true; }
        if (e.key === ' ') { notesOn = !notesOn; paint(); return true; }
        var mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (mv) { sel = Math.max(0, Math.min(80, (sel < 0 ? 40 : sel) + mv)); paint(); return true; }
        return false;
      });
      build(); grid.classList.add('hidden');
      function saveNow() {
        if (dead || !st) return; var empt = 0, done = 0, i;
        for (i = 0; i < 81; i++) if (!st.puz[i]) { empt++; if (st.cur[i]) done++; }
        elapsed = Math.floor((Date.now() - t0) / 1000);
        o.save({ puz: st.puz, sol: st.sol, cur: st.cur, notes: st.notes, hinted: st.hinted, hints: hints, elapsed: elapsed, map: map, word: st.word, line: st.line, row: st.row }, t('solo.sum.wordoku', { p: Math.round(100 * done / Math.max(1, empt)), t: fmtT(elapsed) }));
      }
      function begin(state, el0) {
        var j, d;
        st = state; map = st.map; alpha = []; for (d = 1; d <= 9; d++) alpha.push(d); alpha.sort(function (a, b) { return map[a] < map[b] ? -1 : 1; });
        letterDigit = {}; for (d = 1; d <= 9; d++) letterDigit[map[d]] = d; lineSet = {}; for (j = 0; j < 9; j++) lineSet[st.line[j]] = 1;
        buildPad(); busy.remove(); grid.classList.remove('hidden'); elapsed = el0 || 0; t0 = Date.now() - elapsed * 1000;
        timer = setInterval(function () { tickT(); if (elapsed % 10 === 0) saveNow(); }, 1000); tickT(); paint();
      }
      var vis = function () { if (document.visibilityState === 'hidden') saveNow(); }; document.addEventListener('visibilitychange', vis);
      var gen = setTimeout(function () {
        var r = o.resume, g, entry;
        if (r && r.cur && r.puz && r.map && r.line && r.word) { hints = r.hints || 0; begin({ puz: r.puz, sol: r.sol, cur: r.cur, notes: r.notes || [], hinted: r.hinted || {}, map: r.map, line: r.line, word: r.word, row: !!r.row }, r.elapsed); return; }
        entry = pickWord(rnd); g = setup(S, rnd, clues, entry);
        begin({ puz: g.puz, sol: g.sol, cur: g.puz.slice(), notes: Array.apply(null, { length: 81 }).map(function () { return 0; }), hinted: {}, map: g.map, line: g.line, word: g.word, row: g.row }, 0); saveNow();
      }, 40);
      return { destroy: function () { saveNow(); dead = true; clearTimeout(gen); clearInterval(timer); offKey(); document.removeEventListener('visibilitychange', vis); }, state: function () { return st; }, place: place, select: function (i) { sel = i; if (st) paint(); }, hint: hint, word: function () { return st && st.word; } };
    }
  });
  MAT.wordoku = { words: words, okWord: okWord, setup: setup, pick: pickWord, remember: remember, recent: recent };
})();
