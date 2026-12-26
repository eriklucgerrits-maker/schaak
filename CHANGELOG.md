# HEEO_v0.9.24 - changelog (26 december 2026)

## Nieuw: vier spellen
- **Vier op een rij** (7 x 6), **Boter-kaas-en-eieren** en **Zeeslag**, elk tegen iemand anders of tegen de computer (3 niveaus: makkelijk, gemiddeld, moeilijk), met uitdagen, accepteren, opgeven, revanche, meldingen en spelregels.
- **Wordoku** (alleen): een sudoku met negen verschillende letters. In een gemarkeerde rij of kolom staat een verborgen woord (22 woorden, met een thema als aanwijzing); het woord verschijnt letter voor letter bovenin zodra je de goede letters invult. Met notities, wis, terug, hints (30 seconden straf), bewaren en hervatten, tijd en ranglijst.
- **Home** heeft nu 12 tegels in drie rijen van vier. De tegel van Boter-kaas-en-eieren heet er "Boter kaas eieren", omdat de lange naam anders niet past.

## Zeeslag houdt de schepen geheim
- Net als bij Beverbende speelt de **server** de computer, en jouw telefoon krijgt nooit te zien waar de schepen van de ander liggen: alleen jouw eigen vloot, jouw schoten, en schepen die tot zinken zijn gebracht. Na afloop (of opgeven) zie je alles.
- Schepen plaats je zelf (tik op een schip, tik op het water, tik nog eens om te draaien, of Schudden). Schieten doe je door een vakje te kiezen en op Vuur te drukken, of twee keer op hetzelfde vakje te tikken.

## Beheer
- De beheerder kan elk nieuw spel aan- en uitzetten, en de moeilijkheid van Wordoku instellen (aantal gegeven letters).

## Technisch
- Server: `games.js` (regels en computer; dezelfde als in de app), `mat_lib.js` (nieuwe speltypes, afscherming per type via `secretOf`), `mat_push.js` (namen in meldingen). **PocketBase herstarten na het kopieren naar `pb_hooks`.**
- App: nieuw `js/more-ui.js`, `js/wordoku-ui.js`, `js/i18n-0.9k.js`, `css/more.css`; aangepast `index.html`, `sw.js`, `pages.js`, `games-ui.js`, `solo-ui.js`, `saves.js`, `admin.js`, `games.js`, `version.js`, `history-0.9m.js`.
- Alle klassen van de nieuwe spellen beginnen met `c4-`, `ttt-`, `bs-`, `wd-` of `mg-`, zodat ze niet botsen met andere stijlbladen.

## Getest
- Echte app uit je snapshot in een nagebootste iPhone tegen de echte `mat_lib.js` en `games.js` (mat_db.js is nagebootst): regels, volledige partijen tegen de computer in alle niveaus, twee spelers tegelijk, schermformaten van 320 pt tot iPad (dag en nacht), Nederlands en Engels, aan- en uitzetten door de beheerder.
- Zeeslag: een mutatietest in ruim 8000 situaties bewijst dat het beeld van een speler niet verandert als de geheime vloot van de tegenstander wordt vervangen, en die test slaat aan bij een opzettelijk ingebouwd lek.
- **Niet getest:** een echte iPhone en je echte PocketBase.
