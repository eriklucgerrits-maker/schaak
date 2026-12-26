/* MAT 0.9 – chat zoals WhatsApp: overzicht (#/chat), gesprek (#/chat/<speler>) en dezelfde chat onder het bord in een partij.
   Functies: tekst, foto's (slim gecomprimeerd), antwoorden (ook door te vegen), reacties, wijzigen, verwijderen (voor mij / voor iedereen),
   vinkjes (verstuurd, afgeleverd, gelezen), typt…, online / laatst gezien, status, zoeken, ongelezen-regel, eerdere berichten laden, dempen.
   Eén gesprek per paar. De server bewaart alles; hier staat alleen de weergave. */
(function () {
  'use strict';
  var SEARCH_ON = false;   /* 0.9.23: zoeken in een gesprek staat voorlopig uit (knop rechtsboven en item in het infoblad); zet op true om het terug te krijgen */
  var MAT = window.MAT = window.MAT || {};
  var t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; };
  var QUICK = ['\uD83D\uDC4D', '\u2764\uFE0F', '\uD83D\uDE02', '\uD83D\uDE2E', '\uD83D\uDE22', '\uD83D\uDE4F'];
  var REACT = QUICK.concat(['\uD83D\uDD25', '\uD83C\uDF89', '\uD83D\uDC4F', '\uD83D\uDE0E', '\uD83E\uDD14', '\uD83D\uDC40', '\u265F\uFE0F', '\uD83D\uDE05', '\uD83D\uDCAA', '\u2705']);
  var PICK = '\uD83D\uDE00 \uD83D\uDE03 \uD83D\uDE04 \uD83D\uDE01 \uD83D\uDE06 \uD83D\uDE05 \uD83D\uDE02 \uD83E\uDD23 \uD83D\uDE0A \uD83D\uDE07 \uD83D\uDE42 \uD83D\uDE09 \uD83D\uDE0D \uD83E\uDD29 \uD83D\uDE18 \uD83D\uDE0B \uD83D\uDE1C \uD83E\uDD2A \uD83D\uDE0E \uD83E\uDD13 \uD83E\uDD17 \uD83E\uDD14 \uD83E\uDEE1 \uD83D\uDE0F \uD83D\uDE44 \uD83D\uDE2C \uD83D\uDE0C \uD83D\uDE34 \uD83E\uDD2F \uD83D\uDE31 \uD83D\uDE2D \uD83D\uDE22 \uD83D\uDE21 \uD83E\uDD72 \uD83D\uDE2E \uD83D\uDE2F \uD83E\uDD7A \uD83D\uDE33 \uD83D\uDC4D \uD83D\uDC4E \uD83D\uDC4F \uD83D\uDE4C \uD83D\uDE4F \uD83E\uDD1D \uD83D\uDCAA \uD83D\uDC4B \u270C\uFE0F \uD83E\uDD1E \uD83D\uDC4C \uD83D\uDC40 \u2764\uFE0F \uD83D\uDC94 \uD83D\uDD25 \u2728 \uD83C\uDF89 \uD83C\uDFC6 \uD83E\uDD47 \u265F\uFE0F \uD83D\uDC51 \u2694\uFE0F \uD83C\uDFB2 \uD83C\uDFAF \uD83D\uDC0D \uD83E\uDDE9 \u2705 \u274C \u2753 \u2757 \uD83D\uDCAF \uD83D\uDE80 \u2B50 \u2615 \uD83C\uDF7B'.split(' ');
  var ICON = {
    back: '<path d="M15 5l-7 7 7 7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
    send: '<path d="M12 19V5M5 12l7-7 7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9 9.5h.01M15 9.5h.01"/>', cam: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
    img: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>', reply: '<path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 5 5v1"/>', copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>', down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/>', mute: '<path d="M6 17V11a6 6 0 0 1 9-5.2M18 11v6l1.5 2H8M3 3l18 18"/>', chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', retry: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
      users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.5-3.4 2.7-5 5.5-5s5 1.6 5.5 5"/><circle cx="17.2" cy="9.2" r="2.5"/><path d="M15.6 14.3c2.7-.3 4.5 1.1 4.9 4.4"/>',
      userplus: '<circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 19.5c.5-3.5 2.8-5.2 6-5.2s5.5 1.7 6 5.2M19 7v6M16 10h6"/>',
      exit: '<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>'
  };
  function ic(n, c) { return '<svg class="ic ' + (c || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; }
  function api() { return S() && S().chat; }
  function cfg() { var s = S().settings ? S().settings() : null; return (s && s.chat) || { enabled: true, max: 500, perMin: 20, photos: true, edit: 15, del: 48 }; }
  function lang() { return (MAT.i18n && MAT.i18n.lang) || 'nl'; }
  function hhmm(ts) { try { return new Date(ts).toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(ts) {
    var now = Date.now(), k = dayKey(ts); if (k === dayKey(now)) return t('chat.today'); if (k === dayKey(now - 86400000)) return t('chat.yesterday');
    try { return new Date(ts).toLocaleDateString(lang(), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return k; }
  }
  function av(u, cls) {
      if (u && u.group) return '<span class="av av-group ' + (cls || '') + '" data-h="' + (MAT.util.hash(u.id) % 5) + '">' + ic('users') + '</span>';
    var ph = u && u.avatarData, on = u && u.online ? 'av-online ' : '';
    if (ph) return '<span class="av av-photo ' + on + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    return '<span class="av ' + on + (cls || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  function errMsg(e) { var k = 'chat.err.' + (e && e.code), m = t(k); return m === k ? t('chat.err.generic') : m; }
  function seenText(u) {
    if (!u) return ''; if (u.online) return t('chat.online'); if (!u.seen) return t('chat.offline');
    var k = dayKey(u.seen), now = Date.now(); if (k === dayKey(now)) return t('chat.seenToday', { time: hhmm(u.seen) }); if (k === dayKey(now - 86400000)) return t('chat.seenYesterday', { time: hhmm(u.seen) });
    try { return t('chat.seenOn', { date: new Date(u.seen).toLocaleDateString(lang(), { day: 'numeric', month: 'short' }) }); } catch (e) { return t('chat.offline'); }
  }
  function statusLine(u, oid) { if (u && u.group) return groupStatus(u, oid); return api() && api().isTyping(oid) ? '<span class="typing">' + esc(t('chat.typing')) + '<i></i><i></i><i></i></span>' : esc(seenText(u)); }
  function emojiOnly(s) { try { return new RegExp('^(?:\\p{Extended_Pictographic}[\\uFE0F\\u200D]*){1,3}$', 'u').test(String(s).replace(/\s/g, '')); } catch (e) { return false; } }
  /* tekst veilig maken (esc) en daarna links klikbaar maken; nooit ruwe tekst in HTML */
  function fmt(text) { return esc(text).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, '<br>'); }
  var CHK = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12.5l4.5 4.5L15 8"/><path d="M9 15.5l1.5 1.5L21 7.5"/></svg>';
  function tick(m) {
    if (m.pending && m.failed) return '<span class="cm-st fail">' + ic('ban') + '</span>';
    if (m.pending) return '<span class="cm-st pend">' + ic('clock') + '</span>';
    if (m.rd) return '<span class="cm-st read">' + CHK + '</span>';
    if (m.dl) return '<span class="cm-st dlv">' + CHK + '</span>';
    return '<span class="cm-st sent">' + ic('ok') + '</span>';
  }
  function nameOf(id, other) { var me = S().me(), x; if (me && id === me.id) return t('common.you'); if (other && other.group) { x = S().user(id); return x ? x.name : '?'; } return other ? other.name : '?'; }
  function mts(m) { return m.upd || m.ts || 0; }
  function previewText(m) { return m.del ? t('chat.deleted') : m.k === 'i' ? '\uD83D\uDCF7 ' + (m.text || t('chat.photo')) : (m.text || ''); }

  /* ---------- één bericht ---------- */
  function msgHtml(m, c) {
      if (m.reply && m.reply.sys) return sysHtml(m);
    var mine = m.from === c.me, cls = 'cm ' + (mine ? 'mine' : 'theirs') + (c.cont ? ' cont' : '') + (m.del ? ' del' : '') + (m.k === 'i' && !m.del ? ' has-img' : '') + (m.pending ? ' pending' : '') + (c.hit === m.id ? ' hit' : '');
    if (m.del) return '<div class="' + cls + '" data-mid="' + esc(m.id) + '"><div class="cm-b"><span class="cm-t">' + ic('ban') + '<i>' + esc(t('chat.deleted')) + '</i></span><span class="cm-meta">' + esc(hhmm(m.ts)) + '</span></div></div>';
    var h = '<div class="' + cls + '" data-mid="' + esc(m.id) + '"><div class="cm-b">' + ((c.group && !mine && !c.cont) ? '<span class="cm-from" data-h="' + (MAT.util.hash(m.from) % 5) + '">' + esc(nameOf(m.from, c.other)) + '</span>' : '');
    if (m.reply) h += '<div class="cm-q" data-q="' + esc(m.reply.id) + '"><b>' + esc(nameOf(m.reply.from, c.other)) + '</b><span>' + esc(m.reply.k === 'i' ? '\uD83D\uDCF7 ' + (m.reply.text || t('chat.photo')) : m.reply.text) + '</span></div>';
    if (m.k === 'i') h += '<div class="cm-img" data-img="' + esc(m.id) + '" style="aspect-ratio:' + (m.w || 4) + '/' + (m.h || 3) + '"><img alt="' + esc(t('chat.photo')) + '"' + (m.thumb ? ' src="' + esc(m.thumb) + '"' : '') + ' class="blur">' + (m.pending && !m.failed ? '<span class="cm-spin"></span>' : '') + '</div>';
    if (m.text) h += '<div class="cm-t' + (m.k !== 'i' && emojiOnly(m.text) ? ' big' : '') + '">' + fmt(m.text) + '</div>';
    h += '<span class="cm-meta">' + (m.ed ? '<i>' + esc(t('chat.edited')) + '</i> ' : '') + esc(hhmm(m.ts)) + (mine ? tick(m) : '') + '</span>';
    if (m.failed) h += '<div class="cm-fail"><button type="button" data-retry="' + esc(m.id) + '">' + ic('retry') + esc(t('chat.retry')) + '</button><button type="button" data-discard="' + esc(m.id) + '">' + esc(t('chat.discard')) + '</button></div>';
    h += '</div>';
    var rx = m.rx || {}, by = {}, k; for (k in rx) by[rx[k]] = (by[rx[k]] || []).concat([k]);
    var keys = Object.keys(by); if (keys.length) h += '<div class="cm-rx">' + keys.map(function (e) { return '<button type="button" class="rx' + (by[e].indexOf(c.me) >= 0 ? ' mine' : '') + '" data-rx="' + esc(e) + '" aria-label="' + esc(e) + ' ' + by[e].length + '">' + esc(e) + (by[e].length > 1 ? '<b>' + by[e].length + '</b>' : '') + '</button>'; }).join('') + '</div>';
    return h + '</div>';
  }

  /* ---------- lijst met berichten (oudste boven, of nieuwste boven bij rev) ---------- */
  function listHtml(oid, st) {
    var me = S().me().id, other = S().user(oid), list = api().thread(oid), rows = [], prev = null;
    if (!list.length) return '<p class="cv-empty">' + ic('chat') + '<span>' + esc(t('chat.empty')) + '</span></p>';
    list.forEach(function (m) { var first = !prev || dayKey(prev.ts) !== dayKey(m.ts); rows.push({ m: m, first: first, cont: !first && prev.from === m.from && m.ts - prev.ts < 120000 && !m.reply && !(prev.reply && prev.reply.sys) }); prev = m; });
    var nUn = st.divider ? Object.keys(st.unreadIds).length : 0;
    function one(r) { return msgHtml(r.m, { me: me, other: other, cont: r.cont, group: !!(other && other.group), hit: st.hits && st.hits[st.hitIdx] }); }
    function day(r) { return '<div class="cv-day"><span>' + esc(dayLabel(r.m.ts)) + '</span></div>'; }
    function div(r) { return st.divider === r.m.id ? '<div class="cv-unread" id="cv-unread"><span>' + esc(t('chat.unreadN', { n: nUn })) + '</span></div>' : ''; }
    var out = '';
    if (!st.rev) { rows.forEach(function (r) { if (r.first) out += day(r); out += div(r) + one(r); }); }
    else { for (var i = rows.length - 1; i >= 0; i--) { out += one(rows[i]); if (rows[i].first) out += day(rows[i]); } }
    return out;
  }

  /* ---------- foto laden (miniatuur eerst, daarna de echte foto) ---------- */
  function hydrate(host, oid) {
    var by = {}; api().thread(oid).forEach(function (m) { by[m.id] = m; });
    host.querySelectorAll('.cm-img').forEach(function (el) {
      var id = el.getAttribute('data-img'), im = el.querySelector('img'); if (!im) return;
      var loc = api().localMedia(by[id] || { id: id }); if (loc) { im.src = loc; im.classList.remove('blur'); return; }
      if (el.getAttribute('data-ld')) return; el.setAttribute('data-ld', '1');
      api().media(id).then(function (d) { if (d) { im.src = d; im.classList.remove('blur'); } else { el.classList.add('gone'); el.innerHTML = '<span class="cm-gone">' + ic('img') + esc(t('chat.photoGone')) + '</span>'; } }).catch(function () { el.removeAttribute('data-ld'); });
    });
  }
  function viewer(src) {
    return MAT.ui.sheet('<div class="pv"><img alt="" src="' + esc(src) + '"></div><div class="btn-stack"><a class="btn btn-ghost" href="' + esc(src) + '" download="mat-foto.jpg">' + ic('dl') + '<span>' + esc(t('chat.save')) + '</span></a><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>', { cls: 'pv-sheet' });
  }

  /* ---------- de chatweergave zelf ---------- */
  var VIEWS = [];
  function createView(host, oid, opt) {
    opt = opt || {}; var st = { rev: !!opt.rev, oid: oid, reply: null, edit: null, sig: '', divider: null, unreadIds: {}, hits: [], hitIdx: 0, q: '', busy: false };
    var other = S().user(oid), dead = false;
    host.classList.add('cv', opt.inline ? 'cv-inline' : 'cv-page', st.rev ? 'cv-rev' : 'cv-fwd');
    var composer = '<form class="cv-composer" autocomplete="off"><button type="button" class="cv-att" data-a="att" aria-label="' + esc(t('chat.attach')) + '">' + ic('plus') + '</button>' +
      '<div class="cv-field"><textarea class="cv-input" rows="1" maxlength="' + cfg().max + '" enterkeyhint="send" placeholder="' + esc(t('chat.placeholder')) + '" aria-label="' + esc(t('chat.placeholder')) + '"></textarea><button type="button" class="cv-emo" data-a="emo" aria-label="' + esc(t('chat.emoji')) + '">' + ic('smile') + '</button></div>' +
      '<button type="submit" class="cv-send" aria-label="' + esc(t('chat.send')) + '" disabled>' + ic('send') + '</button>' +
      '<input type="file" class="cv-file" accept="image/*" hidden><input type="file" class="cv-cam" accept="image/*" capture="environment" hidden></form>';
    var quick = opt.inline ? '<div class="cv-quick">' + [1, 2, 3, 4, 5].map(function (i) { var q = t('chat.q' + i); return '<button type="button" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '';
    var barH = '<div class="cv-bar" hidden></div>', emoP = '<div class="cv-emojis" hidden></div>', dock = '<div class="cv-dock">' + barH + composer + emoP + '</div>';
    var more = '<button type="button" class="cv-more" hidden>' + esc(t('chat.earlier')) + '</button>', down = '<button type="button" class="cv-down" hidden>' + ic('down') + '<i></i></button>';
    host.innerHTML = opt.inline
      ? '<div class="cv-head"><span class="cv-head-ic">' + ic('chat') + '</span><span class="cv-head-t">' + esc(t('chat.with', { name: other ? other.name : '?' })) + '</span><span class="cv-head-s" data-st></span><a class="cv-exp" href="#/chat/' + esc(oid) + '" aria-label="' + esc(t('chat.open')) + '">' + ic('down', 'rot-90') + '</a></div>' + dock + quick + '<div class="cv-list" data-noswipe></div>' + more + down
      : more + '<div class="cv-list" data-noswipe></div>' + down + dock;
    var $ = function (s) { return host.querySelector(s); }, list = $('.cv-list'), input = $('.cv-input'), send = $('.cv-send'), barEl = $('.cv-bar'), emo = $('.cv-emojis'), downBtn = $('.cv-down'), moreBtn = $('.cv-more');
    if (!cfg().photos) $('.cv-att').hidden = true;
    function scrollBottom() { if (opt.inline) { list.scrollTop = 0; } else { window.scrollTo(0, document.body.scrollHeight); } }
    function nearBottom() { if (opt.inline) return list.scrollTop < 40; return window.innerHeight + (window.scrollY || 0) >= document.body.scrollHeight - 160; }
    function setBar() {
      if (st.edit) { barEl.hidden = false; barEl.className = 'cv-bar edit'; barEl.innerHTML = '<span class="cv-bar-i">' + ic('edit') + '</span><div class="cv-bar-t"><b>' + esc(t('chat.editing')) + '</b><span>' + esc(previewText(st.edit)) + '</span></div><button type="button" data-a="cancel" aria-label="' + esc(t('common.cancel')) + '">' + ic('x') + '</button>'; }
      else if (st.reply) { barEl.hidden = false; barEl.className = 'cv-bar reply'; barEl.innerHTML = '<span class="cv-bar-i">' + ic('reply') + '</span><div class="cv-bar-t"><b>' + esc(t('chat.replyTo', { name: nameOf(st.reply.from, other) })) + '</b><span>' + esc(previewText(st.reply)) + '</span></div><button type="button" data-a="cancel" aria-label="' + esc(t('common.cancel')) + '">' + ic('x') + '</button>'; }
      else { barEl.hidden = true; barEl.innerHTML = ''; }
      send.innerHTML = ic(st.edit ? 'ok' : 'send');
    }
    function syncSend() { send.disabled = st.busy || !input.value.trim(); }
    function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 132) + 'px'; }
    function computeUnread() {
      var me = S().me().id, th = api().thread(oid), first = null; st.unreadIds = {};
      th.forEach(function (m) { if (isUnread(m, oid, me)) { st.unreadIds[m.id] = 1; if (!first) first = m.id; } }); st.divider = first;
    }
    function render(force) {
      var th = api().thread(oid), sig = th.map(function (m) { return m.id + ':' + mts(m) + ':' + (m.rd ? 2 : m.dl ? 1 : 0) + (m.pending ? 'p' : '') + (m.failed ? 'f' : '') + (m.thumb ? 't' : '') + ':' + Object.keys(m.rx || {}).map(function (k) { return k + m.rx[k]; }).join(''); }).join('|') + '#' + (st.divider || '') + '#' + st.q + st.hitIdx;
      other = S().user(oid); var stEl = $('[data-st]'); if (stEl) stEl.innerHTML = statusLine(other, oid);
      if (opt.onStatus) opt.onStatus(other);
      if (!force && sig === st.sig) return false;
      var stick = nearBottom(), firstTime = !st.sig, prevTop = list.scrollTop; st.sig = sig;
      list.innerHTML = listHtml(oid, st); hydrate(list, oid);
      moreBtn.hidden = !api().hasMore(oid) || !th.length;
      if (st.rev) { if (!stick) list.scrollTop = prevTop; }
      else if (firstTime) { var d = $('#cv-unread'); if (d) d.scrollIntoView({ block: 'center' }); else scrollBottom(); }
      else if (stick) scrollBottom();
      return true;
    }
    function markRead() { if (document.visibilityState === 'visible') api().markRead(oid); if (MAT.menu) MAT.menu.refresh(); }
    function updDown() { var far = !nearBottom(); downBtn.hidden = !far; var n = Object.keys(st.unreadIds).filter(function (id) { return api().thread(oid).some(function (m) { return m.id === id && isUnread(m, oid, S().me().id); }); }).length; downBtn.querySelector('i').textContent = n ? String(n > 9 ? '9+' : n) : ''; }
    function afterChange() { render(false); markRead(); updDown(); }
    computeUnread(); render(true); markRead(); updDown();
    if (opt.inline) list.addEventListener('scroll', updDown, { passive: true }); else window.addEventListener('scroll', updDown, { passive: true });
    downBtn.addEventListener('click', function () { scrollBottom(); });

    /* ----- schrijven ----- */
    input.addEventListener('input', function () { syncSend(); grow(); if (input.value.trim() && !st.edit) api().typing(oid); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && !window.matchMedia('(pointer:coarse)').matches) { e.preventDefault(); submit(); } });
    function submit() {
      var txt = input.value.trim(); if (!txt || st.busy) return;
      if (st.edit) {
        var m = st.edit; st.busy = true; syncSend();
        api().edit(m.id, txt).then(function () { st.edit = null; input.value = ''; grow(); setBar(); }).catch(function (e) { MAT.ui.toast(errMsg(e)); }).then(function () { st.busy = false; syncSend(); });
        return;
      }
      var rt = st.reply; st.reply = null; st.divider = null; setBar(); input.value = ''; grow(); syncSend();
      api().send(oid, { text: txt, replyTo: rt }).catch(function (e) { MAT.ui.toast(errMsg(e)); }); st.sig = ''; scrollBottom(); setTimeout(scrollBottom, 60);
    }
    $('.cv-composer').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    host.addEventListener('click', function (e) {
      var q = e.target.closest('[data-quick]'); if (q) { api().send(oid, { text: q.getAttribute('data-quick') }).catch(function (x) { MAT.ui.toast(errMsg(x)); }); st.sig = ''; return; }
      var a = e.target.closest('[data-a]'); if (a) {
        var k = a.getAttribute('data-a');
        if (k === 'cancel') { st.reply = null; st.edit = null; input.value = ''; grow(); syncSend(); setBar(); }
        else if (k === 'att') attachSheet();
        else if (k === 'emo') { emo.hidden = !emo.hidden; if (!emo.hidden && !emo.firstChild) { emo.innerHTML = PICK.map(function (x) { return '<button type="button" data-e="' + esc(x) + '">' + esc(x) + '</button>'; }).join(''); } }
        return;
      }
      var ee = e.target.closest('[data-e]'); if (ee) { var s = input.selectionStart == null ? input.value.length : input.selectionStart; input.value = input.value.slice(0, s) + ee.getAttribute('data-e') + input.value.slice(input.selectionEnd == null ? s : input.selectionEnd); input.focus(); syncSend(); grow(); return; }
      var rt = e.target.closest('[data-retry]'); if (rt) { api().retry(rt.getAttribute('data-retry')).catch(function (x) { MAT.ui.toast(errMsg(x)); }); return; }
      var ds = e.target.closest('[data-discard]'); if (ds) { api().discard(ds.getAttribute('data-discard')); return; }
      var rx = e.target.closest('[data-rx]'); if (rx) { var mid = rx.closest('[data-mid]').getAttribute('data-mid'), mine = rx.classList.contains('mine'); api().react(mid, mine ? '' : rx.getAttribute('data-rx')).catch(function (x) { MAT.ui.toast(errMsg(x)); }); return; }
      var qt = e.target.closest('[data-q]'); if (qt) { jumpTo(qt.getAttribute('data-q')); return; }
      var im = e.target.closest('.cm-img'); if (im && !im.classList.contains('gone')) { var pic = im.querySelector('img'); if (pic && pic.src && pic.src.indexOf('data:') === 0 && !pic.classList.contains('blur')) viewer(pic.src); return; }
      if (e.target.closest('.cv-more')) { loadEarlier(); }
    });
    function jumpTo(id) {
      var el = list.querySelector('[data-mid="' + id + '"]'); if (!el) { MAT.ui.toast(t('chat.notLoaded')); return; }
      el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1400);
    }
    function loadEarlier() {
      moreBtn.disabled = true; var hBefore = document.body.scrollHeight;
      api().history(oid).then(function (r) { st.sig = ''; render(true); if (!st.rev) window.scrollTo(0, document.body.scrollHeight - hBefore); if (!r.n) MAT.ui.toast(t('chat.noMore')); }).catch(function (e) { MAT.ui.toast(errMsg(e)); }).then(function () { moreBtn.disabled = false; });
    }

    /* ----- lang indrukken, contextmenu, vegen om te antwoorden ----- */
    var press = null;
    list.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.cm'); if (!b || e.target.closest('a,.rx,.cm-fail,.cm-q') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      press = { el: b, x: e.clientX, y: e.clientY, mode: '', t: setTimeout(function () { if (press && !press.mode) { press.mode = 'menu'; var id = b.getAttribute('data-mid'); press = null; if (navigator.vibrate) { try { navigator.vibrate(8); } catch (x) {} } msgSheet(id); } }, 460) };
    });
    list.addEventListener('pointermove', function (e) {
      if (!press) return; var dx = e.clientX - press.x, dy = e.clientY - press.y;
      if (!press.mode) { if (Math.abs(dy) > 9 || (Math.abs(dx) > 9 && Math.abs(dx) < Math.abs(dy))) { clearTimeout(press.t); press = null; return; } if (dx > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) { clearTimeout(press.t); press.mode = 'swipe'; try { list.setPointerCapture(e.pointerId); } catch (x) {} } }
      if (press && press.mode === 'swipe') { var d = Math.max(0, Math.min(dx, 84)); press.el.style.transform = 'translateX(' + d + 'px)'; press.el.classList.toggle('arm', d >= 60); }
    });
    function pend() {
      if (!press) return; clearTimeout(press.t); var p = press; press = null;
      if (p.mode === 'swipe') { var armed = p.el.classList.contains('arm'); p.el.style.transition = 'transform .25s cubic-bezier(.34,1.56,.64,1)'; p.el.style.transform = ''; p.el.classList.remove('arm'); setTimeout(function () { p.el.style.transition = ''; }, 280); if (armed) startReply(p.el.getAttribute('data-mid')); }
    }
    list.addEventListener('pointerup', pend); list.addEventListener('pointercancel', pend);
    list.addEventListener('contextmenu', function (e) { var b = e.target.closest('.cm'); if (b) { e.preventDefault(); msgSheet(b.getAttribute('data-mid')); } });
    function find(id) { return api().thread(oid).filter(function (m) { return m.id === id; })[0] || null; }
    function startReply(id) { var m = find(id); if (!m || m.del || m.pending) return; st.edit = null; st.reply = m; setBar(); input.focus(); }
    function startEdit(m) { st.reply = null; st.edit = m; setBar(); input.value = m.text || ''; grow(); syncSend(); input.focus(); }

    /* ----- berichtmenu ----- */
    function canEdit(m) { return m.from === S().me().id && !m.del && !m.pending && (Date.now() - m.ts) <= cfg().edit * 60000; }
    function canDelAll(m) { return m.from === S().me().id && !m.pending && (Date.now() - m.ts) <= cfg().del * 3600000; }
    function msgSheet(id) {
      var m = find(id); if (!m) return; var me = S().me();
      if (m.pending) { MAT.ui.sheet('<div class="menu">' + (m.failed ? '<button type="button" class="menu-item" data-x="retry">' + ic('retry') + '<span>' + esc(t('chat.retry')) + '</span></button>' : '') + '<button type="button" class="menu-item danger" data-x="discard">' + ic('trash') + '<span>' + esc(t('chat.discard')) + '</span></button></div><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>'); wire(m); return; }
      var rxRow = m.del ? '' : '<div class="msg-react">' + QUICK.map(function (e) { var on = (m.rx || {})[me.id] === e; return '<button type="button" data-x="rx" data-e="' + esc(e) + '" class="' + (on ? 'on' : '') + '">' + esc(e) + '</button>'; }).join('') + '<button type="button" data-x="rxmore" aria-label="' + esc(t('chat.moreReactions')) + '">' + ic('plus') + '</button></div>';
      var items = '';
      if (!m.del) items += '<button type="button" class="menu-item" data-x="reply">' + ic('reply') + '<span>' + esc(t('chat.reply')) + '</span></button>';
      if (!m.del && m.text) items += '<button type="button" class="menu-item" data-x="copy">' + ic('copy') + '<span>' + esc(t('chat.copy')) + '</span></button>';
      if (canEdit(m)) items += '<button type="button" class="menu-item" data-x="edit">' + ic('edit') + '<span>' + esc(t('chat.edit')) + '</span></button>';
      if (!m.del && m.k === 'i') items += '<button type="button" class="menu-item" data-x="save">' + ic('dl') + '<span>' + esc(t('chat.save')) + '</span></button>';
      if (m.from === me.id && !m.del) items += '<button type="button" class="menu-item" data-x="info">' + ic('info') + '<span>' + esc(t('chat.info')) + '</span></button>';
      MAT.ui.sheet(rxRow + (m.del ? '' : '<div class="msg-prev">' + esc(previewText(m)) + '</div>') + (items ? '<div class="menu">' + items + '</div>' : '') + '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-x="del">' + ic('trash') + '<span>' + esc(t('chat.delete')) + '</span></button></div><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
      wire(m);
    }
    function wire(m) {
      var root = document.querySelector('#sheet-host .sheet'); if (!root) return;
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return; var x = b.getAttribute('data-x');
        if (x === 'rx') { var cur = (m.rx || {})[S().me().id], em = b.getAttribute('data-e'); MAT.ui.closeSheet(true); api().react(m.id, cur === em ? '' : em).catch(function (er) { MAT.ui.toast(errMsg(er)); }); }
        else if (x === 'rxmore') { var rw = root.querySelector('.msg-react'); rw.innerHTML = REACT.map(function (em) { return '<button type="button" data-x="rx" data-e="' + esc(em) + '">' + esc(em) + '</button>'; }).join(''); rw.classList.add('all'); }
        else if (x === 'reply') { MAT.ui.closeSheet(true); startReply(m.id); }
        else if (x === 'copy') { MAT.ui.closeSheet(true); copy(m.text); }
        else if (x === 'edit') { MAT.ui.closeSheet(true); startEdit(m); }
        else if (x === 'save') { MAT.ui.closeSheet(true); api().media(m.id).then(function (d) { if (d) { var a = document.createElement('a'); a.href = d; a.download = 'mat-foto.jpg'; document.body.appendChild(a); a.click(); a.remove(); } }); }
        else if (x === 'info') { MAT.ui.closeSheet(true); setTimeout(function () { infoSheet(m); }, 260); }
        else if (x === 'del') { MAT.ui.closeSheet(true); setTimeout(function () { delSheet(m); }, 260); }
        else if (x === 'retry') { MAT.ui.closeSheet(true); api().retry(m.id).catch(function (er) { MAT.ui.toast(errMsg(er)); }); }
        else if (x === 'discard') { MAT.ui.closeSheet(true); api().discard(m.id); }
      });
    }
    function copy(txt) { try { if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(function () { MAT.ui.toast(t('chat.copied')); }, function () { MAT.ui.toast(t('chat.copyFail')); }); return; } } catch (e) {} MAT.ui.toast(t('chat.copyFail')); }
    function infoSheet(m) {
        if (other && other.group) return groupMsgInfo(m, oid);
      var row = function (l, v) { return '<div class="info-row"><span>' + esc(l) + '</span><b>' + esc(v) + '</b></div>'; };
      var rx = m.rx || {}, rxl = Object.keys(rx).map(function (u) { return esc(nameOf(u, other)) + ' ' + esc(rx[u]); }).join(' · ');
      MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.info')) + '</h2><div class="msg-prev">' + esc(previewText(m)) + '</div>' + row(t('chat.sent'), hhmm(m.ts) + ' · ' + dayLabel(m.ts)) + row(t('chat.delivered'), m.dl ? hhmm(m.dl) : '—') + row(t('chat.read'), m.rd ? hhmm(m.rd) : '—') + (m.ed ? row(t('chat.edited'), hhmm(m.ed)) : '') + (rxl ? '<div class="info-row"><span>' + esc(t('chat.reactions')) + '</span><b>' + rxl + '</b></div>' : '') + '<button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
    }
    function delSheet(m) {
      var all = canDelAll(m), sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.deleteQ')) + '</h2><div class="btn-stack">' + (all ? '<button type="button" class="btn btn-danger" data-x="all">' + esc(t('chat.deleteAll')) + '</button>' : '') + '<button type="button" class="btn ' + (all ? 'btn-ghost' : 'btn-danger') + '" data-x="me">' + esc(t('chat.deleteMe')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>' + (m.from === S().me().id && !all ? '<p class="fine center">' + esc(t('chat.deleteLate', { h: cfg().del })) + '</p>' : ''));
      sh.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; MAT.ui.closeSheet(true); if (b.getAttribute('data-x') === 'all') api().del(m.id).catch(function (er) { MAT.ui.toast(errMsg(er)); }); else api().hideForMe(m.id); });
    }

    /* ----- foto's ----- */
    function attachSheet() {
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.attach')) + '</h2><div class="menu"><button type="button" class="menu-item" data-x="pick">' + ic('img') + '<span>' + esc(t('chat.pickPhoto')) + '</span></button><button type="button" class="menu-item" data-x="cam">' + ic('cam') + '<span>' + esc(t('chat.takePhoto')) + '</span></button></div><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button>');
      sh.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; MAT.ui.closeSheet(true); (b.getAttribute('data-x') === 'cam' ? $('.cv-cam') : $('.cv-file')).click(); });
    }
    function onFile(ev) {
      var f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (!f) return;
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.photo')) + '</h2><div class="pv-load"><span class="cm-spin big"></span><p class="sheet-text center">' + esc(t('chat.compressing')) + '</p></div>', { cls: 'pv-sheet' });
      MAT.media.compress(f).then(function (r) {
        if (!document.body.contains(sh)) return;
        sh.innerHTML = '<div class="sheet-grab" aria-hidden="true"></div><h2 class="sheet-title">' + esc(t('chat.photo')) + '</h2><div class="pv"><img alt="" src="' + esc(r.data) + '"></div><p class="pv-info">' + ic('ok') + esc(t('chat.compressed', { a: MAT.media.human(r.before), b: MAT.media.human(r.after) })) + '</p><div class="cv-cap"><input class="cin-select" id="cv-cap" maxlength="' + cfg().max + '" placeholder="' + esc(t('chat.caption')) + '" autocomplete="off"></div><div class="btn-stack"><button type="button" class="btn btn-primary" data-x="send">' + ic('send') + '<span>' + esc(t('chat.send')) + '</span></button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>';
        sh.querySelector('[data-x="send"]').addEventListener('click', function () { var cap = sh.querySelector('#cv-cap').value.trim(), rt = st.reply; st.reply = null; setBar(); MAT.ui.closeSheet(true); st.divider = null; api().send(oid, { text: cap, media: r.data, thumb: r.thumb, w: r.w, h: r.h, replyTo: rt }).catch(function (er) { MAT.ui.toast(errMsg(er)); }); st.sig = ''; scrollBottom(); setTimeout(scrollBottom, 80); });
      }).catch(function (er) { MAT.ui.closeSheet(true); MAT.ui.toast(t(er && er.code === 'not_image' ? 'chat.notImage' : 'chat.photoFail')); });
    }
    $('.cv-file').addEventListener('change', onFile); $('.cv-cam').addEventListener('change', onFile);

    var ctl = {
      oid: oid, st: st,
      update: function () { if (!dead) afterChange(); },
      search: function (q) { st.q = q; var qq = String(q || '').trim(); st.hits = qq ? api().search(oid, qq).map(function (m) { return m.id; }) : []; st.hitIdx = Math.max(0, st.hits.length - 1); st.sig = ''; render(true); if (st.hits.length) jumpTo(st.hits[st.hitIdx]); return st.hits.length; },
      step: function (d) { if (!st.hits.length) return 0; st.hitIdx = (st.hitIdx + d + st.hits.length) % st.hits.length; st.sig = ''; render(true); jumpTo(st.hits[st.hitIdx]); return st.hitIdx + 1; },
      count: function () { return st.hits.length; },
      destroy: function () { dead = true; window.removeEventListener('scroll', updDown); VIEWS = VIEWS.filter(function (v) { return v !== ctl; }); host.classList.remove('cv', 'cv-inline', 'cv-page', 'cv-rev', 'cv-fwd'); },
      markRead: markRead, scrollBottom: scrollBottom, list: list, input: input
    };
    VIEWS.push(ctl); return ctl;
  }
  function active(oid) { return VIEWS.some(function (v) { return v.oid === oid && document.body.contains(v.list); }); }
  function updateAll() { VIEWS.slice().forEach(function (v) { if (document.body.contains(v.list)) v.update(); else VIEWS = VIEWS.filter(function (x) { return x !== v; }); }); }

  /* ---------- groepen (0.9.8) ---------- */
    function isGid(id) { return typeof id === 'string' && id.indexOf('g_') === 0; }
    function isUnread(m, oid, me) {
      var g, cur;
      if (!m || m.from === me || m.del || m.pending || (m.reply && m.reply.sys)) return false;
      if (isGid(oid)) { g = S().groups && S().groups.get(oid); cur = ((g && g.reads) || {})[me] || 0; return m.ts > cur; }
      return !m.rd;
    }
    function userName(id) { var me = S().me(), u; if (me && id === me.id) return t('common.you'); u = S().user(id); return u ? u.name : '?'; }
    function objName(id) { var me = S().me(); return me && id === me.id ? t('chat.g.youObj') : userName(id); }
    function memberLine(u) {
      var me = S().me(), others = (u.members || []).filter(function (id) { return !me || id !== me.id; }).map(function (id) { return userName(id); });
      others.sort(function (a, b) { return String(a).localeCompare(String(b)); });
      return others.concat([t('common.you')]).join(', ');
    }
    function groupStatus(u, oid) {
      var tn = api() && api().typingNames ? api().typingNames(oid) : [];
      if (tn.length) return '<span class="typing">' + esc(tn.join(', ')) + ' ' + esc(t('chat.typing')) + '<i></i><i></i><i></i></span>';
      return esc(memberLine(u));
    }
    function sysText(m) {
      var s = m.reply || {}, me = S().me(), mine = !!(me && m.from === me.id), who = mine ? 'me' : 'x', names = (s.u || []).map(objName).join(', ');
      switch (s.sys) {
        case 'new': return t(mine ? 'chat.g.s.new.me' : 'chat.g.s.new', { name: userName(m.from) });
        case 'add': return t(mine ? 'chat.g.s.add.me' : 'chat.g.s.add', { name: userName(m.from), who: names });
        case 'rm': return t(mine ? 'chat.g.s.rm.me' : 'chat.g.s.rm', { name: userName(m.from), who: names });
        case 'left': return t(mine ? 'chat.g.s.left.me' : 'chat.g.s.left', { name: userName(m.from) });
        case 'ren': return t(mine ? 'chat.g.s.ren.me' : 'chat.g.s.ren', { name: userName(m.from), n: s.n || '' });
      }
      return '';
    }
    function sysHtml(m) { return '<div class="cm-sys" data-mid="' + esc(m.id) + '"><span>' + esc(sysText(m)) + '</span></div>'; }
    function pickRows(users, name) {
      return users.map(function (u) { return '<label class="pick-row">' + av(u) + '<span class="pick-name">' + esc(u.name) + '</span><input type="checkbox" name="' + name + '" value="' + esc(u.id) + '" aria-label="' + esc(u.name) + '"></label>'; }).join('');
    }
    function checked(sh, name) { return Array.prototype.slice.call(sh.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; }); }
    function groupErr(e) { var k = 'chat.err.' + (e && e.code), m = t(k, { max: e && e.max, why: e && e.why }); return m === k ? t('chat.err.generic') : m; }
    /* nieuwe groep: naam en deelnemers kiezen */
    function newGroupSheet() {
      var me = S().me(), others = S().users().filter(function (u) { return u.id !== me.id; });
      if (!others.length) { MAT.ui.toast(t('chat.g.noOthers')); return; }
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.g.new')) + '</h2><label class="g-label">' + esc(t('chat.g.name')) + '<input class="cin-select" id="g-name" maxlength="30" autocomplete="off" placeholder="' + esc(t('chat.g.namePh')) + '"></label><h3 class="rank-mode">' + esc(t('chat.g.pick')) + '</h3><div class="pick-list">' + pickRows(others, 'gm') + '</div><p class="sheet-text center" id="g-msg" role="status" aria-live="polite"></p><div class="btn-stack"><button type="button" class="btn btn-primary" id="g-go">' + esc(t('chat.g.create')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>', { noFocus: true });
      sh.querySelector('#g-go').addEventListener('click', function () {
        var b = this, name = sh.querySelector('#g-name').value.trim(), ids = checked(sh, 'gm'), msg = sh.querySelector('#g-msg');
        if (!name || !ids.length) { msg.textContent = t('chat.g.need'); return; }
        b.disabled = true; msg.textContent = '';
        S().groups.create(name, ids).then(function (g) { MAT.ui.closeSheet(true); MAT.ui.toast(t('chat.g.created')); MAT.go('chat/' + g.id); }, function (e) { b.disabled = false; msg.textContent = groupErr(e); });
      });
    }
    MAT.act['cv.newGroup'] = function () { newGroupSheet(); };
    /* groepsinfo: deelnemers, naam, toevoegen, dempen, verlaten */
    function groupInfo(oid) {
      var g = S().groups.get(oid), me = S().me(), muted = api().isMuted(oid), kick, rows;
      if (!g) { MAT.ui.toast(t('chat.g.gone')); return; }
      kick = g.creator === me.id || me.role === 'admin';
      rows = g.members.map(function (id) {
        var u = S().user(id) || { id: id, name: '?' }, tags = (id === me.id ? ' <span class="chip">' + esc(t('chat.g.you')) + '</span>' : '') + (id === g.creator ? ' <span class="chip">' + esc(t('chat.g.owner')) + '</span>' : '');
        return '<div class="gm-row">' + av(u) + '<span class="gm-name">' + esc(u.name) + tags + '</span>' + (kick && id !== me.id && (id !== g.creator || me.role === 'admin') ? '<button type="button" class="gm-x" data-x="rm" data-u="' + esc(id) + '" aria-label="' + esc(t('chat.g.remove')) + '">' + ic('x') + '</button>' : '') + '</div>';
      }).join('');
      var sh = MAT.ui.sheet('<div class="contact">' + av({ group: true, id: g.id }, 'av-xl') + '<h2 class="sheet-title center">' + esc(g.name) + '</h2><p class="contact-seen center">' + esc(t('chat.g.count', { n: g.members.length })) + '</p></div><h3 class="rank-mode">' + esc(t('chat.g.members')) + '</h3><div class="gm-list">' + rows + '</div>' +
        '<div class="menu"><button type="button" class="menu-item" data-x="rename">' + ic('edit') + '<span>' + esc(t('chat.g.rename')) + '</span></button><button type="button" class="menu-item" data-x="add">' + ic('userplus') + '<span>' + esc(t('chat.g.add')) + '</span></button>' + (SEARCH_ON ? '<button type="button" class="menu-item" data-x="search">' + ic('search') + '<span>' + esc(t('chat.search')) + '</span></button>' : '') + '<button type="button" class="menu-item" data-x="mute">' + ic(muted ? 'bell' : 'mute') + '<span>' + esc(t(muted ? 'chat.unmute' : 'chat.mute')) + '</span></button></div>' +
        '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-x="clear">' + ic('trash') + '<span>' + esc(t('chat.clear')) + '</span></button><button type="button" class="menu-item danger" data-x="leave">' + ic('exit') + '<span>' + esc(t('chat.g.leave')) + '</span></button></div><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
      sh.addEventListener('click', async function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return; var x = b.getAttribute('data-x');
        if (x === 'rm') {
          var uid = b.getAttribute('data-u'); MAT.ui.closeSheet(true); await MAT.util.sleep(260);
          if (await MAT.ui.confirmDlg({ title: t('chat.g.remove'), text: t('chat.g.removeQ', { name: userName(uid) }), ok: t('chat.g.removeOk'), danger: true })) { try { await S().groups.remove(oid, uid); MAT.ui.toast(t('chat.g.saved')); } catch (er) { MAT.ui.toast(groupErr(er)); } }
          return;
        }
        MAT.ui.closeSheet(true);
        if (x === 'rename') { await MAT.util.sleep(260); renameSheet(oid); }
        else if (x === 'add') { await MAT.util.sleep(260); addSheet(oid); }
        else if (x === 'search') MAT.act['cv.search']();
        else if (x === 'mute') { api().mute(oid, !muted); MAT.ui.toast(t(muted ? 'chat.unmuted' : 'chat.muted')); }
        else if (x === 'clear') { await MAT.util.sleep(260); if (await MAT.ui.confirmDlg({ title: t('chat.clear'), text: t('chat.clearQ'), ok: t('chat.clearOk'), danger: true })) { api().clearForMe(oid); MAT.ui.toast(t('chat.cleared')); } }
        else if (x === 'leave') { await MAT.util.sleep(260); if (await MAT.ui.confirmDlg({ title: t('chat.g.leave'), text: t('chat.g.leaveQ'), ok: t('chat.g.leaveOk'), danger: true })) { try { await S().groups.leave(oid); MAT.ui.toast(t('chat.g.left')); MAT.go('chat'); } catch (er2) { MAT.ui.toast(groupErr(er2)); } } }
      });
    }
    function renameSheet(oid) {
      var g = S().groups.get(oid); if (!g) return;
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.g.rename')) + '</h2><input class="cin-select" id="g-ren" maxlength="30" value="' + esc(g.name) + '" autocomplete="off"><p class="sheet-text center" id="g-msg" role="status" aria-live="polite"></p><div class="btn-stack"><button type="button" class="btn btn-primary" id="g-save">' + esc(t('adm.save')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>', { noFocus: true });
      sh.querySelector('#g-save').addEventListener('click', function () {
        var b = this, v = sh.querySelector('#g-ren').value.trim(), msg = sh.querySelector('#g-msg'); if (!v) { msg.textContent = t('chat.err.bad_group_name'); return; }
        b.disabled = true; S().groups.rename(oid, v).then(function () { MAT.ui.closeSheet(true); MAT.ui.toast(t('chat.g.saved')); }, function (e) { b.disabled = false; msg.textContent = groupErr(e); });
      });
    }
    function addSheet(oid) {
      var g = S().groups.get(oid), cand; if (!g) return;
      cand = S().users().filter(function (u) { return g.members.indexOf(u.id) < 0; });
      if (!cand.length) { MAT.ui.toast(t('chat.g.noOthers')); return; }
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.g.add')) + '</h2><div class="pick-list">' + pickRows(cand, 'ga') + '</div><p class="sheet-text center" id="g-msg" role="status" aria-live="polite"></p><div class="btn-stack"><button type="button" class="btn btn-primary" id="g-go">' + esc(t('chat.g.addOk')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>');
      sh.querySelector('#g-go').addEventListener('click', function () {
        var b = this, ids = checked(sh, 'ga'), msg = sh.querySelector('#g-msg'); if (!ids.length) { msg.textContent = t('chat.g.pickOne'); return; }
        b.disabled = true; S().groups.add(oid, ids).then(function () { MAT.ui.closeSheet(true); MAT.ui.toast(t('chat.g.saved')); }, function (e) { b.disabled = false; msg.textContent = groupErr(e); });
      });
    }
    /* wie heeft een bericht in een groep gelezen of ontvangen? */
    function groupMsgInfo(m, oid) {
      var g = S().groups.get(oid), me = S().me(), rd = (g && g.reads) || {}, dl = (g && g.dl) || {}, rows;
      if (!g) return;
      rows = g.members.filter(function (id) { return id !== me.id; }).map(function (id) {
        var st = (rd[id] || 0) >= m.ts ? t('chat.read') : ((dl[id] || 0) >= m.ts ? t('chat.delivered') : '\u2014');
        return '<div class="info-row"><span>' + esc(userName(id)) + '</span><b>' + esc(st) + '</b></div>';
      }).join('');
      MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('chat.info')) + '</h2><div class="msg-prev">' + esc(previewText(m)) + '</div><div class="info-row"><span>' + esc(t('chat.sent')) + '</span><b>' + esc(hhmm(m.ts) + ' \u00b7 ' + dayLabel(m.ts)) + '</b></div>' + rows + '<button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
    }
    /* ---------- overzicht ---------- */
  function inboxInner() {
      var me = S().me(), c = api(), items = [], gl, head;
      if (!c) return '<div class="empty"><p>' + esc(t('chat.demo')) + '</p></div>';
      gl = S().groups ? S().groups.list() : [];
      S().users().filter(function (u) { return u.id !== me.id; }).forEach(function (u) { items.push({ u: u, id: u.id, last: c.last(u.id), group: false }); });
      gl.forEach(function (g) { var u = S().user(g.id); if (u) items.push({ u: u, id: g.id, last: c.last(g.id), group: true }); });
      head = S().groups ? '<button type="button" class="inbox-new" data-act="cv.newGroup">' + ic('users') + '<span>' + esc(t('chat.g.new')) + '</span></button>' : '';
      if (!items.length) return head + '<div class="empty"><p>' + esc(t('chat.noPlayers')) + '</p></div>';
      items.sort(function (a, b) { return (b.last ? b.last.ts : 0) - (a.last ? a.last.ts : 0) || String(a.u.name).localeCompare(String(b.u.name)); });
      return head + '<div class="inbox">' + items.map(function (it) {
        var u = it.u, l = it.last, n = c.unread(it.id), typing = c.isTyping(it.id), muted = c.isMuted(it.id), prev, who = '', tn;
        if (typing && it.group) { tn = c.typingNames ? c.typingNames(it.id) : []; prev = '<span class="typing">' + esc(tn.join(', ')) + ' ' + esc(t('chat.typing')) + '<i></i><i></i><i></i></span>'; }
        else if (typing) prev = '<span class="typing">' + esc(t('chat.typing')) + '<i></i><i></i><i></i></span>';
        else if (l && l.reply && l.reply.sys) prev = esc(sysText(l));
        else if (l) { if (it.group && l.from !== me.id) who = esc(userName(l.from)) + ': '; prev = (l.from === me.id && !l.del ? tick(l) : '') + who + esc(previewText(l)); }
        else prev = esc(it.group ? t('chat.g.empty') : (u.about || t('chat.none')));
        return '<a class="inbox-row' + (n ? ' unread' : '') + (it.group ? ' is-group' : '') + '" href="#/chat/' + esc(u.id) + '">' + av(u, 'av-lg') + '<span class="ib-main"><span class="ib-top"><b>' + esc(u.name) + '</b></span><span class="ib-prev' + (n ? ' strong' : '') + '">' + prev + '</span></span>' +
          '<span class="ib-meta"><time>' + (l ? esc(hhmm(l.ts)) : '') + '</time><span class="ib-bot">' + (muted ? '<span class="ib-mute">' + ic('mute') + '</span>' : '') + (n ? '<span class="chat-count" aria-label="' + n + '">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</span></span></a>'; }).join('') + '</div>';   /* 0.9.18: tijd rechtsboven, teller en dempen-teken rechtsonder (zoals in WhatsApp) */
    }
    function convShell(oid) {
      var u = S().user(oid), grp = !!(u && u.group), g;
      if (!api() || !u || oid === 'cpu') return '<header class="topbar"><a class="icon-btn" href="#/chat" aria-label="' + esc(t('common.back')) + '">' + ic('back') + '</a><h1 class="tb-title">' + esc(t('chat.title')) + '</h1><span class="icon-btn-sp"></span></header><div class="empty"><p>' + esc(t(!api() ? 'chat.demo' : (isGid(oid) ? 'chat.g.gone' : 'chat.cpu'))) + '</p></div>';
      g = (!grp && S().games.activeWith) ? S().games.activeWith(oid) : null;
      return '<header class="topbar cv-top"><a class="icon-btn" href="#/chat" aria-label="' + esc(t('common.back')) + '">' + ic('back') + '</a><button type="button" class="cv-who" data-act="cv.info" aria-label="' + esc(t(grp ? 'chat.g.info' : 'chat.contact')) + '">' + av(u) + '<span class="cv-who-t"><b>' + esc(u.name) + '</b><small id="cv-status">' + statusLine(u, oid) + '</small></span></button>' +
        '<span class="tb-right">' + (SEARCH_ON ? '<button type="button" class="icon-btn" data-act="cv.search" aria-label="' + esc(t('chat.search')) + '">' + ic('search') + '</button>' : '') + '' + (g && g.status === 'active' ? '<a class="chat-link" href="#/game/' + esc(g.id) + '">' + esc(t('chat.toGame')) + '</a>' : '') + '</span></header>' +
        '<div class="cv-search" id="cv-search" hidden><input class="cin-select" id="cv-q" placeholder="' + esc(t('chat.searchPh')) + '" autocomplete="off"><span class="cv-count" id="cv-cnt"></span><button type="button" class="icon-btn" data-act="cv.prev" aria-label="' + esc(t('chat.prev')) + '">' + ic('up') + '</button><button type="button" class="icon-btn" data-act="cv.next" aria-label="' + esc(t('chat.next')) + '">' + ic('down') + '</button><button type="button" class="icon-btn" data-act="cv.closeSearch" aria-label="' + esc(t('common.close')) + '">' + ic('x') + '</button></div>' +
        '<div id="cv-host"></div>';
    }
    var PAGE = null;
  MAT.routes.chat = {
    html: function (r) { return r.id ? convShell(r.id) : '<header class="home-head"><div><p class="eyebrow">' + esc(t('chat.sub')) + '</p><h1 class="h-title">' + esc(t('chat.title')) + '</h1></div></header><div id="chat-inbox">' + inboxInner() + '</div>'; },
    mount: function (root, r) {
      if (!r.id) { var ib = root.querySelector('#chat-inbox'); if (ib) ib.__h = inboxInner(); return; }   /* 0.9.12: onthoud wat er staat, dan hoeft de lijst bij een verversing niet opnieuw getekend te worden */
      if (!api() || !S().user(r.id) || r.id === 'cpu') return;
      PAGE = createView(root.querySelector('#cv-host'), r.id, { rev: false, inline: false, onStatus: function (u) { var s = document.getElementById('cv-status'); if (s) s.innerHTML = statusLine(u, r.id); } });
      var q = root.querySelector('#cv-q'); if (q) q.addEventListener('input', function () { var n = PAGE.search(q.value); document.getElementById('cv-cnt').textContent = q.value.trim() ? (n ? (PAGE.st.hitIdx + 1) + '/' + n : '0') : ''; });
    },
    update: function (r) {
      if (r.id) { if (isGid(r.id) && !S().user(r.id)) { MAT.ui.toast(t('chat.g.gone')); MAT.go('chat'); return; } if (PAGE) PAGE.update(); if (isGid(r.id)) { var gu = S().user(r.id), hb = document.querySelector('.cv-who-t b'); if (gu && hb && hb.textContent !== gu.name) hb.textContent = gu.name; } } else { var el = document.getElementById('chat-inbox'); if (el) { var ih = inboxInner(); if (el.__h !== ih) { el.__h = ih; el.innerHTML = ih; } } }
    },
    leave: function () { if (PAGE) { PAGE.destroy(); PAGE = null; } }
  };
  MAT.act['cv.search'] = function () { var b = document.getElementById('cv-search'); if (!b) return; b.hidden = false; document.getElementById('cv-q').focus(); };
  MAT.act['cv.closeSearch'] = function () { var b = document.getElementById('cv-search'); if (b) b.hidden = true; if (PAGE) { PAGE.search(''); document.getElementById('cv-cnt').textContent = ''; document.getElementById('cv-q').value = ''; } };
  MAT.act['cv.prev'] = function () { if (PAGE) { var i = PAGE.step(-1); document.getElementById('cv-cnt').textContent = i ? i + '/' + PAGE.count() : '0'; } };
  MAT.act['cv.next'] = function () { if (PAGE) { var i = PAGE.step(1); document.getElementById('cv-cnt').textContent = i ? i + '/' + PAGE.count() : '0'; } };
  MAT.act['cv.info'] = function () {
      if (PAGE && isGid(PAGE.oid)) { groupInfo(PAGE.oid); return; }
    if (!PAGE) return; var oid = PAGE.oid, u = S().user(oid), muted = api().isMuted(oid);
    var sh = MAT.ui.sheet('<div class="contact">' + av(u, 'av-xl') + '<h2 class="sheet-title center">' + esc(u.name) + '</h2><p class="contact-seen center">' + esc(seenText(u)) + '</p>' + (u.about ? '<p class="contact-about center">' + esc(u.about) + '</p>' : '') + '</div><div class="menu">' + (SEARCH_ON ? '<button type="button" class="menu-item" data-x="search">' + ic('search') + '<span>' + esc(t('chat.search')) + '</span></button>' : '') + '<button type="button" class="menu-item" data-x="mute">' + ic(muted ? 'bell' : 'mute') + '<span>' + esc(t(muted ? 'chat.unmute' : 'chat.mute')) + '</span></button></div><div class="menu menu-danger"><button type="button" class="menu-item danger" data-x="clear">' + ic('trash') + '<span>' + esc(t('chat.clear')) + '</span></button></div><button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
    sh.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return; var x = b.getAttribute('data-x'); MAT.ui.closeSheet(true);
      if (x === 'search') MAT.act['cv.search'](); else if (x === 'mute') { api().mute(oid, !muted); MAT.ui.toast(t(muted ? 'chat.unmuted' : 'chat.muted')); }
      else if (x === 'clear') { await MAT.util.sleep(260); if (await MAT.ui.confirmDlg({ title: t('chat.clear'), text: t('chat.clearQ'), ok: t('chat.clearOk'), danger: true })) { api().clearForMe(oid); MAT.ui.toast(t('chat.cleared')); } }
    });
  };

  /* ---------- chat onder het bord / in een blad ---------- */
  var INL = null;
  MAT.chat = {
    mountInline: function (box, oid) {
      if (!api() || !oid || oid === 'cpu' || !S().user(oid)) { if (box) box.hidden = true; return; }
      if (INL) INL.destroy(); box.hidden = false; INL = createView(box, oid, { rev: true, inline: true });
    },
    destroyInline: function () { if (INL) { INL.destroy(); INL = null; } },
    icon: function () { return ic('chat'); },
    /* 0.9.9: de tekst voor een gesprek in het overzicht (ook op Home): gebeurtenis, foto, of bericht; in een groep met de naam van de afzender */
    preview: function (m, oid) {
      var me = S().me(), u = S().user(oid), who = '';
      if (!m) return '';
      if (m.reply && m.reply.sys) return sysText(m);
      if (u && u.group && me && m.from !== me.id && !m.del) who = userName(m.from) + ': ';
      return who + previewText(m);
    },
    openSheet: function (oid) {
      if (!api()) { MAT.ui.toast(t('chat.demo')); return; } if (!oid || oid === 'cpu' || !S().user(oid)) { MAT.ui.toast(t('chat.cpu')); return; }
      var sh = MAT.ui.sheet('<div class="cv-sheet-host"></div>', { cls: 'chat-sheet', noFocus: true }), v = createView(sh.querySelector('.cv-sheet-host'), oid, { rev: true, inline: true });
      var obs = new MutationObserver(function () { if (!document.body.contains(sh)) { v.destroy(); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
    },
    view: function () { return INL || PAGE; }
  };
  if (S() && S().subscribe) S().subscribe(function (ev) {
    updateAll();
    if (!ev || ev.type !== 'chat' || !ev.msgs) return;
    var r = MAT.route(), shown = {};
    ev.msgs.forEach(function (m) {
      var oid = isGid(m.a) ? m.a : m.from; if (active(oid) && document.visibilityState === 'visible') return; if (r.name === 'chat' && r.id === oid) return; if (api().isMuted(oid)) return;
      var u = S().user(oid), txt = previewText(m); if (txt.length > 60) txt = txt.slice(0, 57) + '…';
      if (!shown[oid]) { shown[oid] = 1; MAT.ui.toast((isGid(oid) ? userName(m.from) + ' ' + t('chat.g.in') + ' ' + (u ? u.name : '?') : (u ? u.name : '?')) + ': ' + txt); }
    });
  });
})();
