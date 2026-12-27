# HEEO_v0.9.29 - changelog (27 december 2026)

## Agenda automatisch koppelen
- **Een iCloud-agenda (of Google of Outlook) koppelen:** Erik plakt de agenda-link een keer in het menu rechtsboven op de pagina Week (**Agenda koppelen (iCloud)**). Daarna haalt de server hem elke 30 minuten op en komen de afspraken vanzelf bij Activiteiten, voor het hele gezin. Je hoeft niets meer met de hand te importeren.
- **Terugkerende afspraken blijven terugkerend** (hockey elke dinsdag en donderdag, verjaardagen elk jaar), met hun uitzonderingen: een geschrapte of verplaatste keer in iCloud klopt ook in HEEO. Hele-dag-afspraken, afspraken over meerdere dagen en tijden in andere Europese tijdzones worden goed omgerekend.
- **Alleen te lezen in HEEO:** wijzigen en verwijderen doe je in de agenda zelf. Als iets in iCloud verdwijnt, verdwijnt het ook hier. Ze staan in de lijst met "Agenda" als bron.
- **Status in de popup:** gekoppeld aan welke server, wanneer voor het laatst bijgewerkt, hoeveel afspraken en of de laatste poging is mislukt (dan blijven de afspraken van eerder staan). Met **Nu bijwerken**, **Andere agenda koppelen** en **Loskoppelen**.
- **De link blijft geheim:** hij wordt alleen op de server bewaard en komt nooit terug naar de app, ook niet voor jou. Alleen de naam van de server is te zien.
- **Geen dubbelen:** een eigen activiteit met precies dezelfde titel, dag en tijd als een afspraak uit de agenda (bijvoorbeeld van de CSV-import) wordt niet dubbel getoond.
- **De kaart Activiteiten blijft compact:** hooguit 4 regels (3 op een kleine iPhone) met "+ n meer", dat de popup met alles opent.
- **Netter:** een jaarlijkse herhaling heet nu "Elk jaar op 2 juni" in plaats van "Elke 12 maanden op de 2e".

## Technisch
- Nieuw serverbestand `mat_ical.js` (de lezer en de ophaalfunctie met `curl`). Aangepast: `mat_lib.js`, `mat.pb.js`, `mat_push.pb.js` (kleine wijzigingen). **Alle vier naar `pb_hooks` op de iMac en PocketBase herstarten.** De curl-aanroep werkt zoals die van de meldingen.
- App: `js/fam.js`, `css/fam.css`, `js/i18n-0.9k.js`, `index.html`, `sw.js`, `js/version.js`, `js/history-0.9m.js`.

## Getest
- De lezer is vergeleken met Python's `dateutil` (2500 willekeurige herhalingen: allemaal precies gelijk, met dezelfde functie als de telefoon gebruikt) en `zoneinfo` (3196 tijden, ook rond de zomertijdwissels). Daarnaast 38 randgevallen van een iCloud-agenda (gevouwen regels, alarmen, escapes, uitzonderingen, aangepaste en geschrapte keren, middernacht, meerdere dagen).
- De ophaalfunctie is met echte `curl` getest tegen een lokale server: doorverwijzing, gzip, UTF-8, foutcodes, te groot bestand, geen verbinding.
- Server: 40 controles op koppelen, rechten, het geheim houden van de link, de klok en mislukte pogingen, en 14 regressiecontroles. Browser (nagebootste iPhone): ruim 90 controles, ook op schermen van 320 pt tot iPad.
- **Niet getest:** een echte iCloud-link (mijn omgeving blokkeert externe verzoeken), een echte iPhone en je echte PocketBase.
