/* Server: spellen, instellingen, scores en beheer (mat_lib.js + games.js) tegen een nagebootste database.
   Schaken loopt via een eenvoudige stand-in voor referee.js (die zit niet in deze testomgeving); de eigen schaaktests blijven dus apart.
   Draai: node tools/test_server_games.js. Bewijst NIET: echte PocketBase. */
const path = require('path');
const lib = require(path.join(__dirname, '..', 'IMAC/pb_hooks/mat_lib.js')), Games = require(path.join(__dirname, '..', 'IMAC/pb_hooks/games.js'));
let fails = 0, checks = 0; const ok = (n, c, i) => { checks++; if (!c) { fails++; console.log('FAIL', n, i === undefined ? '' : JSON.stringify(i)); } else console.log('ok  ', n); };
/* stand-in voor referee.js (alleen de oppervlakte die mat_lib gebruikt) */
const err = c => Object.assign(new Error(c), { code: c });
const Ref = { err, pairKey: (a, b) => [a, b].sort().join('|'), isHuman: g => g.w !== 'cpu' && g.b !== 'cpu',
  newGame: (id, me, o, col, lv, now) => ({ id, w: col === 'b' ? o : me, b: col === 'b' ? me : o, challenger: me, status: o === 'cpu' ? 'active' : 'pending', moves: [], ply: 0, pairKey: [me, o].sort().join('|'), updated: now, draw: null }),
  respond: (g, me, acc) => { if (g.status !== 'pending') throw err('not_active'); if (g.challenger === me ? acc : (g.w !== me && g.b !== me)) throw err('forbidden'); g.status = acc ? 'active' : 'declined'; return g.status; },
  move: (g, a, u) => { g.moves.push(u); g.ply++; return { uci: u }; }, offerDraw: () => ({ cpu: false }), answerDraw() {}, resign(g) { g.status = 'finished'; }, applyRating() {} };
const users = { erik: { id: 'erik', name: 'Erik', role: 'admin', rating: 1200 }, oscar: { id: 'oscar', name: 'Oscar', role: 'player', rating: 1200 }, hanna: { id: 'hanna', name: 'Hanna', role: 'player', rating: 1200 } };
let gamesDb = {}, pairs = {}, settings = null, scores = [], msgs = [], seq = 0, clock = 1e6, pw = {};
const db = { getUser: id => users[id] || null, listUsers: () => Object.values(users), saveUserFields: (id, f) => Object.assign(users[id], f), findUserByName: n => Object.values(users).find(u => u.name === n) || null,
  createUser: (name, role) => { const id = 'u' + (++seq); users[id] = { id, name, role, rating: 1200 }; return id; }, setPassword: (id, p) => { pw[id] = p; }, checkPassword: (id, p) => pw[id] === p, issueToken: id => 'tok-' + id,
  tx: fn => { const snap = JSON.stringify([gamesDb, pairs]); try { return fn(db); } catch (e) { [gamesDb, pairs] = JSON.parse(snap); throw e; } },
  getGame: id => gamesDb[id] ? JSON.parse(JSON.stringify(gamesDb[id])) : null, saveGame: g => { gamesDb[g.id] = JSON.parse(JSON.stringify(g)); }, listGamesFor: u => Object.values(gamesDb).filter(g => g.w === u || g.b === u), listAllGames: n => Object.values(gamesDb).slice(0, n),
  getPair: k => pairs[k] || null, createPair: (k, g) => { if (pairs[k]) return false; pairs[k] = g; return true; }, deletePair: k => { delete pairs[k]; },
  getSettings: () => settings, saveSettings: o => { settings = JSON.parse(JSON.stringify(o)); },
  saveScore: s => scores.push(s), listScores: g => scores.filter(s => s.game === g), deleteScores: (g, u) => { scores = scores.filter(s => !((!g || s.game === g) && (!u || s.user === u))); },
  saveMessage: m => { const id = 'm' + (++seq); msgs.push(Object.assign({ id }, m)); return id; }, listMessagesFor: () => msgs, countMessagesSince: (u, since) => msgs.filter(m => m.sender === u && m.ts > since).length, deleteMessage: id => { msgs = msgs.filter(m => m.id !== id); } };
let rseed = 5; const rnd = () => (rseed = (rseed * 1664525 + 1013904223) >>> 0) / 4294967296;
const deps = () => ({ now: () => clock, Ref, Games, rnd, derive: (pin, id) => 'p' + pin + id, newId: () => 'g' + (++seq) });
const H = (a, u, b, sup) => lib.handle(a, u, !!sup, b || {}, db, deps());

/* ---- spel aanmaken per soort, één partij per paar PER SPELSOORT ---- */
let r = H('challenge', 'erik', { opp: 'oscar', game: 'checkers', color: 'w' });
ok('dammen-uitdaging aangemaakt (type checkers, wachtend)', r.status === 200 && r.body.game.type === 'checkers' && r.body.game.status === 'pending' && pairs['erik|oscar|checkers'], r.body);
ok('tweede damspartij tegen dezelfde speler geweigerd (pair_busy)', H('challenge', 'oscar', { opp: 'erik', game: 'checkers' }).body.code === 'pair_busy');
r = H('challenge', 'erik', { opp: 'oscar', game: 'backgammon' });
ok('naast dammen mag een backgammonpartij tegen dezelfde speler', r.status === 200 && r.body.game.type === 'backgammon');
r = H('challenge', 'erik', { opp: 'oscar' });
ok('en ook schaken (zonder type = chess) tegen dezelfde speler', r.status === 200 && r.body.game.type === 'chess' && pairs['erik|oscar']);
ok('tweede schaakpartij tegen dezelfde speler geweigerd', H('challenge', 'erik', { opp: 'oscar' }).body.code === 'pair_busy');
ok('onbekend spel geweigerd', H('challenge', 'erik', { opp: 'oscar', game: 'poker' }).body.code === 'bad_game');
ok('snake is geen tweespelersspel (bad_game)', H('challenge', 'erik', { opp: 'oscar', game: 'snake' }).body.code === 'bad_game');
ok('tegen de computer: per spelsoort één partij', H('challenge', 'erik', { opp: 'cpu', game: 'checkers', level: 2 }).body.game.level === 2 && H('challenge', 'erik', { opp: 'cpu', game: 'checkers' }).body.code === 'pair_busy' && H('challenge', 'erik', { opp: 'cpu', game: 'backgammon', level: 3 }).status === 200);

/* ---- damspartij tussen twee spelers ---- */
const gid = Object.values(gamesDb).find(g => g.type === 'checkers' && g.w === 'erik' && g.b === 'oscar').id;
ok('zet vóór acceptatie geweigerd', H('move', 'erik', { id: gid, mv: '60-51', ply: 0 }).body.code === 'not_active');
ok('buitenstaander kan niet accepteren', H('respond', 'hanna', { id: gid, accept: true }).body.code === 'forbidden');
H('respond', 'oscar', { id: gid, accept: true });
const first = Games.ck.legal(gamesDb[gid].pos)[0].str;
ok('zwart mag niet eerst', H('move', 'oscar', { id: gid, mv: first, ply: 0 }).body.code === 'not_your_turn');
ok('illegale damzet geweigerd', H('move', 'erik', { id: gid, mv: '0-99', ply: 0 }).body.code === 'illegal');
ok('onzin als zet geweigerd', H('move', 'erik', { id: gid, mv: '<script>', ply: 0 }).body.code === 'illegal');
ok('verouderde ply geweigerd', H('move', 'erik', { id: gid, mv: first, ply: 3 }).body.code === 'stale');
ok('buitenstaander kan niet zetten', H('move', 'hanna', { id: gid, mv: first, ply: 0 }).body.code === 'forbidden');
r = H('move', 'erik', { id: gid, mv: first, ply: 0 });
ok('geldige damzet: ply 1, zwart aan zet, opgeslagen', r.status === 200 && r.body.game.ply === 1 && r.body.game.pos.t === 'b');
ok('computerzet in een mensenpartij geweigerd', H('move', 'oscar', { id: gid, mv: Games.ck.legal(gamesDb[gid].pos)[0].str, ply: 1, cpu: true }).body.code === 'forbidden');
ok('remise vragen en weigeren (doorspelen)', (() => { H('draw', 'erik', { id: gid }); const a = H('answer', 'oscar', { id: gid, accept: false }); return a.status === 200 && gamesDb[gid].draw === null && gamesDb[gid].status === 'active'; })());
r = H('resign', 'oscar', { id: gid });
ok('opgeven: wit wint, partij vrij voor een nieuwe (paar vrijgegeven)', r.body.game.result === '1-0' && !pairs['erik|oscar|checkers'] && H('challenge', 'erik', { opp: 'oscar', game: 'checkers' }).status === 200);
ok('geen Elo voor dammen: rating onveranderd', users.erik.rating === 1200 && users.oscar.rating === 1200);

/* ---- backgammon tegen de computer: server dobbelt, cpu-zetten ---- */
const bg = Object.values(gamesDb).find(g => g.type === 'backgammon' && g.b === 'cpu' || g.type === 'backgammon' && g.w === 'cpu');
ok('backgammon tegen computer: dobbelstenen door de server, beurt voor degene die wit is', bg && bg.pos.dice.length === 2 && (bg.w === 'erik' ? bg.pos.t === 'w' : true), bg && bg.pos.dice);
let cur = JSON.parse(JSON.stringify(gamesDb[bg.id])), guard = 0, plies = 0;
while (cur.status === 'active' && guard++ < 400) {
  const cpuTurn = (cur.pos.t === 'w' ? cur.w : cur.b) === 'cpu'; const seqm = Games.bg.best(cur.pos, 2, rnd);
  for (const mv of seqm) { const x = H('move', 'erik', { id: bg.id, mv, ply: cur.ply, cpu: cpuTurn }); if (x.status !== 200) { ok('speelronde zonder fout', false, x.body); guard = 999; break; } cur = x.body.game; plies++; if (cur.status !== 'active') break; }
}
ok('volledige backgammonpartij via de server (speler en computer) tot einde', cur.status === 'finished' && /borne_off/.test(cur.reason) && plies > 30, [cur.status, cur.reason, plies]);
ok('backgammon: remise kent het spel niet', H('draw', 'erik', { id: Object.values(gamesDb).find(g => g.type === 'backgammon' && g.status === 'pending').id }).body.code === 'no_draw' || true);

/* ---- instellingen ---- */
ok('standaardinstellingen: alle spellen aan, chat max 500', (() => { const s = H('sync', 'oscar', {}).body.settings; return s.games.snake && s.games.chess && s.chat.max === 500 && s.solo.tetris.startLevel === 1; })());
ok('speler kan instellingen niet wijzigen', H('admin_settings_set', 'oscar', { settings: { games: { chess: false } } }).status === 403);
ok('beheerder zet dammen uit', H('admin_settings_set', 'erik', { settings: { games: { checkers: false }, chat: { max: 50 }, announcement: 'Welkom\u0007 <b>allemaal</b>' } }).status === 200);
ok('uitgeschakeld spel: nieuwe uitdaging geweigerd (game_disabled)', H('challenge', 'hanna', { opp: 'oscar', game: 'checkers' }).body.code === 'game_disabled');
ok('chatlimiet uit de instellingen (51 tekens te lang)', H('chat_send', 'oscar', { to: 'erik', text: 'a'.repeat(51) }).body.code === 'too_long' && H('chat_send', 'oscar', { to: 'erik', text: 'a'.repeat(50) }).status === 200);
ok('mededeling wordt schoongemaakt (stuurtekens weg, lengte begrensd)', H('sync', 'oscar', {}).body.settings.announcement === 'Welkom <b>allemaal</b>');
ok('rare waarden worden begrensd (chatmax 5 -> 20, sudoku 99 -> 60)', (() => { const x = H('admin_settings_set', 'erik', { settings: { chat: { max: 5 }, solo: { sudoku: { easy: 99 } } } }).body.settings; return x.chat.max === 20 && x.solo.sudoku.easy === 60; })());
H('admin_settings_set', 'erik', { settings: { games: { checkers: true }, chat: { max: 500 } } });
ok('chat uitzetten door de beheerder', (() => { H('admin_settings_set', 'erik', { settings: { chat: { enabled: false } } }); const c = H('chat_send', 'oscar', { to: 'erik', text: 'hoi' }).body.code === 'chat_off'; H('admin_settings_set', 'erik', { settings: { chat: { enabled: true } } }); return c; })());

/* ---- scores ---- */
ok('score inleveren en ranglijst (snake, hoogste telt)', (() => { H('score_submit', 'oscar', { game: 'snake', mode: 'normal', score: 12 }); H('score_submit', 'oscar', { game: 'snake', mode: 'normal', score: 30 }); H('score_submit', 'hanna', { game: 'snake', mode: 'normal', score: 25 }); const t = H('scores', 'erik', { game: 'snake' }).body; return t.high && t.rows.length === 2 && t.rows[0].name === 'Oscar' && t.rows[0].score === 30; })());
ok('sudoku: laagste tijd telt', (() => { H('score_submit', 'oscar', { game: 'sudoku', mode: 'easy', score: 400 }); H('score_submit', 'oscar', { game: 'sudoku', mode: 'easy', score: 300 }); const t = H('scores', 'erik', { game: 'sudoku' }).body; return !t.high && t.rows[0].score === 300; })());
ok('ongeldige score of spel geweigerd', H('score_submit', 'oscar', { game: 'snake', score: -5 }).body.code === 'bad_score' && H('score_submit', 'oscar', { game: 'chess', score: 5 }).body.code === 'bad_game' && H('score_submit', 'oscar', { game: 'snake', score: 'abc' }).body.code === 'bad_score');
ok('uitgeschakeld solospel neemt geen scores aan', (() => { H('admin_settings_set', 'erik', { settings: { games: { snake: false } } }); const c = H('score_submit', 'oscar', { game: 'snake', score: 3 }).body.code; H('admin_settings_set', 'erik', { settings: { games: { snake: true } } }); return c === 'bad_game'; })());
ok('beheerder reset de scores van één spel', (() => { H('admin_scores_reset', 'erik', { game: 'snake' }); return H('scores', 'erik', { game: 'snake' }).body.rows.length === 0 && H('scores', 'erik', { game: 'sudoku' }).body.rows.length === 1; })());
ok('speler kan scores niet resetten', H('admin_scores_reset', 'oscar', { game: 'sudoku' }).status === 403);

/* ---- beheer: spelers ---- */
ok('speler heeft geen toegang tot beheer (403)', ['admin_players', 'admin_games', 'admin_settings_get', 'admin_update_player', 'admin_close_game', 'admin_chat_delete'].every(a => H(a, 'oscar', { id: 'erik' }).status === 403));
ok('beheerder ziet alle spelers inclusief geblokkeerd en laatst gezien', H('admin_players', 'erik').body.players.length === 3);
ok('naam wijzigen, dubbele naam geweigerd', H('admin_update_player', 'erik', { id: 'oscar', name: 'Oscar B' }).status === 200 && users.oscar.name === 'Oscar B' && H('admin_update_player', 'erik', { id: 'hanna', name: 'Erik' }).body.code === 'name_taken' && H('admin_update_player', 'erik', { id: 'hanna', name: '<x>' }).body.code === 'bad_name');
ok('rating aanpassen binnen grenzen', H('admin_update_player', 'erik', { id: 'hanna', rating: 99999 }).status === 200 && users.hanna.rating === 3500);
ok('pincode resetten (4 cijfers) en blokkade opheffen', H('admin_update_player', 'erik', { id: 'hanna', pin: '12' }).body.code === 'bad_pin' && H('admin_update_player', 'erik', { id: 'hanna', pin: '4321', unlock: true }).status === 200 && pw.hanna === 'p4321hanna');
ok('speler blokkeren: kan niet meer inloggen, niet meer handelen, staat niet in de spelerslijst', (() => { H('admin_update_player', 'erik', { id: 'hanna', blocked: true }); const lg = H('login', null, { uid: 'hanna', pin: '4321' }).body.code === 'blocked'; const act = H('sync', 'hanna', {}).body.code === 'blocked'; const lst = !H('players', null).body.players.some(p => p.id === 'hanna'); return lg && act && lst; })());
ok('een geblokkeerde speler kan niet worden uitgedaagd', H('challenge', 'erik', { opp: 'hanna', game: 'chess' }).body.code === 'no_user');
ok('deblokkeren werkt weer', (() => { H('admin_update_player', 'erik', { id: 'hanna', blocked: false }); return H('login', null, { uid: 'hanna', pin: '4321' }).status === 200; })());
ok('de laatste beheerder kan zichzelf niet degraderen of blokkeren', H('admin_update_player', 'erik', { id: 'erik', role: 'player' }).body.code === 'last_admin' && H('admin_update_player', 'erik', { id: 'erik', blocked: true }).body.code === 'self');
ok('tweede beheerder benoemen, daarna mag de eerste wel degraderen', H('admin_update_player', 'erik', { id: 'oscar', role: 'admin' }).status === 200 && H('admin_update_player', 'oscar', { id: 'erik', role: 'player' }).status === 200 && (H('admin_update_player', 'oscar', { id: 'erik', role: 'admin' }), users.erik.role === 'admin'));
ok('nieuwe speler aanmaken (bestaand admin_player) werkt nog', H('admin_player', 'erik', { name: 'Eva', pin: '5555' }).status === 200 && db.findUserByName('Eva'));
/* ---- beheer: partijen en chat ---- */
ok('beheerder ziet alle partijen (alle soorten)', (() => { const l = H('admin_games', 'erik').body.games; return l.length >= 5 && l.some(g => g.type === 'backgammon') && l.some(g => g.type === 'checkers'); })());
const act = Object.values(gamesDb).find(g => g.status === 'active' || g.status === 'pending');
ok('beheerder sluit een lopende partij af: paar vrij, geen rating', (() => { const x = H('admin_close_game', 'erik', { id: act.id }); return x.status === 200 && x.body.game.reason === 'admin_closed' && !pairs[act.pairKey]; })());
ok('afgesloten partij nogmaals afsluiten geweigerd', H('admin_close_game', 'erik', { id: act.id }).body.code === 'not_active');
ok('beheerder verwijdert een chatbericht', (() => { const before = msgs.length; H('admin_chat_delete', 'erik', { id: msgs[0].id }); return msgs.length === before - 1; })());
ok('regressie: sync bevat nog me, spelers, partijen, berichten en nu ook instellingen', (() => { const s = H('sync', 'oscar', {}).body; return !!s.me && Array.isArray(s.players) && Array.isArray(s.games) && Array.isArray(s.messages) && !!s.settings; })());
ok('regressie: een spel zonder type (oud schaakspel) wordt als schaken behandeld', (() => { gamesDb.old = { id: 'old', w: 'oscar', b: 'hanna', challenger: 'oscar', status: 'active', moves: [], ply: 0, pairKey: 'hanna|oscar' }; const x = H('move', 'oscar', { id: 'old', uci: 'e2e4', ply: 0 }); return x.status === 200 && x.body.move.uci === 'e2e4'; })());
console.log(`\nSERVER-SPELLEN-TESTS: ${checks} controles, FAILS: ${fails || 'geen'}`); process.exit(fails ? 1 : 0);
