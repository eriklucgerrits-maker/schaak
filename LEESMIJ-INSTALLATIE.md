# MAT 0.3.0 installeren vanaf deze computer

Dit is een **updatepakket**, geen volledige app. Maak eerst een back-up van de GitHub-repository.

1. Pak het zipbestand uit.
2. Open `https://github.com/eriklucgerrits-maker/schaak` en upload de bestanden uit dit pakket met behoud van de mappenstructuur (`js/`, `css/`, `docs/`). Commit op `main`.
3. Laat alle bestaande andere bestanden op GitHub staan, met name `config.js`, `server.json`, `js/rules.js`, `js/referee.js`, `js/store-pb.js`, `js/i18n.js`, `js/store.js` en de iconen.
4. Wacht tot GitHub Pages is gepubliceerd. Open `https://eriklucgerrits-maker.github.io/schaak/` opnieuw. Bij een oude weergave: sluit de iPhone-webapp en open hem opnieuw.
5. Test login, zetten, slaan, overslaan, instellingen, opnieuw openen en serververbinding.

PocketBase op de iMac hoeft voor deze frontend-update niet te worden herstart. Upload **nooit** `.mat_secret`, `pb_data`, tokens of tunnelconfiguratie.
