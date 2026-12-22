/* MAT solo-logic.js – regels van Snake, Tetris, Sudoku en Patience (Klondike). Zuiver, zonder scherm; ES5.
   Alle willekeur komt van een meegegeven rnd() (0..1), zodat het testbaar is. */
(function (root) {
  'use strict';
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* =============== SNAKE =============== */
  var DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var Snake = {
    DV: DV,
    place: function (s, rnd) {
      var free = [], occ = {}, i; for (i = 0; i < s.snake.length; i++) occ[s.snake[i].x + ',' + s.snake[i].y] = 1;
      for (var y = 0; y < s.h; y++) for (var x = 0; x < s.w; x++) if (!occ[x + ',' + y]) free.push({ x: x, y: y });
      return free.length ? free[Math.floor(rnd() * free.length)] : null;
    },
    init: function (w, h, rnd) {
      var mx = Math.floor(w / 2), my = Math.floor(h / 2);
      var s = { w: w, h: h, snake: [{ x: mx, y: my }, { x: mx - 1, y: my }, { x: mx - 2, y: my }], dir: 'right', next: 'right', score: 0, over: false, won: false, food: null };
      s.food = Snake.place(s, rnd); return s;
    },
    turn: function (s, d) { if (DV[d] && d !== OPP[s.dir]) s.next = d; return s; },
    step: function (s, rnd) {
      if (s.over) return s; s.dir = s.next;
      var h = s.snake[0], nx = h.x + DV[s.dir][0], ny = h.y + DV[s.dir][1];
      if (nx < 0 || ny < 0 || nx >= s.w || ny >= s.h) { s.over = true; s.reason = 'wall'; return s; }
      var eat = s.food && nx === s.food.x && ny === s.food.y, last = eat ? s.snake.length : s.snake.length - 1;
      for (var i = 0; i < last; i++) if (s.snake[i].x === nx && s.snake[i].y === ny) { s.over = true; s.reason = 'self'; return s; }
      s.snake.unshift({ x: nx, y: ny });
      if (eat) { s.score++; s.food = Snake.place(s, rnd); if (!s.food) { s.over = true; s.won = true; s.reason = 'full'; } } else s.snake.pop();
      return s;
    }
  };

  /* =============== TETRIS =============== */
  var COLS = 10, ROWS = 20;
  var SHAPES = { I: { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] }, O: { n: 4, c: [[1, 0], [2, 0], [1, 1], [2, 1]] }, T: { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    S: { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] }, Z: { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] }, J: { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] }, L: { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] } };
  var TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var LINE_PTS = [0, 100, 300, 500, 800];
  var Tetris = {
    COLS: COLS, ROWS: ROWS, TYPES: TYPES,
    cells: function (p) {
      var sh = SHAPES[p.t], out = sh.c.map(function (c) { return [c[0], c[1]]; });
      if (p.t !== 'O') for (var r = 0; r < (p.r % 4); r++) out = out.map(function (c) { return [sh.n - 1 - c[1], c[0]]; });
      return out.map(function (c) { return [p.x + c[0], p.y + c[1]]; });
    },
    collide: function (s, p) {
      var cs = Tetris.cells(p);
      for (var i = 0; i < 4; i++) { var x = cs[i][0], y = cs[i][1]; if (x < 0 || x >= COLS || y >= ROWS) return true; if (y >= 0 && s.board[y][x]) return true; }
      return false;
    },
    nextType: function (s, rnd) { if (!s.bag.length) s.bag = shuffle(TYPES.slice(), rnd); return s.bag.pop(); },
    levelFor: function (s) { return Math.min(s.opt.maxLevel, s.opt.startLevel + Math.floor(s.lines / s.opt.linesPerLevel)); },
    gravityMs: function (level) { return Math.max(70, Math.round(800 * Math.pow(0.85, level - 1))); },
    spawn: function (s, rnd) {
      s.cur = { t: s.next, r: 0, x: 3, y: 0 }; s.next = Tetris.nextType(s, rnd);
      if (Tetris.collide(s, s.cur)) { s.over = true; s.cur.y = -1; }
      return s;
    },
    init: function (rnd, opt) {
      opt = opt || {}; var o = { startLevel: Math.max(1, opt.startLevel || 1), maxLevel: Math.max(1, opt.maxLevel || 15), linesPerLevel: Math.max(1, opt.linesPerLevel || 10) };
      if (o.startLevel > o.maxLevel) o.startLevel = o.maxLevel;
      var board = []; for (var y = 0; y < ROWS; y++) { var row = []; for (var x = 0; x < COLS; x++) row.push(0); board.push(row); }
      var s = { board: board, bag: [], score: 0, lines: 0, level: o.startLevel, over: false, opt: o, cur: null, next: null };
      s.next = Tetris.nextType(s, rnd); Tetris.spawn(s, rnd); return s;
    },
    shift: function (s, dx) { if (s.over) return false; var p = { t: s.cur.t, r: s.cur.r, x: s.cur.x + dx, y: s.cur.y }; if (Tetris.collide(s, p)) return false; s.cur = p; return true; },
    rotate: function (s, dir) {
      if (s.over || s.cur.t === 'O') return false;
      var r = (s.cur.r + (dir < 0 ? 3 : 1)) % 4, kicks = [0, -1, 1, -2, 2];
      for (var i = 0; i < kicks.length; i++) for (var dy = 0; dy >= -1; dy--) {
        var p = { t: s.cur.t, r: r, x: s.cur.x + kicks[i], y: s.cur.y + dy };
        if (!Tetris.collide(s, p)) { s.cur = p; return true; }
      }
      return false;
    },
    lock: function (s, rnd) {
      var cs = Tetris.cells(s.cur), above = false;
      for (var i = 0; i < 4; i++) { if (cs[i][1] < 0) above = true; else s.board[cs[i][1]][cs[i][0]] = TYPES.indexOf(s.cur.t) + 1; }
      var n = 0;
      for (var y = ROWS - 1; y >= 0; y--) {
        var full = true; for (var x = 0; x < COLS; x++) if (!s.board[y][x]) { full = false; break; }
        if (full) { s.board.splice(y, 1); var nr = []; for (var k = 0; k < COLS; k++) nr.push(0); s.board.unshift(nr); n++; y++; }
      }
      s.lines += n; s.score += LINE_PTS[n] * s.level; s.level = Tetris.levelFor(s);
      if (above) { s.over = true; return n; }
      Tetris.spawn(s, rnd); return n;
    },
    /* een rij omlaag; kan dat niet dan vergrendelt de steen. Geeft {moved, locked, cleared} */
    down: function (s, rnd, manual) {
      if (s.over) return { moved: false, locked: false, cleared: 0 };
      var p = { t: s.cur.t, r: s.cur.r, x: s.cur.x, y: s.cur.y + 1 };
      if (!Tetris.collide(s, p)) { s.cur = p; if (manual) s.score += 1; return { moved: true, locked: false, cleared: 0 }; }
      return { moved: false, locked: true, cleared: Tetris.lock(s, rnd) };
    },
    ghostY: function (s) { var p = { t: s.cur.t, r: s.cur.r, x: s.cur.x, y: s.cur.y }; while (!Tetris.collide(s, { t: p.t, r: p.r, x: p.x, y: p.y + 1 })) p.y++; return p.y; },
    hardDrop: function (s, rnd) {
      if (s.over) return { cleared: 0 }; var gy = Tetris.ghostY(s); s.score += (gy - s.cur.y) * 2; s.cur.y = gy;
      return { moved: true, locked: true, cleared: Tetris.lock(s, rnd) };
    }
  };

  /* =============== SUDOKU =============== */
  var Sudoku = {
    peers: (function () {
      var P = []; for (var i = 0; i < 81; i++) { var r = Math.floor(i / 9), c = i % 9, set = {}, out = [];
        for (var k = 0; k < 9; k++) { set[r * 9 + k] = 1; set[k * 9 + c] = 1; }
        var br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3; for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) set[(br + a) * 9 + bc + b] = 1;
        for (var q in set) if (+q !== i) out.push(+q); P.push(out); } return P;
    })(),
    cands: function (g, i) { var used = 0, P = Sudoku.peers[i]; for (var k = 0; k < P.length; k++) if (g[P[k]]) used |= 1 << g[P[k]]; return used; },
    /* aantal oplossingen (tot limit); optioneel willekeurige volgorde, en 'sol' krijgt de eerste oplossing */
    count: function (g, limit, rnd, sol) {
      var best = -1, bestN = 10, bestMask = 0, i;
      for (i = 0; i < 81; i++) if (!g[i]) { var used = Sudoku.cands(g, i), n = 0; for (var v = 1; v <= 9; v++) if (!(used & (1 << v))) n++; if (n < bestN) { bestN = n; best = i; bestMask = used; if (n === 0) return 0; if (n === 1) break; } }
      if (best < 0) { if (sol && !sol.done) { for (i = 0; i < 81; i++) sol.g[i] = g[i]; sol.done = true; } return 1; }
      var vals = []; for (var v2 = 1; v2 <= 9; v2++) if (!(bestMask & (1 << v2))) vals.push(v2);
      if (rnd) shuffle(vals, rnd);
      var total = 0;
      for (var j = 0; j < vals.length; j++) { g[best] = vals[j]; total += Sudoku.count(g, limit - total, rnd, sol); g[best] = 0; if (total >= limit) break; }
      return total;
    },
    solve: function (g) { var sol = { g: [], done: false }; var c = Sudoku.count(g.slice(), 1, null, sol); return c ? sol.g : null; },
    generate: function (rnd, clues, budgetMs) {
      var empty = []; for (var i = 0; i < 81; i++) empty.push(0);
      var sol = { g: [], done: false }; Sudoku.count(empty, 1, rnd, sol); var full = sol.g.slice(), puz = full.slice();
      var order = shuffle(Array.apply(null, { length: 81 }).map(function (_, k) { return k; }), rnd), left = 81, deadline = Date.now() + (budgetMs || 1500);
      for (var k = 0; k < order.length && left > clues; k++) {
        if (Date.now() > deadline) break;
        var idx = order[k], keep = puz[idx]; puz[idx] = 0;
        if (Sudoku.count(puz.slice(), 2) !== 1) puz[idx] = keep; else left--;
      }
      return { puzzle: puz, solution: full, clues: left };
    },
    conflicts: function (g) {
      var bad = {}; for (var i = 0; i < 81; i++) { if (!g[i]) continue; var P = Sudoku.peers[i]; for (var k = 0; k < P.length; k++) if (g[P[k]] === g[i]) { bad[i] = 1; bad[P[k]] = 1; } }
      return Object.keys(bad).map(Number);
    },
    complete: function (g) { for (var i = 0; i < 81; i++) if (!g[i]) return false; return Sudoku.conflicts(g).length === 0; }
  };

  /* =============== PATIENCE (Klondike) =============== */
  /* kaart-id 0..51: kleur = id div 13 (0 schoppen, 1 harten, 2 ruiten, 3 klaveren), rang = id mod 13 (0 = aas ... 12 = heer) */
  function suit(id) { return Math.floor(id / 13); } function rank(id) { return id % 13; } function red(id) { var s = suit(id); return s === 1 || s === 2; }
  var Klondike = {
    suit: suit, rank: rank, red: red,
    deal: function (rnd, draw) {
      var deck = shuffle(Array.apply(null, { length: 52 }).map(function (_, i) { return i; }), rnd), tab = [], i, j;
      for (i = 0; i < 7; i++) { var col = []; for (j = 0; j <= i; j++) col.push({ id: deck.pop(), up: j === i }); tab.push(col); }
      return { tab: tab, stock: deck, waste: [], found: [[], [], [], []], draw: draw === 3 ? 3 : 1, moves: 0, hist: [], won: false };
    },
    snap: function (s) { var h = s.hist; s.hist = []; var c = clone(s); s.hist = h; h.push(c); if (h.length > 300) h.shift(); },
    undo: function (s) { var h = s.hist; if (!h.length) return false; var p = h.pop(); for (var k in s) if (k !== 'hist') delete s[k]; for (var k2 in p) s[k2] = p[k2]; s.hist = h; return true; },
    drawStock: function (s) {
      if (!s.stock.length && !s.waste.length) return false; Klondike.snap(s);
      if (!s.stock.length) { s.stock = s.waste.slice().reverse(); s.waste = []; }
      else for (var i = 0; i < s.draw && s.stock.length; i++) s.waste.push(s.stock.pop());
      s.moves++; return true;
    },
    fits: function (card, onto) { /* kaart op een tableaukolom met bovenste kaart 'onto' (of null = leeg) */
      if (!onto) return rank(card) === 12; return red(card) !== red(onto) && rank(card) === rank(onto) - 1;
    },
    flip: function (col) { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; },
    finish: function (s) { s.won = s.found[0].length + s.found[1].length + s.found[2].length + s.found[3].length === 52; },
    moveTab: function (s, from, idx, to) {
      var src = s.tab[from], dst = s.tab[to]; if (from === to || !src || !dst || idx < 0 || idx >= src.length || !src[idx].up) return false;
      var top = dst.length ? dst[dst.length - 1] : null; if (top && !top.up) return false;
      if (!Klondike.fits(src[idx].id, top ? top.id : null)) return false;
      Klondike.snap(s); var moved = src.splice(idx); for (var i = 0; i < moved.length; i++) dst.push(moved[i]); Klondike.flip(src); s.moves++; return true;
    },
    wasteToTab: function (s, to) {
      if (!s.waste.length) return false; var card = s.waste[s.waste.length - 1], dst = s.tab[to], top = dst.length ? dst[dst.length - 1] : null;
      if (!Klondike.fits(card, top ? top.id : null)) return false;
      Klondike.snap(s); dst.push({ id: s.waste.pop(), up: true }); s.moves++; return true;
    },
    canFound: function (s, id) { var f = s.found[suit(id)]; return f.length === rank(id); },
    toFound: function (s, src) { /* src: {from:'waste'} of {from:'tab', col} */
      var id;
      if (src.from === 'waste') { if (!s.waste.length) return false; id = s.waste[s.waste.length - 1]; if (!Klondike.canFound(s, id)) return false; Klondike.snap(s); s.waste.pop(); }
      else { var col = s.tab[src.col]; if (!col || !col.length || !col[col.length - 1].up) return false; id = col[col.length - 1].id; if (!Klondike.canFound(s, id)) return false; Klondike.snap(s); col.pop(); Klondike.flip(col); }
      s.found[suit(id)].push(id); s.moves++; Klondike.finish(s); return true;
    },
    foundToTab: function (s, su, to) {
      var f = s.found[su]; if (!f || !f.length) return false; var id = f[f.length - 1], dst = s.tab[to], top = dst.length ? dst[dst.length - 1] : null;
      if (!Klondike.fits(id, top ? top.id : null)) return false; Klondike.snap(s); f.pop(); dst.push({ id: id, up: true }); s.moves++; return true;
    },
    /* dubbeltik: de bovenste kaart naar de fundering als dat kan */
    autoOne: function (s) {
      if (s.waste.length && Klondike.toFound(s, { from: 'waste' })) return true;
      for (var c = 0; c < 7; c++) if (Klondike.toFound(s, { from: 'tab', col: c })) return true; return false;
    },
    canAutoFinish: function (s) { if (s.stock.length || s.waste.length) return false; for (var c = 0; c < 7; c++) for (var i = 0; i < s.tab[c].length; i++) if (!s.tab[c][i].up) return false; return true; },
    autoFinish: function (s) { var n = 0; while (Klondike.autoOne(s) && n < 60) n++; return n; }
  };

  var api = { Snake: Snake, Tetris: Tetris, Sudoku: Sudoku, Klondike: Klondike, shuffle: shuffle, VERSION: '1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.MAT = window.MAT || {}; window.MAT.solo = window.MAT.solo || {}; window.MAT.solo.logic = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
