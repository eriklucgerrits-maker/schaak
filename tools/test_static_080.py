"""Statische controles 0.8.0: versies, cache-lijst, laadvolgorde, geen geheimen, server en app delen games.js, manifest voor iPad."""
import json, os, re, sys, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); G = os.path.join(ROOT, 'GITHUB'); I = os.path.join(ROOT, 'IMAC')
fails, checks = [], 0
def ok(n, c, i=''):
    global checks; checks += 1; print(('ok   ' if c else 'FAIL ') + n + ((' [' + str(i)[:300] + ']') if (i != '' and not c) else ''))
    if not c: fails.append(n)
rd = lambda *p: open(os.path.join(*p), encoding='utf8').read()
ver = re.search(r"version: '([\d.]+)'", rd(G, 'js/version.js')).group(1); hist = re.findall(r"version:\s*'([\d.]+)'", rd(G, 'js/history.js'))
ix, sw = rd(G, 'index.html'), rd(G, 'sw.js')
ok('versie is 0.8.0', ver == '0.8.0')
ok('geschiedenis: 0.8.0 bovenaan en alle eerdere versies aanwezig', hist[:4] == ['0.8.0', '0.7.0', '0.6.1', '0.6.0'] and hist[4:] == ['0.5.0', '0.4.0', '0.3.0', '0.2.1', '0.2.0', '0.1.0'], hist)
ok('alle ?v= in index.html en sw.js zijn 0.8.0 en de cache heet mat-0.8.0', set(re.findall(r'\?v=([\d.]+)', ix)) == {ver} and set(re.findall(r'\?v=([\d.]+)', sw)) == {ver} and "'mat-0.8.0'" in sw)
scripts = re.findall(r'src="([^"?]+)\?v=', ix); css = re.findall(r'href="(css/[^"?]+)\?v=', ix)
miss = [s for s in scripts + css if s != 'config.js' and ("'%s?v=%s'" % (s, ver)) not in sw]
ok('elk script en stijlblad in index.html staat in de offline-lijst (sw.js)', not miss, miss)
extra = [m for m in re.findall(r"'((?:js|css)/[^'?]+)\?v=", sw) if m not in scripts + css]
ok('sw.js noemt geen bestanden die index.html niet laadt', not extra, extra)
ok('alle bestanden uit index.html bestaan (of zijn bestaande bestanden van eerdere versies)', all(os.path.exists(os.path.join(G, s)) or s in ('config.js', 'js/core.js', 'js/i18n.js', 'js/rules.js', 'js/referee.js', 'js/demo-seed.js', 'js/engine-lite.js', 'js/store.js', 'js/board3d.js', 'js/cinematic.js', 'js/app.js') for s in scripts + css))
o = {s: i for i, s in enumerate(scripts)}
ok('laadvolgorde: i18n < i18n-0.7 < i18n-0.8 < core; games.js en solo-logic vóór pages; pages < chat < games-ui < solo-ui < solo-ui2 < admin < menu < ui27 < app',
   o['js/i18n.js'] < o['js/i18n-0.7.js'] < o['js/i18n-0.8.js'] < o['js/core.js'] and o['js/games.js'] < o['js/pages.js'] and o['js/solo-logic.js'] < o['js/solo-ui.js'] and o['js/pages.js'] < o['js/chat.js'] < o['js/games-ui.js'] < o['js/solo-ui.js'] < o['js/solo-ui2.js'] < o['js/admin.js'] < o['js/menu.js'] < o['js/ui27.js'] < o['js/app.js'], o)
head = ix.split('</head>')[0]
ok('thema-script in <head>; app.css < ios27.css < games.css', 'js/theme.js' in head and head.index('css/app.css') < head.index('css/ios27.css') < head.index('css/games.css'))
ok('iPad: manifest staat niet meer vast op portret', json.loads(rd(G, 'manifest.webmanifest'))['orientation'] == 'any')
ok('iPad: viewport-meta behoudt viewport-fit=cover (veilige randen) en geen vaste breedte', 'viewport-fit=cover' in ix and 'user-scalable' not in ix)
secrets = [f for f in ['.mat_secret', 'pb_data', 'server.json', 'config.js', '.mat_github'] if os.path.exists(os.path.join(G, f))]
ok('GITHUB-map bevat geen geheimen, server.json of config.js', not secrets, secrets)
ok('games.js is voor app en server identiek (één bron van waarheid)', rd(G, 'js/games.js') == rd(I, 'pb_hooks/games.js'))
ok('mat.pb.js laadt games.js en geeft het door aan de serverlogica', 'require(__hooks + "/games.js")' in rd(I, 'pb_hooks/mat.pb.js') and 'Games: Games' in rd(I, 'pb_hooks/mat.pb.js'))
ok('migratie 1766900000 maakt users.blocked, settings en scores (en laat niets weg)', all(x in rd(I, 'pb_migrations/1766900000_mat_games.js') for x in ['"blocked"', '"settings"', '"scores"']) and 'delete' not in rd(I, 'pb_migrations/1766900000_mat_games.js').lower().replace('deleterule', ''))
ok('alle API-regels van nieuwe collecties staan op null (alleen via de server)', rd(I, 'pb_migrations/1766900000_mat_games.js').count('listRule: null') == 2)
mj = rd(I, 'pb_hooks/mat_lib.js')
ok('elke beheeractie in mat_lib.js controleert de beheerder-rol (isAdminUser)', all(re.search(r"case '%s':[\s\S]{0,260}?isAdminUser" % a, mj) for a in ['admin_players', 'admin_update_player', 'admin_games', 'admin_close_game', 'admin_settings_get', 'admin_settings_set', 'admin_scores_reset', 'admin_chat_delete']))
ok('server-bestanden zijn ES5 (geen =>, let, const, template-strings)', not re.search(r'=>|\blet\b|\bconst\b|`', mj) and not re.search(r'=>|\blet\b|\bconst\b|`', rd(I, 'pb_hooks/games.js').replace('`','')), [m for m in re.findall(r'=>|\blet\b|\bconst\b|`', mj)][:3])
for f in ['mat_lib.js', 'mat.pb.js', 'games.js']: ok('syntaxis ' + f, subprocess.run(['node', '--check', os.path.join(I, 'pb_hooks', f)]).returncode == 0)
for f in sorted(os.listdir(os.path.join(G, 'js'))): ok('syntaxis js/' + f, subprocess.run(['node', '--check', os.path.join(G, 'js', f)]).returncode == 0)
print(f"\nSTATISCH 0.8.0: {checks} controles, FAILS: {', '.join(fails) if fails else 'geen'}"); sys.exit(1 if fails else 0)
