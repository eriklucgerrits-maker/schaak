/* MAT murdoku-logic.js (0.9.26) - de regels van Murdoku. Zuivere functies, alleen ES5: draait in de app en in Node (de puzzelmaker).
   Een plattegrond is een raster van n x n vakjes in kamers. Er zijn n personen (n-1 verdachten en 1 slachtoffer) en in elke rij en kolom staat precies een persoon.
   Meubels zijn geblokkeerd (tafel, plant, ...) of begaanbaar (stoel, bank, bed, kleed, bankje). "Naast" is alleen boven, onder, links of rechts en binnen dezelfde kamer: een muur blokkeert.
   Het slachtoffer heeft geen aanwijzing: zodra alle verdachten staan blijft er precies een vakje over. De dader is de enige verdachte in dezelfde kamer als het slachtoffer.
   Aanwijzingen: { t, p, q, a }  t = soort, p = verdachte, q = andere verdachte, a = kamer (nummer) of meubelsoort.
     in / notin (kamer), on (zit of ligt op meubel), nextobj / nonextobj (naast een meubel), same / diff (zelfde kamer of niet),
     north (staat hoger op de plattegrond dan q), west (staat verder links dan q).
   Er is geen aanwijzing "naast een persoon": in elke rij en kolom staat een persoon, dus twee personen staan nooit naast elkaar. */
(function (root) {
  'use strict';
  var BLOCK = { plant: 1, table: 1, bookcase: 1, tv: 1, stove: 1, counter: 1, fridge: 1, desk: 1, car: 1, piano: 1, pond: 1, statue: 1, display: 1, bath: 1, hay: 1, bar: 1 };
  var WALK = { chair: 1, sofa: 1, bed: 1, rug: 1, bench: 1 };
  var TYPES = ['in', 'notin', 'on', 'nextobj', 'nonextobj', 'same', 'diff', 'north', 'west'];
  function prep(map) {
    var n = map.n, cells = n * n, keys = Object.keys(map.rooms), ri = {}, M, r, c, i, k, it, rr, cc, idx, nb, d, nr, nc, j;
    for (j = 0; j < keys.length; j++) ri[keys[j]] = j;
    M = { n: n, cells: cells, keys: keys, nrooms: keys.length, room: [], kind: [], item: [], blocked: [], nb: [], roomCells: [], kinds: {} };
    for (j = 0; j < keys.length; j++) M.roomCells.push([]);
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) { idx = r * n + c; M.room[idx] = ri[map.grid[r].charAt(c)]; M.kind[idx] = ''; M.item[idx] = -1; M.blocked[idx] = 0; M.roomCells[M.room[idx]].push(idx); }
    for (i = 0; i < map.items.length; i++) {
      it = map.items[i];
      for (rr = it.r; rr < it.r + (it.h || 1); rr++) for (cc = it.c; cc < it.c + (it.w || 1); cc++) {
        idx = rr * n + cc; M.kind[idx] = it.k; M.item[idx] = i; if (BLOCK[it.k]) M.blocked[idx] = 1; M.kinds[it.k] = 1;
      }
    }
    for (idx = 0; idx < cells; idx++) {
      r = (idx / n) | 0; c = idx % n; nb = []; d = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (k = 0; k < 4; k++) { nr = r + d[k][0]; nc = c + d[k][1]; if (nr >= 0 && nr < n && nc >= 0 && nc < n && M.room[nr * n + nc] === M.room[idx]) nb.push(nr * n + nc); }
      M.nb.push(nb);
    }
    return M;
  }
  function adjacent(M, a, b) { var nb = M.nb[a], i; for (i = 0; i < nb.length; i++) if (nb[i] === b) return true; return false; }
  /* 1 = waar, 0 = onwaar, -1 = nog niet te zeggen (iemand staat nog niet) */
  function evalClue(M, cl, pos) {
    var a = pos[cl.p], b, nb, i, t = cl.t, n = M.n;
    if (a === undefined || a === null || a < 0) return -1;
    if (t === 'in') return M.room[a] === cl.a ? 1 : 0;
    if (t === 'notin') return M.room[a] !== cl.a ? 1 : 0;
    if (t === 'on') return (M.kind[a] === cl.a && !M.blocked[a]) ? 1 : 0;
    if (t === 'nextobj' || t === 'nonextobj') {
      nb = M.nb[a]; for (i = 0; i < nb.length; i++) if (M.kind[nb[i]] === cl.a && M.item[nb[i]] !== M.item[a]) return t === 'nextobj' ? 1 : 0;
      return t === 'nextobj' ? 0 : 1;
    }
    b = pos[cl.q]; if (b === undefined || b === null || b < 0) return -1;
    if (t === 'same') return M.room[a] === M.room[b] ? 1 : 0;
    if (t === 'diff') return M.room[a] !== M.room[b] ? 1 : 0;
    if (t === 'north') return ((a / n) | 0) < ((b / n) | 0) ? 1 : 0;
    if (t === 'west') return (a % n) < (b % n) ? 1 : 0;
    return -1;
  }
  function isUnary(t) { return t === 'in' || t === 'notin' || t === 'on' || t === 'nextobj' || t === 'nonextobj'; }
  /* het vakje van het slachtoffer als alle verdachten (pos[0..ns-1]) in verschillende rijen en kolommen staan, anders -1 */
  function victimCell(M, pos, ns) {
    var n = M.n, ur = 0, uc = 0, i, r, c, rr = -1, cc = -1;
    for (i = 0; i < ns; i++) { if (pos[i] === undefined || pos[i] < 0) return -1; r = (pos[i] / n) | 0; c = pos[i] % n; if ((ur >> r) & 1 || (uc >> c) & 1) return -1; ur |= 1 << r; uc |= 1 << c; }
    for (i = 0; i < n; i++) { if (!((ur >> i) & 1)) rr = i; if (!((uc >> i) & 1)) cc = i; }
    return (rr < 0 || cc < 0) ? -1 : rr * n + cc;
  }
  /* de einduitslag: ok als het slachtoffer op een vrij vakje ligt en precies een verdachte in dezelfde kamer staat (de dader k) */
  function finish(M, pos, ns) {
    var v = victimCell(M, pos, ns), i, who = [];
    if (v < 0) return { ok: false, why: 'none', v: -1 };
    if (M.blocked[v]) return { ok: false, why: 'blocked', v: v };
    for (i = 0; i < ns; i++) if (M.room[pos[i]] === M.room[v]) who.push(i);
    if (who.length === 0) return { ok: false, why: 'alone', v: v };
    if (who.length > 1) return { ok: false, why: 'many', v: v, who: who };
    return { ok: true, v: v, k: who[0] };
  }
  var api = { BLOCK: BLOCK, WALK: WALK, TYPES: TYPES, prep: prep, adjacent: adjacent, evalClue: evalClue, isUnary: isUnary, victimCell: victimCell, finish: finish, VERSION: '1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.MAT = window.MAT || {}; window.MAT.murdokuLogic = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
