# MAT – projectoverzicht

**Huidige versie:** `MAT_v0.6.1` (22 december 2026)
**App (vast adres):** https://eriklucgerrits-maker.github.io/schaak/
**Server:** PocketBase 0.43.3 op de iMac van Erik (Intel); bereikbaar via Cloudflare Tunnel (HTTP/2). `tunnel-start.command` zet het actuele adres in `server.json` op GitHub.
**Spelers:** Erik (beheerder), Oscar, Hanna, Eva (en later toegevoegde spelers). Viercijferige pincodes; nooit in code of documenten.

## Afspraken
- Thema "Obsidiaan", alleen iPhone (portret), Nederlands en Engels.
- Volledige FIDE-regels; alleen legale zetten; alleen zetten als je aan de beurt bent. De **server** controleert alles (`referee.js` + `rules.js`, identiek in app en server).
- Eén partij tegelijk per tegenstander (ook tegen de computer); tegelijk tegen meerdere tegenstanders mag.
- Einde: mat, opgeven, of remise (de ander moet accepteren). Elo-rating, start 1200.
- Geheimen (`.mat_secret`, `pb_data`, GitHub-token) komen nooit in GitHub of in een zip.
- Bij elke oplevering: versienaam `MAT_vX.Y.Z`, korte changelog, dit bestand bijwerken, vermelden welke bestanden echt als download klaarstaan, en verder bouwen op de laatst aangeleverde versie.

## Waar staat wat
| Plek | Inhoud |
|---|---|
| GitHub (`eriklucgerrits-maker/schaak`) | De app: `index.html`, `sw.js`, `css/`, `js/`, `docs/` |
| iMac, map `MAT` | `pocketbase`, `pb_hooks/` (`mat.pb.js`, `mat_lib.js`, `rules.js`, `referee.js`), `pb_migrations/`, `pb_data/`, `.mat_secret`, tunnel- en startscripts |

**Let op:** `pb_public` op de iMac is verouderd (0.2.1). Draai `github-publiceren.command` daarom **niet** meer, anders wordt de nieuwere app op GitHub overschreven. Update de app voortaan door bestanden naar GitHub te uploaden.

## Versie 0.6.1 – inhoud
Profielfoto's (gedeeld tussen spelers), naar beneden trekken om te verversen, online-status, beheerder voegt spelers toe, onderste menu met versies, draaibaar 3D-bord met drie designs, acht slag-effecten met overslaan en instellingen.

## Openstaand
- 0.6.1 is niet op een echte iPhone en echte PocketBase 0.43.3 getest door de ontwikkelaar; eerste praktijktest door Erik.
- Pushmeldingen als de app gesloten is (met de gespeelde zet): nog niet gebouwd.
- Echte 3D-gevechtsscènes met zwaarden en inzoomen: nog niet gebouwd (nu 2D-overlay + 3D-fragmenten).
- Gedetailleerdere schaakstukken en meer designs.
- Op het inlogscherm staan nog geen profielfoto's (spelersfoto's zijn pas na inloggen opvraagbaar).
- Geluid is een eenvoudige beep; echte geluidseffecten ontbreken.
- Tunneladres wisselt bij herstart (gratis tunnel); vast adres vraagt een eigen domein.
