/* MAT 0.7 – zwevend tabmenu (glas) met Chat-teller en de versie klein eronder.
   Verborgen op het inlogscherm, in een partij en in een open gesprek (daar staat de invoer onderaan). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var nav = null, ver = null;
  var P = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    play: '<rect x="2.5" y="7.5" width="19" height="10" rx="5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor"/><circle cx="18" cy="13.5" r=".9" fill="currentColor"/>',
    chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    profile: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/>'
  };
  /* Profiel zit sinds 0.9.1 onder de foto rechtsboven (Home, Spellen en Chat), niet meer in dit menu. */
  var ITEMS = [['home', 'nav.home'], ['play', 'nav.play'], ['chat', 'nav.chat']];
  function icon(n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; }
  function build() {
    nav = document.createElement('nav'); nav.id = 'mat-bottom-nav'; nav.setAttribute('aria-label', MAT.t('nav.main')); nav.style.setProperty('--n', String(ITEMS.length));
    nav.innerHTML = ITEMS.map(function (i) { return '<a href="#/' + i[0] + '" data-r="' + i[0] + '">' + icon(i[0]) + '<span>' + MAT.t(i[1]) + '</span>' + (i[0] === 'chat' ? '<span class="mn-badge" hidden></span>' : '') + '</a>'; }).join('');
    nav.insertAdjacentHTML('beforeend', '<span class="nav-ind" aria-hidden="true"></span>'); document.body.appendChild(nav);
    ver = document.createElement('button'); ver.type = 'button'; ver.id = 'mat-nav-version';
    ver.addEventListener('click', function () { if (MAT.act && MAT.act['prof.versions']) MAT.act['prof.versions'](); });
    document.body.appendChild(ver);
  }
  function show(rt) {
    if (!MAT.store || !MAT.store.me()) return false;
    if (rt.name === 'login' || rt.name === 'game') return false;
    if (rt.name === 'chat' && rt.id) return false;
    if (rt.name === 'play' && rt.id) return false;
    return true;
  }
  function update(rt) {
    rt = rt || (MAT.route ? MAT.route() : { name: 'home' });
    if (!nav) build();
    var on = show(rt); nav.hidden = ver.hidden = !on; document.body.classList.toggle('mat-has-nav', on);
    if (!on) return;
    ver.textContent = 'HEEO ' + (MAT.VERSION ? MAT.VERSION.version : '');
    var idx = -1; nav.querySelectorAll('a').forEach(function (a, n) { var a0 = a.getAttribute('data-r') === rt.name || (a.getAttribute('data-r') === 'play' && rt.name === 'new'); if (a0) idx = n; }); nav.style.setProperty('--i', String(Math.max(0, idx))); nav.classList.toggle('no-tab', idx < 0);
    nav.querySelectorAll('a').forEach(function (a) { var act = a.getAttribute('data-r') === rt.name || (a.getAttribute('data-r') === 'play' && rt.name === 'new'); a.classList.toggle('active', act); if (act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var n = MAT.store.chat && MAT.store.chat.totalUnread ? MAT.store.chat.totalUnread() : 0, b = nav.querySelector('.mn-badge');
    if (b) { b.hidden = !n; b.textContent = n ? (n > 9 ? '9+' : String(n)) : ''; if (n) b.setAttribute('aria-label', n + ' ongelezen'); else b.removeAttribute('aria-label'); }
  }
  MAT.menu = { refresh: function () { update(); } };
  if (MAT.onRender) MAT.onRender(update);
})();
