/* Pagina's: login, home, new (uitdagen), game, profile */
(function () {
  'use strict';
  var MAT = window.MAT, t = MAT.t, esc = MAT.util.esc, I = MAT.icon, S = function () { return MAT.store; };

  function localPhoto(u) { try { return u && localStorage.getItem('mat.avatar.' + u.id); } catch (e) { return null; } }
  function boardDesign() { try { return localStorage.getItem('mat.board.design') || 'obsidian'; } catch(e) { return 'obsidian'; } }
  /* 0.9.9: vervangt de inhoud van een element alleen als die echt anders is (voorkomt dat scrollen, foto's en animaties teruggezet worden bij elke verversing) */
  function setHtml(el, html) { if (!el || el.__h === html) return false; el.__h = html; el.innerHTML = html; return true; }
  var USERS_SVG = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.5-3.4 2.7-5 5.5-5s5 1.6 5.5 5"/><circle cx="17.2" cy="9.2" r="2.5"/><path d="M15.6 14.3c2.7-.3 4.5 1.1 4.9 4.4"/></svg>';
  function avatar(u, extra) {
    if (u && u.group) return '<span class="av av-group ' + (extra || '') + '">' + USERS_SVG + '</span>';
    var photo=(u && u.avatarData) || localPhoto(u); if (photo) return '<span class="av av-photo ' + (u && u.online ? 'av-online ' : '') + (extra || '') + '"><img alt="" src="' + esc(photo) + '"></span>';
    if (u && u.id === 'cpu') return '<span class="av av-cpu ' + (extra || '') + '">' + I('chip') + '</span>';
    return '<span class="av ' + (u && u.online ? 'av-online ' : '') + (extra || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  function oppOf(g, me) { return g.w === me ? g.b : g.w; }
  function myColor(g, me) { return g.w === me ? 'w' : g.b === me ? 'b' : null; }
  function turnOf(g) { return (g.pos && g.pos.t) || (g.ply % 2 === 0 ? 'w' : 'b'); }
  function gtype(g) { return (g && g.type) || 'chess'; }
  function thumb(g, mc) { return gtype(g) === 'chess' ? miniBoard(g.fen, mc === 'b') : '<span class="gthumb gthumb-' + gtype(g) + '">' + (MAT.boardGames ? MAT.boardGames.icon(gtype(g)) : '') + '</span>'; }
  function tileName(g) { var k = 'game.tile.' + g, v = t(k); return v === k ? t('game.name.' + g) : v; }  
function lvlName(l, g) { return g === 'beverbende' ? t('bev.lvl.' + (l || 1)) : t('lvl.' + (l || 1)); }   /* 0.9.15: Beverbende heeft eigen niveaunamen */
  function userName(id) { var u = S().user(id); return u ? u.name : '?'; }
  function errMsg(e, p) { var k = 'err.' + (e && e.code); var m = t(k, p); return m === k ? t('err.generic') : m; }

  function miniBoard(fen, flip) {
    var rows = fen.split(' ')[0].split('/'), s = '<svg class="mini" viewBox="0 0 32 32" aria-hidden="true">';
    for (var r = 0; r < 8; r++) {
      var f = 0;
      for (var k = 0; k < rows[r].length; k++) {
        var ch = rows[r][k];
        if (/\d/.test(ch)) { f += +ch; continue; }
        var rr = flip ? 7 - r : r, ff = flip ? 7 - f : f;
        s += '<circle cx="' + (ff * 4 + 2) + '" cy="' + (rr * 4 + 2) + '" r="' + (/[kq]/i.test(ch) ? 1.6 : 1.25) + '" class="' + (ch === ch.toUpperCase() ? 'mw' : 'mb') + '"/>';
        f++;
      }
    }
    var sq = '';
    for (r = 0; r < 8; r++) for (f = 0; f < 8; f++) if ((r + f) % 2) sq += '<rect x="' + f * 4 + '" y="' + r * 4 + '" width="4" height="4"/>';
    return s.replace('aria-hidden="true">', 'aria-hidden="true"><rect class="ml" width="32" height="32"/><g class="md">' + sq + '</g>') + '</svg>';
  }

  /* ================= LOGIN ================= */
  /* ================= INLOGGEN (0.9.9): kies je naam (met foto) en tik je code ================= */
  var LOGIN = { uid: null, pin: '', busy: false, kb: null };
  function lastUserId() { try { return localStorage.getItem('mat.last.user'); } catch (e) { return null; } }
  function whoHtml() {
    var us = S().users(), sel = LOGIN.uid;
    return us.map(function (u) {
      var on = u.id === sel, q = Object.assign({}, u, { online: false });
      return '<button type="button" class="who-item' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="login.pick" data-id="' + esc(u.id) + '">' + avatar(q, 'av-lg') + '<span class="who-name">' + esc(u.name) + '</span></button>';
    }).join('');
  }
  function pinHtml() {
    var u = LOGIN.uid ? S().user(LOGIN.uid) : null;
    if (!u) return '<p class="pin-hint">' + esc(t('login.choose')) + '</p>';
    var left = S().lockLeft ? S().lockLeft(u.id) : 0;
    return '<p class="pin-hello">' + esc(t('login.hello', { name: u.name })) + '</p><p class="pin-msg' + (left ? ' err' : '') + '" id="pin-msg" role="status" aria-live="polite">' + esc(left ? t('login.locked', { s: left }) : t('login.pin')) + '</p>' +
      '<div class="pin-dots" id="pin-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="key" data-k="' + n + '">' + n + '</button>'; }).join('') +
      '<span></span><button type="button" class="key" data-k="0">0</button><button type="button" class="key key-del" data-k="del" aria-label="' + esc(t('common.erase')) + '">' + I('del') + '</button></div>';
  }
  function pinPaint() { var d = document.querySelectorAll('#pin-dots i'); d.forEach(function (x, i) { x.classList.toggle('on', i < LOGIN.pin.length); }); }
  function loginHtml() {
    var us = S().users();
    if (!LOGIN.uid || !us.some(function (u) { return u.id === LOGIN.uid; })) { LOGIN.uid = null; var lu = lastUserId(); if (lu && us.some(function (u) { return u.id === lu; })) LOGIN.uid = lu; else if (us.length === 1) LOGIN.uid = us[0].id; }
    LOGIN.pin = ''; LOGIN.busy = false;
    return '<div class="login fl"><div class="brand"><div class="wordmark">HEEO</div><div class="brand-line"></div><p class="tagline">' + t('app.tagline') + '</p></div>' +
      (us.length
        ? '<h1 class="fl-title">' + esc(t('login.title')) + '</h1><div class="who' + (LOGIN.uid ? ' has-sel' : '') + '" id="who" role="radiogroup" aria-label="' + esc(t('login.title')) + '">' + whoHtml() + '</div><div class="pin-panel" id="pin-panel">' + pinHtml() + '</div>'
        : '<div class="empty">' + I('info') + '<p>' + t(S().offline ? 'login.offline' : 'login.noPlayers') + '</p><button type="button" class="btn btn-ghost btn-block mt" data-act="login.retry">' + t('login.retry') + '</button></div>') +
      '<p class="fine center">' + t(S().mode === 'demo' ? 'login.demo' : 'login.server') + '</p></div>';
  }
  async function pinTry() {
    var uid = LOGIN.uid, pin = LOGIN.pin; if (!uid || LOGIN.busy) return; LOGIN.busy = true;
    var msg = document.getElementById('pin-msg'), dots = document.getElementById('pin-dots');
    try {
      var lu = await S().login(uid, pin); try { localStorage.setItem('mat.last.user', uid); } catch (e) {} MAT.go('home');
      /* een code die de beheerder heeft gemaakt is tijdelijk: meteen de kans om een eigen code te kiezen (of later) */
      if (lu && lu.mustChoose && S().pin) setTimeout(function () { pinSheet({ mode: 'first', old: pin }); }, 450);
    }
    catch (e) {
      if (msg) { msg.textContent = e.code === 'locked' ? t('login.locked', { s: e.seconds }) : e.code === 'network' ? t('err.network') : t('login.wrong'); msg.classList.add('err'); }
      if (dots) { dots.classList.add('shake'); setTimeout(function () { dots.classList.remove('shake'); }, 450); }
      LOGIN.pin = ''; pinPaint();
    }
    LOGIN.busy = false;
  }
  function pinPress(k) {
    if (LOGIN.busy || !LOGIN.uid || !document.getElementById('pin-dots')) return;
    if (k === 'del') LOGIN.pin = LOGIN.pin.slice(0, -1); else if (LOGIN.pin.length < 4) LOGIN.pin += k;
    pinPaint(); if (LOGIN.pin.length === 4) pinTry();
  }
  MAT.routes.login = {
    html: function () { return loginHtml(); },
    mount: function (root) {
      root.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.key'); if (b) pinPress(b.getAttribute('data-k')); });
      LOGIN.kb = function (e) { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key >= '0' && e.key <= '9' && e.key.length === 1) pinPress(e.key); else if (e.key === 'Backspace') pinPress('del'); };
      document.addEventListener('keydown', LOGIN.kb);
    },
    /* de foto's komen soms iets later binnen: alleen het keuzerijtje bijwerken, nooit het hele scherm (dan raak je je ingetikte code kwijt) */
    update: function () {
      var w = document.getElementById('who'), root = document.querySelector('.page-login');
      if (w) { var us = S().users(); if (!us.length) return; setHtml(w, whoHtml()); return; }
      if (root && S().users().length) { root.innerHTML = loginHtml(); }
    },
    leave: function () { if (LOGIN.kb) document.removeEventListener('keydown', LOGIN.kb); LOGIN.kb = null; LOGIN.pin = ''; LOGIN.busy = false; }
  };
  MAT.act['login.retry'] = function () { location.reload(); };
  MAT.act['login.pick'] = function (el) {
    if (LOGIN.busy) return;
    LOGIN.uid = el.getAttribute('data-id'); LOGIN.pin = '';
    var w = document.getElementById('who'), pp = document.getElementById('pin-panel');
    if (w) { w.classList.add('has-sel'); setHtml(w, whoHtml()); }
    if (pp) setHtml(pp, pinHtml());
    pinPaint();
  };

  /* ================= HOME ================= */
  function greet() { var h = new Date().getHours(); return t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening'); }
  function gameCard(g, me) {
    var opp = S().user(oppOf(g, me)), mc = myColor(g, me), mine = turnOf(g) === mc;
    var line = mine ? '<span class="dot-amber"></span>' + t('home.yourTurn') : t('home.waitFor', { name: esc(opp.name) });
    if (g.draw && g.draw.by !== me) line = '<span class="dot-amber"></span>' + t('home.drawOffered');
    return '<a class="gcard' + (mine ? ' is-turn' : '') + '" href="#/game/' + esc(g.id) + '">' + thumb(g, mc) +
      '<span class="gc-main"><span class="gc-name">' + esc(opp.id === 'cpu' ? t('common.computer') + ' · ' + lvlName(g.level, gtype(g)) : opp.name) + '</span>' +
      '<span class="gc-sub">' + line + '</span><span class="gc-meta">' + (gtype(g) !== 'chess' ? esc(t('game.name.' + gtype(g))) + ' · ' : '') + ((MAT.boardGames && MAT.boardGames.noColor && MAT.boardGames.noColor[gtype(g)]) ? '' : t('home.youPlay', { color: (MAT.boardGames && MAT.boardGames.colorName && MAT.boardGames.colorName(gtype(g), mc)) || t('color.' + mc) }) + ' · ') + t('home.moves', { n: gtype(g) === 'chess' ? Math.ceil(g.ply / 2) : g.ply }) + '</span></span>' +
      I('chevron', 'gc-chev') + '</a>';
  }
  /* ================= HOME (0.9.9): overzicht van het gezin =================
     De pagina bestaat uit vaste blokken (data-sec). Bij een verversing wordt een blok alleen vervangen als de inhoud echt anders is;
     daardoor blijven scrollen en animaties staan en "springt" er niets meer terug. */
  var HOME_LAST = {};
  /* ----- veeg een spelkaart naar links voor opties (remise, opgeven, beeindigen); helemaal doorvegen = de laatste optie (0.9.10) ----- */
  var PEND = {}, UNDO_MS = 5000, UNDO_EL = null, RESTORED = {}, HOMEW = null, HOMEV = null;
  function swpActions(g, me) {
    var cpu = oppOf(g, me) === 'cpu', ty = gtype(g), out = [], canEnd = !!(S().games && typeof S().games.end === 'function');
    /* remise: schaken (ook tegen de computer, die beslist zelf) en dammen tegen een speler; backgammon kent geen remise */
    if (ty === 'chess' || (ty === 'checkers' && !cpu)) out.push({ id: 'draw', label: t('swp.draw'), icon: I('half') });
    if (cpu && canEnd) out.push({ id: 'end', label: t('swp.end'), icon: I('x') });
    else out.push({ id: 'resign', label: t('swp.resign'), icon: I('flag') });
    return out;
  }
  function swpCard(g, me) {
    var opp = S().user(oppOf(g, me)) || { id: '?', name: '?' }, name = opp.id === 'cpu' ? t('common.computer') : opp.name;
    return '<div class="swp' + (RESTORED[g.id] ? ' swp-pop' : '') + '" data-g="' + esc(g.id) + '" role="group" aria-label="' + esc(t('swp.aria', { name: name })) + '"><div class="swp-acts" aria-hidden="true">' +
      swpActions(g, me).map(function (a) { return '<button type="button" class="swp-btn swp-' + a.id + '" data-a="' + a.id + '" tabindex="-1">' + a.icon + '<span>' + esc(a.label) + '</span></button>'; }).join('') +
      '</div><div class="swp-front">' + gameCard(g, me) + '</div></div>';
  }
  function refreshHome() { if (document.body.dataset.route === 'home' && MAT.routes.home.update) MAT.routes.home.update(); }
  function undoText(p) { return p.human ? t('swp.undoHuman', { name: p.name }) : t('swp.undoCpu'); }
  function hideUndo(now) {
    if (!UNDO_EL) return; var el = UNDO_EL; UNDO_EL = null; el.classList.remove('in');
    if (now) { if (el.parentNode) el.parentNode.removeChild(el); } else setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  }
  function showUndo(gid) {
    hideUndo(true); var p = PEND[gid]; if (!p) return;
    var el = document.createElement('div'); el.className = 'undo-bar'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="undo-t">' + esc(undoText(p)) + '</span><button type="button" class="undo-btn">' + esc(t('swp.undo')) + '</button><i class="undo-prog" style="animation-duration:' + UNDO_MS + 'ms"></i>';
    el.querySelector('.undo-btn').addEventListener('click', function () { undoPending(gid); });
    document.body.appendChild(el); UNDO_EL = el; requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
  }
  function undoPending(gid) {
    var p = PEND[gid]; if (!p || p.running) return;
    clearTimeout(p.timer); delete PEND[gid]; RESTORED[gid] = 1; hideUndo(); refreshHome(); setTimeout(function () { RESTORED = {}; }, 700);
  }
  function runPending(gid) {
    var p = PEND[gid]; if (!p || p.running) return; p.running = true; clearTimeout(p.timer); hideUndo();
    var useEnd = p.kind === 'end' && S().games && typeof S().games.end === 'function';
    Promise.resolve().then(function () { return useEnd ? S().games.end(gid) : S().games.resign(gid); })
      .then(function () { delete PEND[gid]; refreshHome(); }, function (e) { delete PEND[gid]; MAT.ui.toast(errMsg(e)); refreshHome(); });
  }
  function flushPending() { Object.keys(PEND).forEach(function (id) { runPending(id); }); }
  function swpCommit(item, kind) {
    var gid = item.getAttribute('data-g'), g = S().games.get(gid), me = S().me(); if (!g || !me) return;
    flushPending();   /* een eerdere, nog niet uitgevoerde beeindiging gaat nu meteen door: er staat altijd maar een ongedaan-maken-balk */
    var opp = S().user(oppOf(g, me.id)) || { id: '?', name: '?' };
    PEND[gid] = { kind: kind, human: opp.id !== 'cpu', name: opp.name, timer: setTimeout(function () { runPending(gid); }, UNDO_MS) };
    showUndo(gid);
    MAT.swipe.collapse(item, function () { refreshHome(); });
  }
  async function swpDraw(gid) {
    var g = S().games.get(gid), me = S().me(); if (!g || !me) return; var opp = S().user(oppOf(g, me.id)) || { name: '?' };
    try {
      var r = await S().games.offerDraw(gid);
      if (r.cpu) MAT.ui.toast(r.accepted ? t('game.cpuAccepts') : t('game.cpuDeclines')); else MAT.ui.toast(t('game.drawSent', { name: opp.name }));
    } catch (e) {
      if (e.code === 'draw_cooldown') MAT.ui.toast(t('game.drawCooldown', { n: e.left }));
      else if (e.code === 'draw_open') MAT.ui.toast(t('game.drawOpen'));
      else if (e.code === 'draw_incoming') MAT.go('game/' + gid);    /* de ander heeft remise voorgesteld: in de partij kun je antwoorden */
      else MAT.ui.toast(errMsg(e));
    }
  }
  function seenShort(u) {
    if (u.online) return '<span class="fh-on">' + esc(t('chat.online')) + '</span>';
    var sn = u.seen || 0; if (!sn) return '';
    var m = Math.max(1, Math.round((Date.now() - sn) / 60000));
    return esc(m < 60 ? t('home.seenMin', { n: m }) : m < 1440 ? t('home.seenHr', { n: Math.round(m / 60) }) : t('home.seenDay', { n: Math.round(m / 1440) }));
  }
  function shortTime(ts) {
    var d = new Date(ts), n = new Date(), L = MAT.i18n.lang;
    try {
      if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString(L, { hour: '2-digit', minute: '2-digit' });
      if (d.toDateString() === new Date(n.getTime() - 86400000).toDateString()) return t('time.yesterday');
      return d.toLocaleDateString(L, { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }
  function chatPreview(l, id) {
    var me = S().me(), txt = (MAT.chat && MAT.chat.preview) ? MAT.chat.preview(l, id) : (l.text || '');
    return (l.from === me.id && !l.del && !(l.reply && l.reply.sys) ? t('home.youPrefix') + ' ' : '') + txt;
  }
  function homeSections() {
    var me = S().me(), list = S().games.list(), out = [];
    var active = list.filter(function (g) { return g.status === 'active' && !PEND[g.id]; });   /* een partij die je net hebt beeindigd is weg, ook al wacht de server nog */
    var mineTurn = function (g) { return turnOf(g) === myColor(g, me.id); };
    active.sort(function (a, b) { return (mineTurn(a) ? 0 : 1) - (mineTurn(b) ? 0 : 1) || b.updated - a.updated; });
    var pend = list.filter(function (g) { return g.status === 'pending'; });
    var inc = pend.filter(function (g) { return g.challenger !== me.id; }), sent = pend.filter(function (g) { return g.challenger === me.id; });
    var mine = active.filter(mineTurn), rest = active.filter(function (g) { return !mineTurn(g); });
    var done = list.filter(function (g) { return g.status === 'finished'; }).slice(0, 3);
    var sec = function (id, html) { out.push([id, html || '']); };
    var L = MAT.i18n.lang, dateStr = ''; try { dateStr = new Date().toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long' }); dateStr = dateStr.charAt(0).toUpperCase() + dateStr.slice(1); } catch (e) {}
    /* kop */
    sec('head', '<header class="home-head fh-head"><div><p class="eyebrow">' + esc(greet()) + '</p><h1 class="h-title">' + esc(me.name) + '</h1>' + (dateStr ? '<p class="fh-date">' + esc(dateStr) + '</p>' : '') + '</div><a class="me-chip" href="#/profile" aria-label="' + esc(t('profile.title')) + '">' + avatar(Object.assign({}, me, { online: false })) + '</a></header>');
    var stt = S().settings ? S().settings() : null;
    sec('notice', stt && stt.announcement ? '<div class="notice" role="note">' + esc(stt.announcement) + '</div>' : '');
    sec('tips', (MAT.neo ? MAT.neo.installTip() : '') + (MAT.push ? MAT.push.homeTip() : ''));
    /* voor jou: uitdagingen en partijen waar je aan zet bent */
    var h = '';
    if (inc.length || mine.length) {
      h += '<h2 class="h-section">' + esc(t('home.foryou')) + ' <span class="badge" aria-label="' + esc(t('home.yourTurn')) + '">' + (inc.length + mine.length) + '</span></h2>';
      if (inc.length) h += '<div class="group">' + inc.map(function (g) { return inviteRow(g, me, true); }).join('') + '</div>';
      if (mine.length) h += '<div class="cards">' + mine.map(function (g) { return swpCard(g, me.id); }).join('') + '</div>';
    }
    sec('todo', h);
    /* gezin (0.9.19): weekmenu, boodschappen en taken; alleen voor gezinsleden (fam.js geeft anders niets terug) */
    var famCard = MAT.fam ? MAT.fam.homeCard() : '';
    sec('fam', famCard ? '<div class="cards">' + famCard + '</div>' : '');
    /* laatste chats */
    h = '';
    if (S().chat && S().chat.last) {
      var items = [];
      S().users().forEach(function (u) { if (u.id !== me.id) items.push({ u: u, l: S().chat.last(u.id) }); });
      (S().groups ? S().groups.list() : []).forEach(function (g) { var gu = S().user(g.id); if (gu) items.push({ u: gu, l: S().chat.last(g.id) }); });
      items = items.filter(function (x) { return x.l; }).sort(function (a, b) { return b.l.ts - a.l.ts; }).slice(0, 3);
      if (items.length) {
        h = '<h2 class="h-section">' + esc(t('home.chats')) + '<a class="h-link" href="#/chat">' + esc(t('home.allChats')) + '</a></h2><div class="group fh-chats">' + items.map(function (x) {
          var n = S().chat.unread(x.u.id);
          return '<a class="row fh-chat' + (n ? ' unread' : '') + '" href="#/chat/' + esc(x.u.id) + '">' + avatar(x.u) + '<div class="row-main"><div class="row-title">' + esc(x.u.name) + '<time>' + esc(shortTime(x.l.ts)) + '</time></div><div class="row-sub' + (n ? ' strong' : '') + '">' + esc(chatPreview(x.l, x.u.id)) + '</div></div>' + (n ? '<span class="chat-count">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</a>';
        }).join('') + '</div>';
      }
    }
    sec('chats', h);
    /* lopende spellen */
    var hero = homeContinue();
    h = '';
    if (rest.length || sent.length || hero) {
      h += '<h2 class="h-section">' + esc(t('home.games')) + '</h2>' + hero;
      if (sent.length) h += '<div class="group">' + sent.map(function (g) { return inviteRow(g, me, false); }).join('') + '</div>';
      if (rest.length) h += '<div class="cards">' + rest.map(function (g) { return swpCard(g, me.id); }).join('') + '</div>';
    } else if (!mine.length && !inc.length) h = '<h2 class="h-section">' + esc(t('home.games')) + '</h2><div class="empty">' + I('crown') + '<p>' + t('home.empty') + '</p></div>';
    sec('running', h);
    /* speel iets */
    var gl = gameLists(), gm = gl.gm, so = gl.so, tiles = gm.map(function (x) { return gameTile(x, false); }).concat(so.map(function (x) { return gameTile(x, true); }));
    /* hooguit 12 vakjes: bij meer dan 12 spellen staan er 11 en is het twaalfde vakje "Meer" (drie puntjes) met een popup met alle spellen (0.9.28) */
    if (tiles.length > 12) tiles = tiles.slice(0, 11).concat(['<button type="button" class="fh-tile fh-more" data-act="home.games" aria-label="' + esc(t('home.moreTitle')) + '">' + I('more') + '<span>' + esc(t('home.more')) + '</span></button>']);
    sec('play', (gm.length || so.length) ? '<h2 class="h-section">' + esc(t('home.play')) + '<a class="h-link" href="#/play">' + esc(t('home.allGames')) + '</a></h2><div class="fh-tiles">' + tiles.join('') + '</div>' : '');
    /* net gespeeld (zonder uitslag of punten) */
    sec('recent', done.length ? '<h2 class="h-section">' + esc(t('home.recent')) + '</h2><div class="group">' + done.map(function (g) {
      var opp = S().user(oppOf(g, me.id)); if (!opp) return '';
      return '<a class="row" href="#/game/' + esc(g.id) + '">' + avatar(opp) + '<div class="row-main"><div class="row-title">' + esc(t('home.withGame', { game: t('game.name.' + gtype(g)), name: opp.id === 'cpu' ? t('common.computer') : opp.name })) + '</div><div class="row-sub">' + esc(t('reason.' + g.reason)) + ' \u00b7 ' + esc(shortTime(g.ended || g.updated)) + '</div></div>' + I('chevron', 'gc-chev') + '</a>';
    }).join('') + '</div>' : '');
    return out;
  }
  /* de spellen op Home: eerst de bordspellen (samen of tegen de computer), dan de spellen voor een speler alleen; uitgezet door de beheerder = weg */
  function gameLists() {
    var on = function (x) { return !S().gameOn || S().gameOn(x); };
    return { gm: ['chess', 'checkers', 'backgammon', 'beverbende', 'connect4', 'tictactoe', 'battleship'].filter(on), so: ['sudoku', 'wordoku', 'murdoku', 'tetris', 'snake', 'solitaire'].filter(on) };
  }
  function gameTile(x, solo) {
    var ic = MAT.boardGames ? MAT.boardGames.icon(x) : '';
    return '<a class="fh-tile" href="' + (solo ? '#/play/' + x : (x === 'beverbende' ? '#/bevnew' : '#/new/' + x)) + '">' + ic + '<span>' + esc(tileName(x)) + '</span></a>';
  }
  MAT.act['home.games'] = function () {
    var gl = gameLists(), sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('home.moreTitle')) + '</h2>' +
      (gl.gm.length ? '<h3 class="gm-h">' + esc(t('home.moreTogether')) + '</h3><div class="fh-tiles gm-all">' + gl.gm.map(function (x) { return gameTile(x, false); }).join('') + '</div>' : '') +
      (gl.so.length ? '<h3 class="gm-h">' + esc(t('home.moreSolo')) + '</h3><div class="fh-tiles gm-all">' + gl.so.map(function (x) { return gameTile(x, true); }).join('') + '</div>' : '') +
      '<button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
    sh.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href]')) MAT.ui.closeSheet(true); });   /* een spel kiezen sluit de popup */
  };
  function inviteRow(g, me, incoming) {
    var opp = S().user(oppOf(g, me.id));
    return '<div class="row invite">' + avatar(opp) + '<div class="row-main"><div class="row-title">' + esc(opp.name) + '</div><div class="row-sub">' + (gtype(g) !== 'chess' ? esc(t('game.name.' + gtype(g))) + ' \u00b7 ' : '') + t(incoming ? 'home.gotSub' : 'home.sentSub', { color: t('color.' + myColor(g, me.id)) }) + '</div></div></div>' +
      '<div class="row-actions">' + (incoming
        ? '<button type="button" class="btn btn-primary btn-sm" data-act="home.respond" data-id="' + g.id + '" data-a="1">' + t('home.accept') + '</button><button type="button" class="btn btn-ghost btn-sm" data-act="home.respond" data-id="' + g.id + '" data-a="0">' + t('home.decline') + '</button>'
        : '<button type="button" class="btn btn-ghost btn-sm" data-act="home.respond" data-id="' + g.id + '" data-a="0">' + t('home.withdraw') + '</button>') + '</div>';
  }
  function homeHtml() { HOME_LAST = {}; return homeSections().map(function (x) { HOME_LAST[x[0]] = x[1]; return '<div class="fh-sec" data-sec="' + x[0] + '">' + x[1] + '</div>'; }).join(''); }
  MAT.routes.home = {
    html: function () { return homeHtml(); },
    mount: function (root) {
      if (MAT.swipe) HOMEW = MAT.swipe.attach(root, { item: '.swp', hint: true, onAction: function (item, id) { if (id === 'draw') swpDraw(item.getAttribute('data-g')); }, onCommit: function (item, id) { swpCommit(item, id); } });
      HOMEV = function () { if (document.visibilityState === 'hidden') flushPending(); };
      document.addEventListener('visibilitychange', HOMEV); window.addEventListener('pagehide', flushPending);
    },
    leave: function () {
      if (HOMEW) { HOMEW.destroy(); HOMEW = null; }
      if (HOMEV) { document.removeEventListener('visibilitychange', HOMEV); window.removeEventListener('pagehide', flushPending); HOMEV = null; }
      flushPending(); hideUndo(true);   /* verlaat je Home binnen de 5 seconden, dan gaat de beeindiging meteen door */
    },
    update: function () {
      var root = document.querySelector('.page-home'); if (!root) return;
      var secs = homeSections(), miss = secs.some(function (x) { return !root.querySelector('[data-sec="' + x[0] + '"]'); });
      if (miss) { root.innerHTML = homeHtml(); return; }
      secs.forEach(function (x) { if (HOME_LAST[x[0]] === x[1]) return; HOME_LAST[x[0]] = x[1]; root.querySelector('[data-sec="' + x[0] + '"]').innerHTML = x[1]; });
    }
  };
  MAT.act['home.new'] = function () { MAT.go('play'); };
  /* "Verder waar je was": je laatste solospel met bewaarde stand, of je laatste partij die nog loopt */
  function homeContinue() {
    var last = MAT.last && MAT.last.get(); if (!last) return '';
    var key = function (k) { return esc(t(k)); };
    if (last.type === 'solo' && MAT.saves) {
      var sv = MAT.saves.local(last.game); if (!sv) return '';
      return '<button type="button" class="hero-card" data-act="home.resume" data-g="' + esc(last.game) + '"><span class="hero-ic">' + (MAT.boardGames ? MAT.boardGames.icon(last.game) : '') + '</span><span class="hero-t"><small>' + key('home.continue') + '</small><b>' + esc(t('game.name.' + last.game)) + '</b><span>' + esc(sv.sum || '') + '</span></span><span class="hero-go">' + I('chevron') + '</span></button>';
    }
    if (last.type === 'game' && last.id) {
      var g = S().games.get(last.id); if (!g || g.status !== 'active') return ''; var me = S().me(), opp = S().user(oppOf(g, me.id)), mine = turnOf(g) === myColor(g, me.id);
      return '<a class="hero-card" href="#/game/' + esc(g.id) + '"><span class="hero-ic">' + (MAT.boardGames ? MAT.boardGames.icon(gtype(g)) : '') + '</span><span class="hero-t"><small>' + key('home.continue') + '</small><b>' + esc(t('game.name.' + gtype(g))) + ' · ' + esc(opp ? opp.name : '') + '</b><span>' + esc(t(mine ? 'home.yourTurn' : 'home.waitFor', { name: opp ? opp.name : '' })) + '</span></span><span class="hero-go">' + I('chevron') + '</span></a>';
    }
    return '';
  }
  MAT.act['home.resume'] = function (el) { MAT._autoResume = el.getAttribute('data-g'); MAT.go('play/' + el.getAttribute('data-g')); };
  MAT.act['home.respond'] = async function (el) {
    var id = el.getAttribute('data-id'), a = el.getAttribute('data-a') === '1';
    try { await S().games.respond(id, a); if (a) MAT.go('game/' + id); } catch (e) { MAT.ui.toast(errMsg(e)); MAT.render({ keepScroll: true }); }
  };

  /* ================= NIEUWE PARTIJ ================= */
  var NEW = { opp: null, color: 'r', level: 1, game: 'chess', tpm: 0 };
  function seg(name, opts, val) {
    return '<div class="segment' + (opts.length > 3 ? ' seg-many' : '') + '" role="radiogroup">' + opts.map(function (o) { return '<button type="button" role="radio" aria-checked="' + (o[0] == val) + '" class="seg' + (o[0] == val ? ' on' : '') + '" data-act="new.set" data-k="' + name + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  MAT.routes['new'] = {
    html: function (r) {
      var gm = (r && r.id) || NEW.game || 'chess'; if (gm !== NEW.game) { NEW.game = gm; NEW.opp = null; }
      var me = S().me(), us = S().users().filter(function (u) { return u.id !== me.id; }).concat([S().user('cpu')]);
      var h = '<header class="topbar"><a class="icon-btn" href="#/play" aria-label="' + t('common.back') + '">' + I('back') + '</a><h1 class="tb-title">' + esc(t('game.name.' + gm)) + '</h1><span class="icon-btn-sp"></span></header>';
      h += '<h2 class="h-section">' + t('new.opponent') + '</h2><div class="group" role="radiogroup">';
      us.forEach(function (u) {
        var busy = S().games.activeWith(u.id, gm);
        var sub = u.id === 'cpu' ? t('profile.cpuNote') : (u.online ? t('chat.online') : '');
        if (busy) h += '<a class="row" href="#/game/' + busy.id + '" aria-label="' + esc(t('new.busyHint', { name: u.name })) + '">' + avatar(u) + '<div class="row-main"><div class="row-title">' + esc(u.name) + '</div><div class="row-sub">' + t('new.busySub') + '</div></div><span class="chip">' + t('new.busy') + '</span></a>';
        else h += '<button type="button" role="radio" aria-checked="' + (NEW.opp === u.id) + '" class="row row-btn' + (NEW.opp === u.id ? ' on' : '') + '" data-act="new.set" data-k="opp" data-v="' + u.id + '">' + avatar(u) + '<span class="row-main"><span class="row-title">' + esc(u.name) + '</span><span class="row-sub">' + esc(String(sub || '')) + '</span></span><span class="radio" aria-hidden="true">' + I('check') + '</span></button>';
      });
      h += '</div>';
            var cLab = MAT.boardGames && MAT.boardGames.colorLabelsOf ? MAT.boardGames.colorLabelsOf(gm) : null;
      h += '<h2 class="h-section">' + (cLab ? cLab.title : t('new.color')) + '</h2>' + seg('color', [['w', cLab ? cLab.w : t('new.white')], ['r', cLab ? cLab.r : t('new.random')], ['b', cLab ? cLab.b : t('new.black')]], NEW.color);
      if (NEW.opp === 'cpu') h += '<h2 class="h-section">' + t('new.level') + '</h2>' + seg('level', [[1, t('lvl.1')], [2, t('lvl.2')], [3, t('lvl.3')]], NEW.level);
      if (gm === 'chess' && NEW.opp && NEW.opp !== 'cpu') h += '<h2 class="h-section">' + t('clock.title') + '</h2>' + seg('tpm', [[0, t('clock.0')], [300000, t('clock.300000')], [3600000, t('clock.3600000')], [86400000, t('clock.86400000')], [259200000, t('clock.259200000')]], NEW.tpm) + '<p class="fine">' + t('new.clockHint') + '</p>';
        h += '<div class="sticky-cta"><button type="button" class="btn btn-primary btn-block" data-act="new.go"' + (NEW.opp ? '' : ' aria-disabled="true"') + '>' + (NEW.opp === 'cpu' ? t('new.start') : t('new.send')) + '</button></div>';
      return h;
    },
    mount: function () {
      var me = S().me();
      if (NEW.opp && (NEW.opp === me.id || S().games.activeWith(NEW.opp, NEW.game))) { NEW.opp = null; MAT.render({ keepScroll: true }); }
    }
  };
  MAT.act['new.set'] = function (el) {
    var k = el.getAttribute('data-k'), v = el.getAttribute('data-v');
    NEW[k] = (k === 'level' || k === 'tpm') ? parseInt(v, 10) : v;
    var y = window.scrollY; document.querySelector('#view').innerHTML = '<div class="page page-new">' + MAT.routes['new'].html({ id: NEW.game }) + '</div>'; window.scrollTo(0, y);
  };
  MAT.act['new.go'] = async function () {
    if (!NEW.opp) { MAT.ui.toast(t('new.pick')); return; }
    try {
      var g = await S().games.challenge(NEW.opp, NEW.color, NEW.level, NEW.game, { tpm: (NEW.game === 'chess' && NEW.opp !== 'cpu') ? NEW.tpm : 0 });
      var opp = NEW.opp; NEW.opp = null;
      if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('new.sent')); MAT.go('home'); }
    } catch (e) {
      if (e.code === 'pair_busy') { MAT.ui.toast(t('err.pair_busy', { name: userName(NEW.opp) })); MAT.go('game/' + e.gameId); }
      else MAT.ui.toast(errMsg(e));
    }
  };

  /* ================= PARTIJ ================= */
  var GS = null;
  function capturedBy(rules) {
    var start = { p: 8, n: 2, b: 2, r: 2, q: 1 }, cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    rules.board().forEach(function (row) { row.forEach(function (p) { if (p && p.type !== 'k') cnt[p.color][p.type]++; }); });
    var v = { p: 1, n: 3, b: 3, r: 5, q: 9 }, out = { w: [], b: [], mat: { w: 0, b: 0 } };
    ['w', 'b'].forEach(function (c) { var other = c === 'w' ? 'b' : 'w'; 'qrbnp'.split('').forEach(function (ty) { var lost = Math.max(0, start[ty] - cnt[other][ty]); for (var i = 0; i < lost; i++) out[c].push(ty); out.mat[c] += lost * v[ty]; }); });
    return out; /* out.w = stukken die wit heeft geslagen */
  }
  function boardState() {
      var vw = GS.view != null, r = vw ? MAT.rules.replay(GS.doc.fen0, GS.doc.moves.slice(0, GS.view)) : GS.rules, pcs = [];
      r.board().forEach(function (row) { row.forEach(function (p) { if (p) pcs.push({ sq: p.square, type: p.type, color: p.color }); }); });
      var chk = null;
      if (r.inCheck()) { var turn = r.turn(); pcs.forEach(function (p) { if (p.type === 'k' && p.color === turn) chk = p.sq; }); }
      var targets = [], last = null;
      if (!vw && GS.sel) { var seen = {}; r.moves({ square: GS.sel, verbose: true }).forEach(function (m) { if (seen[m.to]) return; seen[m.to] = 1; targets.push({ sq: m.to, capture: !!m.captured }); }); }
      if (vw) { var hh = r.history({ verbose: true }), lm = hh.length ? hh[hh.length - 1] : null; last = lm ? { from: lm.from, to: lm.to } : null; }
      else last = GS.doc.last ? { from: GS.doc.last.from, to: GS.doc.last.to } : null;
      return { pieces: pcs, targets: targets, selected: vw ? null : GS.sel, last: last, check: chk, hint: (!vw && GS.hint) ? { from: GS.hint.from, to: GS.hint.to } : null };
    }
    function load() {
    var doc = S().games.get(GS.id);
    if (!doc) return false;
    GS.doc = doc; GS.rules = MAT.rules.replay(doc.fen0, doc.moves);
    GS.me = S().me().id; GS.mc = myColor(doc, GS.me); GS.oppId = oppOf(doc, GS.me); GS.opp = S().user(GS.oppId);
    return true;
  }
  /* tijd per zet: resterende tijd leesbaar maken (dagen en uren, uren en minuten, minuten en seconden, seconden) */
    function fmtLeft(ms) {
      var s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      if (d >= 1) return t('clock.d', { n: d }) + ' ' + t('clock.h', { n: h });
      if (h >= 1) return t('clock.h', { n: h }) + ' ' + t('clock.m', { n: m });
      if (m >= 1) return t('clock.m', { n: m }) + ' ' + t('clock.s', { n: sec });
      return t('clock.s', { n: sec });
    }
    function clockInfo() { var d = GS && GS.doc; return (d && d.status === 'active' && d.tpm > 0) ? S().games.clock(d) : null; }
    function clockHtml(color) {
      var c = clockInfo(); if (!c) return '';
      if (c.turn !== color) return '<span class="pr-clock idle" data-clock="' + color + '">' + esc(t('clock.' + c.tpm)) + '</span>';
      return '<span class="pr-clock' + (c.left < Math.min(600000, c.tpm * 0.1) ? ' low' : '') + '" data-clock="' + color + '" title="' + esc(t('clock.title')) + '">' + esc(fmtLeft(c.left)) + '</span>';
    }
    function tickClock() {
      if (!GS) return; var c = clockInfo(); if (!c) return;
      document.querySelectorAll('.page-game [data-clock]').forEach(function (el) {
        if (el.getAttribute('data-clock') !== c.turn) return;
        el.textContent = fmtLeft(c.left); el.classList.toggle('low', c.left < Math.min(600000, c.tpm * 0.1));
      });
      if (c.left <= 0 && !GS.clockDone) { GS.clockDone = true; try { if (S().refresh) S().refresh(); } catch (e) {} setTimeout(function () { if (GS) refresh(); }, 700); }
    }
    function playerRow(u, color, isMe) {
      var doc = GS.doc, cap = capturedBy(GS.rules), active = doc.status === 'active' && turnOf(doc) === color;
      var diff = cap.mat[color] - cap.mat[color === 'w' ? 'b' : 'w'];
      var sub = u.id === 'cpu' ? lvlName(doc.level) : '';
      return avatar(u, active ? 'av-turn' : '') + '<div class="pr-main"><div class="pr-name">' + esc(isMe ? t('common.you') : u.name) + (sub ? ' <span class="pr-rating">' + esc(sub) + '</span>' : '') + '</div>' +
        '<div class="pr-cap">' + cap[color].map(function (ty) { return MAT.pieceIcon(ty, color === 'w' ? 'b' : 'w'); }).join('') + (diff > 0 ? '<span class="pr-diff">+' + diff + '</span>' : '') + '</div></div>' +
        clockHtml(color) + (active ? '<span class="turn-dot" aria-hidden="true"></span>' : '');
    }
    /* lijst met gespeelde zetten die je kunt doorlopen: tik op een zet om de stand daarna te zien; het bord tikken brengt je terug naar nu */
    function movesStrip() {
      var sans = GS.doc.sans || [], n = sans.length, cur = GS.view != null ? GS.view : n, h = '';
      h += '<button type="button" class="mv-nav" data-act="game.view.prev" aria-label="' + esc(t('game.prevMove')) + '"' + (cur <= 0 ? ' disabled' : '') + '>' + I('back') + '</button>';
      h += '<div class="mv-list" role="list">';
      if (!n) h += '<span class="mv-empty">' + esc(t('game.noMoves')) + '</span>';
      for (var i = 0; i < n; i++) {
        if (i % 2 === 0) h += '<span class="mv-no">' + (i / 2 + 1) + '.</span>';
        h += '<button type="button" role="listitem" class="mv' + (i + 1 === cur ? ' on' : '') + '" data-act="game.view" data-ply="' + (i + 1) + '">' + esc(sans[i]) + '</button>';
      }
      h += '</div>';
      h += GS.view != null ? '<button type="button" class="mv-live" data-act="game.view.live">' + esc(t('game.live')) + '</button>' : '';
      h += '<button type="button" class="mv-nav" data-act="game.view.next" aria-label="' + esc(t('game.nextMove')) + '"' + (cur >= n ? ' disabled' : '') + '>' + I('chevron') + '</button>';
      return h;
    }
    function statusText() {
      var d = GS.doc, r = GS.rules;
      if (GS.view != null) return esc(t('game.viewing', { n: GS.view, m: d.moves.length }));
      if (d.status === 'pending') return d.challenger === GS.me ? t('game.pending') : t('home.invitedYou', { name: esc(GS.opp.name) });
      if (d.status === 'declined') return t('err.not_active');
      if (d.status === 'finished') return overTitle() + ' · ' + t('reason.' + d.reason);
      var mine = r.turn() === GS.mc, s = '';
      if (r.inCheck()) s = '<b class="st-check">' + t('game.check') + '</b> ';
      s += mine ? t('game.yourTurn') : (GS.oppId === 'cpu' ? t('game.thinking') : t('game.waitFor', { name: esc(GS.opp.name) }));
      if (d.draw && d.draw.by === GS.me) s += '<span class="st-sub">' + t('game.drawSent', { name: esc(GS.opp.name) }) + '</span>';
      if (d.takeback && d.takeback.by === GS.me) s += '<span class="st-sub">' + t('game.takebackSent', { name: esc(GS.opp.name) }) + '</span>';
      var hint = r.status().hint;
      if (hint && mine) s += '<span class="st-sub">' + t('game.hint.' + hint) + '</span>';
      if (GS.hint && mine) s += '<span class="st-sub st-tip"><b>' + esc(t('tip.on', { san: GS.hint.san })) + '</b>' + (GS.hint.why && GS.hint.why.length ? ' · ' + esc(GS.hint.why.join('. ')) : '') + '</span>';
      if (GS.cpuNote && mine) s += '<span class="st-sub st-note">' + esc(t('game.cpuPlayed', { san: GS.cpuNote.san })) + (GS.cpuNote.text ? ': ' + esc(GS.cpuNote.text) : '') + '</span>';
      return s;
    }
    function overTitle() {
    var d = GS.doc; if (d.result === '1/2-1/2') return t('over.draw');
    var win = (d.result === '1-0') === (GS.mc === 'w');
    return win ? t('over.win') : t('over.loss', { name: esc(GS.oppId === 'cpu' ? t('common.computer') : GS.opp.name) });
  }
  function actions() {
      var d = GS.doc, rp = (GS.replay && GS.replay.ply === d.ply && !GS.board.noCine) ? '<button type="button" class="btn btn-ghost btn-sm" data-act="game.replay">' + I('refresh') + '<span>' + t('game.replay') + '</span></button>' : '';
      if (d.status === 'pending') {
        if (d.challenger === GS.me) return '<button type="button" class="btn btn-ghost" data-act="game.respond" data-a="0">' + t('home.withdraw') + '</button>';
        return '<button type="button" class="btn btn-primary" data-act="game.respond" data-a="1">' + t('home.accept') + '</button><button type="button" class="btn btn-ghost" data-act="game.respond" data-a="0">' + t('home.decline') + '</button>';
      }
      if (d.status === 'finished') return rp + '<button type="button" class="btn btn-primary" data-act="game.rematch">' + t('over.rematch') + '</button><a class="btn btn-ghost" href="#/home">' + t('over.home') + '</a>';
      if (d.status !== 'active') return '<a class="btn btn-ghost" href="#/home">' + t('over.home') + '</a>';
      var tip = (GS.oppId === 'cpu' && GS.view == null && GS.rules.turn() === GS.mc && !GS.busy) ? '<button type="button" class="btn btn-ghost btn-sm" data-act="game.tip">' + I('info') + '<span>' + t(GS.hint ? 'tip.hide' : 'tip.button') + '</span></button>' : '';
      return rp + tip;
    }
    function paint() {
      var root = document.querySelector('.page-game'); if (!root || !GS) return;
      var top = GS.mc === 'b' ? 'w' : 'b';
      var ttl = GS.oppId === 'cpu' ? t('common.computer') + ' \u00b7 ' + lvlName(GS.doc.level) : t('game.vs', { name: GS.opp.name }), te = root.querySelector('#g-title');
      if (te && te.textContent !== ttl) te.textContent = ttl;
      setHtml(root.querySelector('#g-opp'), playerRow(GS.opp, top, false));
      setHtml(root.querySelector('#g-me'), playerRow(S().user(GS.me), GS.mc || 'w', true));
      var mvs = root.querySelector('#g-moves');
      if (mvs && setHtml(mvs, movesStrip())) {
        var on = mvs.querySelector('.mv.on'), lst = mvs.querySelector('.mv-list');
        if (lst) lst.scrollLeft = on ? on.offsetLeft - lst.clientWidth / 2 + on.offsetWidth / 2 : lst.scrollWidth;
      }
      setHtml(root.querySelector('#g-status'), statusText());
      setHtml(root.querySelector('#g-actions'), actions());
    }
  /* 0.9.9: het bord en de tekst eromheen worden alleen vervangen als er echt iets veranderd is (anders knipperde en haperde het bij elke verversing) */
  function setBoard(force) {
    var st = boardState(), sg = JSON.stringify(st) + '|' + (GS.mc || '');
    if (!force && sg === GS.bsig) return; GS.bsig = sg; GS.board.set(st);
  }
  function refresh() {
    if (!GS || !load()) { MAT.go('home'); return; }
    var orient = GS.mc || 'w'; if (GS.orient !== orient) { GS.orient = orient; GS.board.setOrientation(orient); GS.bsig = null; }
    if (GS.sel && GS.rules.turn() !== GS.mc) GS.sel = null;
    setBoard(); paint(); afterRefresh();
  }
  function afterRefresh() {
      var d = GS.doc;
      if (d.status === 'active' && d.draw && d.draw.by !== GS.me && GS.drawSeen !== d.draw.ply + ':' + d.draw.by) { GS.drawSeen = d.draw.ply + ':' + d.draw.by; showDrawIncoming(); }
      if (d.status === 'active' && d.takeback && d.takeback.by !== GS.me && GS.tbSeen !== d.takeback.by + ':' + d.takeback.ply + ':' + d.takeback.at) { GS.tbSeen = d.takeback.by + ':' + d.takeback.ply + ':' + d.takeback.at; showTakebackIncoming(); }
      if (d.status === 'active' && d.takebackDeclined === GS.me && GS.tbDenySeen !== d.updated) { GS.tbDenySeen = d.updated; MAT.ui.toast(t('game.takebackDenied', { name: GS.opp.name })); }
      if (d.status === 'finished') { var k = 'mat.seen.' + d.id; var seen = false; try { seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) {} if (!seen && !GS.busy) setTimeout(showOver, 250); }
      scheduleCpu();
    }
    function scheduleCpu() {
    var d = GS.doc;
    if (GS.oppId !== 'cpu' || d.status !== 'active' || GS.busy || GS.rules.turn() === GS.mc || GS.cpuT) return;
    GS.cpuT = setTimeout(async function () {
      GS.cpuT = 0; if (!GS) return;
      GS.busy = true;
      try {
        await MAT.util.sleep(30);
        var uci = MAT.engine.bestMove(GS.rules, d.level, MAT.util.hash(d.id + ':' + d.ply));
        var res = await S().moves.submit(d.id, uci, d.ply, true); GS.cpuNote = cpuNote(d.fen, uci, res);
        await playOut(res);
      } catch (e) { console.error(e); MAT.ui.toast(errMsg(e)); }
      GS && (GS.busy = false); GS && refresh();
    }, 420);
  }
  /* Uitleg van de zet van de computer (feiten uit de stelling), bv. "Pf3: Brengt een stuk in het spel" */
    function cpuNote(fenBefore, uci, res) {
      try { var why = MAT.engine.explainText(MAT.engine.explain(fenBefore, uci)), sans = (res && res.game && res.game.sans) || []; return { san: sans.length ? sans[sans.length - 1] : uci, text: why.join('. ') }; } catch (e) { return null; }
    }
    async function playOut(res) {
      var bs = GS.board.state || {}, before = { pieces: (bs.pieces || []).map(function (p) { return { sq: p.sq, type: p.type, color: p.color }; }), targets: [], selected: null, last: bs.last || null, check: bs.check || null, hint: null };
      GS.view = null; GS.hint = null;
      var prevDoc = GS.doc; GS.doc = res.game; GS.rules = MAT.rules.replay(res.game.fen0, res.game.moves);
      var next = boardState(); GS.doc = prevDoc;
      var seed = MAT.util.hash(res.game.id + ':' + res.game.ply), sans = res.game.sans || [], san = sans.length ? sans[sans.length - 1] : '';
      var hud = GS.board.noCine ? null : MAT.cinematic.overlay(GS.board, res.move, san);
      var settings = MAT.cinematic.read(), speed = settings.speed === 'fast' ? .6 : settings.speed === 'cinematic' ? 1.55 : 1;
      if (settings.effects === 'off' || (settings.effects === 'special' && res.move.flags !== 'e' && !res.move.promotion)) {
        GS.board.set(next);
      } else {
        await GS.board.animateMove(res.move, next, seed, speed);
      }
      if (hud) { MAT.cinematic.close(); MAT.cinematic.sound(); }
      if (GS) GS.bsig = JSON.stringify(next) + '|' + (GS.mc || '');
      if (GS) GS.replay = hud ? { mv: res.move, san: san, before: before, next: next, seed: seed, speed: speed, ply: res.game.ply } : null;
    }
    async function doMove(from, to) {
    var opts = GS.rules.moves({ square: from, verbose: true }).filter(function (m) { return m.to === to; });
    if (!opts.length) return;
    var promo = null;
    if (opts.some(function (m) { return m.promotion; })) { promo = await askPromotion(GS.mc); if (!promo) return; }
    GS.sel = null; GS.hint = null; GS.cpuNote = null; GS.view = null; GS.busy = true;
    var uci = from + to + (promo || '');
    try { var res = await S().moves.submit(GS.id, uci, GS.doc.ply); await playOut(res); }
    catch (e) { MAT.ui.toast(errMsg(e)); }
    if (GS) { GS.busy = false; refresh(); }
  }
  function askPromotion(color) {
    return new Promise(function (resolve) {
      var done = false;
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + t('game.promote') + '</h2><div class="promo">' + ['q', 'r', 'b', 'n'].map(function (p) { return '<button type="button" class="promo-btn" data-p="' + p + '" aria-label="' + p + '">' + MAT.pieceIcon(p, color) + '</button>'; }).join('') + '</div>',
        { onClose: function () { if (!done) { done = true; resolve(null); } } });
      sh.querySelectorAll('[data-p]').forEach(function (b) { b.addEventListener('click', function () { done = true; MAT.ui.closeSheet(true); resolve(b.getAttribute('data-p')); }); });
    });
  }
  var lastNudge = 0;
  function onTap(sq) {
    if (!GS || GS.busy) return;
      if (GS.view != null) { GS.view = null; GS.sel = null; refresh(); return; }
    var d = GS.doc, r = GS.rules;
    if (d.status !== 'active') { if (d.status === 'pending') MAT.ui.toast(t('game.pending')); return; }
    if (!GS.mc) return;
    if (r.turn() !== GS.mc) { if (Date.now() - lastNudge > 1500) { lastNudge = Date.now(); MAT.ui.toast(t('game.notYourTurn', { name: GS.oppId === 'cpu' ? t('common.computer') : GS.opp.name })); } return; }
    if (GS.sel && GS.sel !== sq) {
      var legal = r.moves({ square: GS.sel, verbose: true }).some(function (m) { return m.to === sq; });
      if (legal) { doMove(GS.sel, sq); return; }
    }
    var p = r.get(sq);
    if (p && p.color === GS.mc && GS.sel !== sq && r.moves({ square: sq }).length) GS.sel = sq; else GS.sel = null;
    setBoard();
  }
  function showDrawIncoming() {
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + t('game.drawIncoming', { name: esc(GS.opp.name) }) + '</h2><p class="sheet-text">' + t('game.drawIncomingSub') + '</p>' +
      '<div class="btn-stack"><button type="button" class="btn btn-primary" data-r="1">' + t('home.accept') + '</button><button type="button" class="btn btn-ghost" data-r="0">' + t('game.keepPlaying') + '</button></div>');
    sh.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', async function () {
        MAT.ui.closeSheet(true);
        try { await S().games.answerDraw(GS.id, b.getAttribute('data-r') === '1'); } catch (e) { MAT.ui.toast(errMsg(e)); }
        refresh();
      });
    });
  }
  function showOver() {
    if (!GS) return;
    var d = GS.doc;
    var sh = MAT.ui.sheet('<div class="over"><div class="over-mark ' + (d.result === '1/2-1/2' ? 'is-draw' : ((d.result === '1-0') === (GS.mc === 'w') ? 'is-win' : 'is-loss')) + '">' + I(d.result === '1/2-1/2' ? 'half' : 'crown') + '</div>' +
      '<h2 class="sheet-title center">' + overTitle() + '</h2><p class="sheet-text center">' + t('reason.' + d.reason) + (d.reason === 'resign' && d.resignedBy !== GS.me ? ' · ' + esc(GS.opp.name) : '') + '</p>' +
      '<div class="btn-stack"><button type="button" class="btn btn-primary" data-act="game.rematch">' + t('over.rematch') + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + t('over.view') + '</button></div></div>');
  }
  var chessRoute;
  chessRoute = {
    html: function () {
      return '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + t('common.back') + '">' + I('back') + '</a><h1 class="tb-title" id="g-title"></h1><span class="tb-right"><button type="button" class="icon-btn" data-act="game.more" aria-label="' + t('common.more') + '">' + I('more') + '</button></span></header>' +
        '<div class="game-layout"><div class="game-main"><div class="player-row" id="g-opp"></div><div class="board-wrap" id="g-board"></div><div class="board-tools" id="g-tools"></div><div class="player-row" id="g-me"></div><div class="mvstrip" id="g-moves"></div>' +
        '<p class="g-status" id="g-status" aria-live="polite"></p><div class="g-actions" id="g-actions"></div></div>' +
        '<aside class="game-side"><section class="game-chat" id="g-chat" hidden></section></aside></div>';
    },
    mount: function (root, r) {
      GS = { id: r.id, sel: null, busy: false, cpuT: 0, view: null, hint: null, cpuNote: null, replay: null, clockDone: false };
        GS.clockT = setInterval(tickClock, 1000);
      if (!load()) { MAT.go('home'); return; }
      GS.board = MAT.boardView.create(root.querySelector('#g-board'), { onTap: onTap }); GS.board.setDesign(boardDesign()); paintTools();
      window.__MAT_BOARD = GS.board;
      refresh();
      if (MAT.chat && MAT.chat.mountInline && GS && GS.oppId !== 'cpu') { var cb = root.querySelector('#g-chat'); if (cb) { cb.hidden = false; MAT.chat.mountInline(cb, GS.oppId); } }
    },
    update: function () { if (!GS || GS.busy) return; var prevPly = GS.doc.ply, d = S().games.get(GS.id); if (GS.view == null && d && d.ply === prevPly + 1 && d.last) { GS.busy = true; var res = { game: d, move: d.last }; GS.sel = null; playOut(res).then(function () { if (GS) { GS.busy = false; refresh(); } }); } else refresh(); },
    leave: function () { if (MAT.chat && MAT.chat.destroyInline) MAT.chat.destroyInline(); if (GS) { clearTimeout(GS.cpuT); clearInterval(GS.clockT); if (MAT.cinematic) MAT.cinematic.close(); if (GS.board) GS.board.destroy(); } GS = null; window.__MAT_BOARD = null; }
  };
  function canTakeback() {
      var d = GS && GS.doc; if (!d || d.status !== 'active' || d.takeback || !GS.mc || GS.busy) return false;
      if (!MAT.referee.takebackPlies(d, GS.me)) return false;
      return GS.oppId === 'cpu' || ((d.tbUsed || {})[GS.me] || 0) < MAT.referee.TAKEBACK_MAX;
    }
    MAT.act['game.takeback'] = async function () {
      MAT.ui.closeSheet(true); if (!GS) return;
      try {
        var r = await S().games.requestTakeback(GS.id);
        GS.hint = null; GS.cpuNote = null; GS.view = null; GS.sel = null; GS.replay = null;
        MAT.ui.toast(r.cpu ? t('game.takebackDone') : t('game.takebackSent', { name: GS.opp.name }));
      } catch (e) { MAT.ui.toast(errMsg(e, { max: e.max })); }
      refresh();
    };
    function showTakebackIncoming() {
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + t('game.takebackIncoming', { name: esc(GS.opp.name) }) + '</h2><p class="sheet-text">' + t('game.takebackIncomingSub') + '</p>' +
        '<div class="btn-stack"><button type="button" class="btn btn-primary" data-r="1">' + t('game.takebackAllow') + '</button><button type="button" class="btn btn-ghost" data-r="0">' + t('game.takebackDeny') + '</button></div>');
      sh.querySelectorAll('[data-r]').forEach(function (b) {
        b.addEventListener('click', async function () {
          MAT.ui.closeSheet(true);
          try { await S().games.answerTakeback(GS.id, b.getAttribute('data-r') === '1'); if (GS) { GS.replay = null; GS.view = null; } } catch (e) { MAT.ui.toast(errMsg(e)); }
          if (GS) refresh();
        });
      });
    }
    MAT.act['game.tip'] = async function () {
      if (!GS || GS.busy || !GS.doc || GS.doc.status !== 'active' || GS.rules.turn() !== GS.mc) return;
      if (GS.oppId !== 'cpu') { MAT.ui.toast(t('tip.cpuOnly')); return; }
      GS.view = null;
      if (GS.hint) { GS.hint = null; refresh(); return; }
      GS.busy = true; MAT.ui.toast(t('tip.thinking')); await MAT.util.sleep(40);
      var h = null; try { h = MAT.engine.hint(GS.rules); } catch (e) { console.error(e); }
      if (!GS) return; GS.busy = false;
      if (h) GS.hint = { from: h.from, to: h.to, san: h.san, why: MAT.engine.explainText(h.why) }; else MAT.ui.toast(t('tip.none'));
      refresh();
    };
    MAT.act['game.view'] = function (el) {
      MAT.ui.closeSheet(true); if (!GS || GS.busy) return; var k = parseInt(el.getAttribute('data-ply'), 10), n = GS.doc.moves.length;
      GS.sel = null; GS.view = (isNaN(k) || k >= n) ? null : Math.max(0, k); refresh();
    };
    MAT.act['game.view.prev'] = function () { if (!GS || GS.busy) return; var n = GS.doc.moves.length, cur = GS.view != null ? GS.view : n; GS.sel = null; GS.view = Math.max(0, cur - 1); refresh(); };
    MAT.act['game.view.next'] = function () { if (!GS || GS.busy) return; var n = GS.doc.moves.length, cur = GS.view != null ? GS.view : n; GS.sel = null; GS.view = (cur + 1 >= n) ? null : cur + 1; refresh(); };
    MAT.act['game.view.live'] = function () { if (!GS) return; GS.view = null; refresh(); };
    /* nog eens kijken: dezelfde slag met dezelfde scène, vanaf de stand vlak voor de zet */
    MAT.act['game.replay'] = async function () {
      if (!GS || !GS.replay || GS.busy || !GS.board || GS.board.noCine) return; var R = GS.replay; GS.busy = true; GS.view = null; GS.hint = null; GS.sel = null;
      try { GS.board.set(R.before); var hud = MAT.cinematic.overlay(GS.board, R.mv, R.san, true); await GS.board.animateMove(R.mv, R.next, R.seed, R.speed); if (hud) { MAT.cinematic.close(); MAT.cinematic.sound(); } }
      catch (e) { console.error(e); }
      if (GS) { GS.busy = false; refresh(); }
    };
    /* werkbalk onder het bord: in schuin 3D staat er uitleg en een knop om de camera terug te zetten; in elke weergave staat de keuze 3D / Boven / 2D */
    function paintTools() {
      var box = document.getElementById('g-tools'); if (!box || !GS || !GS.board) return; var k = GS.board.kind, tilt = k === '3d';
      var sw = '<div class="view-switch" role="radiogroup" aria-label="' + esc(t('view.title')) + '">' + [['3d', t('view.tilt')], ['top', t('view.top')], ['2d', t('view.flat')]].map(function (o) {
        return '<button type="button" role="radio" aria-checked="' + (k === o[0]) + '" data-act="game.view.set" data-v="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
      box.className = 'board-tools' + (tilt ? '' : ' only-switch');
      box.innerHTML = tilt ? '<span class="bt-note">' + t('game.boardHelp') + ' <button type="button" data-act="game.camera.reset">' + t('game.resetView') + '</button></span>' + sw : sw;
    }
    MAT.act['game.view.set'] = function (el) {
      if (!GS || !GS.board) return; var v = el.getAttribute('data-v'); if (GS.busy && GS.board.skipAnimation) GS.board.skipAnimation();
      if (GS.board.setView(v)) { GS.replay = v === '2d' ? null : GS.replay; paintTools(); setBoard(true); paint(); }
    };
    MAT.act['game.camera.reset'] = function () { if(GS && GS.board) GS.board.resetCamera(); };
  MAT.act['game.respond'] = async function (el) { try { await S().games.respond(GS.id, el.getAttribute('data-a') === '1'); } catch (e) { MAT.ui.toast(errMsg(e)); } if (el.getAttribute('data-a') === '1') refresh(); else MAT.go('home'); };
  MAT.act['game.draw'] = async function () {
    try {
      var r = await S().games.offerDraw(GS.id);
      if (r.cpu) MAT.ui.toast(r.accepted ? t('game.cpuAccepts') : t('game.cpuDeclines'));
      else MAT.ui.toast(t('game.drawSent', { name: GS.opp.name }));
    } catch (e) {
      if (e.code === 'draw_cooldown') MAT.ui.toast(t('game.drawCooldown', { n: e.left }));
      else if (e.code === 'draw_open') MAT.ui.toast(t('game.drawOpen'));
      else if (e.code === 'draw_incoming') showDrawIncoming();
      else MAT.ui.toast(errMsg(e));
    }
    refresh();
  };
  MAT.act['game.more'] = function () {
    var d = GS && GS.doc, act = d && d.status === 'active', human = GS && GS.oppId !== 'cpu';
    MAT.ui.sheet('<div class="menu">' + (act ? '<button type="button" class="menu-item" data-act="game.drawMenu">' + I('half') + '<span>' + t('game.offerDraw') + '</span></button>' : '') +
      (act && canTakeback() ? '<button type="button" class="menu-item" data-act="game.takeback">' + I('refresh') + '<span>' + t('game.takeback') + '</span></button>' : '') + '<button type="button" class="menu-item" data-act="game.notation">' + I('list') + '<span>' + t('game.notation') + '</span></button>' +
      (human ? '<button type="button" class="menu-item" data-act="pick.game" data-opp="' + esc(GS.oppId) + '">' + I('swords') + '<span>' + esc(t('game.otherWith', { name: GS.opp.name })) + '</span></button>' : '') + '</div>' +
      (act ? '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-act="game.resign">' + I('flag') + '<span>' + t('game.resign') + '</span></button></div>' : '') +
      '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>');
  };
  MAT.act['game.drawMenu'] = function () { MAT.ui.closeSheet(true); setTimeout(function () { MAT.act['game.draw'](); }, 120); };
  MAT.act['game.resign'] = async function () {
    MAT.ui.closeSheet(true);
    await MAT.util.sleep(240);
    var ok = await MAT.ui.confirmDlg({ title: t('game.resign'), text: t('game.resignQ'), ok: t('game.resign'), danger: true });
    if (!ok) return;
    try { await S().games.resign(GS.id); } catch (e) { MAT.ui.toast(errMsg(e)); }
    refresh();
  };
  MAT.act['game.notation'] = function () {
    var sans = GS.doc.sans || [], rows = '';
    for (var i = 0; i < sans.length; i += 2) rows += '<li><span class="n-no">' + (i / 2 + 1) + '.</span><button type="button" class="n-mv" data-act="game.view" data-ply="' + (i + 1) + '">' + esc(sans[i]) + '</button>' + (sans[i + 1] ? '<button type="button" class="n-mv" data-act="game.view" data-ply="' + (i + 2) + '">' + esc(sans[i + 1]) + '</button>' : '<span></span>') + '</li>';
    MAT.ui.sheet('<h2 class="sheet-title">' + t('game.notation') + '</h2>' + (rows ? '<ol class="notation">' + rows + '</ol>' : '<p class="sheet-text">' + t('game.noMoves') + '</p>') + '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>');
  };
  MAT.act['game.rematch'] = async function () {
    MAT.ui.closeSheet(true);
    var opp = GS.oppId, col = GS.mc === 'w' ? 'b' : 'w', lvl = GS.doc.level;
    try { var g = await S().games.challenge(opp, col, lvl, 'chess', { tpm: (GS.doc && GS.doc.tpm) || 0 }); if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('new.sent')); MAT.go('home'); } }
    catch (e) { if (e.code === 'pair_busy') { MAT.go('game/' + e.gameId); } else MAT.ui.toast(errMsg(e)); }
  };

  /* ================= PROFIEL ================= */
  var curRoute = null;
  function routeFor(r) { var d = S().games.get(r.id), ty = (d && d.type) || 'chess'; return ty === 'chess' ? chessRoute : ((MAT.boardGames && MAT.boardGames.routes[ty]) || chessRoute); }
  MAT.routes.game = {
    html: function (r) { curRoute = routeFor(r); return curRoute.html(r); },
    mount: function (root, r) { if (MAT.last) { var d = S().games.get(r.id); if (d && d.status === 'active') MAT.last.set({ type: 'game', id: r.id, game: d.type || 'chess' }); } if (curRoute && curRoute.mount) curRoute.mount(root, r); },
    update: function (r) { if (curRoute && curRoute.update) curRoute.update(r); },
    leave: function () { var c = curRoute; curRoute = null; if (c && c.leave) c.leave(); }
  };

  /* ================= PROFIEL (0.9.9): alles wat bij elkaar hoort bij elkaar =================
     Bovenaan jij (tik op je foto om hem te wijzigen), daaronder Uiterlijk, Schaken en spellen, Meldingen, Over HEEO en Uitloggen. */
  var LOCK_SVG = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15.2" r="1.1"/></svg>';
  /* 0.9.11: de kleurkiezer: de vijf vaste kleuren, de acht nieuwe en een eigen kleur (kleurkiezer van het toestel) */
  var OLDACC = ['amber', 'cyan', 'violet', 'emerald', 'rose'];
  function swatchesHtml() {
    if (!MAT.accent) return '';
    var cur = MAT.accent.get(), h = '<div class="swatches" role="group" aria-label="' + esc(t('accent.title')) + '">';
    MAT.accent.list.forEach(function (a) {
      if (a === 'custom') {
        h += '<label class="sw-custom' + (cur === 'custom' ? ' on' : '') + '" style="' + (cur === 'custom' ? 'background:' + esc(MAT.accent.custom()) + ';' : '') + '"><input type="color" id="acc-custom" value="' + esc(MAT.accent.custom()) + '" aria-label="' + esc(t('accent.custom')) + '">' + (cur === 'custom' ? '' : '') + '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></label>';
        return;
      }
      var hx = OLDACC.indexOf(a) < 0 ? MAT.accent.hex(a) : '';
      h += '<button type="button" class="sw-' + a + '"' + (hx ? ' style="background:linear-gradient(135deg,color-mix(in srgb,' + hx + ' 55%,#fff),' + hx + ')"' : '') + ' data-act="accent.set" data-v="' + a + '" aria-label="' + esc(t('accent.' + a)) + '" aria-pressed="' + (cur === a) + '"></button>';
    });
    return h + '</div>';
  }
  function bgRow(tg) {
    var nm = MAT.look ? MAT.look.name(tg) : '';
    return '<button type="button" class="row row-btn" data-act="look.bg" data-t="' + tg + '" data-bgrow="' + tg + '"><span class="bg-row-ic">' + '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10.5" r="1.7"/><path d="M21 16l-5-5-8 8"/></svg>' + '</span><span class="row-main"><span class="row-title">' + esc(t('bg.row.' + tg)) + '</span><span class="row-sub">' + esc(nm) + '</span></span>' + I('chevron', 'gc-chev') + '</button>';
  }
  var CAM_SVG = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>';
  function seg2(act, opts, cur) {
    return '<div class="segment" role="radiogroup">' + opts.map(function (o) { var on = o[0] === cur; return '<button type="button" role="radio" aria-checked="' + on + '" class="seg' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function setRow(label, inner) { return '<div class="pf-set"><span class="pf-lab">' + esc(label) + '</span>' + inner + '</div>'; }
  function navRow(act, icon, title, sub, extra) { return '<button type="button" class="row row-btn" data-act="' + act + '"><span class="row-ic">' + icon + '</span><span class="row-main"><span class="row-title">' + esc(title) + '</span>' + (sub ? '<span class="row-sub">' + esc(sub) + '</span>' : '') + '</span>' + (extra || I('chevron', 'gc-chev')) + '</button>'; }
  MAT.routes.profile = {
    html: function () {
      var me = S().me(), V = MAT.VERSION, server = S().mode === 'server', L = MAT.i18n.lang;
      var h = '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + t('common.back') + '">' + I('back') + '</a><h1 class="tb-title">' + t('profile.title') + '</h1><span class="icon-btn-sp"></span></header>';
      /* jij */
      h += '<div class="pf-head"><button type="button" class="pf-avatar" data-act="prof.avatar" aria-label="' + esc(t('profile.changePhoto')) + '">' + avatar(Object.assign({}, me, { online: false }), 'av-xl') + '<span class="pf-cam">' + CAM_SVG + '</span></button><h2 class="h-title">' + esc(me.name) + '</h2>' +
        (server && S().profile ? '<button type="button" class="pf-about" data-act="prof.about">' + esc(me.about || t('profile.aboutEmpty')) + '</button>' : '') + '<p class="pf-hint">' + esc(t('profile.tapPhoto')) + '</p></div>';
      /* uiterlijk */
      h += '<h2 class="h-section">' + t('profile.sec.look') + '</h2><div class="group pf-card">' +
        setRow(t('profile.theme'), seg2('theme.set', [['auto', t('theme.auto')], ['day', t('theme.day')], ['night', t('theme.night')]], MAT.theme ? MAT.theme.get() : 'auto')) +
        setRow(t('accent.title'), swatchesHtml()) +
        setRow(t('profile.lang'), seg2('prof.lang', [['nl', 'Nederlands'], ['en', 'English']], L)) + '</div>';
      /* achtergronden */
      if (MAT.look) h += '<h2 class="h-section">' + t('profile.sec.bg') + '</h2><div class="group">' + bgRow('app') + bgRow('chat') + '</div>';
      /* schaken en spellen */
      h += '<h2 class="h-section">' + t('profile.sec.games') + '</h2><div class="group">' +
        navRow('prof.design', I('crown'), t('profile.design'), t('profile.designSub')) + navRow('cinematic.settings', I('swords'), t('profile.fights'), t('profile.fightsSub')) +
        (MAT.look ? '<label class="row look-sw"><span class="row-ic">' + I('chip') + '</span><span class="row-main"><span class="row-title">' + esc(t('focus.title')) + '</span><span class="row-sub">' + esc(t('focus.sub')) + '</span></span><input type="checkbox" class="tog" role="switch" data-look="focus"' + (MAT.look.focusOn() ? ' checked' : '') + '></label>' : '') + '</div>';
      /* meldingen */
      if (MAT.push && server) h += '<h2 class="h-section">' + t('push.title') + '</h2><div class="group">' + navRow('push.open', MAT.push.icon, t('push.title'), t('push.rowSub')) + '</div>';
      /* account: je eigen code en uitloggen bij elkaar */
      h += '<h2 class="h-section">' + t('profile.sec.account') + '</h2><div class="group">' + (server && S().pin ? navRow('code.change', LOCK_SVG, t('code.change'), t('code.changeSub')) : '') + '<button type="button" class="row row-btn danger" data-act="prof.logout"><span class="row-ic">' + I('logout') + '</span><span class="row-main"><span class="row-title">' + t('profile.logout') + '</span></span></button></div>';
      /* over HEEO */
      h += '<h2 class="h-section">' + t('profile.sec.about') + '</h2><div class="group">' +
        navRow('prof.privacy', I('shield'), t('profile.privacy'), '') + navRow('prof.versions', I('info'), t('profile.versions'), '') + navRow('prof.reload', I('refresh'), t('profile.reload'), '', '') + '</div>';
      /* beheer */
      if (me.role === 'admin' && server) h += '<h2 class="h-section">' + t('admin.title') + '</h2><div class="group"><a class="row row-btn" href="#/admin"><span class="row-ic">' + I('shield') + '</span><span class="row-main"><span class="row-title">' + t('admin.open') + '</span><span class="row-sub">' + t('admin.openSub') + '</span></span>' + I('chevron', 'gc-chev') + '</a></div>';
      if (me.role === 'admin' && S().mode === 'demo') h += '<h2 class="h-section">' + t('profile.admin') + '</h2><div class="group"><button type="button" class="row row-btn danger" data-act="prof.reset"><span class="row-ic">' + I('trash') + '</span><span class="row-main"><span class="row-title">' + t('profile.reset') + '</span></span></button></div>';
      h += '<p class="version-line">HEEO ' + esc(V.version) + ' \u00b7 ' + esc(V.date) + ' \u00b7 ' + (S().mode === 'demo' ? 'demo' : 'server') + '</p>';
      return h;
    }
  };
  MAT.act['cinematic.settings'] = function () {
    var st=MAT.cinematic.read();
    var sh=MAT.ui.sheet('<h2 class="sheet-title">Gevechten en geluid</h2><label>Gevechten<select id="cin-effects" class="cin-select"><option value="all">Alle slagen</option><option value="special">Bijzondere slagen</option><option value="off">Uit</option></select></label><label>Snelheid<select id="cin-speed" class="cin-select"><option value="fast">Snel</option><option value="normal">Normaal</option><option value="cinematic">Filmisch</option></select></label><label>Wanneer<select id="cin-scope" class="cin-select"><option value="all">Elke slag</option><option value="check">Alleen bij schaak</option><option value="queen">Alleen bij de dame</option></select></label><label>Geluid<select id="cin-sound" class="cin-select"><option value="off">Uit</option><option value="on">Aan</option></select></label><button type="button" class="btn btn-primary btn-block mt" id="cin-save">Opslaan</button>');
    sh.querySelector('#cin-effects').value=st.effects;sh.querySelector('#cin-scope').value=st.scope||'all';sh.querySelector('#cin-speed').value=st.speed;sh.querySelector('#cin-sound').value=st.sound?'on':'off';
    sh.querySelector('#cin-save').onclick=function(){st.effects=sh.querySelector('#cin-effects').value;st.scope=sh.querySelector('#cin-scope').value;st.speed=sh.querySelector('#cin-speed').value;st.sound=sh.querySelector('#cin-sound').value==='on';MAT.cinematic.save(st);MAT.ui.closeSheet(true);MAT.ui.toast('Instellingen opgeslagen');};
  };
  MAT.act['prof.design'] = function () {
    var sh=MAT.ui.sheet('<h2 class="sheet-title">Design</h2><p class="sheet-text">Kies de uitstraling van jouw schaakstukken.</p><select class="cin-select" id="design-choice"><option value="obsidian">Obsidiaan</option><option value="marble">Marmer</option><option value="royal">Koninklijk goud</option></select><button type="button" class="btn btn-primary btn-block mt" id="design-save">Opslaan</button>');
    sh.querySelector('#design-choice').value=boardDesign();
    sh.querySelector('#design-save').onclick=function(){try{localStorage.setItem('mat.board.design',sh.querySelector('#design-choice').value);}catch(e){} MAT.ui.closeSheet(true);MAT.ui.toast('Design opgeslagen');};
  };
  MAT.act['prof.avatar'] = function () {
    var me = S().me(), busy = false, server = S().mode === 'server' && !!S().avatar;
    var sh = MAT.ui.sheet('<h2 class="sheet-title center">' + esc(t('profile.photoTitle')) + '</h2><div class="pf-preview">' + avatar(Object.assign({}, me, { online: false }), 'av-xl') + '</div><p class="sheet-text center">' + esc(t(server ? 'profile.photoSrv' : 'profile.photoLocal')) + '</p>' +
      '<label class="btn btn-primary btn-block" for="avatar-file">' + CAM_SVG + '<span>' + esc(t('profile.photoPick')) + '</span></label><input type="file" id="avatar-file" class="vh" accept="image/*" aria-label="' + esc(t('profile.photoPick')) + '">' +
      '<p class="sheet-text center" id="avatar-msg" role="status" aria-live="polite"></p><button type="button" class="btn btn-ghost btn-block" id="avatar-clear">' + esc(t('profile.photoRemove')) + '</button>');
    var msg = sh.querySelector('#avatar-msg'), input = sh.querySelector('#avatar-file'), clear = sh.querySelector('#avatar-clear');
    function say(t) { msg.textContent = t; }
    function finish() { MAT.ui.closeSheet(true); MAT.render({ keepScroll: true }); MAT.ui.toast('Profielfoto bijgewerkt'); }
    function why(e) {
      var c = e && e.code;
      if (c === 'network') return 'Geen verbinding met de server. Probeer het zo opnieuw.';
      if (c === 'auth') return 'Je bent uitgelogd. Log opnieuw in.';
      if (c === 'unknown_action') return 'De server is nog niet bijgewerkt (mat_lib.js op de iMac).';
      if (c === 'bad_avatar') return 'De server accepteert deze foto niet. Kies een andere foto.';
      if (e && e.message === 'storage') return 'Opslaan op dit toestel lukt niet.';
      return 'Opslaan mislukt' + (c ? ' (' + c + ')' : '') + '.';
    }
    async function save(data) {
      if (server) { await S().avatar.save(data); }
      else { try { if (data) localStorage.setItem('mat.avatar.' + me.id, data); else localStorage.removeItem('mat.avatar.' + me.id); } catch (e) { throw new Error('storage'); } }
      if (server) { try { localStorage.removeItem('mat.avatar.' + me.id); } catch (e) {} }
    }
    function busyOn(on) { busy = on; input.disabled = on; clear.disabled = on; }
    input.onchange = function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f || busy) return;
      if (f.type && f.type.indexOf('image/') !== 0) { say('Kies een afbeelding.'); return; }
      busyOn(true); say('Foto verwerken\u2026');
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = async function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h), SIZE = 128;
          if (!w || !h) throw new Error('empty');
          var c = document.createElement('canvas'); c.width = c.height = SIZE;
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE);
          x.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, SIZE, SIZE); /* vierkant uitsnijden, niet vervormen */
          var data = c.toDataURL('image/jpeg', 0.72);
          if (data.indexOf('data:image/jpeg;base64,') !== 0) throw new Error('format');
          say('Opslaan\u2026'); await save(data); finish();
        } catch (e) { busyOn(false); say(e && e.message === 'format' ? 'Dit toestel kan de foto niet omzetten.' : why(e)); }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); busyOn(false); say('Deze afbeelding is niet leesbaar. Kies een JPEG of PNG.'); };
      img.src = url;
    };
    clear.onclick = async function () { if (busy) return; busyOn(true); say('Verwijderen\u2026'); try { await save(''); finish(); } catch (e) { busyOn(false); say(why(e)); } };
  };
  MAT.act['admin.add'] = function () {
    if (!S().me() || S().me().role !== 'admin' || !S().admin) return;
    var sh=MAT.ui.sheet('<h2 class="sheet-title">Nieuwe speler</h2><p class="sheet-text">Maak een speler aan met een eigen viercijferige pincode.</p><label>Naam<input class="cin-select" id="admin-name" maxlength="30" autocomplete="off"></label><label>Pincode<input class="cin-select" id="admin-pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password"></label><button type="button" class="btn btn-primary btn-block mt" id="admin-save">Speler toevoegen</button>');
    var btn=sh.querySelector('#admin-save');btn.onclick=async function(){var name=sh.querySelector('#admin-name').value.trim(),pin=sh.querySelector('#admin-pin').value;if(!name||!/^[0-9]{4}$/.test(pin)){MAT.ui.toast('Vul naam en vier cijfers in');return;}btn.disabled=true;try{await S().admin.addUser(name,pin);sh.querySelector('#admin-pin').value='';await S().refresh();MAT.ui.closeSheet(true);MAT.ui.toast('Speler toegevoegd');}catch(e){MAT.ui.toast('Toevoegen mislukt: '+(e.code||'onbekend'));}finally{btn.disabled=false;}};
  };
  MAT.act['prof.about'] = function () {
    var me = S().me(), sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('profile.about')) + '</h2><p class="sheet-text">' + esc(t('profile.aboutText')) + '</p><input class="cin-select" id="about-in" maxlength="80" value="' + esc(me.about || '') + '" placeholder="' + esc(t('profile.aboutPh')) + '"><div class="btn-stack"><button type="button" class="btn btn-primary" id="about-save">' + esc(t('adm.save')) + '</button></div>');
    sh.querySelector('#about-save').onclick = async function () { this.disabled = true; try { await S().profile.setAbout(sh.querySelector('#about-in').value); MAT.ui.closeSheet(true); MAT.ui.toast(t('adm.saved')); MAT.render({ keepScroll: true }); } catch (e) { this.disabled = false; MAT.ui.toast(errMsg(e)); } };
  };
  MAT.act['prof.lang'] = function (el) { MAT.i18n.setLang(el.getAttribute('data-v')); MAT.render({ keepScroll: true }); };
  /* ================= EIGEN CODE KIEZEN OF WIJZIGEN (0.9.10) =================
     Twee manieren: na het eerste inloggen met een code van de beheerder ("first": de oude code is al bekend, je kiest alleen de nieuwe) en via het profiel
     ("change": eerst je huidige code, dan een nieuwe, dan nog eens). */
  function weakPinC(p) {
    var i, same = true, up = true, down = true, d; p = String(p);
    for (i = 1; i < 4; i++) { d = +p.charAt(i) - +p.charAt(i - 1); if (d !== 0) same = false; if (d !== 1) up = false; if (d !== -1) down = false; }
    return same || up || down || p.slice(0, 2) === p.slice(2) || p === '2580' || p === '1357' || p === '2468';
  }
  function pinSheet(opt) {
    opt = opt || {}; var first = opt.mode === 'first', steps = opt.old ? ['new', 'again'] : ['old', 'new', 'again'], si = 0, vals = { old: opt.old || '', nw: '' }, cur = '', busy = false;
    var keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="key" data-k="' + n + '">' + n + '</button>'; }).join('');
    var sh = MAT.ui.sheet('<div class="pin pin-sheet"><h2 class="sheet-title center">' + esc(t(first ? 'code.welcome' : 'code.change')) + '</h2>' + (first ? '<p class="sheet-text center ps-intro">' + esc(t('code.welcomeText')) + '</p>' : '') +
      '<p class="ps-step" id="ps-step"></p><p class="pin-msg" id="ps-msg" role="status" aria-live="polite"></p><div class="pin-dots" id="ps-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="keypad">' + keys + '<span></span><button type="button" class="key" data-k="0">0</button><button type="button" class="key key-del" data-k="del" aria-label="' + esc(t('common.erase')) + '">' + I('del') + '</button></div>' +
      '<button type="button" class="btn btn-ghost btn-block ps-skip" data-act="code.later">' + esc(t(first ? 'code.later' : 'common.cancel')) + '</button></div>', { noFocus: true });
    var dots = sh.querySelectorAll('#ps-dots i'), msg = sh.querySelector('#ps-msg'), stepEl = sh.querySelector('#ps-step');
    function paint() { dots.forEach(function (d, i) { d.classList.toggle('on', i < cur.length); }); stepEl.textContent = t('code.step.' + steps[si]); }
    function say(k, p, err) { msg.textContent = k ? t(k, p) : ''; msg.classList.toggle('err', !!err); }
    function shake() { var d = sh.querySelector('#ps-dots'); if (!d) return; d.classList.add('shake'); setTimeout(function () { d.classList.remove('shake'); }, 450); }
    function go(step, key, err) { si = steps.indexOf(step); cur = ''; paint(); say(key, null, err); if (err) shake(); }
    async function submit() {
      busy = true; say('code.saving');
      try {
        await S().pin.change(vals.old, vals.nw); MAT.ui.closeSheet(true); MAT.ui.toast(t('code.done'));
      } catch (e) {
        busy = false;
        if (e.code === 'wrong_pin') go(steps.indexOf('old') >= 0 ? 'old' : 'new', 'code.wrong', true);
        else if (e.code === 'locked') { go(steps[0], null); say('code.locked', { s: e.seconds }, true); shake(); }
        else if (e.code === 'weak_pin') go('new', 'code.weak', true);
        else if (e.code === 'same_pin') go('new', 'code.same', true);
        else if (e.code === 'network') go('again', 'err.network', true);
        else go('new', 'code.error', true);
        return;
      }
      busy = false;
    }
    function done4() {
      var step = steps[si];
      if (step === 'old') { vals.old = cur; go('new'); }
      else if (step === 'new') {
        if (weakPinC(cur)) { go('new', 'code.weak', true); return; }
        if (vals.old && cur === vals.old) { go('new', 'code.same', true); return; }
        vals.nw = cur; go('again');
      } else { if (cur !== vals.nw) { go('new', 'code.mismatch', true); return; } submit(); }
    }
    function press(k) {
      if (busy || !document.body.contains(sh)) return;
      if (k === 'del') cur = cur.slice(0, -1); else if (cur.length < 4) cur += k;
      say(''); paint(); if (cur.length === 4) setTimeout(done4, 120);
    }
    sh.querySelectorAll('.key').forEach(function (b) { b.addEventListener('click', function () { press(b.getAttribute('data-k')); }); });
    var kb = function (e) { if (!document.body.contains(sh)) { document.removeEventListener('keydown', kb); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key >= '0' && e.key <= '9' && e.key.length === 1) press(e.key); else if (e.key === 'Backspace') press('del'); };
    document.addEventListener('keydown', kb); paint();
  }
  MAT.act['code.change'] = function () { if (S().pin) pinSheet({ mode: 'change' }); };
  MAT.act['code.later'] = function () { MAT.ui.closeSheet(); };
  MAT.act['prof.logout'] = function () { var go = function () { S().logout(); MAT.go('login'); }; if (MAT.push && MAT.push.beforeLogout) MAT.push.beforeLogout().then(go, go); else go(); };
  MAT.act['prof.reload'] = function () { MAT.fullReload(); };
  MAT.act['prof.privacy'] = function () { MAT.ui.sheet('<h2 class="sheet-title">' + t('profile.privacy') + '</h2><p class="sheet-text">' + t(S().mode === 'demo' ? 'profile.privacyText' : 'profile.privacyServer') + '</p><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>'); };
  MAT.act['prof.versions'] = function () {
    var L = MAT.i18n.lang;
    MAT.ui.sheet('<h2 class="sheet-title">' + t('profile.versions') + '</h2><ul class="versions">' + MAT.HISTORY.map(function (v) { return '<li><b>' + esc(v.version) + '</b><span>' + esc(v.date) + '</span><p>' + esc(v[L] || v.nl) + '</p></li>'; }).join('') + '</ul><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + t('common.close') + '</button>');
  };
  MAT.act['prof.reset'] = async function () {
    var ok = await MAT.ui.confirmDlg({ title: t('profile.reset'), text: t('profile.resetQ'), ok: t('common.delete'), danger: true });
    if (!ok) return;
    try { S().resetDemo(); MAT.ui.toast('OK'); MAT.render(); } catch (e) { MAT.ui.toast(errMsg(e)); }
  };
})();
