# HEEO_v0.9.27 - changelog (26 december 2026)

## Week: alles vanaf een scherm, veel eenvoudiger
- **Geen tabs of aparte pagina's meer.** Boodschappen, Taken en Ideeen openen als popup op de pagina Week.
- **Boodschappen:** een eenvoudige lijst met alleen wat jullie zelf toevoegen, niet per week. Tik op het rondje om door te strepen: het gaat naar Geschiedenis (uitklapbaar, terugzetten kan).
- **Taken:** dezelfde eenvoudige lijst, nieuwste bovenaan, met voor wie, van wie en de datum van invoer. Je kunt filteren op je eigen naam (of die van een ander). Afgerond gaat naar Geschiedenis.
- **Ideeen:** een gewone lijst (niet per week) die je kunt doorstrepen als afgehandeld; daarna staat het in Geschiedenis. De stemmen en duimpjes zijn weg.
- **Menu van de week:** alleen de gerechten die er die week op staan, als compact balkje. Geen dagen, geen datums en geen "eet je mee" meer.
- **Erik (en de andere invullers) hebben een plusknop** om het menu te maken. Alles wat je ooit hebt getypt of wat op eerdere menu's stond komt in een lijst die zichzelf aanvult: je vinkt aan welke gerechten je die week wilt. Nieuwe gerechten worden bewaard voor de volgende keer; een gerecht kun je uit de lijst halen.
- **Activiteiten:** een plusknop voor iedereen om een activiteit voor die week te maken, bijvoorbeeld "25 dec: Kerstdiner met familie Gerrits" en "26 dec: Kerstdiner met familie Jacobse". Alleen de dagen met een activiteit worden getoond, zodat alles compact blijft. Wie hem maakte (en Erik) kan hem verwijderen.
- **Hanna en Oscar:** tik op hun naam voor een popup met hun streak, punten, hoe vaak ze 100% haalden en de weken waarin dat gelukt is.
- Het blokje Week op Home toont nu de gerechten van deze week.
- De oude adressen uit meldingen (`#/week/taken`, `#/week/boodschappen`, `#/gezin/...`) openen de juiste popup.

## Murdoku stoppen
- In het spel staat naast Uitleg een knop **Stoppen**. Na een bevestiging ("Spel beeindigen", net als bij de andere spellen) is het spel afgebroken, is de bewaarde stand gewist en sta je weer op het startscherm.

## Technisch
- Server `mat_lib.js`: nieuw `acts`, `menu.lib`/`weeks[].list`, `chores.hist`; acties `fam_menu_week`, `fam_menu_lib_del`, `fam_act_add`, `fam_act_del`, `fam_idea_done`. Afgestreepte boodschappen, taken en ideeen blijven als geschiedenis staan (de laatste 40) in plaats van per week gearchiveerd te worden. Bestaande gegevens blijven bruikbaar: oude weken (gerechten per dag) worden vanzelf een lijst en de gerechtenlijst wordt eenmalig daaruit aangevuld. **PocketBase herstarten na het kopieren van `mat_lib.js`.**
- App: `js/fam.js` is helemaal opnieuw geschreven (50 KB in plaats van 100 KB), `css/fam.css`, `js/i18n-0.9k.js`, `js/murdoku-ui.js`, `css/murdoku.css`, `index.html`, `sw.js`, `js/version.js`, `js/history-0.9m.js`.
- De oude tabbladen, het slim invullen en de ingredientenlijst zijn weggehaald (ze werden niet meer gebruikt).

## Getest
- Echte app uit je snapshot en de echte `mat_lib.js` in een nagebootste iPhone: 44 controles op de server, 54 op de Week-pagina (menu, activiteiten, weken, vegen, kinderen, oude adressen), 57 op de popups (boodschappen, taken, ideeen, schermformaten van 320 pt tot iPad), en 25 op Murdoku stoppen en de rest van de app.
- **Niet getest:** een echte iPhone en je echte PocketBase (mat_db.js is nagebootst).
