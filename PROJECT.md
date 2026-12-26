# HEEO - PROJECT.md (versie 0.9.28, 26 december 2026)

## Wat is HEEO
Een familie-app: spellen (schaken, dammen, backgammon, Beverbende, Vier op een rij, Boter-kaas-en-eieren, Zeeslag, Sudoku, Wordoku, Murdoku, Tetris, Snake, Patience), chat en de pagina Week (menu, activiteiten, boodschappen, taken, ideeen en klusjes) voor Erik, Eva, Oscar en Hanna. App op GitHub Pages, server op een PocketBase op de iMac (map `pb_hooks`).

## Werkwijze met Copilot
1. **Inpakken:** open `HEEO_bundel.html` in Edge, onderdeel 1, kies de hoofdmap van de app. Upload de 2 tot 5 `HEEO_snapshot_*.txt` in Copilot.
2. **Copilot bouwt en test** en levert de gewijzigde bestanden terug. Omdat de beveiliging van je computer het schrijven door `HEEO_bundel.html` soms blokkeert, krijg je ze ook als zip met elk bestand als `.txt`. Pak die uit in een gewone lokale map (niet rechtstreeks in OneDrive) en haal `.txt` weg (zie LEESMIJ.txt in de zip).
3. **Versienummer:** `index.html`, `sw.js` en `js/version.js` moeten hetzelfde versienummer hebben (zit in de update). Zonder nieuw versienummer blijft de app de oude bestanden tonen.
4. Sluit HEEO twee keer; onder het menu staat de nieuwe versie.
- Bij elke oplevering: versienaam (HEEO_vX.Y.Z), korte changelog, bijgewerkte PROJECT.md, en vermelden welke bestanden echt als download beschikbaar zijn. Er wordt verder gebouwd op de laatst geuploade versie.
- Plak nooit een .md-bestand via een tekstverwerker of een webpagina: dan komen er losse tekens in (zoals `# \-`).

## Waar staat wat (gezien in de snapshots van 26 december 11:05)
- **Hoofdmap van de app:** `index.html`, `sw.js`, `config.js`, `server.json` (adres van de tunnel naar de iMac), `manifest.webmanifest`, `js/`, `css/`, `img/` (achtergronden, kaarten), `icons/`.
- **`Mat_bestanden/`:** de serverbestanden voor de iMac (`pb_hooks`): `mat_lib.js`, `mat_db.js`, `mat_push.js`, `mat_push.pb.js`, `mat.pb.js`, `webpush.js`, `games.js`, `referee.js`, `rules.js`. Na een wijziging PocketBase herstarten. `games.js`, `referee.js` en `rules.js` staan ook in `js/` van de app en moeten identiek zijn aan die op de iMac.
- De snapshot van de app staat in de submap `schaak-main/` van je werkmap. De paden in een update zijn relatief aan de app-map (waar `index.html` staat).
- Verder in de hoofdmap: `ccs/neo.css` (verkeerd gespelde map, niet gebruikt), `docs/`, `tools/` (oude testscripts), `diagnose*.html`. Oude kopieen met een nummer in de naam zijn OneDrive-duplicaten en worden bij het inpakken overgeslagen.
- `history-0.9k.js` staat in de hoofdmap, maar `index.html` zoekt het in `js/`: verplaats het naar `js/` (anders is de geschiedenis in het scherm Over HEEO onvolledig).

## Spellen
- **Samen of tegen de computer:** `chess`, `checkers`, `backgammon` (3 niveaus), `beverbende` (geheim), `connect4`, `tictactoe`, `battleship` (geheim). **Alleen:** `sudoku`, `wordoku`, `murdoku`, `tetris`, `snake`, `solitaire`.
- Regels en computer van de bordspellen staan in `games.js` (ES5, draait op de server en in de app). Open spellen (Vier op een rij, Boter-kaas-en-eieren): de telefoon rekent de computerzet uit en dient hem in met `cpu: true`. Geheime spellen (Beverbende, Zeeslag): de server speelt de computer en `maskGames` in `mat_lib.js` geeft elke speler alleen zijn eigen zicht terug (`secretOf` kiest per speltype).
- Een nieuw bordspel toevoegen: (1) regels en `KINDS`-regel in `games.js`, (2) type in `MULTI` en in `DEFAULT_SETTINGS.games` in `mat_lib.js`, (3) naam in `GAMES` in `mat_push.js`, (4) scherm als `MAT.boardGames.routes.<type>`, (5) tegel in `pages.js` en `games-ui.js`, (6) teksten, (7) `index.html` en `sw.js`. Een nieuw alleen-spel: (1) type in `SOLO` en `DEFAULT_SETTINGS.games` in `mat_lib.js`, (2) `MAT.solo.register(...)`, (3) de lijsten in `pages.js`, `games-ui.js`, `solo-ui.js`, `saves.js` en `admin.js`, (4) teksten, (5) `index.html` en `sw.js`.
- Home toont **hooguit 12 vakjes**: bij meer dan 12 spellen staan er 11 en is het twaalfde vakje "Meer" (drie puntjes) met een popup met alle spellen (`gameLists`, `gameTile` en `home.games` in `pages.js`). De eerste 11 zijn de eerste in de volgorde van de lijst (bordspellen, dan Sudoku, Wordoku, Murdoku, Tetris); Snake en Patience staan dus onder Meer.
- Het niveau van de computer (1 tot 3) heet Pion, Paard, Loper.
- Wordoku: de woordenlijst staat bovenin `js/wordoku-ui.js` (negen verschillende letters, met thema).

### Murdoku (0.9.26)
- Bestanden: `js/murdoku-logic.js` (regels, ES5, ook in Node gebruikt), `js/murdoku-data.js` (7 plattegronden en 68 puzzels), `js/murdoku-art.js` (avatars, vloeren, meubels, muren), `js/murdoku-ui.js` (het spel) en `css/murdoku.css`.
- Een puzzel: `{ m: plattegrond, n, d: niveau, lv: soort redeneren, ro: gezichten, c: aanwijzingen, sol: vakje per verdachte, v: slachtoffer, k: dader }`. Een plattegrond: `grid` (letter per vakje = kamer), `rooms` (naam nl/en, lidwoord, `pn`/`pe` voorzetsel, vloer), `items` (meubels).
- Regels: in elke rij en kolom precies een persoon (n personen op n x n), geblokkeerde meubels zijn leeg, "naast" is alleen boven/onder/links/rechts binnen een kamer, het slachtoffer ligt op het laatste vakje en de dader is de enige verdachte in zijn kamer. Er is dus geen aanwijzing "naast een persoon": die kan nooit waar zijn.
- **Puzzels bijmaken of een plattegrond veranderen:** de puzzelmaker (`murdoku_gen.js`) en de plattegronden (`maps.js`) staan in de werkmap van Copilot en zijn niet meegeleverd. Vraag om nieuwe puzzels of plattegronden: Copilot maakt ze, rekent elke puzzel onafhankelijk na (precies een oplossing) en levert een nieuw `murdoku-data.js`.
- Niveaus: easy en medium zijn eenvoudig te redeneren (lv 1 of 2), hard vraagt combineren (lv 2), expert soms een als-dan-stap (lv 3).
- Animaties zijn CSS (`@keyframes md...`) en staan uit bij `prefers-reduced-motion`.

## Week (sinds 0.9.27: alles vanaf een scherm; 0.9.28 uitgebreid)
- **Startpagina `#/week`:** de week met pijltjes (veeg naar links of rechts voor een andere week, 4 weken terug en 8 vooruit), het **menu** als balkje met alleen de gerechten (geen dagen, datums of "eet je mee"), de **activiteiten** van die week (alleen de dagen waarop iets is), de **klusjes** van de kinderen en drie knoppen: Boodschappen, Taken en Ideeen. Past zonder scrollen op een iPhone, ook op een SE (zie `@media (max-height:760px)` en `(max-width:360px)` in `css/fam.css`). Geen tabs en geen aparte pagina's meer.
- **Menu (alleen de invullers, standaard Erik):** plusknop op de kaart opent een popup met een **gerechtenlijst die zichzelf aanvult**: alles wat ooit op een menu stond of is getypt. Je vinkt aan wat die week op het menu staat en typt nieuwe gerechten (die worden bewaard). Een gerecht uit de lijst halen kan met de prullenbak. Server: `menu.lib` (de lijst, `libInit` zorgt dat oude weken maar een keer worden ingelezen), `menu.weeks[<zondag>].list` (de gerechten van een week), acties `fam_menu_week` en `fam_menu_lib_del`. Oude weken met gerechten per dag worden vanzelf een lijst.
- **Menu doorstrepen (0.9.28):** de invullers (standaard Erik) tikken op een gerecht op de pagina om het door te strepen ("het is geweest"); iedereen ziet het doorgestreept. Server: `menu.weeks[<zondag>].gone` = { <gerechtsleutel>: 1 } (sleutel = kleine letters zonder leestekens, zoals `famKey`), actie `fam_menu_gone`. Bij het opnieuw opslaan van het menu blijft de doorhaling bewaard voor gerechten die blijven. Het blokje op Home toont de gerechten die nog niet geweest zijn.
- **Activiteiten (iedereen maakt ze):** plusknop op de kaart, **tik op de kaart (of het kopje) voor een popup met alle aankomende activiteiten** (per dag, scrollbaar, "Toon meer"). Een activiteit heeft een tekst, een datum, **een tijd (van, tot) of hele dag** en kan **herhalen**: elke n dagen, elke n weken op gekozen dagen (ook om de week), elke n maanden; **oneindig of tot een datum**. Wijzigen (potlood) en verwijderen (prullenbak) kan alleen de maker en de beheerder (Erik); bij een herhalende activiteit kies je **alleen deze keer** of de hele reeks. Document `acts`: `{ id, day, text, by, ts, all, tf, tt, rep: { k: d|w|m, n, dw: [0 = zondag ...], until }, ex: [overgeslagen dagen] }`. Een "alleen deze keer"-wijziging zet de dag in `ex` en maakt een losse activiteit. Acties `fam_act_add`, `fam_act_edit` (scope all of one), `fam_act_del` (scope all of one) en `fam_act_import`. De reeks wordt in de app uitgerekend (`actDays` in `fam.js`, ook beschikbaar als `MAT.fam.days`); maandelijks op de 31e valt in een korte maand op de laatste dag. Afgelopen reeksen en activiteiten ouder dan 12 weken worden vanzelf opgeruimd; een reeks zonder einddatum blijft.
- **CSV importeren (alleen de beheerder):** in het puntjesmenu rechtsboven op de pagina Week. Kolommen (kopregel in elke volgorde): datum, titel, van, tot, hele dag, herhaling, dagen, einddatum; scheidingsteken `;` `,` of tab; UTF-8 en Windows-1252 (Excel) worden gelezen. Zonder kopregel is de volgorde datum, titel, van, tot, herhaling, dagen, einddatum. Het voorbeeld toont wat er gevonden is en welke regels niet te lezen zijn; de server controleert elke regel opnieuw en slaat wat al bestaat over (dus hetzelfde bestand twee keer inlezen mag). Maximaal 300 regels per keer en 400 activiteiten in totaal.
- **Vegen:** een veeg naar links of rechts werkt overal op de pagina (niet bij een open popup, de onderste balk of een invoerveld); de inhoud schuift met je vinger mee. Vanaf 60 pt, of 48 pt als je snel veegt. Technisch: touch-listeners op `document` zolang de pagina open is (`swBind`) en de klasse `wk-swipe` (touch-action pan-y) op `body`.
- **Boodschappen, Taken en Ideeen** zijn een popup met een eenvoudige lijst (niet per week): nieuwste bovenaan, tik op het rondje om door te strepen, dan gaat het naar **Geschiedenis** (de laatste 40, uitklapbaar; terugzetten kan). Boodschappen: alleen wat jullie zelf toevoegen. Taken: voor wie, van wie en de invoerdatum; filter op naam (Jij, Eva, Oscar, Hanna); een taak kan afvinken wie hem krijgt, wie hem maakte of een beheerder. Ideeen: afhandelen met `fam_idea_done` (de stemmen blijven in de gegevens bewaard maar worden niet meer getoond).
- De oude adressen `#/week/boodschappen`, `#/week/taken`, `#/week/ideeen`, `#/week/menu` en `#/gezin/...` openen de bijbehorende popup op de startpagina (voor meldingen).
- Alleen voor gezinsleden: de server (acties `fam_*`) weigert alles voor anderen; de app verbergt de tab (rechts in het menu) en de pagina. Wie het menu invult en wie erbij hoort stel je in via de drie puntjes op de pagina Week (beheerders): Gezinsleden. De week loopt van zondag tot en met zaterdag (Nederlandse tijd).
- Een popup is een `MAT.ui.sheet`; daar kan maar een tegelijk open zijn (een bevestigingsvraag zou hem vervangen), dus verwijderen gaat zonder vraag.

### Klusjes en punten (0.9.25, uitgebreid in 0.9.27)
- Document `chores` op de server: `cfg` (klusjes met id, naam en keer per week; wie meedoet; punten per keer; bonus), `weeks[<zondag>][<kind>][<klus>]` = aantal keer gedaan, `pts`, `streak`, `best`, `closed` en (nieuw) `hist[<kind>]` = per afgeronde week `{ w, n, t, f }` (gehaald, totaal, 1 = 100%).
- Standaard: Oscar en Hanna (op naam, alleen als ze gezinslid zijn), kattenbak 1x, afwasmachine 1x, tafeldekken 2x, 1 punt per keer, 5 bonuspunten voor een volledige week.
- Acties: `fam_chore` (kid, id, n = +1 of -1) en `fam_chores_set` (ouders: items, kids, pts, bonus). Een kind mag alleen zijn eigen klussen afvinken; een menu-invuller of beheerder mag het voor een kind doen.
- Een week wordt afgerond bij het eerstvolgende `fam_get` na de zondag: wie alles deed krijgt streak +1 en de bonus, wie iets miste begint opnieuw. Eerder afgeronde weken krijgen eenmalig een regel in `hist`.
- **Tik op de naam van een kind** voor een popup met streak, punten, hoe vaak 100% en de weken (de weken met alles klaar zijn gemarkeerd).
- Aanpassen: het icoon naast "Klusjes" op de startpagina (alleen voor de invullers van het menu).

## Chat (sinds 0.9.23)
- De zoekfunctie in een gesprek staat uit: `var SEARCH_ON = false;` bovenaan `js/chat.js`. Op `true` zetten brengt de knop en het menu-item terug.
- De kop van een gesprek is een raster: terugknop links, ovaal in het midden, rechts een vlak van dezelfde breedte (of "Naar partij").

## Stijlregels om botsingen te voorkomen
- `css/fam.css` mag geen klassenamen gebruiken die ook in `css/family.css` of andere stijlbladen als losstaande regel staan (zo ging het mis met `.fh-tile`). Nieuwe klassen krijgen een eigen voorvoegsel: `wk-`/`fm-`/`ws-`/`wc-`/`wm-`/`wa-`/`kc-`/`wp-`/`kw-` (Week), `c4-`/`ttt-`/`bs-`/`wd-`/`mg-` (spellen) en `md-` (Murdoku).

## Openstaande punten
1. Echte iPhone-test van de nieuwe Week-pagina (popups, vegen, het menu invullen), Murdoku (vloeiendheid van de animaties) en de nieuwe spellen (vooral Zeeslag).
2. De gerechten op de pagina Week zijn nu knoppen voor de invullers; de eerste keer zie je alleen het tipje in de menupopup dat je kunt doorstrepen. Opruimen van `ccs/` (verkeerd gespelde map) en de oude testscripts in `tools/`, en `history-0.9k.js` naar `js/` verplaatsen.
3. Agenda (de drie `.ics`-bestanden nodig), bellen en videobellen (Cloudflare TURN-sleutel nodig), JavaScript bundelen (aan het eind).
4. Avatars in Dag-modus: het icoontje van Toon (donkere cirkel, donkere letter) is slecht leesbaar (stond er al).
5. Zeeslag: bij een partij tegen een mens wordt de beurt-melding pas gestuurd als beide spelers klaar zijn met plaatsen; een melding "je tegenstander heeft zijn schepen geplaatst" bestaat (nog) niet.
6. Niet getest: een echte iPhone en je echte PocketBase (mat_db.js is nagebootst).
