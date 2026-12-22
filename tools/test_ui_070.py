"""MAT 0.7.0 – UI-test in Chromium (iPhone-gebruikersagent, aanraak-events) met de ECHTE theme.js, ios27.css, app.css, i18n-0.7.js,
pages.js, chat.js, menu.js en ui27.js, op een nagebootste basis (tools/ui/core-stub.js).
Bewijst NIET: echte iPhone/Safari (toetsenbord, rubber-band, backdrop-filter), echte server, echte core.js."""
import asyncio, os, sys
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); G = os.path.join(ROOT, 'GITHUB'); SHOTS = os.path.join(HERE, 'screens'); os.makedirs(SHOTS, exist_ok=True)
CHROME = os.environ.get('MAT_CHROME') or '/opt/pw-browsers/chromium-1228/chrome-linux64/chrome'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
fails, checks = [], 0
def ok(n, c, i=''):
    global checks; checks += 1; print(('ok   ' if c else 'FAIL ') + n + ((' [' + str(i) + ']') if (i and not c) else ''))
    if not c: fails.append(n)
PAGE = """<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0c0c0d">
<link rel="stylesheet" href="/css/app.css"><link rel="stylesheet" href="/css/ios27.css"><script src="/js/theme.js"></script></head><body>
<main id="app"><div id="view"></div></main><div id="sheet-host" hidden></div><div id="toast-host"></div>
<script src="/ui/core-stub.js"></script><script src="/js/i18n-0.7.js"></script><script src="/js/pages.js"></script><script src="/js/chat.js"></script><script src="/js/menu.js"></script><script src="/js/ui27.js"></script>
<script>location.hash = location.hash || '#/home'; MAT.render();</script></body></html>"""
def lum(c):
    def f(x): x /= 255; return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
def ratio(a, b): la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb); return (hi + 0.05) / (lo + 0.05)

async def mkpage(b, scheme='dark', w=393, h=852):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, color_scheme=scheme)
    pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    def serve(route):
        u = route.request.url.split('mat.test', 1)[1].split('?')[0]
        if u in ('/', '/index.html'): return route.fulfill(status=200, content_type='text/html', body=PAGE)
        base = os.path.join(HERE, 'ui') if u.startswith('/ui/') else G
        p = os.path.join(base, u.replace('/ui/', '/') .lstrip('/')) if u.startswith('/ui/') else os.path.join(G, u.lstrip('/'))
        if not os.path.exists(p): return route.fulfill(status=404, body='nf')
        ct = 'text/css' if p.endswith('.css') else 'text/javascript'; return route.fulfill(status=200, content_type=ct, body=open(p, 'rb').read())
    await pg.route('http://mat.test/**', serve); await pg.goto('http://mat.test/'); await pg.wait_for_timeout(250)
    return ctx, pg
async def swipe(cdp, x, y0, y1, steps=10):
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
    for i in range(1, steps + 1): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * i / steps}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
RGB = "(s)=>{const m=s.match(/\\d+(\\.\\d+)?/g).map(Number);return m.slice(0,3)}"
AUDIT = """() => { const o=[]; const vw=document.documentElement.clientWidth; if (document.documentElement.scrollWidth>vw+1) o.push('horizontale scroll');
 document.querySelectorAll('button:not([hidden]), a.btn, a.row, .row-btn, .seg, .icon-btn, #mat-bottom-nav a, .chat-quick button, .chat-send, .key').forEach(el=>{const r=el.getBoundingClientRect(); if(!r.width||!r.height) return; const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.display==='none') return;
   if (r.height<43.5 && !el.matches('#mat-nav-version,.board-tools button')) o.push('klein '+(el.className||el.tagName)+' '+r.height.toFixed(0)); if ((r.right>vw+1||r.left<-1) && !el.closest('.chat-quick')) o.push('buiten beeld '+(el.className||el.tagName)); });
 return o; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        # ---------- THEMA ----------
        ctx, pg = await mkpage(b, 'light')
        ok('Automatisch + iPhone in lichte stand = Dag', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'light')
        await pg.emulate_media(color_scheme='dark'); await pg.wait_for_timeout(150)
        ok('Automatisch volgt een wissel van de iPhone live naar Nacht', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark')
        await pg.evaluate("MAT.go('profile')"); await pg.wait_for_timeout(200)
        segs = await pg.locator('[data-act="theme.set"]').count()
        ok('profiel heeft Weergave met 3 keuzes (Automatisch, Dag, Nacht)', segs == 3 and (await pg.inner_text('.page-profile')).count('Dag') >= 1)
        ok('Automatisch staat aan (aria-checked)', await pg.get_attribute('[data-act="theme.set"][data-v="auto"]', 'aria-checked') == 'true')
        await pg.tap('[data-act="theme.set"][data-v="day"]'); await pg.wait_for_timeout(300)
        ok('Dag kiezen: licht thema, meta theme-color licht, keuze bewaard', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'light' and await pg.get_attribute('meta[name=theme-color]', 'content') == '#f3f1ec' and await pg.evaluate("localStorage.getItem('mat.theme')") == 'day')
        ok('na kiezen toont het profiel de nieuwe keuze (Dag aan)', await pg.get_attribute('[data-act="theme.set"][data-v="day"]', 'aria-checked') == 'true')
        await pg.screenshot(path=os.path.join(SHOTS, 'profiel-dag.png'))
        await pg.reload(); await pg.wait_for_timeout(250)
        ok('Dag blijft na herstarten (geen flits: thema staat al in <head>)', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'light')
        await pg.evaluate("MAT.go('profile')"); await pg.wait_for_timeout(200)
        await pg.tap('[data-act="theme.set"][data-v="night"]'); await pg.wait_for_timeout(300)
        ok('Nacht kiezen werkt, ook als de iPhone licht staat', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark')
        await pg.screenshot(path=os.path.join(SHOTS, 'profiel-nacht.png'))
        # contrast
        for th in ['day', 'night']:
            await pg.evaluate(f"MAT.theme.set('{th}')"); await pg.wait_for_timeout(100)
            v = await pg.evaluate("""()=>{const cs=getComputedStyle(document.documentElement);const g=n=>cs.getPropertyValue(n).trim();const c=document.createElement('canvas').getContext('2d');
              const rgb=s=>{c.fillStyle=s;c.fillRect(0,0,1,1);const d=c.getImageData(0,0,1,1).data;return [d[0],d[1],d[2]]};
              return {bg:rgb(g('--bg')),text:rgb(g('--text')),muted:rgb(g('--muted')),amber:rgb(g('--amber')),ink:rgb(g('--amber-ink')),amber2:rgb(g('--amber2')),danger:rgb(g('--danger')),ok:rgb(g('--ok'))}}""")
            ok(f'{th}: tekst op achtergrond ≥ 7:1', ratio(v['text'], v['bg']) >= 7, ratio(v['text'], v['bg']))
            ok(f'{th}: grijze tekst op achtergrond ≥ 4.5:1', ratio(v['muted'], v['bg']) >= 4.5, ratio(v['muted'], v['bg']))
            ok(f'{th}: donkere tekst op amber knop/bubbel ≥ 7:1', ratio(v['ink'], v['amber']) >= 7, ratio(v['ink'], v['amber']))
            ok(f'{th}: amber accenttekst (actief tabblad) op achtergrond ≥ 4.5:1', ratio(v['amber2'], v['bg']) >= 4.5, ratio(v['amber2'], v['bg']))
            ok(f'{th}: rood en groen als tekst ≥ 3:1 (grote/vette tekst)', ratio(v['danger'], v['bg']) >= 3 and ratio(v['ok'], v['bg']) >= 3, (ratio(v['danger'], v['bg']), ratio(v['ok'], v['bg'])))
        await ctx.close()

        # ---------- POP-UPS WEGVEGEN ----------
        ctx, pg = await mkpage(b, 'dark'); cdp = await ctx.new_cdp_session(pg)
        async def open_sheet(extra=''):
            await pg.evaluate("window.__closedcb=0"); await pg.evaluate("MAT.ui.sheet('<h2 class=\"sheet-title\">Titel</h2><p class=\"sheet-text\">Tekst</p>%s<button class=\"btn btn-ghost btn-block\">Sluiten</button>')" % extra); await pg.wait_for_timeout(500)
        async def rect(): return await pg.evaluate("(()=>{const r=document.querySelector('.sheet').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
        async def sheet_state(): return await pg.evaluate("(()=>{const h=document.getElementById('sheet-host');return h.hidden?'dicht':'open'})()")
        await open_sheet(); sb = await pg.evaluate("(()=>{const r=document.querySelector('.sheet').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
        ok('pop-up is een zwevend blad (met marge links/rechts/onder)', sb[0] >= 7 and 852 - sb[3] >= 7, sb)
        x = (sb[0] + sb[2]) / 2
        await swipe(cdp, x, sb[1] + 12, sb[1] + 260); await pg.wait_for_timeout(600)
        ok('omlaag vegen vanaf de greep sluit de pop-up', await sheet_state() == 'dicht')
        await open_sheet(); await swipe(cdp, x, sb[1] + 12, sb[1] + 45); await pg.wait_for_timeout(700)
        ok('korte veeg: pop-up veert terug en blijft open', await sheet_state() == 'open' and await pg.evaluate("document.querySelector('.sheet').style.transform") == '')
        await swipe(cdp, x, sb[1] + 120, sb[1] - 40); await pg.wait_for_timeout(400)
        ok('omhoog vegen sluit niet', await sheet_state() == 'open')
        await swipe(cdp, x, sb[1] + 60, sb[1] + 300); await pg.wait_for_timeout(600)
        ok('omlaag vegen midden in de pop-up (niet scrollbaar) sluit ook', await sheet_state() == 'dicht')
        await pg.evaluate("MAT.ui.sheet('<h2 class=\"sheet-title\">Vergrendeld</h2>',{locked:true})"); await pg.wait_for_timeout(500); sb = await rect()
        await swipe(cdp, x, sb[1] + 12, sb[1] + 300); await pg.wait_for_timeout(600)
        ok('vergrendelde pop-up laat zich niet wegvegen', await sheet_state() == 'open'); await pg.evaluate("MAT.ui.closeSheet(true)"); await pg.wait_for_timeout(400)
        res = await pg.evaluate("(async()=>{const p=MAT.ui.confirmDlg({title:'Zeker?',ok:'Ja'});window.__cd=p;return 1})()"); await pg.wait_for_timeout(500); sb = await rect()
        await swipe(cdp, x, sb[1] + 12, sb[1] + 300); await pg.wait_for_timeout(600)
        ok('bevestigingsvenster wegvegen = Annuleren (belofte wordt false)', await pg.evaluate("window.__cd.then(v=>v===false)") and await sheet_state() == 'dicht')
        await open_sheet('<input class="cin-select" id="inp"><div id="lst" style="max-height:60px;overflow:auto"><div style="height:400px">x</div></div>')
        sb = await rect(); await pg.evaluate("document.getElementById('lst').scrollTop=50"); box = await pg.evaluate("(()=>{const r=document.getElementById('lst').getBoundingClientRect();return [r.left+20,r.top+20]})()")
        await swipe(cdp, box[0], box[1], box[1] + 200); await pg.wait_for_timeout(500)
        ok('scrollen in een lijst binnen de pop-up sluit hem niet', await sheet_state() == 'open')
        ok('geen scriptfouten (pop-ups)', not pg.errs, pg.errs); await ctx.close()

        # ---------- MENU + CHAT ----------
        ctx, pg = await mkpage(b, 'dark'); cdp = await ctx.new_cdp_session(pg)
        await pg.evaluate("MAT.go('home')"); await pg.wait_for_timeout(250)
        nav = await pg.evaluate("(()=>{const n=document.getElementById('mat-bottom-nav'),v=document.getElementById('mat-nav-version');if(!n||n.hidden)return null;const a=n.getBoundingClientRect(),c=v.getBoundingClientRect();return {items:[...n.querySelectorAll('a')].map(x=>x.textContent.trim()),vtxt:v.textContent,vsize:parseFloat(getComputedStyle(v).fontSize),vBelow:c.top>=a.bottom-1,active:n.querySelector('a.active')&&n.querySelector('a.active').getAttribute('data-r'),svg:n.querySelectorAll('svg').length}})()")
        ok('onderste menu: Home, Uitdagen, Chat, Profiel met eigen iconen', nav and nav['items'] == ['Home', 'Uitdagen', 'Chat', 'Profiel'] and nav['svg'] == 4, nav)
        ok('versie staat klein onder het menu (≤ 11px) en toont MAT 0.7.0', nav and nav['vtxt'] == 'MAT 0.7.0' and nav['vsize'] <= 11 and nav['vBelow'], nav)
        ok('actief tabblad is Home', nav and nav['active'] == 'home')
        await pg.screenshot(path=os.path.join(SHOTS, 'home-nacht.png'))
        await pg.evaluate("window.__test.addIncoming('oscar','Zin in een potje?')"); await pg.wait_for_timeout(300)
        ok('nieuw bericht: korte melding bovenin', 'Oscar: Zin in een potje?' in await pg.inner_text('#toast-host'))
        ok('chat-tabblad toont teller 1', await pg.inner_text('.mn-badge') == '1' and not await pg.evaluate("document.querySelector('.mn-badge').hidden"))
        await pg.tap('#mat-bottom-nav a[data-r="chat"]'); await pg.wait_for_timeout(300)
        inbox = await pg.inner_text('.chat-inbox')
        ok('chat-overzicht: spelers met laatste bericht en teller', 'Oscar' in inbox and 'Zin in een potje?' in inbox and 'Hanna' in inbox and 'Nog geen berichten' in inbox, inbox)
        ok('overzicht toont geen eigen speler (Erik)', 'Erik' not in inbox)
        await pg.screenshot(path=os.path.join(SHOTS, 'chat-overzicht.png'))
        await pg.tap('.chat-inbox a[href="#/chat/oscar"]'); await pg.wait_for_timeout(350)
        ok('gesprek: menu verborgen, invoer onderaan, kop met naam en Online', await pg.evaluate("document.getElementById('mat-bottom-nav').hidden") and 'Oscar' in await pg.inner_text('#chat-head') and 'Online' in await pg.inner_text('#chat-head'))
        ok('gesprek: bericht van Oscar zichtbaar, teller weg na lezen', 'Zin in een potje?' in await pg.inner_text('#chat-list') and await pg.evaluate("MAT.store.chat.totalUnread()") == 0)
        ok('verstuurknop uit bij leeg veld', await pg.evaluate("document.querySelector('.chat-send').disabled"))
        await pg.fill('.chat-input', '<img src=x onerror=window.__xss=1> Ja graag!'); ok('verstuurknop aan zodra er tekst is', not await pg.evaluate("document.querySelector('.chat-send').disabled"))
        await pg.tap('.chat-send'); await pg.wait_for_timeout(400)
        ok('verstuurd bericht verschijnt rechts (eigen kleur), veld leeg', await pg.evaluate("!!document.querySelector('.chat-row.mine .chat-bubble')") and await pg.input_value('.chat-input') == '')
        ok('HTML in een bericht wordt als tekst getoond (geen XSS)', not await pg.evaluate("window.__xss") and '<img src=x' in await pg.inner_text('#chat-list'))
        await pg.fill('.chat-input', 'concept blijft staan'); await pg.evaluate("window.__test.addIncoming('oscar','Ik begin wel met wit')"); await pg.wait_for_timeout(400)
        ok('binnenkomend bericht tijdens typen: lijst werkt bij, getypte tekst blijft', 'Ik begin wel met wit' in await pg.inner_text('#chat-list') and await pg.input_value('.chat-input') == 'concept blijft staan')
        ok('geen melding terwijl je het gesprek bekijkt', 'Ik begin wel' not in await pg.inner_text('#toast-host'))
        await pg.evaluate("window.__failSend='slow_down'"); await pg.tap('.chat-send'); await pg.wait_for_timeout(300)
        ok('serverweigering (te snel): duidelijke melding, tekst blijft staan', 'Even rustig aan' in await pg.inner_text('#toast-host') and await pg.input_value('.chat-input') == 'concept blijft staan')
        await pg.evaluate("window.__failSend=null")
        await pg.screenshot(path=os.path.join(SHOTS, 'chat-gesprek.png'))
        # chatblad tijdens de partij
        await pg.evaluate("window.__test.setGames([{id:'g1',w:'erik',b:'oscar',status:'active',ply:2,fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',updated:2,draw:null},{id:'g2',w:'erik',b:'cpu',status:'active',ply:0,level:2,fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',updated:1,draw:null}])")
        await pg.evaluate("window.__test.useFakeGame()")
        await pg.evaluate("MAT.go('home')"); await pg.wait_for_timeout(200); await pg.evaluate("window.__test.addIncoming('oscar','Wie is aan zet?')"); await pg.evaluate("MAT.go('game/g1')"); await pg.wait_for_timeout(300)
        ok('partij met een speler: chatknop zichtbaar met teller 1', await pg.evaluate("(()=>{const b=document.querySelector('[data-act=\"chat.game\"]');return !b.hidden && b.querySelector('.tb-badge').textContent==='1'})()"))
        ok('menu verborgen in de partij (alle ruimte voor het bord)', await pg.evaluate("document.getElementById('mat-bottom-nav').hidden"))
        await pg.evaluate("MAT.go('game/g2')"); await pg.wait_for_timeout(300)
        ok('partij tegen de computer: geen chatknop', await pg.evaluate("document.querySelector('[data-act=\"chat.game\"]').hidden"))
        await pg.evaluate("MAT.go('game/g1')"); await pg.wait_for_timeout(300)
        await pg.tap('[data-act="chat.game"]'); await pg.wait_for_timeout(600)
        ok('tijdens de partij opent een chatblad met het gesprek met de tegenstander', await pg.evaluate("!!document.querySelector('.chat-sheet')") and 'Wie is aan zet?' in await pg.inner_text('.chat-sheet .chat-list'))
        ok('chatblad heeft snelle reacties (5) en invoerveld', await pg.locator('.chat-quick button').count() == 5 and await pg.locator('.chat-sheet .chat-input').count() == 1)
        await pg.evaluate("window.__sent=[]"); await pg.tap('.chat-quick button:nth-child(1)'); await pg.wait_for_timeout(400)
        ok('snelle reactie "Goede zet!" wordt verstuurd en getoond', await pg.evaluate("window.__sent")==['Goede zet!'] and 'Goede zet!' in await pg.inner_text('.chat-sheet .chat-list'))
        await pg.evaluate("window.__test.addIncoming('oscar','Goed bezig')"); await pg.wait_for_timeout(300)
        ok('nieuw bericht terwijl het chatblad open staat: verschijnt in het blad, geen melding', 'Goed bezig' in await pg.inner_text('.chat-sheet .chat-list') and 'Goed bezig' not in await pg.inner_text('#toast-host'))
        await pg.screenshot(path=os.path.join(SHOTS, 'chat-in-partij.png'))
        sb = await pg.evaluate("(()=>{const r=document.querySelector('.chat-sheet').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
        await swipe(cdp, (sb[0] + sb[2]) / 2, sb[1] + 14, sb[1] + 320); await pg.wait_for_timeout(600)
        ok('chatblad weg te vegen naar beneden', await pg.evaluate("document.getElementById('sheet-host').hidden"))
        ok('geen scriptfouten (menu/chat)', not pg.errs, pg.errs); await ctx.close()

        # ---------- LAY-OUT ----------
        for scheme in ['dark', 'light']:
            for w in [320, 375, 393, 430, 440]:
                ctx, pg = await mkpage(b, scheme, w, 800)
                await pg.evaluate("window.__test.addIncoming('oscar','Een wat langer bericht om te zien hoe tekst netjes afbreekt op een smal scherm zonder iets af te knippen of buiten beeld te laten lopen.')")
                issues = []
                for route in ['home', 'chat', 'chat/oscar', 'profile', 'new']:
                    await pg.evaluate(f"MAT.go('{route}')"); await pg.wait_for_timeout(200); issues += [route + ': ' + i for i in await pg.evaluate(AUDIT)]
                await pg.evaluate("MAT.go('chat/oscar')"); await pg.wait_for_timeout(150); await pg.evaluate("MAT.chat.openSheet('oscar')"); await pg.wait_for_timeout(500); issues += ['chatblad: ' + i for i in await pg.evaluate(AUDIT)]
                bb = await pg.evaluate("(()=>{const r=document.querySelector('.chat-sheet').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
                if bb[0] < 0 or bb[1] > bb[2]: issues.append(f'chatblad buiten scherm {bb}')
                ok(f'lay-out {scheme} @ {w}px (home, chat, gesprek, profiel, uitdagen, chatblad)', not issues, issues[:4]); await ctx.close()
        await b.close()
    print(f"\nUI-TESTS 0.7.0: {checks} controles, FAILS: {', '.join(fails) if fails else 'geen'}"); sys.exit(1 if fails else 0)
asyncio.run(main())
