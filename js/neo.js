/* MAT 0.9 – neo.js: paginaovergangen, verbindingsmelding, accentkeuze, "zet op beginscherm"-tip. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); };
  var lastKey = null;
  /* De foto rechtsboven opent het profiel. Home heeft hem al; Spellen en Chat krijgen hem hier, zodat hij overal op dezelfde plek staat. */
  function localPhoto(u) { try { return u && localStorage.getItem('mat.avatar.' + u.id); } catch (e) { return null; } }
  function chipHtml() {
    var me = MAT.store && MAT.store.me && MAT.store.me(); if (!me) return '';
    var photo = me.avatarData || localPhoto(me);
    var av = photo ? '<span class="av av-photo"><img alt="" src="' + esc(photo) + '"></span>' : '<span class="av" data-h="' + (MAT.util.hash(me.id) % 5) + '">' + esc(MAT.util.initials(me.name)) + '</span>';
    return '<a class="me-chip" href="#/profile" aria-label="' + esc(t('profile.title')) + '">' + av + '<span class="rating">' + esc(me.rating) + '</span></a>';
  }
  function ensureChip() {
    var head = document.querySelector('#view .home-head'); if (!head || head.querySelector('.me-chip')) return;
    var h = chipHtml(); if (h) head.insertAdjacentHTML('beforeend', h);
  }
  /* elke nieuwe pagina schuift zacht binnen (niet bij verversen van dezelfde pagina) */
  if (MAT.onRender) MAT.onRender(function (r) {
    var key = r.name + '/' + (r.id || ''), pg = document.querySelector('#view .page');
    if (pg && key !== lastKey && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { pg.classList.add('view-enter'); setTimeout(function () { if (pg) pg.classList.remove('view-enter'); }, 900); }
    lastKey = key; ensureChip();
  });
  /* verbinding */
  var bar = null;
  function netBar(on) {
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'net-bar'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite'); bar.innerHTML = '<i class="dot"></i><span></span><button type="button"></button>'; document.body.appendChild(bar);
      bar.querySelector('button').addEventListener('click', function () { if (MAT.store && MAT.store.refresh) MAT.store.refresh(); });
    }
    bar.querySelector('span').textContent = t('net.offline'); bar.querySelector('button').textContent = t('net.retry'); bar.classList.toggle('on', !!on);
  }
  if (MAT.store && MAT.store.subscribe) MAT.store.subscribe(function (ev) { if (ev && ev.type === 'net') netBar(!!MAT.store.offline); });
  window.addEventListener('offline', function () { netBar(true); });
  window.addEventListener('online', function () { if (MAT.store && MAT.store.refresh) MAT.store.refresh(); if (!MAT.store || !MAT.store.offline) netBar(false); });
  function isStandalone() { return !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  MAT.neo = { isStandalone: isStandalone, isIOS: isIOS, netBar: netBar, installTip: function () {
    var dismissed = false; try { dismissed = localStorage.getItem('mat.tip.install') === '1'; } catch (e) {}
    if (dismissed || isStandalone() || !isIOS()) return '';
    return '<div class="tip-card" id="tip-install"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/></svg><div><b>' + esc(t('tip.install')) + '</b>' + esc(t('tip.installText')) + '</div><button type="button" data-act="tip.dismiss" aria-label="' + esc(t('common.close')) + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  } };
  MAT.act = MAT.act || {};
  MAT.act['tip.dismiss'] = function () { try { localStorage.setItem('mat.tip.install', '1'); } catch (e) {} var e = document.getElementById('tip-install'); if (e) e.remove(); };
  MAT.act['accent.set'] = function (el) { MAT.accent.set(el.getAttribute('data-v')); document.querySelectorAll('.swatches button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === MAT.accent.get())); }); };
})();
