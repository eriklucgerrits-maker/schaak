/* Start van de app. Laadvolgorde staat in index.html. */
(function () {
  'use strict';
  var MAT = window.MAT;
  document.documentElement.lang = MAT.i18n.lang;
  var pending = false;
  function boot() {
    MAT.store.subscribe(function () {
      if (pending) return; pending = true;
      requestAnimationFrame(function () { pending = false; if (MAT.ui.isSheetOpen() && document.body.dataset.route !== 'game') return; MAT.render({ keepScroll: true }); });
    });
    window.addEventListener('hashchange', function () { MAT.ui.closeSheet(true); MAT.render(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') MAT.render({ keepScroll: true }); });
    MAT.render();
    MAT.registerSW();
  }
  Promise.resolve(MAT.store.init()).catch(function (e) { console.warn(e); }).then(boot);
})();
