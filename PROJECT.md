# HEEO - PROJECT.md

**Versie:** HEEO_v0.9.13 (24 december 2026)
**Wat het is:** HEEO ("van ons") is een app voor het gezin: schaken, dammen, backgammon, vier solospelletjes, chat, groepschat en meldingen. Geen competitie: geen rating, geen ranglijst.
**Taal:** Nederlands als standaard, Engels als tweede taal.

## Hoe het in elkaar zit
- **App (GitHub Pages):** `index.html` laadt alle bestanden in `js/` en `css/`; elk met `?v=<versie>` achter de naam, dat gaat bij elke release omhoog.
- **Server (iMac):** PocketBase met `pb_hooks`: `mat.pb.js`, `mat_lib.js` (alle logica), `mat_db.js` (opslag), `mat_push.js` + `mat_push.pb.js` (meldingen), `referee.js`, `rules.js`, `games.js`, `webpush.js`.
- **Verbinding:** Cloudflare Tunnel van de iMac naar buiten. Meldingen worden met `curl` verstuurd.
- **Service worker (`sw.js`):** bestanden met `?v=` komen uit de cache; `index.html`, `config.js` en `server.json` gaan netwerk-eerst.
- **Geen nieuwe PocketBase-collecties nodig:** groepen, meldingen en de code-status per speler staan als records in `settings` (sleutels `grp:`, `push:`, `pin:`).

## Bij elke release verhogen (alle vier)
1. `?v=` in `index.html`, 2. `CACHE` en de lijst in `sw.js`, 3. `js/version.js`, 4. een regel in de geschiedenis (nieuw bestand `history-0.9X.js`, ook in `index.html` opnemen).
Op de iMac: bestanden in `pb_hooks` vervangen en PocketBase herstarten. In `diagnose.html` de versie (`var V`) aanpassen.

## 0.9.13 - wat er in zit
**Download voor GitHub:** hoofdmap `index.html`, `sw.js`; `css/look.css`; `js/look.js`, `js/version.js`, `js/history-0.9g.js` (nieuw).
**iMac:** niets.
Changelog: zie `CHANGELOG.md`.

### De zwarte strook onderin (iOS, sinds black-translucent in 0.9.12)
- **Wat het is:** iOS laat een app op het beginscherm met `black-translucent` staand soms een statusbalk te kort starten. Onderin blijft een strook over (bij jou ongeveer 56 pt, gelijk aan de statusbalk) die iOS zelf vult met de achtergrondkleur van `<html>`. Geen element kan daar getekend worden. Draaien van de telefoon maakt het weg; met de rotatievergrendeling aan blijft het.
- **Maatregel 1 (`look.css`):** `html, body { height: 100vh }` alleen als app (`display-mode: standalone` of `html.standalone`). Volgens een gemeten testrapport groeit de app dan binnen ongeveer een seconde naar het hele scherm. Niet bewezen op jouw toestel.
- **Maatregel 2 (`look.js`):** `<html>` krijgt de kleur van de onderrand van je gekozen achtergrond (gemiddelde van de onderste 5%, met schaduwlaag, het donkere verloop onderaan en het menu erbij gerekend). Blijft er een strook, dan is die niet zwart maar sluit aan op het scherm erboven. Zonder achtergrond blijft de gewone kleur.
- **Terugval als het toch niet lukt:** in `index.html` de regel `apple-mobile-web-app-status-bar-style` op `default` zetten (of weghalen) en HEEO van het beginscherm verwijderen en opnieuw toevoegen. Dan is de statusbalk weer zwart, maar er is geen strook onderin. De keuze wordt bij het toevoegen aan het beginscherm vastgelegd. Let op: verwijderen kan lokale keuzes wissen (achtergronden, kleuren, inlog, meldingen).

### Hoe het werkt (eerder)
- **Statusbalk:** `black-translucent` + `viewport-fit=cover`; `--sa-t` is in de kopbalk meegenomen. In Dag staat `html.standalone[data-theme="light"]::after` (donkere sluier); `look.js` zet de klasse `standalone`.
- **Overgang tussen pagina's:** alleen `pgFade` (0,2 s) in `look.css`; `pageIn`/`itemIn` uit `neo.css` zijn uitgezet met `!important`.
- **Spellenscherm:** `MAT.saves.listLocal()` geeft de bewaarde standen meteen; de server vult alleen aan.
- **Achtergronden, spelmodus, kleuren:** `look.js`, `look.css`, `theme.js`. Keuzes staan per toestel in `localStorage` (`mat.bg.*`, `mat.focus`, `mat.accent`, `mat.accent.hex`).

## Afspraken
- Bouw voort op de laatst geuploade versie; herstel nooit uit geheugen.
- Server-bestanden zijn ES5 en bevatten alleen ASCII (speciale tekens als `\u`-code). Nieuwe app-bestanden ook ES5/ASCII.
- Geen competitie: geen punten, rating of ranglijsten tussen gezinsleden.
- Agenda-links (iCloud) komen nooit in de code op GitHub; ze horen in een beheerscherm op de iMac.
- Elke oplevering: duidelijke versienaam, changelog, deze PROJECT.md en welke bestanden echt als download beschikbaar zijn.

## Grenzen van iOS (webapp op het beginscherm)
- **Staand vergrendelen kan niet** vanuit de app: `screen.orientation.lock()` en `orientation` in het manifest worden op iOS genegeerd. Wat wel werkt: de vergrendeling in het Bedieningspaneel van de iPhone. HEEO toont liggend een rustige melding met die tip. Een draai-truc met CSS is geprobeerd en afgewezen: vaste onderdelen (menu, chatbalk), scrollen en het toetsenbord gaan er stuk door.
- De statusbalktekst is altijd wit; je kunt hem niet donker maken.
- Met `black-translucent` start een app staand soms een statusbalk te kort (zie hierboven). Dit is een iOS-gedrag dat in de WebKit-bugtracker staat; CSS kan het hooguit verzachten.

## Openstaande punten (in deze volgorde)
1. **Agenda:** eigen pagina met de drie iCloud-agenda's via de iMac. Nodig: de drie `.ics`-bestanden als voorbeeld.
2. **Bellen en videobellen:** eerst 1-op-1 alleen geluid. Nodig: Cloudflare TURN-sleutel als omgevingsvariabele op de iMac. Op iOS alleen met de app open.
3. **JavaScript bundelen:** pas aan het eind.
4. **Niet door mij gezien of getest:** `solo-logic.js`, `media.js`, `engine-lite.js`, `demo-seed.js`, `history.js`, `config.js`, `app.js`, `board2d.js`, `rules.js`, `store.js`, `menu.js`, `ui27.js`, `pull-refresh.js`, `chatfix.js`, `push.js` en de 3D-borden in een browser. De spelmodus is getest op een nagebouwde spelpagina.
5. **Een echte iPhone:** alles is getest in Chromium. Niet op een iPhone en niet op je echte PocketBase.
