/* HEEO service worker: bestanden met ?v=<versie> komen eerst uit de cache (elke release heeft nieuwe adressen, dus ze veranderen nooit: direct en ook offline);
   al het andere (index.html, config.js, server.json) gaat netwerk-eerst met de cache als vangnet. Verhoog CACHE bij elke release. */
var CACHE = 'mat-0.9.26';
var CORE = ['./', 'index.html', 'manifest.webmanifest?v=0.9.26', 'icons/apple-touch-icon.png?v=0.9.26', 'icons/icon-192.png?v=0.9.26', 'css/app.css?v=0.9.26', 'css/ios27.css?v=0.9.26', 'css/games.css?v=0.9.26', 'css/chat.css?v=0.9.26', 'css/groups.css?v=0.9.26', 'css/neo.css?v=0.9.26', 'css/chess.css?v=0.9.26', 'css/board2d.css?v=0.9.26', 'css/family.css?v=0.9.26', 'css/swipe.css?v=0.9.26', 'css/look.css?v=0.9.26', 'css/bev.css?v=0.9.26', 'css/chatwa.css?v=0.9.26', 'css/fam.css?v=0.9.26', 'css/more.css?v=0.9.26', 'css/murdoku.css?v=0.9.26', 'js/theme.js?v=0.9.26', 'config.js?v=0.9.26', 'js/version.js?v=0.9.26', 'js/history.js?v=0.9.26', 'js/history-0.9.js?v=0.9.26', 'js/history-0.9b.js?v=0.9.26', 'js/history-0.9c.js?v=0.9.26', 'js/history-0.9d.js?v=0.9.26', 'js/history-0.9e.js?v=0.9.26', 'js/history-0.9f.js?v=0.9.26', 'js/history-0.9g.js?v=0.9.26', 'js/history-0.9h.js?v=0.9.26', 'js/history-0.9i.js?v=0.9.26', 'js/history-0.9j.js?v=0.9.26', 'js/history-0.9k.js?v=0.9.26', 'js/history-0.9l.js?v=0.9.26', 'js/history-0.9m.js?v=0.9.26', 'js/i18n-base.js?v=0.9.26', 'js/i18n-0.9f.js?v=0.9.26', 'js/i18n-0.9g.js?v=0.9.26', 'js/i18n-0.9h.js?v=0.9.26', 'js/i18n-0.9i.js?v=0.9.26', 'js/i18n-0.9j.js?v=0.9.26', 'js/i18n-0.9k.js?v=0.9.26', 'js/core.js?v=0.9.26', 'js/heeo.js?v=0.9.26', 'js/rules.js?v=0.9.26', 'js/referee.js?v=0.9.26', 'js/games.js?v=0.9.26', 'js/solo-logic.js?v=0.9.26', 'js/media.js?v=0.9.26', 'js/saves.js?v=0.9.26', 'js/demo-seed.js?v=0.9.26', 'js/engine-lite.js?v=0.9.26', 'js/store.js?v=0.9.26', 'js/store-pb.js?v=0.9.26', 'js/board3d.js?v=0.9.26', 'js/board2d.js?v=0.9.26', 'js/boardview.js?v=0.9.26', 'js/cinematic.js?v=0.9.26', 'js/pages.js?v=0.9.26', 'js/swipe.js?v=0.9.26', 'js/look.js?v=0.9.26', 'js/chat.js?v=0.9.26', 'js/chatfix.js?v=0.9.26', 'js/fam.js?v=0.9.26', 'js/games-ui.js?v=0.9.26', 'js/bev-ui.js?v=0.9.26', 'js/more-ui.js?v=0.9.26', 'js/bev-anim.js?v=0.9.26', 'js/solo-ui.js?v=0.9.26', 'js/solo-ui2.js?v=0.9.26', 'js/wordoku-ui.js?v=0.9.26', 'js/murdoku-logic.js?v=0.9.26', 'js/murdoku-data.js?v=0.9.26', 'js/murdoku-art.js?v=0.9.26', 'js/murdoku-ui.js?v=0.9.26', 'js/admin.js?v=0.9.26', 'js/menu.js?v=0.9.26', 'js/ui27.js?v=0.9.26', 'js/neo.js?v=0.9.26', 'js/push.js?v=0.9.26', 'js/pull-refresh.js?v=0.9.26', 'js/app.js?v=0.9.26'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).catch(function () {})); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });
/* ---------- meldingen (0.9.5) ----------
   De server stuurt een versleuteld bericht via Apple of Google; de browser ontsleutelt het en geeft het hier af.
   Elke push MOET een zichtbare melding opleveren: doet een service worker dat niet, dan trekt Safari het abonnement in. */
/* alleen plekken binnen de app zijn toegestaan (bijvoorbeeld #/chat/abc); al het andere wordt #/home */
function safePlace(u) { u = String(u || ''); return /^#\/[A-Za-z0-9_\/-]*$/.test(u) ? u : '#/home'; }
self.addEventListener('push', function (e) {
  var d = {}, title, opts, jobs;
  try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { t: 'HEEO', b: e.data.text() }; } catch (y) { d = {}; } }
  title = String(d.t || 'HEEO');
  opts = { body: String(d.b || ''), icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { u: safePlace(d.u) } };
  if (d.g) { opts.tag = String(d.g); opts.renotify = true; }
  jobs = [self.registration.showNotification(title, opts)];
  /* het getal op het icoon van de app (waar het toestel dat toestaat) */
  try { if (typeof d.n === 'number' && self.navigator && self.navigator.setAppBadge) jobs.push(Promise.resolve(self.navigator.setAppBadge(d.n)).catch(function () {})); } catch (z) {}
  e.waitUntil(Promise.all(jobs));
});
/* een tik op de melding: de app die al open is krijgt de nieuwe plek te zien; staat hij niet open, dan wordt hij gestart */
self.addEventListener('notificationclick', function (e) {
  var u = safePlace(e.notification && e.notification.data && e.notification.data.u), target;
  e.notification.close();
  try { target = new URL(u, self.registration.scope).href; } catch (x) { target = self.registration.scope; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var i, c;
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (c && 'focus' in c) { try { c.postMessage({ type: 'nav', url: u }); } catch (y) {} return c.focus(); }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  }));
});
function putCopy(req, res) { if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } return res; }
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/server\.json$/.test(url.pathname)) return; /* actueel serveradres nooit uit de cache */
  if (url.pathname.indexOf('/api/') === 0 || url.pathname.indexOf('/_/') === 0) return; /* server en beheer nooit cachen */
  if (url.searchParams.has('secret') || url.searchParams.has('userId')) return; /* herstel-links nooit cachen */
  /* vaste bestanden van deze versie: eerst de cache. config.js pas je zelf aan en blijft daarom netwerk-eerst. */
  if (url.searchParams.has('v') && !/\/config\.js$/.test(url.pathname) && /\.(js|css|png|jpg|webp|webmanifest|svg)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(function (m) { return m || fetch(req).then(function (res) { return putCopy(req, res); }); }));
    return;
  }
  e.respondWith(fetch(req).then(function (res) { return putCopy(req, res); }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('index.html'); }); }));
});
