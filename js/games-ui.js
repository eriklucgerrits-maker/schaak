/* MAT 0.8 – spellenoverzicht (#/play), spel kiezen met een speler, en de schermen voor Dammen en Backgammon.
   Regels en computer staan in games.js (zelfde bestand als op de server). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; };
  var GM = function () { return MAT.games; };
  var P = {
    chess: '<path d="M8 20h8M9 20l1-5-3-3 1-4 3-2 1-2h3l1 2 1 3-2 3 1 3 1 5"/>',
    checkers: '<circle cx="9" cy="15" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="15" cy="9" r="2"/>',
    backgammon: '<path d="M3 20L6 6l3 14M9 20l3-14 3 14M15 20l3-14 3 14M3 4h18"/>',
    beverbende: '<rect x="5" y="3" width="14" height="18" rx="2.6"/><path d="M9.4 11.5h5.2v3.6a2.6 2.6 0 0 1-5.2 0z"/><path d="M12 11.5v6.2"/><path d="M8.5 7.5h.01M15.5 7.5h.01"/>',
    snake: '<path d="M4 16c0-4 4-4 4 0s4 4 4 0 4-4 4 0 3 3 4 0"/><circle cx="20" cy="9" r="1.2"/><path d="M4 16V8h4"/>',
    tetris: '<rect x="4" y="4" width="5" height="5" rx="1"/><rect x="9" y="4" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/><rect x="14" y="14" width="5" height="5" rx="1"/><rect x="9" y="14" width="5" height="5" rx="1"/>',
    sudoku: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
    solitaire: '<rect x="4" y="5" width="11" height="15" rx="2"/><path d="M9 3.5h8a2 2 0 0 1 2 2V16"/><path d="M9.5 12.5c0-1.5 2-1.5 2 0 0 1.4-2 2.4-2 2.4s-2-1-2-2.4c0-1.5 2-1.5 2 0z"/>'
  };
  function icon(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || (MAT.gameIconPaths && MAT.gameIconPaths[n]) || '') + '</svg>'; }   /* 0.9.24: de iconen van de nieuwe spellen staan in more-ui.js */
  function av(u, cls) {
    var ph = u && u.avatarData, on = u && u.online ? 'av-online ' : '';
    if (ph) return '<span class="av av-photo ' + on + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    if (u && u.id === 'cpu') return '<span class="av av-cpu ' + (cls || '') + '">' + MAT.icon('chip') + '</span>';
    return '<span class="av ' + on + (cls || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  function errMsg(e) { var k = 'err.' + (e && e.code), m = t(k); return m === k ? t('err.generic') : m; }
  var MULTI = ['chess', 'checkers', 'backgammon', 'beverbende', 'connect4', 'tictactoe', 'battleship'], SOLO = ['snake', 'tetris', 'sudoku', 'wordoku', 'murdoku', 'solitaire'];
  function on(id) { return !S().gameOn || S().gameOn(id); }
  function server() { return S().mode === 'server'; }

  /* ---------- spellenoverzicht ---------- */
  function bestKey(g) { var me = S().me(); return 'mat.best.' + (me ? me.id : '') + '.' + g; }
  function localBest(g) { try { return JSON.parse(localStorage.getItem(bestKey(g)) || '{}') || {}; } catch (e) { return {}; } }
  MAT.routes.play = {
    html: function (r) {
      if (r && r.id && MAT.solo && MAT.solo.ui) return MAT.solo.ui.html(r);
      var me = S().me(), list = S().games.list ? S().games.list() : [], h = '<header class="home-head"><div><p class="eyebrow">' + esc(t('play.sub')) + '</p><h1 class="h-title">' + esc(t('play.title')) + '</h1></div></header>';
      var multi = MULTI.filter(function (g) { return on(g) && (g === 'chess' || server()); });
      var rmap = localSaves();
      h += '<div class="hub-resume" id="hub-resume">' + resumeHtml(rmap) + '</div><h2 class="h-section">' + esc(t('play.together')) + '</h2><div class="tiles">' + (multi.length ? multi.map(function (g) {
        var n = list.filter(function (x) { return (x.type || 'chess') === g && x.status === 'active'; }).length;
        return '<a class="tile tile-' + g + '" href="' + (g === 'beverbende' ? '#/bevnew' : '#/new/' + g) + '">' + icon(g, 'tile-ic') + '<span class="tile-name">' + esc(t('game.name.' + g)) + '</span><span class="tile-sub">' + esc(t('play.sub.' + g)) + '</span>' + (n ? '<span class="tile-badge" aria-label="' + n + '">' + n + '</span>' : '') + '</a>';
      }).join('') : '<p class="fine">' + esc(t('play.none')) + '</p>') + '</div>';
      var solo = SOLO.filter(on);
      h += '<h2 class="h-section">' + esc(t('play.alone')) + '</h2><div class="tiles">' + (solo.length ? solo.map(function (g) {
        return '<a class="tile tile-' + g + '" data-g="' + g + '" href="#/play/' + g + '">' + icon(g, 'tile-ic') + '<span class="tile-name">' + esc(t('game.name.' + g)) + '</span><span class="tile-sub">' + esc(t('play.sub.' + g)) + '</span><span class="tile-best" data-best="' + g + '"></span>' + resumeBadge(rmap, g) + '</a>';
      }).join('') : '<p class="fine">' + esc(t('play.none')) + '</p>') + '</div>';
      return h;
    },
    mount: function (root, r) { if (r && r.id && MAT.solo && MAT.solo.ui) MAT.solo.ui.mount(root, r); else { root._h = MAT.routes.play.html({}); var hb = root.querySelector('#hub-resume'); if (hb) hb.__h = resumeHtml(localSaves()); fillBest(true); } },
    update: function (r) {
      if (r && r.id) return; var v = document.querySelector('#view .page-play'); if (!v) return;
      var h = MAT.routes.play.html({}); if (h !== v._h) { v._h = h; v.innerHTML = h; } fillBest();
    },
    leave: function () { if (MAT.solo && MAT.solo.ui) MAT.solo.ui.leave(); }
  };
  function fmtBest(g, mode, v) { if (v == null) return ''; return (g === 'sudoku' || g === 'wordoku' || g === 'murdoku' || g === 'solitaire') ? t('solo.bestTime', { v: fmtTime(v) }) : t('solo.bestScore', { v: v }); }
  function fmtTime(s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), x = s % 60; return m + ':' + (x < 10 ? '0' : '') + x; }
  /* 0.9.12: de kaarten "Verder waar je was" en de labels op de tegels worden meteen mee getekend (uit de bewaarde standen op dit toestel). De server mag ze daarna
     alleen nog bijwerken als er echt iets anders is; zo schuift de rest van het scherm niet meer naar beneden. */
  function localSaves() { return (MAT.saves && MAT.saves.listLocal) ? MAT.saves.listLocal() : {}; }
  function resumeHtml(map) {
    var arr = Object.keys(map).map(function (k) { return map[k]; }).filter(function (x) { return on(x.game); }).sort(function (a, b) { return b.ts - a.ts; });
    return arr.slice(0, 2).map(function (x) { return '<button type="button" class="hero-card" data-act="home.resume" data-g="' + esc(x.game) + '"><span class="hero-ic">' + icon(x.game) + '</span><span class="hero-t"><small>' + esc(t('home.continue')) + '</small><b>' + esc(t('game.name.' + x.game)) + '</b><span>' + esc(x.sum || '') + '</span></span><span class="hero-go">' + MAT.icon('chevron') + '</span></button>'; }).join('');
  }
  function resumeBadge(map, g) { return map[g] ? '<span class="tile-resume">' + esc(t('solo.resumeShort')) + '</span>' : ''; }
  var lastSaves = 0;
  function fillSaves(force) {
    if (!MAT.saves || (!force && Date.now() - lastSaves < 20000)) return; lastSaves = Date.now(); MAT.saves.list().then(function (map) {
      var box = document.getElementById('hub-resume'); if (!box) return;
      var rh = resumeHtml(map); if (box.__h !== rh) { box.__h = rh; box.innerHTML = rh; }
      document.querySelectorAll('.tile[data-g]').forEach(function (tl) { var g = tl.getAttribute('data-g'), s = map[g], old = tl.querySelector('.tile-resume'); if (s && !old) tl.insertAdjacentHTML('beforeend', resumeBadge(map, g)); else if (!s && old) old.remove(); });
    });
  }
  function fillBest(force) { fillSaves(force);
    document.querySelectorAll('[data-best]').forEach(function (el) {
      var g = el.getAttribute('data-best'), b = localBest(g), vals = Object.keys(b).map(function (k) { return b[k]; });
      if (!vals.length) { el.textContent = ''; return; }
      var hi = !(g === 'sudoku' || g === 'wordoku' || g === 'murdoku' || g === 'solitaire'); el.textContent = fmtBest(g, '', hi ? Math.max.apply(null, vals) : Math.min.apply(null, vals));
    });
  }

  /* ---------- spel kiezen met een speler ---------- */
  MAT.act['pick.game'] = function (el) {
    var oid = el.getAttribute('data-opp'), u = S().user(oid); if (!u || !server()) return;
    var rows = MULTI.filter(on).map(function (g) {
      var busy = S().games.activeWith(oid, g);
      return busy ? '<a class="row" href="#/game/' + esc(busy.id) + '">' + icon(g, 'row-gic') + '<div class="row-main"><div class="row-title">' + esc(t('game.name.' + g)) + '</div><div class="row-sub">' + esc(t('new.busySub')) + '</div></div><span class="chip">' + esc(t('new.busy')) + '</span></a>'
        : '<button type="button" class="row row-btn" data-act="' + (g === 'beverbende' ? 'bev.pick' : 'pick.go') + '" data-opp="' + esc(oid) + '" data-g="' + g + '">' + icon(g, 'row-gic') + '<span class="row-main"><span class="row-title">' + esc(t('game.name.' + g)) + '</span><span class="row-sub">' + esc(t('play.sub.' + g)) + '</span></span></button>';
    }).join('');
    MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('pick.title', { name: u.name })) + '</h2><p class="sheet-text">' + esc(t('pick.text')) + '</p><div class="group">' + rows + '</div><button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
  };
  MAT.act['pick.go'] = async function (el) {
    var oid = el.getAttribute('data-opp'), g = el.getAttribute('data-g'); el.disabled = true;
    try { await S().games.challenge(oid, 'r', 1, g); MAT.ui.closeSheet(true); MAT.ui.toast(t('new.sent')); } catch (e) { el.disabled = false; MAT.ui.toast(e.code === 'game_disabled' ? t('err.game_disabled') : errMsg(e)); }
  };

  /* ================= gemeenschappelijk: bordspel-scherm ================= */
  var G = null, TYPE = null;
  function turnC(d) { return d.pos.t; }
  function oppId(d, me) { return d.w === me ? d.b : d.w; }
  function myC(d, me) { return d.w === me ? 'w' : d.b === me ? 'b' : null; }
  function load() {
    var d = S().games.get(G.id); if (!d || !d.pos) return false;
    G.doc = d; G.me = S().me().id; G.mc = myC(d, G.me); G.oppId = oppId(d, G.me); G.opp = S().user(G.oppId); return true;
  }
  function pip(d, side) { return d.type === 'backgammon' ? GM().bg.pips(d.pos, side) : null; }
  function playerRow(u, color, isMe) {
    var d = G.doc, active = d.status === 'active' && turnC(d) === color, extra = '';
    if (d.type === 'checkers') { var n = (d.pos.s.match(color === 'w' ? /[wW]/g : /[bB]/g) || []).length; extra = t('ck.pieces', { n: n }); }
    else { extra = t('bg.pips', { n: pip(d, color) }) + ' · ' + t('bg.off', { n: d.pos.off[color] }); }
    var sub = u.id === 'cpu' ? t('lvl.' + (d.level || 1)) : '';
    return av(u, active ? 'av-turn' : '') + '<div class="pr-main"><div class="pr-name">' + esc(isMe ? t('common.you') : u.name) + ' <span class="pr-rating">' + esc(sub) + '</span></div><div class="pr-cap">' + esc(extra) + '</div></div>' + (active ? '<span class="turn-dot" aria-hidden="true"></span>' : '');
  }
  function overTitle() { var d = G.doc; if (d.result === '1/2-1/2') return t('over.draw'); return (d.result === '1-0') === (G.mc === 'w') ? t('over.win') : t('over.loss', { name: G.oppId === 'cpu' ? t('common.computer') : G.opp.name }); }
  function statusText() {
    var d = G.doc, mine = turnC(d) === G.mc;
    if (d.status === 'pending') return d.challenger === G.me ? t('game.pending') : t('home.invitedYou', { name: esc(G.opp.name) });
    if (d.status === 'declined') return t('err.not_active');
    if (d.status === 'finished') return overTitle() + ' · ' + t('reason.' + d.reason);
    var s = mine ? t('game.yourTurn') : (G.oppId === 'cpu' ? t('game.thinking') : t('game.waitFor', { name: esc(G.opp.name) }));
    if (d.type === 'checkers' && mine && GM().ck.legal(d.pos).some(function (m) { return m.caps.length; })) s += '<span class="st-sub">' + t('ck.mustCapture') + '</span>';
    if (d.type === 'backgammon' && mine && d.pos.bar[G.mc]) s += '<span class="st-sub">' + t('bg.mustEnter') + '</span>';
    if (d.draw && d.draw.by === G.me) s += '<span class="st-sub">' + t('game.drawSent', { name: esc(G.opp.name) }) + '</span>';
    return s;
  }
  function actions() {
    var d = G.doc;
    if (d.status === 'pending') return d.challenger === G.me ? '<button type="button" class="btn btn-ghost" data-act="bgm.respond" data-a="0">' + t('home.withdraw') + '</button>' : '<button type="button" class="btn btn-primary" data-act="bgm.respond" data-a="1">' + t('home.accept') + '</button><button type="button" class="btn btn-ghost" data-act="bgm.respond" data-a="0">' + t('home.decline') + '</button>';
    if (d.status === 'finished') return '<button type="button" class="btn btn-primary" data-act="bgm.rematch">' + t('over.rematch') + '</button><a class="btn btn-ghost" href="#/home">' + t('over.home') + '</a>';
    return '';
  }
  function paint() {
    var root = G.root, d = G.doc, top = G.mc === 'b' ? 'w' : 'b';
    root.querySelector('#g-title').textContent = t('game.name.' + d.type) + ' · ' + (G.oppId === 'cpu' ? t('common.computer') + ' ' + t('lvl.' + (d.level || 1)) : G.opp.name);
    root.querySelector('#g-opp').innerHTML = playerRow(G.opp, top, false);
    root.querySelector('#g-me').innerHTML = playerRow(S().user(G.me), G.mc || 'w', true);
    root.querySelector('#g-status').innerHTML = statusText();
    root.querySelector('#g-actions').innerHTML = actions();
    root.querySelector('#bg-board').innerHTML = d.type === 'checkers' ? ckSvg() : bgSvg();
  }
  function afterRefresh() {
    var d = G.doc;
    if (d.status === 'active' && d.draw && d.draw.by !== G.me && G.drawSeen !== d.draw.ply + ':' + d.draw.by) { G.drawSeen = d.draw.ply + ':' + d.draw.by; incomingDraw(); }
    if (d.status === 'finished') { var k = 'mat.seen.' + d.id, seen = false; try { seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) {} if (!seen && !G.busy) setTimeout(showOver, 250); }
    scheduleCpu();
  }
  function refresh() { if (!G || !load()) { MAT.go('home'); return; } if (G.doc.pos.t !== G.mc) { G.path = []; G.from = null; } paint(); afterRefresh(); }
  function showOver() {
    if (!G) return; var d = G.doc, win = d.result !== '1/2-1/2' && (d.result === '1-0') === (G.mc === 'w');
    MAT.ui.sheet('<div class="over"><div class="over-mark ' + (d.result === '1/2-1/2' ? 'is-draw' : win ? 'is-win' : 'is-loss') + '">' + MAT.icon(d.result === '1/2-1/2' ? 'half' : 'crown') + '</div><h2 class="sheet-title center">' + overTitle() + '</h2><p class="sheet-text center">' + esc(t('reason.' + d.reason)) + '</p><div class="btn-stack"><button type="button" class="btn btn-primary" data-act="bgm.rematch">' + t('over.rematch') + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + t('over.view') + '</button></div></div>');
  }
  function incomingDraw() {
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + t('game.drawIncoming', { name: esc(G.opp.name) }) + '</h2><p class="sheet-text">' + t('game.drawIncomingSub') + '</p><div class="btn-stack"><button type="button" class="btn btn-primary" data-r="1">' + t('home.accept') + '</button><button type="button" class="btn btn-ghost" data-r="0">' + t('game.keepPlaying') + '</button></div>');
    sh.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', async function () { MAT.ui.closeSheet(true); try { await S().games.answerDraw(G.id, b.getAttribute('data-r') === '1'); } catch (e) { MAT.ui.toast(errMsg(e)); } refresh(); }); });
  }
  async function submit(mv) {
    if (!G || G.busy) return; G.busy = true; G.path = []; G.from = null;
    try { await S().moves.submit(G.id, mv, G.doc.ply, false); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (G) { G.busy = false; refresh(); }
  }
  function scheduleCpu() {
    var d = G.doc; if (G.oppId !== 'cpu' || d.status !== 'active' || G.busy || turnC(d) === G.mc || G.cpuT) return;
    G.cpuT = setTimeout(async function () {
      G.cpuT = 0; if (!G) return; G.busy = true;
      try {
        var cur = G.doc, seq = cur.type === 'checkers' ? [GM().ck.best(cur.pos, cur.level)] : GM().bg.best(cur.pos, cur.level);
        for (var i = 0; i < seq.length && G; i++) {
          if (!seq[i]) break; var r = await S().moves.submit(G.id, seq[i], G.doc.ply, true); G.doc = r.game; paint();
          if (r.game.status !== 'active' || r.game.pos.t === G.mc) break; await MAT.util.sleep(420);
        }
      } catch (e) { console.error(e); MAT.ui.toast(errMsg(e)); }
      if (G) { G.busy = false; refresh(); }
    }, G.doc.type === 'checkers' ? 650 : 750);
  }

  /* ---------- Neo-kleurverlopen voor de borden (kleuren komen uit het thema en het gekozen accent) ---------- */
  function ckDefs() {
    return '<defs>' +
      '<linearGradient id="ckd" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop offset="0" style="stop-color:var(--bd1)"/><stop offset="1" style="stop-color:var(--bd2)"/></linearGradient>' +
      '<linearGradient id="ckl" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop offset="0" style="stop-color:var(--bl1)"/><stop offset="1" style="stop-color:var(--bl2)"/></linearGradient>' +
      '<radialGradient id="ckgw" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#ece4d2"/><stop offset="1" stop-color="#b4a78b"/></radialGradient>' +
      '<radialGradient id="ckgb" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#80808f"/><stop offset=".5" stop-color="#2a2a33"/><stop offset="1" stop-color="#09090c"/></radialGradient></defs>';
  }
  function bgDefs() {
    function lin(id, up, c1, c2) { return '<linearGradient id="' + id + '" x1="0" y1="' + (up ? 1 : 0) + '" x2="0" y2="' + (up ? 0 : 1) + '"><stop offset="0" style="stop-color:var(' + c1 + ')"/><stop offset="1" style="stop-color:var(' + c2 + ')"/></linearGradient>'; }
    return '<defs>' + lin('bgat', 0, '--pa1', '--pa2') + lin('bgau', 1, '--pa1', '--pa2') + lin('bgbt', 0, '--pb1', '--pb2') + lin('bgbu', 1, '--pb1', '--pb2') +
      '<linearGradient id="bgfr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--bd1)"/><stop offset="1" style="stop-color:var(--bd2)"/></linearGradient>' +
      '<radialGradient id="bgcw" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#ece4d2"/><stop offset="1" stop-color="#b4a78b"/></radialGradient>' +
      '<radialGradient id="bgcb" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#80808f"/><stop offset=".5" stop-color="#2a2a33"/><stop offset="1" stop-color="#09090c"/></radialGradient>' +
      '<linearGradient id="bgd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6dcc6"/></linearGradient>' +
      '<linearGradient id="bgdb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a46"/><stop offset="1" stop-color="#0d0d11"/></linearGradient></defs>';
  }
  /* ---------- Dammen: bord ---------- */
  function ckSvg() {
    var d = G.doc, flip = G.mc === 'b', legal = G.mc && turnC(d) === G.mc && d.status === 'active' ? GM().ck.legal(d.pos) : [], path = G.path || [], nexts = {}, starts = {};
    legal.forEach(function (m) { starts[m.path[0]] = 1; var pre = true; for (var i = 0; i < path.length; i++) if (m.path[i] !== path[i]) { pre = false; break; } if (path.length && pre && m.path.length > path.length) nexts[m.path[path.length]] = 1; });
    var last = d.last && d.last.path ? d.last.path : [], lastCaps = d.last && d.last.caps ? d.last.caps : [], s = '<svg class="ck-svg" viewBox="0 0 100 100" role="grid" aria-label="' + esc(t('game.name.checkers')) + '">' + ckDefs();
    for (var i = 0; i < 100; i++) {
      var r = Math.floor(i / 10), c = i % 10, vr = flip ? 9 - r : r, vc = flip ? 9 - c : c, x = vc * 10, y = vr * 10, dk = (r + c) % 2 === 1, cls = dk ? 'ck-d' : 'ck-l';
      if (last.indexOf(i) >= 0) cls += ' ck-last'; if (path.indexOf(i) >= 0) cls += ' ck-sel';
      s += '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="10" height="10"' + (dk ? ' data-sq="' + i + '"' : '') + '/>';
      var ch = d.pos.s.charAt(i);
      if (ch !== '.') {
        var wh = ch === 'w' || ch === 'W', king = ch === 'W' || ch === 'B', hint = !path.length && starts[i] ? ' ck-can' : '';
        s += '<circle class="ck-sh" cx="' + (x + 5) + '" cy="' + (y + 5.7) + '" r="4.1"/>';
        s += '<g class="ck-p ' + (wh ? 'ck-w' : 'ck-b') + hint + (path[0] === i ? ' ck-picked' : '') + '" data-sq="' + i + '"><circle cx="' + (x + 5) + '" cy="' + (y + 5) + '" r="4"/><circle class="ck-ring" cx="' + (x + 5) + '" cy="' + (y + 5) + '" r="2.6"/>' + (king ? '<path class="ck-crown" d="M' + (x + 2.8) + ' ' + (y + 6.6) + 'l.6-3 1.6 1.6 1-2.2 1 2.2 1.6-1.6.6 3z"/>' : '') + '</g>';
      }
      if (nexts[i]) s += '<circle class="ck-dot" cx="' + (x + 5) + '" cy="' + (y + 5) + '" r="1.9" data-sq="' + i + '"/>';
    }
    return s + '</svg>';
  }
  function ckTap(i) {
    var d = G.doc; if (G.busy || d.status !== 'active' || !G.mc) return;
    if (turnC(d) !== G.mc) { MAT.ui.toast(t('game.notYourTurn', { name: G.oppId === 'cpu' ? t('common.computer') : G.opp.name })); return; }
    var legal = GM().ck.legal(d.pos), path = G.path || [];
    function prefix(p) { return legal.filter(function (m) { for (var k = 0; k < p.length; k++) if (m.path[k] !== p[k]) return false; return true; }); }
    if (path.length) {
      var cand = prefix(path), nx = cand.some(function (m) { return m.path.length > path.length && m.path[path.length] === i; });
      if (nx) { path = path.concat([i]); var done = legal.filter(function (m) { return m.path.length === path.length && prefix(path).indexOf(m) >= 0; }); if (done.length) { G.path = []; submit(done[0].str); return; } G.path = path; paint(); return; }
      if (i === path[0] && path.length === 1) { G.path = []; paint(); return; }
    }
    if (prefix([i]).length) { G.path = [i]; paint(); return; }
    if (legal.some(function (m) { return m.caps.length; }) && d.pos.s.charAt(i) !== '.') MAT.ui.toast(t('ck.mustCapture'));
    else if (path.length) { G.path = []; paint(); }
  }

  /* ---------- Backgammon: bord ---------- */
  function ptPos(p, flip) { /* geeft {top, col} */
    var top = flip ? p <= 12 : p >= 13, col = flip ? (p >= 13 ? 24 - p : p - 1) : (p >= 13 ? p - 13 : 12 - p); return { top: top, col: col }; }
  function colX(col) { return col < 6 ? 4 + col * 9 : 66 + (col - 6) * 9; }
  function bgSvg() {
    var d = G.doc, pos = d.pos, flip = G.mc === 'b', me = G.mc, mine = d.status === 'active' && me && pos.t === me, legal = mine ? GM().bg.legal(pos) : [], from = G.from, dest = {};
    if (from != null) legal.forEach(function (m) { if (String(m.from) === String(from)) dest[m.to] = 1; });
    var src = {}; legal.forEach(function (m) { src[m.from] = 1; });
    var s = '<svg class="bg-svg" viewBox="0 0 136 100" role="group" aria-label="' + esc(t('game.name.backgammon')) + '">' + bgDefs() + '<rect class="bg-frame" x="1" y="1" width="134" height="98" rx="4"/><rect class="bg-bar" x="58" y="2" width="8" height="96"/>';
    var last = d.last || {};
    for (var p = 1; p <= 24; p++) {
      var q = ptPos(p, flip), x = colX(q.col), y0 = q.top ? 4 : 96, y1 = q.top ? 44 : 56, cls = 'bg-pt ' + ((q.col % 2) ? 'bg-pa' : 'bg-pb') + (q.top ? ' bg-t' : ' bg-u') + (dest[p] ? ' bg-dest' : '') + (String(from) === String(p) ? ' bg-from' : '');
      s += '<g data-pt="' + p + '"><rect class="bg-hit" x="' + x + '" y="' + (q.top ? 2 : 52) + '" width="9" height="46"/><path class="' + cls + '" d="M' + x + ' ' + y0 + 'L' + (x + 9) + ' ' + y0 + 'L' + (x + 4.5) + ' ' + y1 + 'Z"/>';
      var n = Math.abs(pos.pts[p]), side = pos.pts[p] > 0 ? 'w' : 'b', step = n > 5 ? Math.min(8, 31 / (n - 1)) : 8.4;
      for (var k = 0; k < n; k++) { var cy = q.top ? 8.2 + k * step : 91.8 - k * step; s += '<circle class="bg-ch bg-' + side + (src[p] && n && side === me && from == null ? ' bg-can' : '') + (String(from) === String(p) && k === n - 1 ? ' bg-pick' : '') + '" cx="' + (x + 4.5) + '" cy="' + cy.toFixed(1) + '" r="4"/>'; }
      if (dest[p]) s += '<circle class="bg-dot" cx="' + (x + 4.5) + '" cy="' + (q.top ? 16 : 84) + '" r="2.2"/>';
      s += '</g>';
    }
    /* bar */
    s += '<g data-pt="bar"><rect class="bg-hit" x="58" y="2" width="8" height="96"/>';
    var bw = pos.bar.w, bb = pos.bar.b, topSide = flip ? 'w' : 'b', botSide = flip ? 'b' : 'w';
    [[bw, 'w'], [bb, 'b']].forEach(function (x) { for (var k = 0; k < x[0]; k++) { var istop = x[1] === topSide, cy = istop ? 14 + k * 8.4 : 86 - k * 8.4; s += '<circle class="bg-ch bg-' + x[1] + (src.bar && x[1] === me && k === x[0] - 1 && from == null ? ' bg-can' : '') + (String(from) === 'bar' && x[1] === me && k === x[0] - 1 ? ' bg-pick' : '') + '" cx="62" cy="' + cy + '" r="3.6"/>'; } });
    s += '</g>';
    /* uitgooi-vakken rechts */
    var canOff = !!dest.off, myTop = me === topSide;
    s += '<g data-pt="off"><rect class="bg-tray' + (canOff ? ' bg-dest' : '') + '" x="122" y="3" width="12" height="94" rx="2"/>';
    ['w', 'b'].forEach(function (c) { var n = pos.off[c], top = c === topSide; for (var k = 0; k < n; k++) s += '<rect class="bg-offc bg-' + c + '" x="124" y="' + (top ? 5 + k * 3.2 : 94 - (k + 1) * 3.2) + '" width="8" height="2.6" rx=".8"/>'; });
    s += '</g>';
    /* dobbelstenen */
    if (pos.dice && pos.dice.length && d.status === 'active') {
      var rem = pos.rem.slice(), vals = pos.dice[0] === pos.dice[1] ? [pos.dice[0], pos.dice[0], pos.dice[0], pos.dice[0]] : pos.dice.slice(), dx = pos.t === me ? 74 : 74, shown = vals.map(function (v) { var i = rem.indexOf(v), used = i < 0; if (!used) rem.splice(i, 1); return { v: v, used: used }; });
      shown.forEach(function (x, k) { s += dieSvg(x.v, shown.length === 4 ? 70 + k * 10.5 : 78 + k * 14, shown.length === 4 ? 45.2 : 43, shown.length === 4 ? 9 : 12, x.used, pos.t); });
    }
    return s + '</svg>';
  }
  var PIPS = { 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .25], [.75, .25], [.25, .5], [.75, .5], [.25, .75], [.75, .75]] };
  function dieSvg(v, x, y, size, used, who) {
    var s = '<g class="bg-die bg-die-' + who + (used ? ' bg-used' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" rx="' + size * .2 + '"/>';
    PIPS[v].forEach(function (p) { s += '<circle cx="' + (x + p[0] * size).toFixed(2) + '" cy="' + (y + p[1] * size).toFixed(2) + '" r="' + (size * .075).toFixed(2) + '"/>'; });
    return s + '</g>';
  }
  function bgTap(pt) {
    var d = G.doc; if (G.busy || d.status !== 'active' || !G.mc) return;
    if (turnC(d) !== G.mc) { MAT.ui.toast(t('game.notYourTurn', { name: G.oppId === 'cpu' ? t('common.computer') : G.opp.name })); return; }
    var legal = GM().bg.legal(d.pos), from = G.from, key = pt === 'bar' || pt === 'off' ? pt : parseInt(pt, 10);
    if (from != null) {
      var mv = legal.filter(function (m) { return String(m.from) === String(from) && String(m.to) === String(key); })[0];
      if (mv) { G.from = null; submit(mv.str); return; }
      if (String(from) === String(key)) { G.from = null; paint(); return; }
    }
    if (legal.some(function (m) { return String(m.from) === String(key); })) { G.from = key; paint(); return; }
    if (d.pos.bar[G.mc] && key !== 'bar' && key !== 'off') MAT.ui.toast(t('bg.mustEnter'));
    else if (from != null) { G.from = null; paint(); }
  }

  function mkRoute(type) {
    return {
      html: function () {
        return '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + t('common.back') + '">' + MAT.icon('back') + '</a><h1 class="tb-title" id="g-title"></h1><span class="tb-right"><button type="button" class="icon-btn" data-act="bgm.more" aria-label="' + t('common.more') + '">' + MAT.icon('more') + '</button></span></header>' +
          '<div class="game-layout game-' + type + '"><div class="game-main"><div class="player-row" id="g-opp"></div><div class="bgm-board" id="bg-board"></div><div class="player-row" id="g-me"></div><p class="g-status" id="g-status" aria-live="polite"></p><div class="g-actions" id="g-actions"></div></div>' +
          '<aside class="game-side"><section class="game-chat" id="g-chat" hidden></section></aside></div>';
      },
      mount: function (root, r) {
        TYPE = type; G = { type: type, id: r.id, root: root, busy: false, cpuT: 0, path: [], from: null };
        if (!load()) { MAT.go('home'); return; }
        var board = root.querySelector('#bg-board');
        board.addEventListener('click', function (e) {
          var el = e.target.closest('[data-sq],[data-pt]'); if (!el || !G) return;
          if (G.type === 'checkers') ckTap(parseInt(el.getAttribute('data-sq'), 10)); else bgTap(el.getAttribute('data-pt'));
        });
        paint(); afterRefresh();
        if (MAT.chat && MAT.chat.mountInline && G && G.oppId !== 'cpu') { var cb = root.querySelector('#g-chat'); if (cb) MAT.chat.mountInline(cb, G.oppId); }
      },
      update: function () { if (!G || G.busy) return; refresh(); },
      leave: function () { if (MAT.chat && MAT.chat.destroyInline) MAT.chat.destroyInline(); if (G) clearTimeout(G.cpuT); G = null; }
    };
  }
  MAT.act['bgm.respond'] = async function (el) { try { await S().games.respond(G.id, el.getAttribute('data-a') === '1'); } catch (e) { MAT.ui.toast(errMsg(e)); } if (el.getAttribute('data-a') === '1') refresh(); else MAT.go('home'); };
  MAT.act['bgm.more'] = function () {
    var d = G && G.doc, act = d && d.status === 'active', draw = act && GM().KINDS[d.type].humanDraw, human = G && G.oppId !== 'cpu';
    MAT.ui.sheet('<div class="menu">' + (draw && human ? '<button type="button" class="menu-item" data-act="bgm.draw">' + MAT.icon('half') + '<span>' + t('game.offerDraw') + '</span></button>' : '') +
      (human ? '<button type="button" class="menu-item" data-act="pick.game" data-opp="' + esc(G.oppId) + '">' + MAT.icon('swords') + '<span>' + esc(t('game.otherWith', { name: G.opp.name })) + '</span></button>' : '') +
      '<button type="button" class="menu-item" data-act="bgm.history">' + MAT.icon('list') + '<span>' + t('game.notation') + '</span></button></div>' +
      (act ? '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-act="bgm.resign">' + MAT.icon('flag') + '<span>' + t('game.resign') + '</span></button></div>' : '') +
      '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>');
  };
  MAT.act['bgm.draw'] = async function () {
    MAT.ui.closeSheet(true);
    try { var r = await S().games.offerDraw(G.id); MAT.ui.toast(r.cpu ? t('game.cpuDeclines') : t('game.drawSent', { name: G.opp.name })); }
    catch (e) { if (e.code === 'draw_cooldown') MAT.ui.toast(t('game.drawCooldown', { n: e.left })); else if (e.code === 'draw_open') MAT.ui.toast(t('game.drawOpen')); else MAT.ui.toast(errMsg(e)); }
    refresh();
  };
  MAT.act['bgm.resign'] = async function () {
    MAT.ui.closeSheet(true); await MAT.util.sleep(240);
    if (!(await MAT.ui.confirmDlg({ title: t('game.resign'), text: t('game.resignQ'), ok: t('game.resign'), danger: true }))) return;
    try { await S().games.resign(G.id); } catch (e) { MAT.ui.toast(errMsg(e)); } refresh();
  };
  MAT.act['bgm.history'] = function () {
    var mv = (G.doc.moves || []).filter(function (x) { return x !== 'pass'; }), rows = '';
    function nice(x) { return G.doc.type === 'checkers' ? x.split('-').map(function (v) { var n = parseInt(v, 10); return String.fromCharCode(97 + n % 10) + (10 - Math.floor(n / 10)); }).join('–') : x.replace('bar', t('bg.bar')).replace('off', t('bg.offWord')); }
    mv.slice().reverse().slice(0, 80).forEach(function (x, i) { rows += '<li><span class="n-no">' + (mv.length - i) + '.</span><span>' + esc(nice(x)) + '</span></li>'; });
    MAT.ui.sheet('<h2 class="sheet-title">' + t('game.notation') + '</h2>' + (rows ? '<ol class="notation notation-one">' + rows + '</ol>' : '<p class="sheet-text">' + t('game.noMoves') + '</p>') + '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>');
  };
  MAT.act['bgm.rematch'] = async function () {
    MAT.ui.closeSheet(true); var opp = G.oppId, col = G.mc === 'w' ? 'b' : 'w', lvl = G.doc.level, ty = G.doc.type;
    try { var g = await S().games.challenge(opp, col, lvl, ty); if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('new.sent')); MAT.go('home'); } }
    catch (e) { if (e.code === 'pair_busy') MAT.go('game/' + e.gameId); else MAT.ui.toast(errMsg(e)); }
  };
  MAT.boardGames = { icon: icon, routes: { checkers: mkRoute('checkers'), backgammon: mkRoute('backgammon') }, fmtTime: fmtTime, localBest: localBest, bestKey: bestKey };
})();
