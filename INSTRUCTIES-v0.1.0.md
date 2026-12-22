# MAT 0.1.0 – instructies

## Wat er in deze versie zit
- **Inloggen met pincode** voor Erik (beheerder), Oscar, Hanna en Eva. Na 5 foute pogingen moet je 30 seconden wachten.
- **Overzicht:** wie aan zet is staat bovenaan. Daaronder uitdagingen (accepteren, weigeren, intrekken), lopende partijen met een minibord en recente uitslagen.
- **Uitdagen:** je kiest een speler of de computer, je kleur en (bij de computer) het niveau.
  - Per tegenstander kan er maar één partij lopen, en tegen de computer ook maar één.
  - Je kunt wel tegelijk tegen alle anderen spelen.
- **3D-bord in de stijl Obsidiaan:** tik op een stuk, dan op een amberkleurig punt (zet) of ring (slag). Je ziet de laatste zet, en bij schaak een rode gloed. Het bord draait mee met jouw kleur.
- **Alle schaakregels:**
  - rokade, en passant en promotie (met keuzemenu);
  - gepende stukken mogen niet weg;
  - schaak, mat en pat;
  - onvoldoende materiaal, vijfvoudige herhaling en de 75-zettenregel;
  - bij drievoudige herhaling en de 50-zettenregel alleen een hint ("je kunt remise vragen").
- **Alleen als je aan de beurt bent kun je zetten.** De app controleert dit bij elke zet. Zie "Getest en niet getest".
- **Remise vragen:**
  - De ander kiest Accepteren of Doorspelen.
  - Het verzoek vervalt als de ander een zet doet.
  - Je kunt maximaal één verzoek tegelijk open hebben.
  - Een nieuw verzoek kan pas na 3 eigen zetten.
- **Opgeven** staat apart onder Meer en vraagt om een bevestiging.
- **Rating (Elo),** startwaarde 1200, alleen voor partijen tegen spelers. Na de partij volgt een eindscherm met de rating-wijziging en een knop **Revanche** (kleuren omgedraaid).
- **Oefencomputer** met 3 niveaus: Pion, Paard en Loper. Stockfish (8 niveaus) volgt in fase 3.
- **Voorproef van de gevechten:** elke slag speelt een van drie effecten af (scherven, imploderen of wegzinken), steeds bepaald door de partij en de zet.
- **Profiel:** rating, winst/remise/verlies, onderlinge stand, taal (NL/EN), Privacy in het kort, versies, Volledig verversen en Uitloggen. Erik kan als beheerder de demo-gegevens wissen.
- **PWA:** de app werkt vanaf het beginscherm en toont een update-banner bij een nieuwe versie.

## Belangrijk: dit is de demo-modus
In 0.1 staat alles **lokaal op één toestel**. Om met z'n tweeën te spelen moet je in 0.1 op hetzelfde toestel uitloggen en als de ander inloggen. Op een computer kan het ook in twee tabbladen met `?sep=1`: het andere tabblad ziet de zet dan meteen.

Partijen tussen verschillende iPhones komen in **fase 2** met Appwrite. De logica daarvoor (beurt, legaliteit, één partij per paar, remise, rating) is al zo gebouwd dat die één op één naar de server kan.

## Wat ik wel en niet kon zien
- **Gezien:** het ontwerpbord Obsidiaan en jouw prompt (v2).
- **Niet gehad:** een repository of Appwrite-project. Deze versie is een eerste, volledige installatie.
- **Afwijking van de prompt:** Three.js en chess.js waren in mijn werkomgeving niet te downloaden. Ik heb daarom zelf geschreven:
  - een eigen WebGL-renderer;
  - een eigen regelbestand. Dat is getest met perft-tellingen: dat zijn standaardtellingen van alle mogelijke zetten, waarmee je regelcode controleert. Het bestand draait ook in Node, dus in fase 2 kan dezelfde code op de server.
  - Wil je toch chess.js of Three.js, stuur ze dan mee. Dan wissel ik ze achter dezelfde functies.

## Zo zet je het live (eerste keer)
1. Maak op GitHub een repository aan, bijvoorbeeld `mat`.
2. Upload de **inhoud** van de zip, inclusief de mappen `css`, `js`, `icons`, `docs` en `tools`.
   - `config.js` zit er deze ene keer in. In latere update-zips nooit.
3. Ga naar Settings > Pages > Deploy from branch > `main` / root. Na ongeveer 1 minuut staat de app op `https://<jouw-naam>.github.io/mat/`.
4. Open de link op je iPhone in **Safari** en kies Deel > **Zet op beginscherm**.
5. Bij een latere update: upload de bestanden, open de app, tik op **Verversen** in de banner, of kies in het profiel **Volledig verversen**.

## Controleer dit zelf (op een echte iPhone)
1. Log in als Erik met je code. Een verkeerde code moet schudden en een melding geven.
2. Start een partij tegen de computer (Paard) en speel een paar zetten. Is het bord scherp, en zijn tikken op het juiste veld goed te doen?
3. Sla een stuk. Ziet het gevecht er goed uit, en loopt het soepel?
4. Daag Oscar uit, log uit, log in als Oscar en accepteer. Probeer als Oscar te zetten terwijl Erik aan de beurt is: dat moet niet lukken.
5. Vraag remise als Erik. Kies bij Oscar Doorspelen en daarna een nieuw verzoek: dat mag pas na 3 eigen zetten.
6. Zet de app op het beginscherm en controleer de statusbalk, de veilige randen en het draaien naar liggend.

## Getest en niet getest
**Getest (90 controles, allemaal geslaagd; zie `tools/test_v0.1.0.py`):**
- **Regels:** perft-tellingen en gerichte stellingen, 36 controles (`node tools/test_rules.js`).
- **Inloggen:** goede en foute code, alle vier de spelers, blokkade na 5 pogingen.
- **Scheidsrechter:**
  - zet buiten de beurt geweigerd;
  - illegale zet geweigerd;
  - dubbele ply geweigerd;
  - zet in een niet-geaccepteerde partij geweigerd.
- **Eén partij per tegenstander:** een tweede partij is geweigerd, ook bij een openstaande uitdaging. Hetzelfde geldt voor de computer. Meerdere tegenstanders tegelijk mag wel.
- **Op het 3D-bord:** zetten door te tikken, tikken zonder beurt (melding, geen zet), gekkenmat met eindscherm, rating +20/−20, en revanche mogelijk na afloop.
- **Remise:** verzoek, dubbel verzoek geweigerd, doorspelen, wachten van 3 zetten, accepteren, en vervallen na een zet van de ontvanger. Opgeven werkt.
- **Computer:** antwoordt na jouw zet, en een computerzet buiten zijn beurt wordt geweigerd.
- **Slag-effect:** speelt af en ruimt op. Na 20 animaties zijn er geen restanten.
- **Lay-out:**
  - schermen login, home, uitdagen, partij en profiel, plus de pop-ups pincode en Meer;
  - op 320, 375, 390, 393, 430 en 440 px breed;
  - gecontroleerd op horizontaal scrollen, aanraakdoelen kleiner dan 44 px, afgekapte knoptekst, elementen buiten beeld en overlap.
- **Teksten en versie:** alle teksten in NL en EN, versienummers consistent, geen pincodes leesbaar in de code, geen console-fouten.

**Gevonden en hersteld tijdens het testen:**
- "Remise vragen" werd afgekapt naast "Meer" op smalle schermen. Op schermen tot 400 px staan de knoppen nu onder elkaar.
- Twee van mijn eigen teststellingen waren fout (illegale beginstelling, verkeerd verwachte SAN).
- Eén perft-referentie (pos6) die ik uit mijn geheugen had, bleek niet bij de FEN te passen. Ik heb hem verwijderd in plaats van de uitkomst te forceren.

**Niet getest:**
- **Een echte iPhone.** Getest is met Chromium met een iPhone-gebruikersagent en softwarematige WebGL. Dat benadert iOS Safari, maar is het niet.
- **Prestaties** van het 3D-bord op een echt toestel.
- **Het SF-lettertype van iOS.** De lay-out is gemeten met een breder vervangend lettertype. Dat is strenger, maar niet hetzelfde.
- **Appwrite, Realtime en push.** Die komen in fase 2.
- **Beveiliging.** In de demo-modus kan iemand met toegang tot het toestel de lokale gegevens aanpassen. Het echte slot komt in fase 2.
- **Vertalingen.** Het Engels is door mij gemaakt en niet door een moedertaalspreker nagelopen.

## Bekende gaten en open punten
- Slepen van stukken werkt nog niet; alleen tikken.
- Het paard is nog vrij blokkerig. Beter gemodelleerde stukken volgen in fase 4.
- Er is nog geen geluid.
- De oefencomputer is eenvoudig (rekent maximaal 3 halve zetten vooruit). Stockfish volgt in fase 3.
- Een pincode van 4 cijfers is zwak. Zie aanname A3 in `docs/PLAN-fase0.md`.
- Er is nog geen Testlab. Dat volgt in fase 5.
