/* MAT.referee – de scheidsrechter. Pure functies op een partij-object.
   Exact dit bestand draait in de app (demo-modus) én op de server (PocketBase pb_hooks).
   Alleen ES5, zodat het ook in de JavaScript-omgeving van PocketBase werkt. */
(function (root) {
  'use strict';
  var DRAW_COOLDOWN = 3, LEVELS = [1, 2, 3];
  function rules() {
    if (Ref._rules) return Ref._rules;
    if (root && root.MAT && root.MAT.rules) return root.MAT.rules;
    throw new Error('rules ontbreekt');
  }
  function err(code, extra) { var e = new Error(code); e.code = code; if (extra) for (var k in extra) e[k] = extra[k]; return e; }
  function colorOf(g, uid) { return g.w === uid ? 'w' : g.b === uid ? 'b' : null; }
  function pairKey(a, b) { return [a, b].sort().join('|'); }
  function rebuild(g) { return rules().replay(g.fen0 || rules().DEFAULT_FEN, g.moves); }

  var Ref = {
    _rules: null, DRAW_COOLDOWN: DRAW_COOLDOWN,
    err: err, colorOf: colorOf, pairKey: pairKey, rebuild: rebuild,
    isHuman: function (g) { return g.w !== 'cpu' && g.b !== 'cpu'; },
    newGame: function (id, me, opp, color, level, now, rnd) {
      if (!me) throw err('auth');
      if (!opp || opp === me) throw err('self');
      var c = (color === 'w' || color === 'b') ? color : ((rnd || Math.random)() < 0.5 ? 'w' : 'b');
      var F = rules().DEFAULT_FEN;
      return { id: id, w: c === 'w' ? me : opp, b: c === 'w' ? opp : me, challenger: me,
        status: opp === 'cpu' ? 'active' : 'pending', level: opp === 'cpu' ? (LEVELS.indexOf(level) >= 0 ? level : 1) : null,
        fen0: F, moves: [], sans: [], fen: F, ply: 0, result: null, reason: null, last: null,
        draw: null, lastDraw: {}, created: now, updated: now, pairKey: pairKey(me, opp) };
    },
    /* geeft 'active' of 'declined'; bij 'declined' moet de aanroeper het paar vrijgeven */
    respond: function (g, me, accept, now) {
      if (!g || g.status !== 'pending') throw err('not_active');
      if (g.challenger === me) { if (accept) throw err('forbidden'); }
      else if (!colorOf(g, me)) throw err('forbidden');
      g.status = accept ? 'active' : 'declined'; if (accept) g.started = now;
      g.updated = now; return g.status;
    },
    finish: function (g, result, reason, now) { g.status = 'finished'; g.result = result; g.reason = reason; g.draw = null; g.ended = now; },
    /* actor = gebruikers-id of 'cpu' */
    move: function (g, actor, uci, expectedPly, now) {
      if (!g || g.status !== 'active') throw err('not_active');
      var c = colorOf(g, actor); if (!c) throw err('forbidden');
      if (expectedPly !== g.moves.length) throw err('stale');
      var game = rebuild(g);
      if (game.turn() !== c) throw err('not_your_turn');
      var m = game.move(String(uci || ''));
      if (!m) throw err('illegal');
      g.moves.push(m.uci); g.sans.push(m.san); g.fen = game.fen(); g.ply = g.moves.length;
      g.last = { from: m.from, to: m.to, captured: m.captured, flags: m.flags, piece: m.piece, color: m.color };
      if (g.draw && g.draw.by !== actor) g.draw = null; /* verzoek vervalt bij zet van ontvanger */
      var st = game.status();
      if (st.over) Ref.finish(g, st.result, st.reason, now);
      g.updated = now;
      return m;
    },
    offerDraw: function (g, me, now, cpuAccepts) {
      if (!g || g.status !== 'active') throw err('not_active');
      var c = colorOf(g, me); if (!c) throw err('forbidden');
      if (g.draw) throw err(g.draw.by === me ? 'draw_open' : 'draw_incoming');
      var last = g.lastDraw && g.lastDraw[me];
      if (last != null) {
        var own = 0; for (var p = last; p < g.ply; p++) if ((p % 2 === 0 ? 'w' : 'b') === c) own++;
        if (own < DRAW_COOLDOWN) throw err('draw_cooldown', { left: DRAW_COOLDOWN - own });
      }
      g.lastDraw = g.lastDraw || {}; g.lastDraw[me] = g.ply;
      var oppId = c === 'w' ? g.b : g.w;
      if (oppId === 'cpu') {
        var accept = (cpuAccepts || Ref.cpuAcceptsDraw)(rebuild(g), c === 'w' ? 'b' : 'w');
        if (accept) Ref.finish(g, '1/2-1/2', 'agreed', now);
        g.updated = now; return { cpu: true, accepted: !!accept };
      }
      g.draw = { by: me, ply: g.ply }; g.updated = now; return { cpu: false };
    },
    answerDraw: function (g, me, accept, now) {
      if (!g || g.status !== 'active' || !g.draw) throw err('not_active');
      if (g.draw.by === me || !colorOf(g, me)) throw err('forbidden');
      if (accept) Ref.finish(g, '1/2-1/2', 'agreed', now); else g.draw = null;
      g.updated = now;
    },
    resign: function (g, me, now) {
      if (!g || g.status !== 'active') throw err('not_active');
      var c = colorOf(g, me); if (!c) throw err('forbidden');
      Ref.finish(g, c === 'w' ? '0-1' : '1-0', 'resign', now); g.resignedBy = me; g.updated = now;
    },
    /* Elo. W en B: {id, rating, played}; past W en B aan en zet g.rating */
    applyRating: function (g, W, B) {
      var sW = g.result === '1-0' ? 1 : g.result === '0-1' ? 0 : 0.5;
      var eW = 1 / (1 + Math.pow(10, (B.rating - W.rating) / 400));
      var kW = W.played < 20 ? 40 : 32, kB = B.played < 20 ? 40 : 32;
      var dW = Math.round(kW * (sW - eW)), dB = Math.round(kB * ((1 - sW) - (1 - eW)));
      g.rating = {}; g.rating[W.id] = { from: W.rating, to: W.rating + dW }; g.rating[B.id] = { from: B.rating, to: B.rating + dB };
      W.rating += dW; B.rating += dB; W.played++; B.played++;
    },
    /* Server: computer neemt remise aan als hij op materiaal duidelijk achter staat */
    cpuAcceptsDraw: function (game, cpuColor) {
      var V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, s = 0;
      game.board().forEach(function (row) { row.forEach(function (p) { if (p) s += (p.color === cpuColor ? 1 : -1) * V[p.type]; }); });
      return s <= -2;
    },
    stats: function (games, uid) {
      var s = { w: 0, d: 0, l: 0, cpu: { w: 0, d: 0, l: 0 }, h2h: {} };
      games.slice().sort(function (a, b) { return (a.ended || a.updated || 0) - (b.ended || b.updated || 0); }).forEach(function (g) {
        if (g.status !== 'finished') return;
        var c = colorOf(g, uid); if (!c) return;
        var opp = c === 'w' ? g.b : g.w;
        var r = g.result === '1/2-1/2' ? 'd' : ((g.result === '1-0') === (c === 'w') ? 'w' : 'l');
        if (opp === 'cpu') { s.cpu[r]++; return; }
        s[r]++; s.h2h[opp] = s.h2h[opp] || { w: 0, d: 0, l: 0, last: [] }; s.h2h[opp][r]++; s.h2h[opp].last.push(r);
      });
      Object.keys(s.h2h).forEach(function (k) { s.h2h[k].last = s.h2h[k].last.slice(-5); });
      return s;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ref;
  if (typeof window !== 'undefined') { window.MAT = window.MAT || {}; window.MAT.referee = Ref; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
