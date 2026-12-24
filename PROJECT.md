# HEEO - PROJECT.md

**Versie:** HEEO_v0.9.11 (24 december 2026)
**Wat het is:** HEEO ("van ons") is een app voor het gezin: schaken, dammen, backgammon, vier solospelletjes, chat, groepschat en meldingen. Geen competitie: geen rating, geen ranglijst.
**Taal:** Nederlands als standaard, Engels als tweede taal.

## Hoe het in elkaar zit
- **App (GitHub Pages):** `index.html` laadt alle bestanden in `js/` en `css/`; elk met `?v=<versie>` achter de naam, dat gaat bij elke release omhoog.
- **Server (iMac):** PocketBase met `pb_hooks`: `mat.pb.js` (de route), `mat_lib.js` (alle logica), `mat_db.js` (opslag), `mat_push.js` + `mat_push.pb.js` (meldingen), `referee.js`, `rules.js`, `games.js`, `webpush.js`.
- **Verbinding:** Cloudflare Tunnel van de iMac naar buiten. Meldingen worden met `curl` verstuurd.
- **Service worker (`sw.js`):** bestanden met `?v=` komen uit de cache; `index.html`, `config.js` en `server.json` gaan netwerk-eerst.
- **Geen nieuwe PocketBase-collecties nodig:** groepen, meldingen en de code-status per speler staan als records in `settings` (sleutels `grp:`, `push:`, `pin:`).

## Bij elke release verhogen (alle vier)
1. `?v=` in `index.html`, 2. `CACHE` en de lijst in `sw.js`, 3. `js/version.js`, 4. een regel in de geschiedenis (nieuw bestand `history-0.9X.js`).
Op de iMac: bestanden in `pb_hooks` vervangen en PocketBase herstarten. In `diagnose.html` de versie (`var V`) aanpassen.

## 0.9.11 - wat er in zit
**Download voor GitHub:**
- hoofdmap: `index.html`, `sw.js`
- `css/`: `look.css` (nieuw)
- `js/`: `theme.js`, `look.js` (nieuw), `push.js`, `pages.js`, `version.js`, `history-0.9e.js` (nieuw), `i18n-0.9h.js` (nieuw)
- `img/bg/` (nieuwe map): `moon`, `sun`, `meadow`, `winter`, `beach`, `desert`, `city`, `jungle` als `<naam>.jpg` en `<naam>-t.jpg` (16 bestanden, samen ongeveer 370 KB; worden pas geladen als je een achtergrond kiest)
De iMac hoeft niet bijgewerkt te worden (de server is niet gewijzigd sinds 0.9.10).

### Changelog 0.9.11
Zie `CHANGELOG.md`. Kleuren staan in `theme.js` (de eerste vijf in `neo.css`), achtergronden en spelmodus in `look.js` en `look.css`.

### Hoe de achtergronden werken
- Twee lagen (`#heeo-bg`): app en chat. De chat toont zijn eigen laag zodra een gesprek open staat (`html.cv-on`, gezet door `chatfix.js`).
- De sterkte van de schaduwlaag wordt berekend uit de helderste (Nacht) of donkerste (Dag) 5% van het beeld, zodat gewone tekst minstens 4,5:1 en grijze tekst minstens 3:1 haalt. De waarden voor de acht illustraties staan in `look.js` (`LUM`); een eigen foto wordt bij het kiezen op dezelfde manier gemeten.
- Keuzes staan op het toestel in `localStorage` (`mat.bg.*`, `mat.focus`, `mat.accent`, `mat.accent.hex`). Een eigen foto wordt verkleind tot 1280 px en blijft onder ongeveer 650 KB.

## Afspraken
- Bouw voort op de laatst geuploade versie; herstel nooit uit geheugen.
- Server-bestanden zijn ES5 (geen pijlfuncties, let/const, sjablonen) en bevatten alleen ASCII (speciale tekens als `\u`-code).
- Geen competitie: geen punten, rating of ranglijsten tussen gezinsleden.
- Agenda-links (iCloud) komen nooit in de code op GitHub; ze horen in een beheerscherm op de iMac.
- Elke oplevering: duidelijke versienaam, changelog, deze PROJECT.md en welke bestanden echt als download beschikbaar zijn.

## Openstaande punten (in deze volgorde)
1. **Agenda:** eigen pagina met de drie iCloud-agenda's via de iMac. Nodig: de drie `.ics`-bestanden als voorbeeld.
2. **Bellen en videobellen:** eerst 1-op-1 alleen geluid. Nodig: Cloudflare TURN-sleutel als omgevingsvariabele op de iMac. Op iOS alleen met de app open.
3. **JavaScript bundelen:** pas aan het eind.
4. **Niet door mij gezien of getest:** `solo-logic.js`, `media.js`, `engine-lite.js`, `demo-seed.js`, `history.js`, `config.js`, `app.js`, `board2d.js`, `rules.js`, `store.js` (demo), `pull-refresh.js` (alleen gelezen). Het echte schaakbord (3D), dammen, backgammon en de solospellen zijn niet in een browser getest met de spelmodus: de test gebruikte een nagebouwde spelpagina met de echte stijlbladen en de klassenamen uit `pages.js`. Controleer de spelmodus daarom op elk spel.
5. **Een echte iPhone:** alles is getest in Chromium. Niet op een iPhone en niet op je echte PocketBase.
