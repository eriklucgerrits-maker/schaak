# HEEO_v0.9.30 - changelog (27 december 2026)

## Home
- **De kaart "Week" is vervangen door "Komende 7 dagen":** vandaag en de zes dagen erna als strook (weekdag, datum, stipjes voor het aantal afspraken, vandaag gemarkeerd), met daaronder wat er vandaag nog komt en wat er morgen is, en het menu van de week met de tellers voor boodschappen en jouw taken. Tik op een dag voor die dag in zijn geheel.

## Week
- **Elke dag van de week heeft een eigen rij** met duidelijk de weekdag en de datum (ook "vandaag" en "morgen"), ook als er niets is ("Niets gepland"). Per afspraak de begintijd, de titel en een herhaal-icoon.
- **Tik op een dag voor die dag in zijn geheel**, zoals in je iPhone-agenda: de week bovenaan met de gekozen dag, de hele-dag-afspraken, en een uurraster van 07:00 tot 22:00 waar je omhoog en omlaag scrolt om te zien hoe laat het is. **Veeg naar links of rechts voor een andere dag.** Vandaag heeft een rode lijn voor het huidige tijdstip. Overlappende afspraken staan naast elkaar.
- **Details onderaan** als je een afspraak aantikt: tijd, herhaling, wie hem maakte of "Agenda", en de herinnering. Wijzigen en verwijderen kan daar ook (alleen je eigen activiteiten; Erik alle). Afspraken uit de agenda zijn groen en alleen te lezen, eigen activiteiten oranje.
- Het oude lijstje met alle aankomende activiteiten is vervangen door deze dagweergave.

## Herinneringen
- **Activiteiten met een tijd sturen een herinnering, standaard 15 minuten van tevoren** als er niets is ingesteld. Per activiteit kun je het aanpassen in het formulier: geen herinnering, op het moment zelf, 5, 10, 15, 30 minuten, 1 uur, 2 uur of 1 dag van tevoren.
- **Afspraken uit je iCloud-agenda nemen het alarm uit iCloud over**; hebben ze geen alarm, dan geldt ook daar de standaard van 15 minuten.
- De melding toont de titel en hoe lang het nog duurt. Een hele dag krijgt geen herinnering.
- **Instelbaar bij de meldingen** (je profiel): een eigen schakelaar **Herinneringen**, naast Gezin. Elk gezinslid krijgt elke herinnering.
- Geen dubbele meldingen: wat al is gestuurd wordt onthouden, een activiteit die je pas binnen de herinneringstijd maakt geeft geen melding, en een eigen activiteit die precies gelijk is aan een agenda-afspraak geeft er maar een.

## Technisch
- Server: `mat_lib.js` (herinneringen in `pushTick`, veld `rem` bij activiteiten en in de import), `mat_push.js` (nieuwe melding en categorie `rem`) en `mat_ical.js` (leest het alarm uit de agenda). **Alle drie naar `pb_hooks` op de iMac en PocketBase herstarten.** `mat.pb.js` en `mat_push.pb.js` zijn niet gewijzigd.
- App: `js/fam.js`, `js/push.js`, `css/fam.css`, `js/i18n-0.9k.js`, `index.html`, `sw.js`, `js/version.js`, `js/history-0.9m.js`.

## Getest
- Server: 38 controles op de herinneringen (standaard, eigen instelling, reeksen, zomertijdwissels, laat of net gemaakt, de agenda, wie wat krijgt, de tekst) en 11 op het alarm uit de agenda; de dagen van een activiteit op de server zijn in 6000 willekeurige gevallen precies gelijk aan die in de app; de agenda-lezer geeft voor afspraken zonder alarm hetzelfde als vorige versie (400 agenda's).
- Browser (nagebootste iPhone met echte aanraakgebeurtenissen voor het vegen): 58 controles op Home, de weekrijen, het raster, vegen en scrollen, overlappende afspraken, details, wijzigen, toevoegen, verwijderen, rechten, de meldingsinstellingen en schermformaten van 320 pt tot iPad.
- **Niet getest:** een echte iPhone (vooral hoe vegen en scrollen in het raster aanvoelen), je echte PocketBase en echte meldingen op een telefoon.
