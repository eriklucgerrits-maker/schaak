# HEEO_v0.9.23 - changelog (25 december 2026)

## Opgelost
- **Speel iets op Home** stond onder elkaar in een kolom in plaats van 4 naast elkaar. Oorzaak: mijn `css/fam.css` (uit 0.9.20) gebruikte dezelfde klassenamen (`.fh-tile`, `.fh-tiles`) als de tegels in `css/family.css` en overschreef die. De oude, niet meer gebruikte regels zijn uit `fam.css` gehaald; Home heeft weer twee rijen van vier (en drie kolommen op een heel smal scherm).
- **Boodschappen:** "Winkelmodus" en "Bewerken" waren maar 22 pt hoog; nu 44 pt (goed aan te tikken).

## Veranderd
- **Chat:** de ovaal met foto en naam staat nu precies in het midden van de kop (terugknop links). Staat er rechts "Naar partij", dan staat de ovaal in het midden van wat er tussen de knoppen overblijft. Een lange naam wordt afgekapt met "...".
- **Chat:** de zoekfunctie is er voorlopig uit (de knop rechtsboven en het item in het infoblad van een persoon of groep). Terugzetten: in `js/chat.js` bovenaan `var SEARCH_ON = false;` op `true` zetten.
- **Menu:** de tab Week staat helemaal rechts (Home, Spellen, Chat, Week). De andere tabs houden hun plek.

## Technisch
- Getest met de echte app uit je snapshot (index.html, core.js, menu.js, pages.js, chat.js en alle stijlbladen) tegen de echte `mat_lib.js`; mat_db.js is nagebootst. Geen wijzigingen aan de server.
- Er is een script dat botsende klassenamen tussen `fam.css`/`chatwa.css` en de andere stijlbladen opspoort (`tools/css_clash.py` in mijn werkmap; niet meegeleverd).
