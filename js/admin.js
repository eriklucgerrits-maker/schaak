/* MAT 0.8 – beheer (#/admin): spelers, spellen, partijen en instellingen. Alleen voor beheerders; de server controleert elke actie. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; };
  var A = { tab: 'overview', players: null, games: null, settings: null, stats: null, busy: false };
  var GAMES = ['chess', 'checkers', 'backgammon', 'beverbende', 'connect4', 'tictactoe', 'battleship', 'snake', 'tetris', 'sudoku', 'wordoku', 'murdoku', 'solitaire'];
  function errMsg(e) { var k = 'err.' + (e && e.code), m = t(k); return m === k ? t('err.generic') : m; }
  function isAdmin() { var me = S().me(); return !!(me && me.role === 'admin' && S().mode === 'server' && S().admin); }
  function av(u) { var ph = u && u.avatarData; return ph ? '<span class="av av-photo"><img alt="" src="' + esc(ph) + '"></span>' : '<span class="av" data-h="' + (MAT.util.hash(u.id) % 5) + '">' + esc(MAT.util.initials(u.name)) + '</span>'; }
  function ago(ts) { if (!ts) return t('adm.never'); var m = Math.round((Date.now() - ts) / 60000); if (m < 2) return t('chat.online'); if (m < 60) return t('adm.minAgo', { n: m }); if (m < 1440) return t('adm.hrAgo', { n: Math.round(m / 60) }); return t('adm.dayAgo', { n: Math.round(m / 1440) }); }
  function nameOf(id) { if (id === 'cpu') return t('common.computer'); var u = (A.players || []).filter(function (x) { return x.id === id; })[0] || S().user(id); return u ? u.name : '?'; }
  function field(label, id, v, attrs) { return '<label>' + esc(label) + '<input class="cin-select" id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (attrs || '') + '></label>'; }
  function tabsHtml() { return '<div class="segment adm-tabs" role="tablist">' + [['overview', 'adm.overview'], ['players', 'adm.players'], ['games', 'adm.games'], ['matches', 'adm.matches'], ['settings', 'adm.settings']].map(function (x) { return '<button type="button" role="tab" aria-selected="' + (A.tab === x[0]) + '" class="seg' + (A.tab === x[0] ? ' on' : '') + '" data-act="adm.tab" data-v="' + x[0] + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>'; }
  function fmtBytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB'; }
  function overview() {
    var s = A.stats; if (!s) return '<div class="stat-grid"><div class="skel" style="height:86px"></div><div class="skel" style="height:86px"></div><div class="skel" style="height:86px"></div><div class="skel" style="height:86px"></div></div>';
    var by = Object.keys(s.games.byType || {}).map(function (k) { return esc(t('game.name.' + k)) + ' ' + s.games.byType[k]; }).join(' · ');
    var pct = Math.min(100, Math.round(s.chat.photoBytes / (200 * 1048576) * 100));
    return '<div class="stat-grid"><div class="stat-card"><span>' + esc(t('adm.stat.online')) + '</span><b>' + s.players.online + '</b><small>' + esc(t('adm.stat.of', { n: s.players.total })) + (s.players.blocked ? ' · ' + esc(t('adm.stat.blocked', { n: s.players.blocked })) : '') + '</small></div>' +
      '<div class="stat-card"><span>' + esc(t('adm.stat.games')) + '</span><b>' + s.games.active + '</b><small>' + (by || esc(t('adm.stat.none'))) + (s.games.pending ? ' · ' + esc(t('adm.stat.pending', { n: s.games.pending })) : '') + '</small></div>' +
      '<div class="stat-card"><span>' + esc(t('adm.stat.msgs')) + '</span><b>' + s.chat.messages24h + '</b><small>' + esc(t('adm.stat.24h')) + '</small></div>' +
      '<div class="stat-card"><span>' + esc(t('adm.stat.photos')) + '</span><b>' + s.chat.photos + '</b><small>' + esc(fmtBytes(s.chat.photoBytes)) + '</small><div class="stat-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<p class="adm-note">' + esc(t('adm.stat.note')) + '</p><div class="group"><button type="button" class="row row-btn" data-act="adm.purge"><span class="row-ic">' + MAT.icon('trash') + '</span><span class="row-main"><span class="row-title">' + esc(t('adm.purge')) + '</span><span class="row-sub">' + esc(t('adm.purgeSub')) + '</span></span></button></div>';
  }
  function body() {
    if (A.tab === 'overview') return overview();
    if (A.tab === 'players') {
      if (!A.players) return '<p class="fine center">' + t('solo.loading') + '</p>';
      return '<button type="button" class="btn btn-primary btn-block" data-act="adm.addPlayer">' + MAT.icon('plus') + '<span>' + esc(t('adm.addPlayer')) + '</span></button><div class="group mt">' + A.players.map(function (u) {
        return '<button type="button" class="row row-btn" data-act="adm.player" data-id="' + esc(u.id) + '">' + av(u) + '<span class="row-main"><span class="row-title">' + esc(u.name) + '</span><span class="row-sub">' + esc(ago(u.lastSeen)) + (u.pinState ? ' \u00b7 ' + esc(t(u.pinState === 'temp' ? 'adm.pinTemp' : 'adm.pinOwn')) : '') + '</span></span>' + (u.blocked ? '<span class="chip chip-bad">' + esc(t('adm.blocked')) + '</span>' : u.role === 'admin' ? '<span class="chip">' + esc(t('adm.admin')) + '</span>' : (u.online ? '<span class="chip chip-ok">' + esc(t('chat.online')) + '</span>' : '')) + '</button>'; }).join('') + '</div>';
    }
    if (A.tab === 'games') {
      if (!A.settings) return '<p class="fine center">' + t('solo.loading') + '</p>';
      return '<p class="adm-note">' + esc(t('adm.gamesNote')) + '</p><div class="group">' + GAMES.map(function (g) { return '<label class="row adm-switch"><span class="row-title">' + esc(t('game.name.' + g)) + '</span><input type="checkbox" data-g="' + g + '"' + (A.settings.games[g] ? ' checked' : '') + '></label>'; }).join('') + '</div>';
    }
    if (A.tab === 'matches') {
      if (!A.games) return '<p class="fine center">' + t('solo.loading') + '</p>';
      if (!A.games.length) return '<div class="empty"><p>' + esc(t('home.empty')) + '</p></div>';
      return '<div class="group">' + A.games.map(function (g) { var live = g.status === 'active' || g.status === 'pending'; return '<div class="row"><div class="row-main"><div class="row-title">' + esc(t('game.name.' + (g.type || 'chess'))) + ' · ' + esc(nameOf(g.w)) + ' – ' + esc(nameOf(g.b)) + '</div><div class="row-sub">' + esc(t('adm.status.' + g.status)) + (g.reason ? ' · ' + esc(t('reason.' + g.reason)) : '') + ' · ' + g.ply + '</div></div>' + (live ? '<button type="button" class="btn btn-ghost btn-sm" data-act="adm.close" data-id="' + esc(g.id) + '">' + esc(t('adm.close')) + '</button>' : '') + '</div>'; }).join('') + '</div>';
    }
    var st = A.settings; if (!st) return '<p class="fine center">' + t('solo.loading') + '</p>';
    var so = st.solo;
    return '<div class="adm-form"><label>' + esc(t('adm.announcement')) + '<textarea class="cin-select" id="s-ann" maxlength="300">' + esc(st.announcement) + '</textarea></label><p class="adm-note">' + esc(t('adm.announcementNote')) + '</p>' +
      '<h3 class="rank-mode">' + esc(t('chat.title')) + '</h3><label class="adm-switch group"><span>' + esc(t('adm.chatOn')) + '</span><input type="checkbox" id="s-chat" ' + (st.chat.enabled ? 'checked' : '') + '></label><label class="adm-switch group"><span>' + esc(t('adm.chatPhotos')) + '</span><input type="checkbox" id="s-photos" ' + (st.chat.photos !== false ? 'checked' : '') + '></label><div class="adm-grid">' + field(t('adm.chatEdit'), 's-cedit', st.chat.edit, 'type="number" min="1" max="1440" inputmode="numeric"') + field(t('adm.chatDel'), 's-cdel', st.chat.del, 'type="number" min="1" max="720" inputmode="numeric"') + '</div><div class="adm-grid">' + field(t('adm.chatMax'), 's-cmax', st.chat.max, 'type="number" min="20" max="2000" inputmode="numeric"') + field(t('adm.chatRate'), 's-crate', st.chat.perMin, 'type="number" min="1" max="120" inputmode="numeric"') + '</div>' +
      '<h3 class="rank-mode">' + esc(t('game.name.tetris')) + '</h3><div class="adm-grid">' + field(t('adm.tStart'), 's-tstart', so.tetris.startLevel, 'type="number" min="1" max="15" inputmode="numeric"') + field(t('adm.tMax'), 's-tmax', so.tetris.maxLevel, 'type="number" min="1" max="30" inputmode="numeric"') + field(t('adm.tLines'), 's-tlines', so.tetris.linesPerLevel, 'type="number" min="3" max="30" inputmode="numeric"') + '</div>' +
      '<h3 class="rank-mode">' + esc(t('game.name.snake')) + '</h3><div class="adm-grid">' + field(t('adm.sSpeed'), 's-sspeed', so.snake.speed, 'type="number" min="1" max="3" inputmode="numeric"') + '</div>' +
      '<h3 class="rank-mode">' + esc(t('game.name.sudoku')) + ' · ' + esc(t('adm.sdHints')) + '</h3><div class="adm-grid">' + ['easy', 'medium', 'hard', 'expert'].map(function (d) { return field(t('solo.mode.sudoku.' + d), 's-sd-' + d, so.sudoku[d], 'type="number" min="17" max="60" inputmode="numeric"'); }).join('') + '</div>' +
      '<h3 class="rank-mode">' + esc(t('game.name.solitaire')) + '</h3><div class="adm-grid">' + field(t('adm.slDraw'), 's-sl', so.solitaire.draw, 'type="number" min="1" max="3" step="2" inputmode="numeric"') + '</div>' +
      '<button type="button" class="btn btn-primary btn-block mt" data-act="adm.saveSettings">' + esc(t('adm.save')) + '</button>' +
      '<h3 class="rank-mode">' + esc(t('adm.scores')) + '</h3><div class="group"><button type="button" class="row row-btn danger" data-act="adm.resetScores" data-g=""><span class="row-main"><span class="row-title">' + esc(t('adm.resetAll')) + '</span></span></button>' + ['snake', 'tetris', 'sudoku', 'solitaire'].map(function (g) { return '<button type="button" class="row row-btn danger" data-act="adm.resetScores" data-g="' + g + '"><span class="row-main"><span class="row-title">' + esc(t('adm.resetOne', { g: t('game.name.' + g) })) + '</span></span></button>'; }).join('') + '</div></div>';
  }
  function paint() { var el = document.getElementById('adm-body'); if (el) el.innerHTML = body(); var tb = document.getElementById('adm-tabs'); if (tb) tb.innerHTML = tabsHtml(); }
  async function loadTab() {
    try {
      if (A.tab === 'overview') A.stats = await S().admin.stats();
      else if (A.tab === 'players') A.players = await S().admin.players();
      else if (A.tab === 'games' || A.tab === 'settings') { A.settings = await S().admin.settings(); if (!A.players) A.players = await S().admin.players(); }
      else if (A.tab === 'matches') { A.players = await S().admin.players(); A.games = await S().admin.games(); }
    } catch (e) { MAT.ui.toast(errMsg(e)); }
    paint();
  }
  MAT.routes.admin = {
    html: function () {
      var h = '<header class="topbar"><a class="icon-btn" href="#/profile" aria-label="' + t('common.back') + '">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(t('admin.title')) + '</h1><span class="icon-btn-sp"></span></header>';
      if (!isAdmin()) return h + '<div class="empty"><p>' + esc(t('adm.noAccess')) + '</p></div>';
      return h + '<div id="adm-tabs">' + tabsHtml() + '</div><div id="adm-body">' + body() + '</div>';
    },
    mount: function () { if (isAdmin()) loadTab(); }, update: function () {}
  };
  MAT.act['adm.tab'] = function (el) { A.tab = el.getAttribute('data-v'); paint(); loadTab(); };
  MAT.act['adm.addPlayer'] = function () {
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('adm.addPlayer')) + '</h2><div class="adm-form">' + field(t('adm.name'), 'n-name', '', 'maxlength="30" autocomplete="off"') + field(t('adm.pin'), 'n-pin', '', 'type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"') + '<label class="adm-switch group"><span>' + esc(t('adm.makeAdmin')) + '</span><input type="checkbox" id="n-admin"></label><button type="button" class="btn btn-primary btn-block" id="n-save">' + esc(t('adm.add')) + '</button></div>');
    sh.querySelector('#n-save').onclick = async function () {
      var n = sh.querySelector('#n-name').value.trim(), p = sh.querySelector('#n-pin').value; if (!n || !/^\d{4}$/.test(p)) { MAT.ui.toast(t('adm.fill')); return; }
      this.disabled = true; try { await S().admin.addUser(n, p, sh.querySelector('#n-admin').checked ? 'admin' : 'player'); MAT.ui.closeSheet(true); MAT.ui.toast(t('adm.added')); A.players = null; loadTab(); } catch (e) { this.disabled = false; MAT.ui.toast(errMsg(e)); }
    };
  };
  function showCode(u, pin) {
    var text = t('adm.codeText', { pin: pin });
    var sh = MAT.ui.sheet('<h2 class="sheet-title center">' + esc(t('adm.codeIs', { name: u.name })) + '</h2><div class="code-big" aria-label="' + esc(pin.split('').join(' ')) + '">' + pin.split('').map(function (d) { return '<b>' + esc(d) + '</b>'; }).join('') + '</div><p class="sheet-text center">' + esc(t('adm.codeNote', { name: u.name })) + '</p>' +
      '<div class="btn-stack"><button type="button" class="btn btn-primary" id="cd-share">' + esc(t('adm.codeShare')) + '</button><button type="button" class="btn btn-ghost" id="cd-copy">' + esc(t('adm.codeCopy')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>');
    function copy() { try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { MAT.ui.toast(t('adm.codeCopied')); }, function () { MAT.ui.toast(t('err.generic')); }); return; } } catch (e) {} MAT.ui.toast(t('err.generic')); }
    sh.querySelector('#cd-copy').onclick = copy;
    sh.querySelector('#cd-share').onclick = function () { if (navigator.share) navigator.share({ text: text }).catch(function () {}); else copy(); };
  }
  MAT.act['adm.player'] = function (el) {
    var u = (A.players || []).filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!u) return;
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(u.name) + '</h2><p class="sheet-text">' + esc(ago(u.lastSeen)) + '</p><div class="adm-form">' + field(t('adm.name'), 'u-name', u.name, 'maxlength="30"') + '<div class="adm-grid">' + field(t('adm.newPin'), 'u-pin', '', 'type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••"') + '</div>' +
      '<label class="adm-switch group"><span>' + esc(t('adm.admin')) + '</span><input type="checkbox" id="u-admin"' + (u.role === 'admin' ? ' checked' : '') + '></label><label class="adm-switch group"><span>' + esc(t('adm.blocked')) + '</span><input type="checkbox" id="u-block"' + (u.blocked ? ' checked' : '') + '></label><p class="adm-note">' + esc(t('adm.blockNote')) + '</p>' +
      '<button type="button" class="btn btn-primary btn-block" id="u-save">' + esc(t('adm.save')) + '</button><button type="button" class="btn btn-ghost btn-block" id="u-unlock">' + esc(t('adm.unlock')) + '</button><button type="button" class="btn btn-ghost btn-block" id="u-newcode">' + esc(t('adm.newCode')) + '</button></div>');
    function q(i) { return sh.querySelector(i); }
    q('#u-save').onclick = async function () {
      var f = {}, nm = q('#u-name').value.trim(), pin = q('#u-pin').value;
      if (nm !== u.name) f.name = nm; if (pin) { if (!/^\d{4}$/.test(pin)) { MAT.ui.toast(t('adm.pin4')); return; } f.pin = pin; }
      if (q('#u-admin').checked !== (u.role === 'admin')) f.role = q('#u-admin').checked ? 'admin' : 'player'; if (q('#u-block').checked !== !!u.blocked) f.blocked = q('#u-block').checked;
      if (!Object.keys(f).length) { MAT.ui.closeSheet(true); return; }
      this.disabled = true; try { await S().admin.updatePlayer(u.id, f); MAT.ui.closeSheet(true); MAT.ui.toast(t('adm.saved')); A.players = null; loadTab(); } catch (e) { this.disabled = false; MAT.ui.toast(errMsg(e)); }
    };
    /* een nieuwe, willekeurige code maken (bijvoorbeeld als iemand zijn code vergeten is) en die laten zien om door te sturen */
    q('#u-newcode').onclick = async function () {
      MAT.ui.closeSheet(true); await MAT.util.sleep(260);
      var ok = await MAT.ui.confirmDlg({ title: t('adm.newCode'), text: t('adm.newCodeQ', { name: u.name }), ok: t('adm.newCodeOk'), danger: true });
      if (!ok) return;
      try { var r = await S().admin.resetPin(u.id); A.players = null; loadTab(); showCode(u, r.pin); } catch (e) { MAT.ui.toast(errMsg(e)); }
    };
    q('#u-unlock').onclick = async function () { try { await S().admin.updatePlayer(u.id, { unlock: true }); MAT.ui.closeSheet(true); MAT.ui.toast(t('adm.saved')); } catch (e) { MAT.ui.toast(errMsg(e)); } };
  };
  MAT.act['adm.close'] = async function (el) {
    if (!(await MAT.ui.confirmDlg({ title: t('adm.close'), text: t('adm.closeQ'), ok: t('adm.close'), danger: true }))) return;
    try { await S().admin.closeGame(el.getAttribute('data-id')); MAT.ui.toast(t('adm.saved')); A.games = await S().admin.games(); paint(); } catch (e) { MAT.ui.toast(errMsg(e)); }
  };
  async function saveSettings(patch) { try { A.settings = await S().admin.saveSettings(patch); MAT.ui.toast(t('adm.saved')); paint(); } catch (e) { MAT.ui.toast(errMsg(e)); } }
  document.addEventListener('change', function (e) { var c = e.target; if (c && c.matches && c.matches('#adm-body input[data-g]') && A.settings) { var g = {}; g[c.getAttribute('data-g')] = c.checked; saveSettings({ games: g }); } });
  MAT.act['adm.saveSettings'] = function () {
    function v(id) { var e = document.getElementById(id); return e ? e.value : ''; }
    saveSettings({ announcement: v('s-ann'), chat: { enabled: document.getElementById('s-chat').checked, photos: document.getElementById('s-photos').checked, edit: v('s-cedit'), del: v('s-cdel'), max: v('s-cmax'), perMin: v('s-crate') },
      solo: { tetris: { startLevel: v('s-tstart'), maxLevel: v('s-tmax'), linesPerLevel: v('s-tlines') }, snake: { speed: v('s-sspeed') }, sudoku: { easy: v('s-sd-easy'), medium: v('s-sd-medium'), hard: v('s-sd-hard'), expert: v('s-sd-expert') }, solitaire: { draw: v('s-sl') } } });
  };
  MAT.act['adm.purge'] = function () {
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('adm.purge')) + '</h2><p class="sheet-text">' + esc(t('adm.purgeText')) + '</p>' + field(t('adm.purgeDays'), 'p-days', 90, 'type="number" min="0" max="3650" inputmode="numeric"') + '<div class="btn-stack"><button type="button" class="btn btn-danger" id="p-go">' + esc(t('adm.purgeGo')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>');
    sh.querySelector('#p-go').onclick = async function () { this.disabled = true; try { var r = await S().admin.purgePhotos(parseInt(sh.querySelector('#p-days').value, 10) || 0); MAT.ui.closeSheet(true); MAT.ui.toast(t('adm.purged', { n: r.removed })); A.stats = null; loadTab(); } catch (e) { this.disabled = false; MAT.ui.toast(errMsg(e)); } };
  };
  MAT.act['adm.resetScores'] = async function (el) {
    var g = el.getAttribute('data-g'); if (!(await MAT.ui.confirmDlg({ title: t('adm.resetTitle'), text: t('adm.resetQ'), ok: t('common.delete'), danger: true }))) return;
    try { await S().admin.resetScores(g); MAT.ui.toast(t('adm.saved')); } catch (e) { MAT.ui.toast(errMsg(e)); }
  };
})();
