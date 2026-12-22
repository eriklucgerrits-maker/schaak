/* MAT 0.7 – zwevend tabmenu (glas) met Chat-teller en de versie klein eronder.
   Verborgen op het inlogscherm, in een partij en in een open gesprek (daar staat de invoer onderaan). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var nav = null, ver = null;
  var P = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    'new': '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5L13 3h3v3l-3.5 3.5M5 14l-2 2M7 19l-3 3"/>',
    chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    profile: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/>'
  };
  var ITEMS = [['home', 'nav.home'], ['new', 'nav.new'], ['chat', 'nav.chat'], ['profile', 'nav.profile']];
  function icon(n) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; }
  function build() {
    nav = document.createElement('nav'); nav.id = 'mat-bottom-nav'; nav.setAttribute('aria-label', MAT.t('nav.main'));
    nav.innerHTML = ITEMS.map(function (i) { return '<a href="#/' + i[0] + '" data-r="' + i[0] + '">' + icon(i[0]) + '<span>' + MAT.t(i[1]) + '</span>' + (i[0] === 'chat' ? '<span class="mn-badge" hidden></span>' : '') + '</a>'; }).join('');
    document.body.appendChild(nav);
    ver = document.createElement('button'); ver.type = 'button'; ver.id = 'mat-nav-version';
    ver.addEventListener('click', function () { if (MAT.act && MAT.act['prof.versions']) MAT.act['prof.versions'](); });
    document.body.appendChild(ver);
  }
  function show(rt) {
    if (!MAT.store || !MAT.store.me()) return false;
    if (rt.name === 'login' || rt.name === 'game') return false;
    if (rt.name === 'chat' && rt.id) return false;
    return true;
  }
  function update(rt) {
    rt = rt || (MAT.route ? MAT.route() : { name: 'home' });
    if (!nav) build();
    var on = show(rt); nav.hidden = ver.hidden = !on; document.body.classList.toggle('mat-has-nav', on);
    if (!on) return;
    ver.textContent = 'MAT ' + (MAT.VERSION ? MAT.VERSION.version : '');
    nav.querySelectorAll('a').forEach(function (a) { var act = a.getAttribute('data-r') === rt.name; a.classList.toggle('active', act); if (act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var n = MAT.store.chat && MAT.store.chat.totalUnread ? MAT.store.chat.totalUnread() : 0, b = nav.querySelector('.mn-badge');
    if (b) { b.hidden = !n; b.textContent = n ? (n > 9 ? '9+' : String(n)) : ''; if (n) b.setAttribute('aria-label', n + ' ongelezen'); else b.removeAttribute('aria-label'); }
  }
  MAT.menu = { refresh: function () { update(); } };
  if (MAT.onRender) MAT.onRender(update);
})();
