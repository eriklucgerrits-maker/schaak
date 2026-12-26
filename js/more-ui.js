(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; }, GM = function () { return MAT.games; };
  var COLS = 'ABCDEFGHIJ';
  var P = {
    connect4: '<rect x="3.5" y="4" width="17" height="14" rx="2.6"/><circle cx="8" cy="9" r="1.5"/><circle cx="12" cy="9" r="1.5"/><circle cx="16" cy="9" r="1.5"/><circle cx="8" cy="13.4" r="1.5"/><circle cx="12" cy="13.4" r="1.5" fill="currentColor"/><circle cx="16" cy="13.4" r="1.5"/><path d="M7 20.5h10"/>',
    tictactoe: '<path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/><path d="M4.6 4.6l3 3M7.6 4.6l-3 3"/><circle cx="12" cy="12" r="1.7"/>',
    battleship: '<path d="M3 14.5h18l-2.6 4.5H5.6z"/><path d="M7.5 14.5v-4h7v4M10.5 10.5V7h3.2M12.8 7V4.6"/><path d="M3 21.2c1.5 0 1.5-.9 3-.9s1.5.9 3 .9 1.5-.9 3-.9 1.5.9 3 .9 1.5-.9 3-.9 1.5.9 3 .9" stroke-width="1.4"/>',
    wordoku: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/><path d="M5.5 12h2M10.9 12h2.2M16.5 12h2" stroke-width="2.3"/>'
  };
  function icon(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>'; }
  function av(u, cls) {
    var ph = u && u.avatarData, on = u && u.online ? 'av-online ' : '';
    if (ph) return '<span class="av av-photo ' + on + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    if (u && u.id === 'cpu') return '<span class="av av-cpu ' + (cls || '') + '">' + MAT.icon('chip') + '</span>';
    return '<span class="av ' + on + (cls || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  function errMsg(e) { var k = 'err.' + (e && e.code), m = t(k); return m === k ? t('err.generic') : m; }
  function put(el, html) { if (!el || el.__h === html) return false; el.__h = html; el.innerHTML = html; return true; }
  function cl(a) { return a.filter(function (x) { return !!x; }).join(' '); }

  var G = null;
  function myC(d, me) { return d.w === me ? 'w' : d.b === me ? 'b' : null; }
  function oppOf(d, me) { return d.w === me ? d.b : d.w; }
  function load() {
    var d = S().games.get(G.id), me = S().me();
    if (!d || !d.pos || !me) return false;
    G.doc = d; G.me = me.id; G.mc = myC(d, me.id); G.oppId = oppOf(d, me.id); G.opp = S().user(G.oppId);
    return !!G.opp;
  }
  function oppName() { return G.oppId === 'cpu' ? t('common.computer') : G.opp.name; }
  function colorName(type, c) {
    if (type === 'connect4') return t('mg.color.c4.' + c);
    if (type === 'tictactoe') return t('mg.color.ttt.' + c);
    return '';
  }
  function shell(type, def) {
    return '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + esc(t('common.back')) + '">' + MAT.icon('back') + '</a><h1 class="tb-title" id="g-title"></h1><span class="tb-right"><button type="button" class="icon-btn" data-act="mg.more" aria-label="' + esc(t('common.more')) + '">' + MAT.icon('more') + '</button></span></header>' +
      '<div class="game-layout game-' + type + ' mg"><div class="game-main">' + def.skeleton() + '</div><aside class="game-side"><section class="game-chat" id="g-chat" hidden></section></aside></div>';
  }
  function playerRow(u, color, isMe) {
    var d = G.doc, def = G.def, active = d.status === 'active' && def.turnOf(d) === color && !def.waiting(d), sub = u.id === 'cpu' ? t('lvl.' + (d.level || 1)) : '';
    return av(u, active ? 'av-turn' : '') + '<div class="pr-main"><div class="pr-name">' + esc(isMe ? t('common.you') : u.name) + ' <span class="pr-rating">' + esc(sub) + '</span></div><div class="pr-cap">' + def.caption(color) + '</div></div>' + (active ? '<span class="turn-dot" aria-hidden="true"></span>' : '');
  }
  function overTitle() {
    var d = G.doc;
    if (d.result === '1/2-1/2') return t('over.draw');
    return (d.result === '1-0') === (G.mc === 'w') ? t('over.win') : t('over.loss', { name: oppName() });
  }
  function baseStatus() {
    var d = G.doc;
    if (d.status === 'pending') return d.challenger === G.me ? esc(t('mg.wait.accept', { name: G.opp.name })) : esc(t('home.invitedYou', { name: G.opp.name }));
    if (d.status === 'declined') return esc(t('err.not_active'));
    if (d.status === 'finished') return esc(overTitle() + ' \u00b7 ' + t('reason.' + d.reason));
    return null;
  }
  function baseActions() {
    var d = G.doc;
    if (d.status === 'pending') return d.challenger === G.me ? '<button type="button" class="btn btn-ghost" data-act="mg.respond" data-a="0">' + esc(t('home.withdraw')) + '</button>' : '<button type="button" class="btn btn-primary" data-act="mg.respond" data-a="1">' + esc(t('home.accept')) + '</button><button type="button" class="btn btn-ghost" data-act="mg.respond" data-a="0">' + esc(t('home.decline')) + '</button>';
    if (d.status === 'finished') return '<button type="button" class="btn btn-primary" data-act="mg.rematch">' + esc(t('over.rematch')) + '</button><a class="btn btn-ghost" href="#/home">' + esc(t('over.home')) + '</a>';
    return null;
  }
  function paint() {
    var d = G.doc, root = G.root, top = G.mc === 'b' ? 'w' : 'b', st = baseStatus(), ac = baseActions(), ttl = t('game.name.' + d.type), who = G.oppId === 'cpu' ? t('common.computer') + ' ' + t('lvl.' + (d.level || 1)) : G.opp.name;
    root.querySelector('#g-title').textContent = (ttl + ' \u00b7 ' + who).length <= 24 ? ttl + ' \u00b7 ' + who : ttl;
    put(root.querySelector('#g-opp'), playerRow(G.opp, top, false));
    put(root.querySelector('#g-me'), playerRow(S().user(G.me), G.mc || 'w', true));
    G.def.paint(st === null, st, ac);
  }
  function afterRefresh() {
    var d = G.doc;
    if (d.status === 'finished') {
      var k = 'mat.seen.' + d.id, seen = false;
      try { seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) {}
      if (!seen && !G.busy) setTimeout(showOver, G.def.overDelay || 350);
    }
    if (G.def.after) G.def.after();
  }
  function refresh() { if (!G || !load()) { MAT.go('home'); return; } G.def.onData(); paint(); afterRefresh(); }
  function showOver() {
    if (!G) return;
    var d = G.doc, win = d.result !== '1/2-1/2' && (d.result === '1-0') === (G.mc === 'w');
    MAT.ui.sheet('<div class="over"><div class="over-mark ' + (d.result === '1/2-1/2' ? 'is-draw' : win ? 'is-win' : 'is-loss') + '">' + MAT.icon(d.result === '1/2-1/2' ? 'half' : 'crown') + '</div><h2 class="sheet-title center">' + esc(overTitle()) + '</h2><p class="sheet-text center">' + esc(t('reason.' + d.reason)) + '</p><div class="btn-stack"><button type="button" class="btn btn-primary" data-act="mg.rematch">' + esc(t('over.rematch')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('over.view')) + '</button></div></div>');
  }
  async function submit(mv, asCpu) {
    if (!G || G.busy) return null;
    var id = G.id, res = null; G.busy = true;
    try { res = await S().moves.submit(id, mv, G.doc.ply, !!asCpu); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (G && G.id === id) { G.busy = false; if (res && G.def.afterSubmit) G.def.afterSubmit(res); refresh(); }
    return res;
  }
  function scheduleCpu() {
    var d = G.doc, def = G.def;
    if (!def.cpuBest || G.oppId !== 'cpu' || d.status !== 'active' || G.busy || def.turnOf(d) === G.mc || G.cpuT) return;
    G.cpuT = setTimeout(async function () {
      G.cpuT = 0; if (!G) return;
      var cur = G.doc, mv = null;
      try { mv = def.cpuBest(cur); } catch (e) { console.error(e); }
      if (mv !== null && mv !== undefined && cur.status === 'active') await submit(String(mv), true);
    }, def.cpuDelay || 650);
  }
  var PTR = ['pointerdown', 'pointerover', 'pointerup', 'pointercancel', 'pointerout'];
  function mkRoute(type, def) {
    return {
      html: function () { return shell(type, def); },
      mount: function (root, r) {
        G = { type: type, def: def, id: r.id, root: root, doc: null, busy: false, cpuT: 0, x: {} };
        if (!load()) { MAT.go('home'); return; }
        def.enter(); root.addEventListener('click', onBoardClick); PTR.forEach(function (ev) { root.addEventListener(ev, onBoardPointer); });
        def.onData(); paint(); afterRefresh();
        if (MAT.chat && MAT.chat.mountInline && G && G.oppId !== 'cpu') { var cb = root.querySelector('#g-chat'); if (cb) MAT.chat.mountInline(cb, G.oppId); }
      },
      update: function () { if (!G || G.busy) return; refresh(); },
      leave: function () { if (MAT.chat && MAT.chat.destroyInline) MAT.chat.destroyInline(); if (G) { clearTimeout(G.cpuT); if (G.root) { G.root.removeEventListener('click', onBoardClick); PTR.forEach(function (ev) { G.root.removeEventListener(ev, onBoardPointer); }); } if (G.def.leave) G.def.leave(); } G = null; }
    };
  }
  function onBoardClick(e) { if (G && G.def.click) G.def.click(e); }
  function onBoardPointer(e) { if (G && G.def.pointer) G.def.pointer(e); }

  MAT.act['mg.respond'] = async function (el) {
    var yes = el.getAttribute('data-a') === '1';
    try { await S().games.respond(G.id, yes); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (yes) { if (G) refresh(); } else MAT.go('home');
  };
  MAT.act['mg.more'] = function () {
    if (!G) return;
    var d = G.doc, act = d && d.status === 'active', cpu = G.oppId === 'cpu', canEnd = cpu && S().games && typeof S().games.end === 'function';
    MAT.ui.sheet('<div class="menu"><button type="button" class="menu-item" data-act="mg.rules">' + MAT.icon('info') + '<span>' + esc(t('mg.more.rules')) + '</span></button>' +
      (cpu ? '' : '<button type="button" class="menu-item" data-act="pick.game" data-opp="' + esc(G.oppId) + '">' + MAT.icon('swords') + '<span>' + esc(t('game.otherWith', { name: G.opp.name })) + '</span></button>') + '</div>' +
      (act ? '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-act="mg.resign">' + MAT.icon('flag') + '<span>' + esc(t(canEnd ? 'bev.more.end' : 'game.resign')) + '</span></button></div>' : '') +
      '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
  };
  MAT.act['mg.rules'] = function () {
    if (!G) return; var ty = G.type;
    MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('game.name.' + ty)) + '</h2><p class="sheet-text mg-rules">' + esc(t('mg.rules.' + ty)) + '</p><button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('mg.rules.close')) + '</button>');
  };
  MAT.act['mg.resign'] = async function () {
    if (!G) return; MAT.ui.closeSheet(true); await MAT.util.sleep(240);
    var cpu = G.oppId === 'cpu', useEnd = cpu && S().games && typeof S().games.end === 'function', id = G.id;
    if (!(await MAT.ui.confirmDlg({ title: t(useEnd ? 'bev.more.end' : 'game.resign'), text: t('game.resignQ'), ok: t(useEnd ? 'bev.more.end' : 'game.resign'), danger: true }))) return;
    try { if (useEnd) await S().games.end(id); else await S().games.resign(id); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (G) refresh();
  };
  MAT.act['mg.rematch'] = async function () {
    if (!G) return; MAT.ui.closeSheet(true);
    var opp = G.oppId, col = G.mc === 'w' ? 'b' : 'w', lvl = G.doc.level, ty = G.doc.type;
    try { var g = await S().games.challenge(opp, col, lvl, ty); if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('new.sent')); MAT.go('home'); } }
    catch (e) { if (e.code === 'pair_busy') MAT.go('game/' + e.gameId); else MAT.ui.toast(errMsg(e)); }
  };

  /* ---------- VIER OP EEN RIJ ---------- */
  var C4 = { W: 7, H: 6 };
  function c4Defs() {
    return '<defs>' +
      '<radialGradient id="c4r" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ff9a9a"/><stop offset=".45" stop-color="#ee3d49"/><stop offset="1" stop-color="#a3121f"/></radialGradient>' +
      '<radialGradient id="c4y" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#c98d00"/></radialGradient>' +
      '<linearGradient id="c4b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--c4-1)"/><stop offset="1" style="stop-color:var(--c4-2)"/></linearGradient></defs>';
  }
  function c4Plate() {
    var d = 'M3.2 0H66.8a3.2 3.2 0 0 1 3.2 3.2V56.8a3.2 3.2 0 0 1-3.2 3.2H3.2A3.2 3.2 0 0 1 0 56.8V3.2A3.2 3.2 0 0 1 3.2 0Z', r, c, cx, cy;
    for (r = 0; r < C4.H; r++) for (c = 0; c < C4.W; c++) { cx = c * 10 + 5; cy = r * 10 + 5; d += 'M' + (cx + 4.2) + ' ' + cy + 'a4.2 4.2 0 1 0 -8.4 0a4.2 4.2 0 1 0 8.4 0Z'; }
    return d;
  }
  function c4Board(d, newCells) {
    var s = d.pos.s, last = d.last && typeof d.last.cell === 'number' ? d.last.cell : -1, win = d.status === 'finished' && d.last && d.last.line ? d.last.line : [], i, r, c, ch, h, cx, cy, mine = G.mc, turn = d.status === 'active' && d.pos.t === mine && !G.busy, full, n;
    h = '<svg class="c4-svg" viewBox="0 0 70 60" role="img" aria-label="' + esc(t('mg.c4.board')) + '">' + c4Defs() + '<rect class="c4-back" width="70" height="60" rx="4"/>';
    for (i = 0; i < 42; i++) {
      ch = s.charAt(i); if (ch === '.') continue;
      r = (i / 7) | 0; c = i % 7; cx = c * 10 + 5; cy = r * 10 + 5;
      h += '<g class="c4-d' + (newCells[i] ? ' new' : '') + (win.indexOf(i) >= 0 ? ' win' : '') + '"' + (newCells[i] ? ' style="--dy:-' + ((r + 1) * 10 + 4) + 'px"' : '') + '><circle cx="' + cx + '" cy="' + cy + '" r="4.3" fill="url(#c4' + (ch === 'w' ? 'r' : 'y') + ')"/><circle cx="' + cx + '" cy="' + cy + '" r="2.7" class="c4-in"/>' + (i === last && d.status === 'active' ? '<circle cx="' + cx + '" cy="' + cy + '" r="1.1" class="c4-last"/>' : '') + '</g>';
    }
    h += '<path class="c4-plate" fill-rule="evenodd" d="' + c4Plate() + '"/>';
    if (win.length >= 4) h += '<polyline class="c4-line" points="' + win.map(function (x) { return ((x % 7) * 10 + 5) + ',' + (((x / 7) | 0) * 10 + 5); }).join(' ') + '"/>';
    h += '</svg><div class="c4-cols' + (turn ? ' on' : '') + '">';
    for (c = 0; c < C4.W; c++) {
      full = s.charAt(c) !== '.'; n = c + 1;
      h += '<button type="button" class="c4-col" data-c="' + c + '"' + (full ? ' data-full="1"' : '') + ' aria-label="' + esc(t(full ? 'mg.c4.colFull' : 'mg.c4.col', { n: n })) + '"><i class="c4-ghost c4-g' + mine + '"></i></button>';
    }
    return h + '</div>';
  }
  var c4Def = {
    skeleton: function () { return '<div class="player-row" id="g-opp"></div><div class="c4" id="mg-board"></div><div class="player-row" id="g-me"></div><p class="g-status" id="g-status" aria-live="polite"></p><div class="g-actions" id="g-actions"></div>'; },
    turnOf: function (d) { return d.pos.t; }, waiting: function () { return false; },
    caption: function (c) { var n = (G.doc.pos.s.match(c === 'w' ? /w/g : /b/g) || []).length; return '<i class="c4-pip c4-' + c + '"></i>' + esc(t(c === 'w' ? 'mg.mark.red' : 'mg.mark.yellow') + ' \u00b7 ' + t('mg.pieces', { n: n })); },
    enter: function () { G.x.prev = G.doc.pos.s; G.x.news = {}; G.x.sig = G.doc.ply + ':' + G.doc.pos.s; },
    onData: function () {
      var d = G.doc, sig = d.ply + ':' + d.pos.s, i, nw = {};
      if (sig !== G.x.sig) { for (i = 0; i < 42; i++) if (d.pos.s.charAt(i) !== '.' && G.x.prev.charAt(i) === '.') nw[i] = 1; G.x.news = nw; G.x.prev = d.pos.s; G.x.sig = sig; }
    },
    paint: function (active, st, ac) {
      var d = G.doc, root = G.root, mine = d.status === 'active' && d.pos.t === G.mc, s = st;
      if (active) s = esc(mine ? t('game.yourTurn') : (G.oppId === 'cpu' ? t('game.thinking') : t('game.waitFor', { name: G.opp.name }))) + (mine ? '<span class="st-sub">' + esc(t('mg.c4.hint')) + '</span>' : '');
      put(root.querySelector('#mg-board'), c4Board(d, G.x.news));
      put(root.querySelector('#g-status'), s); put(root.querySelector('#g-actions'), active ? '' : (ac || ''));
    },
    click: function (e) {
      var b = e.target.closest ? e.target.closest('.c4-col') : null; if (!b || !G) return;
      var d = G.doc, c = parseInt(b.getAttribute('data-c'), 10);
      if (G.busy || d.status !== 'active' || !G.mc) return;
      if (d.pos.t !== G.mc) { MAT.ui.toast(t('game.notYourTurn', { name: oppName() })); return; }
      if (b.getAttribute('data-full')) { MAT.ui.toast(t('mg.c4.colFull', { n: c + 1 })); return; }
      submit(String(c), false);
    },
    pointer: function (e) {
      var b = e.target.closest ? e.target.closest('.c4-col') : null, all, i, off = e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'pointerout'; if (!G) return;
      all = G.root.querySelectorAll('.c4-col'); for (i = 0; i < all.length; i++) all[i].classList.toggle('pre', !off && !!b && all[i] === b);
    },
    cpuBest: function (d) { return GM().c4.best(d.pos, d.level || 1); },
    cpuDelay: 600, after: function () { scheduleCpu(); }, overDelay: 700
  };

  /* ---------- BOTER-KAAS-EN-EIEREN ---------- */
  function tttMarks(d, newCells) {
    var s = d.pos.s, last = d.last && typeof d.last.cell === 'number' ? d.last.cell : -1, win = d.status === 'finished' && d.last && d.last.line ? d.last.line : [], h = '', i, r, c, x, y, ch, turn = d.status === 'active' && d.pos.t === G.mc && !G.busy;
    h += '<svg class="ttt-svg" viewBox="0 0 30 30" role="img" aria-label="' + esc(t('mg.ttt.board')) + '"><path class="ttt-grid" d="M10 2.5v25M20 2.5v25M2.5 10h25M2.5 20h25"/>';
    for (i = 0; i < 9; i++) {
      ch = s.charAt(i); if (ch === '.') continue;
      r = (i / 3) | 0; c = i % 3; x = c * 10 + 5; y = r * 10 + 5;
      if (ch === 'w') h += '<g class="ttt-x' + (newCells[i] ? ' new' : '') + (win.indexOf(i) >= 0 ? ' win' : '') + '"><path pathLength="1" d="M' + (x - 2.7) + ' ' + (y - 2.7) + 'L' + (x + 2.7) + ' ' + (y + 2.7) + '"/><path pathLength="1" class="b" d="M' + (x + 2.7) + ' ' + (y - 2.7) + 'L' + (x - 2.7) + ' ' + (y + 2.7) + '"/></g>';
      else h += '<g class="ttt-o' + (newCells[i] ? ' new' : '') + (win.indexOf(i) >= 0 ? ' win' : '') + '"><circle pathLength="1" cx="' + x + '" cy="' + y + '" r="3.1"/></g>';
    }
    if (win.length === 3) h += '<line class="ttt-line" x1="' + ((win[0] % 3) * 10 + 5) + '" y1="' + (((win[0] / 3) | 0) * 10 + 5) + '" x2="' + ((win[2] % 3) * 10 + 5) + '" y2="' + (((win[2] / 3) | 0) * 10 + 5) + '"/>';
    h += '</svg><div class="ttt-cells' + (turn ? ' on' : '') + '">';
    for (i = 0; i < 9; i++) h += '<button type="button" class="ttt-c' + (i === last ? ' last' : '') + '" data-c="' + i + '" aria-label="' + esc(t('mg.ttt.cell', { n: i + 1 }) + ': ' + (s.charAt(i) === '.' ? t('mg.ttt.empty') : (s.charAt(i) === 'w' ? 'X' : 'O'))) + '"' + (s.charAt(i) === '.' ? '' : ' data-full="1"') + '></button>';
    return h + '</div>';
  }
  var tttDef = {
    skeleton: function () { return '<div class="player-row" id="g-opp"></div><div class="ttt" id="mg-board"></div><div class="player-row" id="g-me"></div><p class="g-status" id="g-status" aria-live="polite"></p><div class="g-actions" id="g-actions"></div>'; },
    turnOf: function (d) { return d.pos.t; }, waiting: function () { return false; },
    caption: function (c) { return '<b class="ttt-pip ttt-' + c + '">' + (c === 'w' ? 'X' : 'O') + '</b>'; },
    enter: function () { G.x.prev = G.doc.pos.s; G.x.news = {}; G.x.sig = G.doc.ply + ':' + G.doc.pos.s; },
    onData: function () {
      var d = G.doc, sig = d.ply + ':' + d.pos.s, i, nw = {};
      if (sig !== G.x.sig) { for (i = 0; i < 9; i++) if (d.pos.s.charAt(i) !== '.' && G.x.prev.charAt(i) === '.') nw[i] = 1; G.x.news = nw; G.x.prev = d.pos.s; G.x.sig = sig; }
    },
    paint: function (active, st, ac) {
      var d = G.doc, root = G.root, mine = d.status === 'active' && d.pos.t === G.mc, s = st;
      if (active) s = esc(mine ? t('game.yourTurn') : (G.oppId === 'cpu' ? t('game.thinking') : t('game.waitFor', { name: G.opp.name }))) + (mine ? '<span class="st-sub">' + esc(t('mg.ttt.hint')) + '</span>' : '');
      put(root.querySelector('#mg-board'), tttMarks(d, G.x.news));
      put(root.querySelector('#g-status'), s); put(root.querySelector('#g-actions'), active ? '' : (ac || ''));
    },
    click: function (e) {
      var b = e.target.closest ? e.target.closest('.ttt-c') : null; if (!b || !G) return;
      var d = G.doc, c = parseInt(b.getAttribute('data-c'), 10);
      if (G.busy || d.status !== 'active' || !G.mc) return;
      if (d.pos.t !== G.mc) { MAT.ui.toast(t('game.notYourTurn', { name: oppName() })); return; }
      if (b.getAttribute('data-full')) return;
      submit(String(c), false);
    },
    cpuBest: function (d) { return GM().ttt.best(d.pos, d.level || 1); },
    cpuDelay: 560, after: function () { scheduleCpu(); }, overDelay: 700
  };

  /* ---------- ZEESLAG ---------- */
  function fleetLens() { return GM().bs.FLEET; }
  function coord(n) { return COLS.charAt(n % 10) + (((n / 10) | 0) + 1); }
  function shipCells(cell, dir, len) {
    var r = (cell / 10) | 0, c = cell % 10, out = [], k;
    if (dir === 'h' ? c + len > 10 : r + len > 10) return null;
    for (k = 0; k < len; k++) out.push(dir === 'h' ? cell + k : cell + 10 * k);
    return out;
  }
  function dirOf(cells) { return cells.length > 1 && cells[1] - cells[0] === 1 ? 'h' : 'v'; }
  function shipMap(ships) {
    var m = {}, i, k, d;
    for (i = 0; i < ships.length; i++) { d = dirOf(ships[i]); for (k = 0; k < ships[i].length; k++) m[ships[i][k]] = { i: i, k: k, n: ships[i].length, d: d }; }
    return m;
  }
  function overlaps(ships, skip, cells) {
    var used = {}, i, k;
    for (i = 0; i < ships.length; i++) if (i !== skip) for (k = 0; k < ships[i].length; k++) used[ships[i][k]] = 1;
    for (k = 0; k < cells.length; k++) if (used[cells[k]]) return true;
    return false;
  }
  function movedShip(ships, i, cell, dir) {
    var len = fleetLens()[i], r = (cell / 10) | 0, c = cell % 10, cells;
    if (dir === 'h') c = Math.min(c, 10 - len); else r = Math.min(r, 10 - len);
    cells = shipCells(r * 10 + c, dir, len);
    return cells && !overlaps(ships, i, cells) ? cells : null;
  }
  function turnedShip(ships, i) {
    var cur = ships[i], len = cur.length, dir = dirOf(cur) === 'h' ? 'v' : 'h', k, r0, c0, cells;
    for (k = 0; k < len; k++) {
      r0 = (cur[k] / 10) | 0; c0 = cur[k] % 10;
      if (dir === 'v') r0 -= k; else c0 -= k;
      if (r0 < 0 || c0 < 0) continue;
      cells = shipCells(r0 * 10 + c0, dir, len);
      if (cells && !overlaps(ships, i, cells)) return cells;
    }
    return null;
  }
  function shipsOf(d) { return d.pos.own || G.x.fleet; }
  function cellWord(ch) { return ch === 'o' ? 'miss' : ch === 'x' ? 'hit' : ch === '#' ? 'sunk' : 'unknown'; }
  function leftOf(sunkList) { return fleetLens().length - sunkList.length; }
  function gridHtml(kind, label, fn) {
    var h = '<div class="bs-grid bs-' + kind + '" role="grid" aria-label="' + esc(label) + '"><span class="bs-corner"></span>', r, c, i, o;
    for (c = 0; c < 10; c++) h += '<span class="bs-lb" aria-hidden="true">' + COLS.charAt(c) + '</span>';
    for (r = 0; r < 10; r++) {
      h += '<span class="bs-lb" aria-hidden="true">' + (r + 1) + '</span>';
      for (c = 0; c < 10; c++) { i = r * 10 + c; o = fn(i); h += '<button type="button" class="bs-c ' + o.cls + '" data-c="' + i + '" data-b="' + kind + '" role="gridcell" aria-label="' + esc(o.label) + '"' + (o.dis ? ' tabindex="-1"' : '') + '>' + (o.inner || '') + '</button>'; }
    }
    return h + '</div>';
  }
  function shipClass(m) { return m ? 'ship s-' + m.d + ' ' + (m.k === 0 ? 'st' : (m.k === m.n - 1 ? 'en' : 'mid')) : ''; }
  var MK = { o: '<i class="mk miss"></i>', x: '<i class="mk hit"></i>', '#': '<i class="mk hit"></i>' };
  function ownGrid(d, theirs, newSet) {
    var ships = shipsOf(d), map = shipMap(ships), setup = d.pos.ph === 'setup' && !d.pos.rdy.me, sel = setup ? G.x.sel : -1;
    return gridHtml('own', t('bs.board.own'), function (i) {
      var m = map[i], ch = theirs.charAt(i), cls = [shipClass(m)], lab;
      if (m && sel === m.i) cls.push('sel'); if (ch === 'x' || ch === '#') cls.push('hitc'); if (ch === '#') cls.push('sunkc'); if (newSet[i]) cls.push('new'); if (setup) cls.push('act');
      lab = m ? (ch === 'x' || ch === '#' ? t('bs.cell.shipHit', { c: coord(i) }) : t('bs.cell.ship', { c: coord(i) })) : (ch === 'o' ? t('bs.cell.miss', { c: coord(i) }) : t('bs.cell.water', { c: coord(i) }));
      return { cls: cl(cls), inner: ch === '.' ? '' : MK[ch], label: lab, dis: !setup };
    });
  }
  function targetGrid(d, newSet) {
    var my = d.pos.mine, turn = d.status === 'active' && d.pos.ph === 'play' && d.pos.t === G.mc && !G.busy;
    var sunkShips = d.pos.sunkE.map(function (x) { return x.cells; }), sm = shipMap(sunkShips);
    var all = d.pos.all ? d.pos.all[G.mc === 'w' ? 'b' : 'w'] : null, am = all ? shipMap(all) : {};
    return gridHtml('target', t('bs.board.target'), function (c) {
      var ch = my.charAt(c), cls = [], m = sm[c], r = am[c];
      if (ch === '#' && m) cls.push(shipClass(m), 'sunkc'); else if (!m && r && ch !== 'x') cls.push(shipClass(r), 'rev');
      if (ch === 'x') cls.push('hitc'); if (ch === 'o') cls.push('missc'); if (newSet[c]) cls.push('new');
      if (turn && ch === '.') cls.push('act'); if (G.x.aim === c && turn) cls.push('aim');
      return { cls: cl(cls), inner: (ch === '.' ? '' : MK[ch]) + (G.x.aim === c && turn && ch === '.' ? '<i class="mk aimr"></i>' : ''), label: t('bs.cell.' + cellWord(ch), { c: coord(c) }), dis: !(turn && ch === '.') };
    });
  }
  function fleetChips(lens, sunkIdx) {
    var h = '<div class="bs-fleet" role="list">', i, k, s;
    for (i = 0; i < lens.length; i++) { s = sunkIdx.indexOf(i) >= 0; h += '<span class="bs-chip' + (s ? ' sunk' : '') + '" role="listitem" title="' + esc(t('bs.ship.' + i)) + '">'; for (k = 0; k < lens[i]; k++) h += '<i></i>'; h += '</span>'; }
    return h + '</div>';
  }
  function moveRow(by, str) { return { by: by, c: str.slice(0, -1), r: str.charAt(str.length - 1) }; }
  function shotLog(d, hold) {
    var mv = d.moves || [], n = mv.length, shown = hold ? n - 1 : n, lastBy = d.last ? d.last.by : null, out = '', i, by, row, word;
    if (!shown || !lastBy) return '';
    for (i = Math.max(0, shown - 2); i < shown; i++) {
      by = ((n - 1 - i) % 2 === 0) ? lastBy : (lastBy === 'w' ? 'b' : 'w'); row = moveRow(by, mv[i]); word = t('bs.word.' + (row.r === '#' ? 's' : row.r));
      out = '<span class="bs-lg ' + (by === G.mc ? 'me' : 'op') + ' r-' + (row.r === '#' ? 's' : row.r) + '">' + esc(by === G.mc ? t('bs.log.you', { c: row.c, r: word }) : t('bs.log.them', { name: oppName(), c: row.c, r: word })) + '</span>' + out;
    }
    return '<div class="bs-log">' + out + '</div>';
  }
  function bsSetupHtml() {
    var lens = fleetLens(), i, k, h = '<div class="bs-setup"><p class="bs-setup-t">' + esc(t('bs.setup.title')) + '</p><p class="bs-setup-h">' + esc(t('bs.setup.hint')) + '</p><div class="bs-legend" role="list">';
    for (i = 0; i < lens.length; i++) { h += '<button type="button" class="bs-lg-i' + (G.x.sel === i ? ' on' : '') + '" role="listitem" data-act="bs.pickship" data-i="' + i + '"><span class="bs-chip">'; for (k = 0; k < lens[i]; k++) h += '<i></i>'; h += '</span><span>' + esc(t('bs.ship.' + i)) + '</span></button>'; }
    return h + '</div></div>';
  }
  function bsSig(d) { return d.ply + ':' + d.pos.ph + ':' + d.pos.mine + ':' + d.pos.theirs + ':' + d.pos.rdy.me + d.pos.rdy.opp + ':' + d.status; }
  var bsDef = {
    skeleton: function () {
      return '<div class="player-row" id="g-opp"></div><div class="bs-main" id="mg-board"><div id="bs-info"></div><div class="bs-wrap bs-wrap-t" id="bs-target"></div><div class="bs-wrap bs-wrap-o" id="bs-own"></div></div>' +
        '<p class="g-status" id="g-status" aria-live="polite"></p><div class="g-actions bs-actions" id="g-actions"></div><div class="player-row" id="g-me"></div>';
    },
    turnOf: function (d) { return d.pos.t; },
    waiting: function (d) { return d.pos.ph === 'setup'; },
    caption: function (c) {
      var d = G.doc, p = d.pos, mine = c === G.mc, left, ready;
      if (p.ph === 'setup') { ready = mine ? p.rdy.me : p.rdy.opp; return esc(ready ? t('bs.ready') : t('bs.setup.title')); }
      left = mine ? leftOf(p.sunkM) : leftOf(p.sunkE); return esc(t(left === 1 ? 'bs.shipsLeft1' : 'bs.shipsLeft', { n: left }));
    },
    enter: function () {
      G.x.sel = -1; G.x.aim = -1; G.x.hold = null; G.x.fleet = GM().bs.random(Math.random);
      G.x.prevMine = G.doc.pos.mine; G.x.prevTheirs = G.doc.pos.theirs; G.x.newO = {}; G.x.newT = {}; G.x.sig = bsSig(G.doc);
    },
    onData: function () {
      var d = G.doc, sig = bsSig(d), i, a = {}, b = {};
      if (sig !== G.x.sig) {
        for (i = 0; i < 100; i++) { if (d.pos.mine.charAt(i) !== G.x.prevMine.charAt(i)) a[i] = 1; if (d.pos.theirs.charAt(i) !== G.x.prevTheirs.charAt(i)) b[i] = 1; }
        G.x.newT = a; G.x.newO = b; G.x.prevMine = d.pos.mine; G.x.prevTheirs = d.pos.theirs; G.x.sig = sig; G.x.aim = -1;
      }
      if (d.pos.ph !== 'setup' || d.pos.rdy.me) G.x.sel = -1;
    },
    paint: function (active, st, ac) {
      var d = G.doc, root = G.root, p = d.pos, setup = p.ph === 'setup', hold = G.x.hold, shown = d, theirs = p.theirs, mine = active && !setup && p.t === G.mc, s, acts, tg, q = function (id) { return root.querySelector(id); };
      q('#mg-board').classList.toggle('is-setup', active && setup && !p.rdy.me);
      if (hold) { shown = JSON.parse(JSON.stringify(d)); shown.pos.theirs = theirs.slice(0, hold.cell) + '.' + theirs.slice(hold.cell + 1); if (hold.res === '#') shown.pos.sunkM = shown.pos.sunkM.slice(0, -1); theirs = shown.pos.theirs; }
      if (d.status === 'pending' || d.status === 'declined' || (setup && !active)) { put(q('#bs-info'), ''); put(q('#bs-target'), ''); put(q('#bs-own'), ''); put(q('#g-status'), st || ''); put(q('#g-actions'), ac || ''); return; }
      if (active && setup && !p.rdy.me) {
        put(q('#bs-info'), bsSetupHtml()); put(q('#bs-target'), ''); put(q('#bs-own'), ownGrid(d, theirs, {}));
        acts = '<button type="button" class="btn btn-ghost" data-act="bs.shuffle">' + esc(t('bs.shuffle')) + '</button><button type="button" class="btn btn-ghost" data-act="bs.rotate"' + (G.x.sel < 0 ? ' disabled' : '') + '>' + esc(t('bs.rotate')) + '</button><button type="button" class="btn btn-primary bs-go" data-act="bs.ready">' + esc(t('bs.ready')) + '</button>';
        put(q('#g-status'), G.x.sel >= 0 ? esc(t('bs.selected', { name: t('bs.ship.' + G.x.sel) })) : ''); put(q('#g-actions'), acts); return;
      }
      if (active && setup) {
        put(q('#bs-info'), '<p class="bs-setup-h center">' + esc(t('bs.waitReady', { name: oppName() })) + '</p>'); put(q('#bs-target'), '');
        put(q('#bs-own'), '<h3 class="bs-h"><span>' + esc(t('bs.myFleet')) + '</span></h3>' + ownGrid(d, theirs, {})); put(q('#g-status'), ''); put(q('#g-actions'), ''); return;
      }
      tg = p.sunkE.map(function (x) { return x.i; });
      put(q('#bs-info'), '');
      put(q('#bs-target'), '<h3 class="bs-h"><span>' + esc(G.oppId === 'cpu' ? t('bs.enemyFleetCpu') : t('bs.enemyFleet', { name: G.opp.name })) + '</span>' + fleetChips(p.fleet, tg) + '</h3>' + targetGrid(shown, G.x.newT));
      put(q('#bs-own'), '<h3 class="bs-h"><span>' + esc(t('bs.myFleet')) + '</span>' + fleetChips(p.fleet, shown.pos.sunkM) + '</h3>' + ownGrid(shown, theirs, G.x.newO));
      if (active) {
        if (hold) s = esc(t('game.thinking')); else if (mine) s = esc(G.x.aim >= 0 ? t('bs.aim', { c: coord(G.x.aim) }) : t('bs.pick')); else s = esc(G.oppId === 'cpu' ? t('game.thinking') : t('bs.oppShoots', { name: G.opp.name }));
        put(q('#g-status'), s + shotLog(d, !!hold));
        put(q('#g-actions'), mine && !hold ? '<button type="button" class="btn btn-primary bs-fire" data-act="bs.fire"' + (G.x.aim >= 0 ? '' : ' disabled') + '>' + esc(G.x.aim >= 0 ? t('bs.fire') + ' ' + coord(G.x.aim) : t('bs.firePick')) + '</button>' : '');
      } else { put(q('#g-status'), (st || '') + shotLog(d, false)); put(q('#g-actions'), ac || ''); }
    },
    click: function (e) {
      var b = e.target.closest ? e.target.closest('.bs-c') : null; if (!b || !G) return;
      var d = G.doc, c = parseInt(b.getAttribute('data-c'), 10), kind = b.getAttribute('data-b');
      if (G.busy || d.status !== 'active') return;
      if (kind === 'own') bsSetupTap(c); else if (kind === 'target') bsAim(c);
    },
    afterSubmit: function (res) {
      var g = res.game;
      if (G.oppId === 'cpu' && g.ply > G.doc.ply && g.last && g.last.by !== G.mc) { G.x.hold = { cell: g.last.cell, res: g.last.res }; setTimeout(function () { if (G) { G.x.hold = null; refresh(); } }, 800); }
    },
    leave: function () { if (G && G.x) G.x.hold = null; },
    overDelay: 1300
  };
  function bsAim(c) {
    var d = G.doc, p = d.pos;
    if (p.ph !== 'play') return;
    if (p.t !== G.mc) { MAT.ui.toast(t('game.notYourTurn', { name: oppName() })); return; }
    if (p.mine.charAt(c) !== '.') return;
    if (G.x.aim === c) { bsFire(); return; }
    G.x.aim = c; paint();
  }
  async function bsFire() {
    if (!G || G.busy || G.x.aim < 0) return;
    var c = G.x.aim, d = G.doc;
    if (d.pos.t !== G.mc || d.pos.mine.charAt(c) !== '.') return;
    G.x.aim = -1; await submit('shot:' + c, false);
  }
  function bsSetupTap(c) {
    var d = G.doc, p = d.pos; if (!(p.ph === 'setup' && !p.rdy.me)) return;
    var ships = G.x.fleet, map = shipMap(ships), m = map[c], sel = G.x.sel, cells;
    if (m) { if (sel === m.i) bsRotate(); else { G.x.sel = m.i; paint(); } return; }
    if (sel < 0) return;
    cells = movedShip(ships, sel, c, dirOf(ships[sel]));
    if (!cells) { MAT.ui.toast(t('bs.noFit')); return; }
    ships[sel] = cells; paint();
  }
  function bsRotate() {
    var ships = G.x.fleet, i = G.x.sel, cells; if (i < 0) return;
    cells = turnedShip(ships, i); if (!cells) { MAT.ui.toast(t('bs.noFit')); return; }
    ships[i] = cells; paint();
  }
  MAT.act['bs.shuffle'] = function () { if (!G || G.type !== 'battleship') return; G.x.fleet = GM().bs.random(Math.random); G.x.sel = -1; paint(); };
  MAT.act['bs.rotate'] = function () { if (G && G.type === 'battleship') bsRotate(); };
  MAT.act['bs.pickship'] = function (el) { if (!G || G.type !== 'battleship') return; var i = parseInt(el.getAttribute('data-i'), 10); G.x.sel = G.x.sel === i ? -1 : i; paint(); };
  MAT.act['bs.fire'] = function () { if (G && G.type === 'battleship') bsFire(); };
  MAT.act['bs.ready'] = async function () {
    if (!G || G.type !== 'battleship') return;
    var lay = GM().bs.layout(G.x.fleet);
    if (!GM().bs.parse(lay)) { MAT.ui.toast(t('bs.noFit')); return; }
    G.x.sel = -1; await submit('place:' + lay, false);
  };

  var base = MAT.boardGames || {}, oldIcon = base.icon;
  MAT.boardGames = base; MAT.boardGames.routes = base.routes || {};
  MAT.boardGames.routes.connect4 = mkRoute('connect4', c4Def);
  MAT.boardGames.routes.tictactoe = mkRoute('tictactoe', tttDef);
  MAT.boardGames.routes.battleship = mkRoute('battleship', bsDef);
  MAT.boardGames.icon = function (n, cls) { return P.hasOwnProperty(n) ? icon(n, cls) : (oldIcon ? oldIcon(n, cls) : ''); };
  MAT.boardGames.colorLabelsOf = function (type) {
    var k = type === 'connect4' ? 'c4' : type === 'tictactoe' ? 'ttt' : type === 'battleship' ? 'bs' : null;
    return k ? { title: t('mg.new.' + k + '.title'), w: t('mg.new.' + k + '.w'), r: t('mg.new.' + k + '.r'), b: t('mg.new.' + k + '.b') } : null;
  };
  MAT.boardGames.colorName = function (type, c) { return colorName(type, c); };
  MAT.boardGames.noColor = { battleship: 1, beverbende: 1 };
  MAT.gameIconPaths = P;
  MAT.moreUi = { shipMap: shipMap, movedShip: movedShip, turnedShip: turnedShip, coord: coord, state: function () { return G; } };
})();