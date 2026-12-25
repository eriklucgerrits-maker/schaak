/* HEEO bev-ui.js (0.9.14) - Beverbende: het uitdaagscherm (#/bevnew) en het spelscherm (de partijroute voor type "beverbende").
   De telefoon krijgt van de server alleen zijn eigen zicht (pos.mc = jouw kaarten, pos.oc = die van de ander, pos.hd = jouw hand). Alles hier is opmaak en bediening;
   de regels en de computer draaien op de server. Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; };
  var AIDKEY = 'mat.bev.aid', BDGKEY = 'mat.bev.nobadge', ANKEY = 'mat.bev.noanim', MODE = null, SEL = -1, B = null, NEW = { opp: '', level: 2, rounds: 0, pre: '' }, FLY = null;   /* FLY = de afspeler die nu loopt (0.9.16) */

  /* ---------- hulpjes ---------- */
  function isSp(c) { return c === 'R' || c === 'S' || c === 'T'; }
  function aidOn() { try { return localStorage.getItem(AIDKEY) === '1'; } catch (e) { return false; } }
  function setAid(v) { try { localStorage.setItem(AIDKEY, v ? '1' : '0'); } catch (e) {} }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function badgeOn() { return lsGet(BDGKEY) !== '1'; }
  function animOn() { return lsGet(ANKEY) !== '1'; }
  function applyPrefs() { document.documentElement.classList.toggle('bv-nobadge', !badgeOn()); }
  function errMsg(e) { var k = 'err.' + (e && e.code), m = t(k); if (e && e.code === 'stale') return t('bev.err.stale'); return m === k ? t('err.generic') : m; }
  function nm(id) { if (id === 'cpu') return t('common.computer'); var u = S().user(id); return u ? u.name : '?'; }
  function av(u, cls) {
    var ph = u && u.avatarData, on = u && u.online ? 'av-online ' : '';
    if (ph) return '<span class="av av-photo ' + on + (cls || '') + '"><img alt="" src="' + esc(ph) + '"></span>';
    if (u && u.id === 'cpu') return '<span class="av av-cpu ' + (cls || '') + '">' + MAT.icon('chip') + '</span>';
    return '<span class="av ' + on + (cls || '') + '" data-h="' + (MAT.util.hash(u ? u.id : '?') % 5) + '">' + esc(MAT.util.initials(u && u.name)) + '</span>';
  }
  var IC = {
    R: '<svg class="bv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
    S: '<svg class="bv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    T: '<svg class="bv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 4h10a3 3 0 0 1 3 3v10"/><path d="M8.5 14h2.5M9.75 12.75v2.5"/></svg>'
  };
  function cname(c) { return isSp(c) ? t('bev.c.' + c) : String(c); }
  function cshort(c) { return isSp(c) ? t('bev.c.' + c + 'S') : String(c); }

  /* ---------- kaarten tekenen ---------- */
  /* c: '?' = gedekt, anders de waarde (0-9, R, S, T). o: { k: bekende waarde (geheugenhulp), cls, big } */
  /* 0.9.16: de kaarten zijn de echte plaatjes (img/cards/*.webp en back.svg). Laden ze niet (offline, eerste keer), dan zie je de getekende kaarten van 0.9.14. */
  var ART = { ok: false, tried: false };
  /* de pagina kan in een submap draaien (GitHub Pages): het adres van de plaatjes wordt van de pagina afgeleid */
  function artBase() { var b = document.baseURI || location.href; return b.replace(/[#?].*$/, '').replace(/[^\/]*$/, ''); }
  function ver() { return (MAT.VERSION && MAT.VERSION.version) || '0'; }
  function artUrl(c) { return artBase() + 'img/cards/' + c + '.webp?v=' + ver(); }
  function artProbe() {
    applyPrefs(); if (ART.tried) return; ART.tried = true;
    var url = artBase() + 'img/cards/back.svg?v=' + ver(), im = new Image();
    im.onload = function () { ART.ok = true; document.documentElement.style.setProperty('--bv-back-url', 'url("' + url + '")'); document.documentElement.classList.add('bv-art'); };
    im.onerror = function () { ART.ok = false; };
    im.src = url;
  }
  function aidBadge(k) { return k ? '<u class="bv-k ' + (isSp(k) ? 'bv-ksp' : 'bv-v' + k) + '">' + (k === 'T' ? '2x' : esc(k)) + '</u>' : ''; }
  function card(c, o) {
    o = o || {}; var cls = 'bv-card' + (o.cls ? ' ' + o.cls : '') + (o.big ? ' bv-big' : '');
    if (c === '?' || c === '' || c == null) return '<span class="' + cls + ' bv-back"><i class="bv-pat"></i><i class="bv-img bv-img-back"></i>' + aidBadge(o.k) + '</span>';
    if (isSp(c)) return '<span class="' + cls + ' bv-face bv-sp bv-s' + c + '" data-v="' + c + '"><i class="bv-img" style="background-image:url(\'' + artUrl(c) + '\')"></i>' + IC[c] + '<em>' + esc(cshort(c)) + '</em><i class="bv-badge">' + (c === 'T' ? '2x' : c) + '</i></span>';
    return '<span class="' + cls + ' bv-face bv-v' + c + '" data-v="' + c + '"><i class="bv-img" style="background-image:url(\'' + artUrl(c) + '\')"></i><b>' + c + '</b><i class="bv-ct">' + c + '</i><i class="bv-cb">' + c + '</i><i class="bv-badge">' + c + '</i></span>';
  }
  function slot(w, i, c, k, tap, hi) {
    var lab = c === '?' ? (k ? t('bev.cardKnown', { n: i + 1, c: cname(k) }) : t('bev.cardBack', { n: i + 1 })) : t('bev.cardN', { n: i + 1 }) + ': ' + cname(c);
    return '<button type="button" class="bv-slot' + (tap ? ' is-tap' : '') + (hi ? ' is-hi' : '') + '"' + (tap ? ' data-act="bev.tap" data-w="' + w + '" data-i="' + i + '"' : ' tabindex="-1" aria-disabled="true"') + ' aria-label="' + esc(lab) + '">' + card(c, { k: (c === '?' && k && aidOn()) ? k : '' }) + '</button>';
  }

  /* ---------- de stand ---------- */
  function load() {
    var d = S().games.get(B.id), me = S().me(); if (!d || d.type !== 'beverbende' || !d.pos || !me) return false;
    B.d = d; B.p = d.pos; B.me = me.id; B.oppId = d.w === me.id ? d.b : d.w; B.opp = S().user(B.oppId) || { id: B.oppId, name: '?' }; B.mc = d.pos.me; B.oc = B.mc === 'w' ? 'b' : 'w'; return true;
  }
  function myTurn() { var p = B.p; return B.d.status === 'active' && p.ph === 'play' && p.t === p.me; }
  function roundsTxt(p) { return p.rounds > 0 ? t('bev.roundOf', { n: p.rd, m: p.rounds }) : t('bev.round', { n: p.rd }); }
  function lastTurnHtml() {
    var p = B.p, lt = p.lt, n = nm(B.oppId), out = [], i, e, q;
    if (!lt || lt.c === p.me || B.d.status === 'pending') return '';
    if (!lt.done && p.t === lt.c && B.d.status === 'active' && p.ph === 'play') return '';   /* de ander is nog bezig: de animatie laat zien wat hij doet, de tekst volgt als zijn beurt klaar is */
    for (i = 0; i < lt.e.length; i++) {
      e = lt.e[i]; q = e.split(':');
      if (e === 'dr') out.push(t('bev.lt.dr'));
      else if (q[0] === 'd') out.push(t('bev.lt.d', { c: cname(q[1]) }));
      else if (q[0] === 'b') out.push(t('bev.lt.b', { n: +q[1] + 1, c: cname(q[2]) }));
      else if (q[0] === 'sw') out.push(t('bev.lt.sw', { n: +q[1] + 1, c: cname(q[2]) }));
      else if (q[0] === 'R') out.push(t('bev.lt.R.me', { i: +q[1] + 1, j: +q[2] + 1 }));
      else if (q[0] === 'S') out.push(t('bev.lt.S'));
      else if (e === 'T') out.push(t('bev.lt.T'));
      else if (e === 'k') out.push(t('bev.lt.k'));
    }
    return out.length ? '<p class="bv-lt"><b>' + esc(t('bev.lt.title', { name: n })) + ':</b> ' + esc(out.join(', ')) + '.</p>' : '';
  }
  /* welke plekken zijn net veranderd door de ander (om even te laten oplichten) */
  function highlights() {
    var p = B.p, lt = p.lt, hi = { me: [], opp: [] }, i, q;
    if (!lt || lt.c === p.me) return hi;
    for (i = 0; i < lt.e.length; i++) { q = lt.e[i].split(':'); if (q[0] === 'R') { hi.me.push(+q[2]); hi.opp.push(+q[1]); } else if (q[0] === 'b' || q[0] === 'sw') hi.opp.push(+q[1]); }
    return hi;
  }
  function statusText() {
    var d = B.d, p = B.p, n = nm(B.oppId), s = '';
    if (d.status === 'pending') return d.challenger === B.me ? t('bev.s.pending.me', { name: n }) : t('bev.s.pending.you', { name: n });
    if (d.status === 'declined') return t('err.not_active');
    if (d.status === 'finished') return overTitle() + ' - ' + t('reason.' + (d.reason || 'ended'));
    if (p.ph === 'init') return p.rdy[p.me] ? t('bev.s.init.wait', { name: n }) : t('bev.s.init');
    if (p.ph === 'between') {
      var f = p.fin || {}, a = f['s' + p.me], b = f['s' + B.oc];
      s = t('bev.between.title', { n: p.rd }) + ': ' + (a === b ? t('bev.between.tie') : t('bev.between.lowest', { name: a < b ? t('common.you') : n }));
      return p.rdy[p.me] ? s + '<span class="st-sub">' + esc(t('bev.between.wait', { name: n })) + '</span>' : s;
    }
    if (myTurn()) {
      if (p.sub === 'start') s = MODE === 'take' ? t('bev.s.take') : t('bev.s.start');
      else if (p.sub === 'hand') {
        if (MODE === 'rown') s = t('bev.s.pickOwn'); else if (MODE === 'ropp') s = t('bev.s.pickOpp', { name: n }); else if (MODE === 'pk') s = t('bev.s.pickPeek');
        else s = isSp(p.hd) ? t('bev.s.hand.' + p.hd) : t('bev.s.hand.num');
        if (p.two && !MODE) s += '<span class="st-sub">' + esc(t('bev.s.hand.two')) + '</span>';
      } else s = p.pk ? t('bev.s.peeked') : (p.can.knock ? t('bev.s.end') : (p.kn ? t('bev.s.end.plain') : t('bev.s.end.noKnock', { name: n })));
    } else s = p.hd === '?' ? t('bev.s.their.hand', { name: n }) : t('bev.s.their', { name: n });
    if (p.kn && p.ph === 'play') s += '<span class="st-sub">' + esc(p.kn === p.me ? t('bev.s.knocked.me', { name: n }) : t('bev.s.knocked.you', { name: n })) + '</span>';
    return s;
  }
  function overTitle() {
    var d = B.d; if (d.result === '1/2-1/2') return t('bev.over.draw');
    return (d.result === '1-0') === (B.mc === 'w') ? t('bev.over.win') : t('bev.over.lose', { name: nm(B.oppId) });
  }
  function scoreRows() {
    var p = B.p, h = '', i, a, b;
    if (!p.rs || !p.rs.length) return '';
    for (i = 0; i < p.rs.length; i++) { a = p.rs[i][p.me === 'w' ? 0 : 1]; b = p.rs[i][p.me === 'w' ? 1 : 0]; h += '<tr><td>' + (i + 1) + '</td><td class="' + (a < b ? 'bv-lo' : '') + '">' + a + '</td><td class="' + (b < a ? 'bv-lo' : '') + '">' + b + '</td></tr>'; }
    h += '<tr class="bv-tot"><td>' + esc(t('bev.score.total')) + '</td><td class="' + (p.tt[p.me] < p.tt[B.oc] ? 'bv-lo' : '') + '">' + p.tt[p.me] + '</td><td class="' + (p.tt[B.oc] < p.tt[p.me] ? 'bv-lo' : '') + '">' + p.tt[B.oc] + '</td></tr>';
    return '<table class="bv-scores"><thead><tr><th>' + esc(t('bev.score.round')) + '</th><th>' + esc(t('bev.score.you')) + '</th><th>' + esc(nm(B.oppId)) + '</th></tr></thead><tbody>' + h + '</tbody></table>';
  }
  function actionsHtml() {
    var d = B.d, p = B.p, h = '', btn = function (cls, act, txt, extra) { return '<button type="button" class="btn ' + cls + '" data-act="' + act + '"' + (extra || '') + '>' + esc(txt) + '</button>'; };
    if (d.status === 'pending') return d.challenger === B.me ? btn('btn-ghost', 'bev.respond', t('home.withdraw'), ' data-a="0"') : btn('btn-primary', 'bev.respond', t('home.accept'), ' data-a="1"') + btn('btn-ghost', 'bev.respond', t('home.decline'), ' data-a="0"');
    if (d.status === 'finished') return btn('btn-primary', 'bev.rematch', t('bev.over.rematch')) + '<a class="btn btn-ghost" href="#/home">' + esc(t('bev.over.home')) + '</a>';
    if (p.ph === 'init') return p.rdy[p.me] ? '' : btn('btn-primary', 'bev.go', t('bev.btn.ready'), ' data-m="ready"');
    if (p.ph === 'between') return p.rdy[p.me] ? '' : btn('btn-primary', 'bev.go', t('bev.btn.next'), ' data-m="next"') + (p.rounds === 0 ? btn('btn-ghost', 'bev.stop', t('bev.btn.stop')) : '');
    if (!myTurn()) return '';
    if (p.sub === 'start') return MODE ? btn('btn-ghost', 'bev.mode', t('bev.btn.back'), ' data-m=""') : '';
    if (p.sub === 'hand') {
      if (MODE) return btn('btn-ghost', 'bev.mode', t('bev.btn.back'), ' data-m=""');
      return btn('btn-ghost', 'bev.go', t('bev.btn.discard'), ' data-m="d"') + (isSp(p.hd) ? btn('btn-primary', 'bev.use', t('bev.use.' + p.hd)) : '');
    }
    return btn('btn-primary', 'bev.go', t('bev.btn.pass'), ' data-m="pass"') + (p.can.knock ? btn('btn-ghost bv-knock', 'bev.go', t('bev.btn.knock'), ' data-m="knock"') : '');
  }
  /* de hele tafel */
  function boardHtml() {
    var d = B.d, p = B.p, me = p.me, hi = highlights(), act = d.status === 'active', mine = myTurn(), i, h = '', tapOwn = false, tapOpp = false, tapDk = false, tapDc = false, rev = (p.ph === 'between' || d.status === 'finished'), fin = p.fin, mc = p.mc, oc = p.oc;
    if (d.status === 'pending') { mc = '????'; oc = '????'; }   /* een uitdaging die nog niet is geaccepteerd: nog niets laten zien */
    if (mine && p.sub === 'start') { tapDk = true; tapDc = !isSp(p.dc) && !!p.dc; tapOwn = MODE === 'take'; if (MODE === 'take') { tapDk = false; tapDc = true; } }
    if (mine && p.sub === 'hand') { if (!isSp(p.hd)) tapOwn = true; else if (MODE === 'rown' || MODE === 'pk') tapOwn = true; else if (MODE === 'ropp') tapOpp = true; }
    var strip = '<div class="bv-strip"><span class="bv-rd">' + esc(roundsTxt(p)) + '</span>' + (p.rs && p.rs.length ? '<span class="bv-tt">' + esc(t('bev.score.you')) + ' <b>' + p.tt[me] + '</b> &middot; ' + esc(nm(B.oppId)) + ' <b>' + p.tt[B.oc] + '</b></span>' : '') + '</div>';
    var who = '<div class="bv-who">' + av(B.opp, B.p.t === B.oc && act && p.ph === 'play' ? 'av-turn' : '') + '<b>' + esc(nm(B.oppId)) + '</b>' + (B.d.level && B.oppId === 'cpu' ? '<small class="bv-lv">' + esc(t('bev.lvl.' + B.d.level)) + '</small>' : '') + (rev && fin ? '<span class="bv-sum">' + fin['s' + B.oc] + '</span>' : '') + '</div>';
    var orow = '', mrow = '';
    for (i = 0; i < 4; i++) orow += slot('opp', i, oc.charAt(i), '', tapOpp, hi.opp.indexOf(i) >= 0);
    for (i = 0; i < 4; i++) mrow += slot('me', i, mc.charAt(i), p.mk.charAt(i) === '-' ? '' : p.mk.charAt(i), tapOwn, hi.me.indexOf(i) >= 0);
    var dk = '<button type="button" class="bv-pile bv-dk' + (tapDk ? ' is-tap' : '') + '"' + (tapDk ? ' data-act="bev.tap" data-w="dk" data-i="0"' : ' tabindex="-1" aria-disabled="true"') + ' aria-label="' + esc(t('bev.draw')) + '">' + (p.dkn > 0 ? '<span class="bv-st"></span><span class="bv-st"></span>' + card('?') : '<span class="bv-empty"></span>') + '<small>' + esc(t('bev.draw')) + '</small></button>';
    var dc = '<button type="button" class="bv-pile bv-dc' + (tapDc ? ' is-tap' : '') + (MODE === 'take' ? ' is-sel' : '') + '"' + (tapDc ? ' data-act="bev.tap" data-w="dc" data-i="0"' : ' tabindex="-1" aria-disabled="true"') + ' aria-label="' + esc(t('bev.discard')) + '">' + (p.dc ? card(p.dc) : '<span class="bv-empty"></span>') + '<small>' + esc(t('bev.discard')) + '</small></button>';
    var hand = '';
    if (p.hd && act && p.ph === 'play') hand = '<div class="bv-pile bv-hd"><span class="bv-lift">' + card(p.hd === '?' ? '?' : p.hd) + '</span><small>' + esc(p.t === me ? t('bev.hand') : t('bev.theirHand')) + '</small></div>';
    else hand = '<div class="bv-pile bv-hd bv-none" aria-hidden="true"><span class="bv-empty"></span><small>' + esc(t('bev.hand')) + '</small></div>';
    var mine2 = '<div class="bv-who bv-me">' + av(S().user(B.me), mine ? 'av-turn' : '') + '<b>' + esc(t('bev.yours')) + '</b>' + (rev && fin ? '<span class="bv-sum">' + fin['s' + me] + '</span>' : '') + '</div>';
    h = strip + '<div class="bv-side bv-opp">' + who + '<div class="bv-row' + (tapOpp ? ' is-pick' : '') + '">' + orow + '</div></div>' +
      '<div class="bv-table">' + dk + dc + hand + '</div>' +
      '<div class="bv-status" id="bv-status" aria-live="polite">' + statusText() + '</div>' + lastTurnHtml() +
      '<div class="bv-side bv-mine">' + mine2 + '<div class="bv-row' + (tapOwn ? ' is-pick' : '') + (B.flip ? ' bv-flip' : '') + '">' + mrow + '</div></div>' +
      (p.ph === 'between' || (d.status === 'finished' && p.rs && p.rs.length) ? scoreRows() : '') +
      '<div class="bv-actions" id="bv-actions">' + actionsHtml() + '</div>';
    return h;
  }
  function paint() {
    var root = B.root.querySelector('#bv-root'), title = B.root.querySelector('#g-title'), tt = t('game.name.beverbende') + ' - ' + nm(B.oppId), html;
    if (title && title.textContent !== tt) title.textContent = tt;
    if (B.hold) return;                          /* een animatie loopt: het bord blijft op de stand van voor de beurt staan */
    html = boardHtml(); B.shown = true; B.paintedPh = B.p ? B.p.ph : ''; B.prevTop = B.p && B.p.dc ? B.p.dc.slice(-1) : '';
    if (root && root.__h !== html) { root.__h = html; root.innerHTML = html; }
  }
  /* ---------- animaties (0.9.16) ---------- */
  function ctxFor(actor, events, extra) {
    var c = { off: !animOn(), find: function (sel, all) { return all ? B.root.querySelectorAll(sel) : B.root.querySelector(sel); }, cardHtml: card, actor: actor, events: events, mine: actor === 'me', say: function (k) { return t('bev.say.' + k, { name: nm(actor === 'me' ? B.me : B.oppId) }); } };
    var k; if (extra) for (k in extra) c[k] = extra[k]; return c;
  }
  function parseEvents(list) { var out = [], i; for (i = 0; i < (list || []).length; i++) out.push({ raw: list[i], q: list[i].split(':') }); return out; }
  function holdBoard() { if (B) B.hold = true; }
  function stopFly() { if (B) { B.queue = []; B.running = false; } if (FLY) { try { FLY.stop(); } catch (e) {} FLY = null; } if (B) B.hold = false; }
  /* Een beurt van de ander komt vaak in stukken binnen (de app vraagt de stand elke 2,5 seconde op: eerst "dr", een moment later "d:5" en de afronding). We onthouden daarom niet alleen WELKE beurt
     we zagen (seenN) maar ook HOEVEEL gebeurtenissen daarvan al getoond zijn (seenE). Nieuwe stukken komen achter de lopende animatie in een wachtrij (B.queue); het bord blijft zo lang vastgehouden. */
  function newEvents(lt) { if (!lt) return []; return lt.e.slice(lt.n === B.seenN ? (B.seenE || 0) : 0); }
  function runQueue() {
    if (!B || B.running || !B.queue.length) return;
    B.running = true; var job = B.queue.shift(), ctx = ctxFor('opp', job.evs, { top: job.top, hand: '?' });
    if (!MAT.bevAnim || MAT.bevAnim.reduced() || ctx.off) { B.running = false; releaseQueue(); return; }
    FLY = MAT.bevAnim.play(ctx); var mine = FLY;
    FLY.done.then(function () { if (FLY === mine) FLY = null; if (!B) return; B.running = false; if (B.queue.length) runQueue(); else releaseQueue(); });
  }
  function releaseQueue() { if (!B) return; B.hold = false; B.running = false; paint(); }
  function playOpp(p) {
    var lt = p.lt, fresh = newEvents(lt);
    if (!lt || !MAT.bevAnim || MAT.bevAnim.reduced() || !animOn() || !fresh.length) { if (lt) { B.seenN = lt.n; B.seenE = lt.e.length; } return false; }
    B.seenN = lt.n; B.seenE = lt.e.length; if (!B.shown) return false;
    B.queue = B.queue || []; B.queue.push({ evs: parseEvents(fresh), top: B.prevTop || '' });
    holdBoard(); runQueue(); return true;
  }
  function refresh() {
    if (!B || !load()) { MAT.go('home'); return; }
    var p = B.p;   /* een gekozen modus (open kaart nemen, ruilen, spieken) geldt alleen op het juiste moment van je eigen beurt */
    if (!myTurn() || (MODE === 'take' && p.sub !== 'start') || (MODE && MODE !== 'take' && p.sub !== 'hand')) { MODE = null; SEL = -1; }
    B.flip = (p.ph === 'between' && B.prevPh !== 'between'); B.prevPh = p.ph;
    /* een beurt van de ander die we nog niet hebben laten zien: speel hem af op het bord van VOOR die beurt; de nieuwe stand verschijnt pas daarna */
    /* de eerste beurt van de computer (hij begint) hoort bij het nieuwe spelbord, niet bij het beginscherm waarop je je kaarten onthield: die beurt komt meteen als stand binnen */
    var fresh = !!(p.lt && p.lt.c !== p.me && B.shown && B.paintedPh !== 'init' && newEvents(p.lt).length);
    if (fresh) { if (!playOpp(p) && !B.hold) paint(); }
    else if (!B.hold) { if (p.lt) { B.seenN = p.lt.n; B.seenE = p.lt.e.length; } paint(); }
    afterRefresh();
  }
  function afterRefresh() {
    var d = B.d;
    if (B.hiT) { clearTimeout(B.hiT); B.hiT = 0; }
    if (B.flip) B.hiT = setTimeout(function () { if (B) { B.flip = false; paint(); } }, 900);
    if (d.status === 'finished') {
      var k = 'mat.seen.' + d.id, seen = false; try { seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) {}
      if (!seen && !B.busy) setTimeout(showOver, 350);
    }
  }
  function showOver() {
    if (!B || !B.d || B.d.status !== 'finished') return; var d = B.d, p = B.p, win = d.result !== '1/2-1/2' && (d.result === '1-0') === (B.mc === 'w');
    MAT.ui.sheet('<div class="over"><div class="over-mark ' + (d.result === '1/2-1/2' ? 'is-draw' : win ? 'is-win' : 'is-loss') + '">' + MAT.icon(d.result === '1/2-1/2' ? 'half' : 'crown') + '</div><h2 class="sheet-title center">' + esc(overTitle()) + '</h2><p class="sheet-text center">' + esc(t('reason.' + (d.reason || 'ended'))) + '</p>' +
      (p.rs && p.rs.length ? '<h3 class="rank-mode">' + esc(t('bev.over.totals')) + '</h3>' + scoreRows() : '') +
      '<div class="btn-stack"><button type="button" class="btn btn-primary" data-act="bev.rematch">' + esc(t('bev.over.rematch')) + '</button><a class="btn btn-ghost" href="#/home" data-act="ui.closeSheet">' + esc(t('bev.over.home')) + '</a></div></div>');
  }

  /* ---------- zetten versturen ---------- */
  /* wat een eigen zet als animatie betekent (gebeurtenissen in dezelfde vorm als p.lt.e). Welke kaart je trok of welke oude kaart open ging weet de telefoon pas als de server antwoordt:
     de beweging begint meteen, de kaart draait open zodra het antwoord (ctx.after$) er is. */
  function ownEvents(mv, p) {
    var q = mv.split(':'), a = q[0];
    if (a === 'draw') return ['dr'];
    if (a === 'b') return ['b:' + q[1] + ':?'];
    if (a === 'd') return ['d:' + p.hd];
    if (a === 's') return ['sw:' + q[1] + ':?'];
    if (a === 'r') return ['R:' + q[1] + ':' + q[2]];
    if (a === 'p') return ['S:' + q[1]];
    if (a === 't') return ['T'];
    if (a === 'knock') return ['k'];
    return [];
  }
  async function send(mv) {
    if (!B || B.busy) return; B.busy = true;
    var keep = false, before = B.p, evs = ownEvents(mv, before), top = before.dc ? before.dc.slice(-1) : '', own = null, ctx = null;
    try {
      if (evs.length && MAT.bevAnim && !MAT.bevAnim.reduced() && animOn() && B.shown) {
        stopFly();
        ctx = ctxFor('me', parseEvents(evs), { top: top, hand: before.hd });
        ctx.after$ = new Promise(function (res) { ctx._res = res; });
        holdBoard(); own = MAT.bevAnim.play(ctx); FLY = own;
      }
      await S().moves.submit(B.id, mv, B.d.ply, false);
      if (ctx) { var d = S().games.get(B.id), pp = d && d.pos ? d.pos : {}; ctx._res({ hd: pp.hd || '', dc: pp.dc ? pp.dc.slice(-1) : '' }); }
    } catch (e) { MAT.ui.toast(errMsg(e)); keep = true; if (ctx && ctx._res) ctx._res({}); stopFly(); }
    if (B) {
      B.busy = false; if (!keep) { MODE = null; SEL = -1; }
      var finish = function () { if (B) { if (FLY === own) FLY = null; B.hold = false; refresh(); } };
      if (own && FLY === own) { own.done.then(finish, finish); } else { finish(); }
    }
  }
  /* een tik op het scherm tijdens een animatie: meteen naar de eindstand */
  document.addEventListener('pointerdown', function () { if (FLY && B) { stopFly(); paint(); } }, true);
  MAT.act['bev.tap'] = function (el) {
    if (!B || B.busy || !myTurn()) return; var w = el.getAttribute('data-w'), i = parseInt(el.getAttribute('data-i'), 10), p = B.p;
    if (p.sub === 'start') {
      if (w === 'dk') { send('draw'); return; }
      if (w === 'dc') { if (isSp(p.dc) || !p.dc) return; MODE = MODE === 'take' ? null : 'take'; paint(); return; }
      if (w === 'me' && MODE === 'take') { send('b:' + i); return; }
    } else if (p.sub === 'hand') {
      if (w === 'me') {
        if (!isSp(p.hd)) { send('s:' + i); return; }
        if (MODE === 'rown') { SEL = i; MODE = 'ropp'; paint(); return; }
        if (MODE === 'pk') { send('p:' + i); return; }
      }
      if (w === 'opp' && MODE === 'ropp') { send('r:' + SEL + ':' + i); return; }
    }
  };
  MAT.act['bev.go'] = function (el) { var m = el.getAttribute('data-m'); if (m) send(m); };
  MAT.act['bev.mode'] = function () { MODE = null; SEL = -1; if (B) paint(); };
  MAT.act['bev.use'] = function () {
    if (!B || !myTurn() || B.p.sub !== 'hand') return; var h = B.p.hd;
    if (h === 'R') { MODE = 'rown'; paint(); } else if (h === 'S') { MODE = 'pk'; paint(); } else if (h === 'T') send('t');
  };
  MAT.act['bev.stop'] = async function () {
    if (!B) return; if (!(await MAT.ui.confirmDlg({ title: t('bev.btn.stop'), text: t('bev.between.lowest', { name: B.p.tt[B.p.me] <= B.p.tt[B.oc] ? t('common.you') : nm(B.oppId) }), ok: t('bev.btn.stop'), danger: true }))) return;
    send('stop');
  };
  MAT.act['bev.respond'] = async function (el) {
    if (!B) return; var yes = el.getAttribute('data-a') === '1';
    try { await S().games.respond(B.id, yes); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (yes) refresh(); else MAT.go('home');
  };
  MAT.act['bev.rematch'] = async function () {
    if (!B) return; MAT.ui.closeSheet(true); var opp = B.oppId, lvl = B.d.level, rounds = B.p.rounds, col = B.mc === 'w' ? 'b' : 'w';
    try { var g = await S().games.challenge(opp, col, lvl, 'beverbende', { rounds: rounds }); if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('bev.new.sent')); MAT.go('home'); } }
    catch (e) { if (e.code === 'pair_busy') MAT.go('game/' + e.gameId); else MAT.ui.toast(errMsg(e)); }
  };
  MAT.act['bev.rules'] = function () {
    var h = '', i; for (i = 1; i <= 7; i++) h += '<p class="bv-rule">' + esc(t('bev.r.' + i)) + '</p>';
    MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('bev.r.title')) + '</h2><div class="bv-rules">' + h + '</div><button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
  };
  MAT.act['bev.more'] = function () {
    if (!B) return; var act = B.d.status === 'active', cpu = B.oppId === 'cpu', canEnd = cpu && S().games && typeof S().games.end === 'function';
    MAT.ui.sheet('<div class="menu"><button type="button" class="menu-item" data-act="bev.rules">' + MAT.icon('info') + '<span>' + esc(t('bev.btn.rules')) + '</span></button>' +
      '<label class="menu-item bv-aid"><span class="bv-aid-t"><b>' + esc(t('bev.aid')) + '</b><small>' + esc(t('bev.aid.sub')) + '</small></span><input type="checkbox" class="tog" role="switch" data-bev="aid"' + (aidOn() ? ' checked' : '') + '></label>' +
      '<label class="menu-item bv-aid"><span class="bv-aid-t"><b>' + esc(t('bev.badge')) + '</b><small>' + esc(t('bev.badge.sub')) + '</small></span><input type="checkbox" class="tog" role="switch" data-bev="badge"' + (badgeOn() ? ' checked' : '') + '></label>' +
      '<label class="menu-item bv-aid"><span class="bv-aid-t"><b>' + esc(t('bev.anim')) + '</b><small>' + esc(t('bev.anim.sub')) + '</small></span><input type="checkbox" class="tog" role="switch" data-bev="anim"' + (animOn() ? ' checked' : '') + '></label>' +
      (B.oppId !== 'cpu' ? '<button type="button" class="menu-item" data-act="pick.game" data-opp="' + esc(B.oppId) + '">' + MAT.icon('swords') + '<span>' + esc(t('game.otherWith', { name: nm(B.oppId) })) + '</span></button>' : '') + '</div>' +
      (act ? '<div class="menu menu-danger"><button type="button" class="menu-item danger" data-act="bev.resign">' + MAT.icon('flag') + '<span>' + esc(t(canEnd ? 'bev.more.end' : 'bev.more.resign')) + '</span></button></div>' : '') +
      '<button type="button" class="btn btn-ghost btn-block" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button>');
  };
  MAT.act['bev.resign'] = async function () {
    if (!B) return; MAT.ui.closeSheet(true); await MAT.util.sleep(240);
    var cpu = B.oppId === 'cpu', useEnd = cpu && S().games && typeof S().games.end === 'function';
    if (!(await MAT.ui.confirmDlg({ title: t(useEnd ? 'bev.more.end' : 'bev.more.resign'), text: t('game.resignQ'), ok: t(useEnd ? 'bev.more.end' : 'bev.more.resign'), danger: true }))) return;
    try { if (useEnd) await S().games.end(B.id); else await S().games.resign(B.id); } catch (e) { MAT.ui.toast(errMsg(e)); }
    if (B) refresh();
  };
  document.addEventListener('change', function (e) {
    var el = e.target, k = el && el.getAttribute ? el.getAttribute('data-bev') : null; if (!k) return;
    if (k === 'aid') { setAid(!!el.checked); if (B) { var r = B.root.querySelector('#bv-root'); if (r) r.__h = ''; paint(); } }
    else if (k === 'badge') { lsSet(BDGKEY, el.checked ? '0' : '1'); applyPrefs(); }
    else if (k === 'anim') { lsSet(ANKEY, el.checked ? '0' : '1'); }
  });

  /* ---------- het spelscherm als route (hangt in MAT.boardGames.routes.beverbende; pages.js kiest die op basis van het type) ---------- */
  var route = {
    html: function () {
      return '<header class="topbar"><a class="icon-btn" href="#/home" aria-label="' + esc(t('common.back')) + '">' + MAT.icon('back') + '</a><h1 class="tb-title" id="g-title"></h1><span class="tb-right"><button type="button" class="icon-btn" data-act="bev.more" aria-label="' + esc(t('common.more')) + '">' + MAT.icon('more') + '</button></span></header>' +
        '<div class="game-layout game-beverbende"><div class="game-main"><div class="bv" id="bv-root"></div></div><aside class="game-side"><section class="game-chat" id="g-chat" hidden></section></aside></div>';
    },
    mount: function (root, r) {
      B = { id: r.id, root: root, busy: false, d: null, p: null, prevPh: '', flip: false, hiT: 0, queue: [], running: false, hold: false, seenN: 0, seenE: 0, shown: false, prevTop: '' }; MODE = null; SEL = -1;
      if (!load()) { MAT.go('home'); return; }
      B.prevPh = B.p.ph; B.seenN = (B.p.lt && B.p.lt.n) || 0; B.seenE = (B.p.lt && B.p.lt.e.length) || 0; artProbe(); paint(); afterRefresh();
      if (MAT.chat && MAT.chat.mountInline && B.oppId !== 'cpu') { var cb = root.querySelector('#g-chat'); if (cb) MAT.chat.mountInline(cb, B.oppId); }
    },
    update: function () { if (!B || B.busy) return; refresh(); },
    leave: function () { stopFly(); if (MAT.bevAnim) MAT.bevAnim.clear(); if (MAT.chat && MAT.chat.destroyInline) MAT.chat.destroyInline(); if (B && B.hiT) clearTimeout(B.hiT); B = null; MODE = null; SEL = -1; }
  };
  MAT.boardGames = MAT.boardGames || {}; MAT.boardGames.routes = MAT.boardGames.routes || {}; MAT.boardGames.routes.beverbende = route;

  /* ================= uitdagen (#/bevnew of #/bevnew/<speler>) ================= */
  var CHIPS = [0, 1, 2, 3, 4, 5, 6, 8, 10];
  function oppRows() {
    var me = S().me(), users = S().users().filter(function (u) { return me && u.id !== me.id; }), all = users.concat([{ id: 'cpu', name: t('common.computer') }]);
    return '<div class="group" role="radiogroup" aria-label="' + esc(t('bev.new.opp')) + '">' + all.map(function (u) {
      var busy = u.id !== 'cpu' ? S().games.activeWith(u.id, 'beverbende') : null, on = NEW.opp === u.id;
      if (busy) return '<a class="row" href="#/game/' + esc(busy.id) + '">' + av(u) + '<span class="row-main"><span class="row-title">' + esc(u.name) + '</span><span class="row-sub">' + esc(t('bev.new.busy')) + '</span></span><span class="chip">' + esc(t('new.busy')) + '</span></a>';
      return '<button type="button" class="row row-btn' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="bev.opp" data-id="' + esc(u.id) + '">' + av(u) + '<span class="row-main"><span class="row-title">' + esc(u.name) + '</span>' + (u.id === 'cpu' ? '<span class="row-sub">' + esc(t('bev.new.cpuNote')) + '</span>' : '') + '</span><span class="bv-radio' + (on ? ' on' : '') + '" aria-hidden="true"></span></button>';
    }).join('') + '</div>';
  }
  function levelRows() {
    return '<h2 class="h-section">' + esc(t('bev.new.level')) + '</h2><div class="group" role="radiogroup">' + [1, 2, 3].map(function (l) {
      var on = NEW.level === l; return '<button type="button" class="row row-btn' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="bev.level" data-l="' + l + '"><span class="row-main"><span class="row-title">' + esc(t('bev.lvl.' + l)) + '</span><span class="row-sub">' + esc(t('bev.lvl.' + l + '.sub')) + '</span></span><span class="bv-radio' + (on ? ' on' : '') + '" aria-hidden="true"></span></button>';
    }).join('') + '</div>';
  }
  function roundsHtml() {
    var chips = CHIPS.map(function (n) { return '<button type="button" class="bn-chip' + (NEW.rounds === n ? ' on' : '') + '" role="radio" aria-checked="' + (NEW.rounds === n) + '" data-act="bev.rounds" data-n="' + n + '">' + esc(n === 0 ? t('bev.new.infinite') : String(n)) + '</button>'; }).join('');
    var lab = NEW.rounds === 0 ? t('bev.new.infinite') : (NEW.rounds === 1 ? t('bev.new.roundsOne') : t('bev.new.roundsN', { n: NEW.rounds }));
    return '<h2 class="h-section">' + esc(t('bev.new.rounds')) + '</h2><div class="group bn-rounds"><div class="bn-chips" role="radiogroup">' + chips + '</div><div class="bn-step"><button type="button" class="bn-pm" data-act="bev.step" data-d="-1" aria-label="-"' + (NEW.rounds <= 0 ? ' disabled' : '') + '>&minus;</button><b class="bn-val" aria-live="polite">' + esc(lab) + '</b><button type="button" class="bn-pm" data-act="bev.step" data-d="1" aria-label="+"' + (NEW.rounds >= 20 ? ' disabled' : '') + '>+</button></div><p class="bn-hint">' + esc(t('bev.new.roundsHint')) + '</p></div>';
  }
  function newBody() {
    var cpu = NEW.opp === 'cpu', ready = !!NEW.opp;
    return '<h2 class="h-section">' + esc(t('bev.new.opp')) + '</h2>' + oppRows() + (cpu ? levelRows() : '') + roundsHtml() +
      '<button type="button" class="btn btn-primary btn-block bn-go" data-act="bev.start"' + (ready ? '' : ' disabled') + '>' + esc(t(cpu ? 'bev.new.start' : 'bev.new.send')) + '</button>' + (ready ? '' : '<p class="fine center bn-pick">' + esc(t('bev.new.pick')) + '</p>');
  }
  function paintNew() { var el = document.getElementById('bn-body'); if (el) { var h = newBody(); if (el.__h !== h) { el.__h = h; el.innerHTML = h; } } }
  MAT.routes.bevnew = {
    html: function (r) {
      if (r && r.id && NEW.pre !== r.id) { NEW.pre = r.id; if (r.id === 'cpu' || S().user(r.id)) NEW.opp = r.id; }
      if (!r || !r.id) NEW.pre = '';
      return '<header class="topbar"><a class="icon-btn" href="#/play" aria-label="' + esc(t('common.back')) + '">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(t('bev.new.title')) + '</h1><span class="tb-right"><button type="button" class="icon-btn" data-act="bev.rules" aria-label="' + esc(t('bev.btn.rules')) + '">' + MAT.icon('info') + '</button></span></header><div id="bn-body">' + newBody() + '</div>';
    },
    mount: function (root) { var el = root.querySelector('#bn-body'); if (el) el.__h = newBody(); },
    update: function () { paintNew(); }
  };
  MAT.act['bev.opp'] = function (el) { NEW.opp = el.getAttribute('data-id'); paintNew(); };
  MAT.act['bev.level'] = function (el) { NEW.level = parseInt(el.getAttribute('data-l'), 10) || 2; paintNew(); };
  MAT.act['bev.rounds'] = function (el) { NEW.rounds = parseInt(el.getAttribute('data-n'), 10) || 0; paintNew(); };
  MAT.act['bev.step'] = function (el) { var d = parseInt(el.getAttribute('data-d'), 10) || 0; NEW.rounds = Math.max(0, Math.min(20, NEW.rounds + d)); paintNew(); };
  MAT.act['bev.pick'] = function (el) { MAT.ui.closeSheet(true); MAT.go('bevnew/' + (el.getAttribute('data-opp') || '')); };
  MAT.act['bev.start'] = async function (el) {
    if (!NEW.opp) return; el.disabled = true; var opp = NEW.opp;
    try {
      var g = await S().games.challenge(opp, 'r', NEW.level, 'beverbende', { rounds: NEW.rounds });
      if (opp === 'cpu') MAT.go('game/' + g.id); else { MAT.ui.toast(t('bev.new.sent')); MAT.go('home'); }
    } catch (e) {
      if (e.code === 'pair_busy' && e.gameId) { MAT.go('game/' + e.gameId); return; }
      el.disabled = false; MAT.ui.toast(e.code === 'game_disabled' ? t('err.game_disabled') : errMsg(e));
    }
  };
  MAT.bev = { card: card, aidOn: aidOn };
})();
