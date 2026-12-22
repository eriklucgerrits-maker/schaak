# MAT | PROJECT

Versie **0.5.0 integratiepakket (testrelease)**. Samengevoegd uit de aangeleverde 0.3.0 frontend, de 0.3.1-ideeën, de 0.4.0 3D-preview, het 0.4.1 menu en de PocketBase-hooks van Erik.

## Inbegrepen
- Mobiel ondermenu met versiegeschiedenis.
- Draaibare 3D-camera en zoom; drie kleur-/materiaaldesigns.
- Experimentele zwaard-overlay en bestaande fragmentanimaties.
- Lokale profielfoto (nog niet zichtbaar op andere toestellen).
- Instellingen voor gevechten, snelheid en geluid.
- Servergebaseerde online-status: heartbeat elke 30 seconden, online bij laatste heartbeat minder dan 90 seconden geleden.
- Admin kan speler toevoegen met naam en viercijferige pincode, uitsluitend na servercontrole op rol `admin`.

## Nog open
- **Geen echte pushmeldingen als de app gesloten is**. Hiervoor is iOS web-push met VAPID, abonnementsbeheer en push-server nodig.
- Geen gedeelde profielfoto: momenteel lokale opslag.
- Geen volledig gerigged 3D-gevecht; huidige zwaarden zijn een experimentele overlay.
- Nog niet op de echte PocketBase 0.43.3 of iPhone getest.
- Bestaande `pb_data`, `.mat_secret`, andere hooks en de schaakregels moeten behouden blijven.
