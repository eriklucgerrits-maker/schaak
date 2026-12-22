/* MAT.engine – eenvoudige oefencomputer (3 niveaus) voor 0.1.
   In fase 3 komt Stockfish (8 niveaus) achter dezelfde functies. */
(function (root) {
  'use strict';
  var MAT = root.MAT = root.MAT || {};
  var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function centr(sq) { var f = sq & 15, r = sq >> 4; return 3.5 - Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5)); }
  function evaluate(g) { /* vanuit wit */
    var s = 0, b = g.b;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq]; if (!p) continue;
      var w = p === p.toUpperCase(), t = p.toLowerCase(), v = VAL[t];
      if (t === 'n' || t === 'b') v += centr(sq) * 8;
      if (t === 'p') { var adv = w ? 6 - (sq >> 4) : (sq >> 4) - 1; v += adv * 6 + (centr(sq) > 1.5 ? 8 : 0); }
      if (t === 'q') v += centr(sq) * 2;
      if (t === 'k') v += (g.full < 30 ? -centr(sq) * 6 : centr(sq) * 4);
      s += w ? v : -v;
    }
    return s;
  }
  function order(ms) {
    return ms.sort(function (a, b) {
      var va = a.captured ? VAL[a.captured.toLowerCase()] * 10 - VAL[a.piece.toLowerCase()] / 10 : 0;
      var vb = b.captured ? VAL[b.captured.toLowerCase()] * 10 - VAL[b.piece.toLowerCase()] / 10 : 0;
      if (a.promotion) va += 800; if (b.promotion) vb += 800;
      return vb - va;
    });
  }
  function negamax(g, depth, alpha, beta, ctx) {
    ctx.nodes++;
    var ms = g._legal();
    if (!ms.length) return g.inCheck() ? -100000 + ctx.ply : 0;
    if (depth === 0) { var e = evaluate(g); return g.t === 'w' ? e : -e; }
    order(ms);
    var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      g._make(ms[i]); ctx.ply++;
      var v = -negamax(g, depth - 1, -beta, -alpha, ctx);
      g._unmake(ms[i]); ctx.ply--;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  function bestMove(game, level, seed) {
    var g = new MAT.rules.Game(game.fen());
    var ms = order(g._legal()); if (!ms.length) return null;
    var rnd = mulberry(seed || (Date.now() & 0xffffffff));
    if (level <= 1) {
      /* Pion: speelt vaak een slag als die er is, verder willekeurig */
      var caps = ms.filter(function (m) { return m.captured; });
      var pool = caps.length && rnd() < 0.6 ? caps : ms;
      return toUci(pool[Math.floor(rnd() * pool.length)]);
    }
    var depth = level === 2 ? 2 : 3, ctx = { nodes: 0, ply: 1 }, scored = [];
    for (var i = 0; i < ms.length; i++) {
      g._make(ms[i]);
      var v = -negamax(g, depth - 1, -Infinity, Infinity, ctx);
      g._unmake(ms[i]);
      scored.push({ m: ms[i], v: v + (rnd() * (level === 2 ? 30 : 12)) });
    }
    scored.sort(function (a, b) { return b.v - a.v; });
    return toUci(scored[0].m);
  }
  function toUci(m) { return MAT.rules.alg(m.from) + MAT.rules.alg(m.to) + (m.promotion || ''); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  MAT.engine = {
    bestMove: bestMove,
    evaluate: function (game) { return evaluate(game); },
    /* De computer neemt remise aan als hij duidelijk slechter staat */
    acceptsDraw: function (game, cpuColor) { var e = evaluate(game); var forCpu = cpuColor === 'w' ? e : -e; return forCpu <= -200; },
    rng: mulberry
  };
})(typeof window !== 'undefined' ? window : globalThis);
