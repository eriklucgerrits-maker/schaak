/* Test chat: serverlogica (mat_lib.js) + app-kant (store-pb.js) voor twee spelers, met een nagebootste database.
   Draai: node tools/test_chat_server.js. Bewijst NIET: echte PocketBase (filters, migratie, rechten). */
const path = require('path'), vm = require('vm'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const lib = require(path.join(ROOT, 'IMAC/pb_hooks/mat_lib.js'));
let fails = 0, checks = 0;
const ok = (n, c, i) => { checks++; if (!c) { fails++; console.log('FAIL', n, i === undefined ? '' : JSON.stringify(i)); } else console.log('ok  ', n); };
const users = { erik: { id: 'erik', name: 'Erik', role: 'admin' }, oscar: { id: 'oscar', name: 'Oscar', role: 'player' }, hanna: { id: 'hanna', name: 'Hanna', role: 'player' } };
let msgs = [], seq = 0, clock = 1000000;
const db = { getUser: id => users[id] || null, listUsers: () => Object.values(users), saveUserFields: (id, f) => Object.assign(users[id], f), tx: fn => fn(db), listGamesFor: () => [],
  saveMessage: m => { const id = 'm' + (++seq); msgs.push(Object.assign({ id }, m)); return id; },
  listMessagesFor: (u, since, limit) => msgs.filter(m => (m.a === u || m.b === u) && m.ts > since).slice(-limit).map(m => ({ id: m.id, a: m.a, b: m.b, from: m.sender, text: m.body, ts: m.ts })),
  countMessagesSince: (u, since) => msgs.filter(m => m.sender === u && m.ts > since).length };
const deps = () => ({ now: () => clock, Ref: { err: c => Object.assign(new Error(c), { code: c }) }, derive: () => 'x', newId: () => 'x' });
const H = (a, u, b) => lib.handle(a, u, false, b || {}, db, deps());

ok('chat_send zonder inloggen geweigerd (401)', H('chat_send', null, { to: 'oscar', text: 'hoi' }).status === 401);
ok('chat naar jezelf geweigerd', H('chat_send', 'erik', { to: 'erik', text: 'hoi' }).body.code === 'bad_chat');
ok('chat naar de computer geweigerd', H('chat_send', 'erik', { to: 'cpu', text: 'hoi' }).body.code === 'bad_chat');
ok('chat naar onbekende speler geweigerd', H('chat_send', 'erik', { to: 'bestaatniet', text: 'hoi' }).body.code === 'bad_chat');
ok('leeg bericht geweigerd', H('chat_send', 'erik', { to: 'oscar', text: '   \n ' }).body.code === 'empty');
ok('te lang bericht geweigerd (501 tekens)', H('chat_send', 'erik', { to: 'oscar', text: 'a'.repeat(501) }).body.code === 'too_long');
ok('geen berichten opgeslagen na weigeringen', msgs.length === 0);
clock += 1000; let r = H('chat_send', 'erik', { to: 'oscar', text: '  Hoi <b>Oscar</b>!\u0000  ' });
ok('geldig bericht opgeslagen, getrimd en zonder stuurtekens', r.status === 200 && r.body.message.text === 'Hoi <b>Oscar</b>!' && msgs.length === 1, r.body);
ok('bericht heeft vast gesprek per paar (gesorteerd) en afzender', msgs[0].thread === 'd:erik|oscar' && msgs[0].sender === 'erik');
ok('afzender kan niet worden vervalst (sender komt van de login)', (clock += 1000, H('chat_send', 'oscar', { to: 'erik', text: 'x', sender: 'hanna', from: 'hanna' }), msgs[1].sender === 'oscar'));
ok('Hanna ziet het gesprek Erik-Oscar niet', H('sync', 'hanna', {}).body.messages.length === 0);
ok('Erik en Oscar zien beide berichten via sync', H('sync', 'erik', {}).body.messages.length === 2 && H('sync', 'oscar', {}).body.messages.length === 2);
ok('sync met chatSince geeft alleen nieuwere berichten', H('sync', 'erik', { chatSince: msgs[0].ts }).body.messages.length === 1);
ok('sync met rommel als chatSince valt veilig terug', H('sync', 'erik', { chatSince: 'abc' }).body.messages.length === 2);
for (let i = 0; i < 19; i++) { clock += 10; H('chat_send', 'erik', { to: 'oscar', text: 'spam ' + i }); }
clock += 10; ok('21e bericht binnen een minuut: geremd (slow_down)', H('chat_send', 'erik', { to: 'oscar', text: 'nog een' }).body.code === 'slow_down');
clock += 61000; ok('na een minuut weer toegestaan', H('chat_send', 'erik', { to: 'oscar', text: 'weer' }).status === 200);
const sy = H('sync', 'oscar', {}).body;
ok('regressie: sync bevat nog me, spelers en partijen', !!sy.me && Array.isArray(sy.players) && Array.isArray(sy.games));
ok('server zonder chat-methoden (oude db) geeft veilige fout', (() => { const old = Object.assign({}, db); delete old.saveMessage; const x = lib.handle('chat_send', 'erik', false, { to: 'oscar', text: 'x' }, old, deps()); return x.body.code === 'unknown_action'; })());

function makeEnv(uid) {
  const store = {}, ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const win = { MAT: { referee: { pairKey: (a, b) => [a, b].sort().join('|'), stats: () => ({}) }, t: k => k }, MAT_CONFIG: { backend: 'pocketbase', pocketbase: { url: 'http://x' } }, localStorage: ls, sessionStorage: ls };
  const events = [];
  const sb = { window: win, document: { addEventListener() {}, visibilityState: 'visible' }, location: { search: '', origin: 'http://x' }, localStorage: ls, sessionStorage: ls, console, setInterval: () => 1, clearInterval() {}, Date, JSON, Object, Promise, Error, Math,
    fetch: async (url, opt) => { const a = url.split('/api/mat/')[1], b = JSON.parse(opt.body || '{}'), tk = (opt.headers || {}).Authorization, u = tk ? String(tk).replace('tok-', '') : null;
      const res = lib.handle(a, u, false, b, db, deps()); return { status: res.status, ok: res.status < 400, json: async () => JSON.parse(JSON.stringify(res.body)) }; } };
  vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(ROOT, 'GITHUB/js/store-pb.js'), 'utf8'), sb);
  win.MAT.store.subscribe(e => events.push(e)); return { MAT: win.MAT, events, ls };
}
const deps2 = deps; lib.handle.bind(lib);
(async () => {
  msgs = []; seq = 0; clock = 5000000;
  /* login in de nagebootste server: store-pb roept login aan -> mat_lib.login gebruikt db.checkPassword/issueToken */
  db.checkPassword = (id, pw) => pw === 'x'; db.issueToken = id => 'tok-' + id;
  const A = makeEnv('erik'), B = makeEnv('oscar');
  await A.MAT.store.init(); await B.MAT.store.init();
  await A.MAT.store.login('erik', '1111'); await B.MAT.store.login('oscar', '2222');
  ok('app: chat-API aanwezig', !!A.MAT.store.chat && typeof A.MAT.store.chat.send === 'function');
  await A.MAT.store.chat.send('oscar', 'Hallo Oscar'); clock += 2000;
  ok('A: eigen bericht staat direct in het gesprek, niet als ongelezen', A.MAT.store.chat.thread('oscar').length === 1 && A.MAT.store.chat.unread('oscar') === 0);
  await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 30));
  ok('B: ontvangt het bericht bij verversen', B.MAT.store.chat.thread('erik').length === 1 && B.MAT.store.chat.thread('erik')[0].text === 'Hallo Oscar');
  ok('B: 1 ongelezen bericht, totaal 1', B.MAT.store.chat.unread('erik') === 1 && B.MAT.store.chat.totalUnread() === 1);
  await A.MAT.store.chat.send('oscar', 'Nog een'); clock += 2000;
  await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 30));
  ok('B: nieuw bericht geeft een chat-gebeurtenis (voor de melding)', B.events.some(e => e.type === 'chat' && e.msgs.length === 1 && e.msgs[0].from === 'erik'));
  ok('B: 2 ongelezen', B.MAT.store.chat.totalUnread() === 2);
  B.MAT.store.chat.markRead('erik'); ok('B: gelezen markeren zet de teller op 0', B.MAT.store.chat.totalUnread() === 0);
  await B.MAT.store.refresh(); await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 30));
  ok('B: opnieuw verversen maakt geen dubbele berichten', B.MAT.store.chat.thread('erik').length === 2);
  await B.MAT.store.chat.send('erik', 'Antwoord'); clock += 2000; await A.MAT.store.refresh(); await new Promise(r => setTimeout(r, 30));
  ok('A ziet het antwoord, in juiste volgorde', A.MAT.store.chat.thread('oscar').map(m => m.text).join('|') === 'Hallo Oscar|Nog een|Antwoord');
  const C = makeEnv('oscar'); await C.MAT.store.init(); await C.MAT.store.login('oscar', '2222'); await new Promise(r => setTimeout(r, 30));
  ok('nieuw toestel: geschiedenis komt binnen zonder meldingen', C.MAT.store.chat.thread('erik').length === 3 && !C.events.some(e => e.type === 'chat'), C.events.length);
  ok('nieuw toestel: eerdere berichten van Erik staan als ongelezen (nog niet gelezen op dit toestel)', C.MAT.store.chat.unread('erik') === 2);
  let code = null; try { await A.MAT.store.chat.send('cpu', 'hoi'); } catch (e) { code = e.code; }
  ok('app: serverweigering (computer) komt met code terug', code === 'bad_chat', code);
  A.MAT.store.logout(); ok('uitloggen wist de chat in het geheugen', A.MAT.store.chat.thread('oscar').length === 0 && A.MAT.store.chat.totalUnread() === 0);
  console.log(`\nCHAT-TESTS: ${checks} controles, FAILS: ${fails || 'geen'}`); process.exit(fails ? 1 : 0);
})();
