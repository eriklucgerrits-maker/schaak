# MAT – changelog

## 0.7.0 – 22 december 2026
**Nieuw uiterlijk (iOS-stijl)**
- Doorzichtig "glas", grote ronde vormen, veerachtige animaties, zwevend tabmenu en zwevende pop-ups. Nieuw stijlblad `css/ios27.css` bovenop `app.css`.
- **Dag en Nacht**: Profiel > Weergave: Automatisch (volgt de iPhone), Dag of Nacht. Keuze wordt bewaard; geen flits bij opstarten.
- **Pop-ups naar beneden wegvegen** (greep, titel of lege ruimte). Vergrendelde pop-ups blijven staan; lijsten in een pop-up blijven scrollen.
- **Menu**: Home, Uitdagen, Chat (met teller) en Profiel; de **versie staat klein eronder** (tik = versiegeschiedenis). Het menu verbergt zich in een partij en in een gesprek.
**Chat**
- Chat tussen spelers: Chat-tabblad met gesprekken, laatste bericht, ongelezen-teller en online-bolletje.
- **Tijdens de partij**: chatknop in de partij-kop opent een chatblad met snelle reacties (Goede zet!, Au!, Hmm…, Goed gespeeld, Revanche?). Het is hetzelfde gesprek als in het Chat-tabblad (één gesprek per speler).
- Melding bovenin als er een bericht komt terwijl je er niet naar kijkt. Geen chat met de computer.
- Server: nieuwe collectie `messages` (alleen via de server bereikbaar), maximaal 500 tekens, maximaal 20 berichten per minuut per speler, afzender komt altijd van de login.
**Server (iMac)**: `mat_lib.js` (chat-acties), `mat.pb.js` (opslag), migratie `1766800000_mat_chat.js`.
Ongewijzigd: schaakregels, partijen, ratings, profielfoto's, online-status, beheer, 3D-bord.

## 0.6.1 – 22 december 2026
Profielfoto werkt aan beide kanten; versiegeschiedenis en cache gelijkgetrokken.

## 0.6.0 – 0.1.0
Zie de versiegeschiedenis in de app (Profiel > Versies).
