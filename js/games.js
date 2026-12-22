/* MAT games.js – Dammen (10x10, Nederlandse regels) en Backgammon: regels, scheidsrechter en computer.
   Zuivere functies, alleen ES5: draait in de app én op de server (PocketBase pb_hooks, zelfde bestand).
   Positie-objecten zijn gewone JSON; elke functie geeft een nieuwe positie terug. */
(function (root) {
  'use strict';
  function err(code) { var e = new Error(code); e.code = code; return e; }
  function opp(c) { return c === 'w' ? 'b' : 'w'; }
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h.toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* =====================  DAMMEN  ===================== */
  var DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  function inb(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 10; }
  function own(ch) { return ch === 'w' || ch === 'W' ? 'w' : ch === 'b' || ch === 'B' ? 'b' : null; }
  function isKing(ch) { return ch === 'W' || ch === 'B'; }

  function ckStart() {
    var s = '';
    for (var i = 0; i < 100; i++) { var r = (i / 10) | 0, c = i % 10; s += (r + c) % 2 === 1 ? (r < 4 ? 'b' : r > 5 ? 'w' : '.') : '.'; }
    var reps = {}; reps[fnv(s + 'w')] = 1;
    return { s: s, t: 'w', np: 0, reps: reps };
  }
  /* alle volledige slagreeksen vanaf 'from'; b = bord-array met de slaande steen al opgetild */
  function ckCapRec(b, from, king, me, path, caps, out) {
    for (var di = 0; di < 4; di++) {
      var dr = DIRS[di][0], dc = DIRS[di][1], r = (from / 10) | 0, c = from % 10, vr, vc;
      if (king) { vr = r + dr; vc = c + dc; while (inb(vr, vc) && b[vr * 10 + vc] === '.') { vr += dr; vc += dc; } }
      else { vr = r + dr; vc = c + dc; }
      if (!inb(vr, vc)) continue;
      var vi = vr * 10 + vc;
      if (own(b[vi]) !== opp(me) || caps.indexOf(vi) >= 0) continue;
      var lr = vr + dr, lc = vc + dc;
      while (inb(lr, lc) && b[lr * 10 + lc] === '.') {
        var li = lr * 10 + lc, before = out.length;
        path.push(li); caps.push(vi);
        ckCapRec(b, li, king, me, path, caps, out);
        if (out.length === before) out.push({ path: path.slice(), caps: caps.slice() });
        path.pop(); caps.pop();
        if (!king) break;
        lr += dr; lc += dc;
      }
    }
  }
  function ckLegalArr(b, side) {
    var caps = [], i, ch;
    for (i = 0; i < 100; i++) {
      ch = b[i]; if (own(ch) !== side) continue;
      var k = isKing(ch); b[i] = '.';
      var out = []; ckCapRec(b, i, k, side, [i], [], out);
      b[i] = ch;
      for (var j = 0; j < out.length; j++) { out[j].king = k; out[j].from = i; caps.push(out[j]); }
    }
    if (caps.length) {
      var max = 0; for (i = 0; i < caps.length; i++) if (caps[i].caps.length > max) max = caps[i].caps.length;
      return caps.filter(function (m) { return m.caps.length === max; });
    }
    var moves = [];
    for (i = 0; i < 100; i++) {
      ch = b[i]; if (own(ch) !== side) continue;
      var r = (i / 10) | 0, c = i % 10, kg = isKing(ch);
      for (var d = 0; d < 4; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1];
        if (!kg && dr !== (side === 'w' ? -1 : 1)) continue;
        var rr = r + dr, cc = c + dc;
        while (inb(rr, cc) && b[rr * 10 + cc] === '.') {
          moves.push({ path: [i, rr * 10 + cc], caps: [], king: kg, from: i });
          if (!kg) break; rr += dr; cc += dc;
        }
      }
    }
    return moves;
  }
  function ckApplyArr(b, m, side) { /* wijzigt b; geeft true terug als de steen promoveert */
    var ch = b[m.from]; b[m.from] = '.';
    for (var i = 0; i < m.caps.length; i++) b[m.caps[i]] = '.';
    var to = m.path[m.path.length - 1], promo = !m.king && (side === 'w' ? ((to / 10) | 0) === 0 : ((to / 10) | 0) === 9);
    b[to] = promo ? ch.toUpperCase() : ch; return promo;
  }
  function ckMoveStr(m) { return m.path.join('-'); }
  function ckLegal(pos) { return ckLegalArr(pos.s.split(''), pos.t).map(function (m) { m.str = ckMoveStr(m); return m; }); }
  function ckPlay(pos, str) {
    var b = pos.s.split(''), list = ckLegalArr(b, pos.t), m = null;
    for (var i = 0; i < list.length; i++) if (ckMoveStr(list[i]) === str) { m = list[i]; break; }
    if (!m) throw err('illegal');
    var side = pos.t, promo = ckApplyArr(b, m, side), np = (m.king && !m.caps.length) ? pos.np + 1 : 0;
    var s = b.join(''), nt = opp(side), reps = clone(pos.reps || {}), key = fnv(s + nt);
    reps[key] = (reps[key] || 0) + 1;
    var np2 = { s: s, t: nt, np: np, reps: reps }, over = null;
    if (!ckLegalArr(b, nt).length) over = { result: side === 'w' ? '1-0' : '0-1', reason: 'no_moves' };
    else if (reps[key] >= 3) over = { result: '1/2-1/2', reason: 'repetition' };
    else if (np >= 50) over = { result: '1/2-1/2', reason: 'no_progress' };
    return { pos: np2, over: over, move: { str: str, from: m.from, to: m.path[m.path.length - 1], path: m.path, caps: m.caps, promoted: promo, by: side } };
  }
  var CKV = { w: 100, b: 100, W: 320, B: 320 };
  function ckEval(b, side) {
    var sc = 0;
    for (var i = 0; i < 100; i++) {
      var ch = b[i]; if (ch === '.') continue; var o = own(ch), r = (i / 10) | 0, c = i % 10, v = CKV[ch];
      if (!isKing(ch)) { v += (o === 'w' ? 9 - r : r) * 4; if ((o === 'w' && r === 9) || (o === 'b' && r === 0)) v += 8; }
      v += (4.5 - Math.abs(c - 4.5)) * 1.5 + (4.5 - Math.abs(r - 4.5)) * 1.2;
      sc += o === side ? v : -v;
    }
    return sc;
  }
  function ckSearch(b, side, me, depth, alpha, beta, deadline) {
    var list = ckLegalArr(b, side);
    if (!list.length) return side === me ? -100000 - depth : 100000 + depth;
    if (depth === 0) return ckEval(b, me);
    if (deadline && Date.now() > deadline) return ckEval(b, me);
    var best = side === me ? -Infinity : Infinity;
    for (var i = 0; i < list.length; i++) {
      var nb = b.slice(); ckApplyArr(nb, list[i], side);
      var v = ckSearch(nb, opp(side), me, depth - 1, alpha, beta, deadline);
      if (side === me) { if (v > best) best = v; if (v > alpha) alpha = v; } else { if (v < best) best = v; if (v < beta) beta = v; }
      if (beta <= alpha) break;
    }
    return best;
  }
  function ckBest(pos, level, rnd) {
    var b = pos.s.split(''), list = ckLegalArr(b, pos.t); if (!list.length) return null;
    rnd = rnd || Math.random;
    if (level <= 1) { var caps = list.filter(function (m) { return m.caps.length; }); var pool = caps.length && rnd() < 0.6 ? caps : list; return ckMoveStr(pool[Math.floor(rnd() * pool.length)]); }
    var depth = level === 2 ? 3 : 5, deadline = level >= 3 ? Date.now() + 1200 : Date.now() + 600, best = null, bv = -Infinity;
    for (var i = 0; i < list.length; i++) {
      var nb = b.slice(); ckApplyArr(nb, list[i], pos.t);
      var v = ckSearch(nb, opp(pos.t), pos.t, depth - 1, -Infinity, Infinity, deadline) + rnd() * (level === 2 ? 14 : 4);
      if (v > bv) { bv = v; best = list[i]; }
    }
    return ckMoveStr(best);
  }

  /* =====================  BACKGAMMON  ===================== */
  /* Punten 1..24. Wit (positief) loopt 24 -> 1, thuisbord 1-6. Zwart (negatief) loopt 1 -> 24, thuisbord 19-24. */
  function bgInit(rnd) {
    var pts = []; for (var i = 0; i <= 24; i++) pts.push(0);
    pts[24] = 2; pts[13] = 5; pts[8] = 3; pts[6] = 5; pts[1] = -2; pts[12] = -5; pts[17] = -3; pts[19] = -5;
    var p = { pts: pts, bar: { w: 0, b: 0 }, off: { w: 0, b: 0 }, t: 'w', dice: null, rem: [] };
    bgRoll(p, rnd); return p;
  }
  function bgRoll(p, rnd) {
    rnd = rnd || Math.random; var a = 1 + Math.floor(rnd() * 6), b = 1 + Math.floor(rnd() * 6);
    p.dice = [a, b]; p.rem = a === b ? [a, a, a, a] : [a, b];
  }
  function cnt(p, side, i) { var v = p.pts[i]; return side === 'w' ? (v > 0 ? v : 0) : (v < 0 ? -v : 0); }
  function allHome(p, side) {
    if (p.bar[side]) return false;
    for (var i = 1; i <= 24; i++) { if (!cnt(p, side, i)) continue; if (side === 'w' ? i > 6 : i < 19) return false; }
    return true;
  }
  function bgSingles(p, die) {
    var side = p.t, out = [], i;
    if (p.bar[side]) { var to = side === 'w' ? 25 - die : die; if (cnt(p, opp(side), to) < 2) out.push({ from: 'bar', to: to, die: die }); return out; }
    var home = allHome(p, side);
    for (i = 1; i <= 24; i++) {
      if (!cnt(p, side, i)) continue;
      var t = side === 'w' ? i - die : i + die;
      if (t < 1 || t > 24) {
        if (!home) continue;
        var dist = side === 'w' ? i : 25 - i;
        if (die === dist) out.push({ from: i, to: 'off', die: die });
        else if (die > dist) {
          var behind = false;
          for (var j = 1; j <= 24; j++) { if (!cnt(p, side, j)) continue; if (side === 'w' ? j > i : j < i) { behind = true; break; } }
          if (!behind) out.push({ from: i, to: 'off', die: die });
        }
      } else if (cnt(p, opp(side), t) < 2) out.push({ from: i, to: t, die: die });
    }
    return out;
  }
  function bgAll(p) {
    var seen = {}, out = [];
    for (var i = 0; i < p.rem.length; i++) { var d = p.rem[i]; if (seen[d]) continue; seen[d] = 1; out = out.concat(bgSingles(p, d)); }
    return out;
  }
  function bgApply(p, m) { /* nieuwe positie, beurt blijft; rem verkleind */
    var q = clone(p), side = q.t, o = opp(side), sgn = side === 'w' ? 1 : -1, hit = false;
    if (m.from === 'bar') q.bar[side]--; else q.pts[m.from] -= sgn;
    if (m.to === 'off') q.off[side]++;
    else { if (cnt(q, o, m.to) === 1) { q.pts[m.to] = 0; q.bar[o]++; hit = true; } q.pts[m.to] += sgn; }
    var k = q.rem.indexOf(m.die); if (k >= 0) q.rem.splice(k, 1);
    q._hit = hit; return q;
  }
  function bgKey(p) { return p.pts.join(',') + '|' + p.bar.w + p.bar.b + p.off.w + p.off.b + '|' + p.t + '|' + p.rem.slice().sort().join(''); }
  function bgMax(p, memo) {
    if (!p.rem.length) return 0;
    var k = bgKey(p); if (memo[k] !== undefined) return memo[k];
    var list = bgAll(p), best = 0;
    for (var i = 0; i < list.length; i++) { var v = 1 + bgMax(bgApply(p, list[i]), memo); if (v > best) best = v; if (best === p.rem.length) break; }
    memo[k] = best; return best;
  }
  function bgLegal(p) {
    var list = bgAll(p); if (!list.length) return [];
    var memo = {}, M = bgMax(p, memo), ok = [];
    for (var i = 0; i < list.length; i++) if (1 + bgMax(bgApply(p, list[i]), memo) === M) ok.push(list[i]);
    var distinct = p.rem.length === 2 && p.rem[0] !== p.rem[1];
    if (M === 1 && distinct) { var hi = Math.max(p.rem[0], p.rem[1]); var big = ok.filter(function (m) { return m.die === hi; }); if (big.length) ok = big; }
    for (var j = 0; j < ok.length; j++) ok[j].str = bgMoveStr(ok[j]);
    return ok;
  }
  function bgMoveStr(m) { return m.from + '-' + m.to; }
  function bgPlay(p, str, rnd) {
    var list = bgLegal(p), m = null;
    for (var i = 0; i < list.length; i++) if (list[i].str === str && (!m || list[i].die < m.die)) m = list[i];
    if (!m) throw err('illegal');
    var side = p.t, q = bgApply(p, m), hit = q._hit; delete q._hit;
    var info = { str: str, from: m.from, to: m.to, die: m.die, hit: hit, by: side, turnEnded: false, passes: [], newDice: null };
    if (q.off[side] >= 15) return { pos: q, over: { result: side === 'w' ? '1-0' : '0-1', reason: 'borne_off' }, move: info };
    if (!q.rem.length || !bgLegal(q).length) {
      info.turnEnded = true; q.t = opp(side); bgRoll(q, rnd); info.newDice = q.dice.slice();
      var guard = 0;
      while (!bgLegal(q).length && guard++ < 6) { info.passes.push({ by: q.t, dice: q.dice.slice() }); q.t = opp(q.t); bgRoll(q, rnd); info.newDice = q.dice.slice(); }
    }
    return { pos: q, over: null, move: info };
  }
  function bgPips(p, side) {
    var s = p.bar[side] * 25;
    for (var i = 1; i <= 24; i++) { var n = cnt(p, side, i); if (n) s += n * (side === 'w' ? i : 25 - i); }
    return s;
  }
  function bgEval(p, side) {
    var o = opp(side), sc = (bgPips(p, o) - bgPips(p, side)) * 1.0 + (p.off[side] - p.off[o]) * 14 - p.bar[side] * 22 + p.bar[o] * 18;
    for (var i = 1; i <= 24; i++) {
      var n = cnt(p, side, i), m = cnt(p, o, i), hb = side === 'w' ? i <= 6 : i >= 19;
      if (n === 1) { var exposed = 0; for (var j = 1; j <= 24; j++) { var mo = cnt(p, o, j); if (mo && (o === 'w' ? j > i : j < i)) exposed++; } sc -= 6 + Math.min(exposed, 3) * 2 + (p.bar[o] ? 4 : 0); }
      else if (n >= 2) { sc += 5 + (hb ? 4 : 0) + (n > 4 ? -2 * (n - 4) : 0); }
      if (m === 1 && n === 0) sc += 0;
    }
    return sc;
  }
  /* beste volledige beurt (lijst zetten) voor de speler die aan zet is */
  function bgBest(p, level, rnd) {
    rnd = rnd || Math.random; var seqs = [], seen = {};
    (function dfs(q, seq) {
      var list = bgLegal(q);
      if (!list.length || !q.rem.length) { var k = bgKey(q) + '#' + q.t; if (!seen[k]) { seen[k] = 1; seqs.push({ seq: seq, pos: q }); } return; }
      for (var i = 0; i < list.length; i++) { var r = bgApply(q, list[i]); dfs(r, seq.concat([list[i].str])); }
    })(p, []);
    if (!seqs.length) return [];
    if (level <= 1) return seqs[Math.floor(rnd() * seqs.length)].seq;
    var best = null, bv = -Infinity;
    for (var i = 0; i < seqs.length; i++) { var v = bgEval(seqs[i].pos, p.t) + rnd() * (level === 2 ? 9 : 1.5); if (v > bv) { bv = v; best = seqs[i]; } }
    return best.seq;
  }

  /* =====================  GEDEELDE SCHEIDSRECHTER (niet-schaakspellen)  ===================== */
  var KINDS = {
    checkers: { name: 'Dammen', humanDraw: true, cpuLevels: [1, 2, 3], init: function () { return ckStart(); }, play: ckPlay, legal: ckLegal, best: ckBest },
    backgammon: { name: 'Backgammon', humanDraw: false, cpuLevels: [1, 2, 3], init: bgInit, play: bgPlay, legal: bgLegal, best: bgBest }
  };
  var DRAW_COOLDOWN = 3;
  function colorOf(g, uid) { return g.w === uid ? 'w' : g.b === uid ? 'b' : null; }
  function pairKey(a, b, type) { var k = [a, b].sort().join('|'); return type && type !== 'chess' ? k + '|' + type : k; }
  function newGame(type, id, me, opp2, color, level, now, rnd) {
    var K = KINDS[type]; if (!K) throw err('bad_game');
    if (!me) throw err('auth'); if (!opp2 || opp2 === me) throw err('self');
    var c = color === 'w' || color === 'b' ? color : ((rnd || Math.random)() < 0.5 ? 'w' : 'b');
    return { id: id, type: type, w: c === 'w' ? me : opp2, b: c === 'w' ? opp2 : me, challenger: me,
      status: opp2 === 'cpu' ? 'active' : 'pending', level: opp2 === 'cpu' ? (K.cpuLevels.indexOf(level) >= 0 ? level : 1) : null,
      pos: K.init(rnd), moves: [], ply: 0, result: null, reason: null, last: null, draw: null, lastDraw: {},
      created: now, updated: now, pairKey: pairKey(me, opp2, type) };
  }
  function finish(g, result, reason, now) { g.status = 'finished'; g.result = result; g.reason = reason; g.draw = null; g.ended = now; }
  function move(g, actor, mv, expectedPly, now, rnd) {
    if (!g || g.status !== 'active') throw err('not_active');
    var K = KINDS[g.type]; if (!K) throw err('bad_game');
    var c = colorOf(g, actor); if (!c) throw err('forbidden');
    if (parseInt(expectedPly, 10) !== g.ply) throw err('stale');
    if (g.pos.t !== c) throw err('not_your_turn');
    var r = K.play(g.pos, String(mv == null ? '' : mv), rnd);
    g.pos = r.pos; g.moves.push(r.move.str); g.ply++; g.last = r.move;
    if (r.move.passes) for (var i = 0; i < r.move.passes.length; i++) g.moves.push('pass');
    if (g.draw && g.draw.by !== actor) g.draw = null;
    if (r.over) finish(g, r.over.result, r.over.reason, now);
    g.updated = now; return r.move;
  }
  function offerDraw(g, me, now) {
    if (!g || g.status !== 'active') throw err('not_active');
    var K = KINDS[g.type]; if (!K || !K.humanDraw) throw err('no_draw');
    var c = colorOf(g, me); if (!c) throw err('forbidden');
    if (g.draw) throw err(g.draw.by === me ? 'draw_open' : 'draw_incoming');
    var last = g.lastDraw && g.lastDraw[me];
    if (last != null && g.ply - last < DRAW_COOLDOWN * 2) { var e = err('draw_cooldown'); e.left = Math.ceil((DRAW_COOLDOWN * 2 - (g.ply - last)) / 2); throw e; }
    g.lastDraw = g.lastDraw || {}; g.lastDraw[me] = g.ply;
    if ((c === 'w' ? g.b : g.w) === 'cpu') { g.updated = now; return { cpu: true, accepted: false }; }
    g.draw = { by: me, ply: g.ply }; g.updated = now; return { cpu: false };
  }
  function answerDraw(g, me, accept, now) {
    if (!g || g.status !== 'active' || !g.draw) throw err('not_active');
    if (g.draw.by === me || !colorOf(g, me)) throw err('forbidden');
    if (accept) finish(g, '1/2-1/2', 'agreed', now); else g.draw = null; g.updated = now;
  }
  function resign(g, me, now) {
    if (!g || g.status !== 'active') throw err('not_active');
    var c = colorOf(g, me); if (!c) throw err('forbidden');
    finish(g, c === 'w' ? '0-1' : '1-0', 'resign', now); g.resignedBy = me; g.updated = now;
  }
  var api = { KINDS: KINDS, newGame: newGame, move: move, offerDraw: offerDraw, answerDraw: answerDraw, resign: resign, pairKey: pairKey, colorOf: colorOf,
    ck: { start: ckStart, legal: ckLegal, play: ckPlay, best: ckBest, eval: ckEval }, bg: { init: bgInit, legal: bgLegal, play: bgPlay, best: bgBest, pips: bgPips, count: cnt, roll: bgRoll }, VERSION: '1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.MAT = window.MAT || {}; window.MAT.games = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
