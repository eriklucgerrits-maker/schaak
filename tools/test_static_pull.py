"""Statische controles (versies, cache-lijst, geheimen) + pull-to-refresh in Chromium met echte aanraak-events (CDP).
Bewijst NIET: gedrag op een echte iPhone (Safari-specifieke rubber-band scroll)."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); G = os.path.join(ROOT, 'GITHUB')
CHROME = os.environ.get('MAT_CHROME') or '/opt/pw-browsers/chromium-1228/chrome-linux64/chrome'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
fails, checks = [], 0
def ok(n, c, i=''):
    global checks; checks += 1; print(('ok   ' if c else 'FAIL ') + n + ((' [' + str(i) + ']') if (i and not c) else ''))
    if not c: fails.append(n)
rd = lambda p: open(os.path.join(G, p), encoding='utf8').read()

ver = re.search(r"version: '([\d.]+)'", rd('js/version.js')).group(1)
hist = re.findall(r"version:\s*'([\d.]+)'", rd('js/history.js'))
ix, sw = rd('index.html'), rd('sw.js')
ok(f'versie is {ver}', ver == '0.7.0')
ok('geschiedenis begint met de huidige versie en bevat 0.6.0 en alle oudere versies', hist[:3] == ['0.7.0', '0.6.1', '0.6.0'] and hist[3:] == ['0.5.0', '0.4.0', '0.3.0', '0.2.1', '0.2.0', '0.1.0'], hist)
ok('alle ?v= in index.html zijn de huidige versie', set(re.findall(r'\?v=([\d.]+)', ix)) == {ver})
ok('cache-naam en alle ?v= in sw.js kloppen', f"'mat-{ver}'" in sw and set(re.findall(r'\?v=([\d.]+)', sw)) == {ver})
scripts = re.findall(r'src="([^"?]+)\?v=', ix)
missing = [s for s in scripts + re.findall(r'href="(css/[^"?]+)\?v=', ix) if f"'{s}?v={ver}'" not in sw and s != 'config.js']
ok('elk script en stijlblad uit index.html staat in de offline-lijst van sw.js', not missing, missing)
order = scripts
ok('laadvolgorde: i18n-0.7 na i18n, store-pb vóór pages, pages vóór chat, menu, ui27 en app', order.index('js/i18n.js') < order.index('js/i18n-0.7.js') < order.index('js/core.js') and order.index('js/store-pb.js') < order.index('js/pages.js') < order.index('js/chat.js') < order.index('js/menu.js') < order.index('js/ui27.js') < order.index('js/app.js') and 'js/pull-refresh.js' in order, order)
head = ix.split('</head>')[0]
ok('thema-script staat in <head> en ios27.css komt na app.css', 'js/theme.js' in head and head.index('css/app.css') < head.index('css/ios27.css'))
secrets = [f for f in ['.mat_secret', 'pb_data', 'server.json', 'config.js'] if os.path.exists(os.path.join(G, f))]
ok('GITHUB-map bevat geen geheimen, server.json of config.js', not secrets, secrets)
ok('mat_lib.js en store-pb.js kennen dezelfde actienamen avatar/avatars', all(x in open(os.path.join(ROOT, 'IMAC/pb_hooks/mat_lib.js')).read() for x in ["case 'avatar'", "case 'avatars'"]) and "call('avatar'" in rd('js/store-pb.js') and "call('avatars'" in rd('js/store-pb.js'))
ok('mat.pb.js leest avatarData uit de database', 'avatarData: r.getString("avatarData")' in open(os.path.join(ROOT, 'IMAC/pb_hooks/mat.pb.js')).read())

async def swipe(cdp, x, y0, y1, steps=8):
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
    for i in range(1, steps + 1): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * i / steps}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        ctx = await b.new_context(viewport={'width': 393, 'height': 852}, user_agent=UA, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://mat.test/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0"><div id="view" style="height:2000px"><div style="height:300px;background:#222">pagina</div><div class="board-wrap" style="height:300px;background:#444"></div></div><div id="sheet-host" hidden></div></body>'))
        await pg.goto('http://mat.test/')
        await pg.evaluate("window.__r=0;window.__render=0;window.MAT={store:{refresh:async()=>{window.__r++;await new Promise(r=>setTimeout(r,60));}},render:()=>{window.__render++;}}")
        await pg.add_script_tag(path=os.path.join(G, 'js/pull-refresh.js'))
        cdp = await ctx.new_cdp_session(pg)
        await swipe(cdp, 200, 80, 260); await pg.wait_for_timeout(300)
        ok('omlaag trekken bovenaan: verversen één keer uitgevoerd', await pg.evaluate('window.__r') == 1, await pg.evaluate('window.__r'))
        ok('na verversen wordt de pagina opnieuw getekend', await pg.evaluate('window.__render') == 1)
        await pg.wait_for_timeout(1200)
        await swipe(cdp, 200, 80, 110); await pg.wait_for_timeout(200)
        ok('korte beweging (< drempel) ververst niet', await pg.evaluate('window.__r') == 1)
        await swipe(cdp, 200, 400, 560); await pg.wait_for_timeout(300)
        ok('slepen op het 3D-bord ververst NIET (bord houdt zijn eigen gebaren)', await pg.evaluate('window.__r') == 1, await pg.evaluate('window.__r'))
        await pg.evaluate("window.scrollTo(0,300)"); await pg.wait_for_timeout(150)
        ok('(testopzet) pagina staat echt 300px gescrold', await pg.evaluate('window.scrollY') >= 250, await pg.evaluate('window.scrollY'))
        await swipe(cdp, 200, 80, 260); await pg.wait_for_timeout(300)
        ok('niet bovenaan de pagina: geen verversen (gewoon scrollen)', await pg.evaluate('window.__r') == 1, [await pg.evaluate('window.__r'), await pg.evaluate('window.scrollY')])
        await pg.evaluate("window.scrollTo(0,0);document.getElementById('sheet-host').hidden=false;document.getElementById('sheet-host').innerHTML='<div class=sheet style=position:fixed;inset:0>x</div>'")
        await swipe(cdp, 200, 80, 260); await pg.wait_for_timeout(300)
        ok('in een pop-up: geen verversen', await pg.evaluate('window.__r') == 1, [await pg.evaluate('window.__r'), await pg.evaluate('window.scrollY')])
        ok('geen scriptfouten', not errs, errs)
        await b.close()
    print(f"\nSTATISCH+PULL: {checks} controles, FAILS: {', '.join(fails) if fails else 'geen'}")
    sys.exit(1 if fails else 0)
asyncio.run(main())
