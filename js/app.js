/* Start van de app. Laadvolgorde staat in index.html. */
(function () {
  'use strict';
  var MAT = window.MAT;
  document.documentElement.lang = MAT.i18n.lang;
  MAT.store.init();
  var pending = false;
  MAT.store.subscribe(function (ev) {
    if (pending) return; pending = true;
    requestAnimationFrame(function () { pending = false; if (MAT.ui.isSheetOpen() && document.body.dataset.route !== 'game') return; MAT.render({ keepScroll: true }); });
  });
  window.addEventListener('hashchange', function () { MAT.ui.closeSheet(true); MAT.render(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') MAT.render({ keepScroll: true }); });
  MAT.render();
  MAT.registerSW();
})();
