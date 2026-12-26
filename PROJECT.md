# HEEO - PROJECT.md (versie 0.9.24, 26 december 2026)

## Wat is HEEO
Een familie-app: spellen (schaken, dammen, backgammon, Beverbende, Vier op een rij, Boter-kaas-en-eieren, Zeeslag, Sudoku, Wordoku, Tetris, Snake, Patience), chat en de pagina Week (weekmenu, boodschappen, taken) voor Erik, Eva, Oscar en Hanna. App op GitHub Pages, server op een PocketBase op de iMac (map `pb_hooks`).

## Werkwijze met Copilot
1. **Inpakken:** open `HEEO_bundel.html` in Edge, onderdeel 1, kies de hoofdmap van de app. Upload de 2 tot 5 `HEEO_snapshot_*.txt` in Copilot (nooit meer 20 losse bestanden).
2. **Copilot bouwt en test** en geeft een `HEEO_update_<versie>.txt` terug met alleen wat veranderd is.
3. **Update toepassen:** onderdeel 2 van `HEEO_bundel.html`, kies dezelfde map als bij het inpakken. Van elk vervangen bestand wordt een kopie bewaard in `_heeo_backup`.
4. **Versienummer ophogen:** onderdeel 3 (index.html, sw.js en js/version.js in een keer). Zonder nieuw versienummer blijft de app de oude bestanden tonen.
5. Sluit HEEO twee keer; onder het menu staat de nieuwe versie.
- Copilot kan geen mappen op OneDrive lezen of schrijven; alleen losse bestanden in het gesprek. Daarom de snapshots.
- Bij elke oplevering: versienaam (HEEO_vX.Y.Z), korte changelog, bijgewerkte PROJECT.md, en vermelden welke bestanden echt als download beschikbaar zijn. Er wordt verder gebouwd op de laatst geuploade versie.

## Waar staat wat (gezien in de snapshots van 26 december 06:50)
- **Hoofdmap van de app:** `index.html`, `sw.js`, `config.js`, `server.json` (adres van de tunnel naar de iMac), `manifest.webmanifest`, `js/` (66 bestanden), `css/` (15), `img/` (achtergronden, kaarten), `icons/`.
- **`Mat_bestanden/`:** de serverbestanden voor de iMac (`pb_hooks`): `mat_lib.js`, `mat_db.js`, `mat_push.js`, `mat_push.pb.js`, `mat.pb.js`, `webpush.js`, `games.js`, `referee.js`, `rules.js`. Deze horen bij de iMac, niet bij de app zelf. Na een wijziging PocketBase herstarten. `games.js`, `referee.js` en `rules.js` staan ook in `js/` van de app en moeten identiek zijn aan die op de iMac.
- De snapshot van de app is nu een enkele kopie (de oude submap `schaak-main/` is weg).
- Verder in de hoofdmap: `ccs/neo.css` (een verkeerd gespelde map, niet gebruikt door index.html en afwijkend van `css/neo.css`), `docs/`, `tools/` (oude testscripts) en `diagnose*.html`. Oude kopieen met een nummer in de naam (zoals `pages 22.js`) zijn OneDrive-duplicaten en worden bij het inpakken overgeslagen.

## Spellen
- **Samen of tegen de computer:** `chess`, `checkers`, `backgammon` (3 niveaus), `beverbende` (geheim), `connect4`, `tictactoe`, `battleship` (geheim). **Alleen:** `sudoku`, `wordoku`, `tetris`, `snake`, `solitaire`.
- Regels en computer staan in `games.js` (ES5, draait op de server en in de app). Open spellen (Vier op een rij, Boter-kaas-en-eieren): de telefoon rekent de computerzet uit en dient hem in met `cpu: true`. Geheime spellen (Beverbende, Zeeslag): de server speelt de computer en `maskGames` in `mat_lib.js` geeft elke speler alleen zijn eigen zicht terug (`secretOf` kiest per speltype).
- Een nieuw spel toevoegen: (1) regels en `KINDS`-regel in `games.js`, (2) type in `MULTI` of `SOLO` en in `DEFAULT_SETTINGS.games` in `mat_lib.js`, (3) naam in `GAMES` in `mat_push.js`, (4) scherm als `MAT.boardGames.routes.<type>`, (5) tegel in `pages.js` en `games-ui.js`, (6) teksten, (7) `index.html` en `sw.js`.
- Het moeilijkheidsniveau (1 tot 3) van de computer heet bij Dammen en de nieuwe spellen "Pion, Paard, Loper" (zelfde namen als schaken).
- Wordoku: de woordenlijst staat bovenin `js/wordoku-ui.js` (negen verschillende letters, met thema); een woord dat niet voldoet wordt overgeslagen.

## Week (sinds 0.9.19, pagina sinds 0.9.22)
- Routes `#/week`, `#/week/menu`, `#/week/boodschappen`, `#/week/taken`, `#/week/terug`. De oude adressen `#/gezin/...` sturen door.
- Alleen voor gezinsleden: de server (acties `fam_*`) weigert alles voor anderen; de app verbergt de tab (helemaal rechts in het menu) en de pagina.
- Wie het menu invult en wie erbij hoort stel je in via de drie puntjes op de pagina Week (alleen beheerders): Gezinsleden.
- De week loopt van zondag tot en met zaterdag (Nederlandse tijd). Afgestreepte boodschappen en afgeronde taken gaan na de week vanzelf naar Terugblik.
- Meldingen (0.9.21): een taak gekregen, en zondag 08:00 de boodschappen; schakelaar "Gezin" bij de meldingen.
- De tab Week wordt door `js/fam.js` in de bestaande onderste balk gezet (`menu.js` kent hem niet). Voorstel: dit later in `menu.js` zelf doen.

## Chat (sinds 0.9.23)
- De zoekfunctie in een gesprek staat uit: `var SEARCH_ON = false;` bovenaan `js/chat.js`. Op `true` zetten brengt de knop en het menu-item terug.
- De kop van een gesprek is een raster: terugknop links, ovaal in het midden, rechts een vlak van dezelfde breedte (of "Naar partij").

## Stijlregels om botsingen te voorkomen
- `css/fam.css` mag geen klassenamen gebruiken die ook in `css/family.css` of andere stijlbladen als losstaande regel staan (zo ging het mis met `.fh-tile` in 0.9.20 tot 0.9.22). Nieuwe klassen krijgen het voorvoegsel `wk-` (Week) of `fm-` (gezinslijsten).

## Openstaande punten
1. Echte iPhone-test van de vier nieuwe spellen (vooral het plaatsen en schieten bij Zeeslag), Week, de chatkop en het menu met vier tabs.
2. Opruimen van `ccs/` (verkeerd gespelde map) en de oude testscripts in `tools/`.
3. Agenda (de drie `.ics`-bestanden nodig), bellen en videobellen (Cloudflare TURN-sleutel nodig), JavaScript bundelen (aan het eind).
4. Avatars in Dag-modus: het icoontje van Toon (donkere cirkel, donkere letter) is slecht leesbaar (stond er al).
5. Zeeslag: bij een partij tegen een mens wordt de beurt-melding pas gestuurd als beide spelers klaar zijn met plaatsen; een melding "je tegenstander heeft zijn schepen geplaatst" bestaat (nog) niet.
6. Niet getest: een echte iPhone en je echte PocketBase (mat_db.js is nagebootst).
