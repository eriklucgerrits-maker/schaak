/* MAT push.js - meldingen in de app (0.9.5): aanzetten, voorkeuren, test, en het herstellen van het abonnement.
   De server stuurt een versleuteld bericht via Apple of Google; de service worker (sw.js) toont het.
   Op iPhone en iPad werkt dit alleen als MAT op het beginscherm staat en vanaf het icoon is geopend (iOS 16.4 of nieuwer).
   Alleen ASCII: speciale tekens staan als \u-code. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  function t(k, p) { return MAT.t(k, p); }
  function esc(s) { return MAT.util.esc(s); }
  function S() { return MAT.store; }
  var TIPK = 'mat.tip.push', CHK = 'mat.push.chk', FLAG = 'mat.push.on.', CATS = ['chat', 'turn', 'invite', 'takeback', 'draw', 'over', 'time', 'fam', 'rem'];
  var BELL = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>';

  /* ---------- wat kan dit toestel? ---------- */
  function caps() {
    var ua = navigator.userAgent || '', ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var standalone = !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
    return { ios: ios, standalone: standalone, api: ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window), server: !!(S() && S().push) };
  }
  /* nosrv | install | unsupported | denied | default | granted */
  function kindOf(c) {
    if (!c.server) return 'nosrv';
    if (c.ios && !c.standalone) return 'install';
    if (!c.api) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return Notification.permission === 'granted' ? 'granted' : 'default';
  }
  function me() { try { var m = S() && S().me && S().me(); return m || null; } catch (e) { return null; } }
  function flagKey() { var m = me(); return m ? FLAG + m.id : null; }
  function flagOn() { try { var k = flagKey(); return !!k && localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function setFlag(on) { try { var k = flagKey(); if (!k) return; if (on) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) {} }

  /* ---------- hulpjes ---------- */
  function u8(b64) { var s = String(b64).replace(/-/g, '+').replace(/_/g, '/'), raw, out, i; while (s.length % 4) s += '='; raw = atob(s); out = new Uint8Array(raw.length); for (i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; }
  function b64(buf) { var u = new Uint8Array(buf), s = '', i; for (i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function within(p, ms) { return new Promise(function (res, rej) { var done = false, tm = setTimeout(function () { if (!done) { done = true; rej(new Error('timeout')); } }, ms); p.then(function (v) { if (!done) { done = true; clearTimeout(tm); res(v); } }, function (e) { if (!done) { done = true; clearTimeout(tm); rej(e); } }); }); }
  function getReg() { return within(navigator.serviceWorker.getRegistration().then(function (r) { return r && r.active ? r : navigator.serviceWorker.ready; }), 10000); }
  function curSub() { return getReg().then(function (r) { return r.pushManager.getSubscription(); }); }
  function sameKey(sub, key) { try { var k = sub.options && sub.options.applicationServerKey; return !k || b64(k) === key; } catch (e) { return true; } }
  function device() { var ua = navigator.userAgent || ''; return /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Toestel'; }
  function codeErr(c) { var e = new Error(c); e.code = c; return e; }
  function errText(e) { var k = 'push.err.' + (e && e.code), m = t(k); return m === k ? t('push.err.generic') : m; }
  function ago(ts) { var m = Math.round((Date.now() - ts) / 60000); if (m < 2) return t('solo.justNow'); if (m < 60) return t('adm.minAgo', { n: m }); if (m < 1440) return t('adm.hrAgo', { n: Math.round(m / 60) }); return t('adm.dayAgo', { n: Math.round(m / 1440) }); }

  /* ---------- aanzetten en uitzetten ---------- */
  /* Moet vanuit een tik worden gestart: de vraag om toestemming staat daarom als eerste. */
  function enable() {
    var key = '';
    return (Notification.permission === 'granted' ? Promise.resolve('granted') : Promise.resolve(Notification.requestPermission())).then(function (perm) {
      if (perm !== 'granted') throw codeErr('permission');
      return S().push.key();
    }).then(function (k) {
      key = k && k.key; if (!key) throw codeErr('generic');
      return getReg();
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub && !sameKey(sub, key)) return sub.unsubscribe().then(function () { return null; });
        return sub;
      }).then(function (sub) {
        return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) }).catch(function () { throw codeErr('subscribe'); });
      });
    }).then(function (sub) {
      return S().push.subscribe(sub.toJSON(), device()).then(function () { return S().push.status(sub.endpoint); }).then(function (st) {
        if (!st || !st.has) throw codeErr('verify');
        setFlag(true); return st;
      });
    });
  }
  function disable() {
    return curSub().then(function (sub) {
      var ep = sub && sub.endpoint; setFlag(false);
      return (sub ? sub.unsubscribe().catch(function () {}) : Promise.resolve()).then(function () { return ep ? S().push.unsubscribe(ep) : null; });
    });
  }
  /* bij uitloggen: dit toestel bij de server afmelden, zodat de volgende die hier inlogt de meldingen van de vorige niet krijgt */
  function beforeLogout() {
    var c = caps();
    if (kindOf(c) !== 'granted' || !flagOn()) return Promise.resolve();
    return within(curSub().then(function (sub) { return sub ? S().push.unsubscribe(sub.endpoint) : null; }), 3000).catch(function () {});
  }
  /* stil herstellen: de server kent dit toestel niet meer (bijvoorbeeld na een nieuwe database), of de sleutels zijn veranderd */
  function refresh(force) {
    var c = caps(), last = 0;
    if (kindOf(c) !== 'granted' || !me() || !flagOn()) return Promise.resolve();
    try { last = +localStorage.getItem(CHK) || 0; } catch (e) {}
    if (!force && Date.now() - last < 6 * 3600000) return Promise.resolve();
    return curSub().then(function (sub) {
      if (!sub) return null;
      return S().push.status(sub.endpoint).then(function (st) {
        try { localStorage.setItem(CHK, String(Date.now())); } catch (e) {}
        if (!st || !st.supported || !st.key) return null;
        if (st.has && sameKey(sub, st.key)) return null;
        var again = sameKey(sub, st.key) ? Promise.resolve(sub) : sub.unsubscribe().then(function () { return getReg(); }).then(function (r) { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(st.key) }); });
        return again.then(function (s2) { return S().push.subscribe(s2.toJSON(), device()); });
      });
    }).catch(function () {});
  }
  var seenAt = 0;
  /* de app is open: de teller op het icoon op 0 en de server de tijdzone laten bijwerken */
  function seen() {
    var n = Date.now(); if (n - seenAt < 5000) return; seenAt = n;
    try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {}); } catch (e) {}
    if (me() && flagOn() && S() && S().push) S().push.seen().catch(function () {});
  }

  /* ---------- het scherm ---------- */
  function msg(k) { return '<p class="sheet-text center push-note">' + esc(t(k)) + '</p>'; }
  /* 0.9.11: een rij met een echte schakelaar (look.css); de rijen staan samen in een groep met streepjes ertussen */
  function sw(id, label, sub, on, extra) { return '<label class="push-row"><span class="push-lab"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><input type="checkbox" class="tog" role="switch" id="' + id + '"' + (extra || '') + (on ? ' checked' : '') + '></label>'; }
  var BELL_BIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>';
  function hours(sel) { var h = '', i; for (i = 0; i < 24; i++) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + (i < 10 ? '0' : '') + i + ':00</option>'; return h; }
  function open() {
    var sh = MAT.ui.sheet('<div class="push-sheet"><h2 class="sheet-title center">' + esc(t('push.title')) + '</h2><div id="push-body">' + msg('push.working') + '</div><button type="button" class="btn btn-ghost btn-block push-close" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div>');
    render(sh);
  }
  function render(sh) {
    var box = sh.querySelector('#push-body'), c = caps(), k = kindOf(c);
    function say(h) { if (box.isConnected !== false) box.innerHTML = h; }
    if (k === 'nosrv' || k === 'install' || k === 'unsupported' || k === 'denied') { say(msg('push.' + k)); return; }
    function off() { say('<div class="push-hero"><span class="push-bell">' + BELL_BIG + '</span><p class="push-hero-t">' + esc(t('push.tipText')) + '</p>' + (k === 'default' ? '<p class="push-hero-s">' + esc(t('push.askAgain')) + '</p>' : '') + '</div><button type="button" class="btn btn-primary btn-block" id="push-enable">' + esc(t('push.enable')) + '</button><p class="sheet-text center push-err" id="push-err" role="status" aria-live="polite"></p>');
      var b = box.querySelector('#push-enable'); if (!b) return;
      b.addEventListener('click', function () {
        var err = box.querySelector('#push-err'); b.disabled = true; err.textContent = t('push.working');
        enable().then(function () { MAT.render && MAT.render({ keepScroll: true }); render(sh); }, function (e) { b.disabled = false; err.textContent = errText(e); });
      });
    }
    if (k === 'default') { off(); return; }
    curSub().then(function (sub) {
      if (!sub) { off(); return null; }
      return S().push.status(sub.endpoint).then(function (st) { if (!st || !st.has) off(); else on(st); });
    }).catch(function () { off(); });
    function on(st) {
      var p = st.prefs || {}, cats = p.cats || {}, q = p.quiet || {}, m = me(), html = '<p class="push-ok"><i></i>' + esc(t('push.onText')) + '</p>';
      html += '<div class="push-group">';
      CATS.forEach(function (c2) { if ((c2 === 'fam' || c2 === 'rem') && !(S().fam && S().fam.member && S().fam.member())) return; /* 0.9.21: de schakelaars Gezin en Herinneringen zijn er alleen voor gezinsleden */ html += sw('pc-' + c2, t('push.cat.' + c2), c2 === 'fam' ? t('push.cat.famSub') : (c2 === 'rem' ? t('push.cat.remSub') : ''), cats[c2] !== 0, ' data-c="' + c2 + '"'); });
      html += '</div><div class="push-group">' + sw('pp-prev', t('push.preview'), t('push.previewSub'), p.preview !== false) + '</div>';
      html += '<div class="push-group">' + sw('pq-on', t('push.quiet'), t('push.quietSub'), !!q.on) + '<div class="quiet-row"><label>' + esc(t('push.from')) + '<select class="cin-select" id="pq-from">' + hours(q.from == null ? 22 : q.from) + '</select></label><label>' + esc(t('push.to')) + '<select class="cin-select" id="pq-to">' + hours(q.to == null ? 7 : q.to) + '</select></label></div></div>';
      html += '<h3 class="push-h">' + esc(t('push.devices')) + '</h3><ul class="push-dev">' + (st.devices || []).map(function (d) { return '<li><span class="push-dev-n"><b>' + esc(d.dev || '?') + '</b>' + (d.mine ? '<span class="chip">' + esc(t('push.thisDevice')) + '</span>' : '') + '</span><small>' + esc(d.ok ? t('push.lastOk', { t: ago(d.ok) }) : t('push.never')) + '</small></li>'; }).join('') + '</ul>';
      if (st.err && st.err.ts) html += '<p class="sheet-text push-lasterr">' + esc(t('push.lastErr', { e: (st.err.code || '') + ' ' + (st.err.body || '') })) + '</p>';
      html += '<div class="btn-stack push-btns"><button type="button" class="btn btn-primary" id="push-test">' + esc(t('push.test')) + '</button><button type="button" class="btn btn-ghost" id="push-off">' + esc(t('push.disable')) + '</button>' + (m && m.role === 'admin' ? '<button type="button" class="btn btn-ghost" id="push-admin">' + esc(t('push.admin')) + '</button>' : '') + '</div><p class="sheet-text center" id="push-msg" role="status" aria-live="polite"></p>';
      say(html);
      var timer = 0;
      function collect() { var cs = {}; box.querySelectorAll('input[data-c]').forEach(function (i) { cs[i.getAttribute('data-c')] = i.checked ? 1 : 0; }); return { cats: cs, preview: box.querySelector('#pp-prev').checked, quiet: { on: box.querySelector('#pq-on').checked, from: +box.querySelector('#pq-from').value, to: +box.querySelector('#pq-to').value } }; }
      function save() { clearTimeout(timer); timer = setTimeout(function () { S().push.prefs(collect()).then(function () { var mm = box.querySelector('#push-msg'); if (mm) mm.textContent = t('push.saved'); }).catch(function (e) { var mm = box.querySelector('#push-msg'); if (mm) mm.textContent = errText(e); }); }, 450); }
      box.querySelectorAll('input[type="checkbox"], select').forEach(function (el) { el.addEventListener('change', save); });
      box.querySelector('#push-test').addEventListener('click', function () { var mm = box.querySelector('#push-msg'); mm.textContent = t('push.working'); S().push.test().then(function () { mm.textContent = t('push.testSent'); }).catch(function (e) { mm.textContent = errText(e); }); });
      box.querySelector('#push-off').addEventListener('click', function () { var b = this; b.disabled = true; disable().then(function () { MAT.ui.closeSheet(true); MAT.render && MAT.render({ keepScroll: true }); }, function () { b.disabled = false; }); });
      var ab = box.querySelector('#push-admin'); if (ab) ab.addEventListener('click', function () { adminSheet(); });
    }
  }
  /* beheerder: wat de server weet, in gewone tekst (om een probleem te vinden zonder Terminal) */
  function adminSheet(note) {
    S().push.admin().then(function (a) {
      var lines = ['sleutel: ' + String(a.key || '').slice(0, 20) + '\u2026', 'contactadres: ' + (a.subject || ''), 'wachtrij: ' + a.queue + ' wachtend', ''], i;
      (a.users || []).forEach(function (u) { lines.push(u.name + ': ' + u.devices + ' toestel(len), ' + (u.on ? 'aan' : 'uit') + ', teller ' + u.badge + (u.err ? ', fout ' + u.err.code + ' ' + (u.err.body || '') : '')); });
      lines.push('', 'laatste pogingen:'); (a.log || []).forEach(function (l) { lines.push(new Date(l.ts).toTimeString().slice(0, 8) + ' ' + l.k + ' ' + l.code + ' ' + String(l.host || '').replace('https://', '') + (l.body ? ' ' + l.body : '')); });
      if (!(a.log || []).length) lines.push('(nog geen)');
      var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('push.admin')) + '</h2><pre class="push-admin">' + esc(lines.join('\n')) + '</pre><label>Contactadres (mailto: of https://)<input class="cin-select" id="adm-subj" maxlength="100" value="' + esc(a.subject || '') + '"></label><div class="btn-stack"><button type="button" class="btn btn-primary" id="adm-subj-save">' + esc(t('adm.save')) + '</button><button type="button" class="btn btn-ghost" data-act="ui.closeSheet">' + esc(t('common.close')) + '</button></div><p class="sheet-text center" id="adm-msg"></p>');
      sh.querySelector('#adm-subj-save').addEventListener('click', function () { var v = sh.querySelector('#adm-subj').value; S().push.admin(v).then(function () { sh.querySelector('#adm-msg').textContent = t('push.saved'); }).catch(function (e) { sh.querySelector('#adm-msg').textContent = String(e && e.code || 'fout'); }); });
    }).catch(function () { MAT.ui.toast(t('err.generic')); });
  }

  /* kaartje op Home: alleen als het kan en je het nog niet hebt aangezet of weggeklikt */
  function homeTip() {
    var c = caps(), dismissed = false;
    try { dismissed = localStorage.getItem(TIPK) === '1'; } catch (e) {}
    if (dismissed || !c.server || !c.api || (c.ios && !c.standalone) || Notification.permission !== 'default') return '';
    return '<div class="tip-card" id="tip-push" role="note">' + BELL + '<div><b>' + esc(t('push.tipTitle')) + '</b>' + esc(t('push.tipText')) +
      '<div class="tip-actions"><button type="button" class="btn btn-primary btn-sm" data-act="push.open">' + esc(t('push.enable')) + '</button><button type="button" class="btn btn-ghost btn-sm" data-act="push.later">' + esc(t('push.later')) + '</button></div></div></div>';
  }
  MAT.act = MAT.act || {};
  MAT.act['push.open'] = function () { open(); };
  MAT.act['push.later'] = function () { try { localStorage.setItem(TIPK, '1'); } catch (e) {} var el = document.getElementById('tip-push'); if (el && el.parentNode) el.parentNode.removeChild(el); };

  /* een tik op een melding terwijl de app al open is: de service worker vraagt de app naar de juiste plek te gaan */
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e && e.data; if (d && d.type === 'nav' && typeof d.url === 'string' && /^#\/[A-Za-z0-9_\/-]*$/.test(d.url)) MAT.go(d.url.slice(2));
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { seen(); refresh(); } });
  if (S() && S().subscribe) S().subscribe(function (ev) { if (ev && ev.type === 'auth') setTimeout(function () { refresh(); seen(); }, 1500); });
  setTimeout(function () { refresh(); seen(); }, 3500);

  MAT.push = { caps: caps, kind: function () { return kindOf(caps()); }, enable: enable, disable: disable, refresh: refresh, seen: seen, open: open, homeTip: homeTip, beforeLogout: beforeLogout, icon: BELL, adminSheet: adminSheet };
})();
