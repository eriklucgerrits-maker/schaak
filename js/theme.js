/* MAT thema: Automatisch (volgt de iPhone), Dag of Nacht. Staat in <head> zodat er geen flits is. */
(function () {
  'use strict';
  var KEY = 'mat.theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function pref() { try { var v = localStorage.getItem(KEY); return v === 'day' || v === 'night' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function resolved(p) { return p === 'day' ? 'light' : p === 'night' ? 'dark' : (mq && mq.matches ? 'light' : 'dark'); }
  function apply() {
    var r = resolved(pref());
    document.documentElement.setAttribute('data-theme', r);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', r === 'light' ? '#f3f1ec' : '#09090b');
  }
  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', apply); else if (mq && mq.addListener) mq.addListener(apply);
  window.MAT = window.MAT || {};
  window.MAT.theme = { get: pref, resolved: function () { return resolved(pref()); }, set: function (v) { try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v === 'day' ? 'day' : 'night'); } catch (e) {} apply(); } };
})();
