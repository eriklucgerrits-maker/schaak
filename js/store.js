/* MAT.store – opslag-abstractie. In 0.1 alleen de demo-backend (lokaal).
   De demo-backend gedraagt zich als de latere server: hij controleert beurt, legaliteit, ply,
   één partij per tegenstander, remise-regels en berekent de rating. In fase 2 verhuist precies
   deze logica naar Appwrite Functions (dezelfde rules.js). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var R = MAT.rules, U = MAT.util;
  var KEY = 'mat.db.v1', SKEY = 'mat.session', LKEY = 'mat.lock.';
  var listeners = [];
  var sepSession = /[?&]sep=1/.test(location.search); /* ?sep=1: sessie per tabblad (handig om met 2 spelers te testen) */
  var sess = sepSession ? sessionStorage : localStorage;
  var DRAW_COOLDOWN = 3, CPU_LEVELS = [1, 2, 3];

  function err(code, extra) { var e = new Error(code); e.code = code; if (extra) Object.assign(e, extra); return e; }

  function seed() {
    var users = (MAT.DEMO_SEED && MAT.DEMO_SEED.users || []).map(function (u) {
      return { id: u.id, name: u.name, role: u.role, pinHash: u.pinHash, rating: 1200, played: 0 };
    });
    return { v: 1, users: users, games: [], pairs: {} };
  }
  function sanitize(db) {
    if (!db || typeof db !== 'object' || !Array.isArray(db.users) || !Array.isArray(db.games)) return null;
    db.pairs = db.pairs && typeof db.pairs === 'object' ? db.pairs : {};
    db.users = db.users.filter(function (u) { return u && typeof u.id === 'string'; });
    db.users.forEach(function (u) { u.rating = Number.isFinite(u.rating) ? Math.max(100, Math.min(3500, Math.round(u.rating))) : 1200; u.played = Number.isFinite(u.played) ? u.played : 0; });
    db.games = db.games.filter(function (g) { return g && typeof g.id === 'string' && Array.isArray(g.moves); }).slice(-400);
    return db;
  }
  function load() {
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
    var db = null; try { db = raw ? sanitize(JSON.parse(raw)) : null; } catch (e) { db = null; }
    if (!db || !db.users.length) { db = seed(); save(db, true); }
    return db;
  }
  function save(db, silent) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { throw err('storage'); }
    if (!silent) emit({ type: 'local' });
  }
  function emit(ev) { listeners.slice().forEach(function (fn) { try { fn(ev); } catch (e) { console.error(e); } }); }
  window.addEventListener('storage', function (e) { if (e.key === KEY) emit({ type: 'remote' }); });

  function pub(u) { return u ? { id: u.id, name: u.name, role: u.role, rating: u.rating, played: u.played } : null; }
  function pairKey(a, b) { return [a, b].sort().join('|'); }
  function meId() { try { return sess.getItem(SKEY) || null; } catch (e) { return null; } }

  async function sha256(s) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function rebuild(g) { return R.replay(g.fen0 || R.DEFAULT_FEN, g.moves); }
  function colorOf(g, uid) { return g.w === uid ? 'w' : g.b === uid ? 'b' : null; }

  function finish(db, g, result, reason) {
    g.status = 'finished'; g.result = result; g.reason = reason; g.draw = null; g.ended = U.now();
    delete db.pairs[g.pairKey];
    if (g.w !== 'cpu' && g.b !== 'cpu') {
      var W = db.users.find(function (u) { return u.id === g.w; }), B = db.users.find(function (u) { return u.id === g.b; });
      if (W && B) {
        var sW = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
        var eW = 1 / (1 + Math.pow(10, (B.rating - W.rating) / 400));
        var kW = W.played < 20 ? 40 : 32, kB = B.played < 20 ? 40 : 32;
        var dW = Math.round(kW * (sW - eW)), dB = Math.round(kB * ((1 - sW) - (1 - eW)));
        g.rating = {}; g.rating[W.id] = { from: W.rating, to: W.rating + dW }; g.rating[B.id] = { from: B.rating, to: B.rating + dB };
        W.rating += dW; B.rating += dB; W.played++; B.played++;
      }
    }
  }

  var store = {
    mode: 'demo',
    init: function () { load(); },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    users: function () { return load().users.map(pub); },
    user: function (id) { if (id === 'cpu') return { id: 'cpu', name: MAT.t('common.computer'), role: 'cpu', rating: null }; return pub(load().users.find(function (u) { return u.id === id; })); },
    me: function () { var id = meId(); if (!id) return null; return store.user(id); },

    lockLeft: function (uid) { var v = 0; try { v = parseInt(localStorage.getItem(LKEY + uid) || '0', 10) || 0; } catch (e) {} var raw = v; var until = raw > 1e12 ? raw : 0; return Math.max(0, Math.ceil((until - U.now()) / 1000)); },
    login: async function (uid, pin) {
      var u = load().users.find(function (x) { return x.id === uid; });
      if (!u) throw err('no_user');
      var left = store.lockLeft(uid); if (left > 0) throw err('locked', { seconds: left });
      var ok = /^\d{4}$/.test(String(pin)) && (await sha256('mat-v1|' + uid + '|' + pin)) === u.pinHash;
      var ck = 'mat.fails.' + uid, fails = 0; try { fails = parseInt(localStorage.getItem(ck) || '0', 10) || 0; } catch (e) {}
      if (!ok) {
        fails++;
        try { localStorage.setItem(ck, String(fails)); if (fails >= 5) { localStorage.setItem(LKEY + uid, String(U.now() + 30000)); localStorage.setItem(ck, '0'); } } catch (e) {}
        throw err('wrong_pin');
      }
      try { localStorage.setItem(ck, '0'); sess.setItem(SKEY, uid); } catch (e) {}
      emit({ type: 'auth' });
      return pub(u);
    },
    logout: function () { try { sess.removeItem(SKEY); } catch (e) {} emit({ type: 'auth' }); },

    games: {
      list: function () {
        var me = meId(); if (!me) return [];
        return load().games.filter(function (g) { return g.w === me || g.b === me; }).sort(function (a, b) { return b.updated - a.updated; });
      },
      get: function (id) { var g = load().games.find(function (x) { return x.id === id; }); return g ? JSON.parse(JSON.stringify(g)) : null; },
      activeWith: function (oppId) { var me = meId(), db = load(); var gid = db.pairs[pairKey(me, oppId)]; return gid ? db.games.find(function (g) { return g.id === gid; }) || null : null; },
      /* Uitdagen. color: 'w'|'b'|'r' (kleur van de uitdager). Tegen 'cpu' start de partij meteen. */
      challenge: async function (oppId, color, level) {
        var me = meId(); if (!me) throw err('auth');
        if (oppId === me) throw err('self');
        var db = load();
        if (oppId !== 'cpu' && !db.users.some(function (u) { return u.id === oppId; })) throw err('no_user');
        var key = pairKey(me, oppId);
        if (db.pairs[key]) throw err('pair_busy', { gameId: db.pairs[key] });
        var c = color === 'w' || color === 'b' ? color : (Math.random() < 0.5 ? 'w' : 'b');
        var g = { id: U.uid('g'), w: c === 'w' ? me : oppId, b: c === 'w' ? oppId : me, challenger: me,
          status: oppId === 'cpu' ? 'active' : 'pending', level: oppId === 'cpu' ? (CPU_LEVELS.indexOf(level) >= 0 ? level : 1) : null,
          fen0: R.DEFAULT_FEN, moves: [], sans: [], fen: R.DEFAULT_FEN, ply: 0, result: null, reason: null,
          draw: null, lastDraw: {}, created: U.now(), updated: U.now(), pairKey: key };
        db.pairs[key] = g.id; db.games.push(g); save(db);
        return JSON.parse(JSON.stringify(g));
      },
      respond: async function (gid, accept) {
        var me = meId(), db = load(), g = db.games.find(function (x) { return x.id === gid; });
        if (!g || g.status !== 'pending') throw err('not_active');
        if (g.challenger === me) { if (accept) throw err('forbidden'); }
        else if (!colorOf(g, me)) throw err('forbidden');
        if (accept) { g.status = 'active'; g.started = U.now(); }
        else { g.status = 'declined'; delete db.pairs[g.pairKey]; }
        g.updated = U.now(); save(db); return JSON.parse(JSON.stringify(g));
      },
      offerDraw: async function (gid) {
        var me = meId(), db = load(), g = db.games.find(function (x) { return x.id === gid; });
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
          var accept = MAT.engine && MAT.engine.acceptsDraw ? MAT.engine.acceptsDraw(rebuild(g), c === 'w' ? 'b' : 'w') : false;
          if (accept) finish(db, g, '1/2-1/2', 'agreed');
          g.updated = U.now(); save(db);
          return { cpu: true, accepted: accept, game: JSON.parse(JSON.stringify(g)) };
        }
        g.draw = { by: me, ply: g.ply }; g.updated = U.now(); save(db);
        return { cpu: false, game: JSON.parse(JSON.stringify(g)) };
      },
      answerDraw: async function (gid, accept) {
        var me = meId(), db = load(), g = db.games.find(function (x) { return x.id === gid; });
        if (!g || g.status !== 'active' || !g.draw) throw err('not_active');
        if (g.draw.by === me || !colorOf(g, me)) throw err('forbidden');
        if (accept) finish(db, g, '1/2-1/2', 'agreed'); else g.draw = null;
        g.updated = U.now(); save(db); return JSON.parse(JSON.stringify(g));
      },
      resign: async function (gid) {
        var me = meId(), db = load(), g = db.games.find(function (x) { return x.id === gid; });
        if (!g || g.status !== 'active') throw err('not_active');
        var c = colorOf(g, me); if (!c) throw err('forbidden');
        finish(db, g, c === 'w' ? '0-1' : '1-0', 'resign'); g.resignedBy = me;
        g.updated = U.now(); save(db); return JSON.parse(JSON.stringify(g));
      }
    },

    moves: {
      /* De scheidsrechter. asCpu alleen voor zetten van de computer in een eigen computerpartij. */
      submit: async function (gid, uci, expectedPly, asCpu) {
        var me = meId(); if (!me) throw err('auth');
        var db = load(), g = db.games.find(function (x) { return x.id === gid; });
        if (!g || g.status !== 'active') throw err('not_active');
        var actor = asCpu ? 'cpu' : me;
        if (asCpu && g.w !== me && g.b !== me) throw err('forbidden');
        var c = colorOf(g, actor); if (!c) throw err('forbidden');
        if (expectedPly !== g.moves.length) throw err('stale');
        var game = rebuild(g);
        if (game.turn() !== c) throw err('not_your_turn');
        var m = game.move(uci);
        if (!m) throw err('illegal');
        g.moves.push(m.uci); g.sans.push(m.san); g.fen = game.fen(); g.ply = g.moves.length;
        g.last = { from: m.from, to: m.to, captured: m.captured, flags: m.flags, piece: m.piece, color: m.color };
        if (g.draw && g.draw.by !== actor) g.draw = null; /* verzoek vervalt bij zet van ontvanger */
        var st = game.status();
        if (st.over) finish(db, g, st.result, st.reason);
        g.updated = U.now(); save(db);
        return { move: m, game: JSON.parse(JSON.stringify(g)) };
      }
    },

    stats: function (uid) {
      var db = load(), s = { w: 0, d: 0, l: 0, cpu: { w: 0, d: 0, l: 0 }, h2h: {} };
      db.games.forEach(function (g) {
        if (g.status !== 'finished') return;
        var c = colorOf(g, uid); if (!c) return;
        var opp = c === 'w' ? g.b : g.w;
        var r = g.result === '1/2-1/2' ? 'd' : ((g.result === '1-0') === (c === 'w') ? 'w' : 'l');
        if (opp === 'cpu') { s.cpu[r]++; return; }
        s[r]++;
        s.h2h[opp] = s.h2h[opp] || { w: 0, d: 0, l: 0, last: [] };
        s.h2h[opp][r]++; s.h2h[opp].last.push(r);
      });
      Object.keys(s.h2h).forEach(function (k) { s.h2h[k].last = s.h2h[k].last.slice(-5); });
      return s;
    },
    resetDemo: function () { var me = store.me(); if (!me || me.role !== 'admin') throw err('forbidden'); localStorage.removeItem(KEY); load(); emit({ type: 'local' }); },
    _db: load
  };
  MAT.store = store;
})();
