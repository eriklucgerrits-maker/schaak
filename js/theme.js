/* MAT thema: Dag/Nacht/Automatisch + accentkleur. Staat in <head> zodat er geen flits is. */
(function () {
  'use strict';
  var KEY = 'mat.theme', AK = 'mat.accent', ACC = ['amber', 'cyan', 'violet', 'emerald', 'rose'];
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function pref() { try { var v = localStorage.getItem(KEY); return v === 'day' || v === 'night' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function resolved(p) { return p === 'day' ? 'light' : p === 'night' ? 'dark' : (mq && mq.matches ? 'light' : 'dark'); }
  function accent() { try { var a = localStorage.getItem(AK); return ACC.indexOf(a) >= 0 ? a : 'amber'; } catch (e) { return 'amber'; } }
  function apply() {
    var r = resolved(pref()), a = accent(), el = document.documentElement;
    el.setAttribute('data-theme', r); if (a === 'amber') el.removeAttribute('data-accent'); else el.setAttribute('data-accent', a);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', r === 'light' ? '#f3f1ec' : '#09090b');
  }
  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', apply); else if (mq && mq.addListener) mq.addListener(apply);
  window.MAT = window.MAT || {};
  window.MAT.theme = { get: pref, resolved: function () { return resolved(pref()); }, set: function (v) { try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v === 'day' ? 'day' : 'night'); } catch (e) {} apply(); } };
  window.MAT.accent = { get: accent, list: ACC, set: function (v) { try { if (v === 'amber' || ACC.indexOf(v) < 0) localStorage.removeItem(AK); else localStorage.setItem(AK, v); } catch (e) {} apply(); } };
})();
