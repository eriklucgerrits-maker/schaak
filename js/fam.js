/* HEEO fam.js (0.9.27) - Week: een eigen pagina naast Home, Spellen en Chat, alleen voor de gezinsleden. Alles vanaf een scherm, zonder tabs:
     - het menu van de week: een lijst gerechten (zonder dagen). Erik (en de andere invullers) kiezen ze uit een lijst die zichzelf aanvult.
     - activiteiten van de week (iedereen kan er een maken): alleen de dagen met een activiteit staan erbij.
     - de klusjes van de kinderen met punten en streak (tik op een kind voor de weken waarin alles klaar was).
     - Boodschappen, Taken en Ideeen zijn een eenvoudige lijst in een popup (niet per week): afstrepen zet het in de geschiedenis.
   Veeg naar links of rechts voor een andere week. De oude adressen (#/week/boodschappen, #/week/taken, #/week/menu en #/gezin/...) openen de juiste popup.
   De tab "Week" in de onderste balk zet deze pagina er zelf bij, helemaal rechts (zie ensureNav), alleen voor gezinsleden.
   De server (mat_lib.js, acties fam_*) laat de gegevens aan niemand anders zien; hier verdwijnt ook alles voor wie er niet bij hoort.
   Alle onderdelen delen een geheugen (F.d). Elke 5 seconden wordt gekeken of er iets veranderd is. Afstrepen en toevoegen verschijnen meteen en worden daarna door de server
   bevestigd; gaat er iets mis, dan wordt het teruggezet. Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  function t(k, p) { return MAT.t(k, p); }
  function esc(s) { return MAT.util.esc(s); }
  function S() { return MAT.store; }

  /* ---------- iconen ---------- */
  function svg(p, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'), check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>'), prev: svg('<path d="M15 6l-6 6 6 6"/>'), down: svg('<path d="M6 9l6 6 6-6"/>'),
    trash: svg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14M10 11v6M14 11v6"/>'),
    cart: svg('<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6"/>'),
    tasks: svg('<path d="M9.5 6H20M9.5 12H20M9.5 18H20"/><path d="M3.5 6l1.3 1.3L7 5M3.5 12l1.3 1.3L7 11M3.5 18l1.3 1.3L7 17"/>'),
    menu: svg('<path d="M7 3v7a2 2 0 0 0 2 2v9M7 3v5M11 3v5a2 2 0 0 1-2 2"/><path d="M17 21V3c-2.2 1.2-3.5 3.6-3.5 7 0 2 1 3 3.5 3"/>'),
    spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    cal: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14.5h2M14 14.5h2M8 17.5h2"/>'),
    more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="2.6"/>'),
    flame: svg('<path d="M12 3c1 3.2 4.5 5 4.5 9.2a4.5 4.5 0 0 1-9 0c0-1.7.7-2.8 1.6-3.8.3 1.2 1 1.8 1.6 2C10.5 8 10.6 5.2 12 3z"/>'),
    star: svg('<path d="M12 3.5l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>')
  };

  /* ---------- adressen ---------- */
  /* de oude tabadressen openen nu een popup op de startpagina */
  var FROM = { menu: 'menu', boodschappen: 'shop', taken: 'tasks', ideeen: 'ideas' };
  function popOf(r) { var id = r && r.id; return (id && FROM.hasOwnProperty(id)) ? FROM[id] : ''; }

  /* ---------- kleine hulpjes ---------- */
  function lc(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').replace(/^ +| +$/g, ''); }
  function dn(key) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN; }
  function iso(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function fmt(key, o) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '')); if (!m) return '';
    try { return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(MAT.i18n.lang || 'nl', o); } catch (e) { return key; }
  }
  function fmtMs(ms) { try { return new Date(ms || 0).toLocaleDateString(MAT.i18n.lang || 'nl', { day: 'numeric', month: 'short' }).replace('.', ''); } catch (e) { return ''; } }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function userName(id) { if (id === 'all') return t('wk2.task.all'); var u = S().user(id); return u ? u.name : '?'; }
  function av(id, cls) {
    var u = S().user(id) || { id: id, name: '?' }, ph = u.avatarData;
    if (ph) return '<span class="av av-photo fm-av ' + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    return '<span class="av fm-av ' + (cls || '') + '" data-h="' + (MAT.util.hash(u.id) % 5) + '">' + esc(MAT.util.initials(u.name)) + '</span>';
  }
  function me() { var m = S().me(); return m ? m.id : ''; }
  function setHtml(el, html) { if (!el || el.__h === html) return false; el.__h = html; el.innerHTML = html; return true; }
  function byId(id) { return document.getElementById(id); }
  function errText(e) {
    var c = e && e.code, k = 'fam.err.' + c, m = c ? t(k) : k;
    if (c === 'network') return t('err.network');
    return (c && m !== k) ? m : t('err.generic');
  }
  function dayName(key, long) { return cap(fmt(key, { weekday: long ? 'long' : 'short' }).replace('.', '')); }
  function range(wk) { var o = { day: 'numeric', month: 'short' }; return fmt(wk, o) + ' \u2013 ' + fmt(iso(dn(wk) + 6), o); }

  /* ---------- gegevens ---------- */
  var F = { d: null, loading: null, pending: 0, at: 0, off: 0, root: null, built: '', poll: 0, vis: null, uid: '', dropped: false, pop: null, who: '', taskTo: 'all', h: { shop: false, tasks: false, ideas: false }, openAfter: '' };
  /* logt er iemand anders in op dit toestel, dan blijft er niets van de vorige over (ook niet even zichtbaar) */
  function ownerCheck() {
    var m = (MAT.store && MAT.store.me && MAT.store.me()) ? MAT.store.me().id : '';
    if (F.uid !== m) { F.uid = m; F.d = null; F.at = 0; F.built = ''; F.off = 0; F.who = ''; F.taskTo = 'all'; F.loading = null; F.dropped = false; F.pop = null; F.h = { shop: false, tasks: false, ideas: false }; }
  }
  function menu() { return (F.d && F.d.menu) || { weeks: {}, ideas: [], lib: [], rev: 0 }; }
  function shop() { return (F.d && F.d.shop) || { items: [], rev: 0 }; }
  function tasks() { return (F.d && F.d.tasks) || { items: [], rev: 0 }; }
  function acts() { return (F.d && F.d.acts) || { items: [], rev: 0 }; }
  function chores() { return (F.d && F.d.chores) || { cfg: { items: [], pts: 1, bonus: 5 }, kids: [], done: {}, pts: {}, streak: {}, best: {}, prev: {}, hist: {}, week: '' }; }
  function today() { return F.d ? F.d.today : ''; }
  function canPlan() { return !!(F.d && F.d.plan); }
  function isAdmin() { return !!(F.d && F.d.admin); }
  function rev(doc) { return (doc && doc.rev) || 0; }
  function merge(res) {
    var f, i, keys = ['menu', 'shop', 'tasks', 'acts', 'chores'], meta = ['now', 'today', 'dow', 'week', 'me', 'members', 'planners', 'plan', 'admin', 'all'];
    if (!F.d) F.d = {};
    for (i = 0; i < meta.length; i++) { f = meta[i]; if (res[f] !== undefined) F.d[f] = res[f]; }
    for (i = 0; i < keys.length; i++) { f = keys[i]; if (res[f] && (!F.d[f] || rev(res[f]) >= rev(F.d[f]))) F.d[f] = res[f]; }
  }
  function refreshHome() { if (document.body && document.body.dataset.route === 'home' && MAT.routes.home && MAT.routes.home.update) { try { MAT.routes.home.update(); } catch (e) {} } }
  function changed() { F.at = Date.now(); paint(); paintPop(); refreshHome(); schedNav(); if (F.openAfter && F.d) { var k = F.openAfter; F.openAfter = ''; openPop(k); } }
  function member() { return !!(S() && S().fam && S().fam.member && S().fam.member()); }
  /* iemand die er niet (meer) bij hoort: alles wissen en terug naar Home, ook als hij de pagina net open had */
  function notMember() { F.d = null; F.at = 0; F.built = ''; F.pop = null; if (F.root) MAT.go('home'); refreshHome(); schedNav(); }
  /* de eerste keer laden lukt niet (geen verbinding): een duidelijke melding met een knop, in plaats van eeuwig "Laden" */
  function showLoadError() {
    var fm = byId('wk-body');
    if (!fm || F.d || !F.root) return;
    F.built = '';
    setHtml(fm, '<div class="fm-load fm-failed"><p>' + esc(t('net.offline')) + '</p><button type="button" class="fm-btn primary" data-act="fam.retry">' + esc(t('net.retry')) + '</button></div>');
  }
  function load(force) {
    var req;
    ownerCheck();
    if (!member()) { if (F.root || F.d) notMember(); return Promise.resolve(); }
    if (F.loading && !force) return F.loading;
    if (F.pending > 0) return Promise.resolve();
    req = S().fam.api('get').then(function (r) { if (F.loading === req) F.loading = null; if (F.pending > 0) return; merge(r); changed(); }, function (e) {
      if (F.loading === req) F.loading = null;
      if (e && e.code === 'not_family') notMember(); else if (!F.d) showLoadError();
    });
    F.loading = req; return req;
  }
  /* een actie naar de server. opt() past de gegevens meteen aan (zodat het direct te zien is); gaat het mis, dan wordt alles teruggezet. Geeft het antwoord terug, of null bij een fout. */
  function act(action, body, opt) {
    var snap = null;
    if (opt && F.d) { snap = JSON.stringify([F.d.menu, F.d.shop, F.d.tasks, F.d.acts, F.d.chores]); opt(); paint(); paintPop(); }
    F.pending++;
    return S().fam.api(action, body).then(function (r) {
      F.pending--;
      if (F.pending === 0) { merge(r); if (F.dropped) { F.dropped = false; load(true); } } else F.dropped = true;   /* er loopt nog een actie: dit antwoord is dan al achterhaald, we lezen straks alles opnieuw */
      changed(); return r;
    }, function (e) {
      F.pending--;
      if (snap && F.d) { var s = JSON.parse(snap); F.d.menu = s[0]; F.d.shop = s[1]; F.d.tasks = s[2]; F.d.acts = s[3]; F.d.chores = s[4]; }
      if (e && e.code === 'not_family') { notMember(); return null; }
      MAT.ui.toast(errText(e)); load(true); paint(); paintPop(); return null;
    });
  }
  function ensureFresh() { if (member() && !F.loading && F.pending === 0 && Date.now() - F.at > 20000) load(); }

  /* ---------- de gegevens op een rij gezet ---------- */
  function weekKey(off) { return iso(dn(F.d.week) + 7 * off); }
  /* de gerechten van een week: de lijst, of (bij oude weken) de gerechten van de dagen zonder dubbelen */
  function weekList(wk) {
    var w = menu().weeks[wk], out = [], seen = {}, i, d, k;
    if (w && Array.isArray(w.list)) return w.list;
    if (w && Array.isArray(w.days)) for (i = 0; i < w.days.length; i++) { d = w.days[i]; if (d && d.dish) { k = lc(d.dish); if (!seen[k]) { seen[k] = 1; out.push(d.dish); } } }
    return out;
  }
  function weekActs(wk) {
    var a = acts().items, out = [], i, lo = dn(wk), x;
    for (i = 0; i < a.length; i++) { x = dn(a[i].day); if (x >= lo && x <= lo + 6) out.push(a[i]); }
    out.sort(function (p, q) { return (p.day < q.day ? -1 : p.day > q.day ? 1 : 0) || ((p.ts || 0) - (q.ts || 0)); });
    return out;
  }
  /* een lijst in open (nieuwste bovenaan) en klaar (laatst afgevinkt bovenaan) */
  function split(list) {
    var open = [], done = [], i;
    for (i = 0; i < list.length; i++) (list[i].done ? done : open).push(list[i]);
    open.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    done.sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
    return { open: open, done: done };
  }
  function mineTask(x) { return x.to === me() || x.to === 'all'; }
  function canDone(x) { return x.to === 'all' || x.to === me() || x.by === me() || isAdmin(); }
  function chTotal() { var n = 0, i, it = chores().cfg.items; for (i = 0; i < it.length; i++) n += it[i].per; return n; }
  function chDoneN(kid) { var c = chores(), d = c.done[kid] || {}, n = 0, i, it = c.cfg.items; for (i = 0; i < it.length; i++) n += Math.min(d[it[i].id] || 0, it[i].per); return n; }
  function chIsFull(kid) { var t0 = chTotal(); return t0 > 0 && chDoneN(kid) >= t0; }

  /* ---------- de tab "Week" in de onderste balk ---------- */
  /* menu.js bouwt de balk (Home, Spellen, Chat). Wij zetten er voor gezinsleden een tab Week bij, helemaal rechts, en houden de lamp (--i) en de breedte (--n) kloppend,
     ook als menu.js de balk opnieuw tekent. Niet-gezinsleden krijgen niets: de tab wordt weggehaald. */
  var NAVQ = 0, NAVOBS = null, NAVEL = null;
  function setVar(el, k, v) { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); }
  function ensureNav() {
    var nav = document.getElementById('mat-bottom-nav'), a, last, links, i, n, act, isWeek, r;
    NAVQ = 0;
    if (!nav) return;
    if (nav !== NAVEL) {
      if (NAVOBS) { try { NAVOBS.disconnect(); } catch (e) {} }
      NAVEL = nav;
      if (window.MutationObserver) { NAVOBS = new MutationObserver(function () { schedNav(); }); NAVOBS.observe(nav, { attributes: true, attributeFilter: ['class', 'style'], childList: true, subtree: true }); }
    }
    a = nav.querySelector('a[data-r="week"]');
    if (member() && !a) {
      a = document.createElement('a'); a.setAttribute('href', '#/week'); a.setAttribute('data-r', 'week');
      a.innerHTML = IC.cal + '<span>' + esc(t('nav.week')) + '</span>';
    } else if (!member() && a) { a.parentNode.removeChild(a); a = null; }
    /* de tab Week staat helemaal rechts, na de laatste tab (de lamp .nav-ind blijft het laatste element); de andere tabs houden zo hun plek en hun nummer */
    if (a) {
      links = nav.querySelectorAll('a'); last = links[links.length - 1];
      if (!a.parentNode) nav.insertBefore(a, last ? last.nextElementSibling : null);   /* nieuw: na de laatste tab, voor de lamp */
      else if (last !== a) nav.insertBefore(a, last.nextElementSibling);               /* stond ergens anders: naar rechts */
    }
    if (a) { var lab = a.querySelector('span'); if (lab && lab.textContent !== t('nav.week')) lab.textContent = t('nav.week'); }
    if (nav.classList.contains('has-week') !== !!a) nav.classList.toggle('has-week', !!a);
    r = MAT.route ? MAT.route() : { name: '' }; isWeek = r.name === 'week';
    links = nav.querySelectorAll('a'); n = links.length;
    if (a) {
      if (a.classList.contains('active') !== isWeek) a.classList.toggle('active', isWeek);
      if (isWeek) { a.setAttribute('aria-current', 'page'); for (i = 0; i < n; i++) if (links[i] !== a) { links[i].classList.remove('active'); links[i].removeAttribute('aria-current'); } if (nav.classList.contains('no-tab')) nav.classList.remove('no-tab'); }
      else a.removeAttribute('aria-current');
      setVar(nav, '--n', String(n));
    } else if (nav.style.getPropertyValue('--n') && n < 4) nav.style.removeProperty('--n');
    act = -1; for (i = 0; i < n; i++) if (links[i].classList.contains('active')) act = i;
    if (act >= 0 && a) setVar(nav, '--i', String(act));
  }
  function schedNav() {
    if (NAVQ) return; NAVQ = 1;
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { try { ensureNav(); } catch (e) { NAVQ = 0; } }); else setTimeout(function () { try { ensureNav(); } catch (e) { NAVQ = 0; } }, 16);
  }
  var NAVSTART = 0;
  function startNav() {
    if (NAVSTART) { schedNav(); return; }
    NAVSTART = 1;
    if (MAT.onRender) MAT.onRender(function () { schedNav(); });
    if (MAT.store && MAT.store.subscribe) MAT.store.subscribe(function () { schedNav(); });
    if (window.MutationObserver && document.body) { var bo = new MutationObserver(function () { if (document.getElementById('mat-bottom-nav') !== NAVEL) schedNav(); }); bo.observe(document.body, { childList: true }); }
    schedNav();
  }


  /* ================= de pagina ================= */
  function weekTitle(off) { return off === 0 ? t('fam.thisWeek') : (off === 1 ? t('fam.nextWeek') : (off === -1 ? t('wk.lastWeek') : (off > 1 ? t('fam.inWeeks', { n: off }) : t('wk.weeksAgo', { n: -off })))); }
  function htmlWeekBar() {
    var wk = weekKey(F.off), end = iso(dn(wk) + 6), o = { day: 'numeric', month: 'short' };
    return '<div class="ws-bar"><button type="button" class="ws-nav" data-act="ws.prev" aria-label="' + esc(t('fam.prevWeek')) + '"' + (F.off <= -4 ? ' disabled' : '') + '>' + IC.prev + '</button>' +
      '<div class="ws-t"><b>' + esc(weekTitle(F.off)) + '</b><small>' + esc(fmt(wk, o) + ' \u2013 ' + fmt(end, o)) + '</small></div>' +
      '<button type="button" class="ws-nav" data-act="ws.next" aria-label="' + esc(t('fam.nextWeekA')) + '"' + (F.off >= 8 ? ' disabled' : '') + '>' + IC.next + '</button></div>';
  }
  /* het menu: alleen de gerechten van deze week, als balkje (geen dagen, geen datums) */
  function htmlMenu() {
    var wk = weekKey(F.off), list = weekList(wk), plan = canPlan(), i, h = '<section class="wc wm"><div class="wc-h"><b>' + esc(t('wk2.menu')) + '</b>' + (plan ? '<button type="button" class="wc-plus" data-act="ws.menu" aria-label="' + esc(t('wk2.menu.edit')) + '">' + IC.plus + '</button>' : '') + '</div>';
    if (!list.length) return h + '<p class="wc-none">' + esc(t(plan ? 'wk2.menu.empty.plan' : 'wk2.menu.empty')) + '</p></section>';
    h += '<div class="wm-c">';
    for (i = 0; i < list.length; i++) h += '<span class="wm-i">' + esc(list[i]) + '</span>';
    return h + '</div></section>';
  }
  /* activiteiten: alleen de dagen waarop iets is; iedereen kan er een maken */
  function htmlActs() {
    var wk = weekKey(F.off), list = weekActs(wk), i, a, can, h = '<section class="wc wa"><div class="wc-h"><b>' + esc(t('wk2.acts')) + '</b><button type="button" class="wc-plus" data-act="ws.act.new" aria-label="' + esc(t('wk2.act.new')) + '">' + IC.plus + '</button></div>';
    if (!list.length) return h + '<p class="wc-none">' + esc(t('wk2.act.none')) + '</p></section>';
    h += '<div class="wa-l">';
    for (i = 0; i < list.length; i++) {
      a = list[i]; can = a.by === me() || canPlan() || isAdmin();
      h += '<div class="wa-r' + (a.day === today() ? ' is-today' : '') + '"><span class="wa-d"><small>' + esc(dayName(a.day, false)) + '</small><b>' + parseInt(a.day.slice(8), 10) + '</b></span><span class="wa-t">' + esc(a.text) + '</span>' +
        (can ? '<button type="button" class="wa-x" data-act="ws.act.del" data-id="' + esc(a.id) + '" aria-label="' + esc(t('wk2.act.del')) + '">' + IC.x + '</button>' : '') + '</div>';
    }
    return h + '</div></section>';
  }
  /* de klusjes: per kind een kaart; tik op de naam voor de weken waarin alles klaar was */
  function htmlKidCard(kid) {
    var c = chores(), items = c.cfg.items, d = c.done[kid] || {}, h = '', i, j, it, n, full = chIsFull(kid), pts = c.pts[kid] || 0, streak = c.streak[kid] || 0, mine = kid === me(), may = mine || canPlan();
    h += '<div class="kc' + (full ? ' is-full' : '') + '"><button type="button" class="kc-h" data-act="ws.kid" data-kid="' + esc(kid) + '" aria-label="' + esc(t('wk2.kid.open', { name: userName(kid) })) + '"><b>' + esc(mine ? t('common.you') : userName(kid)) + '</b>' +
      '<span class="kc-s' + (streak ? ' on' : '') + '" title="' + esc(t('wk.streak')) + '">' + IC.flame + '<em>' + streak + '</em></span><span class="kc-p">' + IC.star + '<em>' + pts + '</em></span></button><div class="kc-l">';
    for (i = 0; i < items.length; i++) {
      it = items[i]; n = Math.min(d[it.id] || 0, it.per);
      h += '<div class="kc-r' + (n >= it.per ? ' ok' : '') + '"><span class="kc-n">' + esc(it.text) + '</span><span class="kc-b">';
      for (j = 0; j < it.per; j++) h += '<button type="button" class="kc-c' + (j < n ? ' on' : '') + '" data-act="ws.chore" data-kid="' + esc(kid) + '" data-id="' + esc(it.id) + '" data-n="' + (j < n ? -1 : 1) + '"' + (may && (j === n || j === n - 1) ? '' : ' disabled') + ' aria-pressed="' + (j < n) + '" aria-label="' + esc(it.text + ' ' + (j + 1) + '/' + it.per) + '">' + (j < n ? IC.check : '') + '</button>';
      h += '</span></div>';
    }
    return h + '</div></div>';
  }
  function htmlKids() {
    var c = chores(), h = '', i, kids;
    if (!c.kids.length || !c.cfg.items.length) return '';
    h = '<div class="ks"><div class="ks-h"><b>' + esc(t('wk.chores')) + '</b>' + (canPlan() ? '<button type="button" class="ks-e" data-act="ws.chores.edit" aria-label="' + esc(t('wk.chores.edit')) + '">' + IC.more + '</button>' : '') + '</div><div class="ks-g">';
    kids = c.kids.slice().sort(function (a, b) { return (a === me() ? -1 : 0) - (b === me() ? -1 : 0); });   /* jezelf eerst */
    for (i = 0; i < kids.length; i++) h += htmlKidCard(kids[i]);
    return h + '</div></div>';
  }
  function htmlLinks() {
    var open = split(shop().items).open.length, mine = 0, ideas = split(menu().ideas).open.length, i, tk = split(tasks().items).open;
    for (i = 0; i < tk.length; i++) if (mineTask(tk[i])) mine++;
    function lk(k, ic, name, n) { return '<button type="button" class="wl" data-act="ws.pop" data-k="' + k + '"><span class="wl-i">' + ic + '</span><b>' + esc(name) + '</b>' + (n ? '<em>' + n + '</em>' : '') + '</button>'; }
    return '<div class="wls">' + lk('shop', IC.cart, t('wk.t.shop'), open) + lk('tasks', IC.tasks, t('wk.t.tasks'), mine) + lk('ideas', IC.spark, t('wk.ideas'), ideas) + '</div>';
  }
  function skel() { return '<div class="ws" id="ws"><div id="ws-bar"></div><div class="ws-view" id="ws-view"><div id="ws-menu"></div><div id="ws-acts"></div></div><div id="ws-kids"></div><div id="ws-links"></div></div>'; }
  function paint() {
    var body;
    ownerCheck();
    if (!F.root || !F.d || !F.d.menu) return;
    body = byId('wk-body'); if (!body) return;
    if (F.built !== 'home') { body.innerHTML = skel(); body.__h = null; F.built = 'home'; }
    setHtml(byId('ws-bar'), htmlWeekBar()); setHtml(byId('ws-menu'), htmlMenu()); setHtml(byId('ws-acts'), htmlActs());
    setHtml(byId('ws-kids'), htmlKids()); setHtml(byId('ws-links'), htmlLinks());
  }

  /* ---------- vegen en weken ---------- */
  var SW = { x: 0, y: 0, t: 0, on: false };
  function swStart(e) { var p = e.touches ? e.touches[0] : e; if (!e.target.closest || !e.target.closest('#ws-view')) { SW.on = false; return; } SW.x = p.clientX; SW.y = p.clientY; SW.t = Date.now(); SW.on = true; }
  function swEnd(e) {
    var p, dx, dy; if (!SW.on) return; SW.on = false; p = e.changedTouches ? e.changedTouches[0] : e; if (!p) return;
    dx = p.clientX - SW.x; dy = p.clientY - SW.y;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - SW.t < 900) { if (dx < 0) MAT.act['ws.next'](); else MAT.act['ws.prev'](); }
  }
  MAT.act['ws.next'] = function () { if (F.off < 8) { F.off++; slide(1); } };
  MAT.act['ws.prev'] = function () { if (F.off > -4) { F.off--; slide(-1); } };
  function slide(dir) {
    var v = byId('ws-view'); paint();
    if (v && v.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { try { v.animate([{ transform: 'translateX(' + (dir * 36) + 'px)', opacity: 0.3 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (e) {} }
  }
  MAT.act['fam.retry'] = function () { load(true); };

  /* ---------- popups: een eenvoudige lijst ---------- */
  var KIND = { shop: { title: 'wk.t.shop', ph: 'wk2.shop.ph' }, tasks: { title: 'wk.t.tasks', ph: 'wk2.task.ph' }, ideas: { title: 'wk.ideas', ph: 'wk2.idea.ph' } };
  function openPop(k) {
    if (!F.d) return;
    if (k === 'menu') { if (canPlan()) menuSheet(); return; }
    if (!KIND.hasOwnProperty(k)) return;
    var h = '<div class="fm-sh wp" id="wp"><h2 class="sheet-title">' + esc(t(KIND[k].title)) + '</h2>' +
      '<form class="fm-add wp-add" data-k="' + k + '" autocomplete="off"><input class="fm-input" name="t" maxlength="' + (k === 'shop' ? 200 : 60) + '" enterkeyhint="send" placeholder="' + esc(t(KIND[k].ph)) + '" aria-label="' + esc(t(KIND[k].ph)) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('wk2.add')) + '">' + IC.plus + '</button></form>';
    if (k === 'tasks') h += '<div class="wp-for" id="wp-for"></div><div class="wp-who" id="wp-who"></div>';
    h += '<div id="wp-list"></div><div id="wp-hist" class="wp-hist"></div><button type="button" class="fm-btn ghost wp-close" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>';
    F.h[k] = false; if (k === 'tasks') F.taskTo = 'all';
    var sh = MAT.ui.sheet(h, { noFocus: true });
    F.pop = { kind: k, el: sh };
    sh.addEventListener('submit', onPopSubmit);
    paintPop();
  }
  MAT.act['ws.pop'] = function (el) { openPop(el.getAttribute('data-k')); };
  function metaLine(parts) { return parts.filter(function (x) { return !!x; }).join(' \u00b7 '); }
  function chkBtn(k, id, on, label, disabled) { return '<button type="button" class="wp-chk' + (on ? ' on' : '') + '" data-act="wp.check" data-k="' + k + '" data-id="' + esc(id) + '" data-on="' + (on ? 0 : 1) + '"' + (disabled ? ' disabled' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(label) + '">' + (on ? IC.check : '') + '</button>'; }
  function delBtn(k, id) { return '<button type="button" class="wp-x" data-act="wp.del" data-k="' + k + '" data-id="' + esc(id) + '" aria-label="' + esc(t('common.delete')) + '">' + IC.trash + '</button>'; }
  function histBlock(k, done, rowFn) {
    var h = '<button type="button" class="wp-hh' + (F.h[k] ? ' open' : '') + '" data-act="wp.hist" data-k="' + k + '" aria-expanded="' + (F.h[k] ? 'true' : 'false') + '"><span>' + esc(t('wk2.hist')) + ' <em>' + done.length + '</em></span>' + IC.down + '</button>', i;
    if (F.h[k]) { h += '<div class="wp-hrows">'; if (!done.length) h += '<p class="wp-none">' + esc(t('wk2.hist.empty')) + '</p>'; for (i = 0; i < done.length; i++) h += rowFn(done[i]); h += '</div>'; }
    return h;
  }
  function shopRow(it, isDone) {
    var m = isDone ? metaLine([it.doneBy ? userName(it.doneBy) : '', fmtMs(it.doneAt)]) : metaLine([it.by ? userName(it.by) : '', fmtMs(it.ts)]);
    return '<div class="wp-r' + (isDone ? ' is-done' : '') + '">' + chkBtn('shop', it.id, isDone, it.text, false) + '<span class="wp-t"><b>' + esc(it.text) + '</b><small>' + esc(m) + '</small></span>' + (isDone ? '' : delBtn('shop', it.id)) + '</div>';
  }
  function taskRow(x, isDone) {
    var m = isDone ? metaLine([t('wk2.done.by', { name: userName(x.doneBy) }), fmtMs(x.doneAt)]) : metaLine([t('wk2.task.forTo', { name: userName(x.to) }), x.by ? t('wk2.by', { name: userName(x.by) }) : '', fmtMs(x.ts)]);
    return '<div class="wp-r' + (isDone ? ' is-done' : '') + '">' + chkBtn('tasks', x.id, isDone, x.text, !canDone(x)) + '<span class="wp-t"><b>' + esc(x.text) + '</b><small>' + esc(m) + '</small></span>' + ((!isDone && (x.by === me() || isAdmin())) ? delBtn('tasks', x.id) : '') + '</div>';
  }
  function ideaRow(x, isDone) {
    var m = isDone ? metaLine([x.doneBy ? userName(x.doneBy) : '', fmtMs(x.doneAt)]) : metaLine([x.by ? userName(x.by) : '', fmtMs(x.ts)]);
    return '<div class="wp-r' + (isDone ? ' is-done' : '') + '">' + chkBtn('ideas', x.id, isDone, x.text, false) + '<span class="wp-t"><b>' + esc(x.text) + '</b><small>' + esc(m) + '</small></span>' + ((!isDone && (x.by === me() || canPlan() || isAdmin())) ? delBtn('ideas', x.id) : '') + '</div>';
  }
  function listHtml(k) {
    var i, sp, items, none, dn2;
    if (k === 'shop') { sp = split(shop().items); items = sp.open.map(function (x) { return shopRow(x, false); }); none = 'wk2.shop.empty'; return { open: items.length ? items.join('') : '<p class="wp-none">' + esc(t(none)) + '</p>', hist: histBlock('shop', sp.done, function (x) { return shopRow(x, true); }) }; }
    if (k === 'tasks') {
      sp = split(tasks().items); items = [];
      for (i = 0; i < sp.open.length; i++) if (!F.who || sp.open[i].to === F.who || sp.open[i].to === 'all') items.push(taskRow(sp.open[i], false));
      dn2 = sp.done.filter(function (x) { return !F.who || x.to === F.who || x.to === 'all'; });
      return { open: items.length ? items.join('') : '<p class="wp-none">' + esc(t('wk2.task.empty')) + '</p>', hist: histBlock('tasks', dn2, function (x) { return taskRow(x, true); }) };
    }
    sp = split(menu().ideas); items = sp.open.map(function (x) { return ideaRow(x, false); });
    return { open: items.length ? items.join('') : '<p class="wp-none">' + esc(t('wk2.idea.empty')) + '</p>', hist: histBlock('ideas', sp.done, function (x) { return ideaRow(x, true); }) };
  }
  /* de taken: voor wie (bij het toevoegen) en filteren op naam */
  function chipRow(sel, act_, withAll, allLabel) {
    var mem = (F.d && F.d.members) || [], h = '', i;
    h += '<button type="button" class="fm-chip' + (sel === (withAll ? '' : 'all') ? ' on' : '') + '" data-act="' + act_ + '" data-u="' + (withAll ? '' : 'all') + '">' + esc(allLabel) + '</button>';
    for (i = 0; i < mem.length; i++) h += '<button type="button" class="fm-chip' + (sel === mem[i] ? ' on' : '') + '" data-act="' + act_ + '" data-u="' + esc(mem[i]) + '">' + esc(mem[i] === me() ? t('common.you') : userName(mem[i])) + '</button>';
    return h;
  }
  function paintPop() {
    var l = byId('wp-list'), k = F.pop && F.pop.kind;
    if (!l || !k) return;
    if (k === 'tasks') { setHtml(byId('wp-for'), '<p class="wp-lab">' + esc(t('wk2.task.for')) + '</p><div class="wp-chips">' + chipRow(F.taskTo, 'wp.to', false, t('wk2.task.all')) + '</div>'); setHtml(byId('wp-who'), '<p class="wp-lab">' + esc(t('wk2.task.filter')) + '</p><div class="wp-chips">' + chipRow(F.who, 'wp.who', true, t('wk2.task.filter.all')) + '</div>'); }
    var parts = listHtml(k); setHtml(l, parts.open); setHtml(byId('wp-hist'), parts.hist);
  }
  MAT.act['wp.to'] = function (el) { F.taskTo = el.getAttribute('data-u') || 'all'; paintPop(); };
  MAT.act['wp.who'] = function (el) { var u = el.getAttribute('data-u'); F.who = (F.who === u) ? '' : u; paintPop(); };
  MAT.act['wp.hist'] = function (el) { var k = el.getAttribute('data-k'); F.h[k] = !F.h[k]; paintPop(); };
  function onPopSubmit(e) {
    var f = e.target, inp, v, k, p;
    if (!f || !f.classList || !f.classList.contains('wp-add')) return;
    e.preventDefault(); k = f.getAttribute('data-k'); inp = f.querySelector('input'); v = inp.value.replace(/\s+/g, ' ').trim();
    if (!v) return;
    inp.value = '';
    if (k === 'shop') p = act('shop_add', { text: v }, null).then(function (r) { if (r && r.dups && r.dups.length && !r.added) MAT.ui.toast(t('wk2.dup')); return r; });
    else if (k === 'tasks') p = act('task_add', { text: v, to: F.taskTo }, null);
    else p = act('idea_add', { text: v }, null).then(function (r) { if (r && r.dup) MAT.ui.toast(t('wk2.dup')); return r; });
    p.then(function (r) { if (!r && inp) inp.value = v; });
  }
  function findIn(list, id) { var i; for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  MAT.act['wp.check'] = function (el) {
    var k = el.getAttribute('data-k'), id = el.getAttribute('data-id'), on = el.getAttribute('data-on') === '1', m = me(), it, ts;
    if (!F.d) return;
    if (k === 'shop') { it = findIn(shop().items, id); if (!it) return; act('shop_check', { id: id, done: on ? 1 : 0 }, function () { it.done = on; it.doneBy = on ? m : ''; it.doneAt = on ? Date.now() : 0; }); }
    else if (k === 'tasks') { it = findIn(tasks().items, id); if (!it || !canDone(it)) return; act('task_done', { id: id, done: on ? 1 : 0 }, function () { it.done = on; it.doneBy = on ? m : ''; it.doneAt = on ? Date.now() : 0; }); }
    else { it = findIn(menu().ideas, id); if (!it) return; act('idea_done', { id: id, done: on ? 1 : 0 }, function () { it.done = on; it.doneBy = on ? m : ''; it.doneAt = on ? Date.now() : 0; }); }
  };
  MAT.act['wp.del'] = function (el) {
    var k = el.getAttribute('data-k'), id = el.getAttribute('data-id'), L;
    if (!F.d) return;
    function drop(list) { var i; for (i = 0; i < list.length; i++) if (list[i].id === id) { list.splice(i, 1); return; } }
    if (k === 'shop') { L = shop().items; act('shop_del', { id: id }, function () { drop(L); }); }
    else if (k === 'tasks') { L = tasks().items; act('task_del', { id: id }, function () { drop(L); }); }
    else { L = menu().ideas; act('idea_del', { id: id }, function () { drop(L); }); }
  };

  /* ---------- het menu van de week: kies uit een lijst die zichzelf aanvult ---------- */
  MAT.act['ws.menu'] = function () { if (F.d && canPlan()) menuSheet(); };
  function menuSheet() {
    var wk = weekKey(F.off), chosen = {}, order = [], lib = menu().lib.slice(), sh, i, seen = {};
    lib.sort(function (a, b) { return ((b.n || 0) - (a.n || 0)) || ((b.ts || 0) - (a.ts || 0)); });
    for (i = 0; i < lib.length; i++) { order.push(lib[i].t); seen[lc(lib[i].t)] = 1; }
    weekList(wk).forEach(function (x) { chosen[lc(x)] = x; if (!seen[lc(x)]) { seen[lc(x)] = 1; order.push(x); } });
    function list() {
      var h = '', k;
      if (!order.length) return '<p class="wp-none">' + esc(t('wk2.menu.libEmpty')) + '</p>';
      for (k = 0; k < order.length; k++) {
        h += '<div class="wp-r' + (chosen[lc(order[k])] ? ' is-on' : '') + '"><button type="button" class="wp-chk' + (chosen[lc(order[k])] ? ' on' : '') + '" data-me="tog" data-i="' + k + '" aria-pressed="' + (chosen[lc(order[k])] ? 'true' : 'false') + '" aria-label="' + esc(order[k]) + '">' + (chosen[lc(order[k])] ? IC.check : '') + '</button><span class="wp-t"><b>' + esc(order[k]) + '</b></span>' +
          '<button type="button" class="wp-x" data-me="rm" data-i="' + k + '" aria-label="' + esc(t('wk2.menu.rm')) + '">' + IC.trash + '</button></div>';
      }
      return h;
    }
    sh = MAT.ui.sheet('<div class="fm-sh wp" id="wp"><h2 class="sheet-title">' + esc(t('wk2.menu.title', { range: range(wk) })) + '</h2><p class="wp-hint">' + esc(t('wk2.menu.hint')) + '</p>' +
      '<form class="fm-add wp-add" autocomplete="off"><input class="fm-input" name="t" maxlength="60" enterkeyhint="send" placeholder="' + esc(t('wk2.menu.ph')) + '" aria-label="' + esc(t('wk2.menu.ph')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('wk2.add')) + '">' + IC.plus + '</button></form>' +
      '<div id="wp-mlist" class="wp-ml">' + list() + '</div><div class="fm-btns"><button type="button" class="fm-btn primary" data-me="save">' + esc(t('wk2.menu.done')) + '</button><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div></div>', { noFocus: true });
    F.pop = { kind: 'menu', el: sh };
    function redraw() { var l = sh.querySelector('#wp-mlist'); if (l) l.innerHTML = list(); }
    sh.addEventListener('submit', function (e) {
      var inp, v, key; e.preventDefault(); inp = sh.querySelector('input[name="t"]'); v = inp.value.replace(/\s+/g, ' ').trim(); if (!v) return;
      key = lc(v); inp.value = '';
      if (!seen[key]) { seen[key] = 1; order.unshift(cap(v)); chosen[key] = cap(v); } else { for (var q = 0; q < order.length; q++) if (lc(order[q]) === key) chosen[key] = order[q]; }
      redraw();
    });
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-me]') : null, a, i2, key, dishes = [], j, body, w, lm;
      if (!b) return; a = b.getAttribute('data-me'); i2 = parseInt(b.getAttribute('data-i'), 10);
      if (a === 'tog') { key = lc(order[i2]); if (chosen[key]) delete chosen[key]; else chosen[key] = order[i2]; redraw(); }
      else if (a === 'rm') {
        key = lc(order[i2]); delete chosen[key]; lm = order[i2]; order.splice(i2, 1); delete seen[key]; redraw();
        act('menu_lib_del', { t: lm }, function () { var L = menu().lib, z; for (z = 0; z < L.length; z++) if (lc(L[z].t) === key) { L.splice(z, 1); break; } });
      }
      else if (a === 'save') {
        for (j = 0; j < order.length; j++) if (chosen[lc(order[j])]) dishes.push(order[j]);
        MAT.ui.closeSheet(true);
        act('menu_week', { week: wk, dishes: dishes }, function () {
          var m = menu(), L = m.lib, z, y, found; w = m.weeks[wk]; if (!w) w = m.weeks[wk] = { days: [] }; w.list = dishes.slice(0, 14);
          for (z = 0; z < dishes.length; z++) { found = false; for (y = 0; y < L.length; y++) if (lc(L[y].t) === lc(dishes[z])) found = true; if (!found) L.push({ t: dishes[z], n: 1, ts: Date.now() }); }
        });
      }
    });
  }

  /* ---------- een activiteit maken ---------- */
  MAT.act['ws.act.new'] = function () { if (F.d) actSheet(); };
  function actSheet() {
    var wk = weekKey(F.off), sel = (dn(today()) >= dn(wk) && dn(today()) <= dn(wk) + 6) ? today() : wk, sh, h = '', i, key;
    for (i = 0; i < 7; i++) { key = iso(dn(wk) + i); h += '<button type="button" class="fm-chip wp-day' + (key === sel ? ' on' : '') + '" data-ad="' + key + '" aria-pressed="' + (key === sel ? 'true' : 'false') + '"><small>' + esc(dayName(key, false)) + '</small> <b>' + parseInt(key.slice(8), 10) + '</b></button>'; }
    sh = MAT.ui.sheet('<div class="fm-sh wp" id="wp"><h2 class="sheet-title">' + esc(t('wk2.act.new')) + '</h2><p class="wp-lab">' + esc(t('wk2.act.day')) + '</p><div class="wp-chips wp-days">' + h + '</div>' +
      '<form class="fm-add wp-add" autocomplete="off"><input class="fm-input" name="t" maxlength="60" enterkeyhint="send" placeholder="' + esc(t('wk2.act.ph')) + '" aria-label="' + esc(t('wk2.act.ph')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('wk2.act.save')) + '">' + IC.check + '</button></form>' +
      '<button type="button" class="fm-btn ghost wp-close" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>', { noFocus: true });
    F.pop = { kind: 'act', el: sh };
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ad]') : null, all, j; if (!b) return; sel = b.getAttribute('data-ad');
      all = sh.querySelectorAll('[data-ad]'); for (j = 0; j < all.length; j++) { all[j].classList.toggle('on', all[j] === b); all[j].setAttribute('aria-pressed', all[j] === b ? 'true' : 'false'); }
    });
    sh.addEventListener('submit', function (e) {
      var inp = sh.querySelector('input[name="t"]'), v, day = sel; e.preventDefault(); v = inp.value.replace(/\s+/g, ' ').trim(); if (!v) { MAT.ui.toast(t('fam.err.empty')); return; }
      MAT.ui.closeSheet(true);
      act('act_add', { day: day, text: v }, function () { acts().items.push({ id: 'a_tmp' + Date.now(), day: day, text: cap(v), by: me(), ts: Date.now() }); });
    });
  }
  MAT.act['ws.act.del'] = function (el) {
    var id = el.getAttribute('data-id'); if (!F.d) return;
    act('act_del', { id: id }, function () { var L = acts().items, i; for (i = 0; i < L.length; i++) if (L[i].id === id) { L.splice(i, 1); break; } });
  };

  /* ---------- een kind: de weken waarin alles klaar was ---------- */
  MAT.act['ws.kid'] = function (el) { if (F.d) kidSheet(el.getAttribute('data-kid')); };
  function kidSheet(kid) {
    var c = chores(), hist = (c.hist && c.hist[kid]) ? c.hist[kid].slice().reverse() : [], full = 0, i, h, x, cur = chDoneN(kid), tot = chTotal(), rows = '';
    for (i = 0; i < hist.length; i++) if (hist[i].f) full++;
    for (i = 0; i < hist.length; i++) { x = hist[i]; rows += '<div class="kw-r' + (x.f ? ' is-full' : '') + '"><span class="kw-d">' + esc(range(x.w)) + '</span>' + (x.f ? '<span class="kw-b">' + IC.check + '<b>100%</b></span>' : '<span class="kw-n">' + esc(t('wk2.kid.of', { a: x.n, b: x.t })) + '</span>') + '</div>'; }
    h = '<div class="fm-sh wp"><h2 class="sheet-title">' + esc(userName(kid)) + '</h2><div class="kw-sum"><span class="kw-s' + ((c.streak[kid] || 0) ? ' on' : '') + '">' + IC.flame + '<b>' + (c.streak[kid] || 0) + '</b><small>' + esc(t('wk2.kid.streak')) + '</small></span>' +
      '<span class="kw-s">' + IC.star + '<b>' + (c.pts[kid] || 0) + '</b><small>' + esc(t('wk2.kid.pts')) + '</small></span><span class="kw-s on">' + IC.check + '<b>' + full + '</b><small>' + esc(t('wk2.kid.full')) + '</small></span></div>' +
      '<p class="wp-lab">' + esc(t('wk2.kid.cur')) + '</p><div class="kw-r' + (tot && cur >= tot ? ' is-full' : '') + '"><span class="kw-d">' + esc(range(c.week)) + '</span>' + (tot && cur >= tot ? '<span class="kw-b">' + IC.check + '<b>100%</b></span>' : '<span class="kw-n">' + esc(t('wk2.kid.of', { a: cur, b: tot })) + '</span>') + '</div>' +
      '<p class="wp-lab">' + esc(t('wk2.kid.weeks')) + '</p>' + (rows ? '<div class="kw-l">' + rows + '</div>' : '<p class="wp-none">' + esc(t('wk2.kid.none')) + '</p>') +
      '<button type="button" class="fm-btn ghost wp-close" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>';
    MAT.ui.sheet(h, { noFocus: true }); F.pop = null;
  }

  /* ---------- de klusjes aanpassen en afvinken ---------- */
  MAT.act['ws.chore'] = function (el) {
    var kid = el.getAttribute('data-kid'), id = el.getAttribute('data-id'), step = parseInt(el.getAttribute('data-n'), 10) === -1 ? -1 : 1, c, it, i;
    if (!F.d || !F.d.chores) return;
    c = F.d.chores;
    act('chore', { kid: kid, id: id, n: step }, function () {
      var d = c.done[kid] = c.done[kid] || {}; d[id] = Math.max(0, (d[id] || 0) + step); c.pts[kid] = Math.max(0, (c.pts[kid] || 0) + c.cfg.pts * step);
    }).then(function (r) { if (r && step > 0 && F.d && F.d.chores && chIsFull(kid)) MAT.ui.toast(t('wk.kid.full', { name: userName(kid) })); });
  };
  MAT.act['ws.chores.edit'] = function () { if (F.d && canPlan()) choresSheet(); };
  function choresSheet() {
    var c = chores(), rows = c.cfg.items.map(function (x) { return { id: x.id, text: x.text, per: x.per }; }), sel = {}, mem = F.d.members || [], h, sh, i;
    for (i = 0; i < c.kids.length; i++) sel[c.kids[i]] = 1;
    function draw() {
      var s = '<h2 class="sheet-title">' + esc(t('wk.chores.edit')) + '</h2><div class="ce-l">', k;
      for (k = 0; k < rows.length; k++) s += '<div class="ce-r"><input class="fm-input ce-n" data-i="' + k + '" maxlength="30" value="' + esc(rows[k].text) + '" aria-label="' + esc(t('wk.chore.name')) + '"><div class="ce-q"><button type="button" class="fm-mini" data-ce="-" data-i="' + k + '" aria-label="-">-</button><b>' + rows[k].per + 'x</b><button type="button" class="fm-mini" data-ce="+" data-i="' + k + '" aria-label="+">+</button></div><button type="button" class="fm-x" data-ce="x" data-i="' + k + '" aria-label="' + esc(t('common.delete')) + '">' + IC.trash + '</button></div>';
      s += '</div><button type="button" class="fm-btn ghost" data-ce="add">' + IC.plus + '<span>' + esc(t('wk.chore.add')) + '</span></button><p class="fm-lab">' + esc(t('wk.chore.who')) + '</p><div class="fm-chips ce-w">';
      for (k = 0; k < mem.length; k++) s += '<button type="button" class="fm-chip fm-pers' + (sel[mem[k]] ? ' on' : '') + '" data-ce="who" data-u="' + esc(mem[k]) + '">' + av(mem[k], 'fm-av-s') + '<span>' + esc(userName(mem[k])) + '</span></button>';
      s += '</div><div class="ce-p"><label>' + esc(t('wk.chore.pts')) + ' <input class="fm-input" id="ce-pts" type="number" min="0" max="50" value="' + c.cfg.pts + '"></label><label>' + esc(t('wk.chore.bonus')) + ' <input class="fm-input" id="ce-bonus" type="number" min="0" max="200" value="' + c.cfg.bonus + '"></label></div>' +
        '<div class="fm-btns"><button type="button" class="fm-btn primary" data-ce="save">' + esc(t('adm.save')) + '</button><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>';
      return s;
    }
    sh = MAT.ui.sheet('<div class="fm-sh" id="ce">' + draw() + '</div>');
    function keep() { var ns = sh.querySelectorAll('.ce-n'), k; for (k = 0; k < ns.length; k++) rows[+ns[k].getAttribute('data-i')].text = ns[k].value; }
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ce]') : null, a, i2, root;
      if (!b) return; a = b.getAttribute('data-ce'); i2 = parseInt(b.getAttribute('data-i'), 10); keep();
      if (a === '-') rows[i2].per = Math.max(1, rows[i2].per - 1); else if (a === '+') rows[i2].per = Math.min(7, rows[i2].per + 1);
      else if (a === 'x') rows.splice(i2, 1); else if (a === 'add') { if (rows.length < 12) rows.push({ id: '', text: '', per: 1 }); }
      else if (a === 'who') { var u = b.getAttribute('data-u'); if (sel[u]) delete sel[u]; else sel[u] = 1; }
      else if (a === 'save') {
        var clean = rows.filter(function (r) { return r.text.replace(/\s+/g, '') !== ''; }), kids = Object.keys(sel), body;
        if (!clean.length) { MAT.ui.toast(t('fam.err.empty')); return; }
        body = { items: clean.map(function (r) { var o = { text: r.text, per: r.per }; if (r.id) o.id = r.id; return o; }), kids: kids, pts: parseInt(sh.querySelector('#ce-pts').value, 10) || 0, bonus: parseInt(sh.querySelector('#ce-bonus').value, 10) || 0 };
        MAT.ui.closeSheet(true); act('chores_set', body, null).then(function (res) { if (res) { MAT.ui.toast(t('adm.saved')); load(true); } }); return;
      }
      root = sh.querySelector('#ce'); root.innerHTML = draw();
    });
  }

  /* ---------- gezinsleden en uitleg ---------- */
  MAT.act['fam.more'] = function () {
    var h, sh, mem, pl, i;
    if (!F.d) return;
    mem = F.d.members || []; pl = F.d.planners || [];
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t('wk.title')) + '</h2><p class="sheet-text">' + esc(t('fam.aboutText')) + '</p><div class="fm-list in">';
    for (i = 0; i < mem.length; i++) h += '<div class="fm-row fm-hrow">' + av(mem[i], 'fm-av-s') + '<span class="fm-txt3">' + esc(userName(mem[i])) + (pl.indexOf(mem[i]) >= 0 ? '<small>' + esc(t('fam.planner')) + '</small>' : '') + '</span></div>';
    h += '</div><div class="fm-btns">' + (isAdmin() ? '<button type="button" class="fm-btn primary" data-act="fam.members">' + esc(t('fam.members')) + '</button>' : '') + '<button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div></div>';
    sh = MAT.ui.sheet(h);
  };
  MAT.act['fam.members'] = function () {
    var all, h, sh, mem, pl, i, p;
    if (!F.d || !isAdmin() || !F.d.all) return;
    all = F.d.all; mem = {}; pl = {};
    for (i = 0; i < all.length; i++) { mem[all[i].id] = all[i].member; pl[all[i].id] = all[i].planner; }
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t('fam.members')) + '</h2><p class="sheet-text">' + esc(t('fam.membersText')) + '</p><div class="fm-list in" id="fm-mlist">';
    for (i = 0; i < all.length; i++) {
      p = all[i];
      h += '<div class="fm-row fm-mrow" data-u="' + esc(p.id) + '">' + av(p.id, 'fm-av-s') + '<span class="fm-txt3">' + esc(p.name) + '</span>' +
        '<label class="fm-sw"><input type="checkbox" data-k="m" ' + (mem[p.id] ? 'checked ' : '') + (p.id === me() ? 'disabled ' : '') + 'aria-label="' + esc(t('fam.isMember', { name: p.name })) + '"><span>' + esc(t('fam.member')) + '</span></label>' +
        '<label class="fm-sw"><input type="checkbox" data-k="p" ' + (pl[p.id] ? 'checked ' : '') + 'aria-label="' + esc(t('fam.isPlanner', { name: p.name })) + '"><span>' + esc(t('fam.plans')) + '</span></label></div>';
    }
    h += '</div><div class="fm-btns"><button type="button" class="fm-btn primary" id="fm-msave">' + esc(t('adm.save')) + '</button><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div></div>';
    sh = MAT.ui.sheet(h);
    sh.querySelector('#fm-msave').addEventListener('click', function () {
      var ms = [], ps = [], rows = sh.querySelectorAll('.fm-mrow'), r, id, m, pp;
      for (r = 0; r < rows.length; r++) { id = rows[r].getAttribute('data-u'); m = rows[r].querySelector('[data-k="m"]').checked; pp = rows[r].querySelector('[data-k="p"]').checked; if (m) { ms.push(id); if (pp) ps.push(id); } }
      MAT.ui.closeSheet(true);
      act('members_set', { members: ms, planners: ps }, null).then(function (res) { if (res) { MAT.ui.toast(t('adm.saved')); load(); } });
    });
  };


  /* ---------- de route: #/week (de oude adressen openen een popup) ---------- */
  MAT.routes.week = {
    html: function () {
      return '<div class="wk-page wk-is-home"><header class="home-head wk-head"><div><h1 class="h-title">' + esc(t('wk.title')) + '</h1></div><button type="button" class="icon-btn wk-more" data-act="fam.more" aria-label="' + esc(t('common.more')) + '">' + IC.more + '</button></header>' +
        '<div class="fm wk-body" id="wk-body"><div class="fm-load">' + esc(t('fam.loading')) + '</div></div></div>';
    },
    mount: function (root, r) {
      var k;
      F.root = root; F.built = ''; F.off = 0; F.openAfter = popOf(r); F.pop = null;   /* de startpagina begint altijd bij deze week */
      startNav();
      if (!member()) { setTimeout(function () { MAT.go('home'); }, 0); return; }
      stopPolling();   /* een nieuwe opbouw ruimt eerst op wat er nog liep, zodat er nooit twee timers of luisteraars zijn */
      root.addEventListener('touchstart', swStart, { passive: true }); root.addEventListener('touchend', swEnd, { passive: true });
      F.vis = function () { if (document.visibilityState === 'visible') load(); };
      document.addEventListener('visibilitychange', F.vis);
      F.poll = setInterval(function () { if (document.visibilityState === 'visible') load(); }, 5000);
      if (F.d) { paint(); if (F.openAfter) { k = F.openAfter; F.openAfter = ''; openPop(k); } }
      load();
    },
    /* de winkel meldt een wijziging, of het adres wisselt zonder dat de pagina opnieuw wordt opgebouwd */
    update: function (r) {
      var k = popOf(r);
      ownerCheck(); if (!member()) { notMember(); return; }
      paint(); if (k && F.d) openPop(k);
    },
    leave: function () { stopPolling(); F.root = null; F.built = ''; F.pop = null; }
  };
  function stopPolling() {
    clearInterval(F.poll); F.poll = 0;
    if (F.vis) { document.removeEventListener('visibilitychange', F.vis); F.vis = null; }
    if (F.root) { F.root.removeEventListener('touchstart', swStart); F.root.removeEventListener('touchend', swEnd); }
  }
  /* de oude adressen (#/gezin, #/gezin/menu ...) sturen door; meldingen op toestellen die nog niet bijgewerkt zijn blijven zo werken */
  MAT.routes.gezin = {
    html: function () { return ''; },
    mount: function (root, r) {
      var map = { menu: 'menu', boodschappen: 'boodschappen', taken: 'taken', geschiedenis: '' }, to = '#/week' + ((r && r.id && map.hasOwnProperty(r.id) && map[r.id]) ? '/' + map[r.id] : '');
      try { location.replace(to); } catch (e) { MAT.go(to.slice(2)); }
    }
  };

  /* ---------- het blokje op Home ---------- */
  function homeCard() {
    var d, list = [], open = 0, mine = 0, sub, meta, i, tk;
    ownerCheck();
    if (!member()) return '';
    ensureFresh(); schedNav();
    d = F.d;
    if (d && d.menu) { list = weekList(d.week); open = split(shop().items).open.length; tk = split(tasks().items).open; for (i = 0; i < tk.length; i++) if (mineTask(tk[i])) mine++; }
    sub = !d ? t('fam.cardSub') : (list.length ? list.slice(0, 3).join(' \u00b7 ') + (list.length > 3 ? ' +' + (list.length - 3) : '') : t('wk2.card.none'));
    meta = !d ? t('fam.cardMeta') : t('fam.cardCounts', { a: open, b: mine });
    return '<a class="gcard fam-home' + (mine && d ? ' is-turn' : '') + '" href="#/week"><span class="gthumb fam-thumb">' + IC.cal + '</span><span class="gc-main"><span class="gc-name">' + esc(t('wk.title')) + '</span><span class="gc-sub">' + esc(sub) + '</span><span class="gc-meta">' + esc(meta) + '</span></span>' + (MAT.icon ? MAT.icon('chevron', 'gc-chev') : '') + '</a>';
  }
  MAT.fam = { homeCard: homeCard, icon: IC.cal, state: function () { return F; }, ensureNav: ensureNav };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNav); else startNav();
})();
