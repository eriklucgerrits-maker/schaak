# MAT – Fase 0: plan, aannames en datamodel

## Plan in het kort
**Doel:** een strakke 3D-schaakapp voor de iPhone, voor Erik, Oscar, Hanna en Eva. Je speelt tegen elkaar (live of op afstand) of tegen de computer. Alle schaakregels gelden, de app houdt een score bij, en elke slag wordt een kort gevecht.

| Fase | Inhoud | Status |
|---|---|---|
| 0 | Plan, aannames, datamodel, schermen | **dit document** |
| 1 (0.1.0) | Inloggen met pincode, overzicht, uitdagen, 3D-bord met alle regels, oefencomputer, remise en opgeven, rating. Alles lokaal (demo). | **geleverd** |
| 2 | Appwrite: echte accounts, de server als scheidsrechter, Realtime, meldingen | volgende |
| 3 | Stockfish (8 niveaus), rivaliteiten | |
| 4 | Volledige gevechten (meer stijlen, camera, finishers) | voorproef in 0.1 |
| 5 | Vitrine, hoogtepunten, seizoenen, Testlab, beheer, overdracht | |

**Risico's**
- Een pincode van 4 cijfers is zwak. Zie aanname A3.
- Web Push op iOS werkt alleen vanaf het beginscherm.
- Prestaties van WebGL op oudere iPhones.
- Het gratis Appwrite-plan pauzeert het project na een periode zonder gebruik.

**Wat ik van jou nodig heb voor fase 2**
- Een Appwrite-project in de EU-regio: het endpoint en het project-id.
- Een GitHub-repository met Pages aan.
- Feedback op het uiterlijk van 0.1.

## Aannames
| # | Aanname | Zeker? |
|---|---|---|
| A1 | De vier spelers zijn Erik (beheerder), Oscar, Hanna en Eva. | ZEKER |
| A2 | Inloggen gaat met een naam en een pincode van 4 cijfers, zonder e-mail. | AFGELEID (uit jouw lijst) |
| A3 | Appwrite eist wachtwoorden van minstens 8 tekens. In fase 2 vertaal ik de pincode daarom naar een intern wachtwoord en een intern adres per speler. Een pincode van 4 cijfers blijft zwak: er zijn maar 10.000 mogelijkheden. De bescherming komt van de limiet op het aantal pogingen bij Appwrite. Zelf zou ik 6 cijfers kiezen. | AFGELEID / ONBEKEND (exacte limieten controleren) |
| A4 | Alleen voor de iPhone, in portretstand. Op een iPad of computer staat de app in telefoonbreedte. | ZEKER |
| A5 | Een partij tegen de computer telt niet mee voor de rating. | AFGELEID |
| A6 | Er is geen verlies door tijd. Een partij eindigt alleen bij mat, opgeven, een geaccepteerde remise of een stelling waarin niemand meer kan winnen (pat, onvoldoende materiaal, vijfvoudige herhaling, 75-zettenregel). | ZEKER (jouw afspraak) |
| A7 | De pincodes staan niet in de code, alleen gehasht. Het echte slot komt pas in fase 2. | ZEKER |

## Route van een speler
1. Open de link in Safari en kies Deel > Zet op beginscherm.
2. Open MAT vanaf het beginscherm, tik op je naam en voer je code in.
3. Tik op Uitdagen, kies een speler of de computer, kies je kleur en verstuur.
4. De ander accepteert op zijn eigen toestel. Wie wit speelt, begint.
5. Tik op een stuk en dan op een amberkleurig punt. Na een slag volgt een gevecht.

## Datamodel voor Appwrite (fase 2)
| Collectie | Velden | Rechten |
|---|---|---|
| `profiles` | userId, name, role, rating, played | lezen: ingelogde gebruikers · schrijven: alleen functions |
| `games` | w, b, challenger, status (pending/active/finished/declined), level, fen0, fen, ply, moves[], sans[], last, draw{by,ply}, lastDraw{}, result, reason, rating{}, created, updated | lezen: alleen de twee deelnemers · schrijven: alleen functions |
| `moves` | gameId, ply, uci, san, by, at · **unieke index (gameId, ply)** | lezen: deelnemers · schrijven: alleen functions |
| `active_pairs` | document-ID = gesorteerde gebruikers-ID's of `cpu_<userId>`, gameId | alleen functions |
| `push_subscriptions` | userId, endpoint, keys | alleen de eigenaar |

**Functions:** challenge, respond, submitMove, drawOffer, answerDraw, resign, nudge, sendPush.

Deze functions gebruiken dezelfde `js/rules.js` als de app. De regels in `store.js` (demo) zijn precies die van de server. Ze verhuizen één op één.

## Schermen (0.1)
- **Inloggen:** vier spelerstegels, daarna een pincode-blad.
- **Overzicht:** begroeting, je rating, Uitdagen, openstaande uitdagingen, lopende partijen (wie aan zet is eerst, met een minibord) en recente partijen.
- **Uitdagen:** tegenstander (met "Bezig" als er al een partij loopt), kleur, niveau en Versturen.
- **Partij:** tegenstander, 3D-bord, jijzelf, de status en twee knoppen (Remise vragen, Meer). Onder Meer staan de Notatie en, apart, Opgeven.
- **Profiel:** rating, winst/remise/verlies, onderlinge stand, taal, privacy, versies, verversen, uitloggen en (voor de beheerder) demo-gegevens wissen.
