/* MAT.VERSION – verhoog bij elke release, samen met ?v= in index.html en CACHE in sw.js */
(function () {
  window.MAT = window.MAT || {};
  window.MAT.VERSION = { version: '0.2.1', date: '2026-12-22',
    nl: 'De app kan nu ook vanaf een vast adres op GitHub Pages draaien. Hij leest het actuele serveradres uit server.json en schakelt vanzelf over als het tunneladres wijzigt.',
    en: 'The app can now run from a fixed GitHub Pages address. It reads the current server address from server.json and switches automatically when the tunnel address changes.' };
})();
