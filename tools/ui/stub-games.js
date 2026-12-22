/* Testomgeving 0.8: breidt de nagebootste store uit met spellen, instellingen, scores en beheer, en levert een nepschaakregelaar + nepbord
   zodat de indeling van het schaakscherm (chat onder het bord, ⋯-menu) getest kan worden. Gebruikt de ECHTE games.js voor dammen en backgammon. */
(function () {
  var st = MAT.store, docs = {}, seq = 0, me = 'erik', scoreCalls = [], adminCalls = [];
  window.__settings = { games: { chess: true, checkers: true, backgammon: true, snake: true, tetris: true, sudoku: true, solitaire: true }, chat: { enabled: true, max: 500, perMin: 20 }, solo: { snake: { speed: 1 }, tetris: { startLevel: 1, maxLevel: 15, linesPerLevel: 10 }, sudoku: { easy: 40, medium: 32, hard: 26, expert: 22 }, solitaire: { draw: 1 } }, announcement: '' };
  st.settings = function () { return JSON.parse(JSON.stringify(window.__settings)); };
  st.gameOn = function (id) { return window.__settings.games[id] !== false; };
  function emit(e) { window.__test.emit(e || { type: 'local' }); }
  st.games.list = function () { return Object.keys(docs).map(function (k) { return docs[k]; }).sort(function (a, b) { return b.updated - a.updated; }); };
  st.games.get = function (id) { return docs[id] ? JSON.parse(JSON.stringify(docs[id])) : null; };
  st.games.activeWith = function (opp, type) { type = type || 'chess'; return Object.keys(docs).map(function (k) { return docs[k]; }).filter(function (g) { return ((g.type || 'chess') === type) && (g.status === 'active' || g.status === 'pending') && (g.w === opp || g.b === opp); })[0] || null; };
  st.games.challenge = async function (opp, color, level, game) {
    game = game || 'chess'; if (st.games.activeWith(opp, game)) { var e = new Error('x'); e.code = 'pair_busy'; e.gameId = st.games.activeWith(opp, game).id; throw e; }
    var g;
    if (game === 'chess') { var F = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; g = { id: 'g' + (++seq), type: 'chess', w: color === 'b' ? opp : me, b: color === 'b' ? me : opp, challenger: me, status: opp === 'cpu' ? 'active' : 'pending', fen0: F, fen: F, moves: [], sans: [], ply: 0, level: opp === 'cpu' ? level : null, draw: null, updated: Date.now(), pairKey: [me, opp].sort().join('|') }; }
    else { g = MAT.games.newGame(game, 'g' + (++seq), me, opp, color === 'r' ? 'w' : color, level, Date.now()); }
    docs[g.id] = g; emit(); return JSON.parse(JSON.stringify(g));
  };
  st.games.respond = async function (id, acc) { var g = docs[id]; g.status = acc ? 'active' : 'declined'; g.updated = Date.now(); emit(); return g; };
  st.games.resign = async function (id) { var g = docs[id], c = g.w === me ? 'w' : 'b'; g.status = 'finished'; g.result = c === 'w' ? '0-1' : '1-0'; g.reason = 'resign'; emit(); return g; };
  st.games.offerDraw = async function (id) { var g = docs[id]; var r = MAT.games.offerDraw(g, me, Date.now()); emit(); return { cpu: r.cpu, accepted: false, game: g }; };
  st.games.answerDraw = async function (id, acc) { MAT.games.answerDraw(docs[id], me, acc, Date.now()); emit(); return docs[id]; };
  st.moves = { submit: async function (id, mv, ply, asCpu) {
    var g = docs[id]; if (window.__failMove) { var e = new Error('x'); e.code = window.__failMove; throw e; }
    var m = MAT.games.move(g, asCpu ? 'cpu' : me, mv, ply, Date.now()); window.__moves = (window.__moves || []).concat([mv]); emit(); return { move: m, game: JSON.parse(JSON.stringify(g)) }; } };
  st.scores = { top: async function (g) { return { game: g, high: true, rows: [{ user: 'oscar', name: 'Oscar', mode: 'normal', score: 17, ts: 1 }, { user: 'erik', name: 'Erik', mode: 'normal', score: 9, ts: 2 }] }; }, submit: async function (g, m, s, x) { scoreCalls.push([g, m, s, x]); } };
  st.admin = { addUser: async function (n, p, r) { adminCalls.push(['add', n, p, r]); return {}; }, players: async function () { adminCalls.push(['players']); return [{ id: 'erik', name: 'Erik', role: 'admin', rating: 1210, online: true, lastSeen: Date.now() }, { id: 'oscar', name: 'Oscar', role: 'player', rating: 1190, online: false, lastSeen: Date.now() - 7200000 }, { id: 'hanna', name: 'Hanna', role: 'player', rating: 1200, blocked: true, lastSeen: 0 }]; },
    updatePlayer: async function (id, f) { adminCalls.push(['update', id, f]); return {}; }, games: async function () { return st.games.list().map(function (g) { return { id: g.id, type: g.type || 'chess', w: g.w, b: g.b, status: g.status, ply: g.ply, reason: g.reason }; }); },
    closeGame: async function (id) { adminCalls.push(['close', id]); docs[id].status = 'finished'; docs[id].reason = 'admin_closed'; return {}; }, settings: async function () { return JSON.parse(JSON.stringify(window.__settings)); },
    saveSettings: async function (p) { adminCalls.push(['settings', p]); var s = window.__settings; if (p.games) Object.assign(s.games, p.games); if (p.chat) Object.assign(s.chat, { enabled: p.chat.enabled, max: +p.chat.max, perMin: +p.chat.perMin }); if ('announcement' in p) s.announcement = p.announcement; return JSON.parse(JSON.stringify(s)); }, resetScores: async function (g) { adminCalls.push(['reset', g]); }, deleteMessage: async function () {} };
  window.__test.docs = docs; window.__test.scoreCalls = scoreCalls; window.__test.adminCalls = adminCalls;
  window.__test.putDoc = function (g) { docs[g.id] = g; emit(); };
  var back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  MAT.rules = { replay: function () { return { board: function () { var rows = []; for (var r = 0; r < 8; r++) { var row = []; for (var f = 0; f < 8; f++) { var ty = r === 0 || r === 7 ? back[f] : (r === 1 || r === 6 ? 'p' : null); row.push(ty ? { type: ty, color: r < 2 ? 'b' : 'w', square: 'abcdefgh'[f] + (8 - r) } : null); } rows.push(row); } return rows; }, turn: function () { return 'w'; }, inCheck: function () { return false; }, status: function () { return { hint: null }; }, moves: function () { return []; }, get: function () { return null; } }; } };
  MAT.board3d = { create: function (el) { el.innerHTML = '<canvas class="b3-canvas" width="400" height="300" style="width:100%;height:100%;background:#222"></canvas>'; return { setOrientation() {}, set() {}, destroy() { el.innerHTML = ''; }, resetCamera() {}, setDesign() {}, animateMove: async function () {} }; } };
  MAT.engine = { rng: Math.random, bestMove: function () { return null; } };
  MAT.cinematic = { read: function () { return {}; }, sound() {}, overlay() {}, close() {} };
})();
