# HEEO - PROJECT.md

**Versie:** HEEO_v0.9.10 (24 december 2026)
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

## 0.9.10 - wat er in zit
**Download voor de iMac** (`pb_hooks`): `mat_lib.js`, `mat_db.js`
**Download voor GitHub:**
- hoofdmap: `index.html`, `sw.js`
- `css/`: `swipe.css` (nieuw)
- `js/`: `pages.js`, `store-pb.js`, `admin.js`, `version.js`, `swipe.js` (nieuw), `i18n-0.9g.js` (nieuw), `history-0.9d.js` (nieuw)

### Changelog 0.9.10
- **Eigen code:** na het eerste inloggen met een code van de beheerder vraagt HEEO om een eigen code (of "Later"). Bestaande spelers vinden onder Profiel > Account "Code wijzigen". Te makkelijke codes (1111, 1234, 1212, 2580, ...) worden geweigerd. Na een wijziging krijgt de app een verse inlogsleutel.
- **Beheerder:** "Nieuwe code maken" in het spelerblad: een willekeurige code, groot in beeld met Delen en Kopieer. De speler kiest daarna zelf. In de spelerslijst staat of de code eigen of tijdelijk is.
- **Veeg een spel op Home naar links:** opties in dezelfde ruimte (Remise, Opgeven of Beeindigen, afhankelijk van het spel). Helemaal doorvegen = de laatste optie, met 5 seconden om het ongedaan te maken. Verlaat je Home binnen die 5 seconden, dan gaat het meteen door. Nieuwe serveractie `game_end` voor beeindigen tegen de computer (geen verliezer).
- **Home:** het gezin is weggehaald.

## Afspraken
- Bouw voort op de laatst geuploade versie; herstel nooit uit geheugen.
- Server-bestanden zijn ES5 (geen pijlfuncties, let/const, sjablonen) en bevatten alleen ASCII (speciale tekens als `\u`-code).
- Geen competitie: geen punten, rating of ranglijsten tussen gezinsleden.
- Agenda-links (iCloud) komen nooit in de code op GitHub; ze horen in een beheerscherm op de iMac.
- Elke oplevering: duidelijke versienaam, changelog, deze PROJECT.md en welke bestanden echt als download beschikbaar zijn.

## Openstaande punten (in deze volgorde)
1. **Ronde B van het verzoek van 24 december:** meer accentkleuren (plus een eigen kleur), chat-achtergronden (maan, zon, groene weide, winter, zon en strand, woestijn, stad bij nacht, jungle) en een eigen achtergrond voor de hele app, spelmodus (alleen het spel zien) en het meldingenblad netjes uitlijnen. Hiervoor nodig: `app.css`, `ios27.css`, `neo.css`, `chat.css`, `groups.css`, `chess.css`, `games.css`, `family.css`, `theme.js`, `chat.js`, `chatfix.js`, `games-ui.js`, `solo-ui.js`, `solo-ui2.js`, `push.js`, `core.js`, `neo.js`, `menu.js`, `ui27.js`, `pull-refresh.js`, `index.html`, `sw.js`.
2. **Agenda:** eigen pagina met de drie iCloud-agenda's via de iMac. Nodig: de drie `.ics`-bestanden als voorbeeld.
3. **Bellen en videobellen:** eerst 1-op-1 alleen geluid. Nodig: Cloudflare TURN-sleutel als omgevingsvariabele op de iMac. Op iOS alleen met de app open.
4. **JavaScript bundelen:** pas aan het eind.
5. **Niet door mij gezien of getest:** `solo-logic.js`, `media.js`, `engine-lite.js`, `demo-seed.js`, `history.js`, `config.js`, `app.js`, `board2d.js`, `rules.js`, `store.js` (demo). De demo-modus en de solospellen zelf zijn niet getest. Of het vegen samengaat met `pull-refresh.js` is nog niet gezien.
6. **Een echte iPhone:** alles is getest in Chromium met de echte serverbestanden op een nagebootste database en de echte `pages.js`, `swipe.js` en `swipe.css` op nagebouwde basisopmaak. Niet op een iPhone en niet op je echte PocketBase.
