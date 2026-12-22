/* MAT.store (server) – praat met PocketBase via POST /api/mat/{action}.
   Zelfde functies als de demo-store. Leest uit een lokale kopie (cache) en ververst die elke 2,5 s
   zolang de app open is, en direct bij terugkeer in de app. Alle controles gebeuren op de server. */
(function () {
  'use strict';
  var MAT = window.MAT, F = MAT.referee;
  var cfg = window.MAT_CONFIG || {};
  var demo = /[?&]demo=1/.test(location.search) || cfg.backend !== 'pocketbase';
  if (demo) return; /* demo-store (store.js) blijft actief */

  var PBC = cfg.pocketbase || {};
  var BASE = (PBC.url || '').replace(/\/$/, '');
  /* 0.2.1: serverFile = de app staat elders (GitHub Pages) en leest het actuele serveradres
     (wisselend tunneladres) uit dit bestand. Leeg = vast adres of hetzelfde adres als de app. */
  var DISCOVER = !BASE && PBC.serverFile ? String(PBC.serverFile) : '';
  var BKEY = 'mat.pb.base';
  function okUrl(u) { return typeof u === 'string' && (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(u) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)); }
  if (DISCOVER) { try { var cb = localStorage.getItem(BKEY); if (okUrl(cb)) BASE = cb; } catch (e) {} }
  var POLL_MS = 2500, lastPresence=0;
  var sess = /[?&]sep=1/.test(location.search) ? sessionStorage : localStorage;
  var TK = 'mat.pb.token', UK = 'mat.pb.uid';
  var chat = { msgs: [], ids: {}, cursor: 0, loaded: false, read: {} };
  var cache = { players: [], games: [], avatars: {}, settings: null }, avatarSeen = {}, avatarFetch = null, sig = '', listeners = [], timer = 0, syncing = null;

  function err(code, extra) { var e = new Error(code); e.code = code; if (extra) Object.assign(e, extra); return e; }
  async function discover() {
    var r = await fetch(DISCOVER + (DISCOVER.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw err('network');
    var j = await r.json(), u = String((j && j.url) || '').replace(/\/$/, '');
    if (!okUrl(u)) throw err('network');
    BASE = u; try { localStorage.setItem(BKEY, u); } catch (e) {}
    return u;
  }
  function get(k) { try { return sess.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) sess.removeItem(k); else sess.setItem(k, v); } catch (e) {} }
  function emit(ev) { listeners.slice().forEach(function (fn) { try { fn(ev); } catch (e) { console.error(e); } }); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  async function call(action, body, retried) {
    var h = { 'Content-Type': 'application/json' }, tk = get(TK);
    if (tk) h.Authorization = tk;
    var res;
    if (DISCOVER && !BASE) { try { await discover(); } catch (e) { throw err('network'); } }
    try { res = await fetch(BASE + '/api/mat/' + action, { method: 'POST', headers: h, body: JSON.stringify(body || {}), cache: 'no-store' }); }
    catch (e) {
      /* tunneladres gewijzigd? Lees het nieuwe adres en probeer het één keer opnieuw */
      if (!DISCOVER || retried) throw err('network');
      var old = BASE; try { await discover(); } catch (x) { throw err('network'); }
      if (BASE === old) throw err('network');
      return call(action, body, true);
    }
    var data = {}; try { data = await res.json(); } catch (e) {}
    if (res.status === 401 && action !== 'login') { set(TK, null); set(UK, null); cache.games = []; emit({ type: 'auth' }); throw err('auth'); }
    if (!res.ok) throw err(data.code || 'generic', data);
    return data;
  }
  /* 0.6.1: foto's apart ophalen, alleen als de handtekening van een speler wijzigt */
  function withAv(u) { if (u && cache.avatars[u.id]) u.avatarData = cache.avatars[u.id]; return u; }
  function checkAvatars() {
    if (!get(TK) || avatarFetch) return;
    var changed = cache.players.some(function (p) { return (p.avatarSig || '') !== (avatarSeen[p.id] || ''); });
    if (!changed) return;
    var sigs = {}; cache.players.forEach(function (p) { sigs[p.id] = p.avatarSig || ''; });
    avatarFetch = call('avatars').then(function (d) {
      cache.avatars = d.avatars || {}; avatarSeen = sigs; emit({ type: 'remote' });
    }).catch(function (e) { if (e.code !== 'auth') console.warn('avatars', e.code); }).then(function () { avatarFetch = null; });
  }
  /* ---- chat (0.7) ---- */
  function readKey() { return 'mat.chat.read.' + get(UK); }
  function loadRead() { try { chat.read = JSON.parse(localStorage.getItem(readKey()) || '{}') || {}; } catch (e) { chat.read = {}; } }
  function saveRead() { try { localStorage.setItem(readKey(), JSON.stringify(chat.read)); } catch (e) {} }
  function resetChat() { chat = { msgs: [], ids: {}, cursor: 0, loaded: false, read: {} }; }
  function mergeChat(list) {
    var added = [];
    (list || []).forEach(function (m) {
      if (!m || !m.id || chat.ids[m.id]) return;
      chat.ids[m.id] = 1; chat.msgs.push(m); added.push(m); if (m.ts > chat.cursor) chat.cursor = m.ts;
    });
    if (added.length) chat.msgs.sort(function (x, y) { return x.ts - y.ts; });
    return added;
  }
  function apply(data) {
    if (data.players) cache.players = data.players;
    if (data.games) cache.games = data.games;
    if (data.settings) cache.settings = data.settings;
    var s = JSON.stringify([cache.players, cache.games, cache.settings]);
    if (s !== sig) { sig = s; return true; }
    return false;
  }
  function upsert(g) {
    if (!g) return;
    var i = cache.games.findIndex(function (x) { return x.id === g.id; });
    if (i >= 0) cache.games[i] = g; else cache.games.unshift(g);
    sig = JSON.stringify([cache.players, cache.games]);
  }
  async function sync() {
    if (!get(TK)) return;
    if (syncing) return syncing;
    if (Date.now()-lastPresence > 30000) { lastPresence=Date.now();call('presence').catch(function(){}); }
    syncing = call('sync', { chatSince: Math.max(0, chat.cursor - 3000) }).then(function (d) {
      var changed = apply(d), added = mergeChat(d.messages), me = get(UK);
      var incoming = added.filter(function (m) { return m.from !== me; });
      var first = !chat.loaded; chat.loaded = true;
      checkAvatars();
      if (changed || added.length) emit({ type: 'remote' });
      if (!first && incoming.length) emit({ type: 'chat', msgs: incoming });
    }).catch(function (e) { if (e.code !== 'auth') console.warn('sync', e.code); }).then(function () { syncing = null; });
    return syncing;
  }
  function startPoll() {
    clearInterval(timer);
    timer = setInterval(function () { if (document.visibilityState === 'visible' && get(TK)) sync(); }, POLL_MS);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') sync(); });

  var store = {
    mode: 'server',
    init: async function () {
      store.offline = false;
      if (DISCOVER) { try { await discover(); } catch (e) { /* laatst bekende adres blijft staan */ } }
      try { apply(await call('players')); } catch (e) { store.offline = true; }
      if (get(TK)) { loadRead(); await sync(); }
      startPoll();
    },
    refresh: sync,
    serverUrl: function () { return BASE || location.origin; },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    users: function () { return cache.players.map(clone).map(withAv); },
    user: function (id) {
      if (id === 'cpu') return { id: 'cpu', name: MAT.t('common.computer'), role: 'cpu', rating: null };
      return withAv(clone(cache.players.find(function (u) { return u.id === id; })) || null);
    },
    me: function () { var id = get(TK) && get(UK); return id ? (store.user(id) || { id: id, name: '…', role: 'player', rating: 1200 }) : null; },
    lockLeft: function () { return 0; },
    login: async function (uid, pin) {
      var d = await call('login', { uid: uid, pin: String(pin) });
      set(TK, d.token); set(UK, d.user.id);
      resetChat(); loadRead(); await sync(); emit({ type: 'auth' });
      return d.user;
    },
    logout: function () { set(TK, null); set(UK, null); cache.games = []; cache.avatars = {}; avatarSeen = {}; resetChat(); sig = ''; emit({ type: 'auth' }); },
    games: {
      list: function () { var me = get(UK); return cache.games.filter(function (g) { return g.w === me || g.b === me; }).sort(function (a, b) { return b.updated - a.updated; }).map(clone); },
      get: function (id) { return clone(cache.games.find(function (g) { return g.id === id; })) || null; },
      activeWith: function (opp, type) {
        var key = F.pairKey(get(UK), opp) + (type && type !== 'chess' ? '|' + type : '');
        return clone(cache.games.find(function (g) { return g.pairKey === key && (g.status === 'active' || g.status === 'pending'); })) || null;
      },
      challenge: async function (opp, color, level, game) { var d = await call('challenge', { opp: opp, color: color, level: level, game: game || 'chess' }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      respond: async function (id, accept) { var d = await call('respond', { id: id, accept: !!accept }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      offerDraw: async function (id) { var d = await call('draw', { id: id }); upsert(d.game); emit({ type: 'local' }); return { cpu: d.cpu, accepted: d.accepted, game: clone(d.game) }; },
      answerDraw: async function (id, accept) { var d = await call('answer', { id: id, accept: !!accept }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      resign: async function (id) { var d = await call('resign', { id: id }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); }
    },
    moves: {
      submit: async function (id, uci, ply, asCpu) {
        try {
          var cg = cache.games.find(function (x) { return x.id === id; }), other = cg && cg.type && cg.type !== 'chess';
          var d = await call('move', other ? { id: id, mv: uci, ply: ply, cpu: !!asCpu } : { id: id, uci: uci, ply: ply, cpu: !!asCpu });
          upsert(d.game); emit({ type: 'local' });
          if (d.game.status === 'finished') sync(); /* ratings bijwerken */
          return { move: d.move, game: clone(d.game) };
        } catch (e) { if (e.code === 'stale') await sync(); throw e; }
      }
    },
    stats: function (uid, type) { return F.stats(cache.games.filter(function (g) { return (g.type || 'chess') === (type || 'chess'); }), uid); },
    /* 0.8: instellingen van de beheerder (aan/uit per spel, limieten, mededeling) */
    settings: function () { return cache.settings ? clone(cache.settings) : null; },
    gameOn: function (id) { var st = cache.settings; return !st || !st.games || st.games[id] !== false; },
    scores: {
      top: async function (game) { return call('scores', { game: game }); },
      submit: async function (game, mode, score, extra) { return call('score_submit', { game: game, mode: mode, score: score, extra: extra || '' }); }
    },
    admin: {
      addUser: async function (name, pin, role) { var r = await call('admin_player', { name: name, pin: pin, role: role === 'admin' ? 'admin' : 'player' }); await sync(); return r; },
      players: async function () { return (await call('admin_players')).players; },
      updatePlayer: async function (id, f) { var r = await call('admin_update_player', Object.assign({ id: id }, f)); await sync(); return r; },
      games: async function () { return (await call('admin_games')).games; },
      closeGame: async function (id) { var r = await call('admin_close_game', { id: id }); await sync(); return r; },
      settings: async function () { return (await call('admin_settings_get')).settings; },
      saveSettings: async function (st) { var r = await call('admin_settings_set', { settings: st }); cache.settings = r.settings; emit({ type: 'remote' }); return r.settings; },
      resetScores: async function (game, user) { return call('admin_scores_reset', { game: game || '', user: user || '' }); },
      deleteMessage: async function (id) { return call('admin_chat_delete', { id: id }); }
    },
    chat: {
      thread: function (oid) { var me = get(UK); return chat.msgs.filter(function (m) { return (m.a === me && m.b === oid) || (m.b === me && m.a === oid); }); },
      last: function (oid) { var t = store.chat.thread(oid); return t.length ? t[t.length - 1] : null; },
      unread: function (oid) { var me = get(UK), r = chat.read[oid] || 0; return store.chat.thread(oid).filter(function (m) { return m.from !== me && m.ts > r; }).length; },
      totalUnread: function () { var me = get(UK), n = 0; chat.msgs.forEach(function (m) { if (m.from !== me && m.ts > (chat.read[m.a === me ? m.b : m.a] || 0)) n++; }); return n; },
      markRead: function (oid) { var l = store.chat.last(oid); if (l && (chat.read[oid] || 0) < l.ts) { chat.read[oid] = l.ts; saveRead(); } },
      send: async function (oid, text) {
        var d = await call('chat_send', { to: oid, text: String(text || '').trim() });
        mergeChat([d.message]); chat.read[oid] = Math.max(chat.read[oid] || 0, d.message.ts); saveRead();
        emit({ type: 'local' }); return d.message;
      }
    },
    /* data = JPEG data-URL, of '' om de foto te verwijderen. Gooit een fout met .code als de server weigert. */
    avatar: { save: async function (data) {
      var r = await call('avatar', { data: data || '' });
      var me = get(UK);
      if (me) { if (data) cache.avatars[me] = data; else delete cache.avatars[me]; avatarSeen[me] = null; }
      emit({ type: 'local' }); sync();
      return r;
    } },
    resetDemo: function () { throw err('forbidden'); }
  };
  MAT.store = store;
})();
