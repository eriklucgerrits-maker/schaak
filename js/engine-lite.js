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
  /* ---------- 0.9.3: tip en uitleg ----------
     hint(game): de beste zet volgens de computer (zoekdiepte 3, zonder toeval), met een uitleg in gewone woorden.
     explain(fen, uci): waarom is deze zet goed? Dat zijn feiten uit de stelling (slag, schaak, dreiging, ontwikkeling),
     geen diepe analyse. Gebruikt voor "Tip" en om de zet van de computer uit te leggen. */
  function pubSq(sq) { return MAT.rules.alg(sq); }
  function explain(fen, uci) {
    var R = MAT.rules, g = new R.Game(fen), us = g.turn(), them = us === 'w' ? 'b' : 'w', legal = g._legal(), m = null, i;
    for (i = 0; i < legal.length; i++) if (toUci(legal[i]) === uci) { m = legal[i]; break; }
    if (!m) return [];
    var ty = m.piece.toLowerCase(), cap = m.captured ? m.captured.toLowerCase() : null, out = [];
    var hitBefore = g.attacked(m.from, them), rec = g.move(uci), san = rec.san, last = san.charAt(san.length - 1);
    var hitAfter = g.attacked(m.to, them);
    if (last === '#') out.push({ k: 'mate' });
    else if (m.promotion) out.push({ k: 'promo', n: m.promotion });
    if (cap) out.push({ k: !hitAfter ? 'capFree' : (VAL[cap] > VAL[ty] ? 'capWin' : 'cap'), p: ty, c: cap });
    if (last === '+') out.push({ k: 'check', p: ty });
    if (m.flags === 'k' || m.flags === 'q') out.push({ k: 'castle' });
    if (hitBefore && !hitAfter && !cap && ty !== 'k') out.push({ k: 'escape', p: ty });
    /* dreiging: welke stukken kan het verzette stuk nu slaan? (een stuk dat meer waard is, of dat onbeschermd staat) */
    var t0 = g.t; g.t = us; var ps = g._pseudo(m.to), best = null; g.t = t0;
    ps.forEach(function (x) {
      if (!x.captured) return; var tt = x.captured.toLowerCase(); if (tt === 'k') return;
      var defended = g.attacked(x.to, them);
      if (VAL[tt] > VAL[ty] || !defended) { if (!best || VAL[tt] > VAL[best]) best = tt; }
    });
    if (best && !(cap && last === '+')) out.push({ k: 'threat', p: ty, c: best });
    var fromRank = 8 - (m.from >> 4);
    if ((ty === 'n' || ty === 'b') && ((us === 'w' && fromRank === 1) || (us === 'b' && fromRank === 8)) && g.full < 20) out.push({ k: 'develop', p: ty });
    if (ty === 'p' && /^[de][45]$/.test(pubSq(m.to)) && g.full < 20) out.push({ k: 'centre' });
    if (!out.length) out.push({ k: 'improve', p: ty });
    return out.slice(0, 3);
  }
  function explainText(why) {
    var t = MAT.t || function (k) { return k; };
    return (why || []).map(function (w) {
      var P = function (x) { return t('piece.' + x); };
      var pt = w.p ? t('piece.' + w.p + '.the') : '';
      var prm = { p: w.p ? P(w.p) : '', c: w.c ? P(w.c) : '', n: w.n ? P(w.n) : '', pt: pt, Pt: pt.charAt(0).toUpperCase() + pt.slice(1) };
      return t('why.' + w.k, prm);
    });
  }
  function hint(game, seed) {
    var R = MAT.rules, fen = game.fen(), g = new R.Game(fen), ms = order(g._legal()); if (!ms.length) return null;
    var ctx = { nodes: 0, ply: 1 }, best = null, alpha = -Infinity, i, v;
    for (i = 0; i < ms.length; i++) {
      g._make(ms[i]); v = -negamax(g, 2, -Infinity, -alpha, ctx); g._unmake(ms[i]);
      if (v > alpha || !best) { alpha = v; best = ms[i]; }
    }
    var uci = toUci(best), rec = new R.Game(fen).move(uci);
    return { uci: uci, from: rec.from, to: rec.to, san: rec.san, piece: rec.piece, score: alpha, why: explain(fen, uci) };
  }
  function toUci(m) { return MAT.rules.alg(m.from) + MAT.rules.alg(m.to) + (m.promotion || ''); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  MAT.engine = {
    bestMove: bestMove,
    evaluate: function (game) { return evaluate(game); },
    /* De computer neemt remise aan als hij duidelijk slechter staat */
    acceptsDraw: function (game, cpuColor) { var e = evaluate(game); var forCpu = cpuColor === 'w' ? e : -e; return forCpu <= -200; },
    rng: mulberry,
    hint: hint, explain: explain, explainText: explainText
  };
})(typeof window !== 'undefined' ? window : globalThis);
