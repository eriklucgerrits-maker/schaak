"""Test van de profielfoto-knop (GITHUB/js/pages.js) in Chromium met een iPhone-gebruikersagent.
Gebruikt een minimale nabootsing van de rest van de app (de andere bestanden zijn niet nodig voor deze test).
Bewijst NIET: echte iPhone, echte foto-kiezer van iOS, echte PocketBase."""
import asyncio, base64, io, os, sys
from PIL import Image
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME = os.environ.get('MAT_CHROME') or '/opt/pw-browsers/chromium-1228/chrome-linux64/chrome'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
fails, checks = [], 0
def ok(n, c, i=''):
    global checks; checks += 1; print(('ok   ' if c else 'FAIL ') + n + ((' [' + str(i) + ']') if (i and not c) else ''))
    if not c: fails.append(n)

HARNESS = r"""
window.__saved = []; window.__mode = 'ok'; window.__ls = {};
const store = { mode:'server', me:()=>({id:'u1',name:'Erik',role:'admin',rating:1200}), user:id=>({id:id,name:'X',rating:1200}), users:()=>[], games:{list:()=>[],get:()=>null,activeWith:()=>null},
  stats:()=>({w:0,d:0,l:0,cpu:{w:0,d:0,l:0},h2h:{}}),
  avatar:{ save: async function(d){ if(window.__mode==='unknown'){var e=new Error('x');e.code='unknown_action';throw e;} if(window.__mode==='net'){var e2=new Error('x');e2.code='network';throw e2;} window.__saved.push(d); } } };
window.MAT = { t:k=>k, i18n:{lang:'nl'}, util:{esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),hash:()=>1,initials:s=>String(s)[0],sleep:ms=>new Promise(r=>setTimeout(r,ms)),uid:()=>'i'},
  icon:()=>'', pieceIcon:()=>'', routes:{}, act:{}, store:store, VERSION:{version:'0.6.1',date:'x'}, HISTORY:[], engine:{}, rules:{}, board3d:{}, cinematic:{read:()=>({}),sound(){},overlay(){},close(){}},
  render:function(){ window.__rendered=(window.__rendered||0)+1; }, go(){}, fullReload(){},
  ui:{ sheet:function(html){ var h=document.getElementById('sheet-host'); h.innerHTML='<div class="sheet">'+html+'</div>'; h.hidden=false; return h.firstChild; },
       closeSheet:function(){ var h=document.getElementById('sheet-host'); h.innerHTML=''; h.hidden=true; window.__closed=true; },
       toast:function(m){ window.__toast=m; }, isSheetOpen:()=>true, confirmDlg:async()=>true } };
"""
def png(w, h, color=(200, 30, 30)):
    b = io.BytesIO(); Image.new('RGB', (w, h), color).save(b, 'PNG'); return b.getvalue()
def jpg_with_stripes(w, h):
    im = Image.new('RGB', (w, h), (255, 255, 255))
    for x in range(w // 2, w): 
        for y in range(h): im.putpixel((x, y), (0, 0, 255))
    b = io.BytesIO(); im.save(b, 'JPEG'); return b.getvalue()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await (await b.new_context(viewport={'width': 393, 'height': 852}, user_agent=UA, is_mobile=True, has_touch=True)).new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # een echte oorsprong nodig, anders is localStorage geblokkeerd (about:blank)
        await pg.route('http://mat.test/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><body><div id="sheet-host" hidden></div><div id="view"></div></body>'))
        await pg.goto('http://mat.test/')
        await pg.add_script_tag(content=HARNESS)
        await pg.add_script_tag(path=os.path.join(ROOT, 'GITHUB/js/pages.js'))
        ok('pages.js laadt zonder fouten', not errs, errs)
        async def open_sheet():
            await pg.evaluate("window.__saved=[];window.__closed=false;window.__toast='';MAT.act['prof.avatar']()")
        await open_sheet()
        ok('profielfoto-venster opent met bestandskiezer en verwijderknop', await pg.locator('#avatar-file').count() == 1 and await pg.locator('#avatar-clear').count() == 1)
        ok('tekst meldt dat de foto voor andere spelers zichtbaar is (servermodus)', 'andere spelers' in await pg.inner_text('#sheet-host'))
        # 1. brede PNG: moet vierkant worden bijgesneden (niet vervormd) en JPEG 128x128 worden
        await pg.set_input_files('#avatar-file', files=[{'name': 'foto.png', 'mimeType': 'image/png', 'buffer': png(400, 200)}])
        await pg.wait_for_function('window.__closed === true', timeout=5000)
        saved = await pg.evaluate('window.__saved')
        ok('foto opgeslagen via store.avatar.save', len(saved) == 1)
        d = saved[0] if saved else ''
        ok('resultaat is een JPEG data-URL', d.startswith('data:image/jpeg;base64,/9j/'))
        im = Image.open(io.BytesIO(base64.b64decode(d.split(',', 1)[1]))) if d else None
        ok('foto is 128x128 pixels', im is not None and im.size == (128, 128), im.size if im else None)
        ok('foto blijft klein (< 20 KB, ruim onder de serverlimiet van 60.000 tekens)', len(d) < 20000, len(d))
        ok('na opslaan: venster dicht, scherm ververst en bevestiging getoond', await pg.evaluate('window.__closed && window.__rendered>0 && !!window.__toast'))
        # 2. uitsnijden: linkerhelft wit, rechterhelft blauw in een 2:1 beeld -> na center-crop (middenvierkant) is de helft nog 50/50
        await open_sheet()
        await pg.set_input_files('#avatar-file', files=[{'name': 'a.jpg', 'mimeType': 'image/jpeg', 'buffer': jpg_with_stripes(400, 200)}])
        await pg.wait_for_function('window.__closed === true', timeout=5000)
        d = (await pg.evaluate('window.__saved'))[0]; im = Image.open(io.BytesIO(base64.b64decode(d.split(',', 1)[1]))).convert('RGB')
        l, r = im.getpixel((10, 64)), im.getpixel((118, 64))
        ok('uitsnede is gecentreerd (links wit, rechts blauw)', l[2] > 200 and l[0] > 200 and r[2] > 150 and r[0] < 100, (l, r))
        # 3. verwijderen
        await open_sheet(); await pg.click('#avatar-clear'); await pg.wait_for_function('window.__closed === true', timeout=5000)
        ok('foto verwijderen stuurt een lege waarde naar de server', (await pg.evaluate('window.__saved')) == [''])
        # 4. foutmeldingen
        for mode, needle in [('unknown', 'nog niet bijgewerkt'), ('net', 'Geen verbinding')]:
            await open_sheet(); await pg.evaluate(f"window.__mode='{mode}'")
            await pg.set_input_files('#avatar-file', files=[{'name': 'f.png', 'mimeType': 'image/png', 'buffer': png(50, 50)}])
            await pg.wait_for_function("document.getElementById('avatar-msg').textContent.length>12 && !document.getElementById('avatar-msg').textContent.startsWith('Opslaan') && !document.getElementById('avatar-msg').textContent.startsWith('Foto verwerken')", timeout=5000)
            txt = await pg.inner_text('#avatar-msg')
            ok(f'duidelijke melding bij serverfout ({mode})', needle in txt, txt)
            ok(f'venster blijft open en bediening weer vrij ({mode})', await pg.locator('#avatar-file').is_enabled() and not await pg.evaluate('window.__closed'))
        # 5. onleesbare afbeelding
        await open_sheet(); await pg.evaluate("window.__mode='ok'")
        await pg.set_input_files('#avatar-file', files=[{'name': 'kapot.png', 'mimeType': 'image/png', 'buffer': b'dit is geen plaatje'}])
        await pg.wait_for_function("document.getElementById('avatar-msg').textContent.includes('niet leesbaar')", timeout=5000)
        ok('onleesbare afbeelding: nette melding, niets opgeslagen', (await pg.evaluate('window.__saved')) == [])
        # 6. demo-modus slaat lokaal op
        await open_sheet(); await pg.evaluate("MAT.store.mode='demo'; delete MAT.store.avatar;")
        await pg.evaluate("MAT.act['prof.avatar']()")
        await pg.set_input_files('#avatar-file', files=[{'name': 'f.png', 'mimeType': 'image/png', 'buffer': png(60, 60)}])
        await pg.wait_for_function('window.__closed === true', timeout=5000)
        ok('demo-modus: foto lokaal op het toestel bewaard', (await pg.evaluate("localStorage.getItem('mat.avatar.u1')") or '').startswith('data:image/jpeg'))
        ok('geen scriptfouten', not errs, errs)
        await b.close()
    print(f"\nAVATAR-UI-TESTS: {checks} controles, FAILS: {', '.join(fails) if fails else 'geen'}")
    sys.exit(1 if fails else 0)
asyncio.run(main())
