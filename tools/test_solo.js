/* Regeltests Snake, Tetris, Sudoku en Patience (js/solo-logic.js). Draai: node tools/test_solo.js */
const L = require('../GITHUB/js/solo-logic.js'); const { Snake, Tetris: T, Sudoku: S, Klondike: K } = L;
let fails = 0, checks = 0; const ok = (n, c, i) => { checks++; if (!c) { fails++; console.log('FAIL', n, i === undefined ? '' : JSON.stringify(i)); } else console.log('ok  ', n); };
let seed = 42; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const zero = () => 0;

/* ---------- SNAKE ---------- */
let s = Snake.init(10, 10, rnd);
ok('snake: start met 3 segmenten, kijkt naar rechts, eten niet op de slang', s.snake.length === 3 && s.dir === 'right' && !s.snake.some(p => p.x === s.food.x && p.y === s.food.y));
Snake.step(s, rnd); ok('snake: stap naar rechts', s.snake[0].x === 6 && s.snake.length === 3);
Snake.turn(s, 'left'); Snake.step(s, rnd); ok('snake: niet direct omkeren (180 graden genegeerd)', s.snake[0].x === 7 && !s.over);
Snake.turn(s, 'up'); Snake.turn(s, 'left'); Snake.step(s, rnd); ok('snake: twee snelle draaien kunnen niet alsnog omkeren (laatste richting telt vanaf de huidige)', s.snake[0].y === 4 && s.snake[0].x === 7, s.snake[0]);
s = Snake.init(10, 10, rnd); s.food = { x: 6, y: 5 }; Snake.step(s, rnd);
ok('snake: eten laat de slang groeien en verhoogt de score, nieuw eten ergens anders', s.snake.length === 4 && s.score === 1 && s.food && !s.snake.some(p => p.x === s.food.x && p.y === s.food.y));
s = Snake.init(10, 10, rnd); s.snake[0].x = 9; s.snake = [{ x: 9, y: 5 }, { x: 8, y: 5 }, { x: 7, y: 5 }]; Snake.step(s, rnd);
ok('snake: muur raken = einde', s.over && s.reason === 'wall');
s = Snake.init(10, 10, rnd); s.snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }, { x: 5, y: 4 }]; s.dir = s.next = 'up'; s.food = { x: 0, y: 0 }; Snake.turn(s, 'left'); Snake.step(s, rnd);
ok('snake: jezelf raken = einde', s.over && s.reason === 'self', [s.over, s.reason]);
s = Snake.init(10, 10, rnd); s.snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }]; s.dir = s.next = 'up'; s.food = { x: 0, y: 0 }; Snake.turn(s, 'right'); Snake.step(s, rnd);
ok('snake: in de plek van de staart stappen mag (die schuift op)', !s.over, [s.over, s.reason]);
s = Snake.init(3, 1, rnd); s.snake = [{ x: 1, y: 0 }, { x: 0, y: 0 }]; s.food = { x: 2, y: 0 }; s.dir = s.next = 'right'; Snake.step(s, rnd);
ok('snake: bord vol = gewonnen', s.over && s.won);
(() => { let ok2 = true; for (let i = 0; i < 40; i++) { let q = Snake.init(8, 8, rnd), n = 0; while (!q.over && n++ < 500) { const d = ['up', 'down', 'left', 'right'][Math.floor(rnd() * 4)]; Snake.turn(q, d); Snake.step(q, rnd); if (q.food && q.snake.some(p => p.x === q.food.x && p.y === q.food.y)) ok2 = false; } } ok('snake: 40 willekeurige spellen: eten ligt nooit op de slang, nooit vastlopen', ok2); })();

/* ---------- TETRIS ---------- */
let t = T.init(rnd, { startLevel: 1 });
ok('tetris: leeg bord 10x20, huidige en volgende steen, score 0, level 1', t.board.length === 20 && t.board[0].length === 10 && t.cur && t.next && t.score === 0 && t.level === 1);
(() => { const q = T.init(rnd); const seen = [q.cur.t, q.next]; for (let i = 0; i < 5; i++) seen.push(T.nextType(q, rnd)); ok('tetris: 7-bag: de eerste 7 stenen zijn alle 7 soorten', new Set([q.cur.t, q.next].concat([...Array(5)].map(() => T.nextType(q, rnd)))).size === 7 || new Set(seen).size === 7, seen); })();
['I', 'O', 'T', 'S', 'Z', 'J', 'L'].forEach(ty => { const p = { t: ty, r: 0, x: 3, y: 5 }; for (let r = 0; r < 4; r++) { p.r = r; if (T.cells(p).length !== 4) ok('tetris: vorm ' + ty, false); } });
ok('tetris: elke vorm heeft in elke rotatie 4 vakjes, I-vorm is horizontaal bij r=0 en verticaal bij r=1', (() => { const a = T.cells({ t: 'I', r: 0, x: 0, y: 0 }), b = T.cells({ t: 'I', r: 1, x: 0, y: 0 }); return new Set(a.map(c => c[1])).size === 1 && new Set(b.map(c => c[0])).size === 1; })());
t = T.init(rnd); t.cur = { t: 'I', r: 0, x: 3, y: 0 };
ok('tetris: links en rechts schuiven, tegen de wand stoppen', (() => { let n = 0; while (T.shift(t, -1)) n++; const left = t.cur.x; let m = 0; while (T.shift(t, 1)) m++; return left === 0 && t.cur.x === 6 && n === 3 && m === 6; })());
t = T.init(rnd); t.cur = { t: 'I', r: 1, x: -1, y: 3 };
ok('tetris: draaien tegen de wand gebruikt een kick (steen blijft binnen het bord)', (() => { const okr = T.rotate(t, 1); return okr && T.cells(t.cur).every(c => c[0] >= 0 && c[0] < 10); })(), t.cur);
t = T.init(rnd); t.cur = { t: 'O', r: 0, x: 3, y: 0 }; ok('tetris: O draait niet', T.rotate(t, 1) === false && t.cur.r === 0);
t = T.init(rnd); for (let x = 0; x < 10; x++) t.board[19][x] = 1; t.board[19][4] = 0; t.board[19][5] = 0; t.cur = { t: 'O', r: 0, x: 3, y: 0 }; t.next = 'T';
let res = T.hardDrop(t, rnd);
ok('tetris: een volle rij verdwijnt (1 rij: 100 punten × level 1) en harde val geeft 2 per rij', res.cleared === 1 && t.lines === 1 && t.score === 100 + 2 * 18 && t.board[19].filter(v => v).length === 2, { cleared: res.cleared, score: t.score, row: t.board[19] });
t = T.init(rnd); for (let y = 16; y < 20; y++) for (let x = 0; x < 10; x++) t.board[y][x] = (x === 0 ? 0 : 1); t.cur = { t: 'I', r: 1, x: -2, y: 0 }; t.next = 'T'; res = T.hardDrop(t, rnd);
ok('tetris: tetris (4 rijen tegelijk) = 800 × level', res.cleared === 4 && t.score >= 800, [res, t.score]);
t = T.init(rnd, { startLevel: 1, linesPerLevel: 2 }); t.lines = 1; for (let x = 0; x < 10; x++) t.board[19][x] = 1; t.board[19][0] = 0; t.board[19][1] = 0; t.cur = { t: 'O', r: 0, x: -1, y: 0 }; t.next = 'T'; T.hardDrop(t, rnd);
ok('tetris: level stijgt na linesPerLevel rijen (2 rijen -> level 2)', t.lines === 2 && t.level === 2, [t.lines, t.level]);
ok('tetris: valsnelheid neemt toe per level en heeft een bodem (70 ms)', T.gravityMs(1) === 800 && T.gravityMs(5) < T.gravityMs(2) && T.gravityMs(30) === 70 && T.gravityMs(15) >= 70, [T.gravityMs(1), T.gravityMs(5), T.gravityMs(15)]);
t = T.init(rnd, { startLevel: 5, maxLevel: 6, linesPerLevel: 1 }); t.lines = 50; ok('tetris: startlevel van de beheerder en maximum level', t.level === 5 && T.levelFor(t) === 6);
t = T.init(rnd); for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) t.board[y][x] = (x % 2) ? 1 : 0; t.board[0][3] = 1; t.board[0][4] = 1; t.board[0][5] = 1; t.board[0][6] = 1; t.board[1][3] = 1; t.board[1][4] = 1; t.board[1][5] = 1; t.board[1][6] = 1; t.next = 'T'; T.lock(t, rnd);
ok('tetris: bord vol bij het verschijnen van een nieuwe steen = game over', t.over === true);
t = T.init(rnd); t.over = false; const y0 = t.cur.y; T.down(t, rnd, true); ok('tetris: zachte val geeft 1 punt per rij', t.cur.y === y0 + 1 && t.score === 1);
(() => { let n = 0, over = false; const q = T.init(rnd); while (!q.over && n++ < 600) { if (rnd() < 0.5) T.shift(q, rnd() < 0.5 ? -1 : 1); if (rnd() < 0.3) T.rotate(q, 1); T.hardDrop(q, rnd); } ok('tetris: een gespeeld willekeurig spel eindigt netjes (game over, geen fouten)', q.over && q.board.every(r => r.length === 10) && q.board.length === 20, n); })();

/* ---------- SUDOKU ---------- */
const sol = S.generate(rnd, 40, 4000); const valid = g => { for (let u = 0; u < 9; u++) { const r = new Set(), c = new Set(), b = new Set(); for (let k = 0; k < 9; k++) { r.add(g[u * 9 + k]); c.add(g[k * 9 + u]); b.add(g[(Math.floor(u / 3) * 3 + Math.floor(k / 3)) * 9 + (u % 3) * 3 + k % 3]); } if (r.size !== 9 || c.size !== 9 || b.size !== 9 || r.has(0)) return false; } return true; };
ok('sudoku: oplossing is een geldig, volledig rooster', valid(sol.solution));
ok('sudoku: puzzel (makkelijk, doel 40 hints) heeft precies één oplossing en minder dan 81 hints', S.count(sol.puzzle.slice(), 2) === 1 && sol.clues <= 45 && sol.clues >= 17 && sol.puzzle.filter(v => v).length === sol.clues, sol.clues);
ok('sudoku: de puzzel bevat de oplossing (hints kloppen)', sol.puzzle.every((v, i) => !v || v === sol.solution[i]));
ok('sudoku: solver vindt dezelfde oplossing', JSON.stringify(S.solve(sol.puzzle)) === JSON.stringify(sol.solution));
[['gemiddeld', 32], ['moeilijk', 26], ['expert', 22]].forEach(([nm, cl]) => { const t0 = Date.now(); const g = S.generate(rnd, cl, 2500); ok('sudoku ' + nm + ': unieke oplossing, hints ≤ doel+8 (binnen tijdbudget ' + (Date.now() - t0) + ' ms)', S.count(g.puzzle.slice(), 2) === 1 && g.clues <= cl + 8, g.clues); });
ok('sudoku: moeilijker niveau = minder hints', (() => { const e = S.generate(rnd, 40, 2000).clues, h = S.generate(rnd, 26, 2500).clues; return h < e; })());
ok('sudoku: conflicten (dubbel in rij, kolom of blok) worden gevonden', (() => { const g = sol.puzzle.slice(); const i = g.findIndex(v => !v); const wrong = sol.solution[i] === 9 ? 1 : sol.solution[i] + 1; return S.conflicts(g).length === 0 && (() => { const peers = S.peers[i]; const pv = peers.map(p => g[p]).find(v => v); g[i] = pv; return S.conflicts(g).includes(i); })(); })());
ok('sudoku: compleet = alle vakken gevuld en geen conflicten', S.complete(sol.solution) && !S.complete(sol.puzzle) && (() => { const g = sol.solution.slice(); g[0] = g[1]; return !S.complete(g); })());
ok('sudoku: een fout ingevuld cijfer (dubbel in een rij/kolom/blok) wordt als conflict herkend en telt niet als compleet', (() => { const g = sol.puzzle.slice(); const i = g.findIndex(v => !v); const j = S.peers[i].find(p => g[p]); g[i] = g[j]; return S.conflicts(g).includes(i) && S.conflicts(g).includes(j) && !S.complete(g); })());
ok('sudoku: een cel zonder kandidaten (alle 9 cijfers bij de buren) maakt het rooster onoplosbaar', (() => { const g = Array(81).fill(0); [1, 2, 3].forEach((v, k) => g[1 + k] = v); [4, 5, 6].forEach((v, k) => g[9 + k] = v); [7, 8].forEach((v, k) => g[18 + k] = v); g[9 + 3] = 0; g[30] = 9; return S.count(g.slice(), 1) >= 0 && (() => { const h = Array(81).fill(0); const row = [1, 2, 3, 4, 5, 6, 7, 8]; row.forEach((v, c) => h[c + 1] = v); h[9 * 1 + 0] = 9; return S.count(h.slice(), 1) === 0; })(); })());

/* ---------- PATIENCE ---------- */
let k = K.deal(rnd, 1);
ok('patience: deling = 28 kaarten in 7 kolommen (1..7), alleen de bovenste open, 24 in de voorraad, alle 52 uniek', k.tab.map(c => c.length).join() === '1,2,3,4,5,6,7' && k.tab.every(c => c.every((x, i) => x.up === (i === c.length - 1))) && k.stock.length === 24 && new Set(k.tab.flat().map(x => x.id).concat(k.stock)).size === 52);
const mkk = (tab, o) => Object.assign({ tab: tab.map(c => c.map(x => typeof x === 'number' ? { id: x, up: true } : x)), stock: [], waste: [], found: [[], [], [], []], draw: 1, moves: 0, hist: [], won: false }, o || {});
const card = (su, r) => su * 13 + r; /* r: 0=A .. 12=K */
k = mkk([[card(0, 5)], [card(1, 4)], [], [], [], [], []]);
ok('patience: rode 5 (harten 4 = id 17) op zwarte 6? (schoppen 5): rang 4 op rang 5 met andere kleur mag', K.moveTab(k, 1, 0, 0) && k.tab[0].length === 2 && k.tab[1].length === 0);
k = mkk([[card(0, 5)], [card(0, 4)], [], [], [], [], []]); ok('patience: zelfde kleur op elkaar mag niet', !K.moveTab(k, 1, 0, 0) && k.tab[1].length === 1);
k = mkk([[card(0, 5)], [card(1, 6)], [], [], [], [], []]); ok('patience: verkeerde rang mag niet', !K.moveTab(k, 1, 0, 0));
k = mkk([[card(0, 12)], [card(1, 11)], [], [], [], [], []]); ok('patience: alleen een heer op een lege kolom', K.moveTab(k, 0, 0, 2) && k.tab[2].length === 1 && !K.moveTab(k, 1, 0, 3));
k = mkk([[{ id: card(3, 3), up: false }, card(0, 5), card(1, 4)], [card(1, 6)], [], [], [], [], []]); ok('patience: reeks verplaatsen (zwarte 5 + rode 4 op rode 6 geldt niet: rang 5 op rang 6 kleur zwart/rood ok) en onderliggende kaart wordt omgedraaid', (() => { const r = K.moveTab(k, 0, 1, 1); return r && k.tab[1].length === 3 && k.tab[0][0].up === true; })());
k = mkk([[{ id: card(1, 6), up: false }, card(0, 5)], [card(2, 6)], [], [], [], [], []]); ok('patience: dichte (omgekeerde) kaart kan niet worden verplaatst', !K.moveTab(k, 0, 0, 1));
k = mkk([[], [], [], [], [], [], []], { stock: [10, 11, 12, 13, 14], draw: 3 }); K.drawStock(k);
ok('patience: 3 kaarten trekken, bovenste zichtbaar bovenop (laatste getrokken)', k.waste.length === 3 && k.stock.length === 2 && k.waste[2] === 12 && k.moves === 1);
K.drawStock(k); K.drawStock(k);
ok('patience: voorraad leeg -> opnieuw omdraaien (recycle) in dezelfde volgorde', k.stock.length === 5 && k.waste.length === 0 && K.drawStock(k) && k.waste.length === 3);
k = mkk([[card(2, 0)], [], [], [], [], [], []]); ok('patience: aas naar de fundering, daarna alleen de 2 van dezelfde kleur', K.toFound(k, { from: 'tab', col: 0 }) && k.found[2].length === 1 && !K.canFound(k, card(1, 1)) && K.canFound(k, card(2, 1)));
k = mkk([[card(2, 1)], [], [], [], [], [], []]); ok('patience: 2 zonder aas mag niet naar de fundering', !K.toFound(k, { from: 'tab', col: 0 }));
k = mkk([[card(0, 12)], [], [], [], [], [], []], { found: [[...Array(12).keys()].map(r => card(0, r)), [], [], []] }); K.toFound(k, { from: 'tab', col: 0 }); ok('patience: schoppen compleet = fundering 13', k.found[0].length === 13);
k = mkk([[card(1, 5)], [], [], [], [], [], []], { found: [[0, 1, 2, 3, 4], [], [], []] }); ok('patience: foundToTab: schoppen 5 (rang 4, id 4) op rode 6? rode 5 (rang 5) ... rang 4 op rang 5 andere kleur: ja', K.foundToTab(k, 0, 0) && k.found[0].length === 4 && k.tab[0].length === 2);
k = mkk([[card(0, 5)], [card(1, 4)], [], [], [], [], []]); const before = JSON.stringify(k.tab); K.moveTab(k, 1, 0, 0); ok('patience: ongedaan maken herstelt de stand precies', K.undo(k) && JSON.stringify(k.tab) === before && k.moves === 0);
ok('patience: ongedaan maken zonder zetten kan niet', !K.undo(mkk([[], [], [], [], [], [], []])));
ok('patience: automatisch afmaken: laatste kaarten gaan naar de fundering en de partij is gewonnen bij 52', (() => { const q = mkk([[], [], [], [], [], [], []], { found: [[...Array(12).keys()].map(r => card(0, r)), [...Array(13).keys()].map(r => card(1, r)), [...Array(13).keys()].map(r => card(2, r)), [...Array(13).keys()].map(r => card(3, r))] }); q.tab[0] = [{ id: card(0, 12), up: true }]; if (!K.canAutoFinish(q)) return false; K.autoFinish(q); return q.won === true && q.found[0].length === 13; })());
ok('patience: automatisch afmaken kan niet met een dichte kaart of voorraad', !K.canAutoFinish(mkk([[{ id: 5, up: false }], [], [], [], [], [], []])) && !K.canAutoFinish(mkk([[], [], [], [], [], [], []], { stock: [1] })));
ok('patience: na veel zetten blijven alle 52 kaarten uniek aanwezig', (() => { const q = K.deal(rnd, 3); for (let n = 0; n < 400; n++) { K.autoOne(q) || K.drawStock(q) || 0; const c = Math.floor(rnd() * 7), d = Math.floor(rnd() * 7); K.moveTab(q, c, Math.floor(rnd() * Math.max(1, q.tab[c].length)), d); K.wasteToTab(q, d); if (rnd() < 0.1) K.undo(q); } const all = q.tab.flat().map(x => x.id).concat(q.stock, q.waste, q.found.flat()); return all.length === 52 && new Set(all).size === 52; })());
console.log(`\nSOLO-TESTS: ${checks} controles, FAILS: ${fails || 'geen'}`); process.exit(fails ? 1 : 0);
