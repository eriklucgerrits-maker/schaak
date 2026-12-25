/* HEEO fam.js (0.9.19) - de gezinspagina (#/gezin): weekmenu, boodschappen en taken, plus het blokje op Home.
   Alleen voor de gezinsleden: de server (mat_lib.js, acties fam_*) laat de gegevens aan niemand anders zien, en hier verdwijnt alles voor wie er niet bij hoort.
   De pagina bouwt zijn onderdelen een keer op en ververst daarna alleen de lijsten (zodat wat je typt blijft staan). Elke 5 seconden wordt gekeken of er iets veranderd is.
   Afstrepen, stemmen en "eet mee" verschijnen meteen en worden daarna door de server bevestigd; gaat er iets mis, dan wordt het teruggezet.
   Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  function t(k, p) { return MAT.t(k, p); }
  function esc(s) { return MAT.util.esc(s); }
  function S() { return MAT.store; }

  /* ---------- kleine hulpjes ---------- */
  function svg(p) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'), check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>'), prev: svg('<path d="M15 6l-6 6 6 6"/>'), down: svg('<path d="M6 9l6 6 6-6"/>'),
    thumb: svg('<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>'),
    home: svg('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'),
    trash: svg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14M10 11v6M14 11v6"/>'),
    redo: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>')
  };
  var CATS = ['veg', 'bread', 'dairy', 'meat', 'pantry', 'frozen', 'drinks', 'house', 'other'];
  var HUE = { veg: 135, bread: 35, dairy: 205, meat: 8, pantry: 48, frozen: 188, drinks: 268, house: 305, other: 0 };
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

  /* ---------- gegevens ---------- */
  var F = { d: null, loading: null, pending: 0, at: 0, off: 0, tab: 'mine', edit: false, open: {}, root: null, built: false, poll: 0, vis: null, uid: '', dropped: false };
  /* logt er iemand anders in op dit toestel, dan blijft er niets van de vorige over (ook niet even zichtbaar) */
  function ownerCheck() {
    var m = (MAT.store && MAT.store.me && MAT.store.me()) ? MAT.store.me().id : '';
    if (F.uid !== m) { F.uid = m; F.d = null; F.at = 0; F.built = false; F.off = 0; F.open = {}; F.tab = 'mine'; F.edit = false; F.loading = null; F.dropped = false; }
  }
  function menu() { return (F.d && F.d.menu) || { weeks: {}, ideas: [], rev: 0 }; }
  function shop() { return (F.d && F.d.shop) || { items: [], trips: [], freq: {}, rev: 0 }; }
  function tasks() { return (F.d && F.d.tasks) || { items: [], archive: [], rev: 0 }; }
  function today() { return F.d ? F.d.today : ''; }
  function canPlan() { return !!(F.d && F.d.plan); }
  function isAdmin() { return !!(F.d && F.d.admin); }
  function rev(doc) { return (doc && doc.rev) || 0; }
  function merge(res) {
    var f, i, keys = ['menu', 'shop', 'tasks'], meta = ['now', 'today', 'dow', 'week', 'me', 'members', 'planners', 'plan', 'admin', 'all'];
    if (!F.d) F.d = {};
    for (i = 0; i < meta.length; i++) { f = meta[i]; if (res[f] !== undefined) F.d[f] = res[f]; }
    for (i = 0; i < keys.length; i++) { f = keys[i]; if (res[f] && (!F.d[f] || rev(res[f]) >= rev(F.d[f]))) F.d[f] = res[f]; }
  }
  function refreshHome() { if (document.body && document.body.dataset.route === 'home' && MAT.routes.home && MAT.routes.home.update) { try { MAT.routes.home.update(); } catch (e) {} } }
  function changed() { F.at = Date.now(); paint(); refreshHome(); }
  function member() { return !!(S().fam && S().fam.member && S().fam.member()); }
  /* iemand die er niet (meer) bij hoort: alles wissen en terug naar Home, ook als hij de pagina net open had */
  function notMember() { F.d = null; F.at = 0; F.built = false; if (F.root) MAT.go('home'); refreshHome(); }
  function load(force) {
    var req;
    ownerCheck();
    if (!member()) { if (F.root || F.d) notMember(); return Promise.resolve(); }
    if (F.loading && !force) return F.loading;
    if (F.pending > 0) return Promise.resolve();
    req = S().fam.api('get').then(function (r) { if (F.loading === req) F.loading = null; if (F.pending > 0) return; merge(r); changed(); }, function (e) {
      if (F.loading === req) F.loading = null;
      if (e && e.code === 'not_family') notMember();
    });
    F.loading = req; return req;
  }
  /* een actie naar de server. opt() past de gegevens meteen aan (zodat het direct te zien is); gaat het mis, dan wordt alles teruggezet. Geeft het antwoord terug, of null bij een fout. */
  function act(action, body, opt) {
    var snap = null;
    if (opt && F.d) { snap = JSON.stringify([F.d.menu, F.d.shop, F.d.tasks]); opt(); paint(); }
    F.pending++;
    return S().fam.api(action, body).then(function (r) {
      F.pending--;
      if (F.pending === 0) { merge(r); if (F.dropped) { F.dropped = false; load(true); } } else F.dropped = true;   /* er loopt nog een actie: dit antwoord is dan al achterhaald, we lezen straks alles opnieuw */
      changed(); return r;
    }, function (e) {
      F.pending--;
      if (snap && F.d) { var s = JSON.parse(snap); F.d.menu = s[0]; F.d.shop = s[1]; F.d.tasks = s[2]; }
      if (e && e.code === 'not_family') { notMember(); return null; }
      MAT.ui.toast(errText(e)); load(true); paint(); return null;
    });
  }
  function ensureFresh() { if (member() && !F.loading && F.pending === 0 && Date.now() - F.at > 20000) load(); }

  /* ---------- menu: hulpfuncties ---------- */
  function weekKey(off) { return iso(dn(F.d.week) + 7 * off); }
  function dayObj(wk, i) { var w = menu().weeks[wk]; return (w && w.days && w.days[i]) || { dish: '', by: '', ts: 0, idea: '', votes: 0, sug: '', eat: {} }; }
  function ensureDay(wk, i) {
    var m = menu(), w = m.weeks[wk], k;
    if (!w || !w.days || w.days.length !== 7) { w = { days: [] }; for (k = 0; k < 7; k++) w.days.push({ dish: '', by: '', ts: 0, idea: '', votes: 0, sug: '', eat: {} }); m.weeks[wk] = w; }
    if (!w.days[i].eat) w.days[i].eat = {};
    return w.days[i];
  }
  function count(o) { var n = 0, k; if (o) for (k in o) if (o.hasOwnProperty(k)) n++; return n; }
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
  function sortedIdeas() {
    return menu().ideas.slice().sort(function (a, b) { return (count(b.votes) - count(a.votes)) || ((b.ts || 0) - (a.ts || 0)); });
  }

  /* ---------- menu: tekenen ---------- */
  function filledDays(wk) { var n = 0, i; for (i = 0; i < 7; i++) if (dayObj(wk, i).dish) n++; return n; }
  function htmlWeekNav() {
    var wk = weekKey(F.off), end = iso(dn(wk) + 6), o = { day: 'numeric', month: 'short' };
    var rel = F.off === 0 ? t('fam.thisWeek') : (F.off === 1 ? t('fam.nextWeek') : t('fam.inWeeks', { n: F.off }));
    return '<div class="fm-wk"><button type="button" class="fm-nav" data-act="fam.week.prev" aria-label="' + esc(t('fam.prevWeek')) + '"' + (F.off <= 0 ? ' disabled' : '') + '>' + IC.prev + '</button>' +
      '<div class="fm-wk-t"><b>' + esc(fmt(wk, o) + ' \u2013 ' + fmt(end, o)) + '</b><small>' + esc(rel + ' \u00b7 ' + t('fam.filled', { n: filledDays(wk) })) + '</small></div>' +
      '<button type="button" class="fm-nav" data-act="fam.week.next" aria-label="' + esc(t('fam.nextWeekA')) + '"' + (F.off >= 8 ? ' disabled' : '') + '>' + IC.next + '</button></div>';
  }
  function htmlDays() {
    var wk = weekKey(F.off), h = '', i, day, key, isToday, isPast, tdn = dn(today()), plan = canPlan(), mine = me(), eat, yes, no, k, ek, st, sub, eaters, label;
    for (i = 0; i < 7; i++) {
      day = dayObj(wk, i); key = iso(dn(wk) + i); isToday = key === today(); isPast = dn(key) < tdn;
      eat = day.eat || {}; yes = []; no = 0;
      for (k in eat) if (eat.hasOwnProperty(k)) { if (eat[k] === 1) yes.push(k); else no++; }
      st = eat[mine] === 1 ? 'yes' : (eat[mine] === 0 ? 'no' : 'ask');
      sub = '';
      if (day.dish && day.idea && day.sug) sub = day.votes > 1 ? t('fam.ideaOfVotes', { name: userName(day.sug), n: day.votes }) : t('fam.ideaOf', { name: userName(day.sug) });
      eaters = '';
      if (yes.length) {
        eaters = '<span class="fm-eaters">';
        for (k = 0; k < yes.length && k < 4; k++) eaters += av(yes[k], 'fm-av-s');
        eaters += '</span><span class="fm-eatn">' + esc(t('fam.eating', { n: yes.length })) + (no ? ' \u00b7 ' + esc(t('fam.notEating', { n: no })) : '') + '</span>';
      } else if (no) eaters = '<span class="fm-eatn">' + esc(t('fam.notEating', { n: no })) + '</span>';
      label = (day.dish ? '<span class="fm-dish">' + esc(day.dish) + '</span>' : '<span class="fm-dish is-empty">' + esc(t(isPast ? 'fam.pastNone' : (plan ? 'fam.tapFill' : 'fam.notYet'))) + '</span>') + (sub ? '<span class="fm-sub2">' + esc(sub) + '</span>' : '');
      h += '<div class="fm-day' + (isToday ? ' is-today' : '') + (isPast ? ' is-past' : '') + '" data-d="' + i + '">' +
        '<div class="fm-dt"><small>' + esc(fmt(key, { weekday: 'short' }).replace('.', '')) + '</small><b>' + parseInt(key.slice(8), 10) + '</b></div>' +
        '<div class="fm-dc">' + (plan && !isPast ? '<button type="button" class="fm-main" data-act="fam.day" data-d="' + i + '" aria-label="' + esc(t('fam.edit', { day: cap(fmt(key, { weekday: 'long' })) })) + '">' + label + '</button>' : '<div class="fm-main">' + label + '</div>') +
        '<div class="fm-foot"><div class="fm-who">' + eaters + '</div>' + (isPast ? '' : '<button type="button" class="fm-eat s-' + st + '" data-act="fam.eat" data-d="' + i + '" aria-pressed="' + (st === 'yes') + '">' + (st === 'yes' ? IC.check : (st === 'no' ? IC.x : '')) + '<span>' + esc(t('fam.eat.' + st)) + '</span></button>') + '</div></div></div>';
    }
    return h;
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

  /* ---------- boodschappen: tekenen ---------- */
  function sundayNote() {
    var dow = F.d ? F.d.dow : 0, left = (7 - dow) % 7;
    return left === 0 ? t('fam.shopToday') : t(left === 1 ? 'fam.shopTomorrow' : 'fam.shopIn', { n: left });
  }
  function checkBtn(act, id, on, label, disabled) {
    return '<button type="button" class="fm-chk" role="checkbox" aria-checked="' + (!!on) + '" data-act="' + act + '" data-id="' + esc(id) + '" aria-label="' + esc(label) + '"' + (disabled ? ' disabled' : '') + '><i>' + (on ? IC.check : '') + '</i></button>';
  }
  function htmlQuick() {
    var fr = shop().freq, onList = {}, arr = [], k, i, h;
    shop().items.forEach(function (it) { if (!it.done) onList[lc(it.text)] = 1; });
    for (k in fr) if (fr.hasOwnProperty(k) && !onList[k]) arr.push(fr[k]);
    arr.sort(function (a, b) { return (b.n - a.n) || (b.ts - a.ts); });
    if (!arr.length) return '';
    h = '<div class="fm-quick"><small>' + esc(t('fam.often')) + '</small><div class="fm-chips">';
    for (i = 0; i < arr.length && i < 8; i++) h += '<button type="button" class="fm-chip" data-act="fam.shop.quick" data-t="' + esc(arr[i].t) + '">' + IC.plus + '<span>' + esc(arr[i].t) + '</span></button>';
    return h + '</div></div>';
  }
  function itemRow(it) {
    return '<div class="fm-row fm-s' + (it.done ? ' is-done' : '') + '">' + checkBtn('fam.shop.check', it.id, it.done, it.text) +
      '<button type="button" class="fm-txt" data-act="fam.shop.check" data-id="' + esc(it.id) + '">' + esc(it.text) + '</button>' +
      (F.edit ? '<button type="button" class="fm-x" data-act="fam.shop.del" data-id="' + esc(it.id) + '" aria-label="' + esc(t('common.delete')) + '">' + IC.trash + '</button>' : av(it.by, 'fm-av-s')) + '</div>';
  }
  function htmlShop() {
    var items = shop().items, open = [], done = [], g = {}, i, c, h = '', n;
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
      n = done.length;
      h += '<div class="fm-list fm-donebox"><div class="fm-cat"><span>' + esc(t('fam.checked')) + '</span><em>' + n + '</em></div>';
      for (i = 0; i < done.length; i++) h += itemRow(done[i]);
      h += '<div class="fm-finish"><button type="button" class="fm-btn primary" data-act="fam.shop.finish">' + IC.check + '<span>' + esc(t('fam.finish')) + '</span></button><small>' + esc(t('fam.finishNote')) + '</small></div></div>';
    }
    return h;
  }

  /* ---------- taken: tekenen ---------- */
  function openTasks() { return tasks().items.filter(function (x) { return !x.done; }); }
  function mineTask(x) { return x.to === me() || x.to === 'all'; }
  function filterTasks(list) {
    var m = me();
    if (F.tab === 'mine') return list.filter(mineTask);
    if (F.tab === 'by') return list.filter(function (x) { return x.by === m; });
    return list;
  }
  function canDone(x) { return x.to === 'all' || x.to === me() || x.by === me() || isAdmin(); }
  function canEdit(x) { return x.by === me() || isAdmin(); }
  function dueInfo(due) {
    var diff, label, cls = '';
    if (!due) return null;
    diff = dn(due) - dn(today());
    if (diff < 0) { label = t('fam.late'); cls = ' is-late'; }
    else if (diff === 0) { label = t('fam.today'); cls = ' is-today'; }
    else if (diff === 1) label = t('fam.tomorrow');
    else if (diff < 7) label = cap(fmt(due, { weekday: 'short' }).replace('.', '')) + ' ' + parseInt(due.slice(8), 10);
    else label = fmt(due, { day: 'numeric', month: 'short' });
    return { label: label, cls: cls };
  }
  function byDue(a, b) { var x = a.due || '9999', y = b.due || '9999'; return x < y ? -1 : (x > y ? 1 : (a.ts || 0) - (b.ts || 0)); }
  function taskRow(x) {
    var di = dueInfo(x.due), sub = x.to === 'all' ? t('fam.forAll') : t('fam.forName', { name: userName(x.to) });
    if (x.by !== x.to) sub += ' \u00b7 ' + t('fam.fromName', { name: userName(x.by) });
    if (x.done) sub = t('fam.doneBy', { name: userName(x.doneBy) });
    return '<div class="fm-row fm-t' + (x.done ? ' is-done' : '') + '">' + checkBtn('fam.task.done', x.id, x.done, x.text, !canDone(x)) +
      '<button type="button" class="fm-tmain" data-act="fam.task.open" data-id="' + esc(x.id) + '"><span class="fm-txt2">' + esc(x.text) + '</span><small>' + esc(sub) + '</small></button>' +
      (di && !x.done ? '<span class="fm-due' + di.cls + '">' + esc(di.label) + '</span>' : '') + (x.to === 'all' ? '' : av(x.to, 'fm-av-s')) + '</div>';
  }
  function htmlTabs() {
    var all = openTasks(), n = { mine: all.filter(mineTask).length, by: all.filter(function (x) { return x.by === me(); }).length, all: all.length }, h = '', k, ks = ['mine', 'by', 'all'];
    for (k = 0; k < ks.length; k++) h += '<button type="button" role="tab" aria-selected="' + (F.tab === ks[k]) + '" class="fm-tab' + (F.tab === ks[k] ? ' on' : '') + '" data-act="fam.tab" data-v="' + ks[k] + '">' + esc(t('fam.tab.' + ks[k])) + (n[ks[k]] ? ' <em>' + n[ks[k]] + '</em>' : '') + '</button>';
    return h;
  }
  function htmlTasks() {
    var open = filterTasks(openTasks()).sort(byDue), done = filterTasks(tasks().items.filter(function (x) { return x.done; })).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); }), h = '', i;
    if (!open.length && !done.length) return '<div class="fm-empty">' + esc(t('fam.tasksEmpty.' + F.tab)) + '</div>';
    if (open.length) { h += '<div class="fm-list">'; for (i = 0; i < open.length; i++) h += taskRow(open[i]); h += '</div>'; }
    else h += '<div class="fm-empty is-ok">' + esc(t('fam.tasksAllDone')) + '</div>';
    if (done.length) { h += '<div class="fm-list fm-donebox"><div class="fm-cat"><span>' + esc(t('fam.tasksDone')) + '</span><em>' + done.length + '</em></div>'; for (i = 0; i < done.length; i++) h += taskRow(done[i]); h += '</div>'; }
    return h;
  }

  /* ---------- geschiedenis ---------- */
  function histWeeks() {
    var m = menu(), arr = [], wk, i, n;
    for (wk in m.weeks) if (m.weeks.hasOwnProperty(wk) && wk < F.d.week) { n = 0; for (i = 0; i < 7; i++) if (m.weeks[wk].days[i] && m.weeks[wk].days[i].dish) n++; if (n) arr.push({ wk: wk, n: n }); }
    arr.sort(function (a, b) { return a.wk < b.wk ? 1 : (a.wk > b.wk ? -1 : 0); });
    return arr.slice(0, 26);
  }
  function range(wk) { var o = { day: 'numeric', month: 'short' }; return fmt(wk, o) + ' \u2013 ' + fmt(iso(dn(wk) + 6), o); }
  function acc(k, title, n, inner) {
    var on = !!F.open[k];
    return '<div class="fm-acc' + (on ? ' on' : '') + '"><button type="button" class="fm-acch" data-act="fam.hist.toggle" data-k="' + esc(k) + '" aria-expanded="' + on + '"><span class="fm-acct"><b>' + esc(title) + '</b>' + (n != null ? '<small>' + esc(n) + '</small>' : '') + '</span>' + IC.down + '</button>' + (on ? '<div class="fm-accb">' + inner + '</div>' : '') + '</div>';
  }
  function htmlHist() {
    var hw = histWeeks(), trips = shop().trips, arch = tasks().archive, h = '', i, j, w, inner, d, key;
    inner = '';
    for (i = 0; i < hw.length; i++) {
      w = hw[i]; inner += acc('m:' + w.wk, range(w.wk), plural(w.n, 'fam.dishes'), (function (wk) {
        var s = '<div class="fm-list in">';
        for (j = 0; j < 7; j++) { d = dayObj(wk, j); if (!d.dish) continue; key = iso(dn(wk) + j); s += '<div class="fm-row fm-hrow"><span class="fm-hd">' + esc(cap(fmt(key, { weekday: 'short' }).replace('.', ''))) + '</span><span class="fm-txt3">' + esc(d.dish) + '</span><button type="button" class="fm-mini" data-act="fam.hist.idea" data-t="' + esc(d.dish) + '">' + IC.redo + '<span>' + esc(t('fam.again')) + '</span></button></div>'; }
        return s + '</div>';
      })(w.wk));
    }
    h += acc('hm', t('fam.hist.menu'), hw.length ? plural(hw.length, 'fam.weeks') : null, hw.length ? '<div class="fm-accs">' + inner + '</div>' : '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>');
    inner = '';
    for (i = 0; i < trips.length; i++) {
      inner += acc('s:' + trips[i].wk, range(trips[i].wk), plural(trips[i].items.length, 'fam.itemsN'), (function (tr) {
        var s = '<div class="fm-list in">', q;
        for (q = 0; q < tr.items.length; q++) s += '<div class="fm-row fm-hrow"><span class="fm-txt3">' + esc(tr.items[q].text) + '</span><button type="button" class="fm-mini" data-act="fam.hist.shop" data-t="' + esc(tr.items[q].text) + '">' + IC.plus + '<span>' + esc(t('fam.back')) + '</span></button></div>';
        return s + '</div><div class="fm-finish"><button type="button" class="fm-btn ghost" data-act="fam.hist.shopall" data-wk="' + esc(tr.wk) + '">' + esc(t('fam.backAll')) + '</button></div>';
      })(trips[i]));
    }
    h += acc('hs', t('fam.hist.shop'), trips.length ? plural(trips.length, 'fam.weeks') : null, trips.length ? '<div class="fm-accs">' + inner + '</div>' : '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>');
    inner = '<div class="fm-list in">';
    for (i = 0; i < arch.length; i++) inner += '<div class="fm-row fm-hrow"><span class="fm-txt3">' + esc(arch[i].text) + '<small>' + esc(userName(arch[i].doneBy) + ' \u00b7 ' + fmtMs(arch[i].doneAt, { day: 'numeric', month: 'short' })) + '</small></span></div>';
    inner += '</div>';
    h += acc('ht', t('fam.hist.tasks'), arch.length ? plural(arch.length, 'fam.tasksN') : null, arch.length ? inner : '<div class="fm-empty">' + esc(t('fam.histEmpty')) + '</div>');
    return h;
  }

  /* ---------- de pagina opbouwen en verversen ---------- */
  function skeleton() {
    return '<section class="fm-sec" id="fm-menu"><h2 class="h-section"><span>' + esc(t('fam.menu')) + '</span><button type="button" class="h-link" id="fm-now" data-act="fam.week.now" hidden>' + esc(t('fam.thisWeek')) + '</button></h2>' +
      '<div id="fm-wk"></div><div id="fm-days" class="fm-days"></div>' +
      '<h3 class="fm-subh">' + esc(t('fam.ideas')) + '</h3><p class="fm-note">' + esc(t('fam.ideasNote')) + '</p>' +
      '<form class="fm-add" id="fm-idea-form" autocomplete="off"><input class="fm-input" name="t" maxlength="60" enterkeyhint="send" placeholder="' + esc(t('fam.ideaPh')) + '" aria-label="' + esc(t('fam.ideaPh')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('fam.add')) + '">' + IC.plus + '</button></form>' +
      '<div id="fm-ideas"></div></section>' +
      '<section class="fm-sec" id="fm-shop"><h2 class="h-section"><span>' + esc(t('fam.shop')) + ' <em class="fm-count" id="fm-shop-n"></em></span><button type="button" class="h-link" id="fm-shop-edit" data-act="fam.shop.edit">' + esc(t('fam.editList')) + '</button></h2>' +
      '<p class="fm-note" id="fm-shop-note"></p>' +
      '<form class="fm-add" id="fm-shop-form" autocomplete="off"><input class="fm-input" name="t" maxlength="200" enterkeyhint="send" placeholder="' + esc(t('fam.shopPh')) + '" aria-label="' + esc(t('fam.shopPh')) + '"><button type="submit" class="fm-addbtn" aria-label="' + esc(t('fam.add')) + '">' + IC.plus + '</button></form>' +
      '<div id="fm-quick"></div><div id="fm-shoplist"></div></section>' +
      '<section class="fm-sec" id="fm-tasks"><h2 class="h-section"><span>' + esc(t('fam.tasks')) + '</span><button type="button" class="h-link" data-act="fam.task.new">' + esc(t('fam.newTask')) + '</button></h2>' +
      '<div class="fm-seg" id="fm-tabs" role="tablist"></div><div id="fm-tasklist"></div></section>' +
      '<section class="fm-sec" id="fm-hist"><h2 class="h-section"><span>' + esc(t('fam.history')) + '</span></h2><div id="fm-histlist"></div></section>';
  }
  function paint() {
    var root = F.root, fm, n;
    ownerCheck();
    if (!root || !F.d || !F.d.menu) return;
    fm = byId('fm'); if (!fm) return;
    if (!F.built) { fm.innerHTML = skeleton(); F.built = true; }
    setHtml(byId('fm-wk'), htmlWeekNav());
    setHtml(byId('fm-days'), htmlDays());
    byId('fm-now').hidden = F.off === 0;
    setHtml(byId('fm-ideas'), htmlIdeas());
    n = shop().items.filter(function (x) { return !x.done; }).length;
    byId('fm-shop-n').textContent = n ? String(n) : '';
    byId('fm-shop-edit').textContent = t(F.edit ? 'fam.editDone' : 'fam.editList');
    byId('fm-shop-note').textContent = sundayNote();
    setHtml(byId('fm-quick'), htmlQuick());
    setHtml(byId('fm-shoplist'), htmlShop());
    setHtml(byId('fm-tabs'), htmlTabs());
    setHtml(byId('fm-tasklist'), htmlTasks());
    setHtml(byId('fm-histlist'), htmlHist());
  }

  /* ---------- weekmenu: handelingen ---------- */
  MAT.act['fam.week.prev'] = function () { if (F.off > 0) { F.off--; paint(); } };
  MAT.act['fam.week.next'] = function () { if (F.off < 8) { F.off++; paint(); } };
  MAT.act['fam.week.now'] = function () { F.off = 0; paint(); };
  MAT.act['fam.eat'] = function (el) {
    var d = parseInt(el.getAttribute('data-d'), 10), wk, cur, next, m;
    if (!F.d || !(d >= 0 && d <= 6)) return;
    wk = weekKey(F.off); m = me(); cur = dayObj(wk, d).eat ? dayObj(wk, d).eat[m] : undefined;
    next = cur === undefined ? 1 : (cur === 1 ? 0 : null);
    act('menu_eat', { week: wk, day: d, eat: next }, function () { var day = ensureDay(wk, d); if (next === null) delete day.eat[m]; else day.eat[m] = next; });
  };
  MAT.act['fam.vote'] = function (el) {
    var id = el.getAttribute('data-id'), idea = null, i, m = me(), on;
    for (i = 0; i < menu().ideas.length; i++) if (menu().ideas[i].id === id) idea = menu().ideas[i];
    if (!idea) return;
    on = !(idea.votes && idea.votes[m]);
    act('idea_vote', { id: id, on: on ? 1 : 0 }, function () { idea.votes = idea.votes || {}; if (on) idea.votes[m] = 1; else delete idea.votes[m]; });
  };
  MAT.act['fam.idea.del'] = function (el) { act('idea_del', { id: el.getAttribute('data-id') }, null); };
  MAT.act['fam.ideas.all'] = function () { F.open.ideas = !F.open.ideas; paint(); };
  function addIdea(text) {
    return act('idea_add', { text: text }, null).then(function (r) { if (r && r.dup) MAT.ui.toast(t('fam.ideaDup')); return r; });
  }
  /* een dag van het menu invullen (alleen de menu-invuller) */
  MAT.act['fam.day'] = function (el) {
    var d = parseInt(el.getAttribute('data-d'), 10), wk, key, cur, list, ofn, sh, inp, h;
    if (!canPlan() || !(d >= 0 && d <= 6)) return;
    wk = weekKey(F.off); key = iso(dn(wk) + d); cur = dayObj(wk, d).dish || '';
    list = sortedIdeas().slice(0, 6); ofn = often(wk);
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(cap(fmt(key, { weekday: 'long', day: 'numeric', month: 'long' }))) + '</h2>' +
      '<input class="fm-input" id="fd-in" maxlength="60" value="' + esc(cur) + '" placeholder="' + esc(t('fam.dishPh')) + '" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('fam.dishPh')) + '">';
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
  };
  /* een idee op een dag zetten */
  MAT.act['fam.plan'] = function (el) {
    var id = el.getAttribute('data-id'), idea = null, i, wk, tdn, h, sh, key, day;
    if (!canPlan()) return;
    for (i = 0; i < menu().ideas.length; i++) if (menu().ideas[i].id === id) idea = menu().ideas[i];
    if (!idea) return;
    wk = weekKey(F.off); tdn = dn(today());
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t('fam.planTitle', { name: idea.text })) + '</h2><p class="sheet-text">' + esc(t('fam.planText', { week: range(wk) })) + '</p><div class="fm-list in">';
    for (i = 0; i < 7; i++) {
      key = iso(dn(wk) + i); if (dn(key) < tdn) continue; day = dayObj(wk, i);
      h += '<button type="button" class="fm-row fm-pick" data-d="' + i + '"><span class="fm-hd">' + esc(cap(fmt(key, { weekday: 'short' }).replace('.', ''))) + ' ' + parseInt(key.slice(8), 10) + '</span><span class="fm-txt3">' + (day.dish ? esc(day.dish) + '<small>' + esc(t('fam.replaced')) + '</small>' : '<small>' + esc(t('fam.free')) + '</small>') + '</span></button>';
    }
    h += '</div><button type="button" class="fm-btn ghost" data-act="ui.closeSheet">' + esc(t('common.cancel')) + '</button></div>';
    sh = MAT.ui.sheet(h);
    [].forEach.call(sh.querySelectorAll('.fm-pick'), function (b) { b.addEventListener('click', function () { MAT.ui.closeSheet(true); act('menu_set', { week: wk, day: parseInt(b.getAttribute('data-d'), 10), idea: id }, null); }); });
  };

  /* ---------- boodschappen: handelingen ---------- */
  function addShop(text) {
    return act('shop_add', { text: text }, null).then(function (r) {
      if (r && r.dups && r.dups.length) MAT.ui.toast(r.added ? t('fam.someDup', { n: r.dups.length }) : t('fam.alreadyOn', { name: r.dups[0] }));
      return r;
    });
  }
  MAT.act['fam.shop.quick'] = function (el) { addShop(el.getAttribute('data-t')); };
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

  /* ---------- taken: handelingen ---------- */
  MAT.act['fam.tab'] = function (el) { F.tab = el.getAttribute('data-v') || 'mine'; paint(); };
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
    var isNew = !x, full = isNew || canEdit(x), pass = full || x.to === me() || x.to === 'all', to = isNew ? (F.tab === 'by' ? 'all' : me()) : x.to, due = isNew ? '' : (x.due || ''), h, sh, inp;
    if (isNew && F.tab === 'all') to = 'all';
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

  /* ---------- geschiedenis: handelingen ---------- */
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

  /* ---------- gezinsleden en uitleg ---------- */
  MAT.act['fam.more'] = function () {
    var h, sh, mem, pl, i;
    if (!F.d) return;
    mem = F.d.members || []; pl = F.d.planners || [];
    h = '<div class="fm-sh"><h2 class="sheet-title">' + esc(t('fam.title')) + '</h2><p class="sheet-text">' + esc(t('fam.aboutText')) + '</p><div class="fm-list in">';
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

  /* ---------- de route ---------- */
  MAT.routes.gezin = {
    html: function () {
      return '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + esc(t('common.back')) + '">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(t('fam.title')) + '</h1><span class="tb-right"><button type="button" class="icon-btn" data-act="fam.more" aria-label="' + esc(t('common.more')) + '">' + MAT.icon('more') + '</button></span></header>' +
        '<div class="fm" id="fm"><div class="fm-load">' + esc(t('fam.loading')) + '</div></div>';
    },
    mount: function (root) {
      F.root = root; F.built = false;
      if (!member()) { setTimeout(function () { MAT.go('home'); }, 0); return; }
      root.addEventListener('submit', onSubmit);
      F.vis = function () { if (document.visibilityState === 'visible') load(); };
      document.addEventListener('visibilitychange', F.vis);
      F.poll = setInterval(function () { if (document.visibilityState === 'visible') load(); }, 5000);
      if (F.d) paint();
      load();
    },
    update: function () { ownerCheck(); if (!member()) { notMember(); return; } paint(); },
    leave: function () {
      clearInterval(F.poll); F.poll = 0;
      if (F.vis) { document.removeEventListener('visibilitychange', F.vis); F.vis = null; }
      if (F.root) F.root.removeEventListener('submit', onSubmit);
      F.root = null; F.built = false;
    }
  };
  function onSubmit(e) {
    var f = e.target, inp, v;
    if (!f || !f.id) return;
    if (f.id === 'fm-idea-form' || f.id === 'fm-shop-form') {
      e.preventDefault(); inp = f.querySelector('input'); v = inp.value.replace(/\s+/g, ' ').trim();
      if (!v) return;
      inp.value = '';
      (f.id === 'fm-idea-form' ? addIdea(v) : addShop(v)).then(function (r) { if (!r) inp.value = v; });
    }
  }

  /* ---------- het blokje op Home ---------- */
  function homeCard() {
    var d, dinner = '', open = 0, mine = 0, sub, meta, wk, day, late = 0, tdn;
    ownerCheck();
    if (!member()) return '';
    ensureFresh();
    d = F.d;
    if (d && d.menu) { wk = d.menu.weeks[d.week]; day = wk && wk.days && wk.days[d.dow]; dinner = (day && day.dish) || ''; open = shop().items.filter(function (x) { return !x.done; }).length; tdn = dn(d.today); tasks().items.forEach(function (x) { if (!x.done && (x.to === me() || x.to === 'all')) { mine++; if (x.due && dn(x.due) <= tdn) late++; } }); }
    sub = !d ? t('fam.cardSub') : (dinner ? t('fam.tonight', { dish: dinner }) : t('fam.tonightNone'));
    meta = !d ? t('fam.cardMeta') : t('fam.cardCounts', { a: open, b: mine });
    return '<a class="gcard fam-home' + (late || (mine && d) ? ' is-turn' : '') + '" href="#/gezin"><span class="gthumb fam-thumb">' + IC.home + '</span><span class="gc-main"><span class="gc-name">' + esc(t('fam.title')) + '</span><span class="gc-sub">' + esc(sub) + '</span><span class="gc-meta">' + esc(meta) + '</span></span>' + (MAT.icon ? MAT.icon('chevron', 'gc-chev') : '') + '</a>';
  }
  MAT.fam = { homeCard: homeCard, icon: IC.home, state: function () { return F; } };
})();
