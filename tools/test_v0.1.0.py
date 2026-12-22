"""MAT 0.1.0 – testrapport. Draai vanuit de repo-map:  python tools/test_v0.1.0.py
Vereist: Python 3 + Playwright (Chromium). Start zelf een lokale server op poort 8765.
Let op: Chromium met iPhone-gebruikersagent benadert iOS Safari, maar is het niet."""
import asyncio, json, os, re, subprocess, sys, threading, http.server, socketserver, functools
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PORT = 8765
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
CHROME = os.environ.get('MAT_CHROME') or ('/opt/pw-browsers/chromium-1228/chrome-linux64/chrome' if os.path.exists('/opt/pw-browsers/chromium-1228/chrome-linux64/chrome') else None)
SHOTS = os.path.join(ROOT, 'tools', 'screens'); os.makedirs(SHOTS, exist_ok=True)
fails, checks, errors = [], 0, []

def ok(name, cond, info=''):
    global checks; checks += 1
    print(('ok   ' if cond else 'FAIL ') + name + (('  [' + str(info) + ']') if (info and not cond) else ''))
    if not cond: fails.append(name)

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('127.0.0.1', PORT), h); threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv

AUDIT = r"""(() => { const out=[]; const vw=document.documentElement.clientWidth;
 if (document.documentElement.scrollWidth > vw+1) out.push('horizontale scroll '+document.documentElement.scrollWidth+'>'+vw);
 document.querySelectorAll('button, a.btn, .row-btn, .seg, .icon-btn, .gcard, a.row, .me-chip').forEach(el=>{ const r=el.getBoundingClientRect(); if(!r.width||!r.height) return; const cs=getComputedStyle(el); if(cs.visibility==='hidden') return;
   if (r.height<43.5) out.push('aanraakdoel <44px: '+(el.className||el.tagName)+' '+r.height.toFixed(0));
   if (r.right>vw+1||r.left<-1) out.push('buiten beeld: '+(el.className||el.tagName));
   if (el.matches('.btn, .seg') && el.scrollWidth>el.clientWidth+1) out.push('afgekapte knoptekst: '+el.textContent.trim()); });
 document.querySelectorAll('.g-actions, .row-actions, .segment, .player-grid, .stats, .btn-stack, .promo').forEach(c=>{const k=[...c.children].map(e=>e.getBoundingClientRect()).filter(r=>r.width); for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++){const a=k[i],b=k[j]; if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1) out.push('overlap in '+c.className);} });
 return out; })()"""

async def tap_square(pg, sq):
    pt = await pg.evaluate(f"__MAT_BOARD.squareToClient('{sq}')")
    await pg.mouse.click(pt['x'], pt['y'])

async def login(pg, uid, pin):
    await pg.evaluate(f"MAT.store.logout()")
    await pg.evaluate(f"MAT.store.login('{uid}','{pin}')")

async def main():
    # 1. regels (node)
    r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'test_rules.js')], capture_output=True, text=True)
    print(r.stdout.strip().splitlines()[-1])
    ok('regeltests (perft + gerichte stellingen) slagen', r.returncode == 0, r.stdout[-400:])

    # 2. versie-consistentie
    idx = open(os.path.join(ROOT, 'index.html')).read(); sw = open(os.path.join(ROOT, 'sw.js')).read()
    ver = re.search(r"version: '([\d.]+)'", open(os.path.join(ROOT, 'js/version.js')).read()).group(1)
    hist = re.findall(r"version: '([\d.]+)'", open(os.path.join(ROOT, 'js/history.js')).read())
    ok('history.js begint met version.js', hist and hist[0] == ver, (hist[:1], ver))
    vs = set(re.findall(r'\?v=([\d.]+)', idx)); ok('alle ?v= in index.html = ' + ver, vs == {ver}, vs)
    ok('cache-naam sw.js bevat versie', ("'mat-" + ver + "'") in sw)
    ok('geen apple-mobile-web-app-status-bar-style', 'status-bar-style' not in idx)
    ok('geen pincodes leesbaar in de code', not any(p in open(os.path.join(ROOT, 'js/demo-seed.js')).read() for p in ['0963', '2511', '6258', '5221']))

    srv = serve()
    async with async_playwright() as p:
        kw = dict(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        if CHROME: kw['executable_path'] = CHROME
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        base = f'http://127.0.0.1:{PORT}/index.html'
        await pg.goto(base); await pg.evaluate('localStorage.clear(); sessionStorage.clear()'); await pg.goto(base); await pg.wait_for_timeout(400)

        # 3. inloggen
        ok('loginscherm toont 4 spelers', await pg.locator('.player-tile').count() == 4)
        await pg.click('[data-id=u_erik]')
        for k in '1111': await pg.click(f'.key[data-k="{k}"]')
        await pg.wait_for_timeout(300)
        ok('verkeerde code geweigerd', 'Onjuiste' in (await pg.inner_text('#pin-msg')))
        for k in '0963': await pg.click(f'.key[data-k="{k}"]')
        await pg.wait_for_timeout(500)
        ok('Erik ingelogd met 0963', (await pg.evaluate('MAT.store.me() && MAT.store.me().name')) == 'Erik')
        for uid, pin in [('u_oscar', '2511'), ('u_hanna', '6258'), ('u_eva', '5221')]:
            name = await pg.evaluate(f"MAT.store.login('{uid}','{pin}').then(u=>u.name)")
            ok(f'{name} kan inloggen', bool(name))
        await login(pg, 'u_erik', '0963')
        res = await pg.evaluate("""(async()=>{MAT.store.logout();let n=0;for(let i=0;i<5;i++){try{await MAT.store.login('u_eva','0000')}catch(e){n++}} try{await MAT.store.login('u_eva','5221');return 'binnen'}catch(e){return e.code}})()""")
        ok('na 5 foute pogingen tijdelijk geblokkeerd', res == 'locked', res)
        await pg.evaluate("localStorage.removeItem('mat.lock.u_eva')")
        await login(pg, 'u_erik', '0963'); await pg.evaluate("MAT.go('home')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(SHOTS, 'home-leeg.png'))

        # 4. uitdagen + één partij per tegenstander
        g1 = await pg.evaluate("MAT.store.games.challenge('u_oscar','w').then(g=>g.id)")
        dup = await pg.evaluate("MAT.store.games.challenge('u_oscar','b').then(()=> 'toegestaan', e=>e.code)")
        ok('tweede partij tegen dezelfde speler geweigerd (ook bij openstaande uitdaging)', dup == 'pair_busy', dup)
        g2 = await pg.evaluate("MAT.store.games.challenge('u_hanna','w').then(g=>g.id)")
        g3 = await pg.evaluate("MAT.store.games.challenge('u_eva','b').then(g=>g.id)")
        ok('tegelijk tegen meerdere spelers toegestaan', bool(g2 and g3))
        c1 = await pg.evaluate("MAT.store.games.challenge('cpu','w',1).then(g=>g.id)")
        c2 = await pg.evaluate("MAT.store.games.challenge('cpu','w',1).then(()=> 'toegestaan', e=>e.code)")
        ok('tweede computerpartij geweigerd', c2 == 'pair_busy', c2)
        await pg.evaluate("MAT.go('new')"); await pg.wait_for_timeout(300)
        ok('Uitdagen-scherm toont "Bezig" bij lopende tegenstanders', await pg.locator('.chip').count() == 4)
        await pg.screenshot(path=os.path.join(SHOTS, 'uitdagen.png'))

        # 5. beurt en legaliteit (scheidsrechter)
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','e2e4',0).then(()=> 'ok', e=>e.code)")
        ok('zet in niet-geaccepteerde partij geweigerd', r == 'not_active', r)
        await login(pg, 'u_oscar', '2511')
        await pg.evaluate(f"MAT.store.games.respond('{g1}', true)")
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','e7e5',0).then(()=> 'ok', e=>e.code)")
        ok('zwart (Oscar) mag niet eerst', r == 'not_your_turn', r)
        await login(pg, 'u_erik', '0963')
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','e2e5',0).then(()=> 'ok', e=>e.code)")
        ok('illegale zet geweigerd', r == 'illegal', r)
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','f2f3',0).then(()=> 'ok', e=>e.code)")
        ok('legale zet geaccepteerd', r == 'ok', r)
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','g2g4',0).then(()=> 'ok', e=>e.code)")
        ok('dubbele/verouderde ply geweigerd', r == 'stale', r)
        r = await pg.evaluate(f"MAT.store.moves.submit('{g1}','g2g4',1).then(()=> 'ok', e=>e.code)")
        ok('wit twee keer achter elkaar geweigerd', r == 'not_your_turn', r)

        # 6. via de UI: Oscar opent de partij en tikt zonder beurt, daarna echte zet met tikken
        await login(pg, 'u_oscar', '2511'); await pg.evaluate(f"MAT.go('game/{g1}')"); await pg.wait_for_timeout(900)
        await tap_square(pg, 'e7'); await tap_square(pg, 'e5'); await pg.wait_for_timeout(1200)
        ply = await pg.evaluate(f"MAT.store.games.get('{g1}').ply")
        ok('zet met tikken op het 3D-bord (e7-e5)', ply == 2, ply)
        await tap_square(pg, 'd7'); await pg.wait_for_timeout(300)
        ok('tikken zonder beurt toont melding en doet niets', (await pg.locator('.toast').count()) >= 1 and (await pg.evaluate(f"MAT.store.games.get('{g1}').ply")) == 2)
        await login(pg, 'u_erik', '0963')
        await pg.evaluate(f"MAT.store.moves.submit('{g1}','g2g4',2)")
        await login(pg, 'u_oscar', '2511'); await pg.evaluate(f"MAT.go('home')"); await pg.wait_for_timeout(200); await pg.evaluate(f"MAT.go('game/{g1}')"); await pg.wait_for_timeout(900)
        before = await pg.evaluate("MAT.store.users().map(u=>u.rating)")
        await tap_square(pg, 'd8'); await pg.wait_for_timeout(250)
        await pg.screenshot(path=os.path.join(SHOTS, 'partij-selectie.png'))
        await tap_square(pg, 'h4'); await pg.wait_for_timeout(1800)
        doc = await pg.evaluate(f"MAT.store.games.get('{g1}')")
        ok('gekkenmat: partij eindigt in schaakmat 0-1', doc['status'] == 'finished' and doc['reason'] == 'checkmate' and doc['result'] == '0-1', (doc['status'], doc['reason'], doc['result']))
        ok('SAN eindigt op Qh4#', doc['sans'][-1] == 'Qh4#', doc['sans'])
        ok('rating: Oscar omhoog, Erik omlaag', doc['rating']['u_oscar']['to'] > 1200 and doc['rating']['u_erik']['to'] < 1200, doc.get('rating'))
        await pg.wait_for_timeout(500)
        ok('eindscherm toont "Jij wint"', 'Jij wint' in (await pg.inner_text('#sheet-host')))
        await pg.screenshot(path=os.path.join(SHOTS, 'eindscherm.png'))
        free = await pg.evaluate("MAT.store.games.challenge('u_erik','w').then(g=>g.id, e=>e.code)")
        ok('na einde is een nieuwe partij tegen dezelfde speler mogelijk (revanche)', free != 'pair_busy', free)

        # 7. remise
        await login(pg, 'u_hanna', '6258'); await pg.evaluate(f"MAT.store.games.respond('{g2}', true)")
        await login(pg, 'u_erik', '0963')
        await pg.evaluate(f"MAT.store.moves.submit('{g2}','e2e4',0)")
        r = await pg.evaluate(f"MAT.store.games.offerDraw('{g2}').then(()=> 'ok', e=>e.code)"); ok('remise vragen', r == 'ok', r)
        r = await pg.evaluate(f"MAT.store.games.offerDraw('{g2}').then(()=> 'ok', e=>e.code)"); ok('tweede verzoek terwijl open geweigerd', r == 'draw_open', r)
        await login(pg, 'u_hanna', '6258')
        await pg.evaluate(f"MAT.go('game/{g2}')"); await pg.wait_for_timeout(900)
        ok('Hanna ziet het remiseverzoek', 'vraagt remise' in (await pg.inner_text('#sheet-host')))
        await pg.screenshot(path=os.path.join(SHOTS, 'remise-verzoek.png'))
        await pg.click('#sheet-host [data-r="0"]'); await pg.wait_for_timeout(400)
        st = await pg.evaluate(f"MAT.store.games.get('{g2}')")
        ok('doorspelen: partij loopt door, verzoek weg', st['status'] == 'active' and st['draw'] is None)
        await pg.evaluate(f"MAT.store.moves.submit('{g2}','e7e5',1)")
        await login(pg, 'u_erik', '0963')
        r = await pg.evaluate(f"MAT.store.games.offerDraw('{g2}').then(()=> 'ok', e=>e.code+':'+e.left)")
        ok('nieuw verzoek pas na 3 eigen zetten', r.startswith('draw_cooldown'), r)
        seq = ['g1f3', 'b8c6', 'f1c4', 'g8f6', 'b1c3', 'f8c5']
        for i, u in enumerate(seq):
            await login(pg, 'u_erik' if i % 2 == 0 else 'u_hanna', '0963' if i % 2 == 0 else '6258')
            await pg.evaluate(f"MAT.store.moves.submit('{g2}','{u}',{2 + i})")
        await login(pg, 'u_erik', '0963')
        r = await pg.evaluate(f"MAT.store.games.offerDraw('{g2}').then(()=> 'ok', e=>e.code)"); ok('na 3 eigen zetten weer remise vragen', r == 'ok', r)
        await login(pg, 'u_hanna', '6258')
        r = await pg.evaluate(f"MAT.store.games.get('{g2}').draw")
        ok('verzoek staat open voor Hanna', r is not None)
        r = await pg.evaluate(f"MAT.store.games.answerDraw('{g2}', true).then(g=>g.result+'/'+g.reason)")
        ok('remise geaccepteerd: ½-½', r == '1/2-1/2/agreed', r)

        # remiseverzoek vervalt bij zet van ontvanger
        await login(pg, 'u_eva', '5221'); await pg.evaluate(f"MAT.store.games.respond('{g3}', true)")
        await pg.evaluate(f"MAT.store.moves.submit('{g3}','d2d4',0)")
        await pg.evaluate(f"MAT.store.games.offerDraw('{g3}')")
        await login(pg, 'u_erik', '0963'); await pg.evaluate(f"MAT.store.moves.submit('{g3}','d7d5',1)")
        ok('verzoek vervalt als ontvanger een zet doet', (await pg.evaluate(f"MAT.store.games.get('{g3}').draw")) is None)

        # 8. opgeven
        r = await pg.evaluate(f"MAT.store.games.resign('{g3}').then(g=>g.result+'/'+g.reason)")
        ok('Erik (zwart) geeft op: 1-0', r == '1-0/resign', r)

        # 9. computer
        await pg.evaluate(f"MAT.go('game/{c1}')"); await pg.wait_for_timeout(900)
        await tap_square(pg, 'e2'); await tap_square(pg, 'e4'); await pg.wait_for_timeout(3500)
        ply = await pg.evaluate(f"MAT.store.games.get('{c1}').ply")
        ok('computer antwoordt na jouw zet', ply == 2, ply)
        r = await pg.evaluate(f"MAT.store.moves.submit('{c1}','d2d4',2,true).then(()=> 'ok', e=>e.code)")
        ok('computerzet buiten zijn beurt geweigerd', r == 'not_your_turn', r)

        # 10. slag-animatie (vaste seed) + geheugen-indicatie
        await login(pg, 'u_hanna', '6258')
        gx = await pg.evaluate("MAT.store.games.challenge('u_eva','w').then(g=>g.id)")
        await login(pg, 'u_eva', '5221'); await pg.evaluate(f"MAT.store.games.respond('{gx}', true)")
        for i, u in enumerate(['e2e4', 'd7d5']):
            await login(pg, 'u_hanna' if i % 2 == 0 else 'u_eva', '6258' if i % 2 == 0 else '5221')
            await pg.evaluate(f"MAT.store.moves.submit('{gx}','{u}',{i})")
        await login(pg, 'u_hanna', '6258'); await pg.evaluate(f"MAT.go('game/{gx}')"); await pg.wait_for_timeout(900)
        await tap_square(pg, 'e4'); await tap_square(pg, 'd5'); await pg.wait_for_timeout(520)
        await pg.screenshot(path=os.path.join(SHOTS, 'slag-effect.png'))
        style = await pg.evaluate("__MAT_BOARD.lastStyle")
        await pg.wait_for_timeout(2200)
        ok('slag speelt een effect af en eindigt', style in ('shatter', 'implode', 'sink') and (await pg.evaluate(f"MAT.store.games.get('{gx}').ply")) == 3, style)
        ok('na het effect geen achtergebleven deeltjes', (await pg.evaluate("__MAT_BOARD.fx.length")) == 0)
        n = await pg.evaluate("""(async()=>{const b=__MAT_BOARD; for(let i=0;i<20;i++){ await b.animateMove({from:'a2',to:'a3',flags:'n'}, b.state, i);} return b.fx.length + (b.anim?1:0); })()""")
        ok('20 animaties achter elkaar ruimen netjes op', n == 0, n)

        # 11. lay-out op 6 iPhone-breedtes
        await login(pg, 'u_erik', '0963')
        await pg.evaluate("MAT.store.games.challenge('u_hanna','w')")
        pages = [('login', None), ('home', None), ('new', None), ('game', c1), ('profile', None)]
        for w in [320, 375, 390, 393, 430, 440]:
            await pg.set_viewport_size({'width': w, 'height': 800})
            for name, gid in pages:
                if name == 'login': await pg.evaluate("MAT.store.logout(); MAT.go('login')")
                else:
                    if not await pg.evaluate('!!MAT.store.me()'): await login(pg, 'u_erik', '0963')
                    await pg.evaluate(f"MAT.go('{name + ('/' + gid if gid else '')}')")
                await pg.wait_for_timeout(450)
                issues = await pg.evaluate(AUDIT)
                ok(f'lay-out {name} @ {w}px', not issues, issues[:4])
                if w == 393: await pg.screenshot(path=os.path.join(SHOTS, f'{name}-{w}.png'))
            for sheet, js in [('pincode', "MAT.store.logout(); MAT.go('login')"), ('meer', f"MAT.go('game/{c1}')")]:
                await pg.evaluate(js); await pg.wait_for_timeout(350)
                if sheet == 'pincode': await pg.click('[data-id=u_hanna]')
                else: await pg.click('[data-act="game.more"]')
                await pg.wait_for_timeout(350)
                issues = await pg.evaluate(AUDIT)
                ok(f'lay-out pop-up {sheet} @ {w}px', not issues, issues[:4])
                await pg.evaluate("MAT.ui.closeSheet(true)")
                if sheet == 'pincode': await login(pg, 'u_erik', '0963')
        await pg.set_viewport_size({'width': 393, 'height': 852})
        # Engels
        await pg.evaluate("MAT.i18n.setLang('en'); MAT.go('home')"); await pg.wait_for_timeout(300)
        ok('Engelse tekst actief', 'Challenge' in (await pg.inner_text('#view')))
        await pg.evaluate("MAT.i18n.setLang('nl')")
        # i18n-volledigheid
        miss = await pg.evaluate("Object.keys(MAT.i18n.dict.nl).filter(k=>!MAT.i18n.dict.en[k]||!MAT.i18n.dict.nl[k])")
        ok('alle teksten in NL en EN', not miss, miss)
        await b.close()
    srv.shutdown()
    ok('geen console-fouten', not errors, errors[:5])
    print(f"\nTESTRAPPORT MAT {ver}: {checks} controles\nFAILS: {'geen' if not fails else ', '.join(fails)}\nERRORS: {'geen' if not errors else len(errors)}")
    sys.exit(1 if fails or errors else 0)

asyncio.run(main())
