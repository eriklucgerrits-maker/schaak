/* HEEO fam.js (0.9.27) - Week: een eigen pagina naast Home, Spellen en Chat, alleen voor de gezinsleden. Alles vanaf een scherm, zonder tabs:
     - het menu van de week: een lijst gerechten (zonder dagen). Erik (en de andere invullers) kiezen ze uit een lijst die zichzelf aanvult.
     - activiteiten van de week (iedereen kan er een maken): alleen de dagen met een activiteit staan erbij.
     - de klusjes van de kinderen met punten en streak (tik op een kind voor de weken waarin alles klaar was).
     - Boodschappen, Taken en Ideeen zijn een eenvoudige lijst in een popup (niet per week): afstrepen zet het in de geschiedenis.
   Agenda koppelen (alleen de beheerder, 0.9.29): afspraken uit een iCloud-, Google- of Outlook-agenda komen vanzelf bij Activiteiten (src ical, alleen te lezen).
   Tik op een dag voor die dag in zijn geheel (uurraster, veeg voor een andere dag). Activiteiten krijgen standaard een herinnering 15 minuten van tevoren (de server verstuurt ze).
   Veeg naar links of rechts (overal op de pagina) voor een andere week. Activiteiten hebben een tijd (of hele dag) en kunnen herhalen; tik op de kaart voor alle aankomende activiteiten. Gerechten kunnen worden doorgestreept. De oude adressen (#/week/boodschappen, #/week/taken, #/week/menu en #/gezin/...) openen de juiste popup.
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
    star: svg('<path d="M12 3.5l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>'),
    repeat: svg('<path d="M17 2.5l3 3-3 3"/><path d="M4 11V9.5A4 4 0 0 1 8 5.5h12"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>'),
    upload: svg('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>'),
    edit: svg('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/>')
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

  /* een blad (popup) openen; zodra het sluit weet de pagina dat er niets meer open staat */
  function fsheet(html, opt) { opt = opt || {}; opt.onClose = function () { if (F) F.pop = null; }; return MAT.ui.sheet(html, opt); }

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
  function cal() { return (F.d && F.d.cal) || { items: [], rev: 0 }; }   /* de afspraken uit de gekoppelde agenda (alleen te lezen) */
  function calStat() { return (F.d && F.d.calstat) || null; }
  function chores() { return (F.d && F.d.chores) || { cfg: { items: [], pts: 1, bonus: 5 }, kids: [], done: {}, pts: {}, streak: {}, best: {}, prev: {}, hist: {}, week: '' }; }
  function today() { return F.d ? F.d.today : ''; }
  function canPlan() { return !!(F.d && F.d.plan); }
  function isAdmin() { return !!(F.d && F.d.admin); }
  function rev(doc) { return (doc && doc.rev) || 0; }
  function merge(res) {
    var f, i, keys = ['menu', 'shop', 'tasks', 'acts', 'cal', 'chores'], meta = ['now', 'today', 'dow', 'week', 'me', 'members', 'planners', 'plan', 'admin', 'all', 'calstat'];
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
  /* ---------- activiteiten: dagen, tijden en herhaling ---------- */
  function wdOf(n) { return ((n + 4) % 7 + 7) % 7; }   /* 0 = zondag */
  function daysIn(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  var DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
  /* de dagen (als nummers) waarop een activiteit valt tussen lo en hi (inclusief); overgeslagen dagen (ex) tellen niet mee */
  function actDays(it, lo, hi) {
    var out = [], s = dn(it.day), r = it.rep, ex = it.ex || [], u, d, x, n, first, wd, wk0, wi, st, y0, m0, dom, k, y, m, dd;
    if (isNaN(s)) return out;
    if (!r || !r.k) { if (s >= lo && s <= hi && ex.indexOf(it.day) < 0) out.push(s); return out; }
    u = r.until ? dn(r.until) : 1e12; if (hi > u) hi = u;
    d = Math.max(lo, s); if (hi < d) return out;
    n = Math.max(1, r.n || 1);
    if (r.k === 'd') { first = s + Math.ceil((d - s) / n) * n; for (x = first; x <= hi; x += n) out.push(x); }
    else if (r.k === 'w') {
      wd = (r.dw && r.dw.length) ? r.dw : [wdOf(s)]; wk0 = s - wdOf(s);
      for (x = d; x <= hi; x++) { wi = Math.round((x - wdOf(x) - wk0) / 7); if (wi % n === 0 && wd.indexOf(wdOf(x)) >= 0) out.push(x); }
    } else {
      st = new Date(s * 86400000); y0 = st.getUTCFullYear(); m0 = st.getUTCMonth(); dom = st.getUTCDate();
      for (k = 0; k < 600; k += n) { y = y0 + Math.floor((m0 + k) / 12); m = (m0 + k) % 12; dd = Math.min(dom, daysIn(y, m)); x = Math.round(Date.UTC(y, m, dd) / 86400000); if (x > hi) break; if (x >= d) out.push(x); }
    }
    return out.filter(function (q) { return ex.indexOf(iso(q)) < 0; });
  }
  function tKey(it) { return (it.all === false && it.tf) ? it.tf : ''; }
  /* alle keren dat er iets is tussen twee dagen: { it, n: dagnummer, day: 'JJJJ-MM-DD' }, op volgorde van dag en tijd (hele dag eerst) */
  function occurrences(lo, hi) {
    var ca = cal().items, own = acts().items, out = [], seen = {}, i, j, ds, k;
    function key(it, day) { return lc(it.text) + '|' + day + '|' + tKey(it); }
    /* wat uit de agenda komt gaat voor: een eigen activiteit met precies dezelfde titel, dag en tijd (bijvoorbeeld een eerdere CSV-import) wordt dan niet dubbel getoond */
    for (i = 0; i < ca.length; i++) { ds = actDays(ca[i], lo, hi); for (j = 0; j < ds.length; j++) { k = key(ca[i], iso(ds[j])); seen[k] = 1; out.push({ it: ca[i], n: ds[j], day: iso(ds[j]) }); } }
    for (i = 0; i < own.length; i++) { ds = actDays(own[i], lo, hi); for (j = 0; j < ds.length; j++) { if (seen[key(own[i], iso(ds[j]))]) continue; out.push({ it: own[i], n: ds[j], day: iso(ds[j]) }); } }
    out.sort(function (p, q) { var a1 = tKey(p.it), b1 = tKey(q.it); return (p.n - q.n) || (a1 < b1 ? -1 : a1 > b1 ? 1 : 0) || ((p.it.ts || 0) - (q.it.ts || 0)); });
    return out;
  }
  function weekActs(wk) { var lo = dn(wk); return occurrences(lo, lo + 6); }
  function actTime(it) { return (it.all === false && it.tf) ? it.tf + (it.tt ? ' \u2013 ' + it.tt : '') : t('wk3.allday'); }
  function joinList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + t('wk3.and') + ' ' + a[a.length - 1]; }
  function dowName(d) { return dayName(iso(3 + d), true).toLowerCase(); }   /* 1970-01-04 was een zondag */
  /* "Elke dinsdag en donderdag tot 31 mrt 2027" */
  function repText(it) {
    var r = it.rep, s, days, dom;
    if (!r || !r.k) return '';
    if (r.k === 'd') s = r.n === 1 ? t('wk3.rep.d1') : t('wk3.rep.dn', { n: r.n });
    else if (r.k === 'w') {
      days = joinList(((r.dw && r.dw.length) ? r.dw : [wdOf(dn(it.day))]).slice().sort(function (p, q) { return DOW_ORDER.indexOf(p) - DOW_ORDER.indexOf(q); }).map(dowName));
      s = r.n === 1 ? t('wk3.rep.w1', { days: days }) : (r.n === 2 ? t('wk3.rep.w2', { days: days }) : t('wk3.rep.wn', { n: r.n, days: days }));
    } else if (r.n % 12 === 0) {   /* een verjaardag: elke 12 maanden is elk jaar */
      dom = fmt(it.day, { day: 'numeric', month: 'long' }); s = r.n === 12 ? t('wk4.rep.y1', { date: dom }) : t('wk4.rep.yn', { n: r.n / 12, date: dom });
    } else { dom = parseInt(it.day.slice(8), 10); s = r.n === 1 ? t('wk3.rep.m1', { d: dom }) : t('wk3.rep.mn', { n: r.n, d: dom }); }
    return s + (r.until ? ' ' + t('wk3.until', { date: fmt(r.until, { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '') }) : '');
  }
  function canEditAct(it) { return !!it && it.src !== 'ical' && (it.by === me() || isAdmin()); }   /* afspraken uit de agenda wijzig je in de agenda zelf */
  /* ---------- tijd: minuten, de klok van nu, het weeknummer en de herinnering ---------- */
  function mins(tm) { return parseInt(tm.slice(0, 2), 10) * 60 + parseInt(tm.slice(3, 5), 10); }
  function isTimed(it) { return !!it && it.all === false && /^\d\d:\d\d$/.test(it.tf || ''); }
  /* het eind van een activiteit in minuten; zonder eindtijd tellen we een uur (alleen om te tekenen) */
  function endMin(it, s) { var e = (it.tt && /^\d\d:\d\d$/.test(it.tt)) ? mins(it.tt) : s + 60; if (e <= s) e = s + 60; return Math.min(e, 1440); }
  /* de tijd nu in Nederland, in minuten sinds middernacht, op de klok van de server (zodat een afwijkende klok op de telefoon niets uitmaakt) */
  function nlNowMin() {
    var ms = ((F.d && F.d.now) ? F.d.now + (F.at ? Date.now() - F.at : 0) : Date.now()), p;
    try { p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)).split(':'); return (parseInt(p[0], 10) % 24) * 60 + parseInt(p[1], 10); }
    catch (e) { var d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); }
  }
  function isoWeek(n) {
    var d = new Date(n * 86400000), w1;
    d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); w1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((d - w1) / 86400000 - 3 + ((w1.getUTCDay() + 6) % 7)) / 7);
  }
  var REM_DEFAULT = 15, REM_LIST = [0, 5, 10, 15, 30, 60, 120, 1440];
  /* de herinnering van een activiteit: -1 = geen, anders het aantal minuten van tevoren. Een hele dag heeft er geen; zonder instelling geldt de standaard (15 minuten). */
  function remMinutes(it) { if (!isTimed(it)) return -1; return (typeof it.rem === 'number' && it.rem >= -1) ? it.rem : REM_DEFAULT; }
  function remLabel(m) {
    if (m < 0) return t('wk5.rem.none');
    if (m === 0) return t('wk5.rem.l0');
    if (m < 60) return t('wk5.rem.lm', { n: m });
    if (m < 1440) return m === 60 ? t('wk5.rem.lh1') : t('wk5.rem.lhn', { n: Math.round(m / 60) });
    return m === 1440 ? t('wk5.rem.ld1') : t('wk5.rem.ldn', { n: Math.round(m / 1440) });
  }
  function remText(it) {
    var m = remMinutes(it);
    if (!isTimed(it)) return t('wk5.rem.allday');
    if (typeof it.rem === 'number') return t(it.src === 'ical' ? 'wk5.rem.cal' : 'wk5.rem.set', { x: remLabel(m) });
    return t('wk5.rem.def', { x: remLabel(m) });
  }
  function weekGone(wk) { var w = menu().weeks[wk]; return (w && w.gone && typeof w.gone === 'object') ? w.gone : {}; }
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
    var wk = weekKey(F.off), list = weekList(wk), plan = canPlan(), gone = weekGone(wk), i, g, h = '<section class="wc wm"><div class="wc-h"><b>' + esc(t('wk2.menu')) + '</b>' + (plan ? '<button type="button" class="wc-plus" data-act="ws.menu" aria-label="' + esc(t('wk2.menu.edit')) + '">' + IC.plus + '</button>' : '') + '</div>';
    if (!list.length) return h + '<p class="wc-none">' + esc(t(plan ? 'wk2.menu.empty.plan' : 'wk2.menu.empty')) + '</p></section>';
    h += '<div class="wm-c">';
    for (i = 0; i < list.length; i++) {
      g = !!gone[lc(list[i])];
      /* de invullers kunnen een gerecht doorstrepen als het geweest is; iedereen ziet het doorgestreept */
      h += plan ? '<button type="button" class="wm-i wm-b' + (g ? ' is-gone' : '') + '" data-act="ws.gone" data-d="' + esc(list[i]) + '" aria-pressed="' + (g ? 'true' : 'false') + '" aria-label="' + esc(list[i] + (g ? ' (' + t('wk3.gone') + ')' : '')) + '">' + esc(list[i]) + '</button>'
        : '<span class="wm-i' + (g ? ' is-gone' : '') + '"' + (g ? ' aria-label="' + esc(list[i] + ' (' + t('wk3.gone') + ')') + '"' : '') + '>' + esc(list[i]) + '</span>';
    }
    return h + '</div></section>';
  }
  /* de week als dagrijen (0.9.30): elke dag van de week heeft een vaste rij met weekdag en datum, ook als er niets is; tik op een rij voor die dag in zijn geheel */
  function weekRow(n, list) {
    var key = iso(n), w = wdOf(n), td = dn(today()), isToday = n === td, lab, cls, h, i, o, it, maxr = 4, more = list.length > maxr ? list.length - (maxr - 1) : 0, label;
    lab = isToday ? t('wk3.today').toLowerCase() : (n === td + 1 ? t('wk3.tomorrow').toLowerCase() : fmt(key, { month: 'short' }).replace('.', ''));
    cls = 'dr' + (isToday ? ' today' : '') + (list.length ? '' : ' dr-e') + ((w === 0 || w === 6) ? ' we' : '');
    label = dayName(key, true) + ' ' + parseInt(key.slice(8), 10) + ' ' + fmt(key, { month: 'long' });
    h = '<div class="' + cls + '" role="button" tabindex="0" data-act="ws.day" data-d="' + key + '" aria-label="' + esc(label + (list.length ? '' : ': ' + t('wk5.empty'))) + '"><span class="db"><i>' + esc(dayName(key, false).toUpperCase()) + '</i><b>' + parseInt(key.slice(8), 10) + '</b><s>' + esc(lab) + '</s></span><span class="its">';
    if (!list.length) return h + '<span class="dr-none">' + esc(t('wk5.empty')) + '</span></span></div>';
    for (i = 0; i < (more ? maxr - 1 : list.length); i++) {
      o = list[i]; it = o.it;
      h += '<span class="it"><b class="tm' + (isTimed(it) ? '' : ' is-all') + '">' + (isTimed(it) ? esc(it.tf) : esc(t('wk3.allday').toLowerCase())) + '</b><span class="tt">' + esc(it.text) + '</span>' + (it.rep ? '<i class="wa-rp" title="' + esc(repText(it)) + '">' + IC.repeat + '</i>' : '') + '</span>';
    }
    if (more) h += '<span class="it dr-more">' + esc(t('wk4.more', { n: more })) + '</span>';
    return h + '</span></div>';
  }
  function htmlActs() {
    var wk = weekKey(F.off), n0 = dn(wk), all = occurrences(n0, n0 + 6), by = {}, i, h = '<section class="wc wa"><div class="wc-h"><button type="button" class="wc-title" data-act="ws.acts" aria-label="' + esc(t('wk5.open')) + '"><b>' + esc(t('wk2.acts')) + '</b>' + IC.next + '</button><button type="button" class="wc-plus" data-act="ws.act.new" aria-label="' + esc(t('wk2.act.new')) + '">' + IC.plus + '</button></div><div class="dr-l">';
    for (i = 0; i < all.length; i++) (by[all[i].n] = by[all[i].n] || []).push(all[i]);
    for (i = 0; i < 7; i++) h += weekRow(n0 + i, by[n0 + i] || []);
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
  /* Een veeg naar links of rechts werkt overal op de pagina (niet alleen op het menu): de inhoud schuift met je vinger mee en wisselt van week zodra je ver genoeg veegt of snel veegt.
     Verticaal scrollen blijft gewoon werken. Niet bij een open popup, de onderste balk of een invoerveld. */
  var SW = { x: 0, y: 0, t: 0, on: false, h: false, el: null };
  function swOk(e) {
    var tg = e.target;
    if (!F.root || !F.d || !tg || !tg.closest) return false;
    if (MAT.ui.isSheetOpen && MAT.ui.isSheetOpen()) return false;
    if (tg.closest('#sheet-host,#mat-bottom-nav,input,select,textarea')) return false;
    return true;
  }
  function swStart(e) {
    var p = e.touches ? e.touches[0] : e;
    if (!p || (e.touches && e.touches.length > 1) || !swOk(e)) { SW.on = false; return; }
    SW.x = p.clientX; SW.y = p.clientY; SW.t = Date.now(); SW.on = true; SW.h = false; SW.el = byId('ws-view');
  }
  function swMove(e) {
    var p, dx, dy;
    if (!SW.on) return; p = e.touches ? e.touches[0] : e; if (!p) return;
    dx = p.clientX - SW.x; dy = p.clientY - SW.y;
    if (!SW.h) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { SW.on = false; return; }   /* omhoog of omlaag scrollen: laten gaan */
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) SW.h = true; else return;
    }
    if (SW.el) { SW.el.style.transition = 'none'; SW.el.style.transform = 'translateX(' + Math.round(dx * 0.55) + 'px)'; SW.el.style.opacity = String(1 - Math.min(0.45, Math.abs(dx) / 520)); }
  }
  function swReset(el, anim) {
    if (!el) return;
    el.style.transition = anim ? 'transform .18s ease, opacity .18s ease' : 'none'; el.style.transform = ''; el.style.opacity = '';
    setTimeout(function () { el.style.transition = ''; }, 230);
  }
  function swEnd(e) {
    var p, dx, dy, el = SW.el, go = false;
    if (!SW.on) return; SW.on = false;
    p = e.changedTouches ? e.changedTouches[0] : e;
    if (!p) { swReset(el, true); return; }
    dx = p.clientX - SW.x; dy = p.clientY - SW.y;
    go = SW.h && Math.abs(dx) > Math.abs(dy) * 1.4 && (Math.abs(dx) >= 60 || (Math.abs(dx) >= 48 && Date.now() - SW.t < 260));
    swReset(el, !go);
    if (go) { if (dx < 0) MAT.act['ws.next'](); else MAT.act['ws.prev'](); }
  }
  function swCancel() { if (SW.on) { SW.on = false; swReset(SW.el, true); } }
  function swBind(on) {
    var m = on ? 'addEventListener' : 'removeEventListener';
    document[m]('touchstart', swStart, { passive: true }); document[m]('touchmove', swMove, { passive: true });
    document[m]('touchend', swEnd, { passive: true }); document[m]('touchcancel', swCancel, { passive: true });
    if (document.body) document.body.classList.toggle('wk-swipe', !!on);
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
    var sh = fsheet(h, { noFocus: true });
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
    if (k === 'day') { dvPaint(false); return; }
    if (k === 'cal') { calPaint(); return; }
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
    sh = fsheet('<div class="fm-sh wp" id="wp"><h2 class="sheet-title">' + esc(t('wk2.menu.title', { range: range(wk) })) + '</h2><p class="wp-hint">' + esc(t('wk2.menu.hint')) + ' ' + esc(t('wk3.menu.tip')) + '</p>' +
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
          var m = menu(), L = m.lib, z, y, found; w = m.weeks[wk]; if (!w) w = m.weeks[wk] = { days: [] }; w.list = dishes.slice(0, 14); (function () { var g2 = {}, q2; for (q2 = 0; q2 < w.list.length; q2++) if (w.gone && w.gone[lc(w.list[q2])]) g2[lc(w.list[q2])] = 1; w.gone = g2; })();
          for (z = 0; z < dishes.length; z++) { found = false; for (y = 0; y < L.length; y++) if (lc(L[y].t) === lc(dishes[z])) found = true; if (!found) L.push({ t: dishes[z], n: 1, ts: Date.now() }); }
        });
      }
    });
  }

  function actById(id) { return findIn(acts().items, id); }
  function actDelete(id, scope, date) {
    act('act_del', { id: id, scope: scope, date: date }, function () {
      var L = acts().items, i, it;
      for (i = 0; i < L.length; i++) if (L[i].id === id) { it = L[i]; if (it.rep && scope === 'one') it.ex = (it.ex || []).concat([date]); else L.splice(i, 1); break; }
    });
  }
  MAT.act['ws.act.new'] = function () { if (F.d) actForm({}); };

  /* ---------- een dag in zijn geheel (popup, 0.9.30) ---------- */
  /* Bovenaan de week met de gekozen dag, daaronder de hele-dag-afspraken en een uurraster van 07:00 tot 22:00 (loopt er iets eerder of later, dan schuift het bereik mee).
     Veeg naar links of rechts voor een andere dag; omhoog of omlaag scrollen om te zien hoe laat het is. Tik op een activiteit voor de details. */
  var DVPX = 56, DVMIN = 30;   /* pixels per uur, en de kleinste hoogte van een blokje in minuten (zodat een activiteit van 5 minuten aan te tikken blijft) */
  MAT.act['ws.day'] = function (el) { if (F.d) dayPop(el.getAttribute('data-d')); };
  MAT.act['fam.day'] = MAT.act['ws.day'];
  MAT.act['ws.acts'] = function () { var wk = weekKey(F.off), td = today(); if (F.d) dayPop((dn(td) >= dn(wk) && dn(td) <= dn(wk) + 6) ? td : wk); };
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function dayPop(day) {
    var sh;
    if (!F.d) return;
    if (isNaN(dn(day))) day = today();
    F.dv = { day: day, sel: '', ask: false, M: null };
    sh = fsheet('<div class="fm-sh dv" id="dv"><div class="dv-top"><button type="button" class="dv-n" data-act="dv.step" data-n="-1" aria-label="' + esc(t('wk5.prevDay')) + '">' + IC.prev + '</button><div class="dv-tt" id="dv-tt"></div><button type="button" class="dv-n" data-act="dv.step" data-n="1" aria-label="' + esc(t('wk5.nextDay')) + '">' + IC.next + '</button><button type="button" class="dv-n dv-x" data-act="ui.closeSheet" aria-label="' + esc(t('common.close')) + '">' + IC.x + '</button></div>' +
      '<div class="dv-strip" id="dv-strip" role="group" aria-label="' + esc(t('wk5.strip')) + '"></div><div class="dv-pane" id="dv-pane"><div class="dv-pin" id="dv-pin"><div class="dv-all" id="dv-all"></div><div class="dv-grid" id="dv-grid"></div></div></div>' +
      '<div class="dv-bar" id="dv-bar" aria-live="polite"></div><button type="button" class="fm-btn primary dv-add" data-act="dv.add">' + IC.plus + '<span>' + esc(t('wk2.act.new')) + '</span></button></div>', { noFocus: true, cls: 'sheet-day' });
    F.pop = { kind: 'day', el: sh };
    dvBind(sh); dvPaint(true);
  }
  /* de blokjes van een dag naast elkaar zetten als ze elkaar overlappen */
  function dvColumns(ev) {
    var i, k, cols = [], end = 0, group = [];
    function flush() { var j; for (j = 0; j < group.length; j++) group[j].n = cols.length; group = []; cols = []; }
    ev.sort(function (a, b) { return (a.s - b.s) || (a.e - b.e); });
    for (i = 0; i < ev.length; i++) {
      if (group.length && ev[i].s >= end) { flush(); end = 0; }
      for (k = 0; k < cols.length; k++) if (cols[k] <= ev[i].s) break;
      ev[i].c = k; cols[k] = ev[i].ve; end = Math.max(end, ev[i].ve); group.push(ev[i]);
    }
    flush();
  }
  function dvModel(day) {
    var n = dn(day), w0 = n - wdOf(n), list = occurrences(n, n), wk = occurrences(w0, w0 + 6), from = 7, to = 22, i, it, s, e, tl = [], ad = [];
    for (i = 0; i < wk.length; i++) { it = wk[i].it; if (isTimed(it)) { s = mins(it.tf); e = endMin(it, s); from = Math.min(from, Math.floor(s / 60)); to = Math.max(to, Math.ceil(e / 60)); } }
    for (i = 0; i < list.length; i++) {
      it = list[i].it;
      if (isTimed(it)) { s = mins(it.tf); e = endMin(it, s); tl.push({ o: list[i], it: it, s: s, e: e, ve: Math.max(e, s + DVMIN), c: 0, n: 1, k: it.id + '|' + list[i].day }); }
      else ad.push({ o: list[i], it: it, k: it.id + '|' + list[i].day });
    }
    dvColumns(tl);
    return { day: day, n: n, w0: w0, from: from, to: to, timed: tl, all: ad, count: list.length };
  }
  function dvFind(M, k) { var i; for (i = 0; i < M.timed.length; i++) if (M.timed[i].k === k) return M.timed[i]; for (i = 0; i < M.all.length; i++) if (M.all[i].k === k) return M.all[i]; return null; }
  function dvSel() { var V = F.dv; return (V && V.M && V.sel) ? dvFind(V.M, V.sel) : null; }
  function dvTitleHtml(M) {
    var td = dn(today()), rel = M.n === td ? t('wk3.today') : (M.n === td + 1 ? t('wk3.tomorrow') : (M.n === td - 1 ? t('wk5.yesterday') : ''));
    return '<b>' + esc(dayName(M.day, true) + ' ' + parseInt(M.day.slice(8), 10) + ' ' + fmt(M.day, { month: 'long' })) + '</b><small>' + esc((rel ? rel + ' \u00b7 ' : '') + t('wk5.week', { n: isoWeek(M.n) }) + (M.day.slice(0, 4) !== today().slice(0, 4) ? ' \u00b7 ' + M.day.slice(0, 4) : '')) + '</small>';
  }
  function dvStripHtml(M) {
    var h = '', i, n, key, c, w, td = today();
    for (i = 0; i < 7; i++) {
      n = M.w0 + i; key = iso(n); w = wdOf(n); c = occurrences(n, n).length;
      h += '<button type="button" class="dv-sd' + (key === M.day ? ' sel' : '') + (key === td ? ' td' : '') + ((w === 0 || w === 6) ? ' we' : '') + '" data-act="dv.go" data-d="' + key + '" aria-pressed="' + (key === M.day ? 'true' : 'false') + '" aria-label="' + esc(dayName(key, true) + ' ' + parseInt(key.slice(8), 10) + ' ' + fmt(key, { month: 'long' }) + (c ? ': ' + c : '')) + '"><i>' + esc(dayName(key, false).charAt(0).toUpperCase()) + '</i><b>' + parseInt(key.slice(8), 10) + '</b><span class="dv-dot' + (c ? ' on' : '') + '"></span></button>';
    }
    return h;
  }
  function dvAllHtml(M) {
    var h = '', i, a;
    for (i = 0; i < M.all.length; i++) { a = M.all[i]; h += '<button type="button" class="dv-ad src-' + (a.it.src === 'ical' ? 'cal' : 'own') + (F.dv.sel === a.k ? ' sel' : '') + '" data-act="dv.sel" data-k="' + esc(a.k) + '" aria-pressed="' + (F.dv.sel === a.k ? 'true' : 'false') + '"><small>' + esc(t('wk3.allday')) + '</small><b>' + esc(a.it.text) + '</b>' + (a.it.rep ? IC.repeat : '') + '</button>'; }
    return h;
  }
  function dvGridHtml(M) {
    var ppm = DVPX / 60, top0 = 12, h = '<div class="dv-in" style="height:' + ((M.to - M.from) * DVPX + top0 + 14) + 'px">', k, i, e, top, ht, nowM;
    for (k = M.from; k <= M.to; k++) h += '<div class="dv-h" style="top:' + (top0 + (k - M.from) * DVPX) + 'px"><span>' + pad2(k % 24) + ':00</span></div>';
    h += '<div class="dv-ev">';
    for (i = 0; i < M.timed.length; i++) {
      e = M.timed[i]; top = top0 + (e.s - M.from * 60) * ppm; ht = Math.max(DVMIN * ppm, (e.e - e.s) * ppm) - 2;
      h += '<button type="button" class="dv-e src-' + (e.it.src === 'ical' ? 'cal' : 'own') + (F.dv.sel === e.k ? ' sel' : '') + '" data-act="dv.sel" data-k="' + esc(e.k) + '" aria-pressed="' + (F.dv.sel === e.k ? 'true' : 'false') + '" aria-label="' + esc(e.it.text + ', ' + e.it.tf + (e.it.tt ? ' \u2013 ' + e.it.tt : '')) + '" style="top:' + Math.round(top) + 'px;height:' + Math.round(ht) + 'px;left:calc(' + (e.c / e.n * 100) + '% + 1px);width:calc(' + (100 / e.n) + '% - 3px)"><b>' + esc(e.it.text) + '</b>' + (ht >= 40 ? '<small>' + esc(e.it.tf + (e.it.tt ? ' \u2013 ' + e.it.tt : '')) + '</small>' : '') + (e.it.rep && e.n < 3 ? IC.repeat : '') + '</button>';
    }
    h += '</div>';
    if (M.day === today()) { nowM = nlNowMin(); if (nowM >= M.from * 60 && nowM <= M.to * 60) h += '<div class="dv-now" style="top:' + Math.round(top0 + (nowM - M.from * 60) * ppm) + 'px"><i></i></div>'; }
    return h + '</div>';
  }
  function dvBarHtml(M) {
    var s = dvSel(), it, h, ask = F.dv.ask, when, can;
    if (!s) return '<p class="dv-sum">' + esc(M.count === 0 ? t('wk5.dv.none') : (t(M.count === 1 ? 'wk5.dv.n1' : 'wk5.dv.n', { n: M.count }) + ' \u00b7 ' + t('wk5.dv.hint'))) + '</p>';
    it = s.it; can = canEditAct(it);
    when = isTimed(it) ? it.tf + (it.tt ? ' \u2013 ' + it.tt : '') : t('wk3.allday');
    h = '<div class="dv-d"><b>' + esc(it.text) + '</b><small>' + esc(when) + '</small>' +
      ((it.rep || it.src === 'ical' || it.by) ? '<small>' + esc([it.rep ? repText(it) : '', it.src === 'ical' ? t('wk4.ical') : (it.by ? t('wk5.dv.by', { name: userName(it.by) }) : '')].filter(function (x) { return !!x; }).join(' \u00b7 ')) + '</small>' : '') +
      '<small>' + esc(remText(it)) + '</small>';
    if (ask) return h + '<div class="wa-ask" role="group" aria-label="' + esc(t('wk3.del.q')) + '"><span>' + esc(t('wk3.del.q')) + '</span><button type="button" class="fm-chip" data-act="dv.delc" data-s="one">' + esc(t('wk3.del.one')) + '</button><button type="button" class="fm-chip is-danger" data-act="dv.delc" data-s="all">' + esc(t('wk3.del.all')) + '</button><button type="button" class="fm-chip" data-act="dv.delc" data-s="no">' + esc(t('wk3.del.no')) + '</button></div></div>';
    if (can) return h + '<div class="dv-bt"><button type="button" class="fm-chip" data-act="dv.edit">' + IC.edit + '<span>' + esc(t('wk3.edit')) + '</span></button><button type="button" class="fm-chip is-danger" data-act="dv.del">' + IC.trash + '<span>' + esc(t('common.delete')) + '</span></button></div></div>';
    return h + '<small class="dv-ro">' + esc(t(it.src === 'ical' ? 'wk5.dv.ro' : 'wk5.dv.rom')) + '</small></div>';
  }
  function dvScroll(M) {
    var g = byId('dv-grid'), target = 0;
    if (!g) return;
    if (M.day === today()) target = (nlNowMin() - M.from * 60 - 60) * DVPX / 60;
    else if (M.timed.length) target = (M.timed[0].s - M.from * 60 - 30) * DVPX / 60;
    g.scrollTop = Math.max(0, target);
  }
  function dvPaint(reset) {
    var V = F.dv, M, g, keep;
    if (!V || !F.pop || F.pop.kind !== 'day' || !byId('dv')) return;
    M = dvModel(V.day); V.M = M;
    if (V.sel && !dvFind(M, V.sel)) { V.sel = ''; V.ask = false; }
    setHtml(byId('dv-tt'), dvTitleHtml(M)); setHtml(byId('dv-strip'), dvStripHtml(M)); setHtml(byId('dv-all'), dvAllHtml(M));
    g = byId('dv-grid'); keep = g.scrollTop; setHtml(g, dvGridHtml(M)); setHtml(byId('dv-bar'), dvBarHtml(M));
    if (reset) dvScroll(M); else g.scrollTop = keep;
  }
  function dvGo(day, dir) {
    var V = F.dv, pin;
    if (!V || isNaN(dn(day))) return;
    V.day = day; V.sel = ''; V.ask = false; dvPaint(true);
    pin = byId('dv-pin');
    if (pin && pin.animate && !reducedMotion()) { try { pin.animate([{ transform: 'translateX(' + (dir * 44) + 'px)', opacity: 0.25 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (e) {} }
  }
  MAT.act['dv.step'] = function (el) { var n = parseInt(el.getAttribute('data-n'), 10) || 0; if (F.dv && n) dvGo(iso(dn(F.dv.day) + n), n); };
  MAT.act['dv.go'] = function (el) { var d = el.getAttribute('data-d'); if (F.dv && d && d !== F.dv.day) dvGo(d, dn(d) > dn(F.dv.day) ? 1 : -1); };
  MAT.act['dv.sel'] = function (el) { var k = el.getAttribute('data-k'); if (!F.dv) return; F.dv.sel = (F.dv.sel === k) ? '' : k; F.dv.ask = false; dvPaint(false); };
  MAT.act['dv.add'] = function () { var day; if (!F.dv) return; day = F.dv.day; actForm({ day: day, back: function (d) { dayPop(d || day); } }); };
  MAT.act['dv.edit'] = function () { var s = dvSel(), day; if (!s || !canEditAct(s.it)) return; day = F.dv.day; actForm({ it: s.it, date: day, back: function (d) { dayPop(d || day); } }); };
  MAT.act['dv.del'] = function () {
    var s = dvSel(); if (!s || !canEditAct(s.it)) return;
    if (s.it.rep) { F.dv.ask = true; dvPaint(false); return; }   /* een reeks: eerst vragen of het alleen deze keer is */
    F.dv.sel = ''; actDelete(s.it.id, 'all', F.dv.day);
  };
  MAT.act['dv.delc'] = function (el) {
    var sc = el.getAttribute('data-s'), s = dvSel(), day;
    if (!F.dv) return; F.dv.ask = false;
    if (sc === 'no' || !s) { dvPaint(false); return; }
    day = F.dv.day; F.dv.sel = ''; actDelete(s.it.id, sc, day);
  };
  /* vegen op het raster: naar links = volgende dag, naar rechts = vorige dag; de inhoud schuift met je vinger mee. Omhoog of omlaag scrollen blijft gewoon werken. */
  function dvBind(sh) {
    var pane = sh.querySelector('#dv-pane'), st = { on: false, h: false, x: 0, y: 0, t: 0 };
    function pin() { return byId('dv-pin'); }
    function reset(anim) { var p = pin(); if (!p) return; p.style.transition = anim ? 'transform .18s ease, opacity .18s ease' : 'none'; p.style.transform = ''; p.style.opacity = ''; setTimeout(function () { if (p) p.style.transition = ''; }, 230); }
    pane.addEventListener('touchstart', function (e) { var p; if (e.touches.length > 1) { st.on = false; return; } p = e.touches[0]; st = { on: true, h: false, x: p.clientX, y: p.clientY, t: Date.now() }; }, { passive: true });
    pane.addEventListener('touchmove', function (e) {
      var p, dx, dy, el; if (!st.on) return; p = e.touches[0]; dx = p.clientX - st.x; dy = p.clientY - st.y;
      if (!st.h) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st.on = false; return; } if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) st.h = true; else return; }
      el = pin(); if (el) { el.style.transition = 'none'; el.style.transform = 'translateX(' + Math.round(dx * 0.6) + 'px)'; el.style.opacity = String(1 - Math.min(0.45, Math.abs(dx) / 520)); }
    }, { passive: true });
    pane.addEventListener('touchend', function (e) {
      var p, dx, dy, go; if (!st.on) return; st.on = false; p = e.changedTouches[0]; if (!p) { reset(true); return; }
      dx = p.clientX - st.x; dy = p.clientY - st.y;
      go = st.h && Math.abs(dx) > Math.abs(dy) * 1.4 && (Math.abs(dx) >= 60 || (Math.abs(dx) >= 40 && Date.now() - st.t < 260));
      reset(!go); if (go && F.dv) dvGo(iso(dn(F.dv.day) + (dx < 0 ? 1 : -1)), dx < 0 ? 1 : -1);
    }, { passive: true });
    pane.addEventListener('touchcancel', function () { if (st.on) { st.on = false; reset(true); } }, { passive: true });
    sh.addEventListener('click', function (e) {   /* een tik naast een activiteit haalt de keuze weg */
      if (e.target.closest && e.target.closest('#dv-grid') && !e.target.closest('.dv-e') && F.dv && F.dv.sel) { F.dv.sel = ''; F.dv.ask = false; dvPaint(false); }
    });
  }

  /* ---------- een activiteit maken of wijzigen ---------- */
  function repCode(r) { return (r && r.k) ? r.k + (r.n || 1) : ''; }
  function repOpt(code) {
    var k = code.charAt(0), n = parseInt(code.slice(1), 10) || 1;
    if (!code) return t('wk3.f.r.none');
    if (code === 'd1' || code === 'w1' || code === 'w2' || code === 'm1') return t('wk3.f.r.' + code);
    return t(k === 'd' ? 'wk3.lab.dn' : (k === 'w' ? 'wk3.lab.wn' : 'wk3.lab.mn'), { n: n });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function plusHour(tm) { var h = parseInt(tm.slice(0, 2), 10) + 1; return h > 23 ? '23:59' : pad2(h) + tm.slice(2); }
  function remSelect(cur) {
    var h = '<p class="wp-lab">' + esc(t('wk5.f.rem')) + '</p><select class="fm-input af-sel" name="rm" aria-label="' + esc(t('wk5.f.rem')) + '"><option value=""' + (cur === '' ? ' selected' : '') + '>' + esc(t('wk5.rem.def', { x: remLabel(REM_DEFAULT) })) + '</option><option value="-1"' + (cur === '-1' ? ' selected' : '') + '>' + esc(t('wk5.rem.none')) + '</option>', i;
    for (i = 0; i < REM_LIST.length; i++) h += '<option value="' + REM_LIST[i] + '"' + (cur === String(REM_LIST[i]) ? ' selected' : '') + '>' + esc(remLabel(REM_LIST[i])) + '</option>';
    return h + '</select>';
  }
  function actForm(o) {
    var it = o.it || null, rec = !!(it && it.rep), wkv = weekKey(F.off), tdn = dn(today()), def = o.day || ((tdn >= dn(wkv) && tdn <= dn(wkv) + 6) ? today() : wkv), back = (typeof o.back === 'function') ? o.back : null, retDay = o.date || o.day || (it && it.day) || '', sh, st;
    st = { scope: 'all', text: it ? it.text : '', day: it ? it.day : def, all: it ? it.all !== false : true, tf: (it && it.tf) || '18:00', tt: it ? (it.tt || '') : '19:00',
      rk: (it && it.rep) ? repCode(it.rep) : '', dw: (it && it.rep && it.rep.dw && it.rep.dw.length) ? it.rep.dw.slice() : [wdOf(dn(it ? it.day : def))], dwAuto: !(it && it.rep && it.rep.dw && it.rep.dw.length),
      untilOn: !!(it && it.rep && it.rep.until), until: (it && it.rep && it.rep.until) || '', rem: (it && typeof it.rem === 'number') ? String(it.rem) : '' };
    function field(name) { return sh.querySelector('[name="' + name + '"]'); }
    function sync() {
      var f;
      if ((f = field('t'))) st.text = f.value; if ((f = field('d'))) st.day = f.value; if ((f = field('all'))) st.all = f.checked;
      if ((f = field('tf'))) st.tf = f.value; if ((f = field('tt'))) st.tt = f.value; if ((f = field('rk'))) st.rk = f.value;
      if ((f = field('un'))) st.untilOn = f.value === 'd'; if ((f = field('ud'))) st.until = f.value; if ((f = field('rm'))) st.rem = f.value;
    }
    function seg(v) { return '<button type="button" class="fm-chip af-sg' + (st.scope === v ? ' on' : '') + '" data-af="scope" data-v="' + v + '" aria-pressed="' + (st.scope === v ? 'true' : 'false') + '">' + esc(t('wk3.f.sc.' + v)) + '</button>'; }
    function draw() {
      var one = rec && st.scope === 'one', h, codes = ['', 'd1', 'w1', 'w2', 'm1'], i, d, weekly;
      if (st.rk && codes.indexOf(st.rk) < 0) codes.push(st.rk);
      weekly = st.rk.charAt(0) === 'w';
      h = '<div class="fm-sh wp af" id="wp"><h2 class="sheet-title">' + esc(t(it ? 'wk3.f.edit' : 'wk3.f.new')) + '</h2><form class="af-form" autocomplete="off" novalidate>';
      if (rec) h += '<p class="wp-lab">' + esc(t('wk3.f.scope')) + '</p><div class="af-seg" role="group">' + seg('all') + seg('one') + '</div>';
      h += '<p class="wp-lab">' + esc(t('wk3.f.what')) + '</p><input class="fm-input" name="t" maxlength="80" enterkeyhint="done" value="' + esc(st.text) + '" placeholder="' + esc(t('wk3.f.ph')) + '" aria-label="' + esc(t('wk3.f.what')) + '">';
      h += '<p class="wp-lab">' + esc(t(rec && !one ? 'wk3.f.starts' : 'wk3.f.date')) + '</p><input class="fm-input af-in" type="date" name="d" value="' + esc(st.day) + '" aria-label="' + esc(t('wk3.f.date')) + '">';
      h += '<label class="fm-sw af-all"><input type="checkbox" name="all"' + (st.all ? ' checked' : '') + '><span>' + esc(t('wk3.f.allday')) + '</span></label>';
      if (!st.all) h += '<div class="af-times"><label><span class="wp-lab">' + esc(t('wk3.f.from')) + '</span><input class="fm-input af-in" type="time" name="tf" value="' + esc(st.tf) + '"></label><label><span class="wp-lab">' + esc(t('wk3.f.to')) + '</span><input class="fm-input af-in" type="time" name="tt" value="' + esc(st.tt) + '"></label></div>';
      if (!st.all) h += remSelect(st.rem);
      if (!one) {
        h += '<p class="wp-lab">' + esc(t('wk3.f.repeat')) + '</p><select class="fm-input af-sel" name="rk" aria-label="' + esc(t('wk3.f.repeat')) + '">';
        for (i = 0; i < codes.length; i++) h += '<option value="' + codes[i] + '"' + (codes[i] === st.rk ? ' selected' : '') + '>' + esc(repOpt(codes[i])) + '</option>';
        h += '</select>';
        if (weekly) {
          h += '<p class="wp-lab">' + esc(t('wk3.f.days')) + '</p><div class="af-dw" role="group">';
          for (i = 0; i < DOW_ORDER.length; i++) { d = DOW_ORDER[i]; h += '<button type="button" class="fm-chip af-d' + (st.dw.indexOf(d) >= 0 ? ' on' : '') + '" data-af="dw" data-v="' + d + '" aria-pressed="' + (st.dw.indexOf(d) >= 0 ? 'true' : 'false') + '" aria-label="' + esc(dowName(d)) + '">' + esc(dayName(iso(3 + d), false)) + '</button>'; }
          h += '</div>';
        }
        if (st.rk) {
          h += '<p class="wp-lab">' + esc(t('wk3.f.stop')) + '</p><select class="fm-input af-sel" name="un" aria-label="' + esc(t('wk3.f.stop')) + '"><option value=""' + (st.untilOn ? '' : ' selected') + '>' + esc(t('wk3.f.s.never')) + '</option><option value="d"' + (st.untilOn ? ' selected' : '') + '>' + esc(t('wk3.f.s.date')) + '</option></select>';
          if (st.untilOn) h += '<input class="fm-input af-in af-until" type="date" name="ud" value="' + esc(st.until) + '" aria-label="' + esc(t('wk3.f.until')) + '">';
        }
      }
      return h + '<div class="fm-btns"><button type="submit" class="fm-btn primary">' + esc(t('wk3.f.save')) + '</button><button type="button" class="fm-btn ghost" data-af="cancel">' + esc(t('common.cancel')) + '</button></div></form></div>';
    }
    function redraw(skip) { var w = sh.querySelector('#wp'), keep = sh.scrollTop; if (!skip) sync(); w.outerHTML = draw(); sh.scrollTop = keep; }
    function leave() { MAT.ui.closeSheet(true); F.pop = null; if (back) setTimeout(function () { back(retDay); }, 260); }
    function save() {
      var text, day, rep = null, k, n, err = '', one = rec && st.scope === 'one', body, p, tmp;
      sync(); text = st.text.replace(/\s+/g, ' ').trim(); day = st.day;
      if (!text) err = 'empty';
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || isNaN(dn(day)) || iso(dn(day)) !== day) err = 'bad_day';
      else if (!st.all && !/^\d\d:\d\d$/.test(st.tf)) err = 'bad_time';
      else if (!st.all && st.tt && !(/^\d\d:\d\d$/.test(st.tt) && st.tt > st.tf)) err = 'bad_time';
      if (!err && !one && st.rk) {
        k = st.rk.charAt(0); n = parseInt(st.rk.slice(1), 10) || 1;
        rep = { k: k, n: n, dw: k === 'w' ? st.dw.slice() : [], until: st.untilOn ? st.until : '' };
        if (st.untilOn && (!/^\d{4}-\d{2}-\d{2}$/.test(st.until) || isNaN(dn(st.until)) || dn(st.until) < dn(day))) err = 'bad_until';
      }
      if (err) { MAT.ui.toast(errText({ code: err })); return; }
      body = { text: text, day: day, all: st.all ? 1 : 0, tf: st.all ? '' : st.tf, tt: st.all ? '' : st.tt, rep: rep, rem: (st.all || st.rem === '') ? null : parseInt(st.rem, 10) };
      if (it) { body.id = it.id; body.scope = one ? 'one' : 'all'; body.date = o.date || it.day; }
      MAT.ui.closeSheet(true); F.pop = null;
      if (it) p = act('act_edit', body, null);
      else { tmp = { id: 'a_tmp' + Date.now(), day: day, text: cap(text), by: me(), ts: Date.now(), all: !!st.all, tf: body.tf, tt: body.tt, rep: rep, rem: body.rem, ex: [] }; p = act('act_add', body, function () { acts().items.push(tmp); }); }
      if (back) setTimeout(function () { back(day); }, 260);
      return p;
    }
    sh = fsheet(draw(), { noFocus: true });
    F.pop = { kind: 'af', el: sh };
    if (it && rec) { st.scope = 'all'; }
    sh.addEventListener('submit', function (e) { e.preventDefault(); save(); });
    sh.addEventListener('input', function (e) { var n = e.target && e.target.name; if (n === 't') st.text = e.target.value; });
    sh.addEventListener('change', function (e) {
      var nm = e.target && e.target.name;
      if (nm === 'all' || nm === 'un') { redraw(); return; }
      if (nm === 'rk') { sync(); if (st.rk.charAt(0) === 'w' && st.dwAuto) st.dw = [wdOf(dn(st.day))]; redraw(); return; }
      if (nm === 'tf') { sync(); if (st.tt && st.tt <= st.tf) { st.tt = plusHour(st.tf); if (field('tt')) field('tt').value = st.tt; } return; }
      if (nm === 'd') { sync(); if (st.dwAuto && /^\d{4}-\d{2}-\d{2}$/.test(st.day) && !isNaN(dn(st.day))) { st.dw = [wdOf(dn(st.day))]; if (st.rk.charAt(0) === 'w') redraw(); } return; }
      sync();
    });
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-af]') : null, a, v, ix;
      if (!b) return; a = b.getAttribute('data-af'); v = b.getAttribute('data-v');
      if (a === 'cancel') { leave(); return; }
      sync();
      if (a === 'scope') { st.scope = v; st.day = v === 'one' ? (o.date || it.day) : it.day; redraw(true); }
      else if (a === 'dw') { v = parseInt(v, 10); ix = st.dw.indexOf(v); if (ix >= 0) { if (st.dw.length > 1) st.dw.splice(ix, 1); } else st.dw.push(v); st.dwAuto = false; redraw(true); }
    });
  }

  /* ---------- een agenda koppelen (alleen de beheerder) ---------- */
  /* De server haalt de agenda elke 30 minuten op (iCloud, Google of Outlook, als .ics-link). De link zelf komt nooit terug naar de app: we zien alleen de naam van de server. */
  function agoText(ms) {
    var m, h, srvNow = ((F.d && F.d.now) || Date.now()) + (F.at ? Date.now() - F.at : 0);   /* de klok van de server als maat, zodat een afwijkende klok op het toestel niets uitmaakt */
    if (!ms) return t('wk4.never');
    m = Math.max(0, Math.round((srvNow - ms) / 60000));
    if (m < 1) return t('wk4.now');
    if (m < 60) return t('wk4.min', { n: m });
    h = Math.round(m / 60); if (h < 24) return t('wk4.hour', { n: h });
    return t('wk4.day', { n: Math.round(h / 24) });
  }
  function calStatusHtml() {
    var s = calStat(), h;
    if (F.calBusy) return '<p class="cs-line is-busy">' + esc(t('wk4.busy')) + '</p>';
    if (!s || !s.set) return '<p class="cs-line">' + esc(t('wk4.none')) + '</p>';
    h = '<p class="cs-line is-ok"><b>' + esc(t('wk4.linked', { host: s.host })) + '</b></p>';
    h += '<p class="cs-line">' + esc(t('wk4.last', { ago: agoText(s.synced), n: s.n })) + '</p>';
    if (!s.ok && s.tried) h += '<p class="cs-line is-bad">' + esc(t('wk4.failed', { why: t('fam.err.' + (s.err || 'cal_fetch')) })) + '</p>';
    if (s.cap) h += '<p class="cs-line is-warn">' + esc(t('wk4.cap', { n: s.cap })) + '</p>';
    if (s.approx) h += '<p class="cs-line is-warn">' + esc(t('wk4.approx')) + '</p>';
    return h;
  }
  function calPaint() {
    var s = calStat(), set = !!(s && s.set), un = byId('cs-un'), sy = byId('cs-sync'), go = byId('cs-go');
    setHtml(byId('cs-st'), calStatusHtml());
    if (sy) sy.hidden = !set;
    if (un) { un.hidden = !set; if (!F.calAsk) { un.textContent = t('wk4.unlink'); un.classList.remove('is-danger'); } }
    if (go) { go.disabled = !!F.calBusy; go.textContent = t(set ? 'wk4.replace' : 'wk4.go'); go.classList.toggle('primary', !set); }
    if (sy) { sy.disabled = !!F.calBusy; sy.classList.toggle('primary', set); }
  }
  MAT.act['fam.cal'] = function () { if (F.d && isAdmin()) calSheet(); };
  function calSheet() {
    var sh;
    F.calBusy = false; F.calAsk = false;
    sh = fsheet('<div class="fm-sh wp cs" id="wp"><h2 class="sheet-title">' + esc(t('wk4.title')) + '</h2><p class="sheet-text">' + esc(t('wk4.text')) + '</p><div id="cs-st" class="cs-st" aria-live="polite"></div>' +
      '<form class="cs-form" autocomplete="off"><p class="wp-lab">' + esc(t('wk4.link')) + '</p><input class="fm-input" name="u" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="webcal://p43-caldav.icloud.com/published/..." aria-label="' + esc(t('wk4.link')) + '">' +
      '<div class="fm-btns"><button type="button" class="fm-btn" id="cs-sync" data-cs="sync" hidden>' + IC.repeat + '<span>' + esc(t('wk4.sync')) + '</span></button><button type="submit" class="fm-btn primary" id="cs-go">' + esc(t('wk4.go')) + '</button><button type="button" class="fm-btn" id="cs-un" data-cs="un" hidden>' + esc(t('wk4.unlink')) + '</button></div></form>' +
      '<p class="wp-hint">' + esc(t('wk4.how')) + '</p><p class="wp-hint cs-warn">' + esc(t('wk4.secret')) + '</p>' +
      '<button type="button" class="fm-btn ghost wp-close" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>', { noFocus: true });
    F.pop = { kind: 'cal', el: sh };
    calPaint();
    function run(p) { F.calBusy = true; calPaint(); return p.then(function (r) { F.calBusy = false; F.calAsk = false; calPaint(); return r; }); }
    sh.addEventListener('submit', function (e) {
      var inp = sh.querySelector('input[name="u"]'), v = inp.value.replace(/\s+/g, '');
      e.preventDefault(); if (F.calBusy) return;
      if (!v) { MAT.ui.toast(t('wk4.empty')); return; }
      run(act('cal_set', { url: v }, null)).then(function (r) { if (r) { inp.value = ''; MAT.ui.toast(t('wk4.done', { n: r.n || 0 })); } });
    });
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-cs]') : null, a;
      if (!b || F.calBusy) return; a = b.getAttribute('data-cs');
      if (a === 'sync') run(act('cal_sync', {}, null)).then(function (r) { if (r) MAT.ui.toast(t('wk4.done', { n: r.n || 0 })); });
      else if (a === 'un') {
        if (!F.calAsk) { F.calAsk = true; b.textContent = t('wk4.unlinkQ'); b.classList.add('is-danger'); return; }   /* een tweede tik bevestigt */
        run(act('cal_set', { url: '' }, null)).then(function (r) { if (r) MAT.ui.toast(t('wk4.unlinked')); });
      }
    });
  }

  /* ---------- activiteiten importeren (CSV, alleen de beheerder) ---------- */
  /* Kolommen (in elke volgorde, met een kopregel): datum, titel, van, tot, hele dag, herhaling, dagen, einddatum. Scheidingsteken ; of , of tab. Zonder kopregel is de volgorde datum, titel, van, tot, herhaling, dagen, einddatum. */
  var CSV_AL = { day: 'datum date dag begindatum startdatum startdate', text: 'titel title activiteit activity omschrijving naam name tekst summary onderwerp subject', tf: 'van start starttijd begintijd from starttime begin tijdvan', tt: 'tot einde eind eindtijd end endtime to tijdtot',
    all: 'heledag alldag allday', rep: 'herhaling herhalen repeat frequentie recurrence', dw: 'dagen weekdagen days weekdays', until: 'einddatum totdatum until enddate herhaaltot herhalingtot stopt laatstedag' };
  var CSV_MAP = (function () { var m = {}, k, a, i; for (k in CSV_AL) if (CSV_AL.hasOwnProperty(k)) { a = CSV_AL[k].split(' '); for (i = 0; i < a.length; i++) m[a[i]] = k; } return m; })();
  var CSV_DAYS = { ma: 1, di: 2, wo: 3, do: 4, vr: 5, za: 6, zo: 0, mo: 1, tu: 2, we: 3, th: 4, fr: 5, sa: 6, su: 0 };
  function csvTable(text) {
    var rows = [], row = [], cell = '', q = false, i, ch, first, c1, c2, c3, d, nl;
    text = String(text || '').replace(/^\uFEFF/, '');
    first = text.split(/\r?\n/)[0] || ''; c1 = first.split(';').length; c2 = first.split('\t').length; c3 = first.split(',').length;
    d = (c1 >= c2 && c1 >= c3 && c1 > 1) ? ';' : ((c2 >= c3 && c2 > 1) ? '\t' : ',');
    function endRow() { row.push(cell); cell = ''; var any = false, k; for (k = 0; k < row.length; k++) if (row[k].replace(/\s+/g, '') !== '') any = true; if (any) rows.push(row); row = []; }
    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i);
      if (q) { if (ch === '"') { if (text.charAt(i + 1) === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"' && cell === '') q = true;
      else if (ch === d) { row.push(cell); cell = ''; }
      else if (ch === '\n') endRow();
      else if (ch !== '\r') cell += ch;
    }
    if (cell !== '' || row.length) endRow();
    return rows;
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z]/g, ''); }
  function trimS(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function parseDate(s) {   /* '' = leeg, null = niet te lezen */
    var m, y, mo, d, key;
    s = trimS(s); if (!s) return '';
    m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else { m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/.exec(s); if (!m) return null; d = +m[1]; mo = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
    key = y + '-' + pad2(mo) + '-' + pad2(d);
    return (isNaN(dn(key)) || iso(dn(key)) !== key) ? null : key;
  }
  function parseTime(s) {
    var m, h, mi;
    s = trimS(s).toLowerCase(); if (!s) return '';
    m = /^(\d{1,2})[:.hu](\d{2})(?::\d{2})?$/.exec(s) || /^(\d{1,2})\s*(?:u|h|uur)$/.exec(s) || /^(\d{2})(\d{2})$/.exec(s) || /^(\d{1,2})$/.exec(s);
    if (!m) return null; h = +m[1]; mi = m[2] ? +m[2] : 0;
    return (h > 23 || mi > 59) ? null : pad2(h) + ':' + pad2(mi);
  }
  function parseRep(s) {   /* { k: '' } = niet herhalen, null = niet te lezen */
    var m, n = 1;
    s = trimS(s).toLowerCase(); if (!s || /^(nooit|geen|niet|none|no|nee|never|eenmalig|once|-)$/.test(s)) return { k: '' };
    m = /(\d+)/.exec(s); if (m) n = Math.max(1, +m[1]);
    if (/tweewekelijks|twee wekelijks|om de week|om de andere week|biweekly|every other week|fortnight/.test(s)) return { k: 'w', n: 2 };
    if (/week|weken|wekelijks|weekly/.test(s)) return { k: 'w', n: n };
    if (/maand|month/.test(s)) return { k: 'm', n: n };
    if (/dag|daily|day/.test(s)) return { k: 'd', n: n };
    return null;
  }
  function parseDays(s) {
    var tk = trimS(s).toLowerCase().split(/[^a-z]+/), out = [], i, v;
    for (i = 0; i < tk.length; i++) { if (tk[i].length < 2 || tk[i] === 'en' || tk[i] === 'and' || tk[i] === 'of') continue; v = CSV_DAYS[tk[i].slice(0, 2)]; if (v === undefined) return null; if (out.indexOf(v) < 0) out.push(v); }
    return out;
  }
  /* de tabel omzetten naar activiteiten: { rows, errs: [{ l, k }], total, trunc } */
  function csvRows(text) {
    var tb = csvTable(text), res = { rows: [], errs: [], total: 0, trunc: false, nocols: false }, idx = {}, hdr = false, c, key, first, start = 0, i, r, cell, line, day, txt, tf, tt, all, rp, dw, un, bad, row, cap = 300;
    if (!tb.length) return res;
    first = tb[0];
    for (c = 0; c < first.length; c++) { key = CSV_MAP[norm(first[c])]; if (key && idx[key] === undefined) { idx[key] = c; hdr = true; } }
    if (hdr) { if (idx.day === undefined || idx.text === undefined) { res.nocols = true; return res; } start = 1; }
    else idx = { day: 0, text: 1, tf: 2, tt: 3, rep: 4, dw: 5, until: 6 };
    function g(name) { return idx[name] === undefined ? '' : trimS(r[idx[name]]); }
    res.total = tb.length - start;
    for (i = start; i < tb.length; i++) {
      if (res.rows.length >= cap) { res.trunc = true; break; }
      r = tb[i]; line = i + 1; bad = '';
      day = parseDate(g('day')); txt = g('text').replace(/\s+/g, ' '); tf = parseTime(g('tf')); tt = parseTime(g('tt')); un = parseDate(g('until')); rp = parseRep(g('rep'));
      all = norm(g('all')); all = (all === 'ja' || all === 'yes' || all === 'true' || all === 'x' || all === 'waar' || all === 'j' || all === 'y');
      dw = g('dw') ? parseDays(g('dw')) : [];
      if (day === '') bad = 'nodate'; else if (day === null) bad = 'date';
      else if (!txt) bad = 'title';
      else if (tf === null || tt === null || (tt && !tf) || (tf && tt && tt <= tf)) bad = 'time';
      else if (rp === null) bad = 'rep';
      else if (dw === null) bad = 'days';
      else if (un === null || (un && un < day)) bad = 'until';
      if (bad) { res.errs.push({ l: line, k: bad }); continue; }
      row = { day: day, text: txt, all: (all || !tf) ? 1 : 0, tf: (all || !tf) ? '' : tf, tt: (all || !tf) ? '' : tt, rep: rp.k ? { k: rp.k, n: rp.n, dw: rp.k === 'w' ? dw : [], until: un || '' } : null };
      res.rows.push(row);
    }
    return res;
  }
  function decodeBytes(buf) {
    var u8 = new Uint8Array(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) {}
    try { return new TextDecoder('windows-1252').decode(u8); } catch (e2) {}
    var s = '', i; for (i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return s;
  }
  MAT.act['fam.import'] = function () { if (F.d && isAdmin()) importSheet(); };
  function importSheet() {
    var sh, res = null, ex = 'datum;titel;van;tot;herhaling;dagen;einddatum\n2027-01-05;Hockey training;18:30;19:45;wekelijks;di,do;2027-03-31\n2027-01-08;Kerstdiner met familie Gerrits;;;;;\n2027-01-12;Zwemles;17:00;18:00;om de week;di;';
    sh = fsheet('<div class="fm-sh wp im"><h2 class="sheet-title">' + esc(t('wk3.im.title')) + '</h2><p class="sheet-text">' + esc(t('wk3.im.text')) + '</p><pre class="im-ex" aria-label="' + esc(t('wk3.im.example')) + '">' + esc(ex) + '</pre>' +
      '<label class="fm-btn primary im-pick"><span>' + esc(t('wk3.im.pick')) + '</span><input type="file" id="im-file" accept=".csv,.txt,text/csv,text/plain,application/vnd.ms-excel"></label><div id="im-prev" class="im-prev" aria-live="polite"></div>' +
      '<div class="fm-btns"><button type="button" class="fm-btn primary" id="im-go" disabled>' + esc(t('wk3.im.go', { n: 0 })) + '</button><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div></div>', { noFocus: true });
    F.pop = { kind: 'im', el: sh };
    function show(r) {
      var h = '', i, o, e;
      res = r;
      if (r.nocols) h = '<p class="im-bad">' + esc(t('wk3.im.nocols')) + '</p>';
      else if (!r.rows.length && !r.errs.length) h = '<p class="im-bad">' + esc(t('wk3.im.none')) + '</p>';
      else {
        h = '<p class="im-sum"><b>' + esc(t('wk3.im.found', { n: r.rows.length })) + '</b>' + (r.errs.length ? ' \u00b7 ' + esc(t('wk3.im.skipped', { n: r.errs.length })) : '') + '</p>';
        if (r.trunc) h += '<p class="im-bad">' + esc(t('wk3.im.big', { n: 300 })) + '</p>';
        h += '<div class="im-list">';
        for (i = 0; i < Math.min(5, r.rows.length); i++) { o = r.rows[i]; h += '<div class="im-r"><span>' + esc(fmt(o.day, { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')) + '</span><b>' + esc(o.text) + '</b><small>' + esc((o.all ? t('wk3.allday') : o.tf + (o.tt ? ' \u2013 ' + o.tt : '')) + (o.rep ? ' \u00b7 ' + repText({ rep: o.rep, day: o.day }) : '')) + '</small></div>'; }
        if (r.rows.length > 5) h += '<p class="im-more">' + esc(t('wk3.im.more', { n: r.rows.length - 5 })) + '</p>';
        h += '</div>';
        for (i = 0; i < Math.min(5, r.errs.length); i++) { e = r.errs[i]; h += '<p class="im-err">' + esc(t('wk3.im.err.' + e.k, { l: e.l })) + '</p>'; }
        if (r.errs.length > 5) h += '<p class="im-more">' + esc(t('wk3.im.more', { n: r.errs.length - 5 })) + '</p>';
      }
      sh.querySelector('#im-prev').innerHTML = h;
      var go = sh.querySelector('#im-go'); go.disabled = !r.rows.length; go.textContent = t('wk3.im.go', { n: r.rows.length });
    }
    sh.querySelector('#im-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0], fr;
      if (!f) return;
      fr = new FileReader();
      fr.onload = function () { try { show(csvRows(decodeBytes(fr.result))); } catch (er) { sh.querySelector('#im-prev').innerHTML = '<p class="im-bad">' + esc(t('wk3.im.none')) + '</p>'; } };
      fr.onerror = function () { sh.querySelector('#im-prev').innerHTML = '<p class="im-bad">' + esc(t('wk3.im.none')) + '</p>'; };
      fr.readAsArrayBuffer(f);
    });
    sh.querySelector('#im-go').addEventListener('click', function () {
      if (!res || !res.rows.length) return;
      var rows = res.rows; MAT.ui.closeSheet(true); F.pop = null;
      act('act_import', { rows: rows }, null).then(function (r) { if (r) MAT.ui.toast(t('wk3.im.done', { a: r.added || 0, d: r.dup || 0, b: (r.bad || 0) + (r.full || 0) })); });
    });
  }
  MAT.csv = { rows: csvRows, table: csvTable };

  /* ---------- een gerecht doorstrepen: het is geweest (alleen de invullers) ---------- */
  MAT.act['ws.gone'] = function (el) {
    var d = el.getAttribute('data-d'), wk, key, w, on;
    if (!F.d || !canPlan()) return;
    wk = weekKey(F.off); key = lc(d); w = menu().weeks[wk]; if (!w) return;
    on = !(w.gone && w.gone[key]);
    act('menu_gone', { week: wk, dish: d, gone: on ? 1 : 0 }, function () { if (!w.gone) w.gone = {}; if (on) w.gone[key] = 1; else delete w.gone[key]; });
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
    fsheet(h, { noFocus: true }); F.pop = null;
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
    sh = fsheet('<div class="fm-sh" id="ce">' + draw() + '</div>');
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
    h += '</div><div class="fm-btns">' + (isAdmin() ? '<button type="button" class="fm-btn primary" data-act="fam.members">' + esc(t('fam.members')) + '</button><button type="button" class="fm-btn" data-act="fam.cal">' + IC.cal + '<span>' + esc(t('wk4.btn')) + '</span></button><button type="button" class="fm-btn" data-act="fam.import">' + IC.upload + '<span>' + esc(t('wk3.im.btn')) + '</span></button>' : '') + '<button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div></div>';
    sh = fsheet(h);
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
    sh = fsheet(h);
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
      swBind(true);   /* vegen werkt overal op de pagina */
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
    swBind(false);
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
  /* ---------- het blokje op Home: vandaag en de zes dagen erna (0.9.30) ---------- */
  function hwLine(n, list, isToday) {
    var nowM = isToday ? nlNowMin() : -1, items = list, i, it, tm, out = [], last = '', rest, shown = 0;
    if (isToday) items = list.filter(function (o) { var x = o.it; return !isTimed(x) || endMin(x, mins(x.tf)) > nowM; });   /* vandaag alleen wat nog komt of bezig is */
    if (!items.length) return '<span class="hw-none">' + esc(t(list.length ? 'wk5.hw.done' : 'wk5.hw.nothing')) + '</span>';
    for (i = 0; i < items.length && shown < 2; i++) {
      it = items[i].it; tm = isTimed(it) ? it.tf : t('wk3.allday');
      out.push((tm !== last ? '<b>' + esc(tm) + '</b> ' : '') + esc(it.text)); last = tm; shown++;
    }
    rest = items.length - shown;
    return out.join('<i>\u00b7</i>') + (rest > 0 ? ' <em class="hw-more">+' + rest + '</em>' : '');
  }
  function homeCard() {
    var d, td, occ, by = {}, i, n, key, w, c, strip = '', open = 0, mine = 0, tk, list, gn, rest, menuTxt, cls, dots;
    ownerCheck();
    if (!member()) return '';
    ensureFresh(); schedNav();
    d = F.d;
    if (!d || !d.menu) return '<a class="gcard fam-home" href="#/week"><span class="gthumb fam-thumb">' + IC.cal + '</span><span class="gc-main"><span class="gc-name">' + esc(t('wk.title')) + '</span><span class="gc-sub">' + esc(t('fam.cardSub')) + '</span><span class="gc-meta">' + esc(t('fam.cardMeta')) + '</span></span>' + (MAT.icon ? MAT.icon('chevron', 'gc-chev') : '') + '</a>';
    td = dn(d.today); occ = occurrences(td, td + 6);
    for (i = 0; i < occ.length; i++) (by[occ[i].n] = by[occ[i].n] || []).push(occ[i]);
    for (i = 0; i < 7; i++) {
      n = td + i; key = iso(n); w = wdOf(n); list = by[n] || []; c = list.length;
      dots = c ? new Array(Math.min(c, 3) + 1).join('<s></s>') + (c > 3 ? '<u>+</u>' : '') : '';
      cls = 'hw-d' + (i === 0 ? ' td' : '') + ((w === 0 || w === 6) ? ' we' : '') + (c ? '' : ' none');
      strip += '<button type="button" class="' + cls + '" data-act="fam.day" data-d="' + key + '" aria-label="' + esc(dayName(key, true) + ' ' + parseInt(key.slice(8), 10) + ' ' + fmt(key, { month: 'long' }) + (c ? ': ' + t(c === 1 ? 'wk5.dv.n1' : 'wk5.dv.n', { n: c }) : ': ' + t('wk5.empty'))) + '"><i>' + esc(dayName(key, false).toUpperCase()) + '</i><b>' + parseInt(key.slice(8), 10) + '</b><span class="hw-dots">' + dots + '</span></button>';
    }
    gn = weekGone(d.week); list = weekList(d.week); rest = list.filter(function (x) { return !gn[lc(x)]; });
    menuTxt = rest.length ? t('wk5.hw.menu', { list: rest.slice(0, 3).join(' \u00b7 ') + (rest.length > 3 ? ' +' + (rest.length - 3) : '') }) : t('wk5.hw.nomenu');
    open = split(shop().items).open.length; tk = split(tasks().items).open; for (i = 0; i < tk.length; i++) if (mineTask(tk[i])) mine++;
    return '<section class="hw"><div class="hw-h"><b>' + esc(t('wk5.hw.title')) + '</b><a href="#/week">' + esc(t('wk.title')) + IC.next + '</a></div><div class="hw-s">' + strip + '</div><div class="hw-l">' +
      '<button type="button" class="hw-ln" data-act="fam.day" data-d="' + d.today + '"><em class="td">' + esc(t('wk3.today')) + '</em><span>' + hwLine(td, by[td] || [], true) + '</span></button>' +
      '<button type="button" class="hw-ln" data-act="fam.day" data-d="' + iso(td + 1) + '"><em>' + esc(t('wk3.tomorrow')) + '</em><span>' + hwLine(td + 1, by[td + 1] || [], false) + '</span></button></div>' +
      '<div class="hw-f"><a class="hw-m" href="#/week">' + esc(menuTxt) + '</a><span class="hw-c"><a href="#/week/boodschappen" aria-label="' + esc(t('wk.t.shop') + ': ' + open) + '">' + IC.cart + open + '</a><a href="#/week/taken" aria-label="' + esc(t('wk.t.tasks') + ': ' + mine) + '">' + IC.tasks + mine + '</a></span></div></section>';
  }
  MAT.fam = { homeCard: homeCard, icon: IC.cal, state: function () { return F; }, ensureNav: ensureNav, days: actDays, repText: repText, dayPop: dayPop, occ: occurrences, nowMin: nlNowMin, isoWeek: isoWeek };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNav); else startNav();
})();
