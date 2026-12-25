# HEEO_v0.9.16 - changelog (25 december 2026)

## Nieuw
- **De echte Beverbende-kaarten.** Alle 13 kaarten (0 t/m 9, Ruilen, Spieken, Twee keer trekken) staan als plaatje op de kaarten, met een witte rand en afgeronde hoeken. De achterkant is blauw met twee bevers.
  - Een duidelijk cijfer in de hoek van elke kaart, zodat je het getal ook op een klein scherm leest. Uit te zetten in het menu (Cijfer op de kaarten).
  - Laden de plaatjes niet (offline, eerste keer), dan zie je de getekende kaarten van 0.9.14.
- **Animaties:** je ziet wie wat doet.
  - Pakken: de kaart vliegt van de trekstapel naar "In je hand". Bij jou draait hij open op de echte kaart zodra de server antwoordt.
  - Weggooien en ruilen met je eigen kaart: twee kaarten wisselen zichtbaar van plek, de oude draait open op de aflegstapel.
  - Open kaart nemen: dezelfde ruil, met een lichtgevende rand om je kaart.
  - Ruilen-kaart: twee kaarten lichten op (bij hem en bij jou) en kruisen elkaar in de lucht, ook als de ander met jouw kaart ruilt; jouw gewisselde kaart blijft even gemarkeerd.
  - Spieken: een oogje en een lichtgevende rand bij de kaart die bekeken wordt. Twee keer trekken en kloppen ("... klopt!").
  - De beurt van de computer speelt rustig af (ongeveer 1,5 tot 3 seconde); tik op het scherm om over te slaan.
  - Staat "Beperk beweging" aan op je iPhone, of zet je Animaties uit in het menu, dan blijven ze uit.
- Een beurt van de ander komt in stukken binnen (de app vraagt elke 2,5 seconde): de stukken worden achter elkaar afgespeeld en de tekst "Laatste beurt van ..." verschijnt pas als zijn beurt klaar is.
- Begint de computer, dan komt zijn eerste beurt meteen als stand binnen (niet als animatie over het beginscherm heen).

## Veranderd
- `games.js` (iMac en GitHub, dezelfde): elke beurt krijgt een volgnummer, zodat de telefoon een beurt maar een keer afspeelt.
