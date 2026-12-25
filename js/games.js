/* MAT games.js – Dammen (10x10, Nederlandse regels), Backgammon en Beverbende: regels, scheidsrechter en computer.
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

  /* =====================  BEVERBENDE (0.9.14)  =====================
     Kaartspel voor 2 spelers, tegen elkaar of tegen de computer. 66 kaarten: 0-8 elk 4x, 9 negen keer, en 21 speciale: 9x Ruilen (R), 7x Spieken (S), 5x Twee keer trekken (T).
     Elke speler heeft 4 gedekte kaarten; wie na de afgesproken rondes de minste punten heeft wint. Kaarten staan als tekens in strings: '0'..'9', 'R', 'S', 'T'.
     GEHEIME INFORMATIE: de server bewaart de hele stand (g.pos). Elke speler krijgt alleen bvView(g, kleur) te zien; de computer beslist uitsluitend op basis van die view (bvCpuDecide).
     Een beurt is: (draw of b:i) -> (d / s:i / r:i:j / p:i / t) -> pass of knock. Alle zetten zijn teksten zonder kaartwaarden. */
  var BV_N = 4;
  function bvDeck() { var s = '', i, k; for (i = 0; i <= 8; i++) for (k = 0; k < 4; k++) s += i; for (k = 0; k < 9; k++) s += '9'; for (k = 0; k < 9; k++) s += 'R'; for (k = 0; k < 7; k++) s += 'S'; for (k = 0; k < 5; k++) s += 'T'; return s; }
  function bvShuffle(s, rnd) { var a = s.split(''), i, j, t; rnd = rnd || Math.random; for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a.join(''); }
  function bvSp(c) { return c === 'R' || c === 'S' || c === 'T'; }
  function bvVal(c) { return bvSp(c) ? 0 : c.charCodeAt(0) - 48; }
  function bvRep(s, i, c) { return s.slice(0, i) + c + s.slice(i + 1); }
  function bvIdx(x, max) { var n = parseInt(x, 10); if (isNaN(n) || String(n) !== String(x) || n < 0 || n > max) throw err('bad_move'); return n; }

  function bvDealRound(p, rnd) {
    var d = bvShuffle(bvDeck(), rnd);
    p.w = d.slice(0, BV_N); p.b = d.slice(BV_N, 2 * BV_N); p.dc = d.charAt(2 * BV_N); p.dk = d.slice(2 * BV_N + 1);
    p.k = { w: bvRep(bvRep('----', 0, p.w.charAt(0)), 3, p.w.charAt(3)), b: bvRep(bvRep('----', 0, p.b.charAt(0)), 3, p.b.charAt(3)) };   /* aan het begin bekijkt iedereen de twee buitenste kaarten */
    p.hd = ''; p.two = 0; p.pk = null; p.kn = ''; p.n = { w: 0, b: 0 }; p.sub = 'start'; p.fin = null; p.lt = null;
    p.rdy = { w: p.cpu.w ? 1 : 0, b: p.cpu.b ? 1 : 0 }; p.ph = 'init'; p.t = p.st;
    if (p.rdy.w && p.rdy.b) p.ph = 'play';   /* twee computers (alleen in tests) beginnen meteen */
  }
  function bvInit(rnd, opts) {
    opts = opts || {}; var r = parseInt(opts.rounds, 10); if (isNaN(r) || r < 0) r = 0; if (r > 20) r = 20;
    var p = { v: 1, rounds: r, rd: 1, st: 'w', cpu: { w: !!(opts.cpu && opts.cpu.w), b: !!(opts.cpu && opts.cpu.b) }, rs: [], tt: { w: 0, b: 0 } };
    bvDealRound(p, rnd); return p;
  }
  /* trekt de bovenste kaart van de trekstapel; is die op, dan wordt de aflegstapel (behalve de bovenste kaart) geschud tot nieuwe trekstapel */
  function bvPop(p, rnd) {
    if (!p.dk.length) { var top = p.dc.slice(-1), rest = p.dc.slice(0, -1); if (!rest.length) throw err('deck_empty'); p.dk = bvShuffle(rest, rnd); p.dc = top; }
    var c = p.dk.slice(-1); p.dk = p.dk.slice(0, -1); return c;
  }
  function bvScoreRow(row) { var s = 0, i; for (i = 0; i < BV_N; i++) s += bvVal(row.charAt(i)); return s; }
  /* einde van een ronde: speciale kaarten worden vervangen door getallen van de trekstapel (de klopper eerst), daarna wordt alles omgedraaid en geteld */
  function bvEndRound(g, now, rnd) {
    var p = g.pos, order = p.kn === 'b' ? ['b', 'w'] : ['w', 'b'], i, j, c, row, x, rowRes = { w: p.w, b: p.b };
    for (j = 0; j < 2; j++) {
      c = order[j]; row = rowRes[c];
      for (i = 0; i < BV_N; i++) if (bvSp(row.charAt(i))) { p.dc += row.charAt(i); do { x = bvPop(p, rnd); if (bvSp(x)) p.dc += x; } while (bvSp(x)); row = bvRep(row, i, x); }
      rowRes[c] = row;
    }
    p.w = rowRes.w; p.b = rowRes.b;
    var sw = bvScoreRow(p.w), sb = bvScoreRow(p.b);
    p.fin = { w: p.w, b: p.b, sw: sw, sb: sb }; p.rs.push([sw, sb]); p.tt.w += sw; p.tt.b += sb;
    p.hd = ''; p.two = 0; p.pk = null; p.sub = 'start';
    if (p.rounds > 0 && p.rd >= p.rounds) { p.ph = 'over'; bvFinish(g, 'score', now); }
    else { p.ph = 'between'; p.rdy = { w: p.cpu.w ? 1 : 0, b: p.cpu.b ? 1 : 0 }; if (p.rdy.w && p.rdy.b) { p.rd++; p.st = opp(p.st); bvDealRound(p, rnd); } }
  }
  function bvFinish(g, why, now) { var p = g.pos, res = p.tt.w < p.tt.b ? '1-0' : p.tt.b < p.tt.w ? '0-1' : '1/2-1/2'; p.ph = 'over'; finish(g, res, why, now); }

  /* lt = de laatste beurt in gebeurtenissen (alleen openbare dingen). n = volgnummer van de beurt: de telefoon speelt elke beurt maar een keer af (0.9.16). */
  function bvNote(p, c, e) { if (!p.lt || p.lt.c !== c || p.lt.done) { p.seq = (p.seq || 0) + 1; p.lt = { c: c, e: [], n: p.seq }; } p.lt.e.push(e); }
  /* voert een zet uit. Geeft { str, h } terug: h = true als de beurt is doorgegeven of het spel veranderde van fase (dan melden we de ander) */
  function bvAct(g, actor, mv, now, rnd) {
    if (!g || g.status !== 'active') throw err('not_active');
    var p = g.pos, c = actor, o = opp(c), m = String(mv == null ? '' : mv), q = m.split(':'), a = q[0], i, j, x, old, row, res = { str: m, h: false };
    if (c !== 'w' && c !== 'b') throw err('forbidden');
    if (m.length > 12) throw err('bad_move');
    /* een bevestiging die te laat aankomt (dubbel getikt, of de telefoon van de ander was sneller) is geen fout */
    if (q.length === 1 && ((a === 'ready' && p.ph !== 'init') || (a === 'next' && p.ph === 'init'))) return res;
    if (p.ph === 'init') {
      if (a !== 'ready' || q.length !== 1) throw err('bad_move');
      if (!p.rdy[c]) { p.rdy[c] = 1; if (p.rdy.w && p.rdy.b) { p.ph = 'play'; p.t = p.st; p.sub = 'start'; res.h = true; } }
      return res;
    }
    if (p.ph === 'between') {
      if (a === 'next' && q.length === 1) { if (!p.rdy[c]) { p.rdy[c] = 1; if (p.rdy.w && p.rdy.b) { p.rd++; p.st = opp(p.st); bvDealRound(p, rnd); res.h = true; } } return res; }
      if (a === 'stop' && q.length === 1) { bvFinish(g, 'stopped', now); res.h = true; return res; }
      throw err('bad_move');
    }
    if (p.ph !== 'play') throw err('not_active');
    if (p.t !== c) throw err('not_your_turn');
    row = p[c];
    if (p.sub === 'start') {
      if (a === 'draw' && q.length === 1) { p.lt = null; bvNote(p, c, 'dr'); p.hd = bvPop(p, rnd); p.two = 0; p.sub = 'hand'; return res; }
      if (a === 'b' && q.length === 2) {
        i = bvIdx(q[1], 3); x = p.dc.slice(-1); if (!x || bvSp(x)) throw err('bad_move');
        old = row.charAt(i); p.dc = p.dc.slice(0, -1) + old; p[c] = bvRep(row, i, x); p.k[c] = bvRep(p.k[c], i, x);
        p.lt = null; bvNote(p, c, 'b:' + i + ':' + old); p.sub = 'end'; return res;
      }
      throw err('bad_move');
    }
    if (p.sub === 'hand') {
      x = p.hd;
      if (a === 'd' && q.length === 1) { p.dc += x; bvNote(p, c, 'd:' + x); if (p.two) { p.hd = bvPop(p, rnd); p.two = 0; bvNote(p, c, 'dr'); } else { p.hd = ''; p.sub = 'end'; } return res; }
      if (a === 's' && q.length === 2) {
        if (bvSp(x)) throw err('bad_move'); i = bvIdx(q[1], 3); old = row.charAt(i); p.dc += old; p[c] = bvRep(row, i, x); p.k[c] = bvRep(p.k[c], i, x);
        bvNote(p, c, 'sw:' + i + ':' + old); p.hd = ''; p.two = 0; p.sub = 'end'; return res;
      }
      if (a === 'r' && q.length === 3) {
        if (x !== 'R') throw err('bad_move'); i = bvIdx(q[1], 3); j = bvIdx(q[2], 3);
        var mine = row.charAt(i), theirs = p[o].charAt(j); p.dc += 'R'; p[c] = bvRep(row, i, theirs); p[o] = bvRep(p[o], j, mine); p.k[c] = bvRep(p.k[c], i, '-'); p.k[o] = bvRep(p.k[o], j, '-');
        bvNote(p, c, 'R:' + i + ':' + j); p.hd = ''; p.two = 0; p.sub = 'end'; return res;
      }
      if (a === 'p' && q.length === 2) {
        if (x !== 'S') throw err('bad_move'); i = bvIdx(q[1], 3); p.dc += 'S'; p.pk = { i: i, c: row.charAt(i) }; p.k[c] = bvRep(p.k[c], i, row.charAt(i));
        bvNote(p, c, 'S:' + i); p.hd = ''; p.two = 0; p.sub = 'end'; return res;
      }
      if (a === 't' && q.length === 1) {
        if (x !== 'T') throw err('bad_move'); p.dc += 'T'; bvNote(p, c, 'T'); p.hd = bvPop(p, rnd); p.two = 1; return res;
      }
      throw err('bad_move');
    }
    if (p.sub === 'end') {
      if ((a !== 'pass' && a !== 'knock') || q.length !== 1) throw err('bad_move');
      if (a === 'knock' && (p.kn || p.n[o] < 1)) throw err('cant_knock');   /* kloppen mag pas als de ander ook minstens een keer aan de beurt is geweest, en maar een keer per ronde */
      p.n[c]++; p.pk = null;
      if (a === 'knock') { p.kn = c; bvNote(p, c, 'k'); }
      p.lt.done = 1; res.h = true;
      if (p.kn && p.kn !== c) { bvEndRound(g, now, rnd); if (g.status === 'active') p.t = o; } else { p.t = o; p.sub = 'start'; }
      return res;
    }
    throw err('bad_move');
  }

  /* ---------- wat een speler te zien krijgt ---------- */
  function bvView(g, viewer, forCpu) {
    var p = g.pos, me = viewer === 'w' || viewer === 'b' ? viewer : null, o = me ? opp(me) : 'b', fin = g.status === 'finished', show = {}, v, mine, theirs, i;
    if (!me) me = 'w'; o = opp(me);
    mine = '????'; theirs = '????';
    if (p.ph === 'init' && !p.rdy[me]) { mine = bvRep(bvRep(mine, 0, p[me].charAt(0)), 3, p[me].charAt(3)); }
    if (p.ph === 'play' && p.t === me && p.pk) mine = bvRep(mine, p.pk.i, p.pk.c);
    if ((p.ph === 'between' || p.ph === 'over') && p.fin) { mine = p.fin[me]; theirs = p.fin[o]; }
    if (fin && !p.fin) { mine = p[me]; theirs = p[o]; }
    var vt = p.t; if (p.ph === 'init' || p.ph === 'between') vt = p.rdy[me] ? o : me;   /* nog niet bevestigd = jij bent aan zet */
    v = { v: p.v, t: vt, ph: p.ph, sub: p.sub, me: me, rd: p.rd, rounds: p.rounds, st: p.st, dkn: p.dk.length, dc: p.dc.slice(-1), dcn: p.dc.length, mc: mine, mk: p.k[me], oc: theirs,
      hd: p.t === me ? p.hd : (p.hd ? '?' : ''), two: p.two ? 1 : 0, kn: p.kn, rdy: { w: p.rdy.w ? 1 : 0, b: p.rdy.b ? 1 : 0 }, n: { w: p.n.w, b: p.n.b }, rs: p.rs.slice(), tt: { w: p.tt.w, b: p.tt.b }, lt: p.lt ? { c: p.lt.c, e: p.lt.e.slice(), n: p.lt.n || 0, done: p.lt.done ? 1 : 0 } : null, seq: p.seq || 0,
      can: { knock: p.ph === 'play' && p.t === me && p.sub === 'end' && !p.kn && p.n[o] >= 1 }, cpu: { w: !!p.cpu.w, b: !!p.cpu.b } };
    if (p.ph === 'play' && p.t === me && p.pk) v.pk = { i: p.pk.i, c: p.pk.c };
    if (p.fin) v.fin = { w: p.fin.w, b: p.fin.b, sw: p.fin.sw, sb: p.fin.sb };
    if (forCpu) v.dh = p.dc;
    return v;
  }
  /* een kopie van de partij die naar een speler mag: alleen zijn eigen zicht. Spelers die niet meespelen krijgen niets te zien (alleen de buitenkant). */
  function bvPublicGame(g, viewer) {
    var c = g.w === viewer ? 'w' : g.b === viewer ? 'b' : null, out = {}, k;
    for (k in g) if (k !== 'pos' && k !== 'moves') out[k] = g[k];
    out.moves = (g.moves || []).slice(-30);
    out.pos = c ? bvView(g, c) : { v: g.pos.v, t: g.pos.t, ph: g.pos.ph, rd: g.pos.rd, rounds: g.pos.rounds, tt: g.pos.tt, rs: g.pos.rs };
    return out;
  }

  /* ---------- de computer ----------
     bvCpuDecide krijgt ALLEEN een view (wat de computer zelf mag weten) en kiest een zet. Hij kent zijn eigen bekeken kaarten (v.mk), de open aflegstapel en wat hij in handen heeft.
     Niveau 1 vergeet vaak wat hij gezien heeft en speelt onhandig, niveau 2 is redelijk, niveau 3 onthoudt alles en rekent met kansen op de kaarten die er nog zijn. */
  var BV_COUNT = { '0': 4, '1': 4, '2': 4, '3': 4, '4': 4, '5': 4, '6': 4, '7': 4, '8': 4, '9': 9 };
  function bvExpect(v, lvl) {
    var rem = {}, k, i, c, s = 0, n = 0;
    for (k in BV_COUNT) rem[k] = BV_COUNT[k];
    if (lvl >= 3) {
      for (i = 0; i < (v.dh || '').length; i++) { c = v.dh.charAt(i); if (rem[c] > 0) rem[c]--; }
      for (i = 0; i < v.mk.length; i++) { c = v.mk.charAt(i); if (rem[c] > 0) rem[c]--; }
      if (v.hd && v.hd !== '?' && rem[v.hd] > 0) rem[v.hd]--;
    } else return 4.6;
    for (k in rem) { s += (+k) * rem[k]; n += rem[k]; }
    return n > 0 ? s / n : 4.6;
  }
  function bvEst(v, lvl, e) { var out = [], i, c; for (i = 0; i < BV_N; i++) { c = v.mk.charAt(i); out.push(c === '-' || bvSp(c) ? e : bvVal(c)); } return out; }
  function bvBest(est, gainOf, rnd) { var best = -1, bg = -99, i, g, ties = []; for (i = 0; i < est.length; i++) { g = est[i] - gainOf; if (g > bg + 1e-9) { bg = g; best = i; ties = [i]; } else if (Math.abs(g - bg) <= 1e-9) ties.push(i); } if (ties.length > 1) best = ties[Math.floor(rnd() * ties.length)]; return { i: best, g: bg }; }
  function bvCpuDecide(v, lvl, rnd) {
    rnd = rnd || Math.random; lvl = lvl >= 3 ? 3 : lvl === 2 ? 2 : 1;
    var e = bvExpect(v, lvl), est = bvEst(v, lvl, e), thr = lvl === 3 ? 1 : lvl === 2 ? 1.6 : 2.4, b, x, i, unk = [], tot = 0, known = 0, lim, me = v.me;
    if (v.ph === 'init') return 'ready';
    if (v.ph === 'between') return 'next';
    for (i = 0; i < BV_N; i++) { if (v.mk.charAt(i) === '-' || bvSp(v.mk.charAt(i))) unk.push(i); else known++; tot += est[i]; }
    if (v.sub === 'start') {
      x = v.dc; if (x && !bvSp(x)) { b = bvBest(est, bvVal(x), rnd); if (b.g >= thr) return 'b:' + b.i; }
      return 'draw';
    }
    if (v.sub === 'hand') {
      x = v.hd;
      if (!bvSp(x)) { b = bvBest(est, bvVal(x), rnd); return (b.g >= thr || (!v.two && b.g >= thr - 0.4 && lvl === 3)) ? 's:' + b.i : 'd'; }
      if (x === 'R') {
        b = bvBest(est, 0, rnd); lim = lvl === 3 ? 2.2 : lvl === 2 ? 3 : 4;
        if (est[b.i] - e >= lim && v.mk.charAt(b.i) !== '-') return 'r:' + b.i + ':' + Math.floor(rnd() * BV_N);
        return 'd';
      }
      if (x === 'S') { if (unk.length) return 'p:' + unk[Math.floor(rnd() * unk.length)]; return 'd'; }
      if (x === 'T') { if (lvl === 1 && rnd() < 0.5) return 'd'; return 't'; }
      return 'd';
    }
    /* beurt afronden: kloppen als de geschatte som laag genoeg is (de drempel loopt langzaam op zodat een spel altijd eindigt) */
    lim = (lvl === 3 ? 9 : lvl === 2 ? 10 : 12) + Math.floor((v.n[me] || 0) / 4);
    if (v.can.knock && tot <= lim && known >= (lvl === 3 ? 3 : lvl === 2 ? 2 : 1) && (lvl > 1 || rnd() < 0.7)) return 'knock';
    return 'pass';
  }
  /* de computer vergeet (niveau 1 en 2) soms wat hij gezien heeft; dat gebeurt aan het begin van zijn beurt */
  function bvForget(p, c, lvl, rnd) {
    var f = lvl >= 3 ? 0 : lvl === 2 ? 0.12 : 0.35, i, k = p.k[c];
    if (!f) return; for (i = 0; i < BV_N; i++) if (k.charAt(i) !== '-' && rnd() < f) k = bvRep(k, i, '-');
    p.k[c] = k;
  }
  function bvApply(g, actor, mv, now, rnd) {
    var r = bvAct(g, actor, mv, now, rnd);
    g.ply++; g.moves.push(actor + ':' + mv); if (g.moves.length > 120) g.moves = g.moves.slice(-60);
    g.last = { str: mv, c: actor }; g.updated = now; return r;
  }
  function bvCpuRun(g, now, rnd) {
    var p = g.pos, guard = 0, c, lvl = g.level || 1, mv, v;
    while (g.status === 'active' && p.ph === 'play' && p.cpu[p.t] && guard++ < 80) {
      c = p.t; if (p.sub === 'start') bvForget(p, c, lvl, rnd);
      v = bvView(g, c, true); mv = bvCpuDecide(v, lvl, rnd); bvApply(g, c, mv, now, rnd);
    }
  }
  /* de zet van een mens: controleren, uitvoeren, en daarna laat de server de computer spelen tot de mens weer aan de beurt is */
  function bvMove(g, actor, mv, expectedPly, now, rnd) {
    var a = String(mv == null ? '' : mv).split(':')[0], free = (a === 'ready' || a === 'next' || a === 'stop'), r;
    if (!g || g.status !== 'active') throw err('not_active');
    if (!colorOf(g, actor)) throw err('forbidden');
    if (!free && parseInt(expectedPly, 10) !== g.ply) throw err('stale');
    if (g.pos.cpu[colorOf(g, actor)]) throw err('forbidden');
    r = bvApply(g, colorOf(g, actor), mv, now, rnd); bvCpuRun(g, now, rnd); return r;
  }

  /* =====================  GEDEELDE SCHEIDSRECHTER (niet-schaakspellen)  ===================== */
  var KINDS = {
    checkers: { name: 'Dammen', humanDraw: true, cpuLevels: [1, 2, 3], init: function () { return ckStart(); }, play: ckPlay, legal: ckLegal, best: ckBest },
    backgammon: { name: 'Backgammon', humanDraw: false, cpuLevels: [1, 2, 3], init: bgInit, play: bgPlay, legal: bgLegal, best: bgBest },
    /* geheime kaarten: de zetten lopen via bvMove en de telefoons krijgen alleen bvView te zien (secret = true houdt de gewone move() erbuiten) */
    beverbende: { name: 'Beverbende', humanDraw: false, secret: true, cpuLevels: [1, 2, 3], init: bvInit }
  };
  var DRAW_COOLDOWN = 3;
  function colorOf(g, uid) { return g.w === uid ? 'w' : g.b === uid ? 'b' : null; }
  function pairKey(a, b, type) { var k = [a, b].sort().join('|'); return type && type !== 'chess' ? k + '|' + type : k; }
  function newGame(type, id, me, opp2, color, level, now, rnd, opts) {
    var K = KINDS[type]; if (!K) throw err('bad_game');
    if (!me) throw err('auth'); if (!opp2 || opp2 === me) throw err('self');
    var c = color === 'w' || color === 'b' ? color : ((rnd || Math.random)() < 0.5 ? 'w' : 'b');
    var W = c === 'w' ? me : opp2, B = c === 'w' ? opp2 : me;
    return { id: id, type: type, w: W, b: B, challenger: me,
      status: opp2 === 'cpu' ? 'active' : 'pending', level: opp2 === 'cpu' ? (K.cpuLevels.indexOf(level) >= 0 ? level : 1) : null,
      pos: K.init(rnd, { rounds: opts && opts.rounds, cpu: { w: W === 'cpu', b: B === 'cpu' } }), moves: [], ply: 0, result: null, reason: null, last: null, draw: null, lastDraw: {},
      created: now, updated: now, pairKey: pairKey(me, opp2, type) };
  }
  function finish(g, result, reason, now) { g.status = 'finished'; g.result = result; g.reason = reason; g.draw = null; g.ended = now; }
  function move(g, actor, mv, expectedPly, now, rnd) {
    if (!g || g.status !== 'active') throw err('not_active');
    var K = KINDS[g.type]; if (!K || K.secret) throw err('bad_game');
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
    ck: { start: ckStart, legal: ckLegal, play: ckPlay, best: ckBest, eval: ckEval }, bg: { init: bgInit, legal: bgLegal, play: bgPlay, best: bgBest, pips: bgPips, count: cnt, roll: bgRoll },
    bev: { init: bvInit, act: bvAct, move: bvMove, view: bvView, publicGame: bvPublicGame, cpuDecide: bvCpuDecide, cpuRun: bvCpuRun, forget: bvForget, deck: bvDeck, score: bvScoreRow, isSpecial: bvSp, val: bvVal }, VERSION: '1.1' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.MAT = window.MAT || {}; window.MAT.games = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
