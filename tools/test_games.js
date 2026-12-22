/* Regeltests Dammen en Backgammon (js/games.js). Draai: node tools/test_games.js */
const path = require('path'), G = require(path.join(__dirname, '..', 'GITHUB/js/games.js'));
let fails = 0, checks = 0; const ok = (n, c, i) => { checks++; if (!c) { fails++; console.log('FAIL', n, i === undefined ? '' : JSON.stringify(i)); } else console.log('ok  ', n); };
const CK = G.ck, BG = G.bg;
/* bord uit 10 rijen van 10 tekens (r=0 boven); beurt t */
const mk = (rows, t) => ({ s: rows.join(''), t: t || 'w', np: 0, reps: {} });
const idx = (r, c) => r * 10 + c;

/* ---------- DAMMEN ---------- */
function perft(pos, d) { if (!d) return 1; const l = CK.legal(pos); if (d === 1) return l.length; let n = 0; for (const m of l) n += perft(CK.play(pos, m.str).pos, d - 1); return n; }
const start = CK.start();
ok('start: 20 witte en 20 zwarte stenen', (start.s.match(/w/g) || []).length === 20 && (start.s.match(/b/g) || []).length === 20);
ok('start: alleen op donkere velden, wit begint', [...start.s].every((ch, i) => ch === '.' || ((i / 10 | 0) + i % 10) % 2 === 1) && start.t === 'w');
[[1, 9], [2, 81], [3, 658], [4, 4265], [5, 27117]].forEach(([d, e]) => ok('perft vanaf start diepte ' + d + ' = ' + e + ' (bekende waarden Nederlands/internationaal)', perft(start, d) === e, perft(start, d)));

const E = '..........';
const R = (o) => { const rows = Array.from({ length: 10 }, () => Array(10).fill('.')); Object.keys(o).forEach(k => { const [r, c] = k.split(',').map(Number); rows[r][c] = o[k]; }); return rows.map(x => x.join('')); };
const dark = (r, c) => (r + c) % 2 === 1;
let p, l;
p = mk(R({ '6,3': 'w', '5,4': 'b', '9,0': 'w' }), 'w'); l = CK.legal(p);
ok('verplicht slaan: alleen de slag is toegestaan (de andere witte steen mag niet zetten)', l.length === 1 && l[0].caps.length === 1 && l[0].str === `${idx(6, 3)}-${idx(4, 5)}`, l.map(m => m.str));
ok('slag uitvoeren verwijdert de geslagen steen en geeft de beurt aan zwart', (() => { const r = CK.play(p, l[0].str); return r.pos.s[idx(5, 4)] === '.' && r.pos.s[idx(4, 5)] === 'w' && r.pos.t === 'b'; })());
ok('een gewone zet is bij verplicht slaan illegaal', (() => { try { CK.play(p, `${idx(9, 0)}-${idx(8, 1)}`); return false; } catch (e) { return e.code === 'illegal'; } })());
p = mk(R({ '6,3': 'w', '7,4': 'b' }), 'w');
ok('gewone steen mag achteruit slaan', CK.legal(p).some(m => m.str === `${idx(6, 3)}-${idx(8, 5)}`), CK.legal(p).map(m => m.str));
p = mk(R({ '6,5': 'w', '5,4': 'b', '5,6': 'b', '3,8': 'b' }), 'w'); l = CK.legal(p);
ok('meerderheidsregel: de reeks van 2 slagen is verplicht, de enkele slag mag niet', l.length === 1 && l[0].caps.length === 2 && l[0].str === `${idx(6, 5)}-${idx(4, 7)}-${idx(2, 9)}`, l.map(m => m.str));
p = mk(R({ '6,1': 'w', '5,2': 'b', '3,4': 'b' }), 'w'); l = CK.legal(p);
ok('dubbele slag in één zet', l.length === 1 && l[0].caps.length === 2 && l[0].str === `${idx(6, 1)}-${idx(4, 3)}-${idx(2, 5)}`, l.map(m => m.str));
p = mk(R({ '9,0': 'W' }), 'w');
ok('dam zet vliegend: 9 velden over de lange diagonaal', CK.legal(p).length === 9, CK.legal(p).length);
p = mk(R({ '9,0': 'W', '8,1': 'b' }), 'w'); l = CK.legal(p);
ok('dam slaat vliegend: landing op elk vrij veld achter de steen (8 mogelijkheden)', l.length === 8 && l.every(m => m.caps.length === 1 && m.caps[0] === idx(8, 1)), l.length);
p = mk(R({ '9,0': 'W', '8,1': 'w' }), 'w');
ok('dam kan niet door een eigen steen', CK.legal(p).every(m => m.path.length === 2 && m.path[1] !== idx(8, 1)) && CK.legal(p).every(m => m.caps.length === 0));
p = mk(R({ '9,0': 'W', '7,2': 'b', '5,2': 'b', '3,4': 'b' }), 'w'); l = CK.legal(p);
ok('dam slaat meerdere stenen in een reeks en neemt de langste', l.length >= 1 && l.every(m => m.caps.length === Math.max(...l.map(x => x.caps.length))) && l[0].caps.length >= 2, l.map(m => m.str + ':' + m.caps.length));
p = mk(R({ '8,9': 'W', '6,7': 'b', '4,7': 'b', '4,5': 'b', '6,5': 'b' }), 'w'); l = CK.legal(p);
ok('dam kan een geslagen steen niet nogmaals slaan (geen oneindige lus rond een vierkant)', l.length >= 1 && l.every(m => new Set(m.caps).size === m.caps.length), l.map(m => m.str));
p = mk(R({ '1,0': 'w', '9,8': 'b' }), 'w');
const pr = CK.play(p, `${idx(1, 0)}-${idx(0, 1)}`);
ok('steen die de overkant bereikt wordt dam', pr.move.promoted && pr.pos.s[idx(0, 1)] === 'W');
p = mk(R({ '2,1': 'w', '1,2': 'b', '1,4': 'b', '9,8': 'b' }), 'w'); l = CK.legal(p);
ok('over de achterlijn en weer terug slaan: de zet eindigt buiten de overkant, dus geen promotie', l.length === 1 && l[0].caps.length === 2 && !CK.play(p, l[0].str).move.promoted && CK.play(p, l[0].str).pos.s[idx(2, 5)] === 'w', l.map(m => m.str));
p = mk(R({ '8,3': 'w', '7,2': 'b' }), 'w');
ok('laatste steen geslagen: wit wint (no_moves)', (() => { const r = CK.play(p, `${idx(8, 3)}-${idx(6, 1)}`); return r.over && r.over.result === '1-0' && r.over.reason === 'no_moves'; })());
p = mk(R({ '9,0': 'W', '0,7': 'B' }), 'w');
let cur = p, over = null, steps = 0; const wm = [`${idx(9, 0)}-${idx(8, 1)}`, `${idx(8, 1)}-${idx(9, 0)}`], bm = [`${idx(0, 7)}-${idx(1, 6)}`, `${idx(1, 6)}-${idx(0, 7)}`];
while (!over && steps < 60) { const mv = steps % 2 === 0 ? wm[(steps / 2) % 2] : bm[((steps - 1) / 2) % 2]; const r = CK.play(cur, mv); cur = r.pos; over = r.over; steps++; }
ok('driemaal dezelfde stelling = remise (repetition) na 9 halve zetten', over && over.result === '1/2-1/2' && over.reason === 'repetition' && steps === 9, [over, steps]);
ok('alle damstenen staan op donkere velden na het perft-spel', (() => { let q = CK.start(); for (let i = 0; i < 30; i++) { const lg = CK.legal(q); if (!lg.length) break; q = CK.play(q, lg[0].str).pos; } return [...q.s].every((ch, i) => ch === '.' || dark(i / 10 | 0, i % 10)); })());
/* computer: legale zetten, volledige partijen zonder fouten, sterker dan willekeurig */
function playGame(lv, lvB, maxPly, rnd) { let pos = CK.start(), n = 0; for (; n < maxPly; n++) { const lvl = pos.t === 'w' ? lv : lvB; const mv = CK.best(pos, lvl, rnd); if (!mv) return { winner: pos.t === 'w' ? 'b' : 'w', n }; const r = CK.play(pos, mv); pos = r.pos; if (r.over) return { winner: r.over.result === '1-0' ? 'w' : r.over.result === '0-1' ? 'b' : 'd', n, reason: r.over.reason }; } return { winner: 'd', n, reason: 'max' }; }
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const res = []; for (let i = 0; i < 6; i++) res.push(playGame(i % 2 ? 1 : 2, i % 2 ? 2 : 1, 300, rnd));
ok('6 partijen computer tegen computer eindigen zonder fout', res.every(r => r && r.n > 4), res);
const wins = res.filter((r, i) => (i % 2 ? r.winner === 'b' : r.winner === 'w')).length;
ok('niveau 2 wint van niveau 1 in de meerderheid (minstens 4 van 6)', wins >= 4, { wins, res });

/* ---------- BACKGAMMON ---------- */
const fixed = (...v) => { let i = 0; return () => (v[i++ % v.length] - 0.5) / 6 + 0.0001; };
const board = (o) => { const pts = Array(25).fill(0); Object.keys(o.pts || {}).forEach(k => pts[k] = o.pts[k]); return { pts, bar: Object.assign({ w: 0, b: 0 }, o.bar), off: Object.assign({ w: 0, b: 0 }, o.off), t: o.t || 'w', dice: (o.rem || []).slice(), rem: (o.rem || []).slice() }; };
const sum = (pt, side) => pt.reduce((a, v) => a + (side === 'w' ? (v > 0 ? v : 0) : (v < 0 ? -v : 0)), 0);
const bs = BG.init(fixed(3, 5));
ok('start: 15 stenen per kleur en pipcount 167 voor beide', sum(bs.pts, 'w') === 15 && sum(bs.pts, 'b') === 15 && BG.pips(bs, 'w') === 167 && BG.pips(bs, 'b') === 167);
ok('start: wit begint met de worp 3 en 5', bs.t === 'w' && bs.dice.join() === '3,5' && bs.rem.length === 2);
let m = BG.legal(bs);
ok('start 3-5: nooit naar een punt met 2+ tegenstanders; 24-19 geblokkeerd, 24-21 en 13-8 kunnen', m.every(x => x.to === 'off' || BG.count(bs, 'b', x.to) < 2) && !m.some(x => x.from === 24 && x.to === 19) && m.some(x => x.from === 24 && x.to === 21 && x.die === 3) && m.some(x => x.from === 13 && x.to === 8 && x.die === 5));
let q = board({ pts: { 24: 1, 10: 3 }, bar: { w: 1 }, rem: [3, 6] });
ok('met een steen op de bar mag alleen die opnieuw invoeren (wit: 25-dobbelsteen)', BG.legal(q).length === 2 && BG.legal(q).every(x => x.from === 'bar') && BG.legal(q).map(x => x.to).sort().join() === '19,22', BG.legal(q));
q = board({ pts: { 22: -2, 24: 1, 10: 3 }, bar: { w: 1 }, rem: [3, 5] });
ok('invoeren geblokkeerd met 3 (punt 22 bezet door 2), met 5 (punt 20) kan', BG.legal(q).length === 1 && BG.legal(q)[0].to === 20 && BG.legal(q)[0].die === 5, BG.legal(q));
q = board({ pts: { 22: -2, 19: -2, 10: 3 }, bar: { w: 1 }, rem: [3, 6] });
ok('beide invoerpunten geblokkeerd: geen legale zet', BG.legal(q).length === 0);
q = board({ pts: { 10: 1, 7: -1 }, rem: [3, 4] }); let r = BG.play(q, '10-7', fixed(2, 2));
ok('slaan: tegenstander op de bar, eigen steen op het punt', r.pos.bar.b === 1 && r.pos.pts[7] === 1 && r.move.hit === true && r.pos.rem.join() === '4');
q = board({ pts: { 10: 1, 20: -1 }, rem: [3] }); r = BG.play(q, '10-7', fixed(2, 4));
ok('laatste dobbelsteen gespeeld: zwart is aan zet met de nieuwe worp 2 en 4', r.pos.t === 'b' && r.pos.dice.join() === '2,4' && r.move.turnEnded && r.move.newDice.join() === '2,4');
q = board({ pts: { 13: 4, 1: -1 }, rem: [2, 2, 2, 2] }); let cur2 = q, c = 0; while (cur2.t === 'w' && c < 8) { cur2 = BG.play(cur2, BG.legal(cur2)[0].str, fixed(1, 2)).pos; c++; }
ok('dubbel (4x2): precies vier zetten, daarna wisselt de beurt', c === 4 && cur2.t === 'b', c);
q = board({ pts: { 3: 2, 8: 1 }, rem: [3, 4] });
ok('niet uitgooien zolang er een steen buiten het thuisbord staat', !BG.legal(q).some(x => x.to === 'off'));
q = board({ pts: { 3: 2, 6: 1 }, rem: [3, 6] });
ok('uitgooien exact: 3 met een 3, 6 met een 6', BG.legal(q).some(x => x.from === 3 && x.to === 'off' && x.die === 3) && BG.legal(q).some(x => x.from === 6 && x.to === 'off' && x.die === 6));
q = board({ pts: { 3: 2, 2: 1 }, rem: [5] });
ok('te hoge dobbelsteen mag alleen vanaf de achterste steen (punt 3 ja, punt 2 nee)', BG.legal(q).some(x => x.from === 3 && x.to === 'off') && !BG.legal(q).some(x => x.from === 2 && x.to === 'off'), BG.legal(q));
q = board({ pts: { 22: -2, 24: -1 }, rem: [3, 1], t: 'b' }); const lb = BG.legal(q);
ok('zwart gooit uit richting 25: exact en met overschot', lb.some(x => x.from === 22 && x.to === 'off' && x.die === 3) && lb.some(x => x.from === 24 && x.to === 'off' && x.die === 1));
q = board({ pts: { 8: 1, 6: 1, 5: -2, 3: -2 }, rem: [3, 2] });
ok('beide dobbelstenen moeten worden gespeeld als dat kan: alleen 6-4 leidt daartoe', BG.legal(q).length === 1 && BG.legal(q)[0].str === '6-4', BG.legal(q).map(x => x.str));
q = board({ pts: { 24: 1, 19: -2 }, rem: [2, 3] });
ok('kan maar één dobbelsteen: de hoogste moet (24-21 met de 3, niet 24-22 met de 2)', BG.legal(q).length === 1 && BG.legal(q)[0].die === 3 && BG.legal(q)[0].str === '24-21', BG.legal(q).map(x => x.str));
try { BG.play(bs, '24-22', fixed(1, 1)); ok('zet met een niet-beschikbare dobbelsteen is illegaal', false); } catch (e) { ok('zet met een niet-beschikbare dobbelsteen is illegaal', e.code === 'illegal'); }
try { BG.play(bs, 'bar-3', fixed(1, 1)); ok('van de bar zonder steen op de bar is illegaal', false); } catch (e) { ok('van de bar zonder steen op de bar is illegaal', e.code === 'illegal'); }
q = board({ pts: { 1: 1 }, off: { w: 14 }, rem: [1, 2] }); r = BG.play(q, '1-off', fixed(1, 2));
ok('15e steen uitgegooid: wit wint (1-0, borne_off)', r.over && r.over.result === '1-0' && r.pos.off.w === 15);
q = board({ pts: { 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 10: 1, 1: -1 }, rem: [1] }); r = BG.play(q, '10-9', fixed(4, 4, 3, 5));
ok('zwart zit achter een blokkade van 6 punten: automatisch gepast, wit gooit opnieuw', r.move.passes.length === 1 && r.move.passes[0].by === 'b' && r.pos.t === 'w' && r.pos.rem.length > 0, [r.move.passes, r.pos.t]);
function bgGame(l1, l2, rn) { let pos = BG.init(rn), n = 0; while (n < 3000) { n++; const seq = BG.best(pos, pos.t === 'w' ? l1 : l2, rn); if (!seq.length) return { err: 'geen zetten', n }; for (const s of seq) { const rr = BG.play(pos, s, rn); pos = rr.pos; if (rr.over) return { winner: rr.over.result === '1-0' ? 'w' : 'b', n, w: sum(pos.pts, 'w') + pos.bar.w + pos.off.w, b: sum(pos.pts, 'b') + pos.bar.b + pos.off.b }; } } return { err: 'te lang', n }; }
let s2 = 777; const rn2 = () => (s2 = (s2 * 1664525 + 1013904223) >>> 0) / 4294967296;
const bgRes = []; for (let i = 0; i < 12; i++) bgRes.push(bgGame(i % 2 ? 1 : 3, i % 2 ? 3 : 1, rn2));
ok('12 partijen computer tegen computer lopen volledig uit (zonder fout of vastlopen)', bgRes.every(x => !x.err), bgRes.filter(x => x.err));
ok('altijd 15 stenen per kleur (niets verdwijnt of ontstaat)', bgRes.every(x => x.w === 15 && x.b === 15), bgRes.filter(x => x.w !== 15 || x.b !== 15));
const strong = bgRes.filter((x, i) => (i % 2 ? x.winner === 'b' : x.winner === 'w')).length;
ok('niveau 3 wint vaker dan niveau 1 (minstens 8 van 12)', strong >= 8, strong);

/* ---------- gedeelde scheidsrechter ---------- */
let g = G.newGame('checkers', 'g1', 'erik', 'oscar', 'w', null, 1000, fixed(1, 1));
ok('nieuwe damspartij: wachtend, paarsleutel met spelsoort', g.status === 'pending' && g.pairKey === 'erik|oscar|checkers' && G.pairKey('erik', 'oscar', 'chess') === 'erik|oscar');
g.status = 'active';
const first = G.ck.legal(g.pos)[0].str;
ok('zwart mag niet beginnen', (() => { try { G.move(g, 'oscar', first, 0, 1001); return false; } catch (e) { return e.code === 'not_your_turn'; } })());
ok('verouderde ply geweigerd', (() => { try { G.move(g, 'erik', first, 5, 1001); return false; } catch (e) { return e.code === 'stale'; } })());
ok('buitenstaander geweigerd', (() => { try { G.move(g, 'hanna', first, 0, 1001); return false; } catch (e) { return e.code === 'forbidden'; } })());
G.move(g, 'erik', first, 0, 1001);
ok('geldige zet: ply 1, beurt naar zwart', g.ply === 1 && g.pos.t === 'b' && g.moves.length === 1);
ok('remise vragen, wachten, accepteren', (() => { G.offerDraw(g, 'erik', 1002); G.answerDraw(g, 'oscar', true, 1003); return g.status === 'finished' && g.result === '1/2-1/2'; })());
let gb = G.newGame('backgammon', 'g2', 'erik', 'cpu', 'w', 2, 1000, fixed(2, 3));
ok('backgammon tegen computer is meteen actief met worp en niveau', gb.status === 'active' && gb.level === 2 && gb.pos.dice.length === 2);
ok('backgammon kent geen remise', (() => { try { G.offerDraw(gb, 'erik', 1); return false; } catch (e) { return e.code === 'no_draw'; } })());
ok('opgeven werkt: tegenstander wint', (() => { G.resign(gb, 'erik', 5); return gb.result === '0-1' && gb.reason === 'resign'; })());
ok('onbekend spel geweigerd', (() => { try { G.newGame('poker', 'x', 'a', 'b', 'w', 1, 1); return false; } catch (e) { return e.code === 'bad_game'; } })());
console.log(`\nSPELLEN-TESTS: ${checks} controles, FAILS: ${fails || 'geen'}`); process.exit(fails ? 1 : 0);
