# MAT 0.6.0 testrelease

Maak een back-up van de iMac-MAT-map inclusief `pb_data` en `.mat_secret` (niet delen). Stop PocketBase. Kopieer `pb_hooks/mat.pb.js`, `pb_hooks/mat_lib.js` en `pb_migrations/1766600000_mat_avatar.js` naar de bestaande MAT-map. Start PocketBase en controleer in de collectie `users` of `avatarData` bestaat.

Upload alleen de frontendbestanden `index.html`, `css/app.css`, `js/pages.js`, `js/store-pb.js`, `js/pull-refresh.js` naar GitHub met dezelfde mapstructuur. Bestaande `config.js`, `server.json`, overige scripts, database en secrets blijven staan.

**Cache:** update ook de versie van `sw.js` en `version.js` in je bestaande repository voordat je deze wijziging live publiceert. Deze bestanden zijn niet aangeleverd; ze worden daarom niet overschreven in dit pakket.

Test op twee iPhones: avatar uploaden, zichtbaar op het tweede toestel, verwijderen, pull-to-refresh op Home en Profiel, normale 3D-draai- en zoomgebaren en een zet. Nog niet gevalideerd op echte PocketBase.
