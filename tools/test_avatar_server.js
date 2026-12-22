/* Test: avatar-acties in mat_lib.js + de app-kant (store-pb.js) tegen een nagebootste database.
   Draai:  node tools/test_avatar_server.js   (zie INSTRUCTIES voor wat dit wel/niet bewijst) */
const path = require('path'), vm = require('vm'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const lib = require(path.join(ROOT, 'IMAC/pb_hooks/mat_lib.js'));
let fails = 0, checks = 0;
const ok = (n, c, i) => { checks++; if (!c) { fails++; console.log('FAIL', n, i === undefined ? '' : JSON.stringify(i)); } else console.log('ok  ', n); };

const users = {
  erik: { id: 'erik', name: 'Erik', role: 'admin', rating: 1200, played: 0, lastSeen: 0, avatarData: '' },
  oscar: { id: 'oscar', name: 'Oscar', role: 'player', rating: 1200, played: 0, lastSeen: 0, avatarData: '' },
};
const db = { getUser: id => users[id] || null, listUsers: () => Object.values(users), saveUserFields: (id, f) => Object.assign(users[id], f),
  tx: fn => fn(db), listGamesFor: () => [], checkPassword: (id, pw) => pw === 'pw-' + id, issueToken: id => 'tok-' + id };
const deps = { now: () => 1000000, Ref: { err: c => Object.assign(new Error(c), { code: c }) }, derive: (pin, id) => 'pw-' + id, newId: () => 'x' };
const H = (a, u, b) => lib.handle(a, u, false, b || {}, db, deps);
const JPEG = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(4000);

ok('avatar zonder inloggen geweigerd (401)', H('avatar', null, { data: JPEG }).status === 401);
ok('avatars zonder inloggen geweigerd (401)', H('avatars', null).status === 401);
ok('geen jpeg geweigerd', H('avatar', 'erik', { data: 'hallo' }).status === 400 && H('avatar', 'erik', { data: 'hallo' }).body.code === 'bad_avatar');
ok('png geweigerd', H('avatar', 'erik', { data: 'data:image/png;base64,/9j/AAAA' }).status === 400);
ok('script in data geweigerd', H('avatar', 'erik', { data: 'data:image/jpeg;base64,/9j/<script>' }).status === 400);
ok('te groot geweigerd', H('avatar', 'erik', { data: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(60001) }).status === 400);
ok('geen foto opgeslagen na weigeringen', users.erik.avatarData === '');
let r = H('avatar', 'erik', { data: JPEG });
ok('geldige foto opgeslagen', r.status === 200 && users.erik.avatarData === JPEG && r.body.sig);
ok('speler kan alleen eigen foto wijzigen (Oscar raakt Erik niet)', (H('avatar', 'oscar', { data: 'data:image/jpeg;base64,/9j/BBBB' }), users.erik.avatarData === JPEG && users.oscar.avatarData.endsWith('BBBB')));
const pl = H('players', null).body.players;
ok('spelerslijst bevat geen foto zelf (te zwaar) maar wel handtekening', pl.every(p => p.avatarData === undefined) && pl.find(p => p.id === 'erik').avatarSig.length > 3);
ok('speler zonder foto: lege handtekening', (users.oscar.avatarData = '', H('players', null).body.players.find(p => p.id === 'oscar').avatarSig === ''));
users.oscar.avatarData = 'data:image/jpeg;base64,/9j/BBBB';
const av = H('avatars', 'erik').body.avatars;
ok('avatars geeft foto\'s van wie er een heeft', Object.keys(av).length === 2 && av.erik === JPEG);
ok('foto verwijderen', H('avatar', 'erik', { data: '' }).status === 200 && users.erik.avatarData === '' && !('erik' in H('avatars', 'oscar').body.avatars));
ok('sync bevat me met avatarSig en spelers zonder foto\'s zelf', (r = H('sync', 'oscar', {}).body, r.me.avatarSig !== undefined && r.players.every(p => p.avatarData === undefined)));
ok('admin-aanmaak werkt nog (regressie, niet-admin geweigerd)', H('admin_player', 'oscar', { name: 'Bas', pin: '1234' }).status === 403);
ok('presence werkt nog (regressie)', (H('presence', 'oscar').status === 200 && users.oscar.lastSeen === 1000000));

/* ---------- app-kant: store-pb.js in een vm met nagebouwde browseromgeving ---------- */
function makeEnv() {
  const store = {};
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const calls = [];
  const win = { MAT: { referee: { pairKey: (a, b) => [a, b].sort().join('|'), stats: () => ({}) }, t: k => k },
    MAT_CONFIG: { backend: 'pocketbase', pocketbase: { url: 'http://x' } }, localStorage: ls, sessionStorage: ls };
  const doc = { addEventListener() {}, visibilityState: 'visible' };
  const sandbox = { window: win, document: doc, location: { search: '', origin: 'http://x' }, localStorage: ls, sessionStorage: ls, console, setInterval: () => 1, clearInterval() {}, Date, JSON, Object, Promise, Error,
    fetch: async (url, opt) => {
      const action = url.split('/api/mat/')[1], body = JSON.parse(opt.body || '{}'), tk = (opt.headers || {}).Authorization;
      const uid = tk ? String(tk).replace('tok-', '') : null; calls.push(action);
      const res = lib.handle(action, uid, false, body, db, deps);
      return { status: res.status, ok: res.status < 400, json: async () => JSON.parse(JSON.stringify(res.body)) };
    } };
  sandbox.window.window = win; vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'GITHUB/js/store-pb.js'), 'utf8'), sandbox);
  return { MAT: win.MAT, calls };
}
(async () => {
  users.erik.avatarData = ''; users.oscar.avatarData = '';
  const A = makeEnv(), B = makeEnv();
  await A.MAT.store.init(); await B.MAT.store.init();
  await A.MAT.store.login('erik', '1111'); await B.MAT.store.login('oscar', '2222');
  ok('app: store heeft avatar.save (bestond niet in 0.6.0)', typeof A.MAT.store.avatar.save === 'function');
  let before = A.calls.filter(c => c === 'avatars').length;
  await A.MAT.store.avatar.save(JPEG); await new Promise(r => setTimeout(r, 50));
  ok('app A: eigen foto direct zichtbaar via user()', A.MAT.store.user('erik').avatarData === JPEG);
  await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 80));
  ok('app B (andere speler) ziet de foto van Erik na verversen', B.MAT.store.user('erik').avatarData === JPEG);
  ok('app B: foto van Oscar zelf niet aanwezig', !B.MAT.store.user('oscar').avatarData);
  const n1 = B.calls.filter(c => c === 'avatars').length;
  await B.MAT.store.refresh(); await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 80));
  ok('app B haalt foto\'s niet opnieuw op als niets wijzigt (geen zware polls)', B.calls.filter(c => c === 'avatars').length === n1, [n1, B.calls.filter(c => c === 'avatars').length]);
  await A.MAT.store.avatar.save(''); await new Promise(r => setTimeout(r, 50));
  await B.MAT.store.refresh(); await new Promise(r => setTimeout(r, 80));
  ok('foto verwijderd: bij beide spelers weg', !A.MAT.store.user('erik').avatarData && !B.MAT.store.user('erik').avatarData);
  let code = null; try { await A.MAT.store.avatar.save('rommel'); } catch (e) { code = e.code; }
  ok('app: serverweigering komt als fout met code terug', code === 'bad_avatar', code);
  A.MAT.store.logout(); ok('uitloggen wist foto-cache', !A.MAT.store.user('oscar').avatarData);
  console.log(`\nAVATAR-TESTS: ${checks} controles, FAILS: ${fails || 'geen'}`);
  process.exit(fails ? 1 : 0);
})();
