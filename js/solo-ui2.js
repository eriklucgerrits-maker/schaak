/* MAT 0.8 – alleen-spelen: Sudoku en Patience (Klondike). Regels staan in solo-logic.js. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}; MAT.solo = MAT.solo || {};
  var L = function () { return MAT.solo.logic; }, t = function (k, p) { return MAT.t(k, p); }, H = function () { return MAT.solo.ui.helpers; }, esc = function (s) { return MAT.util.esc(s); };
  function fmtT(s) { return MAT.boardGames.fmtTime(s); }

  /* =============== SUDOKU =============== */
  MAT.solo.register('sudoku', {
    modesTitle: 'solo.difficulty',
    modes: function () { var c = (MAT.store.settings && MAT.store.settings() && MAT.store.settings().solo && MAT.store.settings().solo.sudoku) || { easy: 40, medium: 32, hard: 26, expert: 22 }; return ['easy', 'medium', 'hard', 'expert'].map(function (m) { return { id: m, label: t('solo.mode.sudoku.' + m), sub: t('solo.sudoku.hints', { n: c[m] }) }; }); },
    create: function (o) {
      var S = L().Sudoku, rnd = Math.random, st = null, sel = -1, notesOn = false, hist = [], hints = 0, t0 = 0, elapsed = 0, timer = 0, dead = false, cells = [];
      o.area.innerHTML = '<div class="sd-wrap"><div class="sd-grid" role="grid" aria-label="Sudoku"></div><p class="sd-busy">' + esc(t('solo.sudoku.making')) + '</p></div>';
      var grid = o.area.querySelector('.sd-grid'), busy = o.area.querySelector('.sd-busy');
      o.hud.innerHTML = H().hudHtml([[t('solo.time'), 'time', '0:00'], [t('solo.hintsUsed'), 'hints', '0']]);
      o.controls.innerHTML = '<div class="sd-tools"><button type="button" data-t="notes" aria-pressed="false">' + MAT.icon('list') + '<span>' + esc(t('solo.notes')) + '</span></button><button type="button" data-t="erase">' + MAT.icon('del') + '<span>' + esc(t('solo.erase')) + '</span></button><button type="button" data-t="undo">' + MAT.icon('refresh') + '<span>' + esc(t('solo.undo')) + '</span></button><button type="button" data-t="hint">' + MAT.icon('info') + '<span>' + esc(t('solo.hint')) + '</span></button></div><div class="sd-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + '<i></i></button>'; }).join('') + '</div>';
      var clues = (o.cfg && o.cfg[o.mode]) || { easy: 40, medium: 32, hard: 26, expert: 22 }[o.mode];
      function build() {
        grid.innerHTML = ''; cells = [];
        for (var i = 0; i < 81; i++) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sd-c'; b.setAttribute('data-i', i); b.setAttribute('role', 'gridcell'); if (i % 9 === 2 || i % 9 === 5) b.classList.add('br'); if (Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) b.classList.add('bb'); grid.appendChild(b); cells.push(b); }
      }
      function val(i) { return st.cur[i]; }
      function paint() {
        var conf = {}; S.conflicts(st.cur).forEach(function (i) { conf[i] = 1; });
        var sv = sel >= 0 ? st.cur[sel] : 0, peers = sel >= 0 ? S.peers[sel] : [], counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < 81; i++) {
          var c = cells[i], v = st.cur[i], cls = 'sd-c' + ((i % 9 === 2 || i % 9 === 5) ? ' br' : '') + ((Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) ? ' bb' : '');
          if (st.puz[i]) cls += ' given'; if (i === sel) cls += ' sel'; else if (sel >= 0 && peers.indexOf(i) >= 0) cls += ' peer'; if (sv && v === sv && i !== sel) cls += ' same'; if (conf[i] && !st.puz[i]) cls += ' err'; if (st.hinted[i]) cls += ' hinted';
          c.className = cls; if (v) counts[v]++;
          if (v) c.innerHTML = '<b>' + v + '</b>'; else if (st.notes[i]) { var h = '<span class="nt">'; for (var n = 1; n <= 9; n++) h += '<i>' + ((st.notes[i] & (1 << n)) ? n : '') + '</i>'; c.innerHTML = h + '</span>'; } else c.innerHTML = '';
          c.setAttribute('aria-label', (v ? v : '—') + ', ' + (Math.floor(i / 9) + 1) + '/' + (i % 9 + 1));
        }
        o.controls.querySelectorAll('[data-n]').forEach(function (b) { var n = +b.getAttribute('data-n'); b.classList.toggle('done', counts[n] >= 9); b.disabled = counts[n] >= 9; });
        o.controls.querySelector('[data-t="notes"]').setAttribute('aria-pressed', String(notesOn)); o.controls.querySelector('[data-t="notes"]').classList.toggle('on', notesOn);
        H().setHud(o.hud, 'hints', String(hints));
      }
      function tickT() { elapsed = Math.floor((Date.now() - t0) / 1000); H().setHud(o.hud, 'time', fmtT(elapsed)); }
      function push(i) { hist.push({ i: i, v: st.cur[i], n: st.notes[i], h: !!st.hinted[i], peers: S.peers[i].map(function (p) { return [p, st.notes[p]]; }) }); if (hist.length > 200) hist.shift(); }
      function place(n) {
        if (sel < 0 || st.puz[sel] || dead) return;
        if (notesOn && !st.cur[sel]) { push(sel); st.notes[sel] ^= (1 << n); paint(); saveNow(); return; }
        if (st.cur[sel] === n) return; push(sel); st.cur[sel] = n; st.notes[sel] = 0; S.peers[sel].forEach(function (p) { st.notes[p] &= ~(1 << n); });
        paint(); saveNow(); if (S.complete(st.cur)) finish();
      }
      function finish() { dead = true; clearInterval(timer); tickT(); var score = elapsed + hints * 30; setTimeout(function () { o.over(score, t('solo.sudoku.summary', { t: fmtT(elapsed), h: hints }), true, t('solo.sudoku.solved')); }, 400); }
      function erase() { if (sel < 0 || st.puz[sel] || dead) return; push(sel); st.cur[sel] = 0; st.notes[sel] = 0; paint(); saveNow(); }
      function undo() { var h = hist.pop(); if (!h) return; st.cur[h.i] = h.v; st.notes[h.i] = h.n; st.hinted[h.i] = h.h; h.peers.forEach(function (p) { st.notes[p[0]] = p[1]; }); sel = h.i; paint(); saveNow(); }
      function hint() {
        if (dead) return; var i = sel; if (i < 0 || st.puz[i] || st.cur[i] === st.sol[i]) { var open = []; for (var k = 0; k < 81; k++) if (st.cur[k] !== st.sol[k]) open.push(k); if (!open.length) return; i = open[Math.floor(rnd() * open.length)]; sel = i; }
        push(i); st.cur[i] = st.sol[i]; st.notes[i] = 0; st.hinted[i] = true; hints++; S.peers[i].forEach(function (p) { st.notes[p] &= ~(1 << st.sol[i]); }); paint(); saveNow(); if (S.complete(st.cur)) finish();
      }
      grid.addEventListener('click', function (e) { var b = e.target.closest('.sd-c'); if (!b) return; sel = +b.getAttribute('data-i'); paint(); });
      o.controls.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || dead) return; if (b.getAttribute('data-n')) place(+b.getAttribute('data-n')); else { var k = b.getAttribute('data-t'); if (k === 'notes') { notesOn = !notesOn; paint(); } else if (k === 'erase') erase(); else if (k === 'undo') undo(); else if (k === 'hint') hint(); } });
      var offKey = H().keyHandler(function (e) { if (!st || dead) return false; if (/^[1-9]$/.test(e.key)) { place(+e.key); return true; } if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { erase(); return true; } if (e.key === 'n') { notesOn = !notesOn; paint(); return true; } var mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (mv) { sel = Math.max(0, Math.min(80, (sel < 0 ? 40 : sel) + mv)); paint(); return true; } return false; });
      build(); grid.classList.add('hidden');
      function saveNow() {
        if (dead || !st) return; var empt = 0, done = 0; for (var i = 0; i < 81; i++) if (!st.puz[i]) { empt++; if (st.cur[i]) done++; }
        elapsed = Math.floor((Date.now() - t0) / 1000); o.save({ puz: st.puz, sol: st.sol, cur: st.cur, notes: st.notes, hinted: st.hinted, hints: hints, elapsed: elapsed }, t('solo.sum.sudoku', { p: Math.round(100 * done / Math.max(1, empt)), t: fmtT(elapsed) }));
      }
      function begin(state, el0) { st = state; busy.remove(); grid.classList.remove('hidden'); elapsed = el0 || 0; t0 = Date.now() - elapsed * 1000; timer = setInterval(function () { tickT(); if (elapsed % 10 === 0) saveNow(); }, 1000); tickT(); paint(); }
      var vis = function () { if (document.visibilityState === 'hidden') saveNow(); }; document.addEventListener('visibilitychange', vis);
      var gen = setTimeout(function () {
        if (o.resume && o.resume.cur && o.resume.puz) { hints = o.resume.hints || 0; begin({ puz: o.resume.puz, sol: o.resume.sol, cur: o.resume.cur, notes: o.resume.notes || [], hinted: o.resume.hinted || {} }, o.resume.elapsed); return; }
        var g = S.generate(rnd, clues, 1600); begin({ puz: g.puzzle.slice(), sol: g.solution, cur: g.puzzle.slice(), notes: Array.apply(null, { length: 81 }).map(function () { return 0; }), hinted: {} }, 0); saveNow();
      }, 40);
      return { destroy: function () { saveNow(); dead = true; clearTimeout(gen); clearInterval(timer); offKey(); document.removeEventListener('visibilitychange', vis); }, state: function () { return st; }, place: place, select: function (i) { sel = i; if (st) paint(); }, hint: hint };
    }
  });

  /* =============== PATIENCE =============== */
  var SUIT_P = [
    'M5 .6C5 .6 .8 3.7.8 6.3c0 1.4 1 2.2 2.1 2.2.8 0 1.4-.4 1.7-1-.1 1.1-.5 1.9-1.3 2.5h3.4c-.8-.6-1.2-1.4-1.3-2.5.3.6.9 1 1.7 1 1.1 0 2.1-.8 2.1-2.2C9.2 3.7 5 .6 5 .6z',
    'M5 9.3C2.3 7.2.8 5.6.8 3.9.8 2.6 1.8 1.7 3 1.7c.8 0 1.5.4 2 1.1.5-.7 1.2-1.1 2-1.1 1.2 0 2.2.9 2.2 2.2 0 1.7-1.500 3.300-4.200 5.400z',
    'M5 .6L9 5 5 9.4 1 5z',
    'M5 .8a1.9 1.9 0 0 0-1.6 2.9A2.100 2.100 0 1 0 4.500 6.800C4.500 7.900 4.100 8.700 3.300 9.300h3.400C5.900 8.700 5.500 7.900 5.500 6.800A2.100 2.100 0 1 0 6.600 3.700 1.900 1.900 0 0 0 5 .8z'
  ];
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function suitSvg(su, cls) { return '<svg class="su ' + (cls || '') + '" viewBox="0 0 10 10" aria-hidden="true"><path d="' + SUIT_P[su] + '"/></svg>'; }
  function cardHtml(id, up, attrs, style, extra) {
    var K = L().Klondike, su = K.suit(id), rk = K.rank(id), red = K.red(id);
    if (!up) return '<div class="cd back" ' + attrs + ' style="' + style + '"></div>';
    return '<div class="cd up ' + (red ? 'red' : 'blk') + (extra || '') + '" ' + attrs + ' style="' + style + '" aria-label="' + RANKS[rk] + ' ' + ['♠', '♥', '♦', '♣'][su] + '"><span class="cr">' + RANKS[rk] + '</span>' + suitSvg(su, 'cs') + suitSvg(su, 'cb') + '</div>';
  }
  MAT.solo.register('solitaire', {
    modes: function () { return [{ id: 'draw1', label: t('solo.mode.solitaire.draw1'), sub: t('solo.solitaire.draw1Sub') }, { id: 'draw3', label: t('solo.mode.solitaire.draw3'), sub: t('solo.solitaire.draw3Sub') }]; },
    create: function (o) {
      var K = L().Klondike, rnd = Math.random, s = K.deal(rnd, o.mode === 'draw3' ? 3 : 1), sel = null, t0 = 0, elapsed = 0, timer = 0, dead = false, el0 = 0;
        if (o.resume && o.resume.s && o.resume.s.tab) { s = o.resume.s; s.hist = []; el0 = o.resume.elapsed || 0; elapsed = el0; }
        function saveNow() { if (dead || s.won) return; if (t0) elapsed = Math.floor((Date.now() - t0) / 1000); var f = s.found[0].length + s.found[1].length + s.found[2].length + s.found[3].length; o.save({ s: Object.assign({}, s, { hist: [] }), elapsed: elapsed }, t('solo.sum.solitaire', { n: f, m: s.moves })); }
      o.area.innerHTML = '<div class="kl" id="kl"></div>'; var kl = o.area.querySelector('#kl');
      o.hud.innerHTML = H().hudHtml([[t('solo.time'), 'time', '0:00'], [t('solo.moves'), 'moves', '0']]);
      o.controls.innerHTML = '<div class="kl-tools"><button type="button" data-k="undo">' + MAT.icon('refresh') + '<span>' + esc(t('solo.undo')) + '</span></button><button type="button" data-k="auto">' + MAT.icon('check') + '<span>' + esc(t('solo.auto')) + '</span></button><button type="button" data-k="new">' + MAT.icon('plus') + '<span>' + esc(t('solo.newDeal')) + '</span></button></div>';
      function cw() { return Math.max(34, Math.min(92, Math.floor(((o.area.clientWidth || 340) - 6 * 6) / 7))); }
      function begin() { if (!t0) { t0 = Date.now() - el0 * 1000; timer = setInterval(function () { elapsed = Math.floor((Date.now() - t0) / 1000); H().setHud(o.hud, 'time', fmtT(elapsed)); }, 1000); } }
      function targets() {
        var ok = { cols: {}, found: {} }; if (!sel) return ok; var id = sel.from === 'waste' ? s.waste[s.waste.length - 1] : sel.from === 'found' ? s.found[sel.su][s.found[sel.su].length - 1] : s.tab[sel.col][sel.idx].id;
        if (id == null) return ok;
        for (var c = 0; c < 7; c++) { if (sel.from === 'tab' && sel.col === c) continue; var top = s.tab[c].length ? s.tab[c][s.tab[c].length - 1] : null; if (top && !top.up) continue; if (K.fits(id, top ? top.id : null)) ok.cols[c] = 1; }
        var single = sel.from !== 'tab' || sel.idx === s.tab[sel.col].length - 1; if (single && sel.from !== 'found' && K.canFound(s, id)) ok.found[K.suit(id)] = 1;
        return ok;
      }
      function render() {
        var W = cw(), ch = Math.round(W * 1.38), tg = targets(), h = '<div class="kl-in" style="--cw:' + W + 'px;--ch:' + ch + 'px">';
        h += '<div class="kl-top"><div class="pile stock" data-p="stock" role="button" aria-label="' + esc(t('solo.stock')) + '">' + (s.stock.length ? '<div class="cd back"></div><i class="cnt">' + s.stock.length + '</i>' : '<span class="recycle">' + MAT.icon('refresh') + '</span>') + '</div>';
        h += '<div class="pile waste" data-p="waste">' + (function () { var n = Math.min(s.draw, s.waste.length), out = ''; for (var i = n; i >= 1; i--) { var id = s.waste[s.waste.length - i], top = i === 1; out += cardHtml(id, true, top ? 'data-p="waste"' : '', 'left:' + ((n - i) * W * .22) + 'px', top && sel && sel.from === 'waste' ? ' selc' : ''); } return out; })() + '</div><div class="kl-sp"></div>';
        for (var su = 0; su < 4; su++) { var f = s.found[su], sc = sel && sel.from === 'found' && sel.su === su; h += '<div class="pile found' + (tg.found[su] ? ' drop-ok' : '') + '" data-p="found" data-su="' + su + '"><span class="ph">' + suitSvg(su) + '</span>' + (f.length ? cardHtml(f[f.length - 1], true, 'data-p="found" data-su="' + su + '"', '', sc ? ' selc' : '') : '') + '</div>'; }
        h += '</div><div class="kl-tab">';
        for (var c = 0; c < 7; c++) {
          var col = s.tab[c], y = 0, inner = ''; for (var i = 0; i < col.length; i++) { var sc2 = sel && sel.from === 'tab' && sel.col === c && i >= sel.idx; inner += cardHtml(col[i].id, col[i].up, 'data-p="tab" data-col="' + c + '" data-idx="' + i + '"', 'top:' + y + 'px', sc2 ? ' selc' : ''); y += Math.round(ch * (col[i].up ? .3 : .15)); }
          h += '<div class="col' + (tg.cols[c] ? ' drop-ok' : '') + '" data-p="tabcol" data-col="' + c + '" style="height:' + (Math.max(0, y - Math.round(ch * (col.length && col[col.length - 1].up ? .3 : .15))) + ch) + 'px">' + inner + '</div>';
        }
        kl.innerHTML = h + '</div></div>'; H().setHud(o.hud, 'moves', String(s.moves));
        var ab = o.controls.querySelector('[data-k="auto"]'); ab.classList.toggle('ready', K.canAutoFinish(s)); o.controls.querySelector('[data-k="undo"]').disabled = !s.hist.length;
      }
      function changed() { begin(); render(); if (s.won) win(); else saveNow(); }
      function win() { dead = true; clearInterval(timer); elapsed = Math.floor((Date.now() - t0) / 1000); setTimeout(function () { o.over(elapsed, t('solo.moves.n', { n: s.moves }), true, t('solo.solitaire.win')); }, 600); }
      function tap(el) {
        if (dead) return; var p = el.getAttribute('data-p'), col = +el.getAttribute('data-col'), idx = +el.getAttribute('data-idx'), su = +el.getAttribute('data-su');
        if (p === 'stock') { sel = null; if (K.drawStock(s)) changed(); else render(); return; }
        if (p === 'waste') { if (!s.waste.length) return; if (sel && sel.from === 'waste') { sel = null; if (K.toFound(s, { from: 'waste' })) changed(); else render(); return; } sel = { from: 'waste' }; render(); return; }
        if (p === 'found') {
          if (sel) { var okf = false; if (sel.from === 'waste' && s.waste.length && K.suit(s.waste[s.waste.length - 1]) === su) okf = K.toFound(s, { from: 'waste' }); else if (sel.from === 'tab' && sel.idx === s.tab[sel.col].length - 1 && K.suit(s.tab[sel.col][sel.idx].id) === su) okf = K.toFound(s, { from: 'tab', col: sel.col }); sel = null; if (okf) changed(); else render(); }
          else if (s.found[su].length) { sel = { from: 'found', su: su }; render(); } return;
        }
        if (p === 'tab' || p === 'tabcol') {
          if (p === 'tabcol') idx = s.tab[col].length;
          if (sel) {
            if (sel.from === 'tab' && sel.col === col) { var same = sel.idx === idx && idx === s.tab[col].length - 1; sel = null; if (same && K.toFound(s, { from: 'tab', col: col })) changed(); else render(); return; }
            var ok = sel.from === 'waste' ? K.wasteToTab(s, col) : sel.from === 'found' ? K.foundToTab(s, sel.su, col) : K.moveTab(s, sel.col, sel.idx, col);
            if (ok) { sel = null; changed(); return; }
            if (p === 'tab' && s.tab[col][idx] && s.tab[col][idx].up) { sel = { from: 'tab', col: col, idx: idx }; render(); return; }
            sel = null; render(); return;
          }
          if (p === 'tab' && s.tab[col][idx] && s.tab[col][idx].up) { sel = { from: 'tab', col: col, idx: idx }; render(); }
        }
      }
      kl.addEventListener('click', function (e) { var el = e.target.closest('[data-p]'); if (el) tap(el); else if (sel) { sel = null; render(); } });
      o.controls.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || dead) return; var k = b.getAttribute('data-k'); if (k === 'undo') { if (K.undo(s)) { sel = null; render(); saveNow(); } } else if (k === 'auto') { if (K.canAutoFinish(s)) { K.autoFinish(s); sel = null; changed(); } else MAT.ui.toast(t('solo.solitaire.autoNo')); } else if (k === 'new') { MAT.act['solo.again'](); } });
      var ro = new ResizeObserver(render); ro.observe(o.area); render(); if (o.resume) begin();
      var vis = function () { if (document.visibilityState === 'hidden') saveNow(); }; document.addEventListener('visibilitychange', vis);
      return { destroy: function () { saveNow(); dead = true; clearInterval(timer); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }, state: function () { return s; }, tap: tap, render: render };
    }
  });
})();
