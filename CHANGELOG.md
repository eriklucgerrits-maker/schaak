# HEEO_v0.9.26 - changelog (26 december 2026)

## Nieuw spel: Murdoku
- **Het spel.** Er is iemand vermoord en jij zet alle verdachten op de plattegrond. In elke rij en kolom van het hele raster staat precies een persoon (de verdachten en het slachtoffer samen). Alle aanwijzingen zijn waar. Zodra alle verdachten staan blijft er precies een vakje over: daar ligt het slachtoffer. De dader is de enige verdachte in dezelfde kamer.
- **Zeven plattegronden met eigen kamers en meubels**, in de stijl van je voorbeeld: het appartement en het chalet (6 x 6), het kantoor, het restaurant en de boerderij (7 x 7), het landhuis (met tuin, woonkamer, keuken, garage, lounge, hal en eetkamer) en het museum (8 x 8). Elke kamer heeft een eigen vloer (hout, tegels, gras, steen, tapijt, marmer, hooi, kasseien), meubels met details (planten, kasten, fornuis, bank, bed, kleden, vijver, auto, piano, standbeelden, vitrines), muren, deuren en een naamlabel.
- **Vier niveaus:** Makkelijk (6 x 6, 5 verdachten), Gemiddeld (7 x 7), Moeilijk (8 x 8) en Expert (8 x 8, weinig aanwijzingen). 68 puzzels. Elke puzzel heeft **precies een oplossing** en is zonder gokken op te lossen. Bij Expert heb je soms een als-dan-redenering nodig (ook dat is logica).
- **Negen soorten aanwijzingen:** in een kamer, niet in een kamer, op een meubel (stoel, bank, bed, kleed, bankje), naast een meubel, niet naast een meubel, zelfde kamer, niet dezelfde kamer, hoger op de plattegrond dan, verder naar links dan. Er is geen aanwijzing "naast een persoon": in elke rij en kolom staat een persoon, dus twee personen staan nooit naast elkaar.
- **Alles is geanimeerd, zodat je ziet wat er gebeurt:**
  - de plattegrond bouwt zich op (kamers verschijnen, muren worden getekend, meubels poppen op);
  - een verdachte valt op zijn vakje met een lichtflits; zijn rij en kolom lichten op in zijn kleur en alle vakjes die daardoor vervallen krijgen een kruisje dat uitwaaiert vanaf zijn vakje;
  - een aanwijzing wordt groen als hij klopt en rood als hij niet klopt; tik op een aanwijzing en de kamer of het meubel waar hij over gaat licht op en de verdachte springt op;
  - zodra alle verdachten staan verschijnt er een vraagteken op het laatste vakje (waar het slachtoffer zou liggen);
  - bij de oplossing valt het licht uit, het slachtoffer valt neer, de kamer kleurt rood, een rode lijn wijst de dader aan en er komt een stempel DADER.
  - Dagelijks leven in huis: planten wiegen, de tv speelt muziek, het water in de vijver rimpelt, de vitrines glinsteren.
- **Hulpmiddelen:** Kruisje (zet een kruisje voor de gekozen verdachte), Wis, Terug, Hint (30 seconden straf, zet de verdachte met de minste mogelijkheden goed) en Hulp (stippen laten zien waar de gekozen verdachte nog kan staan). Een knop Uitleg toont de regels.
- Bewaren en hervatten, tijd en ranglijst (lager is beter), net als Sudoku en Wordoku. De beheerder kan Murdoku aan- en uitzetten.
- **Home** heeft nu 13 tegels in vier rijen van vier, met de laatste in het midden.

## Opgelost (stond nog niet goed in je snapshot)
- `js/solo-ui.js` en `js/admin.js` kenden Wordoku en de nieuwe spellen nog niet (tijdnotatie in de ranglijst, de schakelaars in het beheer). Dat staat nu in beide bestanden.

## Technisch
- Nieuw: `js/murdoku-logic.js` (de regels, ook gebruikt door de puzzelmaker), `js/murdoku-data.js` (plattegronden en puzzels), `js/murdoku-art.js` (het tekenwerk) en `js/murdoku-ui.js` (het spel), `css/murdoku.css`.
- Aangepast: `index.html`, `sw.js`, `pages.js`, `games-ui.js`, `solo-ui.js`, `saves.js`, `admin.js`, `i18n-0.9k.js`, `version.js`, `history-0.9m.js`, `css/more.css`. Server: `mat_lib.js` (Murdoku als alleen-spel met ranglijst en instelling). **PocketBase herstarten na het kopieren van `mat_lib.js`.**
- De puzzels zijn gemaakt met een puzzelmaker en daarna onafhankelijk nagerekend in een andere taal (alle manieren om de personen te plaatsen worden doorlopen): elke puzzel heeft precies een oplossing, met de juiste dader.

## Getest
- Echte app uit je snapshot in een nagebootste iPhone tegen de echte `mat_lib.js`: 39 controles op het spel (plaatsen, blokkades, rij- en kolomlicht, kruisjes, aanwijzingen, hulp, hint, terug, de onthulling, bewaren en hervatten), 39 op niveaus, schermformaten, Engels, uitleg, Home en negen puzzels helemaal via het scherm opgelost, 15 regressiecontroles (Week, beheer, Wordoku, Sudoku, Vier op een rij, Zeeslag) en 9 op de server.
- **Niet getest:** een echte iPhone, hoe vloeiend de animaties op jouw toestel lopen, en je echte PocketBase.
