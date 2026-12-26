/* HEEO fam.js (0.9.22) - Week: een eigen pagina naast Home, Spellen en Chat, alleen voor de gezinsleden.
     #/week              Overzicht: vanavond, wat aandacht vraagt, het weekmenu, de boodschappen en jouw taken in een oogopslag, en er direct iets mee doen
     #/week/menu         Menu: de week en de ideeen met stemmen (+ slim invullen)
     #/week/boodschappen Boodschappen: per afdeling, vaak gekocht, ingredienten voor het menu, winkelmodus
     #/week/taken        Taken: per persoon, gegroepeerd op wanneer
     #/week/terug        Terugblik: eerdere weken (menu, boodschappen, taken) en favorieten
   De oude adressen #/gezin/... sturen door naar #/week/... (meldingen op telefoons die er nog naar verwijzen blijven werken).
   De tab "Week" in de onderste balk zet deze pagina er zelf bij, helemaal rechts (zie ensureNav), alleen voor gezinsleden.
   De server (mat_lib.js, acties fam_*) laat de gegevens aan niemand anders zien; hier verdwijnt ook alles voor wie er niet bij hoort.
   Alle onderdelen delen een geheugen (F.d): wissel je van tab, dan staat alles er meteen. Elke tab bouwt zijn onderdelen een keer op en ververst daarna alleen de lijsten
   (zodat wat je typt blijft staan). Elke 5 seconden wordt gekeken of er iets veranderd is. Afstrepen, stemmen en "eet mee" verschijnen meteen en worden daarna door de server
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
    thumb: svg('<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>'),
    trash: svg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14M10 11v6M14 11v6"/>'),
    redo: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    cart: svg('<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6"/>'),
    tasks: svg('<path d="M9.5 6H20M9.5 12H20M9.5 18H20"/><path d="M3.5 6l1.3 1.3L7 5M3.5 12l1.3 1.3L7 11M3.5 18l1.3 1.3L7 17"/>'),
    menu: svg('<path d="M7 3v7a2 2 0 0 0 2 2v9M7 3v5M11 3v5a2 2 0 0 1-2 2"/><path d="M17 21V3c-2.2 1.2-3.5 3.6-3.5 7 0 2 1 3 3.5 3"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    bell: svg('<path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16z"/><path d="M10 21h4"/>'),
    cal: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14.5h2M14 14.5h2M8 17.5h2"/>'),
    more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="2.6"/>'),
    bag: svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    ask: svg('<circle cx="12" cy="12" r="8"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.7M12 16.8v.01"/>'),
    flame: svg('<path d="M12 3c1 3.2 4.5 5 4.5 9.2a4.5 4.5 0 0 1-9 0c0-1.7.7-2.8 1.6-3.8.3 1.2 1 1.8 1.6 2C10.5 8 10.6 5.2 12 3z"/>'),
    star: svg('<path d="M12 3.5l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>')
  };
  var CATS = ['veg', 'bread', 'dairy', 'meat', 'pantry', 'frozen', 'drinks', 'house', 'other'];
  var HUE = { veg: 135, bread: 35, dairy: 205, meat: 8, pantry: 48, frozen: 188, drinks: 268, house: 305, other: 0 };

  /* ---------- tabs en adressen ---------- */
  var TABS = ['home', 'menu', 'shop', 'tasks', 'hist'];
  var SLUG = { home: '', menu: 'menu', shop: 'boodschappen', tasks: 'taken', hist: 'terug' };
  var FROM = { menu: 'menu', boodschappen: 'shop', taken: 'tasks', terug: 'hist', geschiedenis: 'hist' };
  var TTL = { home: 'wk.t.home', menu: 'wk.t.menu', shop: 'wk.t.shop', tasks: 'wk.t.tasks', hist: 'wk.t.hist' };
  function tabOf(r) { var id = r && r.id; return (id && FROM.hasOwnProperty(id)) ? FROM[id] : 'home'; }
  function tabUrl(tab) { return '#/week' + (SLUG[tab] ? '/' + SLUG[tab] : ''); }

  /* ---------- kleine hulpjes ---------- */
  function lc(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').replace(/^ +| +$/g, ''); }
  function dn(key) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN; }
  function iso(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function fmt(key, o) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '')); if (!m) return '';
    try { return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(MAT.i18n.lang || 'nl', o); } catch (e) { return key; }
  }
  function fmtMs(ms, o) { try { return new Date(ms || 0).toLocaleDateString(MAT.i18n.lang || 'nl', o); } catch (e) { return ''; } }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function plural(n, k) { return t(n === 1 ? k + '1' : k, { n: n }); }
  function count(o) { var n = 0, k; if (o) for (k in o) if (o.hasOwnProperty(k)) n++; return n; }
  function userName(id) { if (id === 'all') return t('fam.everyone'); var u = S().user(id); return u ? u.name : '?'; }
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
  var F = { d: null, loading: null, pending: 0, at: 0, off: 0, tab: 'home', page: 'home', mtab: 'week', htab: 'menu', ttab: 'mine', who: '', store: false, edit: false, open: {}, root: null, built: '', poll: 0, vis: null, uid: '', dropped: false };
  /* logt er iemand anders in op dit toestel, dan blijft er niets van de vorige over (ook niet even zichtbaar) */
  function ownerCheck() {
    var m = (MAT.store && MAT.store.me && MAT.store.me()) ? MAT.store.me().id : '';
    if (F.uid !== m) { F.uid = m; F.d = null; F.at = 0; F.built = ''; F.off = 0; F.open = {}; F.mtab = 'week'; F.htab = 'menu'; F.ttab = 'mine'; F.who = ''; F.store = false; F.edit = false; F.loading = null; F.dropped = false; }
  }
  function menu() { return (F.d && F.d.menu) || { weeks: {}, ideas: [], rev: 0 }; }
  function shop() { return (F.d && F.d.shop) || { items: [], trips: [], freq: {}, rev: 0 }; }
  function tasks() { return (F.d && F.d.tasks) || { items: [], archive: [], rev: 0 }; }
  function today() { return F.d ? F.d.today : ''; }
  function canPlan() { return !!(F.d && F.d.plan); }
  function isAdmin() { return !!(F.d && F.d.admin); }
  function rev(doc) { return (doc && doc.rev) || 0; }
  function merge(res) {
    var f, i, keys = ['menu', 'shop', 'tasks', 'chores'], meta = ['now', 'today', 'dow', 'week', 'me', 'members', 'planners', 'plan', 'admin', 'all'];
    if (!F.d) F.d = {};
    for (i = 0; i < meta.length; i++) { f = meta[i]; if (res[f] !== undefined) F.d[f] = res[f]; }
    for (i = 0; i < keys.length; i++) { f = keys[i]; if (res[f] && (!F.d[f] || rev(res[f]) >= rev(F.d[f]))) F.d[f] = res[f]; }
  }
  function refreshHome() { if (document.body && document.body.dataset.route === 'home' && MAT.routes.home && MAT.routes.home.update) { try { MAT.routes.home.update(); } catch (e) {} } }
  function changed() { F.at = Date.now(); paint(); refreshHome(); schedNav(); }
  function member() { return !!(S() && S().fam && S().fam.member && S().fam.member()); }
  /* iemand die er niet (meer) bij hoort: alles wissen en terug naar Home, ook als hij de pagina net open had */
  function notMember() { F.d = null; F.at = 0; F.built = ''; if (F.root) MAT.go('home'); refreshHome(); schedNav(); }
  /* de eerste keer laden lukt niet (geen verbinding): een duidelijke melding met een knop, in plaats van eeuwig "Laden" */
  function showLoadError() {
    var fm = byId('wk-body');
    if (!fm || F.d || !F.root) return;
    F.built = ''; paintTabs();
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
    if (opt && F.d) { snap = JSON.stringify([F.d.menu, F.d.shop, F.d.tasks, F.d.chores]); opt(); paint(); }
    F.pending++;
    return S().fam.api(action, body).then(function (r) {
      F.pending--;
      if (F.pending === 0) { merge(r); if (F.dropped) { F.dropped = false; load(true); } } else F.dropped = true;   /* er loopt nog een actie: dit antwoord is dan al achterhaald, we lezen straks alles opnieuw */
      changed(); return r;
    }, function (e) {
      F.pending--;
      if (snap && F.d) { var s = JSON.parse(snap); F.d.menu = s[0]; F.d.shop = s[1]; F.d.tasks = s[2]; F.d.chores = s[3]; }
      if (e && e.code === 'not_family') { notMember(); return null; }
      MAT.ui.toast(errText(e)); load(true); paint(); return null;
    });
  }
  function ensureFresh() { if (member() && !F.loading && F.pending === 0 && Date.now() - F.at > 20000) load(); }

  /* ---------- menu: hulpfuncties ---------- */
  function weekKey(off) { return iso(dn(F.d.week) + 7 * off); }
  function emptyDay() { return { dish: '', by: '', ts: 0, idea: '', votes: 0, sug: '', eat: {} }; }
  function dayObj(wk, i) { var w = menu().weeks[wk]; return (w && w.days && w.days[i]) || emptyDay(); }
  function ensureDay(wk, i) {
    var m = menu(), w = m.weeks[wk], k;
    if (!w || !w.days || w.days.length !== 7) { w = { days: [] }; for (k = 0; k < 7; k++) w.days.push(emptyDay()); m.weeks[wk] = w; }
    if (!w.days[i].eat) w.days[i].eat = {};
    return w.days[i];
  }
  function filledDays(wk) { var n = 0, i; for (i = 0; i < 7; i++) if (dayObj(wk, i).dish) n++; return n; }
  function plannedOf(idea) {
    var m = menu(), wk, i, k = lc(idea.text), d, cur = F.d.week;
    for (wk in m.weeks) if (m.weeks.hasOwnProperty(wk) && wk >= cur) for (i = 0; i < 7; i++) { d = m.weeks[wk].days[i]; if (d && d.dish && (d.idea === idea.id || lc(d.dish) === k)) return { wk: wk, i: i }; }
    return null;
  }
  function lastEaten(text) {
    var m = menu(), wk, i, k = lc(text), best = '', d;
    for (wk in m.weeks) if (m.weeks.hasOwnProperty(wk) && wk < F.d.week) for (i = 0; i < 7; i++) { d = m.weeks[wk].days[i]; if (d && d.dish && lc(d.dish) === k && wk > best) best = wk; }
    return best ? Math.max(1, Math.round((dn(F.d.week) - dn(best)) / 7)) : 0;
  }
  /* wat er vaak op het menu staat (voor snelle keuzes), zonder wat deze week al op het menu staat */
  function often(wk) {
    var m = menu(), map = {}, arr = [], w, i, d, k, skip = {}, cur = m.weeks[wk];
    if (cur) for (i = 0; i < 7; i++) if (cur.days[i] && cur.days[i].dish) skip[lc(cur.days[i].dish)] = 1;
    for (w in m.weeks) if (m.weeks.hasOwnProperty(w)) for (i = 0; i < 7; i++) { d = m.weeks[w].days[i]; if (!d || !d.dish) continue; k = lc(d.dish); if (!map[k]) map[k] = { t: d.dish, n: 0, last: '' }; map[k].n++; if (w > map[k].last) map[k].last = w; }
    for (k in map) if (map.hasOwnProperty(k) && !skip[k]) arr.push(map[k]);
    arr.sort(function (a, b) { return (b.n - a.n) || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0); });
    return arr.slice(0, 8);
  }
  function sortedIdeas() { return menu().ideas.slice().sort(function (a, b) { return (count(b.votes) - count(a.votes)) || ((b.ts || 0) - (a.ts || 0)); }); }
  function eatState(day) { var e = day.eat || {}, m = me(); return e[m] === 1 ? 'yes' : (e[m] === 0 ? 'no' : 'ask'); }
  function eatBtn(action, d, wk, st) {
    return '<button type="button" class="fm-eat s-' + st + '" data-act="' + action + '"' + (d == null ? '' : ' data-d="' + d + '"') + (wk ? ' data-wk="' + wk + '"' : '') + ' aria-pressed="' + (st === 'yes') + '">' + (st === 'yes' ? IC.check : (st === 'no' ? IC.x : '')) + '<span>' + esc(t('fam.eat.' + st)) + '</span></button>';
  }
  function eatDot(d, wk, st, label) {
    return '<button type="button" class="wk-dot s-' + st + '" data-act="wk.eat" data-d="' + d + '" data-wk="' + wk + '" aria-pressed="' + (st === 'yes') + '" aria-label="' + esc(label + ': ' + t('fam.eat.' + st)) + '">' + (st === 'yes' ? IC.check : (st === 'no' ? IC.x : IC.ask)) + '</button>';
  }
  function eaters(day) {
    var eat = day.eat || {}, yes = [], no = 0, k, h = '';
    for (k in eat) if (eat.hasOwnProperty(k)) { if (eat[k] === 1) yes.push(k); else no++; }
    if (yes.length) {
      h = '<span class="fm-eaters">';
      for (k = 0; k < yes.length && k < 4; k++) h += av(yes[k], 'fm-av-s');
      h += '</span><span class="fm-eatn">' + esc(t('fam.eating', { n: yes.length })) + (no ? ' \u00b7 ' + esc(t('fam.notEating', { n: no })) : '') + '</span>';
    } else if (no) h = '<span class="fm-eatn">' + esc(t('fam.notEating', { n: no })) + '</span>';
    return h;
  }
  function ideaLine(day) { return (day.dish && day.idea && day.sug) ? (day.votes > 1 ? t('fam.ideaOfVotes', { name: userName(day.sug), n: day.votes }) : t('fam.ideaOf', { name: userName(day.sug) })) : ''; }

  /* ---------- slim: voorstellen voor het menu ---------- */
  var KINDS = [
    ['gourmet', ['gourmet', 'fondue', 'steengrill']], ['soep', ['soep', 'snert']], ['pasta', ['pasta', 'spaghetti', 'macaroni', 'lasagne', 'penne', 'tagliatelle', 'carbonara', 'bolognese']],
    ['rijst', ['rijst', 'nasi', 'risotto', 'kerrie', 'curry']], ['wok', ['bami', 'noedel', 'wok', 'roerbak']], ['vis', ['vis', 'zalm', 'kabeljauw', 'vissticks', 'garnalen', 'tonijn']],
    ['aardappel', ['stamppot', 'aardappel', 'friet', 'patat', 'ovenschotel', 'hutspot', 'kroket']], ['zoet', ['pannenkoek', 'poffertjes', 'wafel', 'pap']],
    ['brood', ['tosti', 'wrap', 'pizza', 'broodje', 'taco', 'burrito']], ['vlees', ['kip', 'gehakt', 'burger', 'worst', 'schnitzel', 'kalkoen', 'biefstuk', 'spareribs', 'stoof', 'ribben']]
  ];
  function dishKind(text) {
    var k = lc(text), i, j;
    for (i = 0; i < KINDS.length; i++) for (j = 0; j < KINDS[i][1].length; j++) if (k.indexOf(KINDS[i][1][j]) >= 0) return KINDS[i][0];
    return '';
  }
  /* alle gerechten op het menu met hun dagnummer (voor "niet te kort na elkaar dezelfde") */
  function dishDays() {
    var m = menu(), out = [], wk, i, d;
    for (wk in m.weeks) if (m.weeks.hasOwnProperty(wk)) for (i = 0; i < 7; i++) { d = m.weeks[wk].days[i]; if (d && d.dish) out.push({ n: dn(wk) + i, k: lc(d.dish), t: d.dish }); }
    return out;
  }
  function dishPool() {
    var pool = [], seen = {}, days = dishDays(), freq = {}, k, i, ideas = sortedIdeas(), it, v;
    for (i = 0; i < days.length; i++) { if (!freq[days[i].k]) freq[days[i].k] = { t: days[i].t, n: 0 }; freq[days[i].k].n++; }
    for (i = 0; i < ideas.length; i++) { it = ideas[i]; k = lc(it.text); if (seen[k]) continue; seen[k] = 1; v = count(it.votes); pool.push({ k: k, text: it.text, idea: it.id, votes: v, score: 10 + 4 * v, src: v ? 'votes' : 'idea', by: it.by }); }
    for (k in freq) if (freq.hasOwnProperty(k) && !seen[k]) pool.push({ k: k, text: freq[k].t, idea: '', votes: 0, score: 2 + Math.min(freq[k].n, 6), src: 'often', n: freq[k].n });
    return pool;
  }
  /* kandidaten voor een dag: niet te kort voor of na dezelfde (8 dagen), liefst een ander soort dan gisteren en morgen */
  function candidatesFor(dayNum, extra, avoidKinds) {
    var days = dishDays().concat(extra || []), pool = dishPool(), out = [], i, c, bad, j, kind, s;
    for (i = 0; i < pool.length; i++) {
      c = pool[i]; bad = false;
      for (j = 0; j < days.length; j++) if (days[j].k === c.k && Math.abs(days[j].n - dayNum) < 8) { bad = true; break; }
      if (bad) continue;
      kind = dishKind(c.text); s = c.score;
      if (kind && avoidKinds && avoidKinds.indexOf(kind) >= 0) s -= 5;
      out.push({ k: c.k, text: c.text, idea: c.idea, votes: c.votes, src: c.src, by: c.by, n: c.n, s: s });
    }
    out.sort(function (a, b) { return (b.s - a.s) || (a.text < b.text ? -1 : (a.text > b.text ? 1 : 0)); });
    return out;
  }
  function kindsAround(wk, i, extraByDay) {
    var res = [], d, k, j, off = [-1, 1], n, key, ex;
    for (j = 0; j < 2; j++) {
      n = i + off[j]; d = (n >= 0 && n <= 6) ? dayObj(wk, n) : null; ex = extraByDay ? extraByDay[n] : null;
      k = d && d.dish ? dishKind(d.dish) : (ex ? dishKind(ex) : '');
      if (k) res.push(k);
    }
    return res;
  }
  /* de lege dagen (vanaf vandaag) van een week met elk een voorstel */
  function proposeWeek(wk) {
    var tdn = dn(today()), rows = [], extra = [], byDay = {}, i, key, day, c, list;
    for (i = 0; i < 7; i++) {
      key = iso(dn(wk) + i); day = dayObj(wk, i);
      if (day.dish || dn(key) < tdn) continue;
      list = candidatesFor(dn(key), extra, kindsAround(wk, i, byDay));
      c = list[0];
      if (!c) { rows.push({ i: i, key: key, none: true }); continue; }
      byDay[i] = c.text; extra.push({ n: dn(key), k: c.k, t: c.text });
      rows.push({ i: i, key: key, c: c, alt: 0 });
    }
    return rows;
  }
  function countEmpty(wk) { var tdn = dn(today()), n = 0, i; for (i = 0; i < 7; i++) if (!dayObj(wk, i).dish && dn(iso(dn(wk) + i)) >= tdn) n++; return n; }

  /* ---------- slim: ingredienten voor het menu ---------- */
  var INGR = [
    ['bolognese', ['spaghetti', 'gehakt', 'passata', 'tomatenpuree', 'ui', 'knoflook']], ['carbonara', ['spaghetti', 'spekjes', 'eieren', 'parmezaan', 'room']],
    ['lasagne', ['lasagnebladen', 'gehakt', 'passata', 'kaas', 'ui', 'melk']], ['macaroni', ['macaroni', 'ham', 'kaas', 'passata']],
    ['pesto', ['pasta', 'pesto', 'parmezaan', 'tomaten']], ['pasta', ['pasta', 'passata', 'kaas']],
    ['nasi', ['rijst', 'nasikruiden', 'eieren', 'ui', 'kipfilet', 'ketjap']], ['bami', ['bami', 'kipfilet', 'ui', 'ketjap', 'groente']],
    ['kerrie', ['kipfilet', 'kerriesaus', 'rijst', 'ui', 'kokosmelk']], ['curry', ['kipfilet', 'currysaus', 'rijst', 'ui', 'kokosmelk']],
    ['risotto', ['risottorijst', 'champignons', 'parmezaan', 'ui', 'bouillon']], ['chili', ['gehakt', 'kidneybonen', 'mais', 'tomatenblokjes', 'rijst']],
    ['taco', ['tacoschelpen', 'gehakt', 'tacokruiden', 'sla', 'tomaten', 'kaas']], ['wrap', ['wraps', 'kipfilet', 'sla', 'tomaten', 'komkommer']],
    ['tosti', ['brood', 'kaas', 'ham']], ['pannenkoek', ['bloem', 'melk', 'eieren', 'spek', 'stroop']], ['poffertjes', ['poffertjes', 'boter', 'poedersuiker']],
    ['boerenkool', ['aardappelen', 'boerenkool', 'rookworst', 'jus']], ['stamppot', ['aardappelen', 'zuurkool', 'rookworst', 'spekjes']],
    ['hutspot', ['aardappelen', 'wortelen', 'uien', 'rookworst']], ['stoof', ['stoofvlees', 'ui', 'wortelen', 'aardappelen']],
    ['vissticks', ['vissticks', 'friet', 'mayonaise']], ['zalm', ['zalm', 'rijst', 'broccoli', 'sojasaus']], ['vis', ['visfilet', 'aardappelen', 'groente', 'citroen']],
    ['pizza', ['pizza']], ['friet', ['friet', 'mayonaise']], ['soep', ['soep', 'broodjes']], ['snert', ['erwtensoep', 'rookworst', 'roggebrood']],
    ['gourmet', ['gourmetvlees', 'champignons', 'paprika', 'sla', 'kruidenboter', 'stokbrood']], ['kalkoen', ['kalkoen', 'aardappelen', 'groente', 'jus', 'appelmoes']],
    ['burger', ['hamburgers', 'broodjes', 'sla', 'tomaten', 'kaas']], ['ovenschotel', ['aardappelen', 'kaas', 'groente', 'room']], ['omelet', ['eieren', 'kaas', 'ham']]
  ];
  function ingredientsFor(dish) {
    var k = lc(dish), i;
    for (i = 0; i < INGR.length; i++) if (k.indexOf(INGR[i][0]) >= 0) return INGR[i][1];
    return null;
  }
  function onList(item) {
    var k = lc(item), arr = shop().items, i, x;
    for (i = 0; i < arr.length; i++) { if (arr[i].done) continue; x = lc(arr[i].text); if (x === k || (k.length > 3 && x.indexOf(k) >= 0) || (x.length > 3 && k.indexOf(x) >= 0)) return true; }
    return false;
  }
  /* voor de gerechten van vandaag tot en met volgende week: welke ingredienten staan nog niet op de lijst */
  function shopIdeas() {
    var out = [], tdn = dn(today()), wks = [F.d.week, iso(dn(F.d.week) + 7)], w, i, key, day, ing, need, seen = {}, j;
    for (w = 0; w < 2; w++) for (i = 0; i < 7; i++) {
      key = iso(dn(wks[w]) + i); if (dn(key) < tdn) continue;
      day = dayObj(wks[w], i); if (!day.dish) continue;
      ing = ingredientsFor(day.dish); if (!ing) continue;
      need = [];
      for (j = 0; j < ing.length; j++) if (!onList(ing[j]) && !seen[ing[j]]) need.push(ing[j]);
      if (!need.length) continue;
      for (j = 0; j < need.length; j++) seen[need[j]] = 1;
      out.push({ dish: day.dish, key: key, items: need });
    }
    return out.slice(0, 4);
  }

  /* ---------- slim: wat vraagt aandacht ---------- */
  function attention() {
    var d = F.d, out = [], tdn = dn(d.today), day = dayObj(d.week, d.dow), mineLate = 0, nf, nxt = iso(dn(d.week) + 7), open = openShop().length, unvoted = 0, i, ideas = menu().ideas, m = me();
    if (!day.dish) out.push({ k: 'dinner', ic: IC.menu, txt: t(canPlan() ? 'wk.a.dinnerPlan' : 'wk.a.dinnerNone'), act: canPlan() ? 'wk.hero.plan' : 'fam.go', sub: canPlan() ? '' : 'menu', mtab: 'ideas' });
    myOpen().forEach(function (x) { if (x.due && dn(x.due) < tdn) mineLate++; });
    if (mineLate) out.push({ k: 'late', ic: IC.tasks, txt: plural(mineLate, 'wk.a.late'), act: 'fam.go', sub: 'tasks', warn: true });
    if ((d.dow === 0 || d.dow === 6) && open > 0) out.push({ k: 'shop', ic: IC.cart, txt: t(d.dow === 0 ? 'wk.a.shopDay' : 'wk.a.shopTomorrow', { n: open }), act: 'fam.go', sub: 'shop' });
    nf = filledDays(nxt);
    if (d.dow >= 4 && nf < 5) out.push({ k: 'next', ic: IC.cal, txt: nf ? t('wk.a.nextSome', { n: nf }) : t('wk.a.nextNone'), act: 'fam.go', sub: 'menu', off: 1, mtab: canPlan() ? 'week' : 'ideas' });
    for (i = 0; i < ideas.length; i++) if (!(ideas[i].votes && ideas[i].votes[m])) unvoted++;
    if (unvoted > 0) out.push({ k: 'votes', ic: IC.thumb, txt: plural(unvoted, 'wk.a.votes'), act: 'fam.go', sub: 'menu', mtab: 'ideas' });
    return out.slice(0, 3);
  }

  /* ---------- boodschappen: hulpfuncties ---------- */
  function openShop() { return shop().items.filter(function (x) { return !x.done; }); }
  function doneShop() { return shop().items.filter(function (x) { return x.done; }); }
  function sundayNote() {
    var dow = F.d ? F.d.dow : 0, left = (7 - dow) % 7;
    return left === 0 ? t('fam.shopToday') : t(left === 1 ? 'fam.shopTomorrow' : 'fam.shopIn', { n: left });
  }
  function checkBtn(act_, id, on, label, disabled) {
    return '<button type="button" class="fm-chk" role="checkbox" aria-checked="' + (!!on) + '" data-act="' + act_ + '" data-id="' + esc(id) + '" aria-label="' + esc(label) + '"' + (disabled ? ' disabled' : '') + '><i>' + (on ? IC.check : '') + '</i></button>';
  }
  function progress(done, total) {
    var p = total ? Math.round(done * 100 / total) : 0;
    return '<div class="wk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><i style="width:' + p + '%"></i></div>';
  }
  function htmlQuick() {
    var fr = shop().freq, onL = {}, arr = [], k, i, h;
    shop().items.forEach(function (it) { if (!it.done) onL[lc(it.text)] = 1; });
    for (k in fr) if (fr.hasOwnProperty(k) && !onL[k]) arr.push(fr[k]);
    arr.sort(function (a, b) { return (b.n - a.n) || (b.ts - a.ts); });
    if (!arr.length) return '';
    h = '<div class="fm-quick"><small>' + esc(t('fam.often')) + '</small><div class="fm-chips">';
    for (i = 0; i < arr.length && i < 8; i++) h += '<button type="button" class="fm-chip" data-act="fam.shop.quick" data-t="' + esc(arr[i].t) + '">' + IC.plus + '<span>' + esc(arr[i].t) + '</span></button>';
    return h + '</div></div>';
  }
  function htmlForMenu() {
    var list = shopIdeas(), h = '', i, j, x;
    if (!list.length) return '';
    h = '<div class="wk-ings"><small class="wk-lab">' + IC.spark + '<span>' + esc(t('wk.ing.title')) + '</span></small>';
    for (i = 0; i < list.length; i++) {
      x = list[i];
      h += '<div class="wk-ing"><div class="wk-ing-h"><span><b>' + esc(x.dish) + '</b><small>' + esc(dayName(x.key, false) + ' ' + parseInt(x.key.slice(8), 10)) + '</small></span><button type="button" class="fm-mini" data-act="wk.ing.all" data-i="' + i + '">' + esc(t('wk.ing.all')) + '</button></div><div class="fm-chips">';
      for (j = 0; j < x.items.length; j++) h += '<button type="button" class="fm-chip" data-act="fam.shop.quick" data-t="' + esc(cap(x.items[j])) + '">' + IC.plus + '<span>' + esc(x.items[j]) + '</span></button>';
      h += '</div></div>';
    }
    return h + '</div>';
  }
  function itemRow(it) {
    return '<div class="fm-row fm-s' + (it.done ? ' is-done' : '') + '">' + checkBtn('fam.shop.check', it.id, it.done, it.text) +
      '<button type="button" class="fm-txt" data-act="fam.shop.check" data-id="' + esc(it.id) + '">' + esc(it.text) + '</button>' +
      (F.edit ? '<button type="button" class="fm-x" data-act="fam.shop.del" data-id="' + esc(it.id) + '" aria-label="' + esc(t('common.delete')) + '">' + IC.trash + '</button>' : (F.store ? '' : av(it.by, 'fm-av-s'))) + '</div>';
  }
  function htmlShop() {
    var items = shop().items, open = [], done = [], g = {}, i, c, h = '';
    for (i = 0; i < items.length; i++) { if (items[i].done) done.push(items[i]); else open.push(items[i]); }
    if (!open.length && !done.length) return '<div class="fm-empty">' + esc(t('fam.shopEmpty')) + '</div>';
    for (i = 0; i < open.length; i++) { c = CATS.indexOf(open[i].cat) >= 0 ? open[i].cat : 'other'; (g[c] = g[c] || []).push(open[i]); }
    if (open.length) {
      h += '<div class="fm-list">';
      for (c = 0; c < CATS.length; c++) {
        if (!g[CATS[c]]) continue;
        h += '<div class="fm-cat" style="--h:' + HUE[CATS[c]] + '"><i class="fm-dot"></i><span>' + esc(t('fam.cat.' + CATS[c])) + '</span><em>' + g[CATS[c]].length + '</em></div>';
        for (i = 0; i < g[CATS[c]].length; i++) h += itemRow(g[CATS[c]][i]);
      }
      h += '</div>';
    } else h += '<div class="fm-empty is-ok">' + esc(t('fam.allDone')) + '</div>';
    if (done.length) {
      h += '<div class="fm-list fm-donebox"><div class="fm-cat"><span>' + esc(t('fam.checked')) + '</span><em>' + done.length + '</em></div>';
      for (i = 0; i < done.length; i++) h += itemRow(done[i]);
      h += '<div class="fm-finish"><button type="button" class="fm-btn primary" data-act="fam.shop.finish">' + IC.check + '<span>' + esc(t('fam.finish')) + '</span></button><small>' + esc(t('fam.finishNote')) + '</small></div></div>';
    }
    return h;
  }

  /* ---------- taken: hulpfuncties ---------- */
  function openTasks() { return tasks().items.filter(function (x) { return !x.done; }); }
  function mineTask(x) { return x.to === me() || x.to === 'all'; }
  function myOpen() { return openTasks().filter(mineTask); }
  function canDone(x) { return x.to === 'all' || x.to === me() || x.by === me() || isAdmin(); }
  function canEdit(x) { return x.by === me() || isAdmin(); }
  function lateCount(list) { var tdn = dn(today()), n = 0; list.forEach(function (x) { if (x.due && dn(x.due) < tdn) n++; }); return n; }
  function dueInfo(due) {
    var diff, label, cls = '';
    if (!due) return null;
    diff = dn(due) - dn(today());
    if (diff < 0) { label = t('fam.late'); cls = ' is-late'; }
    else if (diff === 0) { label = t('fam.today'); cls = ' is-today'; }
    else if (diff === 1) label = t('fam.tomorrow');
    else if (diff < 7) label = dayName(due, false) + ' ' + parseInt(due.slice(8), 10);
    else label = fmt(due, { day: 'numeric', month: 'short' });
    return { label: label, cls: cls };
  }
  function byDue(a, b) { var x = a.due || '9999', y = b.due || '9999'; return x < y ? -1 : (x > y ? 1 : (a.ts || 0) - (b.ts || 0)); }
  function taskRow(x, compact) {
    var di = dueInfo(x.due), sub = x.to === 'all' ? t('fam.forAll') : t('fam.forName', { name: userName(x.to) });
    if (x.by !== x.to) sub += ' \u00b7 ' + t('fam.fromName', { name: userName(x.by) });
    if (x.done) sub = t('fam.doneBy', { name: userName(x.doneBy) });
    return '<div class="fm-row fm-t' + (x.done ? ' is-done' : '') + '">' + checkBtn('fam.task.done', x.id, x.done, x.text, !canDone(x)) +
      '<button type="button" class="fm-tmain" data-act="fam.task.open" data-id="' + esc(x.id) + '"><span class="fm-txt2">' + esc(x.text) + '</span><small>' + esc(sub) + '</small></button>' +
      (di && !x.done ? '<span class="fm-due' + di.cls + '">' + esc(di.label) + '</span>' : '') + ((x.to === 'all' || compact) ? '' : av(x.to, 'fm-av-s')) + '</div>';
  }
  function filterTasks(list) {
    var m = me();
    if (F.who) return list.filter(function (x) { return x.to === F.who; });
    if (F.ttab === 'mine') return list.filter(mineTask);
    if (F.ttab === 'by') return list.filter(function (x) { return x.by === m; });
    return list;
  }
  function groupTasks(list) {
    var tdn = dn(today()), wkEnd = dn(F.d.week) + 6, g = { late: [], today: [], week: [], later: [], none: [] };
    list.forEach(function (x) {
      var n;
      if (!x.due) { g.none.push(x); return; }
      n = dn(x.due);
      if (n < tdn) g.late.push(x); else if (n === tdn) g.today.push(x); else if (n <= wkEnd) g.week.push(x); else g.later.push(x);
    });
    return g;
  }
  function htmlWho() {
    var mem = (F.d.members || []), h = '<div class="wk-who" role="group" aria-label="' + esc(t('wk.who.aria')) + '">', i, n, u, all = openTasks();
    for (i = 0; i < mem.length; i++) {
      u = mem[i]; n = all.filter(function (x) { return x.to === u; }).length;
      h += '<button type="button" class="wk-wp' + (F.who === u ? ' on' : '') + '" data-act="wk.who" data-u="' + esc(u) + '" aria-pressed="' + (F.who === u) + '">' + av(u, 'fm-av-s') + '<span>' + esc(u === me() ? t('common.you') : userName(u)) + '</span><em>' + n + '</em></button>';
    }
    return h + '</div>';
  }
  function htmlTTabs() {
    var all = openTasks(), n = { mine: all.filter(mineTask).length, by: all.filter(function (x) { return x.by === me(); }).length, all: all.length }, h = '', k, ks = ['mine', 'by', 'all'];
    for (k = 0; k < ks.length; k++) h += '<button type="button" role="tab" aria-selected="' + (!F.who && F.ttab === ks[k]) + '" class="fm-tab' + (!F.who && F.ttab === ks[k] ? ' on' : '') + '" data-act="fam.tab" data-v="' + ks[k] + '">' + esc(t('fam.tab.' + ks[k])) + (n[ks[k]] ? ' <em>' + n[ks[k]] + '</em>' : '') + '</button>';
    return h;
  }
  function htmlTasks() {
    var open = filterTasks(openTasks()), done = filterTasks(tasks().items.filter(function (x) { return x.done; })).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); }), h = '', i, g, keys = ['late', 'today', 'week', 'later', 'none'], k;
    if (!open.length && !done.length) return '<div class="fm-empty">' + esc(F.who ? t('wk.who.none', { name: userName(F.who) }) : t('fam.tasksEmpty.' + F.ttab)) + '</div>';
    if (open.length) {
      g = groupTasks(open);
      for (k = 0; k < keys.length; k++) {
        if (!g[keys[k]].length) continue;
        g[keys[k]].sort(byDue);
        h += '<div class="fm-list wk-grp' + (keys[k] === 'late' ? ' is-late' : '') + '"><div class="fm-cat"><span>' + esc(t('wk.g.' + keys[k])) + '</span><em>' + g[keys[k]].length + '</em></div>';
        for (i = 0; i < g[keys[k]].length; i++) h += taskRow(g[keys[k]][i]);
        h += '</div>';
      }
    } else h += '<div class="fm-empty is-ok">' + esc(t('fam.tasksAllDone')) + '</div>';
    if (done.length) { h += '<div class="fm-list fm-donebox"><div class="fm-cat"><span>' + esc(t('fam.tasksDone')) + '</span><em>' + done.length + '</em></div>'; for (i = 0; i < done.length; i++) h += taskRow(done[i]); h += '</div>'; }
    return h;
  }

  /* ---------- terugblik: hulpfuncties ---------- */
  function histWeeks() {
    var m = menu(), arr = [], wk, i, n;
    for (wk in m.weeks) if (m.weeks.hasOwnProperty(wk) && wk < F.d.week) { n = 0; for (i = 0; i < 7; i++) if (m.weeks[wk].days[i] && m.weeks[wk].days[i].dish) n++; if (n) arr.push({ wk: wk, n: n }); }
    arr.sort(function (a, b) { return a.wk < b.wk ? 1 : (a.wk > b.wk ? -1 : 0); });
    return arr.slice(0, 26);
  }
  function favorites() {
    var days = dishDays(), map = {}, arr = [], i, k, tdn = dn(today());
    for (i = 0; i < days.length; i++) { if (days[i].n > tdn) continue; if (!map[days[i].k]) map[days[i].k] = { t: days[i].t, n: 0 }; map[days[i].k].n++; }   /* alleen wat al gegeten is (tot en met vandaag), niet wat nog gepland staat */
    for (k in map) if (map.hasOwnProperty(k) && map[k].n >= 2) arr.push(map[k]);
    arr.sort(function (a, b) { return (b.n - a.n) || (a.t < b.t ? -1 : 1); });
    return arr.slice(0, 6);
  }
  function acc(k, title, n, inner) {
    var on = !!F.open[k];
    return '<div class="fm-acc' + (on ? ' on' : '') + '"><button type="button" class="fm-acch" data-act="fam.hist.toggle" data-k="' + esc(k) + '" aria-expanded="' + on + '"><span class="fm-acct"><b>' + esc(title) + '</b>' + (n != null ? '<small>' + esc(n) + '</small>' : '') + '</span>' + IC.down + '</button>' + (on ? '<div class="fm-accb">' + inner + '</div>' : '') + '</div>';
  }
  function htmlHTabs() {
    var ks = ['menu', 'shop', 'tasks'], names = { menu: 'fam.sn.menu', shop: 'fam.shop', tasks: 'fam.tasks' }, h = '', k;
    for (k = 0; k < ks.length; k++) h += '<button type="button" role="tab" aria-selected="' + (F.htab === ks[k]) + '" class="fm-tab' + (F.htab === ks[k] ? ' on' : '') + '" data-act="fam.htab" data-v="' + ks[k] + '">' + esc(t(names[ks[k]])) + '</button>';
    return h;
  }
  function htmlHist() {
    var h = '', i, j, w, d, key, trips, arch, fav, hw;
    if (F.htab === 'menu') {
      fav = favorites(); hw = histWeeks();
      if (fav.length) {
        h += '<div class="fm-quick"><small>' + esc(t('wk.fav')) + '</small><div class="fm-chips">';
        for (i = 0; i < fav.length; i++) h += '<button type="button" class="fm-chip" data-act="fam.hist.idea" data-t="' + esc(fav[i].t) + '">' + IC.plus + '<span>' + esc(fav[i].t) + '</span><b>' + fav[i].n + 'x</b></button>';
        h += '</div></div>';
      }
      if (!hw.length) return h + '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>';
      for (i = 0; i < hw.length; i++) {
        w = hw[i]; h += acc('m:' + w.wk, range(w.wk), plural(w.n, 'fam.dishes'), (function (wk) {
          var s = '<div class="fm-list in">';
          for (j = 0; j < 7; j++) { d = dayObj(wk, j); if (!d.dish) continue; key = iso(dn(wk) + j); s += '<div class="fm-row fm-hrow"><span class="fm-hd">' + esc(dayName(key, false)) + '</span><span class="fm-txt3">' + esc(d.dish) + '</span><button type="button" class="fm-mini" data-act="fam.hist.idea" data-t="' + esc(d.dish) + '">' + IC.redo + '<span>' + esc(t('fam.again')) + '</span></button></div>'; }
          return s + '</div>';
        })(w.wk));
      }
      return h;
    }
    if (F.htab === 'shop') {
      trips = shop().trips;
      if (!trips.length) return '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>';
      for (i = 0; i < trips.length; i++) {
        h += acc('s:' + trips[i].wk, range(trips[i].wk), plural(trips[i].items.length, 'fam.itemsN'), (function (tr) {
          var s = '<div class="fm-list in">', q;
          for (q = 0; q < tr.items.length; q++) s += '<div class="fm-row fm-hrow"><span class="fm-txt3">' + esc(tr.items[q].text) + '</span><button type="button" class="fm-mini" data-act="fam.hist.shop" data-t="' + esc(tr.items[q].text) + '">' + IC.plus + '<span>' + esc(t('fam.back')) + '</span></button></div>';
          return s + '</div><div class="fm-finish"><button type="button" class="fm-btn ghost" data-act="fam.hist.shopall" data-wk="' + esc(tr.wk) + '">' + esc(t('fam.backAll')) + '</button></div>';
        })(trips[i]));
      }
      return h;
    }
    arch = tasks().archive;
    if (!arch.length) return '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>';
    h = '<div class="fm-list">';
    for (i = 0; i < arch.length; i++) h += '<div class="fm-row fm-hrow"><span class="fm-txt3">' + esc(arch[i].text) + '<small>' + esc(userName(arch[i].doneBy) + ' \u00b7 ' + fmtMs(arch[i].doneAt, { day: 'numeric', month: 'short' })) + '</small></span></div>';
    return h + '</div>';
  }

  /* ---------- menu-tab: tekenen ---------- */
  function htmlWeekNav() {
    var wk = weekKey(F.off), end = iso(dn(wk) + 6), o = { day: 'numeric', month: 'short' };
    var rel = F.off === 0 ? t('fam.thisWeek') : (F.off === 1 ? t('fam.nextWeek') : t('fam.inWeeks', { n: F.off }));
    return '<div class="fm-wk"><button type="button" class="fm-nav" data-act="fam.week.prev" aria-label="' + esc(t('fam.prevWeek')) + '"' + (F.off <= 0 ? ' disabled' : '') + '>' + IC.prev + '</button>' +
      '<div class="fm-wk-t"><b>' + esc(fmt(wk, o) + ' \u2013 ' + fmt(end, o)) + '</b><small>' + esc(rel + ' \u00b7 ' + t('fam.filled', { n: filledDays(wk) })) + '</small></div>' +
      '<button type="button" class="fm-nav" data-act="fam.week.next" aria-label="' + esc(t('fam.nextWeekA')) + '"' + (F.off >= 8 ? ' disabled' : '') + '>' + IC.next + '</button></div>';
  }
  function htmlDays() {
    var wk = weekKey(F.off), h = '', i, day, key, isToday, isPast, tdn = dn(today()), plan = canPlan(), sub, label;
    for (i = 0; i < 7; i++) {
      day = dayObj(wk, i); key = iso(dn(wk) + i); isToday = key === today(); isPast = dn(key) < tdn;
      sub = ideaLine(day);
      label = (day.dish ? '<span class="fm-dish">' + esc(day.dish) + '</span>' : '<span class="fm-dish is-empty">' + esc(t(isPast ? 'fam.pastNone' : (plan ? 'fam.tapFill' : 'fam.notYet'))) + '</span>') + (sub ? '<span class="fm-sub2">' + esc(sub) + '</span>' : '');
      h += '<div class="fm-day' + (isToday ? ' is-today' : '') + (isPast ? ' is-past' : '') + '" data-d="' + i + '">' +
        '<div class="fm-dt"><small>' + esc(dayName(key, false)) + '</small><b>' + parseInt(key.slice(8), 10) + '</b></div>' +
        '<div class="fm-dc">' + (plan && !isPast ? '<button type="button" class="fm-main" data-act="fam.day" data-d="' + i + '" aria-label="' + esc(t('fam.edit', { day: dayName(key, true) })) + '">' + label + '</button>' : '<div class="fm-main">' + label + '</div>') +
        '<div class="fm-foot"><div class="fm-who">' + eaters(day) + '</div>' + (isPast ? '' : eatBtn('fam.eat', i, wk, eatState(day))) + '</div></div></div>';
    }
    return h;
  }
  function htmlSmartBar() {
    var wk = weekKey(F.off), n = countEmpty(wk);
    if (!canPlan() || !n) return '';
    return '<button type="button" class="wk-smart" data-act="wk.suggest">' + IC.spark + '<span><b>' + esc(t('wk.smart.title')) + '</b><small>' + esc(plural(n, 'wk.smart.sub')) + '</small></span>' + IC.next + '</button>';
  }
  function htmlIdeas() {
    var list = sortedIdeas(), h = '', i, it, pl, le, me_ = me(), sub, on, show = F.open.ideas ? list.length : 8, plan = canPlan();
    if (!list.length) return '<div class="fm-empty">' + esc(t('fam.noIdeas')) + '</div>';
    h = '<div class="fm-list">';
    for (i = 0; i < list.length && i < show; i++) {
      it = list[i]; pl = plannedOf(it); le = pl ? 0 : lastEaten(it.text); on = !!(it.votes && it.votes[me_]);
      sub = userName(it.by);
      if (pl) sub += ' \u00b7 ' + t('fam.onMenu', { day: fmt(iso(dn(pl.wk) + pl.i), { weekday: 'short', day: 'numeric', month: 'short' }) });
      else if (le) sub += ' \u00b7 ' + t(le === 1 ? 'fam.lastWeek' : 'fam.lastWeeks', { n: le });
      h += '<div class="fm-row fm-idea"><button type="button" class="fm-vote' + (on ? ' on' : '') + '" data-act="fam.vote" data-id="' + esc(it.id) + '" aria-pressed="' + on + '" aria-label="' + esc(t('fam.vote')) + '">' + IC.thumb + '<b>' + count(it.votes) + '</b></button>' +
        '<div class="fm-it"><span class="fm-itt">' + esc(it.text) + '</span><small>' + esc(sub) + '</small></div>' +
        (plan ? '<button type="button" class="fm-mini" data-act="fam.plan" data-id="' + esc(it.id) + '">' + esc(t('fam.plan')) + '</button>' : '') +
        ((it.by === me_ || plan || isAdmin()) ? '<button type="button" class="fm-x" data-act="fam.idea.del" data-id="' + esc(it.id) + '" aria-label="' + esc(t('common.delete')) + '">' + IC.x + '</button>' : '') + '</div>';
    }
    h += '</div>';
    if (list.length > 8) h += '<button type="button" class="fm-more" data-act="fam.ideas.all">' + esc(t(F.open.ideas ? 'fam.showLess' : 'fam.showAll', { n: list.length })) + '</button>';
    return h;
  }
  function htmlMTabs() {
    var n = menu().ideas.length, ks = ['week', 'ideas'], h = '', k;
    for (k = 0; k < ks.length; k++) h += '<button type="button" role="tab" aria-selected="' + (F.mtab === ks[k]) + '" class="fm-tab' + (F.mtab === ks[k] ? ' on' : '') + '" data-act="fam.mtab" data-v="' + ks[k] + '">' + esc(t('fam.mt.' + ks[k])) + (ks[k] === 'ideas' && n ? ' <em>' + n + '</em>' : '') + '</button>';
    return h;
  }

  /* ---------- overzicht: tekenen ---------- */
  function tomorrowDish() {
    var d = F.d, wk = d.dow === 6 ? iso(dn(d.week) + 7) : d.week, i = d.dow === 6 ? 0 : d.dow + 1;
    return dayObj(wk, i).dish || '';
  }
  function htmlHero() {
    var d = F.d, day = dayObj(d.week, d.dow), dish = day.dish, sub = ideaLine(day), cta, picks = '', tm = tomorrowDish(), list, i;
    if (dish) cta = eatBtn('fam.eat.today', null, '', eatState(day));
    else if (canPlan()) {
      cta = '<button type="button" class="fm-btn primary fh-cta" data-act="wk.hero.plan">' + esc(t('fam.hub.planIt')) + '</button>';
      list = candidatesFor(dn(d.today), [], kindsAround(d.week, d.dow, null)).slice(0, 3);
      if (list.length) { picks = '<div class="wk-picks"><small>' + IC.spark + '<span>' + esc(t('wk.picks')) + '</span></small><div class="fm-chips">'; for (i = 0; i < list.length; i++) picks += '<button type="button" class="fm-chip" data-act="wk.hero.pick" data-i="' + i + '"><span>' + esc(list[i].text) + '</span>' + (list[i].votes ? '<b>' + list[i].votes + '</b>' : '') + '</button>'; picks += '</div></div>'; }
    } else cta = '<button type="button" class="fm-btn fh-cta" data-act="fam.go" data-sub="menu" data-mtab="ideas">' + esc(t('fam.hub.suggest')) + '</button>';
    return '<div class="wk-hero' + (dish ? '' : ' is-empty') + '"><div class="wk-hero-top"><small>' + esc(t('fam.hub.tonight')) + '</small><span>' + esc(dayName(d.today, true) + ' ' + parseInt(d.today.slice(8), 10) + ' ' + fmt(d.today, { month: 'long' })) + '</span></div>' +
      (dish ? '<h2 class="fh-dish">' + esc(dish) + '</h2>' + (sub ? '<p class="fh-sub">' + esc(sub) + '</p>' : '') : '<h2 class="fh-dish is-empty">' + esc(t('fam.hub.none')) + '</h2>') +
      '<div class="fm-foot fh-foot"><div class="fm-who">' + (dish ? eaters(day) : '') + '</div>' + cta + '</div>' + picks +
      (tm ? '<p class="wk-next">' + esc(t('wk.tomorrow')) + ' <b>' + esc(tm) + '</b></p>' : '') + '</div>';
  }
  function htmlAttn() {
    var list = attention(), h, i, a;
    if (!list.length) return '';
    h = '<div class="wk-attn" role="list" aria-label="' + esc(t('wk.a.title')) + '">';
    for (i = 0; i < list.length; i++) {
      a = list[i];
      h += '<button type="button" class="wk-ai' + (a.warn ? ' is-warn' : '') + '" role="listitem" data-act="' + a.act + '"' + (a.sub ? ' data-sub="' + a.sub + '"' : '') + (a.mtab ? ' data-mtab="' + a.mtab + '"' : '') + (a.off ? ' data-off="' + a.off + '"' : '') + '><span class="wk-ai-i">' + a.ic + '</span><span class="wk-ai-t">' + esc(a.txt) + '</span>' + IC.next + '</button>';
    }
    return h + '</div>';
  }
  function cardHead(tab, icon, title, meta, extra) {
    return '<div class="wk-ch"><a class="wk-ch-l" href="' + tabUrl(tab) + '"><span class="wk-ch-i">' + icon + '</span><span class="wk-ch-t"><b>' + esc(title) + '</b>' + (meta ? '<small>' + esc(meta) + '</small>' : '') + '</span></a>' + (extra || '') + '<a class="wk-ch-n" href="' + tabUrl(tab) + '" aria-label="' + esc(title) + '">' + IC.next + '</a></div>';
  }
  function htmlMenuCard() {
    var d = F.d, tdn = dn(d.today), plan = canPlan(), h = '', i, key, day, isPast, st, label;
    for (i = 0; i < 7; i++) {
      key = iso(dn(d.week) + i); day = dayObj(d.week, i); isPast = dn(key) < tdn; st = eatState(day);
      label = dayName(key, true) + ' ' + parseInt(key.slice(8), 10);
      h += '<div class="wk-mr' + (key === d.today ? ' is-today' : '') + (isPast ? ' is-past' : '') + '"><div class="wk-md"><small>' + esc(dayName(key, false)) + '</small><b>' + parseInt(key.slice(8), 10) + '</b></div>' +
        (plan && !isPast ? '<button type="button" class="wk-mt" data-act="wk.mday" data-d="' + i + '" aria-label="' + esc(t('fam.edit', { day: dayName(key, true) })) + '">' : '<div class="wk-mt">') +
        '<span class="wk-dish' + (day.dish ? '' : ' is-empty') + '">' + esc(day.dish || t(isPast ? 'fam.pastNone' : (plan ? 'wk.mtap' : 'fam.notYet'))) + '</span>' + (count(day.eat) ? '<span class="wk-mw">' + eaters(day) + '</span>' : '') +
        (plan && !isPast ? '</button>' : '</div>') + (isPast ? '' : eatDot(i, d.week, st, label)) + '</div>';
    }
    return h;
  }
  function htmlShopCardList() {
    var open = openShop(), h = '', i, n = Math.min(open.length, 5);
    if (!open.length) return '<div class="fm-empty is-ok wk-sm">' + esc(shop().items.length ? t('fam.allDone') : t('fam.shopEmpty')) + '</div>';
    h = '<div class="fm-list wk-sm">';
    for (i = 0; i < n; i++) h += itemRow(open[i]);
    h += '</div>';
    if (open.length > n) h += '<a class="fm-more" href="' + tabUrl('shop') + '">' + esc(t('wk.more', { n: open.length - n })) + '</a>';
    return h;
  }
  function htmlTaskCardList() {
    var list = myOpen().sort(byDue), h = '', i, n = Math.min(list.length, 4);
    if (!list.length) return '<div class="fm-empty is-ok wk-sm">' + esc(t('fam.tasksEmpty.mine')) + '</div>';
    h = '<div class="fm-list wk-sm">';
    for (i = 0; i < n; i++) h += taskRow(list[i], true);
    h += '</div>';
    if (list.length > n) h += '<a class="fm-more" href="' + tabUrl('tasks') + '">' + esc(t('wk.more', { n: list.length - n })) + '</a>';
    return h;
  }

  /* ---------- de tabbalk ---------- */
  function htmlTabs() {
    var cnt = { shop: openShop().length, tasks: myOpen().length }, late = lateCount(myOpen()), h = '', i, k;
    for (i = 0; i < TABS.length; i++) {
      k = TABS[i];
      h += '<a class="wk-tab' + (F.tab === k ? ' on' : '') + '" href="' + tabUrl(k) + '" role="tab" aria-selected="' + (F.tab === k) + '"' + (F.tab === k ? ' aria-current="page"' : '') + '>' + esc(t(TTL[k])) +
        (cnt[k] ? '<em' + (k === 'tasks' && late ? ' class="is-warn"' : '') + '>' + cnt[k] + '</em>' : '') + '</a>';
    }
    return h;
  }

  /* ---------- de pagina opbouwen en verversen ---------- */
  var SKEL = {
    home: function () {
      return '<div class="wk-grid"><div class="wk-col"><div id="wk-attn"></div><div id="wk-hero"></div>' +
        '<section class="wk-card" id="wk-cm"><div id="wk-cm-h"></div><div class="wk-mlist" id="wk-cm-l"></div></section></div>' +
        '<div class="wk-col"><section class="wk-card" id="wk-cs"><div id="wk-cs-h"></div>' +
        '<form class="fm-add wk-form" data-kind="shop" autocomplete="off"><input class="fm-input" name="t" maxlength="200" enterkeyhint="send" placeholder="' + esc(t('fam.shopPh')) + '" aria-label="' + esc(t('fam.shopPh')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('fam.add')) + '">' + IC.plus + '</button></form>' +
        '<div id="wk-cs-l"></div></section>' +
        '<section class="wk-card" id="wk-ct"><div id="wk-ct-h"></div><div id="wk-ct-l"></div><div class="wk-who-row" id="wk-ct-w"></div>' +
        '<button type="button" class="fm-btn wk-newt" data-act="fam.task.new">' + IC.plus + '<span>' + esc(t('fam.newTaskT')) + '</span></button></section></div></div>';
    },
    menu: function () {
      return '<div class="fm-seg" id="wk-mtabs" role="tablist"></div>' +
        '<div id="fm-pw"><div id="wk-smart"></div><div id="fm-wk"></div><div id="fm-days" class="fm-days"></div><button type="button" class="fm-more" id="fm-now" data-act="fam.week.now" hidden>' + esc(t('fam.thisWeek')) + '</button></div>' +
        '<div id="fm-pi" hidden><p class="fm-note">' + esc(t('fam.ideasNote')) + '</p>' +
        '<form class="fm-add wk-form" data-kind="idea" autocomplete="off"><input class="fm-input" name="t" maxlength="60" enterkeyhint="send" placeholder="' + esc(t('fam.ideaPh')) + '" aria-label="' + esc(t('fam.ideaPh')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('fam.add')) + '">' + IC.plus + '</button></form>' +
        '<div id="fm-ideas"></div></div>';
    },
    shop: function () {
      return '<div class="fm-ph"><div class="fm-pht"><b id="fm-shop-h"></b><small id="fm-shop-note"></small></div><div class="fm-pha"><button type="button" class="h-link" id="fm-store" data-act="wk.store"></button><button type="button" class="h-link" id="fm-shop-edit" data-act="fam.shop.edit"></button></div></div>' +
        '<div id="wk-shop-bar"></div>' +
        '<form class="fm-add wk-form" data-kind="shop" autocomplete="off"><input class="fm-input" name="t" maxlength="200" enterkeyhint="send" placeholder="' + esc(t('fam.shopPh')) + '" aria-label="' + esc(t('fam.shopPh')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('fam.add')) + '">' + IC.plus + '</button></form>' +
        '<div id="fm-quick"></div><div id="wk-ings"></div><div id="fm-shoplist"></div>';
    },
    tasks: function () {
      return '<button type="button" class="fm-btn primary fm-newtask" data-act="fam.task.new">' + IC.plus + '<span>' + esc(t('fam.newTaskT')) + '</span></button><div id="wk-who"></div><div class="fm-seg" id="fm-tabs" role="tablist"></div><div id="fm-tasklist"></div>';
    },
    hist: function () { return '<div class="fm-seg" id="fm-htabs" role="tablist"></div><div id="fm-histlist"></div>'; }
  };
  var PAINT = {
    home: function () {
      var d = F.d, open = openShop(), done = doneShop(), mine = myOpen(), late = lateCount(mine), nf = filledDays(d.week);
      setHtml(byId('wk-attn'), htmlAttn()); setHtml(byId('wk-hero'), htmlHero());
      setHtml(byId('wk-cm-h'), cardHead('menu', IC.menu, t('wk.t.menu'), t('fam.filled', { n: nf }), canPlan() && countEmpty(d.week) ? '<button type="button" class="wk-sp" data-act="wk.suggest" aria-label="' + esc(t('wk.smart.title')) + '">' + IC.spark + '</button>' : ''));
      setHtml(byId('wk-cm-l'), htmlMenuCard());
      setHtml(byId('wk-cs-h'), cardHead('shop', IC.cart, t('wk.t.shop'), open.length || done.length ? t('wk.shop.meta', { a: open.length, b: done.length }) : t('fam.tile.shopEmpty')) + progress(done.length, done.length + open.length));
      setHtml(byId('wk-cs-l'), htmlShopCardList());
      setHtml(byId('wk-ct-h'), cardHead('tasks', IC.tasks, t('wk.t.tasks'), mine.length ? (late ? t('wk.task.meta.late', { a: mine.length, b: late }) : t('wk.task.meta', { a: mine.length })) : t('fam.tasksEmpty.mine')));
      setHtml(byId('wk-ct-l'), htmlTaskCardList());
      setHtml(byId('wk-ct-w'), openTasks().length ? htmlWho() : '');
    },
    menu: function () {
      setHtml(byId('wk-mtabs'), htmlMTabs()); byId('fm-pw').hidden = F.mtab !== 'week'; byId('fm-pi').hidden = F.mtab !== 'ideas';
      setHtml(byId('wk-smart'), htmlSmartBar()); setHtml(byId('fm-wk'), htmlWeekNav()); setHtml(byId('fm-days'), htmlDays()); byId('fm-now').hidden = F.off === 0;
      setHtml(byId('fm-ideas'), htmlIdeas());
    },
    shop: function () {
      var open = openShop(), done = doneShop();
      byId('fm-shop-h').textContent = open.length ? t('fam.tile.shopSub', { n: open.length }) : t('fam.tile.shopEmpty');
      byId('fm-shop-note').textContent = sundayNote();
      byId('fm-shop-edit').textContent = t(F.edit ? 'fam.editDone' : 'fam.editList');
      byId('fm-store').textContent = t(F.store ? 'wk.store.off' : 'wk.store.on');
      byId('fm-shop-edit').hidden = F.store;
      byId('wk-body').classList.toggle('is-store', F.store);
      setHtml(byId('wk-shop-bar'), (done.length + open.length) ? '<div class="wk-sb"><span>' + esc(t('wk.shop.bar', { a: done.length, b: done.length + open.length })) + '</span>' + progress(done.length, done.length + open.length) + '</div>' : '');
      setHtml(byId('fm-quick'), F.store ? '' : htmlQuick()); setHtml(byId('wk-ings'), F.store ? '' : htmlForMenu()); setHtml(byId('fm-shoplist'), htmlShop());
    },
    tasks: function () {
      setHtml(byId('wk-who'), openTasks().length ? htmlWho() : '');
      setHtml(byId('fm-tabs'), htmlTTabs()); byId('fm-tabs').hidden = !!F.who;
      setHtml(byId('fm-tasklist'), (F.who ? '<div class="wk-filter"><span>' + esc(t('wk.who.of', { name: userName(F.who) })) + '</span><button type="button" class="fm-mini" data-act="wk.who" data-u="' + esc(F.who) + '">' + IC.x + '<span>' + esc(t('wk.who.clear')) + '</span></button></div>' : '') + htmlTasks());
    },
    hist: function () { setHtml(byId('fm-htabs'), htmlHTabs()); setHtml(byId('fm-histlist'), htmlHist()); }
  };
  function paint() {
    var body;
    ownerCheck();
    if (!F.root || !F.d || !F.d.menu) return;
    body = byId('wk-body'); if (!body) return;
    if (F.built !== F.tab) { body.innerHTML = SKEL[F.tab](); body.__h = null; F.built = F.tab; body.classList.remove('is-store'); }
    paintHead(); PAINT[F.tab]();
  }
  /* de tabbalk heeft geen gegevens nodig om te staan (zonder gegevens zonder tellers): zo blijft hij bruikbaar als het laden mislukt */
  function paintTabs() {
    var tb = byId('wk-tabs'), on;
    if (tb && setHtml(tb, htmlTabs())) { on = tb.querySelector('.wk-tab.on'); if (on) tb.scrollLeft = Math.max(0, on.offsetLeft - 20); }
  }
  function paintHead() {
    var sub = byId('wk-sub');
    if (sub) sub.textContent = t('wk.sub', { range: range(F.d.week) });
    paintTabs();
  }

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

  /* ---------- handelingen: navigatie ---------- */
  MAT.act['fam.go'] = function (el) {
    var sub = el.getAttribute('data-sub'), a;
    if (!SLUG.hasOwnProperty(sub) || sub === 'home') return;
    a = el.getAttribute('data-mtab'); if (a === 'week' || a === 'ideas') F.mtab = a;
    a = el.getAttribute('data-off'); if (a !== null && !isNaN(parseInt(a, 10))) F.off = Math.max(0, Math.min(8, parseInt(a, 10)));
    a = el.getAttribute('data-tab'); if (a === 'mine' || a === 'by' || a === 'all') F.ttab = a;
    F.who = ''; MAT.go('week/' + SLUG[sub]);
  };
  MAT.act['fam.retry'] = function () { load(true); };
  MAT.act['fam.mtab'] = function (el) { F.mtab = el.getAttribute('data-v') === 'ideas' ? 'ideas' : 'week'; paint(); };
  MAT.act['fam.htab'] = function (el) { var v = el.getAttribute('data-v'); F.htab = (v === 'shop' || v === 'tasks') ? v : 'menu'; paint(); };
  MAT.act['wk.store'] = function () { F.store = !F.store; if (F.store) F.edit = false; paint(); };
  MAT.act['wk.who'] = function (el) {
    var u = el.getAttribute('data-u');
    F.who = (F.who === u) ? '' : u;
    if (F.tab !== 'tasks') { MAT.go('week/taken'); return; }
    paint();
  };

  /* ---------- handelingen: weekmenu ---------- */
  MAT.act['fam.week.prev'] = function () { if (F.off > 0) { F.off--; paint(); } };
  MAT.act['fam.week.next'] = function () { if (F.off < 8) { F.off++; paint(); } };
  MAT.act['fam.week.now'] = function () { F.off = 0; paint(); };
  function toggleEat(wk, d) {
    var m = me(), cur, next;
    if (!F.d || !(d >= 0 && d <= 6) || !/^\d{4}-\d{2}-\d{2}$/.test(String(wk))) return;
    cur = dayObj(wk, d).eat ? dayObj(wk, d).eat[m] : undefined;
    next = cur === undefined ? 1 : (cur === 1 ? 0 : null);
    act('menu_eat', { week: wk, day: d, eat: next }, function () { var day = ensureDay(wk, d); if (next === null) delete day.eat[m]; else day.eat[m] = next; });
  }
  MAT.act['fam.eat'] = function (el) { if (F.d) toggleEat(el.getAttribute('data-wk') || weekKey(F.off), parseInt(el.getAttribute('data-d'), 10)); };
  MAT.act['wk.eat'] = function (el) { if (F.d) toggleEat(el.getAttribute('data-wk'), parseInt(el.getAttribute('data-d'), 10)); };
  MAT.act['fam.eat.today'] = function () { if (F.d) toggleEat(F.d.week, F.d.dow); };
  MAT.act['fam.vote'] = function (el) {
    var id = el.getAttribute('data-id'), idea = null, i, m = me(), on;
    for (i = 0; i < menu().ideas.length; i++) if (menu().ideas[i].id === id) idea = menu().ideas[i];
    if (!idea) return;
    on = !(idea.votes && idea.votes[m]);
    act('idea_vote', { id: id, on: on ? 1 : 0 }, function () { idea.votes = idea.votes || {}; if (on) idea.votes[m] = 1; else delete idea.votes[m]; });
  };
  MAT.act['fam.idea.del'] = function (el) { act('idea_del', { id: el.getAttribute('data-id') }, null); };
  MAT.act['fam.ideas.all'] = function () { F.open.ideas = !F.open.ideas; paint(); };
  function addIdea(text) { return act('idea_add', { text: text }, null).then(function (r) { if (r && r.dup) MAT.ui.toast(t('fam.ideaDup')); return r; }); }
  /* een dag van het menu invullen (alleen de menu-invuller) */
  function daySheet(wk, d) {
    var key, cur, list, ofn, sh, inp, h, smart;
    if (!F.d || !canPlan() || !(d >= 0 && d <= 6)) return;
    key = iso(dn(wk) + d); cur = dayObj(wk, d).dish || '';
    list = sortedIdeas().slice(0, 6); ofn = often(wk); smart = cur ? [] : candidatesFor(dn(key), [], kindsAround(wk, d, null)).slice(0, 4);
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(dayName(key, true) + ' ' + parseInt(key.slice(8), 10) + ' ' + fmt(key, { month: 'long' })) + '</h2>' +
      '<input class="fm-input" id="fd-in" maxlength="60" value="' + esc(cur) + '" placeholder="' + esc(t('fam.dishPh')) + '" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('fam.dishPh')) + '">';
    if (smart.length) { h += '<p class="fm-lab">' + esc(t('wk.picks')) + '</p><div class="fm-chips">'; smart.forEach(function (c, i) { h += '<button type="button" class="fm-chip" data-smart="' + i + '"><span>' + esc(c.text) + '</span>' + (c.votes ? '<b>' + c.votes + '</b>' : '') + '</button>'; }); h += '</div>'; }
    if (list.length) { h += '<p class="fm-lab">' + esc(t('fam.fromIdeas')) + '</p><div class="fm-chips">'; list.forEach(function (it) { h += '<button type="button" class="fm-chip" data-idea="' + esc(it.id) + '"><span>' + esc(it.text) + '</span><b>' + count(it.votes) + '</b></button>'; }); h += '</div>'; }
    if (ofn.length) { h += '<p class="fm-lab">' + esc(t('fam.oftenEaten')) + '</p><div class="fm-chips">'; ofn.forEach(function (it) { h += '<button type="button" class="fm-chip" data-dish="' + esc(it.t) + '"><span>' + esc(it.t) + '</span></button>'; }); h += '</div>'; }
    h += '<div class="fm-btns"><button type="button" class="fm-btn primary" id="fd-save">' + esc(t('adm.save')) + '</button>' + (cur ? '<button type="button" class="fm-btn ghost danger" id="fd-clear">' + esc(t('fam.clearDay')) + '</button>' : '') + '</div></div>';
    sh = MAT.ui.sheet(h); inp = sh.querySelector('#fd-in');
    function save(dish) { MAT.ui.closeSheet(true); act('menu_set', { week: wk, day: d, dish: dish }, null); }
    sh.querySelector('#fd-save').addEventListener('click', function () { save(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(inp.value); } });
    if (sh.querySelector('#fd-clear')) sh.querySelector('#fd-clear').addEventListener('click', function () { save(''); });
    [].forEach.call(sh.querySelectorAll('[data-dish]'), function (b) { b.addEventListener('click', function () { inp.value = b.getAttribute('data-dish'); inp.focus(); }); });
    [].forEach.call(sh.querySelectorAll('[data-idea]'), function (b) { b.addEventListener('click', function () { MAT.ui.closeSheet(true); act('menu_set', { week: wk, day: d, idea: b.getAttribute('data-idea') }, null); }); });
    [].forEach.call(sh.querySelectorAll('[data-smart]'), function (b) { b.addEventListener('click', function () { var c = smart[parseInt(b.getAttribute('data-smart'), 10)]; if (!c) return; MAT.ui.closeSheet(true); act('menu_set', c.idea ? { week: wk, day: d, idea: c.idea } : { week: wk, day: d, dish: c.text }, null); }); });
  }
  MAT.act['fam.day'] = function (el) { if (F.d) daySheet(weekKey(F.off), parseInt(el.getAttribute('data-d'), 10)); };
  MAT.act['wk.hero.plan'] = function () { if (F.d) daySheet(F.d.week, F.d.dow); };
  MAT.act['wk.hero.pick'] = function (el) {
    var i = parseInt(el.getAttribute('data-i'), 10), c;
    if (!F.d || !canPlan()) return;
    c = candidatesFor(dn(F.d.today), [], kindsAround(F.d.week, F.d.dow, null))[i];
    if (c) act('menu_set', c.idea ? { week: F.d.week, day: F.d.dow, idea: c.idea } : { week: F.d.week, day: F.d.dow, dish: c.text }, null);
  };
  /* een idee op een dag zetten: elke dag van vandaag tot en met het einde van volgende week */
  MAT.act['fam.plan'] = function (el) {
    var id = el.getAttribute('data-id'), idea = null, i, w, wks, tdn, h, sh, key, day;
    if (!F.d || !canPlan()) return;
    for (i = 0; i < menu().ideas.length; i++) if (menu().ideas[i].id === id) idea = menu().ideas[i];
    if (!idea) return;
    wks = [F.d.week, iso(dn(F.d.week) + 7)]; tdn = dn(today());
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t('fam.planTitle', { name: idea.text })) + '</h2><p class="sheet-text">' + esc(t('fam.planText')) + '</p>';
    for (w = 0; w < 2; w++) {
      h += '<p class="fm-lab">' + esc(t(w === 0 ? 'fam.thisWeek' : 'fam.nextWeek') + ' \u00b7 ' + range(wks[w])) + '</p><div class="fm-list in">';
      for (i = 0; i < 7; i++) {
        key = iso(dn(wks[w]) + i); if (dn(key) < tdn) continue; day = dayObj(wks[w], i);
        h += '<button type="button" class="fm-row fm-pick" data-wk="' + wks[w] + '" data-d="' + i + '"><span class="fm-hd">' + esc(dayName(key, false) + ' ' + parseInt(key.slice(8), 10)) + '</span><span class="fm-txt3">' + (day.dish ? esc(day.dish) + '<small>' + esc(t('fam.replaced')) + '</small>' : '<small>' + esc(t('fam.free')) + '</small>') + '</span></button>';
      }
      h += '</div>';
    }
    h += '<button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>';
    sh = MAT.ui.sheet(h);
    [].forEach.call(sh.querySelectorAll('.fm-pick'), function (b) { b.addEventListener('click', function () { MAT.ui.closeSheet(true); act('menu_set', { week: b.getAttribute('data-wk'), day: parseInt(b.getAttribute('data-d'), 10), idea: id }, null); }); });
  };
  /* slim invullen: een voorstel voor alle lege dagen van de getoonde week; per dag te wijzigen of uit te zetten */
  MAT.act['wk.suggest'] = function () {
    var wk = F.tab === 'menu' ? weekKey(F.off) : F.d.week, rows, sh;
    if (!F.d || !canPlan()) return;
    rows = proposeWeek(wk);
    if (!rows.length) { MAT.ui.toast(t('wk.smart.none')); return; }
    sh = MAT.ui.sheet('<div class="fm-sh" id="ws-sh"></div>');
    function why(c) { return c.src === 'votes' ? plural(c.votes, 'wk.why.votes') : (c.src === 'idea' ? t('wk.why.idea', { name: userName(c.by) }) : t('wk.why.often', { n: c.n })); }
    function draw() {
      var h = '<h2 class="sheet-title">' + esc(t('wk.smart.title')) + '</h2><p class="sheet-text">' + esc(t('wk.smart.text', { week: range(wk) })) + '</p><div class="fm-list in">', i, r, n = 0;
      for (i = 0; i < rows.length; i++) {
        r = rows[i];
        if (r.none) { h += '<div class="fm-row fm-hrow"><span class="fm-hd">' + esc(dayName(r.key, false) + ' ' + parseInt(r.key.slice(8), 10)) + '</span><span class="fm-txt3"><small>' + esc(t('wk.smart.nocand')) + '</small></span></div>'; continue; }
        if (r.on !== false) n++;
        h += '<div class="fm-row ws-row"><label class="ws-ck"><input type="checkbox" data-ws="' + i + '"' + (r.on === false ? '' : ' checked') + ' aria-label="' + esc(dayName(r.key, true)) + '"><i>' + IC.check + '</i></label><span class="fm-hd">' + esc(dayName(r.key, false) + ' ' + parseInt(r.key.slice(8), 10)) + '</span><span class="fm-txt3">' + esc(r.c.text) + '<small>' + esc(why(r.c)) + '</small></span><button type="button" class="fm-mini" data-ws-alt="' + i + '" aria-label="' + esc(t('wk.smart.other')) + '">' + IC.redo + '</button></div>';
      }
      h += '</div><div class="fm-btns"><button type="button" class="fm-btn primary" id="ws-go"' + (n ? '' : ' disabled') + '>' + esc(plural(n, 'wk.smart.set')) + '</button><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>';
      sh.querySelector('#ws-sh').innerHTML = h;
    }
    draw();
    sh.addEventListener('change', function (e) { var cb = e.target, i = cb && cb.getAttribute ? cb.getAttribute('data-ws') : null; if (i === null) return; rows[+i].on = cb.checked; draw(); });
    sh.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ws-alt]') : null, go = e.target.closest ? e.target.closest('#ws-go') : null, i, r, extra, list, next, k, cur;
      if (b) {
        i = +b.getAttribute('data-ws-alt'); r = rows[i]; extra = [];
        for (k = 0; k < rows.length; k++) if (k !== i && rows[k].c && rows[k].on !== false) extra.push({ n: dn(rows[k].key), k: rows[k].c.k, t: rows[k].c.text });
        list = candidatesFor(dn(r.key), extra, []); cur = r.c.k;
        for (k = 0; k < list.length; k++) if (list[k].k === cur) { next = list[(k + 1) % list.length]; break; }
        if (!next) next = list[0];
        if (next && next.k !== cur) { r.c = next; draw(); }
        return;
      }
      if (go) {
        var todo = rows.filter(function (x) { return x.c && x.on !== false; });
        MAT.ui.closeSheet(true);
        todo.reduce(function (p, x) { return p.then(function () { return act('menu_set', x.c.idea ? { week: wk, day: x.i, idea: x.c.idea } : { week: wk, day: x.i, dish: x.c.text }, null); }); }, Promise.resolve()).then(function () { MAT.ui.toast(plural(todo.length, 'wk.smart.done')); });
      }
    });
  };

  /* ---------- handelingen: boodschappen ---------- */
  function addShop(text) {
    return act('shop_add', { text: text }, null).then(function (r) {
      if (r && r.dups && r.dups.length) MAT.ui.toast(r.added ? t('fam.someDup', { n: r.dups.length }) : t('fam.alreadyOn', { name: r.dups[0] }));
      return r;
    });
  }
  MAT.act['fam.shop.quick'] = function (el) { addShop(el.getAttribute('data-t')); };
  MAT.act['wk.ing.all'] = function (el) {
    var list = shopIdeas(), x = list[parseInt(el.getAttribute('data-i'), 10)];
    if (x) addShop(x.items.map(cap).join('\n'));
  };
  MAT.act['fam.shop.check'] = function (el) {
    var id = el.getAttribute('data-id'), it = null, i, m = me(), on;
    for (i = 0; i < shop().items.length; i++) if (shop().items[i].id === id) it = shop().items[i];
    if (!it) return;
    on = !it.done;
    act('shop_check', { id: id, done: on ? 1 : 0 }, function () { it.done = on; it.doneBy = on ? m : ''; it.doneAt = on ? Date.now() : 0; it.wk = on ? F.d.week : ''; });
  };
  MAT.act['fam.shop.del'] = function (el) { act('shop_del', { id: el.getAttribute('data-id') }, null); };
  MAT.act['fam.shop.edit'] = function () { F.edit = !F.edit; paint(); };
  MAT.act['fam.shop.finish'] = function () { act('shop_finish', {}, null).then(function (r) { if (r) MAT.ui.toast(t('fam.finished')); }); };

  /* ---------- handelingen: snel toevoegen ---------- */
  MAT.act['fam.q.task'] = function () { if (F.d) taskSheet(null); };

  /* ---------- handelingen: taken ---------- */
  MAT.act['fam.tab'] = function (el) { var v = el.getAttribute('data-v'); F.who = ''; F.ttab = (v === 'by' || v === 'all') ? v : 'mine'; paint(); };
  MAT.act['fam.task.done'] = function (el) {
    var id = el.getAttribute('data-id'), it = null, i, m = me(), on;
    for (i = 0; i < tasks().items.length; i++) if (tasks().items[i].id === id) it = tasks().items[i];
    if (!it || !canDone(it)) return;
    on = !it.done;
    act('task_done', { id: id, done: on ? 1 : 0 }, function () { it.done = on; it.doneBy = on ? m : ''; it.doneAt = on ? Date.now() : 0; it.wk = on ? F.d.week : ''; });
  };
  function dueChips(cur) {
    var tdn = dn(today()), dow = F.d.dow, sat = tdn + ((6 - dow + 7) % 7), opts = [['', t('fam.noDue')], [iso(tdn), t('fam.today')], [iso(tdn + 1), t('fam.tomorrow')], [iso(sat), t('fam.weekend')]], h = '<div class="fm-chips" id="ft-due">', i, picked = false, custom = '';
    for (i = 0; i < opts.length; i++) { if (opts[i][0] === cur && !picked) { picked = true; h += '<button type="button" class="fm-chip on" data-due="' + opts[i][0] + '">' + esc(opts[i][1]) + '</button>'; } else h += '<button type="button" class="fm-chip" data-due="' + opts[i][0] + '">' + esc(opts[i][1]) + '</button>'; }
    if (cur && !picked) custom = cur;
    return h + '<label class="fm-chip fm-datechip' + (custom ? ' on' : '') + '"><span>' + esc(custom ? fmt(custom, { weekday: 'short', day: 'numeric', month: 'short' }) : t('fam.pickDate')) + '</span><input type="date" id="ft-date" value="' + esc(custom) + '" min="' + iso(tdn) + '" max="' + iso(tdn + 400) + '" aria-label="' + esc(t('fam.pickDate')) + '"></label></div>';
  }
  function toChips(cur) {
    var mem = (F.d.members || []).slice(), h = '<div class="fm-chips" id="ft-to">', i;
    h += '<button type="button" class="fm-chip' + (cur === 'all' ? ' on' : '') + '" data-to="all"><span>' + esc(t('fam.everyone')) + '</span></button>';
    for (i = 0; i < mem.length; i++) h += '<button type="button" class="fm-chip fm-pers' + (cur === mem[i] ? ' on' : '') + '" data-to="' + esc(mem[i]) + '">' + av(mem[i], 'fm-av-s') + '<span>' + esc(mem[i] === me() ? t('common.you') : userName(mem[i])) + '</span></button>';
    return h + '</div>';
  }
  /* een taak maken of bekijken en wijzigen; wie hem niet mag wijzigen kan hem alleen doorgeven */
  function taskSheet(x) {
    var isNew = !x, full = isNew || canEdit(x), pass = full || x.to === me() || x.to === 'all', to = isNew ? (F.who || (F.ttab === 'by' ? 'all' : me())) : x.to, due = isNew ? '' : (x.due || ''), h, sh, inp;
    if (isNew && !F.who && F.ttab === 'all') to = 'all';
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t(isNew ? 'fam.newTaskT' : 'fam.taskT')) + '</h2>' +
      '<input class="fm-input" id="ft-in" maxlength="80" value="' + esc(isNew ? '' : x.text) + '" placeholder="' + esc(t('fam.taskPh')) + '" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('fam.taskPh')) + '"' + (full ? '' : ' readonly') + '>' +
      '<p class="fm-lab">' + esc(t('fam.who')) + '</p><div id="ft-tobox"' + (pass ? '' : ' class="is-off"') + '>' + toChips(to) + '</div>' +
      '<p class="fm-lab">' + esc(t('fam.when')) + '</p><div id="ft-duebox"' + (full ? '' : ' class="is-off"') + '>' + dueChips(due) + '</div>' +
      (isNew ? '' : '<p class="fm-meta">' + esc(t('fam.madeBy', { name: userName(x.by), date: fmtMs(x.ts, { day: 'numeric', month: 'short' }) })) + '</p>') +
      '<div class="fm-btns">' + (pass ? '<button type="button" class="fm-btn primary" id="ft-save">' + esc(t(isNew ? 'fam.addTask' : 'adm.save')) + '</button>' : '<button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>') + (!isNew && canEdit(x) ? '<button type="button" class="fm-btn ghost danger" id="ft-del">' + esc(t('common.delete')) + '</button>' : '') + '</div></div>';
    sh = MAT.ui.sheet(h); inp = sh.querySelector('#ft-in');
    if (pass) sh.querySelector('#ft-to').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-to]') : null; if (!b) return; to = b.getAttribute('data-to');
      [].forEach.call(sh.querySelectorAll('#ft-to .fm-chip'), function (c) { c.classList.toggle('on', c === b); });
    });
    function setDue(v, label) {
      due = v; [].forEach.call(sh.querySelectorAll('#ft-due .fm-chip'), function (c) { c.classList.remove('on'); });
      var pick = sh.querySelector('#ft-due [data-due="' + v + '"]'), lab = sh.querySelector('.fm-datechip');
      if (pick) pick.classList.add('on'); else if (lab) { lab.classList.add('on'); lab.querySelector('span').textContent = label; }
    }
    if (full) {
      sh.querySelector('#ft-due').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-due]') : null; if (!b) return; setDue(b.getAttribute('data-due')); sh.querySelector('#ft-date').value = ''; var l = sh.querySelector('.fm-datechip span'); if (l) l.textContent = t('fam.pickDate'); });
      sh.querySelector('#ft-date').addEventListener('change', function (e) { var v = e.target.value; if (v) setDue(v, fmt(v, { weekday: 'short', day: 'numeric', month: 'short' })); });
    }
    function save() {
      var text = inp.value.replace(/\s+/g, ' ').trim(), body;
      if (isNew) {
        if (!text) { MAT.ui.toast(t('fam.err.empty')); return; }
        MAT.ui.closeSheet(true); act('task_add', { text: text, to: to, due: due }, null); return;
      }
      body = { id: x.id };
      if (full) { if (!text) { MAT.ui.toast(t('fam.err.empty')); return; } if (text !== x.text) body.text = text; if (due !== (x.due || '')) body.due = due; }
      if (to !== x.to) body.to = to;
      if (count(body) < 2) { MAT.ui.closeSheet(true); return; }
      MAT.ui.closeSheet(true); act('task_update', body, null);
    }
    if (pass) { sh.querySelector('#ft-save').addEventListener('click', save); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } }); }
    if (sh.querySelector('#ft-del')) sh.querySelector('#ft-del').addEventListener('click', function () {
      MAT.ui.closeSheet(true);
      MAT.util.sleep(240).then(function () { return MAT.ui.confirmDlg({ title: t('fam.delTask'), text: t('fam.delTaskQ'), ok: t('common.delete'), danger: true }); }).then(function (ok) { if (ok) act('task_del', { id: x.id }, null); });
    });
    return sh;
  }
  MAT.act['fam.task.new'] = function () { if (F.d) taskSheet(null); };
  MAT.act['fam.task.open'] = function (el) {
    var id = el.getAttribute('data-id'), i, x = null, all = tasks().items;
    for (i = 0; i < all.length; i++) if (all[i].id === id) x = all[i];
    if (x) taskSheet(x);
  };

  /* ---------- handelingen: terugblik ---------- */
  MAT.act['fam.hist.toggle'] = function (el) { var k = el.getAttribute('data-k'); F.open[k] = !F.open[k]; paint(); };
  MAT.act['fam.hist.idea'] = function (el) { addIdea(el.getAttribute('data-t')); };
  MAT.act['fam.hist.shop'] = function (el) { addShop(el.getAttribute('data-t')); };
  MAT.act['fam.hist.shopall'] = function (el) {
    var wk = el.getAttribute('data-wk'), i, tr = null, texts = [];
    for (i = 0; i < shop().trips.length; i++) if (shop().trips[i].wk === wk) tr = shop().trips[i];
    if (!tr) return;
    for (i = 0; i < tr.items.length; i++) texts.push(tr.items[i].text);
    addShop(texts.slice(0, 30).join('\n'));
  };


  /* ================= 0.9.25: de nieuwe startpagina van Week =================
     Een rustig scherm in een oogopslag: de week met zeven rijen (veeg naar links of rechts voor een andere week), de klusjes van de kinderen met punten en streak,
     en onderaan drie knoppen naar Boodschappen, Taken en Ideeen. Het gerecht van een dag is gewoon tekst: tik erop om het te wijzigen. */
  function chores() { return (F.d && F.d.chores) || { cfg: { items: [], pts: 1, bonus: 5 }, kids: [], done: {}, pts: {}, streak: {}, best: {}, prev: {}, week: '' }; }
  function isKid(id) { return chores().kids.indexOf(id) >= 0; }
  function chTotal() { var n = 0, i, it = chores().cfg.items; for (i = 0; i < it.length; i++) n += it[i].per; return n; }
  function chDoneN(kid) { var c = chores(), d = c.done[kid] || {}, n = 0, i, it = c.cfg.items; for (i = 0; i < it.length; i++) n += Math.min(d[it[i].id] || 0, it[i].per); return n; }
  function chIsFull(kid) { var t0 = chTotal(); return t0 > 0 && chDoneN(kid) >= t0; }
  function dishOf(wk, i) { return dayObj(wk, i).dish || ''; }
  /* de week als rijen: dag, gerecht, en een ronde knop eet je mee */
  function htmlWeekRows(wk) {
    var h = '', i, d, key, today_ = today(), isNow = wk === F.d.week, day, tdn = dn(today_), past, plan = canPlan(), st, label;
    for (i = 0; i < 7; i++) {
      key = iso(dn(wk) + i); day = dayObj(wk, i); past = dn(key) < tdn; st = eatState(day); label = dayName(key, true) + ' ' + parseInt(key.slice(8), 10);
      h += '<div class="wr' + (key === today_ ? ' is-today' : '') + (past ? ' is-past' : '') + '"><div class="wr-d"><small>' + esc(dayName(key, false)) + '</small><b>' + parseInt(key.slice(8), 10) + '</b></div>' +
        (plan ? '<button type="button" class="wr-t" data-act="wk.mday" data-wk="' + wk + '" data-d="' + i + '" aria-label="' + esc(t('fam.edit', { day: label })) + '">' : '<div class="wr-t">') +
        '<span class="wr-dish' + (day.dish ? '' : ' is-empty') + '">' + esc(day.dish || (plan ? t('wk.mtap') : t('fam.notYet'))) + '</span>' + (count(day.eat) ? '<span class="wr-eat">' + eaters(day) + '</span>' : '') +
        (plan ? '</button>' : '</div>') + (past ? '<span class="wr-sp"></span>' : eatDot(i, wk, st, label)) + '</div>';
    }
    return h;
  }
  function weekTitle(off) { return off === 0 ? t('fam.thisWeek') : (off === 1 ? t('fam.nextWeek') : (off === -1 ? t('wk.lastWeek') : (off > 1 ? t('fam.inWeeks', { n: off }) : t('wk.weeksAgo', { n: -off })))); }
  function htmlWeekBar() {
    var wk = weekKey(F.off), end = iso(dn(wk) + 6), o = { day: 'numeric', month: 'short' };
    return '<div class="ws-bar"><button type="button" class="ws-nav" data-act="ws.prev" aria-label="' + esc(t('fam.prevWeek')) + '"' + (F.off <= -4 ? ' disabled' : '') + '>' + IC.prev + '</button>' +
      '<div class="ws-t"><b>' + esc(weekTitle(F.off)) + '</b><small>' + esc(fmt(wk, o) + ' \u2013 ' + fmt(end, o)) + '</small></div>' +
      '<button type="button" class="ws-nav" data-act="ws.next" aria-label="' + esc(t('fam.nextWeekA')) + '"' + (F.off >= 8 ? ' disabled' : '') + '>' + IC.next + '</button></div>' +
      '<div class="ws-dots" aria-hidden="true">' + [-1, 0, 1, 2].map(function (o2) { return '<i class="' + (o2 === F.off ? 'on' : '') + '"></i>'; }).join('') + '</div>';
  }
  /* de klusjes: per kind een kaart met de klussen als afvinkbare bolletjes, de punten en de streak */
  function htmlKidCard(kid) {
    var c = chores(), items = c.cfg.items, d = c.done[kid] || {}, h = '', i, j, it, n, full = chIsFull(kid), pts = c.pts[kid] || 0, streak = c.streak[kid] || 0, mine = kid === me(), may = mine || canPlan();
    h += '<div class="kc' + (full ? ' is-full' : '') + '"><div class="kc-h">' + av(kid, 'fm-av-s') + '<b>' + esc(mine ? t('common.you') : userName(kid)) + '</b>' +
      '<span class="kc-s' + (streak ? ' on' : '') + '" title="' + esc(t('wk.streak')) + '">' + IC.flame + '<em>' + streak + '</em></span><span class="kc-p">' + IC.star + '<em>' + pts + '</em></span></div><div class="kc-l">';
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
    var open = openShop().length, mine = myOpen().length, ideas = menu().ideas.length, late = lateCount(myOpen());
    function lk(tab, ic, name, n, warn) { return '<a class="wl" href="' + tabUrl(tab) + '"><span class="wl-i">' + ic + '</span><b>' + esc(name) + '</b>' + (n ? '<em' + (warn ? ' class="is-warn"' : '') + '>' + n + '</em>' : '') + '</a>'; }
    return '<div class="wls">' + lk('shop', IC.cart, t('wk.t.shop'), open, false) + lk('tasks', IC.tasks, t('wk.t.tasks'), mine, late > 0) + lk('menu', IC.spark, t('wk.ideas'), ideas, false) + '</div>';
  }
  SKEL.home = function () { return '<div class="ws" id="ws"><div id="ws-bar"></div><div class="ws-view" id="ws-view"><div class="ws-rows" id="ws-rows"></div></div><div id="ws-kids"></div><div id="ws-links"></div></div>'; };
  PAINT.home = function () {
    setHtml(byId('ws-bar'), htmlWeekBar()); setHtml(byId('ws-rows'), htmlWeekRows(weekKey(F.off)));
    setHtml(byId('ws-kids'), htmlKids()); setHtml(byId('ws-links'), htmlLinks());
  };
  /* vegen: een horizontale beweging van minstens 60 pt (en meer horizontaal dan verticaal) wisselt van week; verticaal scrollen blijft gewoon werken */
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
  MAT.act['wk.mday'] = function (el) { var wk = el.getAttribute('data-wk') || (F.d && F.d.week), d = parseInt(el.getAttribute('data-d'), 10); if (F.d && wk) daySheet(wk, d); };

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

  /* ---------- de route: #/week en #/week/<tab> ---------- */
  MAT.routes.week = {
    html: function (r) {
      var tab = tabOf(r);
      return '<div class="wk-page' + (tab === 'home' ? ' wk-is-home' : '') + '"><a class="wk-back" id="wk-back" href="#/week">' + IC.prev + '<span>' + esc(t('wk.t.home')) + '</span></a><header class="home-head wk-head"><div><p class="eyebrow" id="wk-sub">&nbsp;</p><h1 class="h-title">' + esc(t('wk.title')) + '</h1></div><button type="button" class="icon-btn wk-more" data-act="fam.more" aria-label="' + esc(t('common.more')) + '">' + IC.more + '</button></header>' +
        '<nav class="wk-tabs" id="wk-tabs" role="tablist" aria-label="' + esc(t('wk.tabs.aria')) + '"></nav>' +
        '<div class="fm wk-body wk-pg-' + tab + '" id="wk-body"><div class="fm-load">' + esc(t('fam.loading')) + '</div></div></div>';
    },
    mount: function (root, r) {
      F.root = root; F.built = ''; F.tab = tabOf(r); F.edit = false; if (F.tab !== 'shop') F.store = false;
      if (F.tab === 'home') F.off = 0;   /* de startpagina begint altijd bij deze week */
      startNav(); paintTabs();
      if (!member()) { setTimeout(function () { MAT.go('home'); }, 0); return; }
      stopPolling();   /* een nieuwe opbouw ruimt eerst op wat er nog liep, zodat er nooit twee timers of luisteraars zijn */
      root.addEventListener('submit', onSubmit);
      root.addEventListener('touchstart', swStart, { passive: true }); root.addEventListener('touchend', swEnd, { passive: true });
      F.vis = function () { if (document.visibilityState === 'visible') load(); };
      document.addEventListener('visibilitychange', F.vis);
      F.poll = setInterval(function () { if (document.visibilityState === 'visible') load(); }, 5000);
      if (F.d) paint();
      load();
    },
    /* de winkel meldt een wijziging, of het adres wisselt zonder dat de pagina opnieuw wordt opgebouwd: dan bouwen we de nieuwe tab zelf op */
    update: function (r) {
      var tab = tabOf(r);
      ownerCheck(); if (!member()) { notMember(); return; }
      if (r && F.root && tab !== F.tab) { F.tab = tab; F.edit = false; if (tab !== 'shop') F.store = false; F.built = ''; F.root.innerHTML = MAT.routes.week.html(r); try { window.scrollTo(0, 0); } catch (e) {} }
      paint();
    },
    leave: function () { stopPolling(); F.root = null; F.built = ''; }
  };
  function stopPolling() {
    clearInterval(F.poll); F.poll = 0;
    if (F.vis) { document.removeEventListener('visibilitychange', F.vis); F.vis = null; }
    if (F.root) { F.root.removeEventListener('submit', onSubmit); F.root.removeEventListener('touchstart', swStart); F.root.removeEventListener('touchend', swEnd); }
  }
  /* de oude adressen (#/gezin, #/gezin/menu ...) sturen door; meldingen op toestellen die nog niet bijgewerkt zijn blijven zo werken */
  MAT.routes.gezin = {
    html: function () { return ''; },
    mount: function (root, r) {
      var map = { menu: 'menu', boodschappen: 'boodschappen', taken: 'taken', geschiedenis: 'terug' }, to = '#/week' + ((r && r.id && map.hasOwnProperty(r.id)) ? '/' + map[r.id] : '');
      try { location.replace(to); } catch (e) { MAT.go(to.slice(2)); }
    }
  };
  function onSubmit(e) {
    var f = e.target, inp, v, kind;
    if (!f || !f.classList || !f.classList.contains('wk-form')) return;
    kind = f.getAttribute('data-kind'); e.preventDefault(); inp = f.querySelector('input'); v = inp.value.replace(/\s+/g, ' ').trim();
    if (!v) return;
    inp.value = '';
    (kind === 'idea' ? addIdea(v) : addShop(v)).then(function (r) { if (!r) inp.value = v; });
  }

  /* ---------- het blokje op Home ---------- */
  function homeCard() {
    var d, dinner = '', open = 0, mine = 0, sub, meta, wk, day, late = 0, tdn;
    ownerCheck();
    if (!member()) return '';
    ensureFresh(); schedNav();
    d = F.d;
    if (d && d.menu) { wk = d.menu.weeks[d.week]; day = wk && wk.days && wk.days[d.dow]; dinner = (day && day.dish) || ''; open = openShop().length; tdn = dn(d.today); tasks().items.forEach(function (x) { if (!x.done && (x.to === me() || x.to === 'all')) { mine++; if (x.due && dn(x.due) <= tdn) late++; } }); }
    sub = !d ? t('fam.cardSub') : (dinner ? t('fam.tonight', { dish: dinner }) : t('fam.tonightNone'));
    meta = !d ? t('fam.cardMeta') : t('fam.cardCounts', { a: open, b: mine });
    return '<a class="gcard fam-home' + (late || (mine && d) ? ' is-turn' : '') + '" href="#/week"><span class="gthumb fam-thumb">' + IC.cal + '</span><span class="gc-main"><span class="gc-name">' + esc(t('wk.title')) + '</span><span class="gc-sub">' + esc(sub) + '</span><span class="gc-meta">' + esc(meta) + '</span></span>' + (MAT.icon ? MAT.icon('chevron', 'gc-chev') : '') + '</a>';
  }
  MAT.fam = { homeCard: homeCard, icon: IC.cal, state: function () { return F; }, ensureNav: ensureNav, propose: function (wk) { return proposeWeek(wk); }, ingredients: ingredientsFor, kind: dishKind };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNav); else startNav();
})();
