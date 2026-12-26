# \# HEEO - PROJECT.md (versie 0.9.25, 26 december 2026)

# 

# \## Wat is HEEO

# Een familie-app: spellen (schaken, dammen, backgammon, Beverbende, Vier op een rij, Boter-kaas-en-eieren, Zeeslag, Sudoku, Wordoku, Tetris, Snake, Patience), chat en de pagina Week (weekmenu, boodschappen, taken) voor Erik, Eva, Oscar en Hanna. App op GitHub Pages, server op een PocketBase op de iMac (map `pb\_hooks`).

# 

# \## Werkwijze met Copilot

# 1\. \*\*Inpakken:\*\* open `HEEO\_bundel.html` in Edge, onderdeel 1, kies de hoofdmap van de app. Upload de 2 tot 5 `HEEO\_snapshot\_\*.txt` in Copilot (nooit meer 20 losse bestanden).

# 2\. \*\*Copilot bouwt en test\*\* en geeft een `HEEO\_update\_<versie>.txt` terug met alleen wat veranderd is.

# 3\. \*\*Update toepassen:\*\* onderdeel 2 van `HEEO\_bundel.html`, kies dezelfde map als bij het inpakken. Van elk vervangen bestand wordt een kopie bewaard in `\_heeo\_backup`.

# 4\. \*\*Versienummer ophogen:\*\* onderdeel 3 (index.html, sw.js en js/version.js in een keer). Zonder nieuw versienummer blijft de app de oude bestanden tonen.

# 5\. Sluit HEEO twee keer; onder het menu staat de nieuwe versie.

# \- Copilot kan geen mappen op OneDrive lezen of schrijven; alleen losse bestanden in het gesprek. Daarom de snapshots.

# \- Bij elke oplevering: versienaam (HEEO\_vX.Y.Z), korte changelog, bijgewerkte PROJECT.md, en vermelden welke bestanden echt als download beschikbaar zijn. Er wordt verder gebouwd op de laatst geuploade versie.

# 

# \## Waar staat wat (gezien in de snapshots van 26 december 06:50)

# \- \*\*Hoofdmap van de app:\*\* `index.html`, `sw.js`, `config.js`, `server.json` (adres van de tunnel naar de iMac), `manifest.webmanifest`, `js/` (66 bestanden), `css/` (15), `img/` (achtergronden, kaarten), `icons/`.

# \- \*\*`Mat\_bestanden/`:\*\* de serverbestanden voor de iMac (`pb\_hooks`): `mat\_lib.js`, `mat\_db.js`, `mat\_push.js`, `mat\_push.pb.js`, `mat.pb.js`, `webpush.js`, `games.js`, `referee.js`, `rules.js`. Deze horen bij de iMac, niet bij de app zelf. Na een wijziging PocketBase herstarten. `games.js`, `referee.js` en `rules.js` staan ook in `js/` van de app en moeten identiek zijn aan die op de iMac.

# \- De snapshot van de app is nu een enkele kopie (de oude submap `schaak-main/` is weg).

# \- Verder in de hoofdmap: `ccs/neo.css` (een verkeerd gespelde map, niet gebruikt door index.html en afwijkend van `css/neo.css`), `docs/`, `tools/` (oude testscripts) en `diagnose\*.html`. Oude kopieen met een nummer in de naam (zoals `pages 22.js`) zijn OneDrive-duplicaten en worden bij het inpakken overgeslagen.

# 

# \## Spellen

# \- \*\*Samen of tegen de computer:\*\* `chess`, `checkers`, `backgammon` (3 niveaus), `beverbende` (geheim), `connect4`, `tictactoe`, `battleship` (geheim). \*\*Alleen:\*\* `sudoku`, `wordoku`, `tetris`, `snake`, `solitaire`.

# \- Regels en computer staan in `games.js` (ES5, draait op de server en in de app). Open spellen (Vier op een rij, Boter-kaas-en-eieren): de telefoon rekent de computerzet uit en dient hem in met `cpu: true`. Geheime spellen (Beverbende, Zeeslag): de server speelt de computer en `maskGames` in `mat\_lib.js` geeft elke speler alleen zijn eigen zicht terug (`secretOf` kiest per speltype).

# \- Een nieuw spel toevoegen: (1) regels en `KINDS`-regel in `games.js`, (2) type in `MULTI` of `SOLO` en in `DEFAULT\_SETTINGS.games` in `mat\_lib.js`, (3) naam in `GAMES` in `mat\_push.js`, (4) scherm als `MAT.boardGames.routes.<type>`, (5) tegel in `pages.js` en `games-ui.js`, (6) teksten, (7) `index.html` en `sw.js`.

# \- Het moeilijkheidsniveau (1 tot 3) van de computer heet bij Dammen en de nieuwe spellen "Pion, Paard, Loper" (zelfde namen als schaken).

# \- Wordoku: de woordenlijst staat bovenin `js/wordoku-ui.js` (negen verschillende letters, met thema); een woord dat niet voldoet wordt overgeslagen.

# 

# \## Week (sinds 0.9.25: een rustig scherm)

# \- \*\*Startpagina `#/week`:\*\* de week in zeven rijen (zondag t/m zaterdag), veegbaar naar andere weken, de klusjes van de kinderen en drie knoppen onderaan. Geen tabs. De pagina past zonder scrollen op een iPhone, ook op een SE (hoogte onder 760 pt krijgt compactere regels, zie `@media (max-height:760px)` in `css/fam.css`).

# \- \*\*Subpagina's:\*\* `#/week/boodschappen`, `#/week/taken`, `#/week/menu` (de ideeen en stemmen) en `#/week/terug` (terugblik) bestaan nog en hebben een knop "Week". De oude adressen `#/gezin/...` sturen door.

# \- Alleen voor gezinsleden: de server (acties `fam\_\*`) weigert alles voor anderen; de app verbergt de tab (rechts in het menu) en de pagina.

# \- Wie het menu invult en wie erbij hoort stel je in via de drie puntjes op de pagina Week (beheerders): Gezinsleden.

# \- De week loopt van zondag tot en met zaterdag (Nederlandse tijd).

# \- Meldingen: een taak gekregen, en zondag 08:00 de boodschappen; schakelaar "Gezin" bij de meldingen.

# 

# \### Klusjes en punten (0.9.25)

# \- Document `chores` op de server: `cfg` (klusjes met id, naam en keer per week; wie meedoet; punten per keer; bonus), `weeks\[<zondag>]\[<kind>]\[<klus>]` = aantal keer gedaan, `pts`, `streak`, `best`, `closed`.

# \- Standaard: Oscar en Hanna (op naam, alleen als ze gezinslid zijn), kattenbak 1x, afwasmachine 1x, tafeldekken 2x, 1 punt per keer, 5 bonuspunten voor een volledige week.

# \- Acties: `fam\_chore` (kid, id, n = +1 of -1) en `fam\_chores\_set` (ouders: items, kids, pts, bonus). Een kind mag alleen zijn eigen klussen afvinken; een menu-invuller of beheerder mag het voor een kind doen.

# \- Een week wordt afgerond bij het eerstvolgende `fam\_get` na de zondag: wie alles deed krijgt streak +1 en de bonus, wie iets miste begint opnieuw.

# \- Aanpassen: het icoon naast "Klusjes" op de startpagina (alleen voor de invullers van het menu).

# 

# \## Chat (sinds 0.9.23)

# \- De zoekfunctie in een gesprek staat uit: `var SEARCH\_ON = false;` bovenaan `js/chat.js`. Op `true` zetten brengt de knop en het menu-item terug.

# \- De kop van een gesprek is een raster: terugknop links, ovaal in het midden, rechts een vlak van dezelfde breedte (of "Naar partij").

# 

# \## Stijlregels om botsingen te voorkomen

# \- `css/fam.css` mag geen klassenamen gebruiken die ook in `css/family.css` of andere stijlbladen als losstaande regel staan (zo ging het mis met `.fh-tile` in 0.9.20 tot 0.9.22). Nieuwe klassen krijgen het voorvoegsel `wk-` (Week) of `fm-` (gezinslijsten).

# 

# \## Openstaande punten

# 1\. Echte iPhone-test van de vier nieuwe spellen (vooral het plaatsen en schieten bij Zeeslag), Week, de chatkop en het menu met vier tabs.

# 2\. Opruimen van `ccs/` (verkeerd gespelde map) en de oude testscripts in `tools/`.

# 3\. Agenda (de drie `.ics`-bestanden nodig), bellen en videobellen (Cloudflare TURN-sleutel nodig), JavaScript bundelen (aan het eind).

# 4\. Avatars in Dag-modus: het icoontje van Toon (donkere cirkel, donkere letter) is slecht leesbaar (stond er al).

# 5\. Zeeslag: bij een partij tegen een mens wordt de beurt-melding pas gestuurd als beide spelers klaar zijn met plaatsen; een melding "je tegenstander heeft zijn schepen geplaatst" bestaat (nog) niet.

# 6\. Niet getest: een echte iPhone en je echte PocketBase (mat\_db.js is nagebootst).

# 

