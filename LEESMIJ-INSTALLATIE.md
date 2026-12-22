# MAT 0.5.0 veilig installeren

**Testrelease: nog niet op je live PocketBase of iPhone gevalideerd.** Maak eerst een back-up van de hele MAT-map op je iMac, inclusief `pb_data` en `.mat_secret`, maar deel die back-up nooit.

## iMac: server
1. Stop PocketBase veilig.
2. Kopieer `pb_hooks/mat.pb.js`, `pb_hooks/mat_lib.js` en `pb_migrations/1766500000_mat_presence.js` naar de gelijknamige mappen in MAT.
3. Laat alle bestaande hooks, `rules.js`, `referee.js`, `pb_data`, `.mat_secret` en oude migraties intact.
4. Start PocketBase met `start-mat.command`. Controleer in PocketBase dat users het veld `lastSeen` heeft. Bij fouten: stop en herstel je back-up.

## GitHub: frontend
1. Upload `index.html`, `sw.js`, `css/app.css`, alle `js/`-bestanden uit dit pakket en `docs/` met behoud van mappenstructuur naar je bestaande `schaak` repository.
2. Laat `config.js`, `server.json`, `js/rules.js`, `js/referee.js`, `js/core.js`, `js/app.js`, `js/i18n.js`, `js/store.js`, iconen en overige bestaande bestanden staan.
3. Wacht tot GitHub Pages klaar is, sluit de webapp op je iPhone en open opnieuw.

## Test
- Erik login, Oscar login, online-indicator na maximaal 30 seconden.
- Admin voegt een testspeler toe met viercijferige PIN; controleer dat niet-admin dit niet kan.
- Uitdagen, legale zetten, beurtwisseling, remise, opgeven, rating, 3D-rotatie, camera-reset, versies en instellingen.
- Test op echte iPhone en PocketBase voordat je andere spelers laat upgraden.

**Niet inbegrepen:** pushmeldingen bij gesloten app en gedeelde avatars. Upload nooit geheime sleutels of databases naar GitHub.
