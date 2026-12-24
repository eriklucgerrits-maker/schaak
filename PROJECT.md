# HEEO - PROJECT.md

**Versie:** HEEO_v0.9.9 (24 december 2026)
**Wat het is:** HEEO ("van ons") is een app voor het gezin: schaken, dammen, backgammon, vier solospelletjes, chat, groepschat en meldingen. Geen competitie: geen rating, geen ranglijst.
**Taal:** Nederlands als standaard, Engels als tweede taal (teksten in de i18n-bestanden).

## Hoe het in elkaar zit
- **App (GitHub Pages):** index.html laadt alle bestanden in `js/` en `css/`. Elk bestand heeft `?v=<versie>` achter de naam; bij elke release gaat dat nummer omhoog.
- **Server (iMac):** PocketBase met `pb_hooks`: `mat.pb.js` (de route), `mat_lib.js` (alle logica), `mat_db.js` (opslag), `mat_push.js` en `mat_push.pb.js` (meldingen), `referee.js`, `rules.js`, `games.js`, `webpush.js`.
- **Verbinding:** Cloudflare Tunnel van de iMac naar buiten. Meldingen worden met `curl` verstuurd.
- **Service worker (`sw.js`):** vanaf 0.9.9 komen bestanden met `?v=` uit de cache (direct en offline); `index.html`, `config.js` en `server.json` gaan netwerk-eerst.

## Bij elke release verhogen (alle vier)
1. `?v=` in `index.html`, 2. `CACHE` en de lijst in `sw.js`, 3. `js/version.js`, 4. een regel in de geschiedenis (`history-0.9c.js`, bij een volgende release een nieuw bestand of deze aanvullen).
Op de iMac: `mat_lib.js` vervangen en PocketBase herstarten. In `diagnose.html` de versie (`var V`) aanpassen.

## Deze oplevering (0.9.9)
**Downloads voor GitHub** (map `js/`, `css/` of hoofdmap zoals aangegeven):
- hoofdmap: `index.html`, `sw.js`, `manifest.webmanifest`
- `css/`: `family.css` (nieuw)
- `js/`: `pages.js`, `chat.js`, `neo.js`, `menu.js`, `admin.js`, `solo-ui.js`, `store-pb.js`, `store.js`, `version.js`, `history-0.9c.js` (nieuw), `i18n-base.js` (nieuw), `i18n-0.9f.js` (nieuw)

**Download voor de iMac** (`pb_hooks`): `mat_lib.js`

**Mag van GitHub af** (wordt niet meer geladen): `i18n.js`, `i18n-0.7.js`, `i18n-0.8.js`, `i18n-0.9.js`, `i18n-0.9b.js`, `i18n-0.9c.js`, `i18n-0.9d.js`, `i18n-0.9e.js` (alles zit nu in `i18n-base.js`).

### Changelog 0.9.9
- Inloggen: kies je naam (met profielfoto) en tik je code op hetzelfde scherm. Tagline "van ons". De laatste speler op dit toestel staat al gekozen.
- Foto's op het inlogscherm: nieuwe openbare serveractie `avatars_public` (alleen kleine foto's, geen geblokkeerde spelers).
- Geen rating of ranglijst meer: weg uit de app, de server houdt het niet meer bij, solo-ranglijst is "Jouw records".
- Home is een gezinsoverzicht: het gezin (wie is online), "Voor jou" (uitdagingen en partijen waar jij aan zet bent), laatste chats, lopende spellen, "Speel iets" (raster in plaats van een schuifrij) en net gespeeld. Agenda volgt later.
- Home en de zettenlijst bij het schaken haperen niet meer: blokken worden alleen vervangen als de inhoud echt anders is.
- Profiel opnieuw ingedeeld: tik op je foto om hem te wijzigen; Uiterlijk, Schaken en spellen, Meldingen, Over HEEO, Uitloggen.
- Alle teksten in een bestand (`i18n-base.js`) plus een klein bestand met de nieuwe teksten.
- Service worker: vaste bestanden uit de cache (snelle start, werkt offline).

## Afspraken
- Bouw voort op de laatst geuploade versie van de bestanden; herstel nooit uit geheugen.
- Server-bestanden zijn ES5 (geen pijlfuncties, let/const, sjablonen) en bevatten alleen ASCII (speciale tekens als `\u`-code).
- Geen competitie: geen punten, rating of ranglijsten tussen gezinsleden.
- Agenda-links (iCloud) komen nooit in de code op GitHub; ze horen in een beheerscherm op de iMac.
- Elke oplevering: een duidelijke versienaam, een korte changelog, deze PROJECT.md, en welke bestanden echt als download beschikbaar zijn.

## Openstaande punten
1. **Agenda:** eigen pagina, de drie iCloud-agenda's via de iMac ophalen. Nodig: de drie `.ics`-bestanden als voorbeeld.
2. **Bellen en videobellen (fase 2 en 3):** eerst 1-op-1 alleen geluid. Nodig: Cloudflare TURN-sleutel als omgevingsvariabele op de iMac. Beperking op iOS: alleen met de app open.
3. **JavaScript bundelen:** pas aan het eind, als er weinig meer verandert (zie advies in de chat).
4. **Niet door mij gezien of getest:** `solo-logic.js`, `media.js`, `engine-lite.js`, `demo-seed.js`, `history.js`, `config.js`, `app.js`, `board2d.js`; `ui27.js` en `pull-refresh.js` heb ik alleen als tekst gelezen. De demo-modus (zonder server) en de solospellen zelf zijn niet getest.
5. **Een echte iPhone:** alles is getest in Chromium met de echte app en de echte serverbestanden op een nagebootste database, niet op een iPhone en niet op je echte PocketBase.
