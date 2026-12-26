/* MAT saves.js – spel bewaren en hervatten (Sudoku, Patience, Tetris, Snake) + "laatste spel" onthouden.
   Opslag: altijd lokaal op dit toestel; bij de MAT-server ook daar (dan kun je op iPhone beginnen en op iPad verder gaan). De nieuwste wint. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var timers = {}, pendingSrv = {};
  function uid() { var m = MAT.store && MAT.store.me && MAT.store.me(); return m ? m.id : '_'; }
  function key(g) { return 'mat.save.' + uid() + '.' + g; }
  function srv() { var s = MAT.store; return s && s.mode === 'server' && s.saves ? s.saves : null; }
  function rd(g) { try { return JSON.parse(localStorage.getItem(key(g)) || 'null'); } catch (e) { return null; } }
  function wr(g, o) { try { localStorage.setItem(key(g), JSON.stringify(o)); } catch (e) {} }
  function flush(g) {
    clearTimeout(timers[g]); delete timers[g]; var s = srv(), o = pendingSrv[g]; if (!s || !o) return Promise.resolve(); delete pendingSrv[g];
    return s.put(g, o.mode, JSON.stringify(o.data), o.sum).catch(function () { pendingSrv[g] = o; });
  }
  /* bewaart een diepe kopie, zodat latere wijzigingen in het spel de opgeslagen stand niet raken */
  function put(g, mode, data, sum) {
    var o = { mode: mode, data: JSON.parse(JSON.stringify(data)), sum: sum || '', ts: Date.now() }; wr(g, o); pendingSrv[g] = o;
    clearTimeout(timers[g]); timers[g] = setTimeout(function () { flush(g); }, 4000); return o;
  }
  /* nieuwste van lokaal en server (de server krijgt maximaal 1,5 s om te antwoorden) */
  function get(g) {
    var local = rd(g), s = srv(); if (!s) return Promise.resolve(local);
    return Promise.race([s.get(g).catch(function () { return null; }), new Promise(function (r) { setTimeout(function () { r('timeout'); }, 1500); })]).then(function (remote) {
      if (!remote || remote === 'timeout') return local;
      var rs; try { rs = { mode: remote.mode, data: JSON.parse(remote.data), sum: remote.sum, ts: remote.ts }; } catch (e) { return local; }
      if (!local || rs.ts > local.ts) { wr(g, rs); return rs; } return local;
    });
  }
  function del(g) { clearTimeout(timers[g]); delete pendingSrv[g]; try { localStorage.removeItem(key(g)); } catch (e) {} var s = srv(); return s ? s.del(g).catch(function () {}) : Promise.resolve(); }
  /* overzicht van alle bewaarde spellen (lokaal + server) */
  /* 0.9.12: de lokale lijst is meteen beschikbaar (geen wachttijd op de server), zodat het spellenscherm in een keer goed wordt getekend */
  function listLocal() {
    var out = {}; ['sudoku', 'wordoku', 'murdoku', 'solitaire', 'tetris', 'snake'].forEach(function (g) { var l = rd(g); if (l) out[g] = { game: g, mode: l.mode, sum: l.sum, ts: l.ts }; });
    return out;
  }
  function list() {
    var out = listLocal();
    var s = srv(); if (!s) return Promise.resolve(out);
    return Promise.race([s.list().catch(function () { return []; }), new Promise(function (r) { setTimeout(function () { r([]); }, 1500); })]).then(function (arr) {
      (arr || []).forEach(function (x) { if (!out[x.game] || x.ts > out[x.game].ts) out[x.game] = x; }); return out;
    });
  }
  window.addEventListener('pagehide', function () { Object.keys(pendingSrv).forEach(flush); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Object.keys(pendingSrv).forEach(flush); });
  /* laatste spel of partij onthouden */
  function lkey() { return 'mat.last.' + uid(); }
  var last = { set: function (o) { o.ts = Date.now(); try { localStorage.setItem(lkey(), JSON.stringify(o)); } catch (e) {} }, get: function () { try { return JSON.parse(localStorage.getItem(lkey()) || 'null'); } catch (e) { return null; } } };
  MAT.saves = { put: put, get: get, del: del, list: list, listLocal: listLocal, flush: flush, local: rd };
  MAT.last = last;
})();
