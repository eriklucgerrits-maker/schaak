/* Testomgeving: minimale nabootsing van core.js/i18n.js/store (sheet, toast, router, onRender zoals in de echte app).
   De ECHTE bestanden die getest worden: theme.js, ios27.css, app.css, i18n-0.7.js, pages.js, chat.js, menu.js, ui27.js. */
(function () {
  var MAT = window.MAT = window.MAT || {};
  var D = { nl: {}, en: {} }, lang = 'nl';
  var BASE = { 'common.back': 'Terug', 'common.close': 'Sluiten', 'common.cancel': 'Annuleren', 'common.you': 'Jij', 'home.challenge': 'Uitdagen', 'home.games': 'Lopende partijen', 'home.empty': 'Nog geen partijen.', 'greet.morning': 'Goedemorgen', 'greet.afternoon': 'Goedemiddag', 'greet.evening': 'Goedenavond', 'profile.title': 'Profiel', 'profile.rating': 'Rating', 'profile.wins': 'Winst', 'profile.draws': 'Remise', 'profile.losses': 'Verlies', 'profile.h2h': 'Onderlinge stand', 'profile.lang': 'Taal', 'profile.logout': 'Uitloggen', 'profile.reload': 'Volledig verversen', 'profile.versions': 'Versies', 'profile.privacy': 'Privacy in het kort', 'profile.cpu': 'Tegen de computer', 'profile.cpuNote': 'Telt niet mee.', 'game.notation': 'Notatie', 'common.cancel2': 'x' };
  Object.keys(BASE).forEach(function (k) { D.nl[k] = BASE[k]; D.en[k] = BASE[k]; });
  MAT.i18n = { get lang() { return lang; }, addRows: function (rows) { rows.forEach(function (r) { D.nl[r[0]] = r[1]; D.en[r[0]] = r[2]; }); }, setLang: function (l) { lang = l; } };
  MAT.t = function (k, p) { var s = D[lang][k] || k; if (p) Object.keys(p).forEach(function (x) { s = s.split('{' + x + '}').join(p[x]); }); return s; };
  MAT.util = { esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }, hash: function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }, initials: function (n) { return String(n || '?').trim().slice(0, 1).toUpperCase(); }, sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, uid: function () { return 'i' + Math.random(); } };
  MAT.icon = function (n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/></svg>'; };
  MAT.pieceIcon = function () { return ''; };
  MAT.VERSION = { version: '0.7.0', date: '2026-12-22' }; MAT.HISTORY = [];
  MAT.act = {}; MAT.routes = {};
  /* --- vanuit core.js overgenomen: sheet / toast / confirm --- */
  var sheetHost, toastHost, lastFocus;
  function hosts() { if (!sheetHost) { sheetHost = document.getElementById('sheet-host'); toastHost = document.getElementById('toast-host'); } }
  MAT.ui = {
    sheet: function (html, opt) {
      hosts(); opt = opt || {}; lastFocus = document.activeElement;
      sheetHost.innerHTML = '<div class="sheet-backdrop" data-act="ui.closeSheet"></div><div class="sheet' + (opt.cls ? ' ' + opt.cls : '') + '" role="dialog" aria-modal="true"><div class="sheet-grab" aria-hidden="true"></div>' + html + '</div>';
      sheetHost.hidden = false; requestAnimationFrame(function () { sheetHost.classList.add('open'); });
      MAT.ui._onClose = opt.onClose || null; MAT.ui._locked = !!opt.locked; return sheetHost.querySelector('.sheet');
    },
    closeSheet: function (force) {
      hosts(); if (MAT.ui._locked && force !== true) return; if (sheetHost.hidden) return;
      sheetHost.classList.remove('open'); var cb = MAT.ui._onClose; MAT.ui._onClose = null; MAT.ui._locked = false;
      setTimeout(function () { if (!sheetHost.classList.contains('open')) { sheetHost.hidden = true; sheetHost.innerHTML = ''; } }, 220); if (cb) cb();
    },
    isSheetOpen: function () { hosts(); return !sheetHost.hidden; },
    toast: function (m) { hosts(); var el = document.createElement('div'); el.className = 'toast in'; el.textContent = m; toastHost.appendChild(el); setTimeout(function () { el.remove(); }, 2600); },
    confirmDlg: function (o) { return new Promise(function (res) { var done = false; function fin(v) { if (done) return; done = true; MAT.ui.closeSheet(true); res(v); } MAT.ui.sheet('<h2 class="sheet-title">' + o.title + '</h2><div class="btn-stack"><button class="btn btn-danger" data-r="1">' + o.ok + '</button></div>', { onClose: function () { fin(false); } }); sheetHost.querySelector('[data-r]').onclick = function () { fin(true); }; }); }
  };
  MAT.act['ui.closeSheet'] = function () { MAT.ui.closeSheet(); };
  var hooks = [], current = null;
  MAT.onRender = function (f) { hooks.push(f); };
  MAT.route = function () { var h = location.hash.replace(/^#\/?/, '') || 'home', q = h.split('?'), p = q[0].split('/'); return { name: p[0] || 'home', id: p[1] ? decodeURIComponent(p[1]) : null }; };
  MAT.go = function (p) { if (location.hash === '#/' + p) MAT.render(); else location.hash = '#/' + p; };
  MAT.render = function () {
    var r = MAT.route(), view = document.getElementById('view');
    if (!MAT.store.me() && r.name !== 'login') r = { name: 'login', id: null };
    var page = MAT.routes[r.name] || MAT.routes.home, same = current && current.name === r.name && current.id === r.id;
    if (current && current.leave && !same) current.leave();
    document.body.dataset.route = r.name;
    if (same && page.update) page.update(r); else { view.innerHTML = '<div class="page page-' + r.name + '">' + page.html(r) + '</div>'; if (page.mount) page.mount(view.firstChild, r); current = { name: r.name, id: r.id, leave: page.leave }; }
    hooks.forEach(function (f) { f(r); });
  };
  document.addEventListener('click', function (e) { var el = e.target.closest('[data-act]'); if (!el) return; var fn = MAT.act[el.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(el, e); } });
  window.addEventListener('hashchange', function () { MAT.ui.closeSheet(true); MAT.render(); });
  /* --- nagebootste store met chat --- */
  var users = [{ id: 'erik', name: 'Erik', role: 'admin', rating: 1210, online: true }, { id: 'oscar', name: 'Oscar', role: 'player', rating: 1190, online: true }, { id: 'hanna', name: 'Hanna', role: 'player', rating: 1200, online: false }];
  var listeners = [], msgs = [], read = {}, me = 'erik', games = [];
  function emit(e) { listeners.forEach(function (f) { f(e || { type: 'local' }); }); }
  MAT.store = { mode: 'server', me: function () { return me ? users.find(function (u) { return u.id === me; }) : null; }, user: function (id) { return id === 'cpu' ? { id: 'cpu', name: 'Computer', role: 'cpu' } : users.find(function (u) { return u.id === id; }) || null; }, users: function () { return users.slice(); }, subscribe: function (f) { listeners.push(f); }, refresh: async function () {},
    games: { list: function () { return games; }, get: function (id) { return games.find(function (g) { return g.id === id; }) || null; }, activeWith: function (o) { return games.find(function (g) { return (g.w === o || g.b === o) && g.status === 'active'; }) || null; } },
    stats: function () { return { w: 3, d: 1, l: 2, cpu: { w: 0, d: 0, l: 0 }, h2h: {} }; },
    chat: { thread: function (o) { return msgs.filter(function (m) { return (m.a === me && m.b === o) || (m.b === me && m.a === o); }); }, last: function (o) { var t = this.thread(o); return t[t.length - 1] || null; },
      unread: function (o) { return this.thread(o).filter(function (m) { return m.from !== me && m.ts > (read[o] || 0); }).length; }, totalUnread: function () { var s = this, n = 0; users.forEach(function (u) { if (u.id !== me) n += s.unread(u.id); }); return n; },
      markRead: function (o) { var l = this.last(o); if (l) read[o] = l.ts; },
      send: async function (o, text) { if (window.__failSend) { var e = new Error('x'); e.code = window.__failSend; throw e; } var m = { id: 'm' + (msgs.length + 1), a: [me, o].sort()[0], b: [me, o].sort()[1], from: me, text: text, ts: Date.now() }; msgs.push(m); window.__sent = (window.__sent || []).concat([text]); emit({ type: 'local' }); return m; } } };
  window.__test = { emit: emit, addIncoming: function (from, text) { var ids = [me, from].sort(); msgs.push({ id: 'm' + (msgs.length + 1), a: ids[0], b: ids[1], from: from, text: text, ts: Date.now() }); emit({ type: 'remote' }); emit({ type: 'chat', msgs: [msgs[msgs.length - 1]] }); }, setGames: function (g) { games = g; }, logout: function () { me = null; }, msgs: msgs };
  window.__test.useFakeGame = function () { MAT.routes.game = { html: function () { return '<header class="topbar"><a class="icon-btn" href="#/home">x</a><h1 class="tb-title">Partij</h1><span class="tb-right"><button type="button" class="icon-btn" data-act="chat.game" aria-label="Chat" hidden>' + MAT.chat.icon() + '<span class="tb-badge" hidden></span></button></span></header>'; }, mount: function () {}, update: function () {} }; };
  MAT.store.subscribe(function () { requestAnimationFrame(function () { if (!MAT.ui.isSheetOpen() || document.body.dataset.route === 'game') MAT.render(); }); });
})();
