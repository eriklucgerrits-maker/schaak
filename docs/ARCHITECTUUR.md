# MAT – architectuur (0.1.0)

## Bestanden en laadvolgorde
De volgorde staat ook als commentaar in `index.html`.

1. `config.js`, `js/version.js`, `js/history.js`, `js/i18n.js`, `js/core.js`
2. `js/rules.js`, `js/demo-seed.js`, `js/engine-lite.js`, `js/store.js`
3. `js/board3d.js`
4. `js/pages.js`
5. `js/app.js`

Er is geen build-stap en geen externe bibliotheek. Updaten betekent de bestanden uploaden.

## Het MAT-contract
| Onderdeel | Inhoud |
|---|---|
| `MAT.util` | esc, uid, initials, sleep, hash |
| `MAT.i18n` / `MAT.t` | lang, setLang, t(key, params), addRows. Terugvalketen: gekozen taal > en > nl > sleutel |
| `MAT.ui` | sheet, closeSheet, toast, confirmDlg |
| `MAT.icon`, `MAT.pieceIcon` | eigen SVG-iconen |
| `MAT.routes`, `MAT.render`, `MAT.go`, `MAT.act.<naam>` | hash-router en klikken via `data-act` |
| `MAT.rules` | `Game` (fen, moves, move, undo, status, history, board, pgn, perft), `replay(fen, ucis)` |
| `MAT.engine` | bestMove(game, level, seed), acceptsDraw, rng |
| `MAT.store` | users, me, login, logout, games.{list, get, activeWith, challenge, respond, offerDraw, answerDraw, resign}, moves.submit(id, uci, expectedPly), stats, subscribe |
| `MAT.board3d.create(el, {onTap})` | set(state), animateMove(move, next, seed), setOrientation, squareToClient, destroy |
| `MAT.VERSION`, `MAT.HISTORY` | versie en geschiedenis |

## Regels
`js/rules.js` is de enige bron voor de schaakregels. Het bestand draait in de browser én in Node, zodat fase 2 hetzelfde bestand in de Appwrite Function kan gebruiken.

De juistheid is getest met perft-tellingen op standaardstellingen (start, Kiwipete, pos3–5) en met gerichte stellingen (`tools/test_rules.js`).

## Scheidsrechter (`store.moves.submit`)
De scheidsrechter controleert bij elke zet:
- of de partij actief is;
- of de speler deelnemer is;
- of `expectedPly` overeenkomt met het aantal gespeelde zetten;
- of de speler aan zet is, door de stelling opnieuw op te bouwen uit de opgeslagen zetten;
- of de zet legaal is.

Daarna slaat hij de zet op. Een openstaand remiseverzoek vervalt als de ontvanger zet. Een automatisch einde ronden we direct af, inclusief de Elo-berekening.

In 0.1 draait dit lokaal en is het dus een drempel. In fase 2 draait exact deze logica op de server en wordt het een slot.

## Één partij per tegenstander
`pairs[sorted(idA, idB)] = gameId`. Een nieuwe uitdaging met een bezet paar wordt geweigerd met `pair_busy`. Aan het einde van de partij of bij weigeren wordt het paar vrijgegeven.

In Appwrite wordt dit de collectie `active_pairs` met een vast document-ID.

## 3D-bord
De renderer is eigen WebGL 1-code, zonder Three.js: Three.js was in deze werkomgeving niet te downloaden. De stukken zijn draaivormen met losse blokken (paard, torenkantelen, kruis).

De renderer tekent alleen bij een verandering, dus in rust draait er geen lus.

Bij een tik kiest het bord, in deze volgorde:
1. een legaal doelveld;
2. een veld met een stuk;
3. een stuk waarvan de kop over het veld erachter steekt.

## Slag-effecten (voorproef van fase 4)
De seed is `hash(gameId + ':' + ply)`. Er zijn drie stijlen: scherven, imploderen met vonken, en wegzinken met een halo. Bij het terugkijken krijg je dezelfde stijl. De zet is al opgeslagen voordat de animatie start, en een vangnet-timer rondt hem altijd af.
