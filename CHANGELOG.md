# HEEO_v0.9.28 - changelog (26 december 2026)

## Week
- **Vegen tussen weken werkt nu overal op de pagina**, niet alleen op het menu. De inhoud schuift met je vinger mee en springt terug als je niet ver genoeg veegt. Naast de pijltjes dus ook gewoon naar links of rechts vegen.
- **Activiteiten met een tijd:** van-tot of hele dag. Op de kaart staat de tijd onder de titel.
- **Terugkerende activiteiten**, bijvoorbeeld hockey training op dinsdag en donderdag: elke dag, elke week op de dagen die je kiest, om de week, of elke maand. Oneindig of tot een datum. De herhaling staat in woorden in de lijst ("Elke dinsdag en donderdag tot 31 mrt 2027") en een klein herhaal-icoon op de kaart.
- **Wijzigen:** het potlood bij een activiteit. Bij een herhalende activiteit kies je "Alle keren" of "Alleen deze keer" (bijvoorbeeld een wedstrijd op een andere tijd). Verwijderen vraagt bij een reeks "Alleen deze keer" of "Hele reeks".
- **Tik op Activiteiten** voor een popup met alle aankomende activiteiten per dag, waar je doorheen kunt scrollen (eerst 60, daarna "Toon meer").
- **Alleen je eigen activiteiten** kun je wijzigen en verwijderen; Erik kan alle activiteiten wijzigen en verwijderen.
- **CSV importeren (alleen Erik):** in het puntjesmenu rechtsboven. Je ziet eerst wat er gevonden is en welke regels niet kloppen, dan importeer je. Kolommen: datum, titel, van, tot, hele dag, herhaling, dagen, einddatum. Hetzelfde bestand twee keer inlezen voegt niets dubbel toe.
- **Menu doorstrepen:** Erik tikt op een gerecht dat geweest is en het wordt doorgestreept voor iedereen. Tik nog een keer om het terug te zetten.

## Home
- **Maximaal 11 spellen** en als twaalfde vakje **Meer** (drie puntjes) met een popup met alle spellen. Een spel kiezen in die popup sluit de popup en opent het spel.

## Opgelost onderweg
- Een popup die je met Sluiten sloot bleef intern als geopend staan, waardoor een nieuw formulier later onterecht terug naar die popup ging. Nu wordt dat bijgehouden bij het sluiten.
- Op een kleine iPhone werd "Boodschappen" afgekort; de drie knoppen staan nu onder elkaar met het icoon erboven.

## Technisch
- Server `mat_lib.js`: actie `fam_act_add` uitgebreid (tijd, herhaling), nieuw `fam_act_edit`, `fam_act_del` met `scope`, `fam_act_import`, `fam_menu_gone`; opruimen van afgelopen reeksen. Oude activiteiten (zonder tijd of herhaling) werken ongewijzigd: ze zijn een hele dag zonder herhaling. **PocketBase herstarten na het kopieren van `mat_lib.js`.**
- App: `js/fam.js`, `js/pages.js` (Home), `css/fam.css`, `css/more.css`, `js/i18n-0.9k.js`, `index.html`, `sw.js`, `js/version.js`, `js/history-0.9m.js`.

## Getest
- Echte app uit je snapshot en de echte `mat_lib.js` in een nagebootste iPhone: 57 controles op de server en ruim 200 in de browser. Het vegen is getest met echte aanraakgebeurtenissen. De herhalingsregels zijn in 400 willekeurige reeksen vergeleken met een onafhankelijke berekening. De CSV-lezer is getest op puntkomma, komma, tab, aanhalingstekens, BOM, Windows-1252, foute regels en meer dan 300 regels.
- **Niet getest:** een echte iPhone (vooral hoe het vegen en de datum- en tijdkiezers aanvoelen) en je echte PocketBase (mat_db.js is nagebootst).
