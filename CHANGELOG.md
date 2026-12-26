# \# HEEO\_v0.9.25 - changelog (26 december 2026)

# 

# \## Week is veel eenvoudiger

# \- \*\*Een rustig scherm in een oogopslag, zonder scrollen.\*\* Bovenaan de week met pijltjes, daaronder zeven rijen (zondag t/m zaterdag) met alleen de dag en het gerecht, daaronder de klusjes van de kinderen en onderaan drie knoppen: Boodschappen, Taken en Ideeen. Het past op een iPhone van 393 pt en ook op een kleine iPhone SE (667 pt hoog).

# \- \*\*Veeg naar links of rechts\*\* voor de volgende of de vorige week (tot 4 weken terug en 8 weken vooruit). Verticaal scrollen blijft werken; een korte veeg (onder 60 pt) doet niets. Deze week is altijd het beginpunt.

# \- \*\*Gerechten zonder datum.\*\* Een rij is de dag en het gerecht. Wie het menu invult tikt op een dag. Een lege dag zegt "Tik om in te vullen" (Eva en anderen zien "Nog niet bepaald"). Het bolletje rechts is "eet je mee" (vandaag en de dagen erna).

# \- \*\*Suggesties kunnen nog steeds\*\*: onder Ideeen (en in het invulblad van een dag staan de idee-n als keuze).

# \- De vijf tabs en de uitgebreide kaarten zijn weg. Boodschappen, Taken en Ideeen zijn gewoon nog te openen en hebben nu een knop "Week" om terug te gaan. Het weekmenu, de boodschappen en de taken zelf zijn niet veranderd.

# 

# \## Nieuw: klusjes en punten voor de kinderen

# \- \*\*Oscar en Hanna\*\* verdienen punten met klusjes: \*\*kattenbak 1x, afwasmachine 1x en tafeldekken 2x per week\*\*. Per klus staan er zoveel bolletjes als het aantal keren; tik een bolletje aan om het af te vinken (nog een keer tikken haalt het terug).

# \- \*\*Punten:\*\* standaard 1 punt per keer. \*\*Streak:\*\* doet een kind in een week alles, dan krijgt het een streak-week (de vlam) en 5 bonuspunten. Mist het iets, dan begint de streak opnieuw. De beste streak blijft bewaard.

# \- \*\*Iedereen ziet de score\*\* van de kinderen. Een kind kan alleen zijn eigen klusjes afvinken; de ouders (de invullers van het menu) mogen het voor een kind doen. De eigen kaart staat bovenaan.

# \- \*\*Later aan te passen\*\* (ouders): het potlood-/puntjes-icoon naast "Klusjes": klussen toevoegen, hernoemen, verwijderen, hoe vaak per week, wie meedoet, punten per keer en de bonus.

# 

# \## Technisch

# \- Server: `mat\_lib.js` heeft een nieuw document `chores` (punten, streak, afgevinkt per week) en de acties `fam\_chore` en `fam\_chores\_set`. De weken worden bij het ophalen afgerond. \*\*PocketBase herstarten na het kopieren.\*\*

# \- App: `js/fam.js` (nieuwe startpagina; de rest van de pagina is ongewijzigd), `css/fam.css`, `js/i18n-0.9k.js`, en het versienummer.

# \- Een kind dat nieuw is begint zonder streak; een week zonder iets doen telt niet als "gemist" voor een kind dat nog geen streak had.

# 

# \## Getest

# \- Echte app uit je snapshot tegen de echte `mat\_lib.js` in een nagebootste iPhone: 36 servercontroles (klusjes, punten, meerdere weken, instellen), 32 controles op de week (vegen, grenzen, invullen, eet je mee), 32 op de klusjes (kind, ouder, aanpassen, streak), 12 op de subpagina's, en 14 regressiecontroles op 5 schermformaten.

# \- \*\*Niet getest:\*\* een echte iPhone en je echte PocketBase (mat\_db.js is nagebootst).

# 

