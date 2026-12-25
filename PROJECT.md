# HEEO - PROJECT.md (aanvulling 0.9.16)

**Versie:** HEEO_v0.9.16 (25 december 2026). Dit bestand vult de vorige PROJECT.md aan; de basis (opzet, release-stappen, afspraken) staat daar.

## 0.9.16 - kaarten en animaties
**Download voor de iMac** (`pb_hooks`): `games.js`. `mat_lib.js` en `mat_push.js` zijn niet gewijzigd sinds 0.9.14.
**Download voor GitHub:** hoofdmap `index.html`, `sw.js`; `css/bev.css`; `js/games.js` (dezelfde als op de iMac), `js/bev-ui.js`, `js/bev-anim.js` (nieuw), `js/i18n-0.9i.js`, `js/version.js`, `js/history-0.9j.js` (nieuw); en een nieuwe map `img/cards/` met 13 kaarten (`0.webp` t/m `9.webp`, `R.webp`, `S.webp`, `T.webp`) en `back.svg`.

### De kaartplaatjes
- Gemaakt van de foto van de losse kaarten: elke kaart uitgesneden, rechtgetrokken, licht bijgewerkt en met een gelijkmatige witte rand en afgeronde hoeken. 320 x 448 px per kaart, samen ongeveer 220 KB. De kwaliteit blijft beperkt door de foto.
- `back.svg` is een eigen tekening in dezelfde stijl, niet de originele achterkant. Een betere achterkant: vervang `img/cards/back.svg` door een eigen afbeelding in de verhouding 5:7; de naam mag `back.svg` blijven.
- Het plaatje van de achterkant staat bewust niet in het stijlblad (een adres in een stijlblad is relatief aan `css/`, de plaatjes staan in `img/` in de hoofdmap). `bev-ui.js` zet het via `--bv-back-url`.
- Laden de plaatjes niet, dan blijft `html.bv-art` uit en zie je de getekende kaarten van 0.9.14. De service worker bewaart de plaatjes zodra ze een keer zijn geladen (ze hebben `?v=` achter de naam); ze staan bewust niet in de vaste voorraadlijst `CORE`, want als een bestand daarin ontbreekt wordt niets bewaard.

### Hoe de animaties werken
- `bev-anim.js` zet een "vliegende kaart" (een kopie) op een laag boven het spel en laat die met de Web Animations API bewegen. De echte kaarten blijven staan; het bord toont de stand van voor de beurt tot de laatste beweging klaar is (`B.hold` in `bev-ui.js`).
- Server: `p.lt = { c, e, n, done }` is de laatste beurt in openbare gebeurtenissen (`dr`, `d:5`, `b:i:oud`, `sw:i:oud`, `R:i:j`, `S:i`, `T`, `k`). `n` is het volgnummer van de beurt. Een beurt groeit tijdens het spelen (eerst `dr`, later `d:5`), dus de telefoon onthoudt ook hoeveel gebeurtenissen hij al heeft getoond (`seenE`) en zet nieuwe stukken in een wachtrij (`B.queue`).
- Je eigen zet speel je meteen af (de app weet wat je deed); welke kaart je trok of welke oude kaart open ging weet hij pas na het antwoord van de server (`ctx.after$`): de kaart begint al te vliegen en draait open zodra het antwoord er is. Alleen de beurt van de ander komt uit `lt`.
- Een fout in een stap legt de beurt niet stil: `play()` vangt hem af en gaat door. Een ontbrekende plek (het scherm is opnieuw getekend) slaat die ene beweging over.
- Uit: `prefers-reduced-motion`, of Animaties uit in het menu (`mat.bev.noanim`). Het cijfer op de kaarten staat in `mat.bev.nobadge`.

## Openstaande punten
1. **Agenda** (de drie `.ics`-bestanden nodig), **bellen en videobellen** (Cloudflare TURN-sleutel nodig), **JavaScript bundelen** (aan het eind).
2. **Niet getest of gezien:** `swipe.js` en meldingen in deze ronde; `look.js`, `menu.js`, `neo.js`, `ui27.js`, `chatfix.js`, `push.js`, `mat_db.js`, `mat.pb.js`; een echte iPhone en je echte PocketBase.
