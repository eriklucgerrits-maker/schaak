/* MAT 0.7 – chat tussen spelers: overzicht (#/chat), gesprek (#/chat/<speler>) en een chatblad tijdens de partij.
   Eén gesprek per paar. De server bewaart de berichten; hier staat alleen de weergave. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); };
  var S = function () { return MAT.store; };
  var CS = null; /* open chatblad: { oid } */
  var SVG = {
    chat: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>',
    send: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    back: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    chev: '<svg class="ic gc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };
  function api() { return S() && S().chat; }
  function av(u, cls) {
    var ph = u && u.avatarData, on = u && u.online ? 'av-online ' : '';
    if (ph) return '<span class="av av-photo ' + on + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    return '<span class="av ' + on + (cls || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  function lang() { return (MAT.i18n && MAT.i18n.lang) || 'nl'; }
  function hhmm(ts) { try { return new Date(ts).toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(ts) {
    var now = Date.now(), k = dayKey(ts);
    if (k === dayKey(now)) return t('chat.today'); if (k === dayKey(now - 86400000)) return t('chat.yesterday');
    try { return new Date(ts).toLocaleDateString(lang(), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return k; }
  }
  function errMsg(e) { var k = 'chat.err.' + (e && e.code), m = t(k); return m === k ? t('chat.err.generic') : m; }
  function msgsHtml(oid, rev) {
    var me = S().me().id, list = api().thread(oid), out = '', prev = null, rows = [];
    if (!list.length) return '<p class="chat-empty">' + esc(t('chat.empty')) + '</p>';
    list.forEach(function (m) {
      var dk = dayKey(m.ts), first = !prev || dayKey(prev.ts) !== dk, mine = m.from === me, cont = !first && prev.from === m.from && m.ts - prev.ts < 120000;
      rows.push({ m: m, dk: dk, first: first, cont: cont, mine: mine }); prev = m;
    });
    function one(r) { return '<div class="chat-row ' + (r.mine ? 'mine' : 'theirs') + (r.cont ? ' cont' : '') + '"><div class="chat-bubble">' + esc(r.m.text) + '<span class="chat-time">' + esc(hhmm(r.m.ts)) + '</span></div></div>'; }
    function day(r) { return '<div class="chat-day">' + esc(dayLabel(r.m.ts)) + '</div>'; }
    if (!rev) { rows.forEach(function (r) { if (r.first) out += day(r); out += one(r); }); return out; }
    /* nieuwste bovenaan: de dagkop komt onder de berichten van die dag */
    for (var i = rows.length - 1; i >= 0; i--) { out += one(rows[i]); if (rows[i].first) out += day(rows[i]); }
    return out;
  }
  function status(u) { return '<span class="chat-head-sub' + (u && u.online ? ' on' : '') + '">' + esc(t(u && u.online ? 'chat.online' : 'chat.offline')) + '</span>'; }
  function composer() {
    return '<form class="chat-composer" autocomplete="off"><input class="chat-input" type="text" enterkeyhint="send" maxlength="500" placeholder="' + esc(t('chat.placeholder')) + '" aria-label="' + esc(t('chat.placeholder')) + '"><button type="submit" class="chat-send" aria-label="' + esc(t('chat.send')) + '" disabled>' + SVG.send + '</button></form>';
  }
  function bindComposer(root, oid) {
    var form = root.querySelector('.chat-composer'), input = form.querySelector('.chat-input'), btn = form.querySelector('.chat-send'), busy = false;
    function sync() { btn.disabled = busy || !input.value.trim(); }
    input.addEventListener('input', sync);
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault(); var txt = input.value.trim(); if (!txt || busy) return;
      busy = true; sync();
      try { await api().send(oid, txt); input.value = ''; } catch (e) { MAT.ui.toast(errMsg(e)); }
      busy = false; sync();
      if (window.matchMedia && !window.matchMedia('(pointer:coarse)').matches) input.focus();
    });
    root.querySelectorAll('[data-quick]').forEach(function (b) {
      b.addEventListener('click', async function () { try { await api().send(oid, b.getAttribute('data-quick')); } catch (e) { MAT.ui.toast(errMsg(e)); } });
    });
    return input;
  }

  /* ---------- overzicht ---------- */
  function inboxInner() {
    var me = S().me(), c = api();
    if (!c) return '<div class="empty"><p>' + esc(t('chat.demo')) + '</p></div>';
    var us = S().users().filter(function (u) { return u.id !== me.id; });
    if (!us.length) return '<div class="empty"><p>' + esc(t('chat.noPlayers')) + '</p></div>';
    us.forEach(function (u) { u._last = c.last(u.id); });
    us.sort(function (a, b) { return (b._last ? b._last.ts : 0) - (a._last ? a._last.ts : 0) || String(a.name).localeCompare(String(b.name)); });
    return '<div class="group">' + us.map(function (u) {
      var l = u._last, n = c.unread(u.id), prev = l ? (l.from === me.id ? t('chat.youPrefix') : '') + l.text : t('chat.none');
      return '<a class="row" href="#/chat/' + esc(u.id) + '">' + av(u) + '<div class="row-main"><div class="row-title">' + esc(u.name) + '</div><div class="chat-prev' + (n ? ' unread' : '') + '">' + esc(prev) + '</div></div>' +
        '<div class="chat-meta">' + (l ? '<span>' + esc(hhmm(l.ts)) + '</span>' : '') + (n ? '<span class="chat-count" aria-label="' + n + '">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</div></a>';
    }).join('') + '</div>';
  }
  /* ---------- gesprek ---------- */
  function convHtml(oid) {
    var u = S().user(oid);
    if (!api() || !u || oid === 'cpu') return '<header class="topbar"><a class="icon-btn" href="#/chat" aria-label="' + esc(t('common.back')) + '">' + SVG.back + '</a><h1 class="tb-title">' + esc(t('chat.title')) + '</h1><span class="icon-btn-sp"></span></header><div class="empty"><p>' + esc(t(!api() ? 'chat.demo' : 'chat.cpu')) + '</p></div>';
    var g = S().games.activeWith ? S().games.activeWith(oid) : null;
    return '<header class="topbar"><a class="icon-btn" href="#/chat" aria-label="' + esc(t('common.back')) + '">' + SVG.back + '</a>' +
      '<div class="chat-head" id="chat-head">' + av(u) + '<div class="chat-head-text"><span class="chat-head-name">' + esc(u.name) + '</span>' + status(u) + '</div></div>' +
      (g && g.status === 'active' ? '<a class="chat-link" href="#/game/' + esc(g.id) + '">' + esc(t('chat.toGame')) + '</a>' : '<span class="icon-btn-sp"></span>') + '</header>' +
      '<div class="chat-list" id="chat-list" data-sig="">' + msgsHtml(oid) + '</div>' + composer();
  }
  function sigOf(oid) { var l = api().thread(oid); return l.length + ':' + (l.length ? l[l.length - 1].id : ''); }
  function nearBottom() { return window.innerHeight + (window.scrollY || 0) >= document.body.scrollHeight - 140; }
  function toBottom() { window.scrollTo(0, document.body.scrollHeight); }
  function refreshConv(oid, force) {
    var box = document.getElementById('chat-list'); if (!box || !api()) return;
    var s = sigOf(oid), head = document.getElementById('chat-head');
    if (head) { var u = S().user(oid); if (u) { var sub = head.querySelector('.chat-head-sub'); if (sub) sub.outerHTML = status(u); } }
    if (force || box.getAttribute('data-sig') !== s) {
      var stick = nearBottom() || !box.getAttribute('data-sig'), last = api().last(oid), mine = last && last.from === S().me().id;
      box.innerHTML = msgsHtml(oid); box.setAttribute('data-sig', s);
      if (stick || mine) toBottom();
    }
    api().markRead(oid); if (MAT.menu) MAT.menu.refresh();
  }
  MAT.routes.chat = {
    html: function (r) { return r.id ? convHtml(r.id) : '<header class="home-head"><div><h1 class="h-title">' + esc(t('chat.title')) + '</h1></div></header><div class="chat-inbox" id="chat-inbox">' + inboxInner() + '</div>'; },
    mount: function (root, r) {
      if (!r.id || !api()) return;
      bindComposer(root, r.id); refreshConv(r.id, true); toBottom();
    },
    update: function (r) {
      if (r.id) refreshConv(r.id, false);
      else { var el = document.getElementById('chat-inbox'); if (el) el.innerHTML = inboxInner(); }
    }
  };

  /* ---------- chatblad tijdens de partij ---------- */
  function sheetHtml(oid) {
    var u = S().user(oid);
    var quick = [1, 2, 3, 4, 5].map(function (i) { var q = t('chat.q' + i); return '<button type="button" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('');
    return '<div class="chat-sheet-head" id="chat-head">' + av(u) + '<div class="chat-head-text"><span class="chat-head-name">' + esc(u.name) + '</span>' + status(u) + '</div></div>' +
      '<div class="chat-list" id="chat-list" data-sig="">' + msgsHtml(oid) + '</div><div class="chat-quick">' + quick + '</div>' + composer();
  }
  function listScroll() { var l = document.querySelector('.chat-sheet .chat-list'); if (l) l.scrollTop = l.scrollHeight; }
  function updateSheet() {
    if (!CS || !api()) return; var sh = document.querySelector('.chat-sheet'); if (!sh) { CS = null; return; }
    var box = sh.querySelector('.chat-list'), s = sigOf(CS.oid), u = S().user(CS.oid), sub = sh.querySelector('.chat-head-sub');
    if (u && sub) sub.outerHTML = status(u);
    if (box.getAttribute('data-sig') !== s) { var stick = box.scrollTop + box.clientHeight >= box.scrollHeight - 60 || !box.getAttribute('data-sig'); box.innerHTML = msgsHtml(CS.oid); box.setAttribute('data-sig', s); if (stick) listScroll(); }
    api().markRead(CS.oid); if (MAT.menu) MAT.menu.refresh();
  }
  /* ---------- chat onder het bord (nieuwste bovenaan, invoer bovenaan) ---------- */
  var INL = null;
  function inlineHtml(oid) {
    var u = S().user(oid), quick = [1, 2, 3, 4, 5].map(function (i) { var q = t('chat.q' + i); return '<button type="button" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('');
    return '<div class="chat-inline"><div class="chat-inline-head"><span class="chat-inline-ic">' + SVG.chat + '</span><span class="chat-inline-title">' + esc(t('chat.with', { name: u ? u.name : '?' })) + '</span>' + status(u) + '<a class="chat-expand" href="#/chat/' + esc(oid) + '" aria-label="' + esc(t('chat.open')) + '">' + SVG.chev + '</a></div>' +
      composer() + '<div class="chat-quick">' + quick + '</div><div class="chat-list chat-list-inline" data-sig="" data-noswipe>' + msgsHtml(oid, true) + '</div></div>';
  }
  function updateInline() {
    if (!INL || !api()) return; var box = INL.box;
    if (!box || !document.body.contains(box)) { INL = null; return; }
    var list = box.querySelector('.chat-list'), s = sigOf(INL.oid), u = S().user(INL.oid), sub = box.querySelector('.chat-head-sub');
    if (u && sub) sub.outerHTML = status(u);
    if (list.getAttribute('data-sig') !== s) { list.innerHTML = msgsHtml(INL.oid, true); list.setAttribute('data-sig', s); list.scrollTop = 0; }
    if (document.visibilityState === 'visible') api().markRead(INL.oid);
    if (MAT.menu) MAT.menu.refresh();
  }
  MAT.chat = {
    mountInline: function (box, oid) {
      if (!api() || !oid || oid === 'cpu' || !S().user(oid)) { if (box) box.hidden = true; return; }
      box.innerHTML = inlineHtml(oid); box.hidden = false; INL = { box: box, oid: oid }; bindComposer(box, oid); updateInline();
    },
    destroyInline: function () { INL = null; },
    icon: function () { return SVG.chat; },
    openSheet: function (oid) {
      if (!api()) { MAT.ui.toast(t('chat.demo')); return; }
      if (!oid || oid === 'cpu' || !S().user(oid)) { MAT.ui.toast(t('chat.cpu')); return; }
      var sh = MAT.ui.sheet(sheetHtml(oid), { cls: 'chat-sheet', noFocus: true, onClose: function () { CS = null; } });
      CS = { oid: oid }; bindComposer(sh, oid); updateSheet(); listScroll();
    }
  };
  function gameOpp() {
    var r = MAT.route(), g = r.name === 'game' && S().games.get ? S().games.get(r.id) : null, me = S().me();
    if (!g || !me) return null; return g.w === me.id ? g.b : g.w;
  }
  MAT.act['chat.game'] = function () { MAT.chat.openSheet(gameOpp()); };

  /* knop + teller in de partij-kop, na elke weergave */
  if (MAT.onRender) MAT.onRender(function (r) {
    var btn = document.querySelector('[data-act="chat.game"]'); if (!btn) return;
    var opp = r.name === 'game' ? gameOpp() : null, ok = !!(api() && opp && opp !== 'cpu');
    btn.hidden = !ok; var b = btn.querySelector('.tb-badge'); if (!b) return;
    var n = ok ? api().unread(opp) : 0; b.hidden = !n; b.textContent = n ? (n > 9 ? '9+' : String(n)) : '';
  });

  /* nieuw bericht: bijwerken, of een korte melding als je er niet naar kijkt */
  if (S() && S().subscribe) S().subscribe(function (ev) {
    if (CS) updateSheet();
    if (INL) updateInline();
    if (!ev || ev.type !== 'chat' || !ev.msgs) return;
    var r = MAT.route(), shown = {};
    ev.msgs.forEach(function (m) {
      var oid = m.from; if ((CS && CS.oid === oid) || (INL && INL.oid === oid && document.body.contains(INL.box)) || (r.name === 'chat' && r.id === oid)) return;
      var u = S().user(oid), txt = String(m.text || ''); if (txt.length > 60) txt = txt.slice(0, 57) + '…';
      if (!shown[oid]) { shown[oid] = 1; MAT.ui.toast((u ? u.name : '?') + ': ' + txt); }
    });
  });
})();
