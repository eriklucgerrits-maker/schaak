/* MAT service worker: netwerk eerst, cache als vangnet. Verhoog CACHE bij elke release. */
var CACHE = 'mat-0.9.3';
var CORE = ['./', 'index.html', 'manifest.webmanifest?v=0.9.3', 'icons/apple-touch-icon.png?v=0.9.3', 'icons/icon-192.png?v=0.9.3', 'css/app.css?v=0.9.3', 'css/ios27.css?v=0.9.3', 'css/games.css?v=0.9.3', 'css/chat.css?v=0.9.3', 'css/neo.css?v=0.9.3', 'css/chess.css?v=0.9.3', 'js/theme.js?v=0.9.3', 'config.js?v=0.9.3', 'js/version.js?v=0.9.3', 'js/history.js?v=0.9.3', 'js/history-0.9.js?v=0.9.3', 'js/i18n.js?v=0.9.3', 'js/i18n-0.7.js?v=0.9.3', 'js/i18n-0.8.js?v=0.9.3', 'js/i18n-0.9.js?v=0.9.3', 'js/i18n-0.9b.js?v=0.9.3', 'js/i18n-0.9c.js?v=0.9.3', 'js/core.js?v=0.9.3', 'js/rules.js?v=0.9.3', 'js/referee.js?v=0.9.3', 'js/games.js?v=0.9.3', 'js/solo-logic.js?v=0.9.3', 'js/media.js?v=0.9.3', 'js/saves.js?v=0.9.3', 'js/demo-seed.js?v=0.9.3', 'js/engine-lite.js?v=0.9.3', 'js/store.js?v=0.9.3', 'js/store-pb.js?v=0.9.3', 'js/board3d.js?v=0.9.3', 'js/cinematic.js?v=0.9.3', 'js/pages.js?v=0.9.3', 'js/chat.js?v=0.9.3', 'js/games-ui.js?v=0.9.3', 'js/solo-ui.js?v=0.9.3', 'js/solo-ui2.js?v=0.9.3', 'js/admin.js?v=0.9.3', 'js/menu.js?v=0.9.3', 'js/ui27.js?v=0.9.3', 'js/neo.js?v=0.9.3', 'js/pull-refresh.js?v=0.9.3', 'js/app.js?v=0.9.3'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).catch(function () {})); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/server\.json$/.test(url.pathname)) return; /* actueel serveradres nooit uit de cache */
  if (url.pathname.indexOf('/api/') === 0 || url.pathname.indexOf('/_/') === 0) return; /* server en beheer nooit cachen */
  if (url.searchParams.has('secret') || url.searchParams.has('userId')) return; /* herstel-links nooit cachen */
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('index.html'); }); }));
});
