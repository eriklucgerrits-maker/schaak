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
  var POLL_MS = 2500, lastPresence=0, skew = 0; /* skew: verschil tussen de klok van de server en van dit toestel (voor de tijd per zet) */
  var sess = /[?&]sep=1/.test(location.search) ? sessionStorage : localStorage;
  var TK = 'mat.pb.token', UK = 'mat.pb.uid';
  var chat = { msgs: [], byId: {}, cursor: 0, loaded: false, local: { hide: {}, clear: {}, mute: {} }, pending: [], media: {}, mediaP: {}, hist: {}, readT: {}, typingAt: {} }, tmpSeq = 0, netFails = 0;
  var cache = { players: [], games: [], groups: [], avatars: readLoginAv(), settings: null, fam: false }, avatarSeen = {}, avatarFetch = null, sig = '', listeners = [], timer = 0, syncing = null;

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
    if (res.status === 401 && action !== 'login') { set(TK, null); set(UK, null); cache.games = []; cache.groups = []; emit({ type: 'auth' }); throw err('auth'); }
    if (!res.ok) throw err(data.code || 'generic', data);
    if (store && store.offline) netOk();
    if (data && data.push) triggerFlush();   /* er staat een melding klaar: laat de server hem op de achtergrond versturen */
    return data;
  }
  /* 0.9.5 meldingen: de server zet meldingen klaar en verstuurt ze op de achtergrond. Dit verzoek hoeft niemand af te wachten. */
  var flushAt = 0;
  function triggerFlush() { var n = Date.now(); if (n - flushAt < 1500) return; flushAt = n; setTimeout(function () { call('push_flush', {}).catch(function () {}); }, 250); }
  /* de app gaat naar de achtergrond: meteen offline melden (keepalive: het verzoek mag blijven doorlopen), zodat meldingen dan wel doorkomen */
  function away() { var tk = get(TK); if (!tk) return; try { fetch(BASE + '/api/mat/presence', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: tk }, body: '{"away":true}', keepalive: true }).catch(function () {}); } catch (e) {} }
  /* 0.6.1: foto's apart ophalen, alleen als de handtekening van een speler wijzigt */
  function withAv(u) { if (u && cache.avatars[u.id]) u.avatarData = cache.avatars[u.id]; return u; }
  /* 0.9.9: de pasfoto's voor het inlogscherm. Je moet kunnen kiezen wie je bent voordat je bent ingelogd, dus deze lijst is openbaar
     (zelfde kleine foto's, alleen voor spelers die niet geblokkeerd zijn). Ze worden op het toestel bewaard, zodat het inlogscherm direct compleet is. */
  function readLoginAv() { try { var o = JSON.parse(localStorage.getItem('mat.login.av') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function loadLoginAvatars() {
    if (get(TK)) return Promise.resolve();
    return call('avatars_public').then(function (d) {
      if (get(TK)) return;
      cache.avatars = d.avatars || {}; avatarSeen = {}; sig = '';
      try { localStorage.setItem('mat.login.av', JSON.stringify(cache.avatars)); } catch (e) {}
      emit({ type: 'remote' });
    }).catch(function () {});
  }
  var avatarGen = 0;   /* 0.9.9: een ophaalactie die begon voordat je je foto wijzigde mag het resultaat niet meer overschrijven */
  function checkAvatars() {
    if (!get(TK) || avatarFetch) return;
    var changed = cache.players.some(function (p) { return (p.avatarSig || '') !== (avatarSeen[p.id] || ''); });
    if (!changed) return;
    var sigs = {}; cache.players.forEach(function (p) { sigs[p.id] = p.avatarSig || ''; });
    var gen = avatarGen;
    avatarFetch = call('avatars').then(function (d) {
      if (gen !== avatarGen) return;
      cache.avatars = d.avatars || {}; avatarSeen = sigs; emit({ type: 'remote' });
    }).catch(function (e) { if (e.code !== 'auth') console.warn('avatars', e.code); }).then(function () { avatarFetch = null; });
  }
  /* ---- chat (0.9): zoals WhatsApp ---- */
  function lkey() { return 'mat.chat.local.' + get(UK); }
  function loadRead() { try { var o = JSON.parse(localStorage.getItem(lkey()) || '{}') || {}; chat.local = { hide: o.hide || {}, clear: o.clear || {}, mute: o.mute || {} }; } catch (e) { chat.local = { hide: {}, clear: {}, mute: {} }; } }
  function saveLocal() { try { localStorage.setItem(lkey(), JSON.stringify(chat.local)); } catch (e) {} }
  function resetChat() { chat = { msgs: [], byId: {}, cursor: 0, loaded: false, local: { hide: {}, clear: {}, mute: {} }, pending: [], media: {}, mediaP: {}, hist: {}, readT: {}, typingAt: {} }; }
  function mts(m) { return m.upd || m.ts || 0; }
  /* voegt berichten samen; een nieuwere versie van een bekend bericht vervangt de oude (wijzigen, reactie, vinkjes) */
  function mergeChat(list) {
    var added = [];
    (list || []).forEach(function (m) {
      if (!m || !m.id) return; var ex = chat.byId[m.id];
      if (!ex) { chat.byId[m.id] = m; chat.msgs.push(m); added.push(m); }
      else if (mts(m) >= mts(ex)) { var rd = Math.max(ex.rd || 0, m.rd || 0), dl = Math.max(ex.dl || 0, m.dl || 0); Object.keys(m).forEach(function (k) { ex[k] = m[k]; }); ex.rd = rd; ex.dl = dl; }
      if (mts(m) > chat.cursor) chat.cursor = mts(m);
    });
    if (added.length) chat.msgs.sort(function (x, y) { return x.ts - y.ts; });
    return added;
  }
  function pair(oid) { var me = get(UK); if (isG(oid)) return [oid, oid]; return me < oid ? [me, oid] : [oid, me]; }
  function visible(m, oid) { return !chat.local.hide[m.id] && m.ts > (chat.local.clear[oid] || 0); }
  function apply(data) {
    if (data.players) cache.players = data.players;
    if (data.games) cache.games = data.games;
    if (data.settings) cache.settings = data.settings;
    if (data.groups) cache.groups = data.groups;
    if (data.fam !== undefined) cache.fam = !!data.fam;   /* 0.9.19: hoor je bij het gezin (weekmenu, boodschappen, taken)? */
    var s = JSON.stringify([cache.players, cache.games, cache.settings, cache.groups, cache.fam]);
    if (s !== sig) { sig = s; return true; }
    return false;
  }
  function upsert(g) {
    if (!g) return;
    var i = cache.games.findIndex(function (x) { return x.id === g.id; });
    if (i >= 0) cache.games[i] = g; else cache.games.unshift(g);
    sig = JSON.stringify([cache.players, cache.games]);
  }
  function netOk() { if (netFails) netFails = 0; if (store.offline) { store.offline = false; emit({ type: 'net' }); } }
  function netBad() { netFails++; if (netFails >= 2 && !store.offline) { store.offline = true; emit({ type: 'net' }); } }
  async function sync() {
    if (!get(TK)) return;
    if (syncing) return syncing;
    if (Date.now()-lastPresence > 30000) { lastPresence=Date.now();call('presence').catch(function(){}); }
    syncing = call('sync', { chatSince: Math.max(0, chat.cursor - 1000) }).then(function (d) {
      netOk();
      if (d && d.now) skew = d.now - Date.now();
      var changed = apply(d), added = mergeChat(d.messages), me = get(UK);
      var incoming = added.filter(function (m) { return m.from !== me && !m.del && !(m.reply && m.reply.sys); });
      var first = !chat.loaded; chat.loaded = true;
      checkAvatars();
      if (changed || (d.messages && d.messages.length)) emit({ type: 'remote' });
      if (!first && incoming.length) emit({ type: 'chat', msgs: incoming });
    }).catch(function (e) { if (e.code === 'network') netBad(); else if (e.code !== 'auth') console.warn('sync', e.code); }).then(function () { syncing = null; });
    return syncing;
  }
  function startPoll() {
    clearInterval(timer);
    timer = setInterval(function () { if (document.visibilityState === 'visible' && get(TK)) sync(); }, POLL_MS);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { lastPresence = 0; sync(); } else away(); });
  window.addEventListener('pagehide', away);

  var store = {
    mode: 'server',
    init: async function () {
      store.offline = false;
      if (DISCOVER) { try { await discover(); } catch (e) { /* laatst bekende adres blijft staan */ } }
      try { apply(await call('players')); } catch (e) { store.offline = true; }
      if (!get(TK)) loadLoginAvatars();   /* zonder te wachten: het inlogscherm staat meteen, de foto's komen erbij */
      if (get(TK)) { loadRead(); await sync(); }
      startPoll();
    },
    refresh: sync,
    serverUrl: function () { return BASE || location.origin; },
    now: function () { return Date.now() + skew; },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    users: function () { return cache.players.map(clone).map(withAv); },
    user: function (id) {
      if (id === 'cpu') return { id: 'cpu', name: MAT.t('common.computer'), role: 'cpu' };
      if (isG(id)) { var gg = gOf(id); return gg ? { id: gg.id, name: gg.name, role: 'group', group: true, members: gg.members.slice(), creator: gg.creator, online: false } : null; }
      return withAv(clone(cache.players.find(function (u) { return u.id === id; })) || null);
    },
    me: function () { var id = get(TK) && get(UK); return id ? (store.user(id) || { id: id, name: '…', role: 'player' }) : null; },
    lockLeft: function () { return 0; },
    login: async function (uid, pin) {
      var d = await call('login', { uid: uid, pin: String(pin) });
      set(TK, d.token); set(UK, d.user.id);
      resetChat(); loadRead(); await sync(); emit({ type: 'auth' });
      return Object.assign({}, d.user, { mustChoose: !!d.choose });   /* 0.9.10: de beheerder heeft een tijdelijke code gemaakt */
    },
    logout: function () { set(TK, null); set(UK, null); cache.games = []; cache.groups = []; cache.fam = false; cache.avatars = readLoginAv(); avatarSeen = {}; resetChat(); sig = ''; emit({ type: 'auth' }); loadLoginAvatars(); },
    games: {
      list: function () { var me = get(UK); return cache.games.filter(function (g) { return g.w === me || g.b === me; }).sort(function (a, b) { return b.updated - a.updated; }).map(clone); },
      get: function (id) { return clone(cache.games.find(function (g) { return g.id === id; })) || null; },
      activeWith: function (opp, type) {
        var key = F.pairKey(get(UK), opp) + (type && type !== 'chess' ? '|' + type : '');
        return clone(cache.games.find(function (g) { return g.pairKey === key && (g.status === 'active' || g.status === 'pending'); })) || null;
      },
      challenge: async function (opp, color, level, game, opts) { var d = await call('challenge', { opp: opp, color: color, level: level, game: game || 'chess', tpm: (opts && opts.tpm) || 0, rounds: (opts && opts.rounds) || 0 }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      respond: async function (id, accept) { var d = await call('respond', { id: id, accept: !!accept }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      offerDraw: async function (id) { var d = await call('draw', { id: id }); upsert(d.game); emit({ type: 'local' }); return { cpu: d.cpu, accepted: d.accepted, game: clone(d.game) }; },
      answerDraw: async function (id, accept) { var d = await call('answer', { id: id, accept: !!accept }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      requestTakeback: async function (id) { var d = await call('takeback', { id: id }); upsert(d.game); emit({ type: 'local' }); return { cpu: !!d.cpu, accepted: d.accepted, game: clone(d.game) }; },
      answerTakeback: async function (id, accept) { var d = await call('takeback_answer', { id: id, accept: !!accept }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      /* tijd per zet, uitgerekend met de klok van de server: { tpm, turn, deadline, left } of null */
      clock: function (g) { return F.clock(g, Date.now() + skew); },
      resign: async function (id) { var d = await call('resign', { id: id }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); },
      /* 0.9.10: een partij tegen de computer beeindigen (zonder verliezer) */
      end: async function (id) { var d = await call('game_end', { id: id }); upsert(d.game); emit({ type: 'local' }); return clone(d.game); }
    },
    moves: {
      submit: async function (id, uci, ply, asCpu) {
        try {
          var cg = cache.games.find(function (x) { return x.id === id; }), other = cg && cg.type && cg.type !== 'chess';
          var d = await call('move', other ? { id: id, mv: uci, ply: ply, cpu: !!asCpu } : { id: id, uci: uci, ply: ply, cpu: !!asCpu });
          upsert(d.game); emit({ type: 'local' });
          if (d.game.status === 'finished') sync();
          return { move: d.move, game: clone(d.game) };
        } catch (e) { if (e.code === 'stale' || e.code === 'timeout') await sync(); throw e; }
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
      deleteMessage: async function (id) { return call('admin_chat_delete', { id: id }); },
      stats: async function () { return call('admin_stats'); },
      resetPin: async function (id) { return call('admin_reset_pin', { id: id }); },
      purgePhotos: async function (days) { return call('admin_media_purge', { days: days }); }
    },
    chat: {
      thread: function (oid) {
        var p = pair(oid);
        var l = chat.msgs.filter(function (m) { return m.a === p[0] && m.b === p[1] && visible(m, oid); }).concat(chat.pending.filter(function (m) { return m.a === p[0] && m.b === p[1]; }));
        l.sort(function (x, y) { return x.ts - y.ts; }); return isG(oid) ? groupTicks(oid, l) : l;
      },
      last: function (oid) { var t = store.chat.thread(oid); return t.length ? t[t.length - 1] : null; },
      unread: function (oid) { var me = get(UK); if (isG(oid)) return groupUnread(oid, me); return store.chat.thread(oid).filter(function (m) { return m.from !== me && !m.rd && !m.del; }).length; },
      totalUnread: function () { var me = get(UK), n = 0; chat.msgs.forEach(function (m) { if (isG(m.a)) return; var oid = m.a === me ? m.b : m.a; if (m.from !== me && !m.rd && !m.del && visible(m, oid)) n++; }); cache.groups.forEach(function (g) { n += groupUnread(g.id, me); }); return n; },
      markRead: function (oid) {
          if (isG(oid)) return markGroupRead(oid);
        var me = get(UK), ids = store.chat.thread(oid).filter(function (m) { return m.from !== me && !m.rd && !m.del && !m.pending; }); if (!ids.length) return;
        var up = ids[ids.length - 1].ts, now = Date.now(); ids.forEach(function (m) { m.rd = now; });
        clearTimeout(chat.readT[oid]); chat.readT[oid] = setTimeout(function () { call('chat_read', { with: oid, upTo: up }).catch(function () {}); }, 350);
      },
      /* payload: { text, media, thumb, w, h, replyTo: bericht }. Het bericht staat meteen in het gesprek (wachtend) en wordt vervangen door de serverversie. */
      send: async function (oid, payload) {
        if (typeof payload === 'string') payload = { text: payload };
        var me = get(UK), p = pair(oid), rt = payload.replyTo || null, now = Date.now();
        var tmp = { id: 'tmp' + (++tmpSeq), a: p[0], b: p[1], from: me, text: String(payload.text || '').trim(), ts: now, upd: now, k: payload.media ? 'i' : 't', thumb: payload.thumb || '', w: payload.w || 0, h: payload.h || 0,
          reply: rt ? { id: rt.id, from: rt.from, text: String(rt.text || '').slice(0, 80), k: rt.k || 't' } : null, rx: {}, ed: 0, del: false, dl: 0, rd: 0, pending: true, _media: payload.media || '', _payload: payload, _to: oid };
        chat.pending.push(tmp); emit({ type: 'local' }); return store.chat._push(tmp);
      },
      _push: async function (tmp) {
        var pl = tmp._payload; tmp.failed = false; tmp.error = '';
        try {
          var d = await call('chat_send', { to: isG(tmp._to) ? '' : tmp._to, group: isG(tmp._to) ? tmp._to : '', text: tmp.text, media: pl.media || '', thumb: pl.thumb || '', w: pl.w || 0, h: pl.h || 0, reply: pl.replyTo ? pl.replyTo.id : '' });
          chat.pending = chat.pending.filter(function (x) { return x !== tmp; }); mergeChat([d.message]); if (pl.media) chat.media[d.message.id] = pl.media;
          emit({ type: 'local' }); return d.message;
        } catch (e) { tmp.failed = true; tmp.error = e.code || 'generic'; emit({ type: 'local' }); throw e; }
      },
      retry: async function (tmpId) { var t = chat.pending.filter(function (x) { return x.id === tmpId; })[0]; if (!t) return null; emit({ type: 'local' }); return store.chat._push(t); },
      discard: function (tmpId) { chat.pending = chat.pending.filter(function (x) { return x.id !== tmpId; }); emit({ type: 'local' }); },
      edit: async function (id, text) { var d = await call('chat_edit', { id: id, text: text }); mergeChat([d.message]); emit({ type: 'local' }); return d.message; },
      del: async function (id) { var d = await call('chat_delete', { id: id }); mergeChat([d.message]); delete chat.media[id]; emit({ type: 'local' }); return d.message; },
      react: async function (id, emoji) {
        var me = get(UK), m = chat.byId[id]; if (!m) return; var old = m.rx ? JSON.parse(JSON.stringify(m.rx)) : {}; m.rx = JSON.parse(JSON.stringify(old)); if (emoji) m.rx[me] = emoji; else delete m.rx[me]; emit({ type: 'local' });
        try { var d = await call('chat_react', { id: id, emoji: emoji || '' }); mergeChat([d.message]); emit({ type: 'local' }); } catch (e) { m.rx = old; emit({ type: 'local' }); throw e; }
      },
      hideForMe: function (id) { chat.local.hide[id] = 1; saveLocal(); emit({ type: 'local' }); },
      clearForMe: function (oid) { var l = store.chat.last(oid); chat.local.clear[oid] = (l ? l.ts : Date.now()) + 1; saveLocal(); emit({ type: 'local' }); },
      isMuted: function (oid) { return !!chat.local.mute[oid]; }, mute: function (oid, on) { if (on) chat.local.mute[oid] = 1; else delete chat.local.mute[oid]; saveLocal(); emit({ type: 'local' }); },
      typing: function (oid) { var t = Date.now(); if (t - (chat.typingAt[oid] || 0) < 3000) return; chat.typingAt[oid] = t; call('chat_typing', isG(oid) ? { group: oid } : { to: oid }).catch(function () {}); },
      isTyping: function (oid) { if (isG(oid)) return store.chat.typingNames(oid).length > 0; var u = cache.players.filter(function (x) { return x.id === oid; })[0]; return !!(u && u.typing); },
      /* foto ophalen (met geheugen); resolve: data-URL, of null als verlopen/verwijderd */
      media: function (id) {
        if (chat.media[id] !== undefined) return Promise.resolve(chat.media[id]);
        if (chat.mediaP[id]) return chat.mediaP[id];
        chat.mediaP[id] = call('chat_media', { id: id }).then(function (d) { chat.media[id] = d.data; return d.data; }).catch(function (e) { if (e.code === 'gone' || e.code === 'not_found') { chat.media[id] = null; return null; } throw e; }).then(function (v) { delete chat.mediaP[id]; return v; }, function (e) { delete chat.mediaP[id]; throw e; });
        return chat.mediaP[id];
      },
      localMedia: function (m) { return m && m._media ? m._media : (m && chat.media[m.id]) || null; },
      history: async function (oid) {
        var t = store.chat.thread(oid).filter(function (m) { return !m.pending; }), before = t.length ? t[0].ts : Date.now() + 1;
        var d = await call('chat_history', { with: oid, before: before }); mergeChat(d.messages); chat.hist[oid] = { more: !!d.more }; emit({ type: 'local' }); return { more: !!d.more, n: d.messages.length };
      },
      hasMore: function (oid) { return chat.hist[oid] ? chat.hist[oid].more : store.chat.thread(oid).length >= 40; },
      search: function (oid, q) { q = String(q || '').trim().toLowerCase(); if (!q) return []; return store.chat.thread(oid).filter(function (m) { return !m.del && (m.text || '').toLowerCase().indexOf(q) >= 0; }); }
    },
    profile: { setAbout: async function (about) { var r = await call('profile_set', { about: about }); await sync(); return r.about; } },
    saves: {
      list: async function () { return (await call('save_list')).saves; },
      get: async function (g) { return (await call('save_get', { game: g })).save; },
      put: async function (g, mode, dataStr, sum) { return call('save_put', { game: g, mode: mode, data: dataStr, sum: sum || '' }); },
      del: async function (g) { return call('save_delete', { game: g }); }
    },
    /* data = JPEG data-URL, of '' om de foto te verwijderen. Gooit een fout met .code als de server weigert. */
    avatar: { save: async function (data) {
      avatarGen++;
      var r = await call('avatar', { data: data || '' });
      avatarGen++;
      var me = get(UK);
      if (me) { if (data) cache.avatars[me] = data; else delete cache.avatars[me]; avatarSeen[me] = null; }
      emit({ type: 'local' }); sync();
      return r;
    } },
    /* 0.9.10: je eigen code kiezen of wijzigen; de server geeft een verse inlogsleutel terug (een nieuwe code kan de oude ongeldig maken) */
    pin: {
      change: async function (oldPin, newPin) { var d = await call('pin_change', { old: String(oldPin), 'new': String(newPin) }); if (d && d.token) set(TK, d.token); return d; }
    },
    /* 0.9.5 meldingen */
    push: {
      key: async function () { return call('push_key'); },
      status: async function (endpoint) { return call('push_status', { endpoint: endpoint || '' }); },
      subscribe: async function (sub, dev) { return call('push_subscribe', { sub: sub, dev: dev || '', tz: new Date().getTimezoneOffset(), lang: MAT.i18n.lang }); },
      unsubscribe: async function (endpoint) { return call('push_unsubscribe', { endpoint: endpoint }); },
      prefs: async function (prefs) { return call('push_prefs', { prefs: prefs, tz: new Date().getTimezoneOffset(), lang: MAT.i18n.lang }); },
      test: async function () { return call('push_test'); },
      seen: async function () { return call('push_seen', { tz: new Date().getTimezoneOffset() }); },
      admin: async function (subject) { return call('push_admin', subject ? { subject: subject } : {}); }
    },
    resetDemo: function () { throw err('forbidden'); }
  };
  /* ---------- groepschat (0.9.8) ---------- */
  function isG(id) { return typeof id === 'string' && id.indexOf('g_') === 0; }
  function gOf(id) { var i; for (i = 0; i < cache.groups.length; i++) if (cache.groups[i].id === id) return cache.groups[i]; return null; }
  function isSys(m) { return !!(m && m.reply && m.reply.sys); }
  /* eigen berichten in een groep: gelezen = alle anderen hebben het gelezen, afgeleverd = alle anderen hebben het ontvangen (leescursors per speler) */
  function groupTicks(oid, list) {
    var g = gOf(oid), me = get(UK), others = g ? g.members.filter(function (x) { return x !== me; }) : [], rd = (g && g.reads) || {}, dl = (g && g.dl) || {};
    return list.map(function (m) {
      var c, all, got;
      if (m.from !== me || m.pending || m.del || isSys(m) || !others.length) return m;
      all = others.every(function (u) { return (rd[u] || 0) >= m.ts; }); got = others.every(function (u) { return (dl[u] || 0) >= m.ts || (rd[u] || 0) >= m.ts; });
      if (!all && !got) return m;
      c = {}; Object.keys(m).forEach(function (k) { c[k] = m[k]; }); c.rd = all ? m.ts : 0; c.dl = got ? m.ts : 0; return c;
    });
  }
  function groupUnread(oid, me) {
    var g = gOf(oid), cur = ((g && g.reads) || {})[me] || 0, n = 0;
    if (!g) return 0;
    chat.msgs.forEach(function (m) { if (m.a === oid && m.from !== me && !m.del && !isSys(m) && m.ts > cur && visible(m, oid)) n++; });
    return n;
  }
  function markGroupRead(oid) {
    var me = get(UK), g = gOf(oid), up = 0;
    if (!g) return;
    chat.msgs.forEach(function (m) { if (m.a === oid && m.from !== me && !m.pending && m.ts > up) up = m.ts; });
    if (!up || up <= ((g.reads || {})[me] || 0)) return;
    g.reads = g.reads || {}; g.reads[me] = up;
    clearTimeout(chat.readT[oid]); chat.readT[oid] = setTimeout(function () { call('group_read', { gid: oid, upTo: up }).catch(function () {}); }, 350);
  }
  function putGroup(g) { var i, at = -1; for (i = 0; i < cache.groups.length; i++) if (cache.groups[i].id === g.id) at = i; if (at >= 0) cache.groups[at] = g; else cache.groups.push(g); sig = ''; }
  store.groups = {
    list: function () { return cache.groups.map(clone); },
    get: function (id) { return clone(gOf(id)); },
    create: async function (name, members) { var d = await call('group_create', { name: name, members: members }); putGroup(d.group); emit({ type: 'local' }); sync(); return clone(d.group); },
    rename: async function (id, name) { var d = await call('group_rename', { id: id, name: name }); putGroup(d.group); emit({ type: 'local' }); sync(); return clone(d.group); },
    add: async function (id, members) { var d = await call('group_add', { id: id, members: members }); putGroup(d.group); emit({ type: 'local' }); sync(); return clone(d.group); },
    remove: async function (id, user) { var d = await call('group_remove', { id: id, user: user }); putGroup(d.group); emit({ type: 'local' }); sync(); return clone(d.group); },
    leave: async function (id) { var d = await call('group_leave', { id: id }); cache.groups = cache.groups.filter(function (g) { return g.id !== id; }); sig = ''; emit({ type: 'local' }); sync(); return d; }
  };
  /* 0.9.19: gezin. Alleen een poort naar de server: de gegevens zelf (weekmenu, boodschappen, taken) bewaart fam.js, en de server laat ze alleen aan gezinsleden zien. */
  store.fam = {
    member: function () { return !!cache.fam; },
    api: function (action, body) { return call('fam_' + action, body || {}); }
  };
  store.chat.typingNames = function (oid) { var me = get(UK); return cache.players.filter(function (p) { return p.tg === oid && p.id !== me; }).map(function (p) { return p.name; }); };
  MAT.store = store;
})();
