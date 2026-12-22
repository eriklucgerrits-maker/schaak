# MAT – projectoverzicht

**Huidige versie:** `MAT_v0.8.0` (22 december 2026)
**App (vast adres):** https://eriklucgerrits-maker.github.io/schaak/
**Server:** PocketBase 0.43.3 op de iMac van Erik (Intel); bereikbaar via Cloudflare Tunnel (HTTP/2). `tunnel-start.command` zet het actuele adres in `server.json` op GitHub.
**Spelers:** Erik (beheerder), Oscar, Hanna, Eva en door de beheerder toegevoegde spelers. Viercijferige pincodes; nooit in code of documenten.

## Afspraken
- Thema "Obsidiaan", Dag/Nacht, iPhone (alleen staand) en iPad (staand en liggend), Nederlands en Engels.
- Schaken: volledige FIDE-regels, alleen legale zetten, alleen als je aan de beurt bent; de **server** controleert alles (`referee.js` + `rules.js`). Einde: mat, opgeven of een geaccepteerde remise. Elo-rating (start 1200) alleen voor schaken tussen spelers.
- Dammen en Backgammon: regels, beurt en zetten worden op de server gecontroleerd (`games.js`, hetzelfde bestand als in de app). Geen Elo; resultaten staan in het profiel.
- Eén partij tegelijk per tegenstander **per spelsoort** (ook tegen de computer); tegelijk tegen meerdere tegenstanders en meerdere spelsoorten mag.
- Alleen-spelen (Patience, Snake, Tetris, Sudoku): scores worden door het toestel gemeld en per spel opgeslagen.
- De beheerder (rol admin) beheert spelers, spellen aan/uit, partijen, instellingen en scores. Geheimen (`.mat_secret`, `pb_data`, GitHub-token) komen nooit in GitHub of in een zip.
- Bij elke oplevering: versienaam `MAT_vX.Y.Z`, korte changelog, dit bestand bijwerken, vermelden welke bestanden echt als download klaarstaan, en verder bouwen op de laatst aangeleverde versie.

## Waar staat wat
| Plek | Inhoud |
|---|---|
| GitHub (`eriklucgerrits-maker/schaak`) | De app: `index.html`, `sw.js`, `manifest.webmanifest`, `css/`, `js/`, `docs/` |
| iMac, map `MAT` | `pocketbase`, `pb_hooks/` (`mat.pb.js`, `mat_lib.js`, `games.js`, `rules.js`, `referee.js`), `pb_migrations/`, `pb_data/`, `.mat_secret`, tunnel- en startscripts |

**Let op:** draai `github-publiceren.command` niet meer (de map `pb_public` op de iMac is oud). Update de app door bestanden naar GitHub te uploaden.

## Openstaand
- 0.8.0 is niet op een echte iPad/iPhone en echte PocketBase 0.43.3 getest door de ontwikkelaar; eerste praktijktest door Erik.
- Pushmeldingen als de app gesloten is (nieuwe zet, chatbericht, spel-uitnodiging): nog niet gebouwd.
- Backgammon: geen dubbelsteen, geen gammon/backgammon-winst. Dammen: geen speciale eindspelregels (bijv. de 16-zettenregel).
- Alleen-spelen-scores kunnen vervalst worden (het toestel meldt ze); de beheerder kan ze wissen. Sudoku-spel gaat verloren als je het scherm verlaat. Patience: tikken, niet slepen; niet elke deling is oplosbaar.
- Chat: beheerder kan een bericht via de server verwijderen, maar er is nog geen knop in het beheerpaneel. Chat-tab toont oudste bovenaan, de chat onder het bord toont nieuwste bovenaan.
- Echte 3D-gevechtsscènes met zwaarden en gedetailleerdere schaakstukken: nog niet gebouwd. Het 3D-bord heeft nog geen Dag-variant.
- Demo-modus (lokaal) kent alleen schaken en de alleen-spelen-spellen.
