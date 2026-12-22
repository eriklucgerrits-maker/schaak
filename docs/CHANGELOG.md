# MAT – changelog

## 0.6.1 – 22 december 2026 (correctie)
- **Profielfoto werkt nu echt.** In 0.6.0 ontbraken de opslagfunctie in de app (`store-pb.js`) en de bijbehorende actie op de server (`mat_lib.js`). Beide zijn toegevoegd.
- Foto wordt vierkant uitgesneden (niet meer vervormd), 128×128, JPEG. De server accepteert alleen kleine JPEG's en alleen voor je eigen account.
- Foto's worden niet meer bij elke 2,5-seconden-poll meegestuurd: alleen een korte handtekening; de foto's zelf worden opgehaald zodra er één wijzigt.
- Duidelijke meldingen als opslaan mislukt (geen verbinding, server niet bijgewerkt, foto geweigerd).
- Nieuwe databasemigratie zorgt dat `users.avatarData` bestaat en groot genoeg is (herhaalbaar, raakt geen gegevens).
- **Versiegeschiedenis** bevat nu 0.6.0 en 0.6.1; versie, cache en `?v=` overal gelijk (0.6.1).
- `pull-refresh.js` staat nu ook in `index.html` en in de offline-lijst van `sw.js`; de bijbehorende stijl staat in `app.css`.
- Ongewijzigd: schaakregels, scheidsrechter, partijen, ratings, online-status, admin, 3D-bord.

## 0.6.0 – 22 december 2026
Naar beneden trekken om te verversen; eerste opzet gedeelde profielfoto's (onvolledig, hersteld in 0.6.1).

## 0.5.0 – 0.1.0
Zie de versiegeschiedenis in de app (Profiel > Versies).
