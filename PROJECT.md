# HEEO - PROJECT.md

**Versie:** HEEO_v0.9.14 (24 december 2026)
**Wat het is:** HEEO ("van ons") is een app voor het gezin: schaken, dammen, backgammon, Beverbende, vier solospelletjes, chat, groepschat en meldingen. Geen competitie: geen rating, geen ranglijst.
**Taal:** Nederlands als standaard, Engels als tweede taal.

## Hoe het in elkaar zit
- **App (GitHub Pages):** `index.html` laadt alle bestanden in `js/` en `css/`; elk met `?v=<versie>` achter de naam, dat gaat bij elke release omhoog.
- **Server (iMac):** PocketBase met `pb_hooks`: `mat.pb.js`, `mat_lib.js` (alle logica), `mat_db.js` (opslag), `mat_push.js` + `mat_push.pb.js` (meldingen), `referee.js`, `rules.js`, `games.js`, `webpush.js`.
- **`games.js` staat op twee plekken** (iMac `pb_hooks` en GitHub `js/`) en moet op beide plekken dezelfde versie zijn.
- **Verbinding:** Cloudflare Tunnel van de iMac naar buiten.
- **Service worker (`sw.js`):** bestanden met `?v=` komen uit de cache; `index.html`, `config.js` en `server.json` gaan netwerk-eerst.
- **Geen nieuwe PocketBase-collecties nodig:** groepen, meldingen en de code-status staan als records in `settings` (`grp:`, `push:`, `pin:`). Een Beverbende-partij staat als gewone partij in `games`.

## Bij elke release verhogen (alle vier)
1. `?v=` in `index.html`, 2. `CACHE` en de lijst in `sw.js`, 3. `js/version.js`, 4. een regel in de geschiedenis (nieuw bestand `history-0.9X.js`, ook in `index.html` opnemen).
Op de iMac: bestanden in `pb_hooks` vervangen en PocketBase herstarten. In `diagnose.html` de versie (`var V`) aanpassen.

## 0.9.14 - Beverbende
**Download voor de iMac** (`pb_hooks`): `mat_lib.js`, `games.js`, `mat_push.js`
**Download voor GitHub:** hoofdmap `index.html`, `sw.js`; `css/bev.css` (nieuw); `js/games.js` (dezelfde als op de iMac), `js/bev-ui.js` (nieuw), `js/games-ui.js`, `js/store-pb.js`, `js/admin.js`, `js/i18n-0.9i.js` (nieuw), `js/version.js`, `js/history-0.9h.js` (nieuw).
Changelog: zie `CHANGELOG.md`.

### Hoe Beverbende werkt (belangrijk voor later)
- **Regels en computer** staan in `games.js` (`bv...`-functies, `KINDS.beverbende`, `api.bev`). De volledige stand staat in `g.pos` op de server; een speler krijgt NOOIT `g.pos`, alleen `bvView(g, kleur)`. Daarvoor zorgt `maskGames()` in `mat_lib.js` (alle antwoorden waarin een partij staat gaan erlangs). Nieuwe plekken die partijen teruggeven moeten ook door `handle()` lopen.
- **Zetten** zijn korte teksten zonder kaartwaarden (`draw`, `b:i`, `d`, `s:i`, `r:i:j`, `p:i`, `t`, `pass`, `knock`, `ready`, `next`, `stop`). De server voert ze uit en speelt daarna de computer tot jij weer aan de beurt bent. De telefoon mag nooit `cpu: true` sturen (de server weigert dat).
- **Computer:** `bvCpuDecide(view, niveau, rnd)` krijgt alleen een view. Dat is getest door alle verborgen kaarten door elkaar te schudden: de beslissing blijft gelijk.
- **Opslag:** `pos` blijft onder 2,5 KB; de zettenlijst wordt op 120 stukken gehouden.
- **Rondes:** 0 = oneindig. Bij een afgesproken aantal eindigt het spel vanzelf ("op punten"); bij oneindig bevestigen beide spelers "Volgende ronde" of een van beiden kiest "Spel afsluiten".
- **Scherm:** `js/bev-ui.js` (uitdaagscherm `#/bevnew` en de partijroute, die in `MAT.boardGames.routes.beverbende` hangt), opmaak in `css/bev.css`. Geheugenhulp staat per toestel in `localStorage` (`mat.bev.aid`).

### Nog te doen in pages.js (zat niet in deze upload)
1. Home, blok "Speel iets": de lijst `gm = ['chess','checkers','backgammon']` uitbreiden met `'beverbende'`, en de tegel voor Beverbende naar `#/bevnew` laten linken (de andere gaan naar `#/new/<spel>`).
2. Niets anders nodig: de kaart op Home, het uitdagen, het vegen (opgeven of beeindigen) en meldingen werken al via de bestaande code.

## Afspraken
- Bouw voort op de laatst geuploade versie; herstel nooit uit geheugen.
- Server-bestanden zijn ES5 en bevatten alleen ASCII (speciale tekens als `\u`-code). Nieuwe app-bestanden ook ES5/ASCII.
- Geen competitie: geen punten, rating of ranglijsten tussen gezinsleden.
- Agenda-links (iCloud) komen nooit in de code op GitHub; ze horen in een beheerscherm op de iMac.
- Elke oplevering: duidelijke versienaam, changelog, deze PROJECT.md en welke bestanden echt als download beschikbaar zijn.

## Grenzen van iOS (webapp op het beginscherm)
- Staand vergrendelen kan niet vanuit de app; gebruik het Bedieningspaneel (Staande-richtingvergrendeling).
- De statusbalktekst is altijd wit. Met `black-translucent` start een app staand soms een statusbalk te kort (zie 0.9.13).

## Openstaande punten (in deze volgorde)
1. **pages.js bijwerken** voor het Beverbende-tegeltje op Home (zie hierboven).
2. **Agenda:** eigen pagina met de drie iCloud-agenda's via de iMac. Nodig: de drie `.ics`-bestanden als voorbeeld.
3. **Bellen en videobellen:** eerst 1-op-1 alleen geluid. Nodig: Cloudflare TURN-sleutel als omgevingsvariabele op de iMac. Op iOS alleen met de app open.
4. **JavaScript bundelen:** pas aan het eind.
5. **Niet getest of gezien:** `pages.js`, `look.js`, `menu.js`, `neo.js`, `ui27.js`, `chatfix.js`, `push.js`, `mat_db.js`, `mat.pb.js` in deze ronde (Beverbende is getest met nagebouwde stukken daarvan). De spelmodus is alleen via zijn opmaak getest. Een echte iPhone en je echte PocketBase zijn niet gebruikt.
