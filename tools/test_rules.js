// Regeltests: perft tegen bekende waarden + gerichte stellingen. Draai: node tools/test_rules.js
const R = require('../js/rules.js');
let fails = 0, checks = 0;
function eq(name, got, exp) { checks++; if (got !== exp) { fails++; console.log('FAIL', name, 'kreeg', got, 'verwacht', exp); } else console.log('ok  ', name); }
const perft = [
  ['start d1', R.DEFAULT_FEN, 1, 20], ['start d2', R.DEFAULT_FEN, 2, 400], ['start d3', R.DEFAULT_FEN, 3, 8902], ['start d4', R.DEFAULT_FEN, 4, 197281],
  ['kiwipete d1', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 1, 48],
  ['kiwipete d2', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 2, 2039],
  ['kiwipete d3', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['pos3 d4', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['pos4 d3', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['pos5 d3', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
];
for (const [n, f, d, e] of perft) eq('perft ' + n, new R.Game(f).perft(d), e);
let g;
g = new R.Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); eq('rokade kort mag', !!g.move('e1g1'), true);
g = new R.Game('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1'); eq('rokade door schaak (f1 aangevallen) geweigerd', g.move('e1g1'), null);
g = new R.Game('r3k2r/8/8/8/8/8/8/R3K2r w Qkq - 0 1'); eq('rokade uit schaak geweigerd', g.move('e1c1'), null);
g = new R.Game('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3'); eq('en passant direct', g.move('d4e3') ? g.fen().split(' ')[0] : null, 'rnbqkbnr/ppp1pppp/8/8/8/4p3/PPPP1PPP/RNBQKBNR');
g = new R.Game('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3'); g.move('a7a6'); g.move('a2a3'); eq('en passant later geweigerd', g.move('d4e3'), null);
['q','r','b','n'].forEach(p => { const h = new R.Game('8/P6k/8/8/8/8/8/K7 w - - 0 1'); const m = h.move('a7a8' + p); eq('promotie ' + p, m && h.get('a8').type, p); });
g = new R.Game('8/P6k/8/8/8/8/8/K7 w - - 0 1'); eq('promotie zonder keuze geweigerd', g.move('a7a8'), null);
g = new R.Game('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1'); eq('gepend stuk mag niet weg', g.move('e2d3'), null);
g = new R.Game(); ['f2f3','e7e5','g2g4','d8h4'].forEach(u => g.move(u)); eq('schaakmat (gekkenmat)', g.status().reason, 'checkmate'); eq('uitslag 0-1', g.status().result, '0-1'); eq('SAN mat-teken', g.history().pop(), 'Qh4#');
g = new R.Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); eq('pat', g.status().reason, 'stalemate');
g = new R.Game('8/8/8/4k3/8/8/2B5/4K3 b - - 0 1'); eq('onvoldoende materiaal K+L', g.status().reason, 'insufficient');
g = new R.Game('8/8/8/4k3/8/8/2N1N3/4K3 b - - 0 1'); eq('K+2P is niet automatisch remise', g.status().over, false);
g = new R.Game(); const loop = ['g1f3','g8f6','f3g1','f6g8'];
for (let i = 0; i < 2; i++) loop.forEach(u => g.move(u)); eq('drievoudig = alleen hint', g.status().hint + '/' + g.status().over, 'threefold/false');
for (let i = 0; i < 2; i++) loop.forEach(u => g.move(u)); eq('vijfvoudig = automatisch remise', g.status().reason, 'fivefold');
g = new R.Game('4k3/8/8/8/8/8/8/R3K3 w - - 100 80'); eq('50 zetten = hint', g.status().hint, 'fifty');
g = new R.Game('4k3/8/8/8/8/8/8/R3K3 w - - 150 120'); eq('75 zetten = automatisch', g.status().reason, 'seventyfive');
g = new R.Game('8/8/8/8/8/2N3N1/8/K1k5 w - - 0 1'); eq('SAN disambiguatie Nce2+/Nge2+', g.moves().includes('Nce2+') && g.moves().includes('Nge2+'), true);
g = new R.Game('4k3/8/8/8/8/8/R6R/4K3 w - - 0 1'); eq('SAN disambiguatie torens Rad2', g.moves().includes('Rad2') && g.moves().includes('Rhd2'), true);
g = new R.Game(); eq('illegale zet geweigerd', g.move('e2e5'), null); eq('zet van verkeerde kleur geweigerd', g.move('e7e5'), null);
try { R.replay(null, ['e2e4','e2e4']); eq('replay weigert illegale historie', 'geen fout', 'fout'); } catch (e) { eq('replay weigert illegale historie', 'fout', 'fout'); }
console.log(`\nREGELTESTS: ${checks} controles, FAILS: ${fails ? fails : 'geen'}`);
process.exit(fails ? 1 : 0);
