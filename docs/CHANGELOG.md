# MAT – changelog

## 0.8.0 – 22 december 2026
**Spellen** (nieuw tabblad **Spellen** in het menu)
- **Dammen** (10×10, Nederlandse regels): vliegende dammen, slaan is verplicht, de meeste stenen slaan gaat voor, achteruit slaan, promotie alleen als je er eindigt. Tegen een speler of de computer (3 niveaus). Remise door afspraak; automatisch remise bij driemaal dezelfde stelling en na 25 zetten alleen met dammen.
- **Backgammon**: alle gewone regels (bar, slaan, thuisbord, uitgooien, dubbel = 4 zetten, beide dobbelstenen verplicht, anders de hoogste). De **server** gooit de dobbelstenen. Tegen een speler of de computer. Geen dubbelsteen/kubus, geen gammon, geen remise.
- **Alleen**: **Patience** (Klondike, 1 of 3 kaarten trekken, terug, afmaken), **Snake** (3 snelheden, vegen of D-pad), **Tetris** (levels worden steeds sneller, hard/zacht vallen, volgende steen, schaduwsteen) en **Sudoku** (4 niveaus, unieke oplossing, notities, hints, terug, conflicten rood). Persoonlijke records + ranglijst per spel.
- **Naast schaken een ander spel met dezelfde speler**: per tegenstander één partij *per spelsoort*. In het ⋯-menu van elke partij staat **"Ander spel met [naam]"**.
**Schaakscherm**
- **Chat onder het bord** (op iPad liggend ernaast), **nieuwste bericht bovenaan**, met invoer en snelle reacties. Zelfde indeling bij dammen en backgammon.
- **Remise vragen**, Notatie, Ander spel en Opgeven staan nu in het **⋯-menu in de kop**; onder het bord blijft alleen ruimte voor bord, status en chat.
**iPad staand en liggend**
- Breder indeling (tot 860 px staand, 1220 px liggend), tegels in meerdere kolommen, bord links en chat rechts in liggende stand, bredere pop-ups. De iPhone blijft alleen staand.
**Beheer** (Profiel > Beheerpaneel, alleen voor beheerders; de server controleert elke actie)
- **Spelers**: toevoegen (ook als beheerder), naam, rating, nieuwe pincode, inlogblokkade opheffen, **blokkeren**/deblokkeren, beheerder maken. De laatste beheerder kan niet verdwijnen.
- **Spellen aan/uit** per spel, voor iedereen. **Partijen** bekijken en afsluiten. **Instellingen**: mededeling op Home, chatlimieten, Tetris-levels, Snake-snelheid, aantal Sudoku-cijfers per niveau, Patience-standaard. **Scores wissen** per spel of alles.
**Server (iMac)**: `mat_lib.js`, `mat.pb.js`, nieuw `games.js` en migratie `1766900000_mat_games.js` (users.blocked, settings, scores).
Ongewijzigd: schaakregels, schaakrating, profielfoto's, online-status, pull-to-refresh, Dag/Nacht, 3D-bord.

## 0.7.0 – 22 december 2026
iOS-uiterlijk met Dag/Nacht, chat, pop-ups weg te vegen, zwevend menu met versie.
## 0.6.1 – 0.1.0
Zie de versiegeschiedenis in de app (Profiel > Versies).
