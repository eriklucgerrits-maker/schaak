/* MAT.referee – de scheidsrechter. Pure functies op een partij-object.
   Exact dit bestand draait in de app (demo-modus) én op de server (PocketBase pb_hooks).
   Alleen ES5, zodat het ook in de JavaScript-omgeving van PocketBase werkt. */
(function (root) {
  'use strict';
  var DRAW_COOLDOWN = 3, LEVELS = [1, 2, 3];
    /* 0.9.3: zet terugnemen (hooguit 3 keer per speler per partij, alleen met toestemming van de ander) en tijd per zet.
       Tijd per zet in milliseconden: 0 = geen limiet. Wie binnen de tijd niet zet, verliest op tijd (of remise als de ander niet kan mattzetten). */
    var TAKEBACK_MAX = 3, TPM_ALLOWED = [0, 300000, 3600000, 86400000, 259200000];
  function rules() {
    if (Ref._rules) return Ref._rules;
    if (root && root.MAT && root.MAT.rules) return root.MAT.rules;
    throw new Error('rules ontbreekt');
  }
  function err(code, extra) { var e = new Error(code); e.code = code; if (extra) for (var k in extra) e[k] = extra[k]; return e; }
  function colorOf(g, uid) { return g.w === uid ? 'w' : g.b === uid ? 'b' : null; }
  function pairKey(a, b) { return [a, b].sort().join('|'); }
  function rebuild(g) { return rules().replay(g.fen0 || rules().DEFAULT_FEN, g.moves); }
    function other(c) { return c === 'w' ? 'b' : 'w'; }
    function startColor(g) { var f = String(g.fen0 || rules().DEFAULT_FEN).split(' '); return f[1] === 'b' ? 'b' : 'w'; }
    function moverAt(g, i) { var s0 = startColor(g); return i % 2 === 0 ? s0 : other(s0); }
    /* kan deze kleur de koning van de ander nog mat zetten (ook als de ander meewerkt)? */
    function canMate(game, color) {
      var mine = { p: 0, n: 0, b: 0, r: 0, q: 0 }, theirs = { p: 0, n: 0, b: 0, r: 0, q: 0 }, bsq = [];
      game.board().forEach(function (row, ri) { row.forEach(function (pc, fi) {
        if (!pc || pc.type === 'k') return;
        var t = pc.color === color ? mine : theirs; t[pc.type]++;
        if (pc.color === color && pc.type === 'b') bsq.push((ri + fi) % 2);
      }); });
      if (mine.p || mine.r || mine.q) return true;
      var theirAny = theirs.p + theirs.n + theirs.b + theirs.r + theirs.q;
      var minors = mine.n + mine.b;
      if (minors >= 2) { if (mine.n === 0 && bsq.every(function (c) { return c === bsq[0]; })) return theirAny > 0; return true; }
      if (minors === 1) return theirAny > 0;
      return false;
    }

  var Ref = {
    _rules: null, DRAW_COOLDOWN: DRAW_COOLDOWN, TAKEBACK_MAX: TAKEBACK_MAX, TPM_ALLOWED: TPM_ALLOWED,
    err: err, colorOf: colorOf, pairKey: pairKey, rebuild: rebuild,
    isHuman: function (g) { return g.w !== 'cpu' && g.b !== 'cpu'; },
    newGame: function (id, me, opp, color, level, now, rnd, opts) {
      if (!me) throw err('auth');
      if (!opp || opp === me) throw err('self');
      var c = (color === 'w' || color === 'b') ? color : ((rnd || Math.random)() < 0.5 ? 'w' : 'b');
      var F = rules().DEFAULT_FEN;
      var tpm = (opts && opp !== 'cpu' && TPM_ALLOWED.indexOf(opts.tpm) >= 0) ? opts.tpm : 0;
      return { id: id, w: c === 'w' ? me : opp, b: c === 'w' ? opp : me, challenger: me,
        status: opp === 'cpu' ? 'active' : 'pending', level: opp === 'cpu' ? (LEVELS.indexOf(level) >= 0 ? level : 1) : null,
        fen0: F, moves: [], sans: [], fen: F, ply: 0, result: null, reason: null, last: null,
        draw: null, lastDraw: {}, created: now, updated: now, pairKey: pairKey(me, opp),
          tpm: tpm, tsm: opp === 'cpu' ? now : null, takeback: null, tbUsed: {} };
    },
    /* geeft 'active' of 'declined'; bij 'declined' moet de aanroeper het paar vrijgeven */
    respond: function (g, me, accept, now) {
      if (!g || g.status !== 'pending') throw err('not_active');
      if (g.challenger === me) { if (accept) throw err('forbidden'); }
      else if (!colorOf(g, me)) throw err('forbidden');
      g.status = accept ? 'active' : 'declined'; if (accept) { g.started = now; g.tsm = now; }
      g.updated = now; return g.status;
    },
    finish: function (g, result, reason, now) { g.status = 'finished'; g.result = result; g.reason = reason; g.draw = null; g.ended = now; },
    /* actor = gebruikers-id of 'cpu' */
    move: function (g, actor, uci, expectedPly, now) {
      if (!g || g.status !== 'active') throw err('not_active');
      var c = colorOf(g, actor); if (!c) throw err('forbidden');
      if (expectedPly !== g.moves.length) throw err('stale');
      if (Ref.timedOut(g, now)) throw err('timeout');
      var game = rebuild(g);
      if (game.turn() !== c) throw err('not_your_turn');
      var m = game.move(String(uci || ''));
      if (!m) throw err('illegal');
      g.moves.push(m.uci); g.sans.push(m.san); g.fen = game.fen(); g.ply = g.moves.length;
      g.last = { from: m.from, to: m.to, captured: m.captured, flags: m.flags, piece: m.piece, color: m.color };
      if (g.draw && g.draw.by !== actor) g.draw = null; /* verzoek vervalt bij zet van ontvanger */
        g.takeback = null; g.takebackDeclined = null; g.tsm = now; /* de stelling verandert: een openstaand verzoek om terug te nemen vervalt, de klok start opnieuw */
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
    /* ---- zet terugnemen (0.9.3) ----
       takebackPlies: hoeveel halve zetten er teruggaan als deze speler zijn laatste zet terugneemt (0 = niets om terug te nemen).
       Tegen de computer gaat het meteen; tegen een speler moet die toestemmen. Een verzoek vervalt zodra er een zet wordt gedaan. */
    takebackPlies: function (g, uid) {
      var c = colorOf(g, uid); if (!c || !g.moves || !g.moves.length) return 0;
      for (var i = g.moves.length - 1; i >= 0; i--) if (moverAt(g, i) === c) return g.moves.length - i;
      return 0;
    },
    requestTakeback: function (g, me, now) {
      if (!g || g.status !== 'active') throw err('not_active');
      var c = colorOf(g, me); if (!c) throw err('forbidden');
      var n = Ref.takebackPlies(g, me); if (!n) throw err('takeback_none');
      if (g.takeback) throw err(g.takeback.by === me ? 'takeback_open' : 'takeback_incoming');
      var human = Ref.isHuman(g); g.tbUsed = g.tbUsed || {};
      if (human && (g.tbUsed[me] || 0) >= TAKEBACK_MAX) throw err('takeback_limit', { max: TAKEBACK_MAX });
      if (!human) { Ref.applyTakeback(g, n, now); return { cpu: true, accepted: true, plies: n }; }
      g.takeback = { by: me, ply: g.ply, n: n, at: now }; g.takebackDeclined = null; g.updated = now; return { cpu: false, plies: n };
    },
    answerTakeback: function (g, me, accept, now) {
      if (!g || g.status !== 'active' || !g.takeback) throw err('not_active');
      var by = g.takeback.by; if (by === me || !colorOf(g, me)) throw err('forbidden');
      if (g.takeback.ply !== g.ply) throw err('stale');
      if (accept) { var n = Ref.takebackPlies(g, by); g.tbUsed = g.tbUsed || {}; g.tbUsed[by] = (g.tbUsed[by] || 0) + 1; Ref.applyTakeback(g, n, now); }
      else { g.takeback = null; g.takebackDeclined = by; g.updated = now; }
    },
    applyTakeback: function (g, n, now) {
      n = Math.max(0, Math.min(n, g.moves.length));
      g.moves = g.moves.slice(0, g.moves.length - n); g.sans = g.sans.slice(0, g.sans.length - n);
      var game = rebuild(g); g.fen = game.fen(); g.ply = g.moves.length;
      var h = game.history({ verbose: true }), lm = h.length ? h[h.length - 1] : null;
      g.last = lm ? { from: lm.from, to: lm.to, captured: lm.captured, flags: lm.flags, piece: lm.piece, color: lm.color } : null;
      g.draw = null; g.takeback = null; g.tsm = now; g.updated = now; g.takebacks = (g.takebacks || 0) + 1;
    },
    /* ---- tijd per zet (0.9.3) ---- */
    clock: function (g, now) {
      if (!g || g.status !== 'active' || !(g.tpm > 0) || g.tsm == null) return null;
      var turn = moverAt(g, g.moves.length), deadline = g.tsm + g.tpm;
      return { tpm: g.tpm, turn: turn, deadline: deadline, left: Math.max(0, deadline - now) };
    },
    timedOut: function (g, now) { var c = Ref.clock(g, now); return !!c && now >= c.deadline; },
    /* beëindigt de partij als de tijd voor de zet om is; geeft true als er iets veranderde (de aanroeper bewaart dan de partij) */
    expire: function (g, now) {
      var c = Ref.clock(g, now); if (!c || now < c.deadline) return false;
      var loser = c.turn, res = loser === 'w' ? '0-1' : '1-0';
      if (!canMate(rebuild(g), other(loser))) res = '1/2-1/2';
      Ref.finish(g, res, 'timeout', c.deadline); g.timedOut = loser; g.takeback = null; g.updated = now; return true;
    },
    sweep: function (games, now) { var out = []; (games || []).forEach(function (g) { if (Ref.expire(g, now)) out.push(g); }); return out; },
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
