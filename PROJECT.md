# HEEO - PROJECT.md (versie 0.9.23, 25 december 2026)

## Wat is HEEO
Een familie-app: spellen (schaken, dammen, backgammon, Beverbende, Sudoku, Tetris, Snake, Patience), chat en de pagina Week (weekmenu, boodschappen, taken) voor Erik, Eva, Oscar en Hanna. App op GitHub Pages, server op een PocketBase op de iMac (map `pb_hooks`).

## Werkwijze met Copilot
1. **Inpakken:** open `HEEO_bundel.html` in Edge, onderdeel 1, kies de hoofdmap van de app. Upload de 2 tot 5 `HEEO_snapshot_*.txt` in Copilot (nooit meer 20 losse bestanden).
2. **Copilot bouwt en test** en geeft een `HEEO_update_<versie>.txt` terug met alleen wat veranderd is.
3. **Update toepassen:** onderdeel 2 van `HEEO_bundel.html`, kies dezelfde map als bij het inpakken. Van elk vervangen bestand wordt een kopie bewaard in `_heeo_backup`.
4. **Versienummer ophogen:** onderdeel 3 (index.html, sw.js en js/version.js in een keer). Zonder nieuw versienummer blijft de app de oude bestanden tonen.
5. Sluit HEEO twee keer; onder het menu staat de nieuwe versie.
- Copilot kan geen mappen op OneDrive lezen of schrijven; alleen losse bestanden in het gesprek. Daarom de snapshots.
- Bij elke oplevering: versienaam (HEEO_vX.Y.Z), korte changelog, bijgewerkte PROJECT.md, en vermelden welke bestanden echt als download beschikbaar zijn. Er wordt verder gebouwd op de laatst geuploade versie.

## Waar staat wat (gezien in de snapshot van 25 december 21:11)
- **Hoofdmap:** `index.html`, `sw.js`, `config.js`, `server.json` (adres van de tunnel naar de iMac), `manifest.webmanifest`, `js/` (64 bestanden), `css/` (14), `img/` (achtergronden, kaarten), `icons/`.
- **`Mat_bestanden/`:** de serverbestanden voor de iMac (`pb_hooks`): `mat_lib.js`, `mat_db.js`, `mat_push.js`, `mat_push.pb.js`, `mat.pb.js`, `webpush.js`, `games.js`, `referee.js`, `rules.js`. Deze horen bij de iMac, niet bij de app zelf. Na een wijziging PocketBase herstarten.
- **Let op, twee kopieen van de app:** in de hoofdmap staat nog een map `schaak-main/` met een tweede kopie van de app. Die was in de snapshot identiek aan de hoofdmap, behalve de bestanden van 0.9.22 (`fam.js`, `fam.css`, `i18n-0.9j.js`, `history-0.9m.js`), die alleen daar stonden. Updates van Copilot worden daarom voor beide kopieen gemaakt. Zodra je weet welke kopie de echte is (die naar GitHub gaat), kun je de andere weghalen.
- Verder in de hoofdmap: `ccs/neo.css` (een verkeerd gespelde map, niet gebruikt door index.html en afwijkend van `css/neo.css`), `docs/`, `tools/` (oude testscripts) en `diagnose*.html`. Oude kopieen met een nummer in de naam (zoals `pages 22.js`) zijn OneDrive-duplicaten en worden bij het inpakken overgeslagen.

## Week (sinds 0.9.19, pagina sinds 0.9.22)
- Routes `#/week`, `#/week/menu`, `#/week/boodschappen`, `#/week/taken`, `#/week/terug`. De oude adressen `#/gezin/...` sturen door.
- Alleen voor gezinsleden: de server (acties `fam_*`) weigert alles voor anderen; de app verbergt de tab (helemaal rechts in het menu) en de pagina.
- Wie het menu invult en wie erbij hoort stel je in via de drie puntjes op de pagina Week (alleen beheerders): Gezinsleden.
- De week loopt van zondag tot en met zaterdag (Nederlandse tijd). Afgestreepte boodschappen en afgeronde taken gaan na de week vanzelf naar Terugblik.
- Meldingen (0.9.21): een taak gekregen, en zondag 08:00 de boodschappen; schakelaar "Gezin" bij de meldingen.
- De tab Week wordt door `js/fam.js` in de bestaande onderste balk gezet (`menu.js` kent hem niet). Voorstel: dit later in `menu.js` zelf doen.

## Chat (0.9.23)
- De zoekfunctie in een gesprek staat uit: `var SEARCH_ON = false;` bovenaan `js/chat.js`. Op `true` zetten brengt de knop en het menu-item terug.
- De kop van een gesprek is een raster: terugknop links, ovaal in het midden, rechts een vlak van dezelfde breedte (of "Naar partij").

## Stijlregels om botsingen te voorkomen
- `css/fam.css` mag geen klassenamen gebruiken die ook in `css/family.css` of andere stijlbladen als losstaande regel staan (zo ging het mis met `.fh-tile` in 0.9.20 tot 0.9.22). Nieuwe klassen krijgen het voorvoegsel `wk-` (Week) of `fm-` (gezinslijsten).

## Openstaande punten
1. Echte iPhone-test van Week, de nieuwe chatkop en het menu met vier tabs; een week echt gebruik.
2. Welke van de twee app-kopieen is de echte, en opruimen van de andere en van `ccs/`.
3. Agenda (de drie `.ics`-bestanden nodig), bellen en videobellen (Cloudflare TURN-sleutel nodig), JavaScript bundelen (aan het eind).
4. Avatars in Dag-modus: het icoontje van Toon (donkere cirkel, donkere letter) is slecht leesbaar (stond er al).
5. Niet getest: een echte iPhone en je echte PocketBase (mat_db.js is nagebootst).
