/* MAT.store (demo) – alles lokaal op het toestel. Alleen voor ?demo=1 of backend:'demo'.
   De scheidsrechter staat sinds 0.2 in js/referee.js; hetzelfde bestand draait op de server (PocketBase). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var U = MAT.util, F = MAT.referee;
  var KEY = 'mat.db.v1', SKEY = 'mat.session', LKEY = 'mat.lock.';
  var listeners = [];
  var sepSession = /[?&]sep=1/.test(location.search); /* ?sep=1: sessie per tabblad */
  var sess = sepSession ? sessionStorage : localStorage;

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
  function meId() { try { return sess.getItem(SKEY) || null; } catch (e) { return null; } }
  function clone(g) { return JSON.parse(JSON.stringify(g)); }
  function find(db, gid) { return db.games.find(function (x) { return x.id === gid; }); }
  async function sha256(s) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  /* na afloop: paar vrijgeven en (alleen mens-mens) rating bijwerken – zelfde volgorde als op de server */
  function afterFinish(db, g) {
    delete db.pairs[g.pairKey];
    if (!F.isHuman(g)) return;
    var W = db.users.find(function (u) { return u.id === g.w; }), B = db.users.find(function (u) { return u.id === g.b; });
    if (W && B) F.applyRating(g, W, B);
  }

  /* 0.9.3: partijen waarvan de tijd voor de zet om is, worden beëindigd zodra ze worden bekeken of opgevraagd */
  function sweep(db) {
    var changed = false, now = U.now();
    db.games.forEach(function (g) { if (g.status === 'active' && F.expire(g, now)) { afterFinish(db, g); changed = true; } });
    if (changed) save(db, true);
    return changed;
  }
  var store = {
    mode: 'demo',
    init: function () { load(); return Promise.resolve(); },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    users: function () { return load().users.map(pub); },
    user: function (id) { if (id === 'cpu') return { id: 'cpu', name: MAT.t('common.computer'), role: 'cpu', rating: null }; return pub(load().users.find(function (u) { return u.id === id; })); },
    me: function () { var id = meId(); if (!id) return null; return store.user(id); },
    lockLeft: function (uid) { var v = 0; try { v = parseInt(localStorage.getItem(LKEY + uid) || '0', 10) || 0; } catch (e) {} return Math.max(0, Math.ceil(((v > 1e12 ? v : 0) - U.now()) / 1000)); },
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
        var db = load(); sweep(db);
        return db.games.filter(function (g) { return g.w === me || g.b === me; }).sort(function (a, b) { return b.updated - a.updated; });
      },
      get: function (id) { var db = load(); sweep(db); var g = find(db, id); return g ? clone(g) : null; },
      activeWith: function (oppId) { var me = meId(), db = load(); var gid = db.pairs[F.pairKey(me, oppId)]; return gid ? find(db, gid) || null : null; },
      /* color: 'w'|'b'|'r' (kleur van de uitdager). Tegen 'cpu' start de partij meteen. */
      challenge: async function (oppId, color, level, game, opts) {
        var me = meId(); if (!me) throw err('auth');
        if (oppId === me) throw err('self');
        var db = load();
        if (oppId !== 'cpu' && !db.users.some(function (u) { return u.id === oppId; })) throw err('no_user');
        var key = F.pairKey(me, oppId);
        if (db.pairs[key]) throw err('pair_busy', { gameId: db.pairs[key] });
        var g = F.newGame(U.uid('g'), me, oppId, color, level, U.now(), undefined, opts);
        db.pairs[key] = g.id; db.games.push(g); save(db);
        return clone(g);
      },
      respond: async function (gid, accept) {
        var me = meId(), db = load(), g = find(db, gid);
        if (F.respond(g, me, accept, U.now()) === 'declined') delete db.pairs[g.pairKey];
        save(db); return clone(g);
      },
      offerDraw: async function (gid) {
        var me = meId(), db = load(), g = find(db, gid);
        var r = F.offerDraw(g, me, U.now(), function (game, cpuColor) { return MAT.engine && MAT.engine.acceptsDraw ? MAT.engine.acceptsDraw(game, cpuColor) : false; });
        if (g.status === 'finished') afterFinish(db, g);
        save(db);
        return { cpu: r.cpu, accepted: r.accepted, game: clone(g) };
      },
      answerDraw: async function (gid, accept) {
        var me = meId(), db = load(), g = find(db, gid);
        F.answerDraw(g, me, accept, U.now());
        if (g.status === 'finished') afterFinish(db, g);
        save(db); return clone(g);
      },
      /* zet terugnemen: tegen de computer meteen, tegen een speler met toestemming van de ander */
      requestTakeback: async function (gid) {
        var me = meId(), db = load(), g = find(db, gid);
        var r = F.requestTakeback(g, me, U.now()); save(db);
        return { cpu: r.cpu, accepted: r.accepted, game: clone(g) };
      },
      answerTakeback: async function (gid, accept) {
        var me = meId(), db = load(), g = find(db, gid);
        F.answerTakeback(g, me, accept, U.now()); save(db); return clone(g);
      },
      /* tijd per zet: { tpm, turn, deadline, left } of null als er geen klok loopt */
      clock: function (g) { return F.clock(g, U.now()); },
      resign: async function (gid) {
        var me = meId(), db = load(), g = find(db, gid);
        F.resign(g, me, U.now()); afterFinish(db, g);
        save(db); return clone(g);
      }
    },

    moves: {
      /* asCpu alleen voor zetten van de computer in een eigen computerpartij */
      submit: async function (gid, uci, expectedPly, asCpu) {
        var me = meId(); if (!me) throw err('auth');
        var db = load(), g = find(db, gid);
        if (!g || g.status !== 'active') throw err('not_active');
        if (asCpu && g.w !== me && g.b !== me) throw err('forbidden');
        if (F.expire(g, U.now())) { afterFinish(db, g); save(db); throw err('timeout'); } /* de tijd was al om: dat wordt nu vastgelegd */
        var m = F.move(g, asCpu ? 'cpu' : me, uci, expectedPly, U.now());
        if (g.status === 'finished') afterFinish(db, g);
        save(db);
        return { move: m, game: clone(g) };
      }
    },
    now: function () { return U.now(); },
    stats: function (uid) { return F.stats(load().games, uid); },
    resetDemo: function () { var me = store.me(); if (!me || me.role !== 'admin') throw err('forbidden'); localStorage.removeItem(KEY); load(); emit({ type: 'local' }); },
    _db: load
  };
  MAT.store = store;
})();
